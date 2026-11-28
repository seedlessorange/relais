import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyHub, signatureHeader, parseInbound, buildOutbound } from '../lib/whatsapp.js';

test('verifyHub echoes the challenge when mode and token match', () => {
  assert.equal(
    verifyHub({ mode: 'subscribe', token: 'my-secret', challenge: '123456' }, 'my-secret'),
    '123456'
  );
});

test('verifyHub rejects a wrong token, wrong mode, or unset expected token', () => {
  assert.equal(verifyHub({ mode: 'subscribe', token: 'wrong', challenge: '1' }, 'my-secret'), null);
  assert.equal(verifyHub({ mode: 'unsubscribe', token: 'my-secret', challenge: '1' }, 'my-secret'), null);
  assert.equal(verifyHub({ mode: 'subscribe', token: 'my-secret', challenge: '1' }, undefined), null);
});

test('signatureHeader computes the X-Hub-Signature-256 value', () => {
  const raw = JSON.stringify({ hello: 'world' });
  const expected = 'sha256=' + createHmac('sha256', 'app-secret').update(raw).digest('hex');
  assert.equal(signatureHeader(raw, 'app-secret'), expected);
});

test('parseInbound reads text, voice, interactive replies and status pings', () => {
  const text = parseInbound({
    entry: [{ changes: [{ value: { messages: [{ from: '+33600000001', type: 'text', text: { body: 'hello' } }] } }] }],
  });
  assert.deepEqual(text, { from: '+33600000001', kind: 'text', text: 'hello', mediaId: null });

  const voice = parseInbound({
    entry: [{ changes: [{ value: { messages: [{ from: '+33600000001', type: 'audio', audio: { id: 'media-9' } }] } }] }],
  });
  assert.deepEqual(voice, { from: '+33600000001', kind: 'voice', text: null, mediaId: 'media-9' });

  const button = parseInbound({
    entry: [{ changes: [{ value: { messages: [{ from: '+33600000001', type: 'interactive', interactive: { button_reply: { title: 'Accept' } } }] } }] }],
  });
  assert.deepEqual(button, { from: '+33600000001', kind: 'interactive', text: 'Accept', mediaId: null });

  const status = parseInbound({
    entry: [{ changes: [{ value: { statuses: [{ status: 'delivered' }] } }] }],
  });
  assert.equal(status, null);
});

test('buildOutbound formats plain text and button replies for the Cloud API', () => {
  const plain = buildOutbound('+33600000001', 'Hello there');
  assert.equal(plain.to, '+33600000001');
  assert.equal(plain.type, 'text');

  const buttons = buildOutbound('+33600000001', 'Join the jury?', [
    { id: 'accept', title: 'Accept' },
  ]);
  assert.equal(buttons.type, 'interactive');
  assert.equal(buttons.interactive.action.buttons.length, 1);
  assert.equal(buttons.interactive.action.buttons[0].reply.title, 'Accept');
});
