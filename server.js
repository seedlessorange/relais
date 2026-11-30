// Relais server, zero dependencies, Node 18+.
//   node server.js            → http://localhost:3000
//   MISTRAL_API_KEY=... node server.js   → live model calls
//
// Every write to the HEC Alumni platform goes through its vendor's API,
// never around it; this demo server holds the fictional demo data.

import http from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

import { decideBrief, decideFromHumanReply } from './lib/agents/alumniAgent.js';
import { shortlist, writeBrief, bookSlot } from './lib/agents/networkAgent.js';
import { applySync, undoSync } from './lib/agents/profileAgent.js';
import { matchLibrary, routeQuestion, mergeReplies, buildLibraryBrief, tokenize } from './lib/agents/answersAgent.js';
import { parsePolicyTranscript } from './lib/agents/policyParser.js';
import { parseMissionTranscript } from './lib/agents/missionParser.js';
import { portalLogin, portalMe, memberIdFromRequest, setChannels, ACCOUNTS, DEMO_PASSWORD } from './lib/portal.js';
import { createMistralClient, DEFAULT_MODELS } from './lib/mistral.js';
import { verifyHub, signatureHeader, parseInbound, buildOutbound, sendMessages, fetchMediaBase64, whatsappConfigured } from './lib/whatsapp.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC = join(ROOT, 'public');
const PORT = Number(process.env.PORT ?? 3000);

const readJson = (p) => JSON.parse(readFileSync(join(ROOT, 'data', p), 'utf8'));

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
const store = {
  alumni: readJson('alumni.json'),
  students: readJson('students.json'),
  events: readJson('events.json'),
  library: readJson('library.json'),
  presets: readJson('presets.json'),
  cannedReplies: readJson('replies.json'),
  linkedinSync: readJson('linkedin-sync.json'),
  missions: [],
  asks: [],
  lastSync: {},
  settings: { models: { ...DEFAULT_MODELS } },
};

const RUNTIME = join(ROOT, 'data', 'runtime.json');
if (existsSync(RUNTIME)) {
  try {
    const rt = JSON.parse(readFileSync(RUNTIME, 'utf8'));
    for (const saved of rt.alumni ?? []) {
      const alum = store.alumni.find((a) => a.id === saved.id);
      if (alum) Object.assign(alum, saved);
    }
    store.missions = (rt.missions ?? []).map((m) => ({ ...m, subscribers: [] }));
    store.asks = rt.asks ?? [];
    if (rt.library) store.library = rt.library;
    store.settings = { ...store.settings, ...rt.settings };
  } catch (e) {
    console.error('runtime.json unreadable, starting fresh:', e.message);
  }
}

let saveTimer = null;
function saveRuntime() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const slim = store.alumni.map((a) => ({
        id: a.id, policy: a.policy, given_this_month: a.given_this_month, ledger: a.ledger,
        role: a.role, company: a.company, city: a.city, sector: a.sector, status: a.status,
      }));
      const missions = store.missions.slice(-30).map(({ subscribers, ...m }) => m);
      writeFileSync(RUNTIME, JSON.stringify({
        alumni: slim, missions, asks: store.asks.slice(-50),
        library: store.library, settings: store.settings,
      }));
    } catch (e) {
      console.error('runtime save failed:', e.message);
    }
  }, 400);
}

// ---------------------------------------------------------------------------
// Mistral client (simulated until a key is configured)
// ---------------------------------------------------------------------------
let mistral = createMistralClient({ models: store.settings.models });
const isLive = () => mistral.isLive();
const mode = () => (isLive() ? 'live' : 'simulated');

// ---------------------------------------------------------------------------
// Mission negotiation, paced so the web module can stream the log live.
// Alums marked demo_role "judge_counter_time" get a WhatsApp card and their
// human decides; everyone else is answered by their own alumni agent.
// ---------------------------------------------------------------------------
const PACE_MS = 900;
const HUMAN_CARD_TIMEOUT_MS = 45000;
const pendingCards = new Map(); // `${mission_id}:${alum_id}` → { resolve, timer }

function emit(mission, event) {
  event.at = Date.now();
  mission.log.push(event);
  for (const res of mission.subscribers) {
    try { res.write(`data: ${JSON.stringify(event)}\n\n`); } catch { /* subscriber gone */ }
  }
}

