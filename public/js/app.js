// Relais web module — shell and hash router.

import { getJson } from './api.js';
import { initPhone, openPhone } from './phone.js';
import { renderHome } from './views/home.js';
import { renderMissions } from './views/missions.js';
import { renderAsk } from './views/ask.js';
import { renderDirectory } from './views/directory.js';
import { renderProfile } from './views/profile.js';
import { renderSettings } from './views/settings.js';

const stage = document.getElementById('stage');
const views = {
  home: renderHome,
  missions: renderMissions,
  ask: renderAsk,
  directory: renderDirectory,
  profile: renderProfile,
  settings: renderSettings,
};

let bootstrap = null;
export async function ensureBootstrap() {
  if (!bootstrap) bootstrap = await getJson('/api/bootstrap');
  return bootstrap;
}
export function refreshBootstrap() { bootstrap = null; }

function currentView() {
  const hash = location.hash.replace(/^#\//, '');
  return views[hash] ? hash : 'home';
}

async function route() {
  const name = currentView();
  document.querySelectorAll('.rail-link').forEach((a) => {
    a.classList.toggle('active', a.dataset.view === name);
  });
  stage.innerHTML = '';
  stage.scrollTo?.(0, 0);
  window.scrollTo(0, 0);
  try {
    await views[name](stage);
  } catch (e) {
    stage.innerHTML = `<div class="card"><p class="card-sub">Something went wrong loading this view.</p>
      <pre class="json">${escapeHtmlQuiet(e.message)}</pre></div>`;
  }
}

function escapeHtmlQuiet(s) {
  return String(s).replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

async function paintMode() {
  const b = await ensureBootstrap();
  const chip = document.getElementById('mode-chip');
  chip.textContent = b.mode === 'live'
    ? `LIVE · ${b.models.medium}`
    : 'SIMULATED · add a Mistral key in Settings';
  chip.classList.toggle('live', b.mode === 'live');
  chip.title = b.mode === 'live'
    ? 'Live model calls: Voxtral for voice, Mistral Medium for structured parsing'
    : 'Deterministic demo agents. Set MISTRAL_API_KEY or use Settings to go live.';
}

function togglePhone() {
  const phone = document.getElementById('phone');
  const open = phone.hasAttribute('hidden');
  if (open) phone.removeAttribute('hidden');
  else phone.setAttribute('hidden', '');
  document.body.classList.toggle('phone-open', open);
}

document.getElementById('phone-toggle').addEventListener('click', togglePhone);
document.getElementById('phone-close').addEventListener('click', togglePhone);
window.addEventListener('hashchange', route);

paintMode().then(() => {
  initPhone();
  route();
});
