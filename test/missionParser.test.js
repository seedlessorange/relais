import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMissionTranscript } from '../lib/agents/missionParser.js';

// The demo voice note from the handover document (already transcribed).
const hackathonNote =
  "Hi! We're the Vibeathon team. We still need five alumni judges for Saturday's hackathon on campus — people with an AI or finance background, Saturday afternoon from three to six at HEC. Can you find them for us? Thanks a lot!";

test('parses the organiser voice note into a mission', () => {
  const mission = parseMissionTranscript(hackathonNote, { referenceDate: new Date('2026-11-25T10:00:00') });
  assert.equal(mission.need_count, 5);
  assert.deepEqual(mission.topics, ['AI', 'finance']);
  assert.equal(mission.on_campus, true);
  assert.match(mission.where, /Jouy-en-Josas/);
  assert.equal(mission.owner_type, 'students');
  assert.match(mission.when, /T15:00/);
  assert.match(mission.when, /11-28/);
});

test('falls back to sensible defaults for a vague note', () => {
  const mission = parseMissionTranscript('we need two people to help with a fintech event');
  assert.equal(mission.need_count, 2);
  assert.deepEqual(mission.topics, ['fintech']);
  assert.equal(mission.owner_type, 'students');
});