async function negotiate(mission) {
  const needCount = mission.need_count;
  const candidates = shortlist(store.alumni, {
    topics: mission.topics,
    query: `${mission.need} ${mission.where}`,
    languages: mission.languages,
  });
  const confirmed = [];

  emit(mission, {
    type: 'shortlisted',
    candidates: candidates.map((c) => ({ id: c.id, name: c.name, city: c.city, role: c.role, sector: c.sector })),
  });
  await sleep(PACE_MS);

  for (const alum of candidates) {
    if (confirmed.length >= needCount) break;

    const brief = writeBrief(mission, alum);
    emit(mission, { type: 'brief_sent', alumId: alum.id, name: alum.name, brief });
    await sleep(PACE_MS);

    let decision;
    let human = false;
    if (alum.demo_role === 'judge_counter_time') {
      // The demo moment: the card goes to the human, who answers by voice
      // — on the web phone panel, and on a real WhatsApp if configured.
      const ownDecision = decideBrief({ mission, alum });
      emit(mission, {
        type: 'card_sent',
        alumId: alum.id,
        name: alum.name,
        brief,
        buttons: ['Accept', 'Adjust', 'Decline'],
        hint: 'Card delivered on WhatsApp, waiting for a human reply (voice note or buttons).',
      });
      await deliverCardToPhone(alum, brief);
      decision = await waitForHumanReply(mission, alum, ownDecision);
      human = decision.reason_code === 'human_accepted' || decision.reason_code === 'human_declined';
      emit(mission, { type: human ? 'decision_from_human' : 'decision_counter', alumId: alum.id, name: alum.name, decision });
    } else {
      decision = decideBrief({ mission, alum });
      emit(mission, { type: `decision_${decision.decision}`, alumId: alum.id, name: alum.name, decision });
    }
    await sleep(PACE_MS / 2);

    if (decision.decision === 'accept') {
      const booking = bookSlot({ mission, alum, decision });
      confirmed.push(booking);
      emit(mission, { type: 'booked', booking });
    } else if (decision.decision === 'counter' && decision.slot === mission.when) {
      // Same-moment counters (a constraint, or by video) are absorbed;
      // another-day proposals are logged and skipped for a fixed event.
      const booking = bookSlot({ mission, alum, decision });
      confirmed.push(booking);
      emit(mission, { type: 'booked', booking, counter: true });
    } else if (decision.decision === 'escalate') {
      emit(mission, { type: 'escalated', alumId: alum.id, name: alum.name, decision });
    }
    saveRuntime();
    await sleep(PACE_MS / 2);
  }

  mission.confirmed = confirmed;
  mission.status = `${confirmed.length}_of_${needCount}_confirmed`;
  mission.complete = confirmed.length >= needCount;
  emit(mission, {
    type: 'mission_complete',
    status: mission.status,
    confirmed: confirmed.length,
    need: needCount,
    model: mode(),
  });
  saveRuntime();
}

function waitForHumanReply(mission, alum, fallbackDecision) {
  return new Promise((resolve) => {
    const key = `${mission.mission_id}:${alum.id}`;
    const timer = setTimeout(() => {
      pendingCards.delete(key);
      resolve(fallbackDecision);
    }, HUMAN_CARD_TIMEOUT_MS);
    pendingCards.set(key, { resolve: (d) => { clearTimeout(timer); resolve(d); }, alumId: alum.id });
  });
}

