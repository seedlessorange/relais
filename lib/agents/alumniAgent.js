// Alumni agent: acts for exactly one alum and answers only from their policy.
// Decision contract matches the handover document:
//   { decision: "accept | counter | decline | escalate",
//     slot, constraint, message, reason_code }
//
// Precedence: a member's explicit "never" is a prior answer and wins over
// everything. Unusual requests (hiring, investment, press) that the policy
// has not already refused are escalated to the human. Everything else is
// decided strictly from the policy.

const POLITE_DECLINES = [
  'Thank you for thinking of me, I can\'t take part this time.',
  'I appreciate the invitation, but I won\'t be able to help with this one.',
  'Thanks for reaching out, it\'s not something I can commit to right now.',
];

// Categories of unusual requests, per the handover document.
const CATEGORIES = [
  { category: 'recruiting', match: /hir(e|ing)|recruit|join my team|work with us|job offer/i },
  { category: 'investment', match: /invest|seed round|funding|cap table|angel round/i },
  { category: 'press', match: /journalist|press (request|quote)|a quote|interview for (an? )?(article|podcast|magazine)/i },
];

// never-list entries map to the category they refuse.
const NEVER_CATEGORY = {
  'recruiting asks': 'recruiting',
  'investment pitches': 'investment',
  'press requests': 'press',
  'sales pitches': null, // keyword-only, handled below
};
const NEVER_KEYWORD = {
  'sales pitches': /demo of our|buy |purchase|our platform|our solution can/i,
};

const politeDecline = () => POLITE_DECLINES[Math.floor(Math.random() * POLITE_DECLINES.length)];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayOf = (isoDate) => DAYS[new Date(isoDate).getDay()];

// Next date (after the mission's) that falls on an allowed day.
export function nextAllowedDate(isoDate, allowedDays) {
  const d = new Date(isoDate);
  for (let i = 1; i <= 7; i++) {
    const candidate = new Date(d.getTime() + i * 86400000);
    if (allowedDays.includes(DAYS[candidate.getDay()])) {
      return candidate.toISOString().slice(0, 16);
    }
  }
  return null;
}

function categorize(mission) {
  const text = `${mission.type ?? ''} ${mission.need ?? ''}`;
  for (const rule of CATEGORIES) if (rule.match.test(text)) return rule.category;
  return null;
}

/**
 * Decide a mission brief strictly from the alum's giving policy.
 */
export function decideBrief({ mission, alum }) {
  const p = alum.policy;

  // 1. The never list is a prior answer: it wins over everything.
  const category = categorize(mission);
  for (const never of p.never ?? []) {
    const neverCat = NEVER_CATEGORY[never];
    const neverKw = NEVER_KEYWORD[never];
    if ((neverCat && neverCat === category) || (neverKw && neverKw.test(mission.need ?? ''))) {
      return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'out_of_scope' };
    }
  }

  // 2. Unusual requests the policy has not refused go to the human.
  if (category) {
    return {
      decision: 'escalate',
      slot: null,
      constraint: null,
      message: `${category} request, passing this to ${alum.name.split(' ')[0]}.`,
      reason_code: 'escalate_human_category',
    };
  }

  // 3. Policy gates: paused, topic, audience, language.
  if (p.paused) {
    return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'policy_paused' };
  }
  const topics = (mission.topics ?? []).map((t) => String(t).toLowerCase());
  const policyTopics = (p.topics ?? []).map((t) => String(t).toLowerCase());
  if (!topics.some((t) => policyTopics.includes(t))) {
    return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'topic_outside_policy' };
  }
  if (!(p.who_can_ask ?? []).includes(mission.owner_type)) {
    return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'audience_outside_policy' };
  }
  if (!(mission.languages ?? []).some((l) => (p.languages ?? []).includes(l))) {
    return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'language_barrier' };
  }

  // 4. Monthly budget, requests beyond it never reach the human.
  if ((alum.given_this_month ?? 0) >= (p.monthly_budget ?? 0)) {
    return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'budget_used' };
  }

  // 5. Campus events: quota, remote preference, day and time windows.
  if (mission.type === 'staff_event' && mission.on_campus) {
    const remoteCapable = /video|call/i.test(p.format ?? '');
    const used = p.campus_events_used_this_term ?? 0;
    if (used >= (p.campus_events_per_term ?? 0)) {
      if (remoteCapable) {
        return {
          decision: 'counter',
          slot: mission.when,
          constraint: 'by video only',
          message: 'I can\'t be on campus this term, but I could join by video if that helps.',
          reason_code: 'propose_video',
        };
      }
      return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'campus_quota_used' };
    }
    if (p.prefers_remote) {
      return {
        decision: 'counter',
        slot: mission.when,
        constraint: 'by video',
        message: 'I\'d rather not travel, but I could join by video and give feedback after each pitch.',
        reason_code: 'propose_video',
      };
    }
    const missionDay = dayOf(mission.when);
    if (!(p.days ?? []).includes(missionDay)) {
      const slot = (p.days ?? []).length ? nextAllowedDate(mission.when, p.days) : null;
      if (slot) {
        return {
          decision: 'counter',
          slot,
          constraint: 'another day',
          message: `I can't make ${missionDay}, ${dayOf(slot)} would work instead.`,
          reason_code: 'propose_other_time',
        };
      }
      return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'day_outside_policy' };
    }
    if (p.available_until) {
      const [h] = mission.when.split('T')[1].split(':').map(Number);
      const endsAt = h + (mission.duration_hours ?? 3);
      if (endsAt > Number(p.available_until.split(':')[0])) {
        return {
          decision: 'counter',
          slot: mission.when,
          constraint: `until ${p.available_until}`,
          message: `Happy to help, but I'd have to leave at ${p.available_until}.`,
          reason_code: 'propose_shorter',
        };
      }
    }
  }

  // 6. Everything fits.
  return {
    decision: 'accept',
    slot: mission.when,
    constraint: null,
    message: 'Happy to help, count me in.',
    reason_code: 'fits_policy',
  };
}

const UNTIL_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, noon: 12, midnight: 24,
};

/**
 * A human voice reply after the agent showed them a card
 * (e.g. "Yes, but only until five"). The agent records the constraint
 * and turns the answer into a final decision.
 */
export function decideFromHumanReply({ reply, pendingBrief }) {
  const text = (reply ?? '').toLowerCase();
  const yes = /\b(yes|sure|happy|ok|count me in|accept)\b/.test(text);
  const no = /\b(no|can't|cannot|not available|decline|declined|sorry|reject)\b/.test(text);
  if (!yes || no) {
    return { decision: 'decline', slot: null, constraint: null, message: politeDecline(), reason_code: 'human_declined' };
  }
  let constraint = null;
  const digitMatch = text.match(/until (\d{1,2})/);
  const wordMatch = text.match(new RegExp(`until (${Object.keys(UNTIL_WORDS).join('|')})\\b`));
  if (digitMatch) {
    constraint = `until ${digitMatch[1].padStart(2, '0')}:00`;
  } else if (wordMatch) {
    let hour = UNTIL_WORDS[wordMatch[1]];
    if (hour < 9) hour += 12; // "until five" in an event context means the evening
    constraint = `until ${String(hour).padStart(2, '0')}:00`;
  } else if (pendingBrief?.constraint) {
    constraint = pendingBrief.constraint;
  }
  return {
    decision: 'accept',
    slot: pendingBrief?.slot ?? null,
    constraint,
    message: reply ?? 'Yes.',
    reason_code: 'human_accepted',
  };
}
