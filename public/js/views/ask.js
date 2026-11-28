// Ask the network, questions, answers, and a reason to answer.

import { postJson, escapeHtml, prettyJson, waveHtml, hashOf, playVoice } from '../api.js';
import { ensureBootstrap } from '../app.js';

export async function renderAsk(stage) {
  const b = await ensureBootstrap();
  stage.innerHTML = `
    <div class="reveal reveal-1">
      <p class="kicker">Ask the network</p>
      <h1 class="display">One question, three voice notes, <em>one brief that credits its authors.</em></h1>
      <p class="lede">The library is checked first, a fitting past answer arrives at once, with its author named. Otherwise the question goes to three alumni whose giving policy covers the topic, and their voice notes are merged into one brief. Nobody is blocked from asking; answering earns credit, and members with credit get their own questions answered first.</p>
    </div>

    <div class="grid cols-2 reveal reveal-2" style="grid-template-columns: 5fr 7fr; align-items:start">
      <div class="card">
        <div class="card-title">Ask by voice</div>
        <p class="card-sub">A student's WhatsApp voice note, transcribed by Voxtral.</p>
        <div id="ask-presets" style="display:flex; flex-direction:column; gap:8px"></div>
        <div style="margin-top:14px">
          <div class="voice-label">…or type it</div>
          <div style="display:flex; gap:8px">
            <input id="ask-free" placeholder="e.g. How do I prepare for a PE interview in London?" style="flex:1; font-family:var(--sans); font-size:13.5px; padding:10px 12px; border:1px solid var(--hairline); border-radius:9px; background:var(--paper)">
            <button class="btn btn-primary btn-sm" id="ask-run">Ask</button>
          </div>
        </div>
      </div>
      <div>
        <div class="card" id="ask-result" hidden></div>
        <div class="card" id="ask-shape" hidden></div>
      </div>
    </div>
  `;

  const presetsEl = document.getElementById('ask-presets');
  for (const preset of b.presets.questions) {
    const btn = document.createElement('button');
    btn.className = 'voice';
    if (preset.caption) { const cap = document.createElement('div'); cap.className = 'voice-label'; cap.textContent = preset.caption; presetsEl.appendChild(cap); }
    btn.innerHTML = `<span class="voice-icon">▶</span>${waveHtml(hashOf(preset.id) + 3)}<span class="voice-meta">0:0${5 + (hashOf(preset.id) % 5)}</span>`;
    btn.addEventListener('click', () => { playVoice(btn, 8); ask({ preset_id: preset.id }); });
    presetsEl.appendChild(btn);
  }
  document.getElementById('ask-run').addEventListener('click', () => {
    const text = document.getElementById('ask-free').value.trim();
    if (text) ask({ question: text });
  });
}

