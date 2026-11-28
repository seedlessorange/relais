// Missions, voice note in, streamed negotiation out.

import { getJson, postJson, subscribeEvents, escapeHtml, prettyJson, fmtWhen, waveHtml, hashOf, playVoice } from '../api.js';
import { ensureBootstrap } from '../app.js';
import { openPhone } from '../phone.js';

export async function renderMissions(stage) {
  const b = await ensureBootstrap();
  stage.innerHTML = `
    <div class="reveal reveal-1">
      <p class="kicker">Missions · agent to agent</p>
      <h1 class="display">State the need once. <em>Watch the network staff it.</em></h1>
      <p class="lede">An organiser's voice note becomes a mission. The network agent shortlists at most six alumni, sends each a three-line brief, and each alumni agent answers from its owner's giving policy. Open the WhatsApp demo to play the alum's side.</p>
    </div>

    <div class="grid cols-2 reveal reveal-2" style="grid-template-columns: 5fr 7fr; align-items:start">
      <div>
        <div class="card">
          <div class="card-title">The organiser's voice note</div>
          <p class="card-sub">Voxtral transcribes; Mistral Medium turns it into a mission.</p>
          <div id="mission-presets" style="display:flex; flex-direction:column; gap:8px"></div>
          <div style="margin-top:14px">
            <div class="voice-label">…or type it</div>
            <div style="display:flex; gap:8px">
              <input id="mission-free" placeholder="e.g. We need two alumni in product roles in Madrid fintech…" style="flex:1; font-family:var(--sans); font-size:13.5px; padding:10px 12px; border:1px solid var(--hairline); border-radius:9px; background:var(--paper)">
              <button class="btn btn-primary btn-sm" id="mission-run">Run</button>
            </div>
          </div>
        </div>
        <div class="card" id="mission-card" hidden></div>
      </div>
      <div>
        <div class="card" id="log-card">
          <div style="display:flex; justify-content:space-between; align-items:baseline; gap:12px; flex-wrap:wrap">
            <div class="card-title" id="log-title">Negotiation log</div>
            <div class="log-progress" id="log-progress"></div>
          </div>
          <p class="card-sub" id="log-sub">Shortlist, three-line briefs, decisions from each alum's policy, streamed live.</p>
          <div class="logfeed" id="logfeed"></div>
        </div>
        <div class="card" id="board" hidden></div>
      </div>
    </div>
  `;

  const presetsEl = document.getElementById('mission-presets');
  for (const preset of b.presets.missionVoiceNotes) {
    const btn = document.createElement('button');
    btn.className = 'voice';
    if (preset.caption) { const cap = document.createElement('div'); cap.className = 'voice-label'; cap.textContent = preset.caption; presetsEl.appendChild(cap); }
    btn.innerHTML = `<span class="voice-icon">▶</span>${waveHtml(hashOf(preset.id) + 7)}<span class="voice-meta">0:${String(10 + (hashOf(preset.id) % 9)).padStart(2, '0')}</span>`;
    btn.addEventListener('click', () => {
      playVoice(btn, 14);
      runMission({ preset_id: preset.id });
    });
    presetsEl.appendChild(btn);
  }
  document.getElementById('mission-run').addEventListener('click', () => {
    const text = document.getElementById('mission-free').value.trim();
    if (text) runMission({ transcript: text });
  });

  const missions = await getJson('/api/missions');
  const last = missions.filter((m) => m.complete).at(-1);
  if (last) paintBoard(last);
}

async function runMission(input) {
  const feed = document.getElementById('logfeed');
  feed.innerHTML = '';
  document.getElementById('board').hidden = true;
  document.getElementById('mission-card').hidden = true;

  const created = await postJson('/api/missions', input);
  const card = document.getElementById('mission-card');
  card.hidden = false;
  card.innerHTML = `
    <div class="card-title">Mission ${escapeHtml(created.mission_id)}</div>
    <p class="card-sub">parsed from the voice note · structured output</p>
    <div class="json">${prettyJson({
      mission_id: created.mission_id, owner: 'club-vibe', type: 'staff_event',
      need: created.need, when: created.when, where: created.where,
      shortlist: '…negotiating', status: created.status,
    })}</div>`;

  let mission = null;
  subscribeEvents(`/api/missions/${created.mission_id}/events`, (event) => {
    if (event.type === 'mission') {
      mission = event.mission;
      document.getElementById('log-title').textContent = `Negotiation log · ${mission.mission_id}`;
      document.getElementById('log-sub').textContent = `${mission.need}, ${fmtWhen(mission.when)}`;
      paintProgress(0, mission.need_count);
    } else {
      paintEvent(event, mission?.need_count ?? created.need_count);
    }
  });

  window.dispatchEvent(new CustomEvent('relais:mission', { detail: { id: created.mission_id } }));
  openPhone();
}

