import test from 'node:test';
import assert from 'node:assert/strict';
import { applySync, undoSync } from '../lib/agents/profileAgent.js';

const alum = {
  id: 'a-0021',
  name: 'Camille Bonnet',
  programme: 'MBA',
  class_year: 2026,
  city: 'Madrid',
  country: 'Spain',
  sector: null,
  role: '',
  company: '',
  status: 'Etudiant',
  policy: { paused: false },
};

const sync = {
  alum_id: 'a-0021',
  snapshot: {
    headline: 'Senior Product Manager at Nimbus Pay',
    location: 'Madrid, Spain',
    current_role: 'Senior Product Manager',
    current_company: 'Nimbus Pay',
    industry: 'Financial services',
  },
  changes: [
    { field: 'role', from: '', to: 'Senior Product Manager', date: '2026-11-20', source: 'LinkedIn' },
    { field: 'company', from: '', to: 'Nimbus Pay', date: '2026-11-20', source: 'LinkedIn' },
    { field: 'status', from: 'Etudiant', to: 'Diplômée 2026', date: '2026-11-18', source: 'LinkedIn' },
  ],
};

test('applies LinkedIn changes to the matching HEC profile fields', () => {
  const res = applySync({ alum, sync });
  assert.equal(res.profile.role, 'Senior Product Manager');
  assert.equal(res.profile.company, 'Nimbus Pay');
  assert.equal(res.profile.status, 'Diplômée 2026');
});

test('never infers a field that is not in the source', () => {
  const partial = {
    ...sync,
    changes: [{ field: 'role', from: '', to: 'Senior Product Manager', date: '2026-11-20', source: 'LinkedIn' }],
  };
  const res = applySync({ alum, sync: partial });
  assert.equal(res.profile.company, '', 'company is not in the source and must stay untouched');
  assert.equal(res.profile.city, 'Madrid', 'city is not in the source and must stay untouched');
});

test('writes one sentence telling the member what changed', () => {
  const res = applySync({ alum, sync });
  const sentences = res.notification.split(/(?<=\.)\s+/);
  assert.equal(sentences.length, 1, 'notification must be one sentence');
  assert.match(res.notification, /Senior Product Manager at Nimbus Pay/i);
});

test('detects a life moment when the city changes', () => {
  const move = {
    ...sync,
    changes: [{ field: 'city', from: 'Madrid', to: 'London', date: '2026-11-20', source: 'LinkedIn' }],
  };
  const res = applySync({ alum, sync: move });
  assert.equal(res.life_moment.type, 'new_city');
  assert.equal(res.profile.city, 'London');
});

test('detects a life moment when the role changes', () => {
  const res = applySync({ alum, sync });
  assert.equal(res.life_moment.type, 'new_role');
});

test('undo restores the previous profile values in one call', () => {
  const res = applySync({ alum, sync });
  const restored = undoSync({ profile: res.profile, changes: res.changes });
  assert.equal(restored.role, '');
  assert.equal(restored.company, '');
  assert.equal(restored.status, 'Etudiant');
});