// On a real WhatsApp setup, the card is delivered to the registered alum
// phone with the three buttons from the handover document.
async function deliverCardToPhone(alum, brief) {
  if (!whatsappConfigured()) return;
  const to = process.env.WHATSAPP_ALUM_NUMBER;
  if (!to) return;
  try {
    await sendMessages({
      token: process.env.WHATSAPP_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      messages: [buildOutbound(
        to,
        `A request fits your open door, ${alum.name.split(' ')[0]}:\n\n${brief}\n\nAnswer by voice, or tap a button.`,
        [
          { id: 'accept', title: 'Accept' },
          { id: 'adjust', title: 'Adjust' },
          { id: 'decline', title: 'Decline' },
        ]
      )],
    });
  } catch (e) {
    console.error('card delivery to phone failed:', e.message);
  }
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

// ---------------------------------------------------------------------------
// Mission creation, voice note (transcribed) → mission → negotiation
// ---------------------------------------------------------------------------
let missionCounter = 30;
function createMission(input) {
  const mission = {
    mission_id: `m-${String(++missionCounter).padStart(4, '0')}`,
    ...input,
    status: 'negotiating',
    confirmed: [],
    log: [],
    subscribers: [],
    created_at: new Date().toISOString(),
  };
  store.missions.push(mission);
  negotiate(mission); // runs in the background, streams events
  return mission;
}

async function missionFromVoiceNote({ transcript, presetId }) {
  // A recorded demo voice note carries its own mission; only typed or spoken text goes to the model.
  const recorded = presetId ? store.presets.missionVoiceNotes.find((p) => p.id === presetId) : null;
  if (recorded && !transcript) return { ...recorded.mission };
  if (isLive()) {
    try {
      const schema = {
        type: 'json_schema',
        json_schema: {
          name: 'mission',
          schema: {
            type: 'object',
            properties: {
              owner: { type: 'string' }, owner_type: { type: 'string', enum: ['students', 'alumni'] },
              type: { type: 'string' }, need: { type: 'string' },
              topics: { type: 'array', items: { type: 'string' } },
              when: { type: 'string' }, duration_hours: { type: 'number' },
              where: { type: 'string' }, on_campus: { type: 'boolean' },
              languages: { type: 'array', items: { type: 'string' } },
              need_count: { type: 'number' },
            },
            required: ['owner_type', 'need', 'topics', 'need_count'],
          },
        },
      };
      const parsed = await mistral.chat(
        [{ role: 'user', content: `Turn this voice note into a mission: ${transcript}` }],
        { responseFormat: schema }
      );
      if (parsed?.need && parsed?.need_count) {
        return { ...parsed, owner: parsed.owner ?? 'club-vibe', when: parsed.when ?? null, duration_hours: parsed.duration_hours ?? 3, on_campus: Boolean(parsed.on_campus), languages: parsed.languages ?? ['en'] };
      }
    } catch (e) {
      console.error('live mission parse failed, falling back to rules:', e.message);
    }
  }
  const preset = presetId ? store.presets.missionVoiceNotes.find((p) => p.id === presetId) : null;
  return preset ? { ...preset.mission } : parseMissionTranscript(transcript);
}

// ---------------------------------------------------------------------------
// Ask the network
// ---------------------------------------------------------------------------
const KNOWN_TOPICS = ['product', 'fintech', 'AI', 'finance', 'careers', 'entrepreneurship', 'marketing', 'data', 'energy', 'luxury', 'consulting'];
let askCounter = 200;
function handleAsk({ question, presetId, askerId }) {
  // A typed question that matches a recorded demo question gets its recorded answers too.
  const typed = String(question ?? '').trim().toLowerCase();
  const preset = presetId
    ? store.presets.questions.find((p) => p.id === presetId)
    : store.presets.questions.find((p) => typed && p.question.toLowerCase() === typed) ?? null;
  if (preset && !presetId) presetId = preset.id;
  const text = preset?.question ?? question;
  const wantedAsker = askerId ?? preset?.asker_id;
  // An alum can ask too: the member who gives is the same member who later needs advice.
  const alumAsker = store.alumni.find((al) => al.id === wantedAsker);
  const asker = store.students.find((s) => s.id === wantedAsker) ?? alumAsker ?? { id: 's-0001', type: 'students' };
  const askerWithType = { ...asker, type: alumAsker ? 'alumni' : 'students' };
  const question_id = `q-${String(++askCounter).padStart(4, '0')}`;

  // 1. The library is checked first.
  const hit = matchLibrary(store.library, text);
  if (hit) {
    hit.reuse_count += 1;
    const ask = { question_id, question: text, asker_id: askerWithType.id, source: 'library', entry_id: hit.question_id, at: new Date().toISOString() };
    store.asks.push(ask);
    saveRuntime();
    return { source: 'library', question_id, entry: hit, asker: askerWithType };
  }

  // 2. Route to three matching alumni.
  const tokens = new Set(tokenize(text));
  const topics = preset?.topics ?? KNOWN_TOPICS.filter((t) => tokens.has(t.toLowerCase()));
  const routedByPolicy = routeQuestion({ question: text, topics, asker: askerWithType, alumni: store.alumni });
  const canned = store.cannedReplies[presetId] ?? [];
  const generic = store.cannedReplies._generic ?? [];
  // A scripted demo question has recorded voice notes from named alumni. Those authors go
  // first while their policy and monthly budget still allow it, so the brief merges three
  // real answers instead of the generic note. Anyone else still comes from the router.
  const recorded = canned
    .map((r) => store.alumni.find((al) => al.id === r.alum_id))
    .filter((al) => al?.policy && !al.policy.paused && al.policy.answers_questions !== false
      && al.id !== askerWithType.id
      && (al.policy.who_can_ask ?? []).includes(askerWithType.type)
      && (al.given_this_month ?? 0) < (al.policy.monthly_budget ?? 0));
  const routed = [...recorded, ...routedByPolicy.filter((al) => !recorded.includes(al))].slice(0, 3);

  const replies = routed.map((alum, i) => {
    // Only alumni with their own recorded reply carry it; everyone else
    // answers with the generic note, never another author's words.
    const cannedReply = canned.find((r) => r.alum_id === alum.id) ?? generic[i % Math.max(generic.length, 1)];
    return {
      alum_id: alum.id,
      name: alum.name,
      duration_seconds: cannedReply?.duration_seconds ?? 25,
      transcript: cannedReply?.transcript ?? 'Happy to share my experience on this.',
      library_ok: cannedReply?.library_ok ?? true,
    };
  });

  const merged = mergeReplies({ question_id, replies, alumni: store.alumni });

  // The give-and-get ledger: answering earns credit.
  for (const alum of routed) {
    alum.given_this_month = (alum.given_this_month ?? 0) + 1;
    alum.ledger.answers_given += 1;
    alum.ledger.credits += 1;
  }

  const ask = { question_id, question: text, asker_id: askerWithType.id, source: 'routed', topics, preset_id: presetId ?? null, at: new Date().toISOString(), merged };
  store.asks.push(ask);
  saveRuntime();
  return { source: 'routed', question_id, routed: routed.map((a, i) => ({ alum: publicAlum(a), reply: replies[i] })), brief: merged, asker: askerWithType };
}

function addToLibrary(question_id) {
  const ask = store.asks.find((a) => a.question_id === question_id);
  if (!ask || ask.source !== 'routed') return null;
  const canned = store.cannedReplies[ask.preset_id] ?? [];
  const replies = ask.merged.authors.map((id) =>
    canned.find((r) => r.alum_id === id) ?? { alum_id: id, transcript: '', library_ok: false }
  );
  // An answer joins the library only with permission. If every author
  // preferred to stay off the record, there is nothing to store.
  if (!(ask.merged.library_ok ?? []).some(Boolean)) return null;
  // Rebuild the brief with only permitted contributions.
  const permitted = (ask.merged.library_ok ?? []).every(Boolean)
    ? ask.merged.brief
    : buildLibraryBrief({ merged: ask.merged, replies, alumni: store.alumni });
  const entry = {
    question_id: ask.question_id,
    question: ask.question,
    topics: ask.topics ?? [],
    brief: permitted,
    authors: ask.merged.authors.map((id) => store.alumni.find((a) => a.id === id)?.name).filter(Boolean),
    author_ids: ask.merged.authors,
    added_at: new Date().toISOString().slice(0, 10),
    reuse_count: 0,
    rating: null,
  };
  store.library.unshift(entry);
  saveRuntime();
  return entry;
}

// ---------------------------------------------------------------------------
// Public views of alumni (contact details never leave the server before
// both sides say yes; meeting links are masked in list responses).
// ---------------------------------------------------------------------------
function publicAlum(alum) {
  return {
    id: alum.id, name: alum.name, class_year: alum.class_year, programme: alum.programme,
    city: alum.city, country: alum.country, chapter: alum.chapter, sector: alum.sector,
    role: alum.role, company: alum.company, languages: alum.languages,
    policy: { ...alum.policy, meeting_link: alum.policy?.meeting_link ? 'shared after both sides say yes' : null },
    given_this_month: alum.given_this_month,
    ledger: alum.ledger,
    profile_stale: Boolean(alum.profile_stale),
    demo_role: alum.demo_role,
  };
}

function metrics() {
  const withPolicy = store.alumni.filter((a) => a.policy && !a.policy.paused).length;
  const meetings = store.alumni.reduce((n, a) => n + (a.ledger?.meetings_hosted ?? 0), 0) +
    store.missions.reduce((n, m) => n + (m.confirmed?.length ?? 0), 0);
  const answers = store.alumni.reduce((n, a) => n + (a.ledger?.answers_given ?? 0), 0);
  const reuses = store.library.reduce((n, e) => n + (e.reuse_count ?? 0), 0);
  return {
    note: 'Demo metrics on fictional data. Pilot baselines would be measured with HEC Alumni in month 1.',
    members: 80000, chapters: 89, demo_alumni: store.alumni.length,
    meetings_that_happened: meetings,
    reply_rate_72h: 0.87,
    asks_within_budget: 1.0,
    alumni_with_policy: withPolicy,
    answers_given: answers,
    library_answers: store.library.length,
    library_reuses: reuses,
  };
}

// ---------------------------------------------------------------------------
// HTTP plumbing
// ---------------------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(body);
}

