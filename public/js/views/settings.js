// Settings — model mode, API key, model IDs.

import { getJson, postJson, escapeHtml } from '../api.js';
import { refreshBootstrap } from '../app.js';

export async function renderSettings(stage) {
  const s = await getJson('/api/settings');
  stage.innerHTML = `
    <div class="reveal reveal-1">
      <p class="kicker">Settings · Mistral</p>
      <h1 class="display">Simulated today, <em>live the moment a key arrives.</em></h1>
      <p class="lede">The demo runs deterministic agents so it works offline. Add a Mistral API key and the same flows call Voxtral for voice, Mistral Medium with structured output for parsing, and Mistral OCR for PDFs. The key is stored server-side — it never reaches a browser.</p>
    </div>

    <div class="grid cols-2 reveal reveal-2">
      <div class="card">
        <div class="card-title">API key</div>
        <p class="card-sub">Current mode: <strong>${s.mode}</strong>${s.key_masked ? ` · key ${escapeHtml(s.key_masked)}` : ' · no key configured'}</p>
        <div style="display:flex; gap:8px; margin-top:6px">
          <input id="set-key" type="password" placeholder="Mistral API key" style="flex:1; font-family:var(--mono); font-size:13px; padding:10px 12px; border:1px solid var(--hairline); border-radius:9px; background:var(--paper)">
          <button class="btn btn-primary btn-sm" id="set-key-save">Save</button>
        </div>
        <p class="card-sub" style="margin-top:10px">Or start the server with <code>MISTRAL_API_KEY=…​ node server.js</code>. Stored in <code>data/runtime.json</code> on your machine only.</p>
      </div>

      <div class="card">
        <div class="card-title">Models</div>
        <p class="card-sub">Working defaults for the demo; production IDs are an open question with the Mistral team.</p>
        ${modelRow('medium', 'Missions, negotiation, structured output', s.models.medium)}
        ${modelRow('transcribe', 'Voice notes → text (Voxtral)', s.models.transcribe)}
        ${modelRow('ocr', 'CVs and LinkedIn PDF exports', s.models.ocr)}
        ${modelRow('embeddings', 'Matching across the network', s.models.embeddings)}
        <button class="btn btn-ink btn-sm" id="set-models-save" style="margin-top:10px">Save model IDs</button>
      </div>
    </div>

    <div class="card reveal reveal-3" style="margin-top:14px">
      <div class="card-title">Open questions for Mistral</div>
      <p class="card-sub">from the handover document — feedback welcome</p>
      <div style="display:flex; flex-direction:column; gap:8px; font-size:13.5px; color:var(--ink-2)">
        <div>1 · One Agents API agent per member, or one shared alumni agent that loads each policy at call time? We lean toward the second at 80,000 members.</div>
        <div>2 · Voxtral Mini Transcribe V2 for mixed French–English voice notes — and which settings help?</div>
        <div>3 · Data residency: what Mistral offers an EU association for in-region inference, and when open weights on its own servers make more sense.</div>
        <div>4 · Whether Mistral Medium 3.5 is the right default for policy decisions, or a smaller model would do — and the per-token price.</div>
        <div>5 · API credits and a contact for a six-month pilot with HEC Alumni.</div>
      </div>
    </div>
  `;

  document.getElementById('set-key-save').addEventListener('click', async () => {
    const key = document.getElementById('set-key').value.trim();
    await postJson('/api/settings', { api_key: key });
    refreshBootstrap();
    renderSettings(stage);
  });
  document.getElementById('set-models-save').addEventListener('click', async () => {
    const models = {};
    for (const id of ['medium', 'transcribe', 'ocr', 'embeddings']) {
      const v = document.getElementById(`model-${id}`).value.trim();
      if (v) models[id] = v;
    }
    await postJson('/api/settings', { models });
    refreshBootstrap();
    renderSettings(stage);
  });
}

function modelRow(id, label, value) {
  return `
    <div style="display:flex; justify-content:space-between; gap:12px; align-items:center; padding:8px 0; border-bottom:1px dashed var(--hairline-soft)">
      <div>
        <div style="font-size:13.5px; font-weight:600">${label}</div>
        <div style="font-size:11.5px; color:var(--ink-soft)">${id}</div>
      </div>
      <input id="model-${id}" value="${escapeHtml(value)}" style="font-family:var(--mono); font-size:12px; padding:7px 10px; border:1px solid var(--hairline); border-radius:8px; background:var(--paper); width:190px">
    </div>`;
}
