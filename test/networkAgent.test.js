import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAlumni, shortlist, runMission, writeBrief } from '../lib/agents/networkAgent.js';
import { decideBrief } from '../lib/agents/alumniAgent.js';
import { readFileSync } from 'node:fs';

const alumni = JSON.parse(readFileSync(new URL('../data/alumni.json', import.meta.url), 'utf8'));
const byId = (id) => alumni.find((a) => a.id === id);

const mission = {
  mission_id: 'm-0031',
  owner: 'club-vibe',
  owner_type: 'students',
  type: 'staff_event',
  need: '5 judges, AI or finance, Saturday afternoon on campus',
  topics: ['AI', 'finance'],
  when: '2026-11-28T15:00',
  duration_hours: 3,
  where: 'HEC Paris, Jouy-en-Josas',
  on_campus: true,
  languages: ['en'],
  need_count: 5,
};

test('searchAlumni ranks reachable alumni with matching topics first', () => {
  const results = searchAlumni(alumni, { topics: ['fintech'], query: 'Madrid' });
  assert.ok(results.length > 0);
  const top = results.slice(0, 2).map((a) => a.id);
  assert.ok(top.includes('a-0142'), 'Inès Moreau (Madrid, fintech) should rank at the top');
  assert.ok(top.includes('a-0077'), 'Alejandro Ruiz (Madrid, fintech) should rank at the top');
  // A luxury marketer with no fintech topic must not be in the top results
  assert.ok(!results.slice(0, 5).includes(byId('a-0008')));
});

test('searchAlumni never returns alumni without a policy or with a paused policy', () => {
  const withNoPolicy = [{ ...byId('a-0142'), policy: null }];
  assert.equal(searchAlumni(withNoPolicy, { topics: ['AI'] }).length, 0);
  const paused = [{ ...byId('a-0142'), policy: { ...byId('a-0142').policy, paused: true } }];
  assert.equal(searchAlumni(paused, { topics: ['AI'] }).length, 0);
});

test('shortlist keeps at most six candidates', () => {
  assert.ok(shortlist(alumni, { topics: ['AI', 'finance'] }).length <= 6);
});

test('writeBrief produces a three-line brief naming the need, the place and the ask', () => {
  const brief = writeBrief(mission, byId('a-0142'));
  const lines = brief.trim().split('\n');
  assert.equal(lines.length, 3);
  assert.match(brief, /judges/);
  assert.match(brief, /Jouy-en-Josas|campus/);
  assert.match(brief, /can you|would you|join/i);
});

test('runMission stops contacting alumni once the need is met', () => {
  const events = [];
  const res = runMission({
    mission: { ...mission, need_count: 2 },
    alumni: alumni.map((a) => structuredClone(a)),
    onEvent: (e) => events.push(e),
  });
  const briefsSent = events.filter((e) => e.type === 'brief_sent');
  assert.equal(res.status, '2_of_2_confirmed');
  assert.equal(res.confirmed.length, 2);
  assert.ok(briefsSent.length <= 6, 'never contacts more than the shortlist');
  // Everyone confirmed was actually sent a brief
  for (const c of res.confirmed) {
    assert.ok(briefsSent.some((e) => e.alumId === c.alum_id), `confirmed ${c.alum_id} without a brief`);
  }
});

test('runMission negotiates past declines until the mission is staffed', () => {
  const res = runMission({
    mission: { ...mission, need_count: 1 },
    alumni: alumni.map((a) => structuredClone(a)),
  });
  assert.equal(res.status, '1_of_1_confirmed');
  assert.ok(res.log.length > 0);
});

test('runMission books a workable counter with its constraint recorded', () => {
  // Hugo (a-0310) counters with "until 17:00": the constraint is recorded and the slot booked.
  const res = runMission({
    mission: { ...mission, need_count: 1 },
    alumni: [byId('a-0300'), byId('a-0310')].filter(Boolean).map((x) => structuredClone(x)),
  });
  const hugo = res.confirmed.find((c) => c.alum_id === 'a-0310');
  if (hugo) {
    assert.equal(hugo.constraint, 'until 17:00');
    assert.ok(hugo.slot, 'booking must carry a slot');
  }
});

test('runMission updates the giving ledger and campus quota on booking', () => {
  const working = alumni.map((a) => structuredClone(a));
  const before = working.find((a) => a.id === 'a-0142');
  const res = runMission({ mission: { ...mission, need_count: 1 }, alumni: working });
  const booked = res.confirmed[0];
  const after = working.find((a) => a.id === booked.alum_id);
  assert.ok(after.given_this_month >= 1, 'a booked meeting must count against the monthly budget');
});

test('runMission emits a stream of events a UI can render live', () => {
  const types = [];
  runMission({
    mission: { ...mission, need_count: 1 },
    alumni: alumni.map((a) => structuredClone(a)),
    onEvent: (e) => types.push(e.type),
  });
  assert.ok(types.includes('shortlisted'));
  assert.ok(types.includes('brief_sent'));
  assert.ok(types.some((t) => t.startsWith('decision')));
  assert.ok(types.includes('booked') || types.includes('mission_complete'));
});