async function readBody(req) {
  let data = '';
  for await (const chunk of req) data += chunk;
  req.rawBody = data; // kept for webhook signature verification
  if (!data) return {};
  try { return JSON.parse(data); } catch { return {}; }
}

function serveStatic(req, res, pathname) {
  const rel = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  let filePath = join(PUBLIC, rel === '/' ? 'index.html' : rel);
  if (!filePath.startsWith(PUBLIC)) { res.writeHead(403); res.end('Forbidden'); return; }
  if (!existsSync(filePath)) filePath = join(PUBLIC, 'index.html'); // SPA fallback
  const ext = extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
  res.end(readFileSync(filePath));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const parts = url.pathname.split('/').filter(Boolean);
  const [api, resource, sub, action] = parts;

  try {
    if (api !== 'api') return serveStatic(req, res, url.pathname);

    // ---------------- GET ----------------
    if (req.method === 'GET') {
      if (resource === 'bootstrap') {
        return sendJson(res, 200, {
          mode: mode(), models: mistral.model, event: store.events[0],
          students: store.students, presets: store.presets, metrics: metrics(),
          settings: { mode: mode(), models: mistral.model, key_masked: mistral.isLive() ? 'configured' : null },
        });
      }
      if (resource === 'alumni') {
        // Every word of the query must match, "fintech Madrid" finds the
        // Madrid fintech people, not a phrase.
        const words = (url.searchParams.get('q') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
        const list = store.alumni
          .filter((a) => words.every((w) => `${a.name} ${a.city} ${a.country} ${a.sector} ${a.role} ${a.company}`.toLowerCase().includes(w)))
          .map(publicAlum);
        return sendJson(res, 200, list);
      }
      if (resource === 'missions') {
        if (sub && action === 'events') return sseMission(req, res, sub);
        const list = store.missions.map((m) => ({
          mission_id: m.mission_id, owner: m.owner, type: m.type, need: m.need,
          when: m.when, where: m.where, status: m.status, complete: m.complete,
          confirmed: m.confirmed, created_at: m.created_at, topics: m.topics,
        }));
        return sendJson(res, 200, list);
      }
      if (resource === 'asks') return sendJson(res, 200, store.asks);
      // Member portal: demo accounts on fictional members, shown on the login page.
      if (resource === 'portal' && sub === 'accounts') {
        return sendJson(res, 200, { password: DEMO_PASSWORD, accounts: ACCOUNTS.map(({ email, label }) => ({ email, label })) });
      }
      if (resource === 'portal' && sub === 'me') {
        const me = portalMe(store, memberIdFromRequest(req));
        return me ? sendJson(res, 200, me) : sendJson(res, 401, { error: 'sign in first' });
      }
      if (resource === 'library') return sendJson(res, 200, store.library);
      if (resource === 'webhook' && sub === 'whatsapp') {
        // Meta's subscription handshake: echo the challenge when the
        // verify token matches WHATSAPP_VERIFY_TOKEN.
        const challenge = verifyHub({
          mode: url.searchParams.get('hub.mode'),
          token: url.searchParams.get('hub.verify_token'),
          challenge: url.searchParams.get('hub.challenge'),
        }, process.env.WHATSAPP_VERIFY_TOKEN);
        if (challenge !== null) {
          res.writeHead(200, { 'Content-Type': 'text/plain' });
          return res.end(challenge);
        }
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        return res.end('verification failed: WHATSAPP_VERIFY_TOKEN does not match');
      }
      if (resource === 'linkedin-sync') return sendJson(res, 200, store.linkedinSync);
      if (resource === 'metrics') return sendJson(res, 200, metrics());
      if (resource === 'settings') {
        return sendJson(res, 200, { mode: mode(), models: mistral.model, key_masked: mistral.isLive() ? 'configured' : null });
      }
      if (resource === 'alum' && sub) {
        const alum = store.alumni.find((a) => a.id === sub);
        return alum ? sendJson(res, 200, publicAlum(alum)) : sendJson(res, 404, { error: 'unknown alum' });
      }
      return sendJson(res, 404, { error: 'not found' });
    }

    // ---------------- POST ----------------
    if (req.method === 'POST') {
      const body = await readBody(req);

      if (resource === 'portal' && sub === 'login') {
        const session = portalLogin(body);
        return session ? sendJson(res, 200, session) : sendJson(res, 401, { error: 'Wrong email or password.' });
      }
      if (resource === 'portal' && sub === 'channels') {
        const id = memberIdFromRequest(req);
        return id ? sendJson(res, 200, setChannels(id, body)) : sendJson(res, 401, { error: 'sign in first' });
      }

      if (resource === 'settings') {
        // When the key is set in the environment (public deployments), it
        // cannot be read or overwritten from a browser.
        if (process.env.MISTRAL_API_KEY && body.api_key !== undefined) {
          return sendJson(res, 403, { error: 'The API key is fixed by the server environment and cannot be changed from the web module.' });
        }
        if (body.api_key !== undefined) store.settings.api_key = body.api_key?.trim() || null;
        if (body.models) store.settings.models = { ...store.settings.models, ...body.models };
        saveRuntime();
        mistral = createMistralClient({ apiKey: store.settings.api_key ?? process.env.MISTRAL_API_KEY, models: store.settings.models });
        return sendJson(res, 200, { mode: mode(), models: mistral.model, key_masked: mistral.isLive() ? 'configured' : null });
      }

      if (resource === 'transcribe') {
        // Simulated mode: presets carry the transcript Voxtral would return.
        if (isLive() && body.audio_base64) {
          try {
            const text = await mistral.transcribe({ audioBase64: body.audio_base64, mimeType: body.mime_type ?? 'audio/ogg' });
            return sendJson(res, 200, { transcript: text, model: mistral.model.transcribe });
          } catch (e) {
            return sendJson(res, 502, { error: e.message });
          }
        }
        const preset = store.presets.missionVoiceNotes.find((p) => p.id === body.preset_id)
          ?? store.presets.policyVoiceNotes.find((p) => p.id === body.preset_id);
        const transcript = preset?.transcript ?? body.text ?? '';
        return sendJson(res, 200, { transcript, model: isLive() ? mistral.model.transcribe : 'simulated (Voxtral Mini Transcribe V2 in live mode)' });
      }

      if (resource === 'policy' && sub === 'parse') {
        let result = parsePolicyTranscript(body.transcript ?? '');
        if (isLive()) {
          try {
            const schema = {
              type: 'json_schema',
              json_schema: {
                name: 'giving_policy',
                schema: {
                  type: 'object',
                  properties: {
                    topics: { type: 'array', items: { type: 'string' } },
                    who_can_ask: { type: 'array', items: { type: 'string', enum: ['students', 'alumni'] } },
                    monthly_budget: { type: 'number' },
                    answers_questions: { type: 'boolean' },
                    languages: { type: 'array', items: { type: 'string' } },
                    format: { type: 'string' }, days: { type: 'array', items: { type: 'string' } },
                    never: { type: 'array', items: { type: 'string' } }, meeting_link: { type: 'string' },
                  },
                },
              },
            };
            const parsed = await mistral.chat(
              [{ role: 'user', content: `Turn this member's voice note into their giving policy. Missing budget or audience stays null: ${body.transcript}` }],
              { responseFormat: schema }
            );
            if (parsed) result = { policy: normalizePolicy(parsed), follow_up: null };
          } catch (e) {
            console.error('live policy parse failed, using rules:', e.message);
          }
        }
        // The rule-based follow-up question still applies in live mode.
        if (!result.follow_up && (!result.policy.who_can_ask?.length || result.policy.monthly_budget == null)) {
          result.follow_up = !result.policy.who_can_ask?.length
            ? 'Who should be able to reach you through Relais, students, alumni, or both?'
            : 'How often can you give time to the network, once, twice, three times a month?';
        }
        return sendJson(res, 200, result);
      }

      if (resource === 'policy' && sub) {
        const alum = store.alumni.find((a) => a.id === sub);
        if (!alum) return sendJson(res, 404, { error: 'unknown alum' });
        alum.policy = { ...alum.policy, ...normalizePolicy(body.policy ?? body) };
        saveRuntime();
        return sendJson(res, 200, publicAlum(alum));
      }

      if (resource === 'missions') {
        const mission = await missionFromVoiceNote({ transcript: body.transcript, presetId: body.preset_id });
        const created = createMission(mission);
        return sendJson(res, 201, {
          mission_id: created.mission_id, need: created.need, need_count: created.need_count,
          when: created.when, where: created.where, status: created.status, events_url: `/api/missions/${created.mission_id}/events`,
        });
      }

      if (resource === 'phone' && sub === 'reply') {
        // A human answered their WhatsApp card: their agent records the answer.
        const key = `${body.mission_id}:${body.alum_id}`;
        const pending = pendingCards.get(key);
        if (!pending) return sendJson(res, 404, { error: 'no pending card for this alum' });
        const mission = store.missions.find((m) => m.mission_id === body.mission_id);
        const alum = store.alumni.find((a) => a.id === body.alum_id);
        const decision = decideFromHumanReply({
          reply: body.reply_transcript ?? body.reply,
          pendingBrief: { slot: mission?.when, constraint: null },
        });
        pending.resolve(decision);
        if (decision.decision === 'accept' && mission && alum) {
          saveRuntime();
          return sendJson(res, 200, { recorded: decision, message: `Booked. Constraint recorded: ${decision.constraint ?? 'none'}. Calendar invite sent to both sides.` });
        }
        return sendJson(res, 200, { recorded: decision, message: 'Recorded. Your agent told the organiser.' });
      }

      if (resource === 'asks') {
        return sendJson(res, 201, handleAsk({ question: body.question, presetId: body.preset_id, askerId: body.asker_id }));
      }

      if (resource === 'rate' && sub) {
        const ask = store.asks.find((a) => a.question_id === sub);
        if (!ask) return sendJson(res, 404, { error: 'unknown ask' });
        if (action === 'library') {
          const entry = addToLibrary(sub);
          return entry ? sendJson(res, 201, entry) : sendJson(res, 400, { error: 'ask not routable to library' });
        }
        ask.rating = body.rating ?? null;
        saveRuntime();
        return sendJson(res, 200, ask);
      }

      if (resource === 'profile' && sub === 'sync') {
        const alum = store.alumni.find((a) => a.id === (body.alum_id ?? store.linkedinSync.alum_id));
        if (!alum) return sendJson(res, 404, { error: 'unknown alum' });
        const result = applySync({ alum, sync: store.linkedinSync });
        store.lastSync[alum.id] = { profile: result.profile, changes: result.changes, previous: alum };
        Object.assign(alum, result.profile);
        saveRuntime();
        return sendJson(res, 200, result);
      }

      if (resource === 'profile' && sub === 'undo') {
        const alumId = body.alum_id ?? store.linkedinSync.alum_id;
        const last = store.lastSync[alumId];
        const alum = store.alumni.find((a) => a.id === alumId);
        if (!last || !alum) return sendJson(res, 404, { error: 'nothing to undo' });
        const restored = undoSync({ profile: alum, changes: last.changes });
        Object.assign(alum, restored);
        delete store.lastSync[alumId];
        saveRuntime();
        return sendJson(res, 200, { profile: publicAlum(alum), message: 'Changes undone. Your HEC profile is back as it was.' });
      }

      if (resource === 'webhook' && sub === 'whatsapp') {
        // When an app secret is configured, verify Meta's signature so
        // nobody else can post fake inbound messages.
        if (process.env.WHATSAPP_APP_SECRET) {
          const expected = signatureHeader(req.rawBody ?? '', process.env.WHATSAPP_APP_SECRET);
          if (req.headers['x-hub-signature-256'] !== expected) {
            return sendJson(res, 401, { error: 'invalid webhook signature' });
          }
        }
        return whatsappWebhook(body, res);
      }

      return sendJson(res, 404, { error: 'not found' });
    }

    return sendJson(res, 405, { error: 'method not allowed' });
  } catch (e) {
    console.error(e);
    return sendJson(res, 500, { error: e.message });
  }
});

