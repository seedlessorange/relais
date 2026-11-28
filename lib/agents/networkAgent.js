// Network agent: the centre of Relais. Tools: search_alumni, send_brief, book_slot.
// Shortlists at most six people, writes each a three-line brief, and stops
// when the mission's need is met.

import { decideBrief } from './alumniAgent.js';

/**
 * Demo stand-in for Mistral-embeddings ranking: scores alumni by topic
 * overlap, city match, open policy and remaining budget. Members without a
 * giving policy are never returned — they are never contacted through Relais.
 */
export function searchAlumni(allAlumni, { topics = [], query = '', languages = [] } = {}) {
  const q = (query ?? '').toLowerCase();
  const topicSet = topics.map((t) => String(t).toLowerCase());
  return allAlumni
    .filter((a) => a.policy && !a.policy.paused)
    .map((a) => {
      let score = 0;
      const policyTopics = (a.policy.topics ?? []).map((t) => String(t).toLowerCase());
      const topicOverlap = topicSet.filter((t) => policyTopics.includes(t)).length;
      score += topicOverlap * 10;
      if (q) {
        const haystack = `${a.name} ${a.city} ${a.country} ${a.sector} ${a.role} ${a.company}`.toLowerCase();
        for (const word of q.split(/\s+/).filter(Boolean)) {
          if (haystack.includes(word)) score += 3;
        }
      }
      if (languages.some((l) => (a.policy.languages ?? []).includes(l))) score += 2;
      const budgetLeft = (a.policy.monthly_budget ?? 0) - (a.given_this_month ?? 0);
      score += Math.max(0, budgetLeft) * 2;
      score += (a.ledger?.credits ?? 0) * 0.1; // givers surface first
      if (a.policy.answers_questions) score += 1;
      return { alum: a, score, topicOverlap };
    })
    .filter((r) => r.score > 0)
    .sort((x, y) => y.score - x.score)
    .map((r) => r.alum);
}

/**
 * Shortlist at most six candidates for a mission.
 */
export function shortlist(allAlumni, { topics, query, languages, max = 6 }) {
  return searchAlumni(allAlumni, { topics, query, languages }).slice(0, max);
}

/**
 * A three-line brief, as specified in the handover document.
 */
export function writeBrief(mission, alum) {
  const when = new Date(mission.when);
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][when.getDay()];
  const date = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  const need = mission.need.replace(/,.*$/, '');
  const hh = String(when.getHours()).padStart(2, '0');
  const mm = String(when.getMinutes()).padStart(2, '0');
  return [
    `${mission.owner} is looking for ${need}, and your profile came up.`,
    `${day} ${date}, ${hh}:${mm} — ${mission.where}.`,
    `Can you join? Your agent will confirm or adjust within your giving policy.`,
  ].join('\n');
}

/**
 * Run a mission end to end. Emits events through onEvent so the web module
 * can stream the negotiation log live, and returns the final mission state.
 *
 * A counter whose slot still works (same moment, a constraint, or a workable
 * proposed slot) is booked with the constraint recorded, per the demo story.
 */
export function runMission({ mission, alumni, decide = decideBrief, onEvent = () => {} }) {
  const needCount = mission.need_count ?? 1;
  const candidates = shortlist(alumni, {
    topics: mission.topics,
    query: `${mission.need} ${mission.where ?? ''}`,
    languages: mission.languages,
  });

  const log = [];
  const confirmed = [];
  const contacted = [];

  onEvent({ type: 'shortlisted', mission_id: mission.mission_id, candidates: candidates.map((c) => c.id) });

  for (const alum of candidates) {
    if (confirmed.length >= needCount) break;

    const brief = writeBrief(mission, alum);
    contacted.push(alum.id);
    onEvent({ type: 'brief_sent', mission_id: mission.mission_id, alumId: alum.id, brief });
    log.push({ alum_id: alum.id, event: 'brief_sent', brief });

    const decision = decide({ mission, alum });
    onEvent({
      type: `decision_${decision.decision}`,
      mission_id: mission.mission_id,
      alumId: alum.id,
      decision,
    });
    log.push({ alum_id: alum.id, event: `decision_${decision.decision}`, decision });

    if (decision.decision === 'accept') {
      const booking = bookSlot({ mission, alum, decision });
      confirmed.push(booking);
      onEvent({ type: 'booked', mission_id: mission.mission_id, booking });
      log.push({ alum_id: alum.id, event: 'booked', booking });
    } else if (decision.decision === 'counter' && decision.slot === mission.when) {
      // A counter for the same moment (a constraint, or joining by video) is
      // absorbed and booked with the constraint recorded. A counter that
      // proposes another day is logged and skipped — the mission is fixed.
      const booking = bookSlot({ mission, alum, decision });
      confirmed.push(booking);
      onEvent({ type: 'booked', mission_id: mission.mission_id, booking, counter: true });
      log.push({ alum_id: alum.id, event: 'booked', booking, counter: true });
    }
    // declines and escalations are logged; the negotiation moves on
  }

  const status = `${confirmed.length}_of_${needCount}_confirmed`;
  const result = {
    ...mission,
    status,
    shortlist: contacted,
    confirmed,
    log,
    complete: confirmed.length >= needCount,
  };
  onEvent({ type: 'mission_complete', mission_id: mission.mission_id, status, confirmed: confirmed.length, need: needCount });
  return result;
}

export function bookSlot({ mission, alum, decision }) {
  // Booking counts against the member's budget and campus quota.
  alum.given_this_month = (alum.given_this_month ?? 0) + 1;
  if (mission.on_campus && mission.type === 'staff_event') {
    alum.policy.campus_events_used_this_term = (alum.policy.campus_events_used_this_term ?? 0) + 1;
  }
  alum.ledger = alum.ledger ?? { answers_given: 0, meetings_hosted: 0, credits: 0 };
  alum.ledger.meetings_hosted += 1;
  alum.ledger.credits += 1;

  return {
    alum_id: alum.id,
    name: alum.name,
    slot: decision.slot,
    constraint: decision.constraint ?? null,
    message: decision.message,
    contact_shared: true, // only after both sides said yes
  };
}