async function ask(input) {
  const resultEl = document.getElementById('ask-result');
  const shapeEl = document.getElementById('ask-shape');
  resultEl.hidden = false;
  shapeEl.hidden = true;
  resultEl.innerHTML = `<div class="card-title">Checking the library…</div><p class="card-sub">Relais answers from the past when it can.</p>`;
  const result = await postJson('/api/asks', input);

  if (result.source === 'library') {
    resultEl.innerHTML = `
      <div class="chip blue dot" style="margin-bottom:10px">library · answered at once</div>
      <div class="card-title">${escapeHtml(result.entry.question)}</div>
      <p class="card-sub">asked before · reused ${result.entry.reuse_count} times · authors keep earning reach</p>
      <div class="brief">
        <div class="brief-title">Brief, credited to its authors</div>
        ${escapeHtml(result.entry.brief)}
        <div class="brief-credits">${result.entry.author_ids.map((id, i) => `<span class="chip blue">${escapeHtml(result.entry.authors[i])}</span>`).join('')}</div>
      </div>
      <div style="margin-top:12px"><button class="btn btn-ghost btn-sm" id="follow-up">Follow up with ${escapeHtml(result.entry.authors[0].split(' ')[0])}</button></div>`;
    document.getElementById('follow-up').addEventListener('click', () => {
      resultEl.insertAdjacentHTML('beforeend', `<p class="card-sub" style="margin-top:10px">Follow-up sent, ${escapeHtml(result.entry.authors[0].split(' ')[0])}'s agent will propose a moment that fits both policies.</p>`);
    });
    return;
  }

  // Routed: reveal the three voice notes arriving, then the merged brief.
  resultEl.innerHTML = `
    <div class="chip vermillion dot" style="margin-bottom:10px">routed · three alumni</div>
    <div class="card-title">Nothing in the library fits, your question is with</div>
    <p class="card-sub">only policies that include answering questions on this topic, within this month's budget</p>
    <div class="reply-stack" id="reply-stack"></div>`;
  const stack = document.getElementById('reply-stack');
  for (const r of result.routed) {
    const el = document.createElement('div');
    el.className = 'reply';
    el.innerHTML = `
      <div class="reply-head">
        <span class="reply-name">${escapeHtml(r.alum.name)}</span>
        <span class="chip">${escapeHtml(r.alum.city)} · ${escapeHtml((r.alum.policy.languages ?? []).join('/'))}</span>
      </div>
      <button class="voice">
        <span class="voice-icon">▶</span>${waveHtml(hashOf(r.reply.transcript))}<span class="voice-meta">${Math.floor(r.reply.duration_seconds / 60)}:${String(r.reply.duration_seconds % 60).padStart(2, '0')}</span>
      </button>
      <div class="wa-transcript" hidden style="margin-top:8px; font-size:12.5px; color:var(--ink-2)">${escapeHtml(r.reply.transcript)}</div>
      <div class="policy-ok" style="margin-top:6px">${r.reply.library_ok ? '<span class="chip open dot">happy to be cited</span>' : '<span class="chip paused dot">prefers to stay off the record</span>'}</div>`;
    el.querySelector('.voice').addEventListener('click', (ev) => {
      playVoice(ev.currentTarget, r.reply.duration_seconds);
      const t = el.querySelector('.wa-transcript');
      t.hidden = !t.hidden;
    });
    stack.appendChild(el);
    await new Promise((r2) => setTimeout(r2, 350));
  }

  const briefEl = document.createElement('div');
  briefEl.className = 'brief';
  briefEl.innerHTML = `
    <div class="brief-title">One brief, merged and credited</div>
    ${escapeHtml(result.brief.brief)}
    <div class="brief-credits">${result.brief.authors.map((id, i) => `<span class="chip blue">${escapeHtml(result.routed.find((r) => r.alum.id === id)?.alum.name ?? id)}</span>`).join('')}</div>
    <div class="rating-row" id="rating-row">
      <span class="card-sub" style="margin:0">Helpful?</span>
      ${[5, 3, 1].map((r3) => `<button class="rating-btn" data-r="${r3}" title="${r3 === 5 ? 'Very' : r3 === 3 ? 'Somewhat' : 'Not really'}">${r3 === 5 ? '★' : r3 === 3 ? '☆' : '✕'}</button>`).join('')}
    </div>`;
  stack.appendChild(briefEl);
  briefEl.querySelectorAll('.rating-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      briefEl.querySelectorAll('.rating-btn').forEach((x) => x.classList.remove('on'));
      btn.classList.add('on');
      await postJson(`/api/rate/${result.question_id}`, { rating: Number(btn.dataset.r) });
      const entry = await postJson(`/api/rate/${result.question_id}/library`, {});
      shapeEl.hidden = false;
      const permitted = (result.brief.library_ok ?? []).every(Boolean);
      shapeEl.innerHTML = `
        <div class="card-title">Joined the library ${permitted ? ', with every author\'s permission' : ', private parts dropped'}</div>
        <p class="card-sub">answer brief · data shape from the handover</p>
        <div class="json">${prettyJson({
          question_id: entry.question_id ?? result.question_id,
          authors: entry.author_ids ?? result.brief.authors,
          brief: (entry.brief ?? result.brief.brief).slice(0, 140) + '…',
          library_ok: result.brief.library_ok,
          asker_rating: Number(btn.dataset.r),
        })}</div>
        <p class="card-sub" style="margin-top:10px">The next member with this question is answered instantly.</p>`;
    });
  });
}
