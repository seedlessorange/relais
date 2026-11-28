// Home — the member's current mode decides the arrangement.

import { escapeHtml, fmtWhen } from '../api.js';
import { ensureBootstrap } from '../app.js';

export async function renderHome(stage) {
  const b = await ensureBootstrap();
  const m = b.metrics;
  stage.innerHTML = `
    <div class="reveal reveal-1">
      <p class="kicker">Relais · working name</p>
      <h1 class="display">The network answers, <em>when you ask it the right way.</em></h1>
      <p class="lede">80,000 graduates, 152 countries — and no way to tell who would take a call. Relais adds the missing signal: a giving policy set once by voice, agents that negotiate inside it, and answers that credit their authors.</p>
    </div>

    <div class="grid cols-3 reveal reveal-2" id="mode-grid">
      ${modeCard('asking', 'You need something', 'Ask the network a question, or send a mission — three lines, by voice.', 'Ask the network →', '#/ask')}
      ${modeCard('giving', 'You give something', 'Your policy card says what you offer and how often. Requests that fit it reach you; the rest never do.', 'See your policy →', '#/directory')}
      ${modeCard('organising', 'You run something', 'Judges, speakers, panels: state the need once by voice and watch agents staff it inside every policy.', 'Run a mission →', '#/missions')}
    </div>

    <h2 class="section reveal reveal-2"><span class="section-rule"></span>Four agents sit between what members say and what the platform shows</h2>
    <div class="agent-grid reveal reveal-3">
      <div class="agent-card"><h3>Profile agent</h3><p>Syncs LinkedIn changes into the HEC profile, writes one sentence about what changed, and spots life moments.</p><div class="agent-model">mistral-ocr-latest · voxtral</div></div>
      <div class="agent-card network"><h3>Network agent</h3><p>Runs missions and negotiates: shortlists at most six, writes a three-line brief, stops when the need is met.</p><div class="agent-model">mistral-medium-latest · function calling</div></div>
      <div class="agent-card"><h3>Alumni agents</h3><p>One per alum, answers only from its owner's policy — accept, counter, decline politely, or pass to the human.</p><div class="agent-model">policy-deciding · deterministic</div></div>
      <div class="agent-card"><h3>Answers agent</h3><p>Checks the library first, routes new questions to three matching alumni, merges replies with credit.</p><div class="agent-model">mistral-medium-latest · embeddings</div></div>
    </div>

    <h2 class="section reveal reveal-3"><span class="section-rule"></span>This weekend, on campus</h2>
    <div class="card reveal reveal-3">
      <div style="display:flex; justify-content:space-between; gap:16px; flex-wrap:wrap; align-items:baseline">
        <div>
          <div class="card-title" style="font-size:19px">${escapeHtml(b.event.title)}</div>
          <div class="card-sub">${fmtWhen(b.event.when)} · ${escapeHtml(b.event.where)}</div>
        </div>
        <div class="chip blue dot">need: ${b.event.need.count} ${b.event.need.role}s, ${b.event.need.topics.join(' or ')}</div>
      </div>
      <p style="margin:10px 0 0; font-size:13.5px; color:var(--ink-2)">
        The organiser sends one voice note. Six alumni agents receive a three-line brief; each answers from its owner's policy. Contact details are shared only after both sides say yes.
      </p>
      <p style="margin:14px 0 0"><a class="btn btn-primary btn-sm" href="#/missions">Open the mission</a></p>
    </div>

    <h2 class="section reveal reveal-3"><span class="section-rule"></span>What a pilot would measure</h2>
    <div class="metrics reveal reveal-3">
      ${metric(m.meetings_that_happened, 'meetings that happened and helped', 'one-tap check-in after each meeting — the headline number')}
      ${metric(Math.round(m.reply_rate_72h * 100) + '<small>%</small>', 'reply rate within 72 hours', 'on asks and questions, from Relais logs')}
      ${metric(m.library_reuses, 'library answers reused', 'an answer given once keeps helping')}
      ${metric(m.answers_given, 'answers given by alumni', 'each one earns credit in the give-and-get ledger')}
    </div>
    <p class="card-sub" style="margin-top:10px">${escapeHtml(m.note)}</p>
  `;
}

function modeCard(id, title, text, cta, href) {
  return `
    <a class="card alum-card" href="${href}" data-mode="${id}" style="text-decoration:none; color:inherit">
      <div class="chip vermillion dot" style="margin-bottom:12px">mode · ${id}</div>
      <div class="card-title">${title}</div>
      <p style="font-size:13.5px; color:var(--ink-2); margin:6px 0 14px">${text}</p>
      <span class="btn btn-ink btn-sm">${cta}</span>
    </a>`;
}

function metric(value, label, how) {
  return `<div class="metric"><div class="metric-value">${value}</div><div class="metric-label"><strong>${label}</strong><br>${how}</div></div>`;
}
