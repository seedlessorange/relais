// Directory, who is open to helping, and on what terms.

import { getJson, postJson, escapeHtml } from '../api.js';

export async function renderDirectory(stage) {
  stage.innerHTML = `
    <div class="reveal reveal-1">
      <p class="kicker">Directory · the missing field</p>
      <h1 class="display">Next to "who can see my phone number" sits <em>"what I am open to."</em></h1>
      <p class="lede">Today's directory finds names, not people who would say yes. Relais shows the giving policy beside every profile, the signal that decides whether a request is worth sending. Open any card to see the policy the member set by voice.</p>
    </div>
    <div class="searchbar reveal reveal-2">
      <input id="dir-search" placeholder="Try: fintech Madrid, or a name, a company, a sector" autocomplete="off">
    </div>
    <p class="card-sub reveal reveal-2" id="dir-count"></p>
    <div class="alum-list reveal reveal-2" id="dir-list"></div>
  `;

  const input = document.getElementById('dir-search');
  const list = document.getElementById('dir-list');
  const count = document.getElementById('dir-count');

  async function refresh() {
    const q = input.value.trim();
    const alumni = await getJson(`/api/alumni${q ? `?q=${encodeURIComponent(q)}` : ''}`);
    count.textContent = `${alumni.length} fictional alumni, open cards show the giving policy, never the contact details.`;
    list.innerHTML = '';
    for (const alum of alumni) {
      list.appendChild(alumCard(alum));
    }
  }

  input.addEventListener('input', () => { clearTimeout(input._t); input._t = setTimeout(refresh, 180); });
  refresh();
}

function alumCard(alum) {
  const el = document.createElement('div');
  el.className = 'card alum-card';
  const open = alum.policy && !alum.policy.paused;
  el.innerHTML = `
    <div class="alum-top">
      <div>
        <div class="alum-name">${escapeHtml(alum.name)}</div>
        <div class="alum-meta">${escapeHtml(alum.role || 'not set')} ${alum.company ? `· ${escapeHtml(alum.company)}` : ''} · ${escapeHtml(alum.city)}</div>
      </div>
      ${open ? '<span class="chip open dot">open to help</span>' : '<span class="chip paused dot">paused</span>'}
    </div>
    <div class="alum-topics">
      ${(alum.policy?.topics ?? []).slice(0, 4).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}
      ${alum.policy?.monthly_budget != null ? `<span class="chip">${alum.policy.monthly_budget}/month</span>` : ''}
      <span class="chip">${alum.ledger?.credits ?? 0} credit</span>
    </div>`;
  el.addEventListener('click', () => openPolicyDrawer(alum));
  return el;
}

function openPolicyDrawer(alum) {
  closeDrawer();
  const scrim = document.createElement('div');
  scrim.className = 'drawer-scrim';
  scrim.addEventListener('click', closeDrawer);
  const drawer = document.createElement('div');
  drawer.className = 'drawer';
  drawer.id = 'policy-drawer';
  drawer.innerHTML = policyHtml(alum);
  document.body.append(scrim, drawer);

  drawer.querySelector('[data-close]').addEventListener('click', closeDrawer);
  const pauseBtn = drawer.querySelector('[data-pause]');
  pauseBtn.addEventListener('click', async () => {
    const updated = await postJson(`/api/policy/${alum.id}`, { policy: { paused: !alum.policy.paused } });
    alum.policy = updated.policy;
    drawer.innerHTML = policyHtml(updated);
    drawer.querySelector('[data-close]').addEventListener('click', closeDrawer);
    drawer.querySelector('[data-pause]').addEventListener('click', () => pauseBtn.click());
  });
}

function policyHtml(alum) {
  const p = alum.policy ?? {};
  const open = p && !p.paused;
  return `
    <div style="display:flex; justify-content:space-between; align-items:baseline; gap:10px">
      <div>
        <div class="card-title" style="font-size:19px">${escapeHtml(alum.name)}</div>
        <p class="card-sub">${escapeHtml(alum.programme)} '${String(alum.class_year).slice(-2)} · ${escapeHtml(alum.city)}, ${escapeHtml(alum.country)}</p>
      </div>
      <button class="btn btn-ghost btn-sm" data-close>Close</button>
    </div>
    <div class="card policy-card" style="margin-top:6px">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:8px">
        <strong style="font-family:var(--serif)">Giving policy</strong>
        ${open ? '<span class="chip open dot">active</span>' : '<span class="chip paused dot">paused</span>'}
      </div>
      ${policyRow('Topics', (p.topics ?? []).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('') || 'not set')}
      ${policyRow('Who can ask', (p.who_can_ask ?? []).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('') || 'not set')}
      ${policyRow('Monthly budget', `${alum.given_this_month ?? 0} / ${p.monthly_budget ?? 'not set'} used`)}
      ${policyRow('Answers questions', p.answers_questions ? '<span class="chip open">yes</span>' : '<span class="chip">no</span>')}
      ${policyRow('Campus events', `${p.campus_events_used_this_term ?? 0} / ${p.campus_events_per_term ?? 0} this term`)}
      ${policyRow('Languages', (p.languages ?? []).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('') || 'not set')}
      ${policyRow('Format', escapeHtml(p.format ?? 'not set'))}
      ${policyRow('Days', (p.days ?? []).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('') || 'any')}
      ${policyRow('Never', (p.never ?? []).map((t) => `<span class="chip vermillion">${escapeHtml(t)}</span>`).join('') || 'not set')}
      ${policyRow('Meeting link', escapeHtml(p.meeting_link ?? 'shared after both sides say yes'))}
      <p class="card-sub" style="margin:12px 0 0">Set once by voice, seen as a card, editable at any time. Requests outside it never reach the member.</p>
    </div>
    <div style="margin-top:14px; display:flex; gap:8px">
      <button class="btn btn-ink btn-sm" data-pause>${open ? 'Pause policy' : 'Resume policy'}</button>
    </div>
    <p class="card-sub" style="margin-top:12px">Give-and-get ledger: ${alum.ledger?.answers_given ?? 0} answers · ${alum.ledger?.meetings_hosted ?? 0} meetings · ${alum.ledger?.credits ?? 0} credit. Credit moves your own questions up the queue, nobody is blocked from asking.</p>`;
}

function policyRow(key, valueHtml) {
  return `<div class="policy-row"><span class="policy-key">${key}</span><span class="policy-val">${valueHtml}</span></div>`;
}

function closeDrawer() {
  document.querySelector('.drawer-scrim')?.remove();
  document.getElementById('policy-drawer')?.remove();
}
