// Mission parser: turns an organiser's voice-note transcript into a mission
// object. In live mode Mistral Medium does this with structured output; this
// rule-based parser is the deterministic fallback for the demo.

const COUNT_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
const TOPIC_WORDS = {
  ai: 'AI', 'machine learning': 'AI', fintech: 'fintech', finance: 'finance',
  financial: 'finance', product: 'product', marketing: 'marketing',
  entrepreneurship: 'entrepreneurship', data: 'data', luxury: 'luxury',
  energy: 'energy', careers: 'careers', consulting: 'consulting',
};
const DAY_WORDS = { monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 0 };
const HOUR_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, noon: 12 };

export function parseMissionTranscript(transcript, { referenceDate = new Date() } = {}) {
  const text = ` ${(transcript ?? '').toLowerCase().replace(/[-—,;.!?]/g, ' ')} `;

  // How many people
  let needCount = 1;
  const digitMatch = text.match(/\b(\d+)\b/);
  const wordMatch = text.match(new RegExp(`\\b(${Object.keys(COUNT_WORDS).join('|')})\\b`, 'i'));
  if (/\bfive\b/.test(text) || /\b5\b/.test(text)) needCount = 5;
  else if (digitMatch) needCount = Number(digitMatch[1]);
  else if (wordMatch) needCount = COUNT_WORDS[wordMatch[1].toLowerCase()];

  // Topics
  const topics = Object.entries(TOPIC_WORDS)
    .filter(([word]) => text.includes(` ${word} `))
    .map(([, topic]) => topic);
  const uniqueTopics = [...new Set(topics)];

  // When: weekday + rough time, resolved to the next occurrence
  let when = null;
  const dayMatch = Object.entries(DAY_WORDS).find(([word]) => text.includes(` ${word} `));
  if (dayMatch) {
    const d = new Date(referenceDate);
    const delta = (dayMatch[1] - d.getDay() + 7) % 7 || 7;
    d.setDate(d.getDate() + delta);
    const hourWord = text.match(new RegExp(`\\bfrom (${Object.keys(HOUR_WORDS).join('|')})\\b`));
    const hourMatch = text.match(/\bfrom (\d{1,2})\b/);
    let hour = hourWord ? HOUR_WORDS[hourWord[1]] : hourMatch ? Number(hourMatch[1]) : 15;
    if (hour < 12 && /(afternoon|evening|pm\b)/.test(text)) hour += 12;
    d.setHours(hour, 0, 0, 0);
    when = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  // Where
  const onCampus = /on campus|at hec|jouy/.test(text);
  const where = onCampus ? 'HEC Paris, Jouy-en-Josas' : /madrid/.test(text) ? 'Madrid' : /video|online|call/.test(text) ? 'Video call' : 'To confirm';

  // What kind of ask
  const type = /judg|jury/.test(text) ? 'staff_event' : /speak|talk|panel/.test(text) ? 'speaker' : /staff|help|run/.test(text) ? 'staff_event' : 'staff_event';
  const role = /judg|jury/.test(text) ? 'judges' : /speak/.test(text) ? 'speakers' : 'alumni';

  return {
    owner: 'club-vibe',
    // A club or team asking for alumni is a student-side ask; only an
    // explicit association-side note is an alumni-side ask.
    owner_type: /alumni association|from the association/.test(text) ? 'alumni' : 'students',
    type,
    need: `${needCount} ${role}, ${uniqueTopics.length ? `${uniqueTopics.join(' or ').toLowerCase()} background` : 'any background'}`,
    topics: uniqueTopics.length ? uniqueTopics : ['careers'],
    when: when ?? null,
    duration_hours: /one-hour|1-hour|an hour/.test(text) ? 1 : 3,
    where,
    on_campus: onCampus,
    languages: /in spanish|en español/.test(text) ? ['en', 'es'] : ['en'],
    need_count: needCount,
  };
}
