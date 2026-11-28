// The WhatsApp demo phone. Personas: the organiser, the student, the alum.
// Every message flow calls the same backend the n8n flows would call; only
// the transport is simulated in the browser.

import { postJson, subscribeEvents, waveHtml, playVoice, escapeHtml, fmtWhen, hashOf } from './api.js';
import { ensureBootstrap } from './app.js';

const threadEl = document.getElementById('phone-thread');
const presetsEl = document.getElementById('phone-presets');
const personaSel = document.getElementById('phone-persona-select');
const contactEl = document.getElementById('phone-contact');
const presenceEl = document.getElementById('phone-presence');

let persona = 'organiser';
let presets = [];
const activeSSE = new Set();

const ALUM_DEMO_ID = 'a-0310';
const ALUM_DEMO_NAME = 'Hugo Mercier';

export function initPhone() {
  ensureBootstrap().then((b) => {
    presets = b.presets;
    renderPersona();
  });
  personaSel.addEventListener('change', () => { persona = personaSel.value; renderPersona(); });
  // Any view (or the phone itself) that starts a mission announces it here;
  // the phone follows the negotiation and plays the WhatsApp side.
  window.addEventListener('relais:mission', (e) => followMission(e.detail.id));
}

export function openPhone() {
  const phone = document.getElementById('phone');
  phone.removeAttribute('hidden');
}

function clearSSE() {
  for (const es of activeSSE) es.close();
  activeSSE.clear();
}

function renderPersona() {
  clearSSE();
  threadEl.innerHTML = '';
  presetsEl.innerHTML = '';
  if (persona === 'organiser') {
    contactEl.textContent = 'Relais · organiser';
    presenceEl.textContent = 'network agent · online';
    system('You are the Vibeathon team (fictional). Send a voice note to start a mission, your network agent does the rest.');
    for (const preset of presets.missionVoiceNotes) {
      chip(voiceLabel(preset), () => sendMissionVoiceNote(preset));
    }
  } else if (persona === 'student') {
    contactEl.textContent = 'Relais · student';
    presenceEl.textContent = 'answers agent · online';
    system('You are Diego Almeida, MBA 2027 (fictional). Ask the network by voice, check the library first, then three alumni.');
    for (const preset of presets.questions) {
      if (String(preset.asker_id ?? '').startsWith('a-')) continue; // an alum's question is not sent from the student's phone
      chip(voiceLabel(preset), () => sendQuestion(preset));
    }
  } else {
    contactEl.textContent = 'Relais · your agent';
    presenceEl.textContent = 'Hugo Mercier · giving policy active';
    system('You are Hugo Mercier (fictional). Your agent only brings you requests that fit your giving policy.');
    note('No pending requests right now. Run a mission from the Missions view, one of the briefs will arrive here as a card.');
  }
}

// A preset button shows what the voice note says, so two presets never look alike.
function voiceLabel(preset) {
  const text = (preset.transcript ?? preset.question ?? preset.text ?? '').trim();
  if (!text) return preset.label;
  return `Voice note: "${text.length > 40 ? `${text.slice(0, 40).trimEnd()}...` : text}"`;
}

// ----------------------------------------------------------------- widgets
function system(text) { append(`<div class="wa-system">${escapeHtml(text)}</div>`); }
function note(text) { system(text); }

function append(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  const el = wrap.firstElementChild;
  threadEl.appendChild(el);
  threadEl.scrollTo({ top: threadEl.scrollHeight, behavior: 'smooth' });
  return el;
}

function chip(label, onClick) {
  const btn = document.createElement('button');
  btn.className = 'btn btn-ghost btn-sm';
  btn.style.justifyContent = 'flex-start';
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  presetsEl.appendChild(btn);
}

function voiceMessage({ direction, name, transcript, seconds, onPlayed }) {
  const seed = hashOf(transcript);
  const el = append(`
    <div class="wa-msg voice-msg ${direction}">
      ${name ? `<span class="wa-name">${escapeHtml(name)}</span>` : ''}
      <div class="wa-voice">
        <span class="wa-play" data-play>▶</span>
        ${waveHtml(seed, 'wa-wave')}
        <span class="wa-meta">${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} · ●</span>
      </div>
      <div class="wa-transcript" hidden>${escapeHtml(transcript)}</div>
      <div class="wa-meta">voice note · Voxtral transcript ready</div>
    </div>`);
  const toggle = () => {
    const t = el.querySelector('.wa-transcript');
    const shown = !t.hidden;
    t.hidden = shown;
    if (!shown) playVoice(el, seconds, onPlayed);
  };
  el.querySelector('[data-play]').addEventListener('click', toggle);
  el.querySelector('.wa-wave').addEventListener('click', toggle);
  return el;
}

