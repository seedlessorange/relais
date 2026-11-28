// Policy step: turn a giving-policy voice note (already transcribed) into
// the policy JSON. Ask one follow-up question only if the budget or the
// audience is missing. In live mode this parse is done by Mistral Medium
// with structured output; this parser is the deterministic fallback.

const KNOWN_TOPICS = ['product', 'fintech', 'AI', 'finance', 'careers', 'entrepreneurship', 'marketing', 'data', 'energy', 'luxury'];

const LANGUAGE_WORDS = {
  english: 'en', spanish: 'es', french: 'fr', german: 'de', italian: 'it',
  portuguese: 'pt', arabic: 'ar', chinese: 'zh', japanese: 'ja', hindi: 'hi', swedish: 'sv',
};

const DAY_WORDS = { monday: 'Mon', tuesdays: 'Tue', tuesday: 'Tue', wednesdays: 'Wed', wednesday: 'Wed', thursdays: 'Thu', thursday: 'Thu', fridays: 'Fri', friday: 'Fri', saturdays: 'Sat', saturday: 'Sat', sundays: 'Sun', sunday: 'Sun', weekdays: null };

const NUMBER_WORDS = { once: 1, twice: 2, one: 1, two: 2, three: 3, four: 4, 'four times': 4, five: 5 };

const NEVER_PATTERNS = [
  { pattern: /recruit\w*|hir\w+|headhunter/i, label: 'recruiting asks' },
  { pattern: /invest\w*|seed round|funding/i, label: 'investment pitches' },
  { pattern: /journalist|press|media/i, label: 'press requests' },
  { pattern: /sales?|pitch(?:es)? (?:for|to)|sell(?:ing)?/i, label: 'sales pitches' },
];

const emptyPolicy = () => ({
  topics: [],
  who_can_ask: [],
  monthly_budget: null,
  answers_questions: null,
  campus_events_per_term: 0,
  languages: [],
  format: null,
  days: [],
  never: [],
  meeting_link: null,
  paused: false,
});

/**
 * Parse a policy voice-note transcript into a policy card.
 * Returns { policy, follow_up } — follow_up is null when the card is complete.
 */
export function parsePolicyTranscript(transcript, options = {}) {
  const text = ` ${(transcript ?? '').toLowerCase().replace(/[.,;!?]/g, ' ')} `;
  const policy = emptyPolicy();

  // Topics
  policy.topics = KNOWN_TOPICS.filter((t) => text.includes(` ${t.toLowerCase()} `) || new RegExp(`\\b${t.toLowerCase()}\\b`).test(text));

  // Audience
  if (/\bstudents?\b/.test(text) && /\balumni?\b|\bgraduates?\b/.test(text)) policy.who_can_ask = ['students', 'alumni'];
  else if (/\bstudents?\b/.test(text)) policy.who_can_ask = ['students'];
  else if (/\balumni?\b|\bgraduates?\b/.test(text)) policy.who_can_ask = ['alumni'];

  // Monthly budget: "twice a month", "once a month", "three times a month", "2 per month"
  const numberMatch =
    text.match(/\b(once|twice|one|two|three|four|five)\b[^.]{0,20}\bmonth\b/) ||
    text.match(/\b(\d+)\s*(?:times?\s*)?(?:a|per|each)\s*month\b/);
  if (numberMatch) policy.monthly_budget = NUMBER_WORDS[numberMatch[1]] ?? Number(numberMatch[1]);

  // Questions
  policy.answers_questions = /\banswer|question|help|advise|give advice\b/.test(text) ? true : policy.answers_questions;
  if (policy.topics.length > 0 && policy.answers_questions === null) policy.answers_questions = true;

  // Languages
  policy.languages = Object.entries(LANGUAGE_WORDS)
    .filter(([word]) => new RegExp(`\\b${word}\\b`).test(text))
    .map(([, code]) => code);
  if (/ in english /.test(text) && !policy.languages.includes('en')) policy.languages.push('en');

  // Days
  policy.days = Object.entries(DAY_WORDS)
    .filter(([word, code]) => code && new RegExp(`\\b${word}\\b`).test(text))
    .map(([, code]) => code);

  // Never list
  policy.never = NEVER_PATTERNS.filter((n) => n.pattern.test(transcript ?? '')).map((n) => n.label);

  // Format
  if (/voice notes?/.test(text)) policy.format = 'voice note reply';
  else if (/coffee|in person|meet for/.test(text)) policy.format = 'coffee in person';
  else if (/video|call/.test(text)) policy.format = /twenty|20/.test(text) ? '20 min video' : '30 min video';

  // Meeting link
  const urlMatch = (transcript ?? '').match(/https?:\/\/\S+/);
  if (urlMatch) policy.meeting_link = urlMatch[0].replace(/[.,)]$/, '');
  else {
    const spoken = (transcript ?? '').toLowerCase().match(
      /([a-z0-9-]+)\s+dot\s+([a-z0-9-]+)(?:\s+dot\s+([a-z0-9-]+))?\s*(?:slash|\/)\s*([a-z0-9-]+)/
    );
    if (spoken) {
      policy.meeting_link = `https://${spoken[1]}.${spoken[2]}${spoken[3] ? `.${spoken[3]}` : ''}/${spoken[4]}`;
    }
  }

  // One follow-up question, only if budget or audience is missing.
  let follow_up = null;
  if (policy.who_can_ask.length === 0) {
    follow_up = 'Who should be able to reach you through Relais — students, alumni, or both?';
  } else if (policy.monthly_budget == null) {
    follow_up = 'How often can you give time to the network — once, twice, three times a month?';
  }

  return { policy, follow_up };
}
