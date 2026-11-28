// WhatsApp Cloud API helpers (Meta). The webhook surface the n8n flows (or
// Meta directly) attach to. Signing uses the app secret, if configured.

import { createHmac } from 'node:crypto';

const GRAPH = 'https://graph.facebook.com/v21.0';

/**
 * Meta's webhook subscription handshake: echo the challenge when mode and
 * verify token match, otherwise nothing (the server answers 403).
 */
export function verifyHub({ mode, token, challenge }, expectedToken) {
  if (mode === 'subscribe' && expectedToken && token === expectedToken) {
    return challenge;
  }
  return null;
}

/**
 * The X-Hub-Signature-256 value for a raw request body.
 */
export function signatureHeader(rawBody, appSecret) {
  return 'sha256=' + createHmac('sha256', appSecret).update(rawBody).digest('hex');
}

/**
 * Turn an inbound Meta payload into one message: who sent it, what kind it
 * is, its text and its media id. Statuses (delivery receipts) return null.
 */
export function parseInbound(payload) {
  const value = payload?.entry?.[0]?.changes?.[0]?.value;
  const msg = value?.messages?.[0];
  if (!msg) return null;
  if (msg.type === 'text') {
    return { from: msg.from, kind: 'text', text: msg.text?.body ?? '', mediaId: null };
  }
  if (msg.type === 'audio' || msg.type === 'voice') {
    return { from: msg.from, kind: 'voice', text: null, mediaId: msg.audio?.id ?? null };
  }
  if (msg.type === 'interactive') {
    return { from: msg.from, kind: 'interactive', text: msg.interactive?.button_reply?.title ?? '', mediaId: null };
  }
  return { from: msg.from, kind: msg.type, text: null, mediaId: null };
}

/**
 * Format an outbound message for the Cloud API: plain text, or an
 * interactive button reply (buttons are limited to three, twenty chars).
 */
export function buildOutbound(to, text, buttons = null) {
  if (buttons?.length) {
    return {
      messaging_product: 'whatsapp',
      to,
      type: 'interactive',
      interactive: {
        type: 'button',
        body: { text: String(text).slice(0, 1024) },
        action: {
          buttons: buttons.slice(0, 3).map((b) => ({
            type: 'reply',
            reply: { id: b.id ?? b.title, title: String(b.title).slice(0, 20) },
          })),
        },
      },
    };
  }
  return {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body: String(text).slice(0, 4096) },
  };
}

/**
 * Send messages through the Cloud API. Returns false when no credentials
 * are configured (demo mode) — the caller then just returns the messages.
 */
export async function sendMessages({ token, phoneNumberId, messages, fetchImpl = fetch }) {
  if (!token || !phoneNumberId || messages.length === 0) return false;
  for (const m of messages) {
    const res = await fetchImpl(`${GRAPH}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(m),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`WhatsApp send failed (${res.status}): ${detail.slice(0, 200)}`);
    }
  }
  return true;
}

/**
 * Download a voice note's audio as base64, ready for Voxtral.
 */
export async function fetchMediaBase64(mediaId, { token, fetchImpl = fetch }) {
  const headers = { Authorization: `Bearer ${token}` };
  const info = await fetchImpl(`${GRAPH}/${mediaId}`, { headers }).then((r) => {
    if (!r.ok) throw new Error(`media info failed (${r.status})`);
    return r.json();
  });
  const buffer = await fetchImpl(info.url, { headers }).then((r) => {
    if (!r.ok) throw new Error(`media download failed (${r.status})`);
    return r.arrayBuffer();
  });
  return Buffer.from(buffer).toString('base64');
}

export function whatsappConfigured(env = process.env) {
  return Boolean(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID);
}
