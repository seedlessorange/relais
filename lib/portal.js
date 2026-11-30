// The member portal: a signed-in view of Relais for one member.
// Demo accounts only. Every member here is fictional, and the password is
// shown on the login page, so this proves the product shape, not security.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Fictional extras (requests waiting, thanks, chapter, LinkedIn, channels) so a
// signed-in view looks like a few months of use.
const DEMO = JSON.parse(readFileSync(new URL('../data/portal-demo.json', import.meta.url), 'utf8'));
const CHANNELS = ['app', 'whatsapp', 'email', 'slack', 'teams', 'telegram'];
const ROUTES = ['needs_you', 'answers', 'digest', 'invites'];
const channelState = new Map();

function channelsFor(id) {
  const base = DEMO[id]?.channels ?? { connected: { app: true }, routes: {} };
  return channelState.get(id) ?? structuredClone(base);
}

/** Save where Relais reaches a member: which places are connected, and what goes where. */
export function setChannels(id, body) {
  const now = channelsFor(id);
  for (const c of CHANNELS) if (typeof body?.connected?.[c] === 'boolean') now.connected[c] = body.connected[c];
  now.connected.app = true;
  for (const r of ROUTES) {
    const to = body?.routes?.[r];
    if (CHANNELS.includes(to)) now.routes[r] = to;
    if (!now.connected[now.routes[r]]) now.routes[r] = 'app';
  }
  channelState.set(id, now);
  return now;
}

const SECRET = process.env.PORTAL_SECRET ?? 'relais-demo-portal';
export const DEMO_PASSWORD = 'Relais2026';
export const ACCOUNTS = [
  { email: 'ines@relais.example', member_id: 'a-0142', label: 'Alum, Head of Product in Madrid' },
  { email: 'hugo@relais.example', member_id: 'a-0310', label: 'Alum, Engineering Lead in London' },
  { email: 'diego@relais.example', member_id: 's-0002', label: 'Student, MBA 2027' },
];

const mac = (id) => createHmac('sha256', SECRET).update(id).digest('hex');
const sign = (id) => `${id}.${mac(id)}`;

function verify(token) {
  const [id, sig] = String(token ?? '').split('.');
  if (!id || !sig) return null;
  const expected = Buffer.from(mac(id));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : null;
}

export function portalLogin({ email, password }) {
  const account = ACCOUNTS.find((a) => a.email === String(email ?? '').trim().toLowerCase());
  if (!account || password !== DEMO_PASSWORD) return null;
  return { token: sign(account.member_id), member_id: account.member_id };
}

export function memberIdFromRequest(req) {
  const header = req.headers.authorization ?? '';
  return verify(header.startsWith('Bearer ') ? header.slice(7) : '');
}

const slimAlum = (a) => ({
  id: a.id, name: a.name, role: a.role, company: a.company, city: a.city,
  class_year: a.class_year, programme: a.programme,
  topics: a.policy?.topics ?? [], format: a.policy?.format ?? null,
  left_this_month: Math.max(0, (a.policy?.monthly_budget ?? 0) - (a.given_this_month ?? 0)),
});

/** Everything one signed-in member sees. Only their own policy carries a meeting link. */
export function portalMe(store, id) {
  const alum = store.alumni.find((a) => a.id === id);
  const student = store.students.find((s) => s.id === id);
  const member = alum ?? student;
  if (!member) return null;
  const kind = alum ? 'alum' : 'student';
  const nameOf = (alumId) => store.alumni.find((a) => a.id === alumId)?.name ?? alumId;

  const missions = store.missions
    .filter((m) => (kind === 'student' ? true : (m.confirmed ?? []).some((c) => (c.alum_id ?? c.id) === id)))
    .slice(-5).reverse()
    .map((m) => ({
      mission_id: m.mission_id, need: m.need, when: m.when, where: m.where, status: m.status,
      need_count: m.need_count ?? null, complete: Boolean(m.complete),
      confirmed: (m.confirmed ?? []).map((c) => ({ name: c.name ?? nameOf(c.alum_id ?? c.id), constraint: c.constraint ?? null })),
    }));

  const asked = store.asks.filter((a) => a.asker_id === id).slice(-5).reverse().map((a) => ({
    question_id: a.question_id, question: a.question, source: a.source,
    brief: a.merged?.brief ?? store.library.find((l) => l.question_id === a.entry_id)?.brief ?? null,
    authors: (a.merged?.authors ?? []).map(nameOf),
  }));
  const answered = store.asks.filter((a) => (a.merged?.authors ?? []).includes(id)).slice(-5).reverse()
    .map((a) => ({ question_id: a.question_id, question: a.question }));
  const library = store.library
    .filter((l) => (kind === 'alum' ? (l.author_ids ?? []).includes(id) : true))
    .slice(0, 4)
    .map((l) => ({ question_id: l.question_id, question: l.question, brief: l.brief, authors: l.authors, reuse_count: l.reuse_count, rating: l.rating }));

  let suggestions = [];
  if (kind === 'student') {
    const wants = new Set(member.asks ?? []);
    suggestions = store.alumni
      .filter((a) => a.policy && !a.policy.paused && (a.policy.who_can_ask ?? []).includes('students')
        && (a.given_this_month ?? 0) < (a.policy.monthly_budget ?? 0)
        && (a.policy.topics ?? []).some((t) => wants.has(t)))
      .sort((a, b) => Number(b.city === member.city) - Number(a.city === member.city))
      .slice(0, 3).map(slimAlum);
  } else {
    const topics = new Set(alum.policy?.topics ?? []);
    suggestions = store.students.filter((s) => (s.asks ?? []).some((t) => topics.has(t))).slice(0, 3)
      .map((s) => ({ id: s.id, name: s.name, programme: s.programme, year: s.year, city: s.city, asks: s.asks }));
  }

  return {
    kind,
    member: alum
      ? { id: alum.id, name: alum.name, class_year: alum.class_year, programme: alum.programme, city: alum.city,
          country: alum.country, chapter: alum.chapter, sector: alum.sector, role: alum.role, company: alum.company,
          languages: alum.languages, policy: alum.policy, given_this_month: alum.given_this_month ?? 0, ledger: alum.ledger ?? {} }
      : { ...student },
    missions, asked, answered, library, suggestions,
    demo: { ...(DEMO[id] ?? {}), channels: channelsFor(id) },
  };
}
