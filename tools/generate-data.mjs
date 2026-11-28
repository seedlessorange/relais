// Generates the fictional Relais demo dataset.
// Run: node tools/generate-data.mjs
// All alumni, students, companies and events are fictional.

import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = resolve(ROOT, 'data');
mkdirSync(DATA, { recursive: true });

// Deterministic RNG so the dataset is reproducible.
let seed = 20261128;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const pickN = (arr, n) => {
  const copy = [...arr];
  const out = [];
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0]);
  return out;
};

const NAMES = [
  'Inès Moreau', 'Alejandro Ruiz', 'Sofia Lindqvist', 'Rajiv Menon', 'Thomas Lemaire',
  'Amara Diallo', 'Lucas Fontaine', 'Chiara Rossi', 'Mehdi Bensaïd', 'Hannah Weber',
  'Pierre-Yves Castel', 'Júlia Ferreira', 'Nikolai Ivanov', 'Élodie Garnier', 'Kwame Mensah',
  'Yuki Tanaka', 'Marc-Antoine Dupuis', 'Freya Nilsen', 'Isabela Costa', 'Hugo Mercier',
  'Nadia Cherif', 'Oliver Brandt', 'Solène Pichon', 'David Rosenblum', 'Anaïs Leclerc',
  'João Pereira', 'Mei-Ling Chau', 'Guillaume Ferrand', 'Ingrid Sørensen', 'Karim Haddad',
  'Béatrice Marchal', "Sean O'Malley", 'Valentina Ricci', 'Étienne Bouvier', 'Priya Sharma',
  'Johan Vermeulen', 'Léa Vasseur', 'Tomás Herrera', 'Astrid Vogel', 'François-Xavier Nodot',
  'Zainab Al-Farsi', 'Charles de Vallon', 'Hana Kobayashi', 'Olivier Santini', 'Mathilde Joubert',
  'Diego Fuentes', 'Emma Källström', 'Samir Bouzid', 'Constance Aubriot', 'Salomé Bertrand',
];

const CITIES = [
  ['Paris', 'France', 'fr'], ['London', 'United Kingdom', 'uk'], ['Madrid', 'Spain', 'es'],
  ['Singapore', 'Singapore', 'sg'], ['New York', 'United States', 'us'], ['Dubai', 'UAE', 'ae'],
  ['Berlin', 'Germany', 'de'], ['Zurich', 'Switzerland', 'ch'], ['Montréal', 'Canada', 'ca'],
  ['São Paulo', 'Brazil', 'br'], ['Casablanca', 'Morocco', 'ma'], ['Bengaluru', 'India', 'in'],
  ['Tokyo', 'Japan', 'jp'], ['Milan', 'Italy', 'it'], ['Geneva', 'Switzerland', 'ch'],
  ['Lisbon', 'Portugal', 'pt'], ['Amsterdam', 'Netherlands', 'nl'], ['Mumbai', 'India', 'in'],
  ['Stockholm', 'Sweden', 'se'], ['Dublin', 'Ireland', 'ie'],
];