function textMessage({ direction, name, text, buttons }) {
  const el = append(`
    <div class="wa-msg ${direction}">
      ${name ? `<span class="wa-name">${escapeHtml(name)}</span>` : ''}
      <div>${escapeHtml(text).replace(/\n/g, '<br>')}</div>
      ${buttons ? `<div class="wa-buttons">${buttons.map((b, i) => `<button class="wa-btn" data-i="${i}">${escapeHtml(b.title)}</button>`).join('')}</div>` : ''}
      <div class="wa-meta">${direction === 'out' ? '✓✓' : ''} now</div>
    </div>`);
  if (buttons) {
    el.querySelectorAll('.wa-btn').forEach((btn) => {
      btn.addEventListener('click', () => buttons[Number(btn.dataset.i)].onClick());
    });
  }
  return el;
}

// ----------------------------------------------------------------- flows
async function sendMissionVoiceNote(preset) {
  chipOff();
  voiceMessage({ direction: 'out', transcript: preset.transcript, seconds: 14 });
  await delay(700);
  const { transcript } = await postJson('/api/transcribe', { preset_id: preset.id });
  textMessage({ direction: 'out', text: `“${transcript}”`, name: 'transcription · Voxtral' });
  await delay(400);
  const mission = await postJson('/api/missions', { preset_id: preset.id });
  textMessage({
    direction: 'in', name: 'Relais',
    text: `Mission created: ${mission.need}, ${fmtWhen(mission.when)}.\nYour network agent is negotiating with shortlisted alumni now, the web module streams the log.`,
  });
  window.dispatchEvent(new CustomEvent('relais:mission', { detail: { id: mission.mission_id } }));
}

async function sendQuestion(preset) {
  chipOff();
  voiceMessage({ direction: 'out', transcript: preset.question, seconds: 8 });
  await delay(600);
  const result = await postJson('/api/asks', { preset_id: preset.id });
  if (result.source === 'library') {
    textMessage({
      direction: 'in', name: 'Relais',
      text: `Your question has been answered before. From the library, credited to ${result.entry.authors.join(' and ')}:\n\n${result.entry.brief}`,
      buttons: [{ title: 'Follow up with an author', onClick: () => textMessage({ direction: 'in', name: 'Relais', text: 'Your follow-up went to the author, their agent will bring you a time that fits both policies.' }) }],
    });
  } else {
    const names = result.routed.map((r) => r.alum.name.split(' ')[0]).join(', ');
    textMessage({ direction: 'in', name: 'Relais', text: `Nothing in the library fits yet, your question went to ${names}. Their voice notes are coming back.` });
    for (const r of result.routed) {
      await delay(900);
      voiceMessage({ direction: 'in', name: r.alum.name, transcript: r.reply.transcript, seconds: r.reply.duration_seconds });
    }
    await delay(700);
    const el = textMessage({
      direction: 'in', name: 'Relais',
      text: `One brief, merged from their replies and credited to each author:\n\n${result.brief.brief}`,
      buttons: [
        { title: 'Ask a follow-up', onClick: () => textMessage({ direction: 'in', name: 'Relais', text: 'Your follow-up is with the authors. A call can be requested once an author accepts.' }) },
        { title: 'Request a call', onClick: () => textMessage({ direction: 'in', name: 'Relais', text: 'Call requested. Contact details are shared only after both sides say yes.' }) },
      ],
    });
    rateRow(result, el);
  }
}

