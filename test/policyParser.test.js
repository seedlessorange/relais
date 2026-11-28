import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePolicyTranscript } from '../lib/agents/policyParser.js';

test('turns a voice note transcript into a policy card', () => {
  const transcript =
    "Hi, I can help students and alumni with product and fintech questions, twice a month, in English or Spanish. " +
    'Video calls of twenty minutes work best, Tuesdays and Saturdays, and never send me recruiting asks.';
  const { policy, follow_up } = parsePolicyTranscript(transcript);
  assert.equal(follow_up, null);
  assert.deepEqual(policy.topics, ['product', 'fintech']);
  assert.deepEqual(policy.who_can_ask, ['students', 'alumni']);
  assert.equal(policy.monthly_budget, 2);
  assert.deepEqual(policy.languages, ['en', 'es']);
  assert.deepEqual(policy.days, ['Tue', 'Sat']);
  assert.deepEqual(policy.never, ['recruiting asks']);
  assert.equal(policy.paused, false);
  assert.ok(policy.meeting_link === null, 'no meeting link was mentioned');
});

test('asks one follow-up question only when the audience is missing', () => {
  const transcript = 'I can answer product questions twice a month by video.';
  const { follow_up } = parsePolicyTranscript(transcript);
  assert.ok(follow_up, 'audience missing — the agent must ask');
  assert.match(follow_up, /student|alumni|who/i);
});

test('asks a follow-up question when the budget is missing', () => {
  const transcript = 'Happy to help students with marketing questions by video any weekday.';
  const { follow_up } = parsePolicyTranscript(transcript);
  assert.ok(follow_up, 'budget missing — the agent must ask');
  assert.match(follow_up, /how often|budget|times a month/i);
});

test('does not ask a follow-up when both budget and audience are present', () => {
  const transcript = 'Once a month I can take calls from students about careers.';
  const { follow_up } = parsePolicyTranscript(transcript);
  assert.equal(follow_up, null);
});

test('records the meeting link when the member says it', () => {
  const transcript = 'Students can book me once a month via calendly dot example dot com slash marie.';
  const { policy } = parsePolicyTranscript(transcript);
  assert.equal(policy.meeting_link, 'https://calendly.example.com/marie');
});