const SECTORS = ['fintech', 'AI', 'consulting', 'private equity', 'luxury', 'energy', 'health', 'logistics', 'media', 'retail'];
const PROGRAMMES = ['Grande Ecole', 'MBA', 'MSc Financial Economics', 'MSc Marketing', 'MS Entrepreneurs', 'EMBA', 'MSc Data Science for Business'];
const ROLES = [
  'Product Manager', 'Founder & CEO', 'Partner', 'Investment Director', 'Head of Marketing',
  'Data Scientist', 'Managing Director', 'Head of Operations', 'Strategy Director', 'Engineering Lead',
];
const COMPANIES = [
  'Nimbus Pay', 'Lumen Analytics', 'Cartier Studio', 'Baltica Capital', 'Verdant Energy',
  'Kanso Health', 'Aurelia Partners', 'Ferro Logistics', 'Sable & Co', 'Onyx Ventures',
  'MistralWorks', 'Ligne Claire', 'Atelier Nord', 'Bravura Foods', 'Helix Robotics',
  'Prisme Media', 'Solstice Labs', 'Cédrat Bank', 'Vitesse Mobility', 'Quartz Retail',
];
const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt', 'ar', 'zh', 'ja', 'hi', 'sv'];
const TOPICS = ['product', 'fintech', 'AI', 'finance', 'careers', 'entrepreneurship', 'marketing', 'data', 'energy', 'luxury'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FORMATS = ['20 min video', '30 min video', 'coffee in person', 'call on request', 'voice note reply'];
const NEVER = ['recruiting asks', 'investment pitches', 'press requests', 'sales pitches', 'none'];

// IDs reserved for the hand-crafted demo alumni — never handed out twice.
const RESERVED_IDS = ['a-0077', 'a-0142', 'a-0310', 'a-0055', 'a-0019', 'a-0026', 'a-0033', 'a-0008', 'a-0021'];

const idPool = [];
for (let i = 1; i <= 300 && idPool.length < 60; i++) {
  const id = `a-${String(i).padStart(4, '0')}`;
  if (!RESERVED_IDS.includes(id)) idPool.push(id);
}
const nextId = () => idPool.shift();

const mkPolicy = (over = {}) => {
  const budget = 1 + Math.floor(rnd() * 3);
  return {
    topics: pickN(TOPICS, 1 + Math.floor(rnd() * 2)),
    who_can_ask: pickN(['students', 'alumni'], 1 + Math.floor(rnd() * 2)),
    monthly_budget: budget,
    answers_questions: rnd() > 0.25,
    campus_events_per_term: Math.floor(rnd() * 3),
    languages: ['en', ...(rnd() > 0.3 ? ['fr'] : []), ...(rnd() > 0.6 ? [pick(LANGS.slice(2))] : [])],
    format: pick(FORMATS),
    days: pickN(DAYS, 1 + Math.floor(rnd() * 3)),
    never: [pick(NEVER)],
    meeting_link: null,
    paused: false,
    ...over,
  };
};

// ---------------------------------------------------------------------------
// Demo-critical alumni (hand-crafted so the documented scenarios play out
// exactly: mission m-0031 negotiation, the Madrid PM question, the library).
// Ids a-0142 / a-0077 / a-0310 / a-0055 match the handover document.
// ---------------------------------------------------------------------------
const demoAlumni = [
  {
    id: 'a-0142', name: 'Inès Moreau', class_year: 2015, programme: 'MBA',
    city: 'Madrid', country: 'Spain', chapter: 'Spain', sector: 'fintech',
    role: 'Head of Product', company: 'Cédrat Bank', languages: ['en', 'es', 'fr'],
    policy: mkPolicy({
      topics: ['product', 'fintech'], who_can_ask: ['students', 'alumni'], monthly_budget: 2,
      answers_questions: true, campus_events_per_term: 1, languages: ['en', 'es', 'fr'],
      format: '20 min video', days: ['Tue', 'Sat'], never: ['recruiting asks'],
      meeting_link: 'https://cal.example/ines',
    }),
    given_this_month: 0, ledger: { answers_given: 7, meetings_hosted: 4, credits: 11 }, demo_role: 'judge_accept',
  },
  {
    id: 'a-0077', name: 'Alejandro Ruiz', class_year: 2010, programme: 'MSc Financial Economics',
    city: 'Madrid', country: 'Spain', chapter: 'Spain', sector: 'fintech',
    role: 'Investment Director', company: 'Baltica Capital', languages: ['en', 'es'],
    policy: mkPolicy({
      topics: ['fintech', 'finance'], who_can_ask: ['students', 'alumni'], monthly_budget: 2,
      answers_questions: true, campus_events_per_term: 1, languages: ['en', 'es'],
      format: '30 min video', days: ['Wed', 'Sat'], never: ['investment pitches'],
      meeting_link: 'https://cal.example/alejandro',
    }),
    given_this_month: 0, ledger: { answers_given: 12, meetings_hosted: 6, credits: 18 }, demo_role: 'judge_accept',
  },
  {
    id: 'a-0055', name: 'Élodie Garnier', class_year: 2018, programme: 'Grande Ecole',
    city: 'Paris', country: 'France', chapter: 'Paris', sector: 'AI',
    role: 'Product Manager', company: 'Lumen Analytics', languages: ['en', 'fr'],
    policy: mkPolicy({
      topics: ['product', 'AI', 'careers'], who_can_ask: ['students'], monthly_budget: 2,
      answers_questions: true, campus_events_per_term: 2, languages: ['en', 'fr'],
      format: '20 min video', days: ['Tue', 'Thu'], never: ['sales pitches'],
      meeting_link: 'https://cal.example/elodie',
    }),
    given_this_month: 0, ledger: { answers_given: 9, meetings_hosted: 3, credits: 12 }, demo_role: 'judge_accept',
  },
  {
    id: 'a-0310', name: 'Hugo Mercier', class_year: 2012, programme: 'MBA',
    city: 'London', country: 'United Kingdom', chapter: 'UK', sector: 'AI',
    role: 'Engineering Lead', company: 'Helix Robotics', languages: ['en', 'fr'],
    policy: mkPolicy({
      topics: ['AI', 'product'], who_can_ask: ['students', 'alumni'], monthly_budget: 1,
      answers_questions: true, campus_events_per_term: 1, languages: ['en', 'fr'],
      format: 'voice note reply', days: ['Fri', 'Sat'], never: ['recruiting asks'],
      meeting_link: 'https://cal.example/hugo', available_until: '17:00',
    }),
    given_this_month: 0, ledger: { answers_given: 15, meetings_hosted: 2, credits: 17 }, demo_role: 'judge_counter_time',
  },
  {
    id: 'a-0019', name: 'Béatrice Marchal', class_year: 2005, programme: 'Grande Ecole',
    city: 'Paris', country: 'France', chapter: 'Paris', sector: 'consulting',
    role: 'Partner', company: 'Sable & Co', languages: ['en', 'fr'],
    policy: mkPolicy({
      topics: ['finance', 'careers'], who_can_ask: ['students', 'alumni'], monthly_budget: 2,
      answers_questions: true, campus_events_per_term: 0, languages: ['en', 'fr'],
      format: '30 min video', days: ['Mon', 'Wed'], never: ['press requests'],
      meeting_link: 'https://cal.example/beatrice',
    }),
    given_this_month: 2, ledger: { answers_given: 21, meetings_hosted: 8, credits: 29 }, demo_role: 'judge_decline_budget',
  },
  {
    id: 'a-0026', name: 'Guillaume Ferrand', class_year: 2016, programme: 'MS Entrepreneurs',
    city: 'Lyon', country: 'France', chapter: 'Lyon', sector: 'fintech',
    role: 'Founder & CEO', company: 'Nimbus Pay', languages: ['en', 'fr'],
    policy: mkPolicy({
      topics: ['fintech', 'entrepreneurship'], who_can_ask: ['students', 'alumni'], monthly_budget: 3,
      answers_questions: true, campus_events_per_term: 2, languages: ['en', 'fr'],
      format: '20 min video', days: ['Tue', 'Sat'], never: ['investment pitches'],
      meeting_link: 'https://cal.example/guillaume', prefers_remote: true,
    }),
    given_this_month: 1, ledger: { answers_given: 6, meetings_hosted: 5, credits: 11 }, demo_role: 'judge_counter_video',
  },
  {
    id: 'a-0033', name: 'Priya Sharma', class_year: 2014, programme: 'MSc Data Science for Business',
    city: 'Bengaluru', country: 'India', chapter: 'India', sector: 'AI',
    role: 'Data Scientist', company: 'MistralWorks', languages: ['en', 'hi'],
    policy: mkPolicy({
      topics: ['AI', 'data'], who_can_ask: ['students'], monthly_budget: 2,
      answers_questions: true, campus_events_per_term: 1, languages: ['en', 'hi'],
      format: 'voice note reply', days: ['Sat'], never: ['recruiting asks'],
      meeting_link: 'https://cal.example/priya',
    }),
    given_this_month: 0, ledger: { answers_given: 10, meetings_hosted: 1, credits: 11 }, demo_role: 'judge_accept',
  },
  {
    id: 'a-0008', name: 'Chiara Rossi', class_year: 2019, programme: 'MSc Marketing',
    city: 'Milan', country: 'Italy', chapter: 'Italy', sector: 'luxury',
    role: 'Head of Marketing', company: 'Cartier Studio', languages: ['en', 'it'],
    policy: mkPolicy({
      topics: ['marketing', 'luxury'], who_can_ask: ['students'], monthly_budget: 1,
      answers_questions: true, campus_events_per_term: 0, languages: ['en', 'it'],
      format: 'coffee in person', days: ['Thu'], never: ['sales pitches'],
      meeting_link: 'https://cal.example/chiara',
    }),
    given_this_month: 0, ledger: { answers_given: 4, meetings_hosted: 2, credits: 6 }, demo_role: 'topic_mismatch',
  },
  {
    // The stale profile from the demo: MBA student, "Etudiant", empty job title, Madrid.
    id: 'a-0021', name: 'Camille Bonnet', class_year: 2026, programme: 'MBA',
    city: 'Madrid', country: 'Spain', chapter: 'Spain', sector: null,
    role: '', company: '', languages: ['fr', 'en'],
    status: 'Etudiant', profile_stale: true,
    policy: mkPolicy({
      topics: ['product'], who_can_ask: ['students'], monthly_budget: 1,
      answers_questions: false, campus_events_per_term: 0, languages: ['en', 'fr', 'es'],
      format: '20 min video', days: ['Tue'], never: ['recruiting asks'],
      meeting_link: null,
    }),
    given_this_month: 0, ledger: { answers_given: 0, meetings_hosted: 0, credits: 0 }, demo_role: 'stale_profile',
  },
];

// ---------------------------------------------------------------------------
// The remaining alumni, generated deterministically.
// ---------------------------------------------------------------------------
const usedNames = new Set(demoAlumni.map((a) => a.name));
const generated = [];
for (const name of NAMES) {
  if (usedNames.has(name)) continue;
  if (generated.length + demoAlumni.length >= 50) break;
  const [city, country] = pick(CITIES);
  const sector = pick(SECTORS);
  generated.push({
    id: nextId(),
    name,
    class_year: 1995 + Math.floor(rnd() * 30),
    programme: pick(PROGRAMMES),
    city, country,
    chapter: country,
    sector,
    role: pick(ROLES),
    company: pick(COMPANIES),
    languages: ['en', ...(rnd() > 0.4 ? ['fr'] : []), ...(rnd() > 0.7 ? [pick(LANGS.slice(2))] : [])],
    policy: mkPolicy(),
    given_this_month: Math.floor(rnd() * 3),
    ledger: {
      answers_given: Math.floor(rnd() * 20),
      meetings_hosted: Math.floor(rnd() * 8),
      credits: Math.floor(rnd() * 25),
    },
  });
}

const alumni = [...demoAlumni, ...generated]
  .map(({ demo_role, ...a }) => ({ ...a, demo_role: demo_role ?? null }))
  .sort((x, y) => x.id.localeCompare(y.id));

// ---------------------------------------------------------------------------
// Students (10, fictional)
// ---------------------------------------------------------------------------
const students = [
  { id: 's-0001', name: 'Léa Bonvalet', programme: 'MSc Marketing', year: 2027, city: 'Paris', asks: ['careers', 'marketing'] },
  { id: 's-0002', name: 'Diego Almeida', programme: 'MBA', year: 2027, city: 'Madrid', asks: ['product', 'fintech'] },
  { id: 's-0003', name: 'Anna Kovács', programme: 'Grande Ecole', year: 2028, city: 'Paris', asks: ['consulting', 'careers'] },
  { id: 's-0004', name: 'Ravi Patel', programme: 'MSc Financial Economics', year: 2026, city: 'London', asks: ['finance', 'fintech'] },
  { id: 's-0005', name: 'Chloé Bastien', programme: 'MS Entrepreneurs', year: 2027, city: 'Lyon', asks: ['entrepreneurship'] },
  { id: 's-0006', name: 'Jonas Weber', programme: 'MSc Data Science for Business', year: 2028, city: 'Berlin', asks: ['AI', 'data'] },
  { id: 's-0007', name: 'Aïcha Benkacem', programme: 'Grande Ecole', year: 2027, city: 'Casablanca', asks: ['energy', 'careers'] },
  { id: 's-0008', name: 'Marina Silva', programme: 'MBA', year: 2026, city: 'São Paulo', asks: ['luxury', 'marketing'] },
  { id: 's-0009', name: 'Kevin Zhao', programme: 'MSc Financial Economics', year: 2027, city: 'Singapore', asks: ['finance'] },
  { id: 's-0010', name: 'Solène Dubreuil', programme: 'Grande Ecole', year: 2028, city: 'Paris', asks: ['media', 'careers'] },
];

// ---------------------------------------------------------------------------
// The campus event from the demo (fictional).
// ---------------------------------------------------------------------------
const event = {
  event_id: 'e-0001',
  title: 'HEC Vibeathon 2026',
  type: 'hackathon',
  when: '2026-11-28T15:00',
  where: 'HEC Paris, Jouy-en-Josas',
  organiser: 'club-vibe',
  need: { role: 'judge', count: 5, topics: ['AI', 'finance'], note: 'AI or finance profiles welcome' },
  language: ['en'],
};

// ---------------------------------------------------------------------------
// Library of past answers (fictional). One entry is a deliberate near-match
// for a preset question so the library-first path can be demonstrated.
// ---------------------------------------------------------------------------
const byId = Object.fromEntries(alumni.map((a) => [a.id, a]));
const library = [
  {
    question_id: 'q-0004',
    question: 'How do I prepare for a first-round interview with a French consulting firm?',
    topics: ['consulting', 'careers'],
    brief:
      'Three alumni converge on this: (1) structure beats content — rehearse a top-down, MECE answer out loud, in French if the interview is in French, because fluency of structure is what partners listen for; (2) read the firm\'s last two public studies and quote one number, which signals genuine interest; (3) prepare a "spike" story — one domain where you are demonstrably stronger than your peers — because generalists are filtered last. Inès adds that mocking the interview twice with a classmate is worth more than any prep book.',
    authors: ['a-0019', 'a-0026', 'a-0142'].filter((id) => byId[id]).map((id) => byId[id].name),
    author_ids: ['a-0019', 'a-0026', 'a-0142'],
    added_at: '2026-09-14',
    reuse_count: 34,
    rating: 4.6,
  },
  {
    question_id: 'q-0009',
    question: 'Is it worth doing an MBA abroad when my employer offers a sponsored part-time option?',
    topics: ['careers'],
    brief:
      'The consensus among the three alumni: the network you buy with an MBA is geographic — if the roles you want next are in another country, go there in person; if you want to keep your current job trajectory, the part-time option plus a deliberate community effort (chapters, mentoring) gets 80% of the value. Hugo\'s counterpoint: he switched country and says the first six months of a full-time programme were the fastest trust-building of his career.',
    authors: ['a-0310', 'a-0055'].map((id) => byId[id].name),
    author_ids: ['a-0310', 'a-0055'],
    added_at: '2026-10-02',
    reuse_count: 18,
    rating: 4.4,
  },
  {
    question_id: 'q-0015',
    question: 'What should a first-time founder in France know about the BPI French Tech grant?',
    topics: ['entrepreneurship', 'fintech'],
    brief:
      'Guillaume, who went through it: apply before you incorporate is impossible, but apply within the first year — the jury weights novelty over revenue. Budget eight weeks of paperwork, and ask your accountant for the "statut JEI" first, since it unlocks tax relief that stacks with the grant. He adds that the regional committee sometimes moves faster than the national one.',
    authors: ['a-0026'].map((id) => byId[id].name),
    author_ids: ['a-0026'],
    added_at: '2026-10-21',
    reuse_count: 9,
    rating: 4.9,
  },
];

// ---------------------------------------------------------------------------
// LinkedIn changelog for the profile-sync demo (28-day window, fictional).
// Mirrors the Member Data Portability API shape: a snapshot plus changes.
// ---------------------------------------------------------------------------
const linkedinSync = {
  alum_id: 'a-0021',
  source: 'LinkedIn Member Data Portability API — changelog window 28 days',
  snapshot: {
    full_name: 'Camille Bonnet',
    headline: 'Senior Product Manager at Nimbus Pay',
    location: 'Madrid, Spain',
    current_role: 'Senior Product Manager',
    current_company: 'Nimbus Pay',
    industry: 'Financial services',
    since: '2026-10-01',
  },
  changes: [
    { field: 'role', from: '', to: 'Senior Product Manager', date: '2026-11-20', source: 'LinkedIn' },
    { field: 'company', from: '', to: 'Nimbus Pay', date: '2026-11-20', source: 'LinkedIn' },
    { field: 'sector', from: null, to: 'fintech', date: '2026-11-20', source: 'LinkedIn' },
    { field: 'status', from: 'Etudiant', to: 'Diplômée 2026', date: '2026-11-18', source: 'LinkedIn' },
  ],
};

writeFileSync(resolve(DATA, 'alumni.json'), JSON.stringify(alumni, null, 2));
writeFileSync(resolve(DATA, 'students.json'), JSON.stringify(students, null, 2));
writeFileSync(resolve(DATA, 'events.json'), JSON.stringify([event], null, 2));
writeFileSync(resolve(DATA, 'library.json'), JSON.stringify(library, null, 2));
writeFileSync(resolve(DATA, 'linkedin-sync.json'), JSON.stringify(linkedinSync, null, 2));

console.log(`alumni: ${alumni.length}  students: ${students.length}  library: ${library.length}`);
console.log('demo alumni:', demoAlumni.map((a) => `${a.id} ${a.name} (${a.demo_role})`).join('\n  '));