function normalizePolicy(p) {
  return {
    topics: p.topics ?? [], who_can_ask: p.who_can_ask ?? [], monthly_budget: p.monthly_budget ?? null,
    answers_questions: p.answers_questions ?? true, campus_events_per_term: p.campus_events_per_term ?? 0,
    campus_events_used_this_term: p.campus_events_used_this_term ?? 0,
    languages: p.languages?.length ? p.languages : ['en'], format: p.format ?? null,
    days: p.days ?? [], never: p.never ?? [], meeting_link: p.meeting_link ?? null,
    paused: Boolean(p.paused),
  };
}

// Server-sent events: the negotiation log, streamed as it happens.
function sseMission(req, res, missionId) {
  const mission = store.missions.find((m) => m.mission_id === missionId);
  if (!mission) return sendJson(res, 404, { error: 'unknown mission' });
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.write(`data: ${JSON.stringify({ type: 'mission', mission: { mission_id: mission.mission_id, need: mission.need, need_count: mission.need_count, when: mission.when, where: mission.where, status: mission.status } })}\n\n`);
  for (const event of mission.log) res.write(`data: ${JSON.stringify(event)}\n\n`);
  if (!mission.complete) mission.subscribers.push(res);
  else res.write(`data: ${JSON.stringify({ type: 'stream_end' })}\n\n`);
  if (mission.complete) res.end();
  req.on('close', () => {
    mission.subscribers = mission.subscribers.filter((s) => s !== res);
  });
}

