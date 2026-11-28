import test from 'node:test';
import assert from 'node:assert/strict';
import { matchLibrary, routeQuestion, mergeReplies, buildLibraryBrief } from '../lib/agents/answersAgent.js';
import { readFileSync } from 'node:fs';

const alumni = JSON.parse(readFileSync(new URL('../data/alumni.json', import.meta.url), 'utf8'));
const library = JSON.parse(readFileSync(new URL('../data/library.json', import.meta.url), 'utf8'));
const byId = (id) => alumni.find((a) => a.id === id);

test('matchLibrary returns a past answer when the question is close enough', () => {
  const hit = matchLibrary(library, 'How should I prepare for a first-round interview with a French consulting firm?');
  assert.ok(hit, 'the consulting entry should match');
  assert.equal(hit.question_id, 'q-0004');
  assert.ok(hit.authors.length > 0, 'a library answer is delivered with its author named');
});

test('matchLibrary returns null when nothing in the library fits', () => {
  const miss = matchLibrary(library, 'How do I negotiate a first product manager offer in Madrid?');
  assert.equal(miss, null);
});

test('routeQuestion picks three alumni whose policy includes answering on the topic', () => {
  const routed = routeQuestion({
    question: 'How do I negotiate a first product manager offer in Madrid?',
    topics: ['product', 'fintech'],
    asker: { id: 's-0002', type: 'students' },
    alumni,
  });
  assert.equal(routed.length, 3);
  for (const alum of routed) {
    assert.ok(alum.policy.answers_questions, 'routed alumni must accept questions');
    assert.ok(
      alum.policy.topics.some((t) => ['product', 'fintech'].includes(t)),
      'routed alumni must cover the topic'
    );
    assert.ok(
      alum.policy.who_can_ask.includes('students'),
      'the asker type must be allowed'
    );
    assert.ok(alum.given_this_month < alum.policy.monthly_budget, 'must have budget left');
  }
});

test('routeQuestion prefers alumni in the city the question is about', () => {
  const routed = routeQuestion({
    question: 'How do I negotiate a first product manager offer in Madrid?',
    topics: ['product', 'fintech'],
    asker: { id: 's-0002', type: 'students', city: 'Madrid' },
    alumni,
  });
  const names = routed.map((a) => `${a.name} (${a.city})`);
  assert.ok(routed[0].city === 'Madrid' && routed[1].city === 'Madrid',
    `the two Madrid fintech alumni should rank first, got: ${names.join(', ')}`);
});

test('mergeReplies produces one short brief that credits each author', () => {
  const replies = [
    { alum_id: 'a-0142', transcript: 'Ask for the scope in writing before you name a number: in Madrid fintech, the band is wide and scope is your leverage.', library_ok: true },
    { alum_id: 'a-0077', transcript: 'Do not accept equity as a substitute for base in a first PM role — negotiate signing instead.', library_ok: true },
  ];
  const merged = mergeReplies({ question_id: 'q-0208', replies, alumni });
  assert.match(merged.brief, /Inès/);
  assert.match(merged.brief, /Alejandro/);
  assert.deepEqual(merged.authors, ['a-0142', 'a-0077']);
});

test('mergeReplies drops content from an author who marked it private', () => {
  const replies = [
    { alum_id: 'a-0142', transcript: 'Shareable advice.', library_ok: true },
    { alum_id: 'a-0077', transcript: 'Off the record advice.', library_ok: false },
  ];
  const merged = mergeReplies({ question_id: 'q-0209', replies, alumni });
  const libBrief = buildLibraryBrief({ merged, replies, alumni });
  assert.match(libBrief, /Shareable advice/);
  assert.ok(!libBrief.includes('Off the record'), 'private content must not reach the library');
});

test('the answer brief keeps the documented data shape', () => {
  const merged = mergeReplies({
    question_id: 'q-0208',
    replies: [{ alum_id: 'a-0142', transcript: 'Something useful.', library_ok: true }],
    alumni,
  });
  assert.deepEqual(Object.keys(merged).sort(), ['authors', 'brief', 'library_ok', 'question_id'].sort());
  assert.deepEqual(merged.library_ok, [true]);
});
