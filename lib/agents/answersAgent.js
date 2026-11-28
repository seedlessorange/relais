// Answers agent: check the library first; route new questions to three
// matching alumni; merge their transcribed replies into one brief that
// credits each author. An answer joins the library only with permission.

const STOPWORDS = new Set(
  'a an the how do i you your my should would can to for of in on at with from and or is are it what when where who'.split(/\s+/)
);

export function tokenize(text) {
  return (text ?? '')
    .toLowerCase()
    .replace(/[^a-zà-ÿ0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !STOPWORDS.has(t));
}

// Jaccard similarity on content tokens — the demo stand-in for Mistral
// embeddings, which would rank the whole 80,000-member network.
export function similarity(a, b) {
  const ta = new Set(tokenize(a));
  const tb = new Set(tokenize(b));
  const intersection = [...ta].filter((t) => tb.has(t)).length;
  const union = new Set([...ta, ...tb]).size;
  return union === 0 ? 0 : intersection / union;
}

const LIBRARY_THRESHOLD = 0.3;

/**
 * The library is checked first. A fitting past answer is delivered at once,
 * with its author named.
 */
export function matchLibrary(library, question) {
  let best = null;
  let bestScore = 0;
  for (const entry of library ?? []) {
    const score = similarity(entry.question, question);
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  return bestScore >= LIBRARY_THRESHOLD ? best : null;
}

/**
 * Route a new question to three alumni whose giving policy includes
 * answering questions on that topic, for that asker type, within budget.
 * Alumni located in the city the question is about (or the asker's city)
 * rank first — local market context is real advice value. Givers with
 * more credit surface next: the give-and-get loop.
 */
export function routeQuestion({ question, topics = [], asker, alumni, count = 3 }) {
  const askerType = asker?.type ?? 'students';
  const questionTokens = new Set(tokenize(`${question ?? ''} ${asker?.city ?? ''}`));
  return alumni
    .filter((a) => a.policy && !a.policy.paused && a.policy.answers_questions)
    .filter((a) => (a.policy.who_can_ask ?? []).includes(askerType))
    .filter((a) => topics.some((t) => a.policy.topics.includes(t)))
    .filter((a) => (a.given_this_month ?? 0) < (a.policy.monthly_budget ?? 0))
    .map((a) => {
      const topicOverlap = topics.filter((t) => a.policy.topics.includes(t)).length;
      const local = questionTokens.has(String(a.city ?? '').toLowerCase()) ||
        questionTokens.has(String(a.country ?? '').toLowerCase());
      return { alum: a, topicOverlap, local, credits: a.ledger?.credits ?? 0 };
    })
    .sort((x, y) =>
      (y.topicOverlap * 6 + (y.local ? 10 : 0) + y.credits * 0.2) -
      (x.topicOverlap * 6 + (x.local ? 10 : 0) + x.credits * 0.2)
    )
    .slice(0, count)
    .map((r) => r.alum);
}

const CREDIT_VERBS = ['suggests', 'points out', 'adds', 'notes'];

/**
 * Merge transcribed replies into one short brief that credits each author.
 * Output shape per the handover document:
 *   { question_id, authors, brief, library_ok }
 */
export function mergeReplies({ question_id, replies, alumni }) {
  const byId = Object.fromEntries((alumni ?? []).map((a) => [a.id, a]));
  const parts = [];
  const authors = [];
  const library_ok = [];

  (replies ?? []).forEach((reply, i) => {
    const alum = byId[reply.alum_id];
    if (!alum) return;
    const verb = CREDIT_VERBS[i % CREDIT_VERBS.length];
    parts.push(`${alum.name.split(' ')[0]} ${verb}: ${cleanTranscript(reply.transcript)}`);
    authors.push(reply.alum_id);
    library_ok.push(reply.library_ok !== false);
  });

  return {
    question_id,
    authors,
    brief: parts.join(' '),
    library_ok,
  };
}

/**
 * The library version of a brief: only contributions whose author gave
 * permission. Anything marked private never reaches the library.
 */
export function buildLibraryBrief({ merged, replies, alumni }) {
  const byId = Object.fromEntries((alumni ?? []).map((a) => [a.id, a]));
  const permitted = (replies ?? []).filter(
    (r, i) => merged.library_ok[i] !== false && r.library_ok !== false
  );
  const rebuilt = mergeReplies({ question_id: merged.question_id, replies: permitted, alumni: Object.values(byId).length ? alumni : [] });
  return rebuilt.brief;
}

function cleanTranscript(text) {
  let t = (text ?? '').trim().replace(/\s+/g, ' ');
  if (!t) return '';
  if (!/[.!?]$/.test(t)) t += '.';
  // Capitalise the first letter.
  return t.charAt(0).toUpperCase() + t.slice(1);
}