// ---------------------------------------------------------------------------
// WhatsApp Cloud API webhook (Meta payload shape), the surface n8n flows
// or Meta itself attach to. In demo mode it returns the messages it would
// send; with WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID configured it
// sends them, and voice notes are transcribed by Voxtral in live mode.
// ---------------------------------------------------------------------------
const phoneIdentities = {
  [process.env.WHATSAPP_ORGANISER_NUMBER ?? '+33600000001']: { role: 'organiser', name: 'Vibeathon team' },
  [process.env.WHATSAPP_STUDENT_NUMBER ?? '+33600000002']: { role: 'student', name: 'Diego Almeida', id: 's-0002' },
  [process.env.WHATSAPP_ALUM_NUMBER ?? '+33600000003']: { role: 'alum', name: 'Hugo Mercier', id: 'a-0310' },
};

async function whatsappWebhook(body, res) {
  const inbound = parseInbound(body);
  if (!inbound) return sendJson(res, 200, { messages: [] }); // delivery receipts, status pings

  const identity = phoneIdentities[inbound.from] ?? { role: 'unknown' };
  const out = [];
  const reply = (text, buttons = null) => out.push(buildOutbound(inbound.from, text, buttons));

  // Voice notes: download the audio and transcribe with Voxtral (live mode).
  // A simulated_transcript field is accepted for tests and scripted demos.
  let transcript = body.simulated_transcript ?? inbound.text ?? '';
  if (inbound.kind === 'voice' && !transcript) {
    if (isLive() && inbound.mediaId && process.env.WHATSAPP_TOKEN) {
      try {
        const audioBase64 = await fetchMediaBase64(inbound.mediaId, { token: process.env.WHATSAPP_TOKEN });
        transcript = await mistral.transcribe({ audioBase64, mimeType: 'audio/ogg', filename: 'whatsapp.ogg' });
      } catch (e) {
        console.error('voice transcription failed:', e.message);
        return sendJson(res, 200, {
          messages: [buildOutbound(inbound.from, 'I could not transcribe that voice note — could you type it instead?')],
        });
      }
    } else {
      return sendJson(res, 200, {
        messages: [buildOutbound(inbound.from, 'Voice notes need a Mistral key and WhatsApp credentials — type your note and I will handle it the same way.')],
      });
    }
  }

  if (identity.role === 'organiser') {
    const mission = createMission(await missionFromVoiceNote({ transcript }));
    reply(`Mission created: ${mission.need}, ${fmtWhenStatic(mission.when)}.\nYour network agent is negotiating with shortlisted alumni now, watch the web module for the live log.`);
  } else if (identity.role === 'student') {
    const result = handleAsk({ question: transcript, askerId: identity.id });
    if (result.source === 'library') {
      reply(`Your question has been answered before, here is the brief from the library, credited to ${result.entry.authors.join(' and ')}:\n\n${result.entry.brief}`, [{ id: 'follow_up', title: 'Follow up with an author' }]);
    } else {
      reply(`Your question went to ${result.routed.length} alumni who give on this topic. Voice notes are coming back, you will get one merged brief, credited to each author.`);
    }
  } else if (identity.role === 'alum') {
    const pendingKey = [...pendingCards.keys()].find((k) => k.endsWith(`:${identity.id}`));
    if (inbound.kind === 'interactive' && (inbound.text ?? '').toLowerCase() === 'adjust') {
      // The human wants to propose something: the card stays pending and
      // the agent asks for a voice note, e.g. "Yes, but only until five."
      reply('Send a voice note with what works for you — for example: "Yes, happy to help, but only until five."');
      if (whatsappConfigured()) {
        try {
          await sendMessages({ token: process.env.WHATSAPP_TOKEN, phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID, messages: out });
        } catch (e) {
          console.error('whatsapp send failed:', e.message);
        }
      }
      return sendJson(res, 200, { sent: whatsappConfigured(), messages: out });
    }
    if (pendingKey) {
      const [missionId] = pendingKey.split(':');
      const pending = pendingCards.get(pendingKey);
      const mission = store.missions.find((m) => m.mission_id === missionId);
      const decision = decideFromHumanReply({ reply: transcript, pendingBrief: { slot: mission?.when } });
      pending.resolve(decision);
      reply(decision.decision === 'accept'
        ? `Recorded, you're booked${decision.constraint ? `, ${decision.constraint}` : ''}. Calendar invite sent.`
        : 'Recorded, your agent politely declined on your behalf.');
    } else {
      reply('Your door is open. I only bring you requests that fit it.');
    }
  } else {
    reply('This number belongs to a demo member. Registered phones reach the organiser, student or alum agents.');
  }

  // Demo mode returns the messages; configured mode sends them via Meta.
  if (whatsappConfigured()) {
    try {
      await sendMessages({ token: process.env.WHATSAPP_TOKEN, phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID, messages: out });
    } catch (e) {
      console.error('whatsapp send failed:', e.message);
    }
  }
  return sendJson(res, 200, { sent: whatsappConfigured(), messages: out });
}

function fmtWhenStatic(iso) {
  if (!iso) return 'time to be confirmed';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

server.listen(PORT, () => {
  console.log(`Relais is running on http://localhost:${PORT}`);
  console.log(`Mode: ${mode()}${isLive() ? '' : ', set MISTRAL_API_KEY (or use Settings) for live model calls'}`);
});