function rateRow(result, afterEl) {
  const row = document.createElement('div');
  row.className = 'wa-msg in';
  row.innerHTML = `
    <div>Was this brief helpful?</div>
    <div class="wa-buttons" style="margin-top:6px">
      <button class="wa-btn" data-r="5">Very</button>
      <button class="wa-btn" data-r="3">Somewhat</button>
      <button class="wa-btn" data-r="1">Not really</button>
    </div>`;
  row.querySelector('[data-r="5"]').addEventListener('click', () => {
    postJson(`/api/rate/${result.question_id}`, { rating: 5 });
    row.querySelector('.wa-buttons').replaceWith(Object.assign(document.createElement('div'), { textContent: 'Rated 5, thank you. With the authors\' permission, this answer joins the library.' }));
    maybeAddToLibrary(result);
  });
  row.querySelector('[data-r="3"]').addEventListener('click', () => {
    postJson(`/api/rate/${result.question_id}`, { rating: 3 });
    row.querySelector('.wa-buttons').replaceWith(Object.assign(document.createElement('div'), { textContent: 'Rated 3, noted.' }));
  });
  row.querySelector('[data-r="1"]').addEventListener('click', () => {
    postJson(`/api/rate/${result.question_id}`, { rating: 1 });
    row.querySelector('.wa-buttons').replaceWith(Object.assign(document.createElement('div'), { textContent: 'Sorry about that, your rating helps routing.' }));
  });
  threadEl.appendChild(row);
  threadEl.scrollTo({ top: threadEl.scrollHeight, behavior: 'smooth' });
}

async function maybeAddToLibrary(result) {
  const permitted = result.brief.library_ok ?? [];
  const allOk = permitted.length > 0 && permitted.every(Boolean);
  if (allOk) {
    await postJson(`/api/rate/${result.question_id}/library`, {});
    textMessage({ direction: 'in', name: 'Relais', text: 'Added to the library, credited to its authors. The next member with this question is answered instantly.' });
  } else {
    textMessage({ direction: 'in', name: 'Relais', text: 'One author preferred to stay off the record, the library version keeps only what its authors permitted.' });
    await postJson(`/api/rate/${result.question_id}/library`, {});
  }
}

function chipOff() {
  presetsEl.querySelectorAll('button').forEach((b) => (b.disabled = true));
}

function delay(ms) { return new Promise((r) => setTimeout(r, ms)); }

// ------------------------------------------------------- mission following
function followMission(missionId) {
  subscribeEvents(`/api/missions/${missionId}/events`, (event) => {
    if (persona === 'organiser') renderOrganiserEvent(event);
    else if (persona === 'alum') renderAlumEvent(missionId, event);
  });
}

function renderOrganiserEvent(event) {
  if (event.type === 'booked') {
    textMessage({
      direction: 'in', name: 'Relais',
      text: `${event.booking.name} is confirmed${event.booking.constraint ? ` (${event.booking.constraint})` : ''}, ${fmtWhen(event.booking.slot)}.`,
    });
  } else if (event.type === 'mission_complete') {
    textMessage({
      direction: 'in', name: 'Relais',
      text: `Mission complete: ${event.status.replace(/_/g, ' ')}. Calendar invites sent to both sides; a one-tap check-in will follow each meeting.`,
    });
  } else if (event.type === 'escalated') {
    textMessage({ direction: 'in', name: 'Relais', text: `${event.name} passed the request to their human, it is unusual (hiring, investment or press).` });
  }
}

function renderAlumEvent(missionId, event) {
  if (event.type === 'card_sent' && event.alumId === ALUM_DEMO_ID) {
    textMessage({
      direction: 'in', name: 'Relais',
      text: event.brief,
      buttons: [
        { title: 'Accept', onClick: () => sendAlumReply(missionId, 'Count me in, see you Saturday.') },
        { title: 'Adjust', onClick: () => showAlumVoicePresets(missionId) },
        { title: 'Decline', onClick: () => sendAlumReply(missionId, 'Sorry, I can\'t make it this time.') },
      ],
    });
    system('Answer by voice, your agent records the constraint and books for you.');
    showAlumVoicePresets(missionId);
  }
}

function showAlumVoicePresets(missionId) {
  presetsEl.innerHTML = '';
  for (const preset of presets.alumReplies) {
    chip(preset.label, () => sendAlumReply(missionId, preset.transcript));
  }
}

async function sendAlumReply(missionId, transcript) {
  chipOff();
  voiceMessage({ direction: 'out', transcript, seconds: 4 });
  await delay(500);
  const res = await postJson('/api/phone/reply', {
    mission_id: missionId,
    alum_id: ALUM_DEMO_ID,
    reply_transcript: transcript,
  });
  textMessage({ direction: 'in', name: 'Relais', text: res.message });
}