const BADGES = {
  shortlisted: { badge: 'net', cls: 'system' },
  brief_sent: { badge: '→', cls: 'system' },
  decision_accept: { badge: 'OK', cls: 'accept' },
  decision_counter: { badge: '↻', cls: 'counter' },
  decision_decline: { badge: '··', cls: 'decline' },
  decision_escalate: { badge: '↑', cls: 'card_sent' },
  decision_from_human: { badge: '👤', cls: 'decision_from_human' },
  card_sent: { badge: '☎', cls: 'card_sent' },
  booked: { badge: '✓', cls: 'booked' },
  escalated: { badge: '↑', cls: 'card_sent' },
  mission_complete: { badge: '∞', cls: 'system' },
};

function paintEvent(event, needCount) {
  const feed = document.getElementById('logfeed');
  const spec = BADGES[event.type] ?? { badge: '·', cls: 'system' };
  const line = document.createElement('div');
  line.className = `logline ${spec.cls}`;

  let head = '';
  let body = '';
  let reason = '';
  switch (event.type) {
    case 'shortlisted':
      head = 'Network agent, shortlist';
      body = `Six candidates, ranked by topic, city, language and remaining budget:\n${event.candidates.map((c) => `· ${c.name}, ${c.role}, ${c.city}`).join('\n')}`;
      reason = 'search_alumni → shortlist ≤ 6';
      break;
    case 'brief_sent':
      head = `Brief → ${event.name}`;
      body = event.brief;
      reason = 'send_brief · three lines';
      break;
    case 'card_sent':
      head = `Card on WhatsApp → ${event.name}`;
      body = `${event.brief}\n\n${event.hint}`;
      reason = 'unusual moment, the human decides';
      break;
    case 'decision_accept':
    case 'decision_counter':
    case 'decision_decline':
    case 'decision_escalate':
    case 'decision_from_human': {
      const d = event.decision;
      head = `${event.name}, ${d.decision}`;
      body = d.message;
      reason = `reason_code: ${d.reason_code}${d.constraint ? ` · constraint: ${d.constraint}` : ''}`;
      break;
    }
    case 'booked':
      head = `Booked, ${event.booking.name}`;
      body = `${fmtWhen(event.booking.slot)}${event.booking.constraint ? ` · ${event.booking.constraint}` : ''}\nCalendar invite sent to both sides; contact details shared.`;
      reason = 'book_slot · counts against the monthly budget';
      if (needCount) {
        const on = document.querySelectorAll('#log-progress .slot.on').length + 1;
        paintProgress(on, needCount);
      }
      break;
    case 'escalated':
      head = `${event.name}, passed to the human`;
      body = event.decision.message;
      reason = 'hiring, investment or press requests always reach the member';
      break;
    case 'mission_complete':
      head = 'Mission complete';
      body = `${event.status.replace(/_/g, ' ')}, negotiation closed.`;
      reason = `model mode: ${event.model ?? 'simulated'}`;
      paintBoardFromLog(event);
      break;
    default:
      head = event.type;
  }

  line.innerHTML = `
    <span class="log-badge">${spec.badge}</span>
    <div>
      <div class="log-head"><span class="log-who">${escapeHtml(head)}</span><span class="log-when">${new Date(event.at ?? Date.now()).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span></div>
      <div class="log-body">${escapeHtml(body)}</div>
      ${reason ? `<div class="log-reason">${escapeHtml(reason)}</div>` : ''}
    </div>`;
  feed.appendChild(line);
  feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
}

function paintProgress(confirmed, need) {
  const el = document.getElementById('log-progress');
  el.innerHTML = `<span class="slots">${Array.from({ length: need }, (_, i) => `<span class="slot ${i < confirmed ? 'on' : ''}"></span>`).join('')}</span> ${confirmed}/${need}`;
}

async function paintBoardFromLog(event) {
  const missions = await getJson('/api/missions');
  const m = missions.find((x) => x.mission_id === event.mission_id) ?? missions.at(-1);
  if (m) paintBoard(m);
}

function paintBoard(mission) {
  const board = document.getElementById('board');
  board.hidden = false;
  board.innerHTML = `
    <div class="card-title">Jury progress</div>
    <p class="card-sub">${escapeHtml(mission.need)} · ${fmtWhen(mission.when)}</p>
    <div class="log-progress" style="font-size:13px">
      <span class="slots">${Array.from({ length: mission.confirmed.length }, () => '<span class="slot on"></span>').join('')}</span>
      ${mission.status.replace(/_/g, ' ')}
    </div>
    <div style="margin-top:14px; display:flex; flex-direction:column; gap:8px">
      ${(mission.confirmed ?? []).map((c) => `
        <div class="field-row">
          <span class="field-label">${escapeHtml(c.name)}</span>
          <span class="field-value fresh">${fmtWhen(c.slot)}${c.constraint ? ` · ${escapeHtml(c.constraint)}` : ''}</span>
        </div>`).join('')}
    </div>`;
}
