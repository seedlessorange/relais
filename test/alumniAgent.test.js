import test from 'node:test';
import assert from 'node:assert/strict';
import { decideBrief, decideFromHumanReply } from '../lib/agents/alumniAgent.js';

const baseMission = {
  mission_id: 'm-0031',
  owner: 'club-vibe',
  owner_type: 'students', // a student club
  type: 'staff_event',
  need: '5 judges, AI or finance',
  topics: ['AI', 'finance'],
  when: '2026-11-28T15:00', // a Saturday
  where: 'HEC Paris, Jouy-en-Josas',
  on_campus: true,
  languages: ['en'],
};

const baseAlum = {
  id: 'a-0142',
  name: 'Inès Moreau',
  given_this_month: 0,
  policy: {
    topics: ['product', 'fintech', 'AI'],
    who_can_ask: ['students', 'alumni'],
    monthly_budget: 2,
    answers_questions: true,
    campus_events_per_term: 1,
    campus_events_used_this_term: 0,
    languages: ['en', 'es', 'fr'],
    format: '20 min video',
    days: ['Tue', 'Sat'],
    never: ['recruiting asks'],
    meeting_link: 'https://cal.example/ines',
    paused: false,
  },
};

test('accepts when topic, asker type, language and budget all fit', () => {
  const d = decideBrief({ mission: baseMission, alum: baseAlum });
  assert.equal(d.decision, 'accept');
  assert.equal(d.reason_code, 'fits_policy');
  assert.equal(d.slot, '2026-11-28T15:00');
});

test('accepts only alums whose policy is not paused', () => {
  const d = decideBrief({ mission: baseMission, alum: { ...baseAlum, policy: { ...baseAlum.policy, paused: true } } });
  assert.equal(d.decision, 'decline');
  assert.equal(d.reason_code, 'policy_paused');
});

test('declines politely, without revealing the policy, when the budget is used', () => {
  const d = decideBrief({ mission: baseMission, alum: { ...baseAlum, given_this_month: 2 } });
  assert.equal(d.decision, 'decline');
  assert.equal(d.reason_code, 'budget_used');
  // The message must not reveal the policy internals
  assert.ok(!/budget|policy|limit/i.test(d.message), `message leaks policy: ${d.message}`);
  assert.ok(d.message.length > 10, 'decline message should still be polite, not empty');
});

test('declines when the topic is outside the policy', () => {
  const d = decideBrief({
    mission: { ...baseMission, topics: ['luxury', 'marketing'] },
    alum: baseAlum,
  });
  assert.equal(d.decision, 'decline');
  assert.equal(d.reason_code, 'topic_outside_policy');
});

test('declines when the asker type is not in who_can_ask', () => {
  const d = decideBrief({
    mission: { ...baseMission, owner_type: 'staff' },
    alum: { ...baseAlum, policy: { ...baseAlum.policy, who_can_ask: ['students'] } },
  });
  assert.equal(d.decision, 'decline');
  assert.equal(d.reason_code, 'audience_outside_policy');
});

test('declines when no language is shared', () => {
  const d = decideBrief({
    mission: { ...baseMission, languages: ['de'] },
    alum: baseAlum,
  });
  assert.equal(d.decision, 'decline');
  assert.equal(d.reason_code, 'language_barrier');
});

test('declines when the request touches the never list', () => {
  const d = decideBrief({
    mission: { ...baseMission, type: 'recruiting', need: ' hiring for my fund', topics: ['finance'] },
    alum: baseAlum,
  });
  assert.equal(d.decision, 'decline');
  assert.equal(d.reason_code, 'out_of_scope');
});

test('escalates hiring, investment and press requests to the human when the never list does not cover them', () => {
  const openAlum = { ...baseAlum, policy: { ...baseAlum.policy, never: ['sales pitches'] } };
  for (const [type, need] of [
    ['hiring', 'We are hiring a product lead'],
    ['investment', 'Would you invest in my seed round'],
    ['press', 'A journalist would like a quote'],
  ]) {
    const d = decideBrief({
      mission: { ...baseMission, type, need, topics: ['finance'] },
      alum: openAlum,
    });
    assert.equal(d.decision, 'escalate', `should escalate ${type}`);
    assert.equal(d.reason_code, 'escalate_human_category');
  }
});

test('counters when only the time fails: proposes a constraint, not a refusal', () => {
  const d = decideBrief({
    mission: { ...baseMission, when: '2026-11-26T15:00' }, // a Thursday, not in days
    alum: { ...baseAlum, policy: { ...baseAlum.policy, days: ['Tue', 'Sat'], available_until: '17:00' } },
  });
  assert.equal(d.decision, 'counter');
  assert.ok(d.constraint, 'counter must carry a constraint');
  assert.ok(d.message.length > 0);
});

test('counters with a video proposal when the policy prefers remote and the event is on campus', () => {
  const d = decideBrief({
    mission: baseMission,
    alum: {
      ...baseAlum,
      policy: { ...baseAlum.policy, prefers_remote: true, days: ['Sat'] },
    },
  });
  assert.equal(d.decision, 'counter');
  assert.equal(d.reason_code, 'propose_video');
  assert.match(d.message, /video|remote/i);
});

test('counters with an "until" constraint when the slot runs past available_until', () => {
  const d = decideBrief({
    mission: { ...baseMission, duration_hours: 3 }, // 15:00 -> 18:00
    alum: {
      ...baseAlum,
      policy: { ...baseAlum.policy, days: ['Sat'], available_until: '17:00' },
    },
  });
  assert.equal(d.decision, 'counter');
  assert.equal(d.reason_code, 'propose_shorter');
  assert.equal(d.constraint, 'until 17:00');
});

test('records "only until five" from a human voice reply as an until-17:00 constraint', () => {
  const d = decideFromHumanReply({
    reply: 'Yes, happy to judge, but only until five.',
    pendingBrief: { slot: '2026-11-28T15:00', constraint: null },
  });
  assert.equal(d.decision, 'accept');
  assert.equal(d.constraint, 'until 17:00');
  assert.equal(d.slot, '2026-11-28T15:00');
});

test('treats a tapped "Accept" button reply as a yes', () => {
  const d = decideFromHumanReply({
    reply: 'Accept',
    pendingBrief: { slot: '2026-11-28T15:00', constraint: null },
  });
  assert.equal(d.decision, 'accept');
  assert.equal(d.reason_code, 'human_accepted');
});

test('treats a tapped "Decline" button reply as a no', () => {
  const d = decideFromHumanReply({
    reply: 'Decline',
    pendingBrief: { slot: '2026-11-28T15:00', constraint: null },
  });
  assert.equal(d.decision, 'decline');
  assert.equal(d.reason_code, 'human_declined');
});

test('never shares contact details in any decision message', () => {
  const cases = [
    decideBrief({ mission: baseMission, alum: baseAlum }),
    decideBrief({ mission: baseMission, alum: { ...baseAlum, given_this_month: 2 } }),
    decideBrief({ mission: { ...baseMission, when: '2026-11-26T15:00' }, alum: baseAlum }),
  ];
  for (const d of cases) {
    assert.ok(!d.message.includes('cal.example'), 'message must not contain the meeting link');
    assert.ok(!/@\w+\.\w+/.test(d.message), 'message must not contain emails');
  }
});
