// Profile sync — the profile that keeps itself current.

import { getJson, postJson, escapeHtml, fmtWhen } from '../api.js';

export async function renderProfile(stage) {
  const sync = await getJson('/api/linkedin-sync');
  const alumni = await getJson('/api/alumni');
  const alum = alumni.find((a) => a.id === sync.alum_id);

  stage.innerHTML = `
    <div class="reveal reveal-1">
      <p class="kicker">Profile agent · LinkedIn sync</p>
      <h1 class="display">The member updates LinkedIn. <em>Their HEC profile follows.</em></h1>
      <p class="lede">With one consent, Relais reads the member's LinkedIn changes through the Member Data Portability API — or a PDF export read by Mistral OCR — applies them to the HEC profile, and writes one sentence about what changed. Every change can be undone in one tap. Nothing is inferred.</p>
    </div>

    <div class="grid cols-2 reveal reveal-2">
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:baseline">
          <div class="card-title">The HEC profile today</div>
          <span class="chip vermillion dot">stale</span>
        </div>
        <p class="card-sub">A current MBA student's directory entry, as the platform shows it.</p>
        <div id="profile-fields"></div>
        <p class="card-sub" style="margin-top:12px">Twelve privacy settings decide who sees this data. None of them records what the member is open to — that is the giving policy's job.</p>
      </div>

      <div class="card">
        <div class="card-title">LinkedIn changelog · 28 days</div>
        <p class="card-sub">${escapeHtml(sync.source)}</p>
        <div id="changelog"></div>
        <div style="margin-top:16px; display:flex; gap:8px; align-items:center">
          <button class="btn btn-primary" id="sync-btn">Apply sync</button>
          <button class="btn btn-ghost btn-sm" id="undo-btn" hidden>Undo</button>
        </div>
        <div id="sync-note" style="margin-top:14px"></div>
      </div>
    </div>

    <div class="card reveal reveal-3" id="wa-note" hidden>
      <div class="card-title">What Camille receives on WhatsApp</div>
      <p class="card-sub">one sentence · what changed · one-tap undo</p>
      <div class="wa-msg in" style="position:static; max-width:100%; display:block">
        <span class="wa-name">Relais · profile agent</span>
        <div id="wa-note-text"></div>
        <div class="wa-buttons"><button class="wa-btn" id="wa-undo">Undo</button></div>
      </div>
    </div>
  `;

  paintProfile(alum);
  document.getElementById('changelog').innerHTML = sync.changes.map((c) => `
    <div class="field-row">
      <span class="field-label">${escapeHtml(c.field)} · ${c.date}</span>
      <span class="field-value">${escapeHtml(String(c.from || '∅'))} → <strong>${escapeHtml(String(c.to))}</strong></span>
    </div>`).join('');

  document.getElementById('sync-btn').addEventListener('click', async () => {
    const result = await postJson('/api/profile/sync', { alum_id: sync.alum_id });
    const fresh = (await getJson('/api/alumni')).find((a) => a.id === sync.alum_id);
    paintProfile(fresh, result.changes);
    document.getElementById('undo-btn').hidden = false;
    const note = document.getElementById('wa-note');
    note.hidden = false;
    document.getElementById('wa-note-text').textContent = result.notification;
    if (result.life_moment) {
      document.getElementById('sync-note').innerHTML = `
        <div class="brief" style="margin-top:4px">
          <div class="brief-title">Life moment started · ${escapeHtml(result.life_moment.type.replace('_', ' '))}</div>
          ${escapeHtml(result.life_moment.hint)}
        </div>`;
    }
  });

  document.getElementById('undo-btn').addEventListener('click', () => undo());
  document.getElementById('wa-undo').addEventListener('click', () => undo());

  async function undo() {
    await postJson('/api/profile/undo', { alum_id: sync.alum_id });
    const stale = (await getJson('/api/alumni')).find((a) => a.id === sync.alum_id);
    paintProfile(stale);
    document.getElementById('undo-btn').hidden = true;
    document.getElementById('wa-note').hidden = true;
    document.getElementById('sync-note').innerHTML = '<p class="card-sub" style="margin:0">Changes undone — the HEC profile is back as it was.</p>';
  }
}

function paintProfile(alum, changedFields) {
  const changed = new Set((changedFields ?? []).map((c) => c.field));
  const rows = [
    ['city', 'City', alum.city],
    ['status', 'Status', alum.status ?? 'Etudiant'],
    ['role', 'Job title', alum.role || '— empty —'],
    ['company', 'Company', alum.company || '— empty —'],
    ['sector', 'Sector', alum.sector ?? '—'],
  ];
  document.getElementById('profile-fields').innerHTML = rows.map(([field, label, value]) => {
    const fresh = changed.has(field);
    const wasEmpty = field !== 'city' && (!value || value === '— empty —' || field === 'status');
    const cls = fresh ? 'fresh' : wasEmpty ? 'stale' : '';
    return `<div class="field-row">
      <span class="field-label">${label}</span>
      <span class="field-value ${cls}">${escapeHtml(String(value))}</span>
    </div>`;
  }).join('');
}
