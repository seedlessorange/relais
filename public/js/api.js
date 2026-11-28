// API helpers for the Relais web module.

export async function getJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res.json();
}

export async function postJson(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `${path} → ${res.status}`);
  return data;
}

// Server-sent events, with graceful fallback to polling.
export function subscribeEvents(url, onEvent, onDone) {
  const es = new EventSource(url);
  es.onmessage = (m) => {
    try {
      const event = JSON.parse(m.data);
      onEvent(event);
      if (event.type === 'mission_complete' || event.type === 'stream_end') {
        if (onDone) onDone();
        es.close();
      }
    } catch { /* ignore malformed */ }
  };
  es.onerror = () => { /* connection dropped: stop quietly */ };
  return es;
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

// Pretty-print a data shape with light syntax colouring, as in the handover.
export function prettyJson(obj) {
  const raw = JSON.stringify(obj, null, 2);
  return escapeHtml(raw)
    .replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="k">$1</span>$2')
    .replace(/: (&quot;.*?&quot;)/g, ': <span class="s">$1</span>')
    .replace(/: (true|false|null)/g, ': <span class="b">$1</span>');
}

// A deterministic pseudo-waveform for a given seed.
export function waveBars(seed, n = 34, max = 100) {
  let x = seed;
  const bars = [];
  for (let i = 0; i < n; i++) {
    x = (x * 9301 + 49297) % 233280;
    const envelope = Math.sin((i / n) * Math.PI) * 0.7 + 0.3;
    bars.push(Math.max(15, Math.round((x / 233280) * max * envelope)));
  }
  return bars;
}

export function waveHtml(seed, cls = 'voice-wave') {
  const bars = waveBars(seed);
  return `<span class="${cls}">${bars.map((h) => `<i style="height:${h}%"></i>`).join('')}</span>`;
}

// Play a "voice note": animate the waveform for its duration (sped up).
export function playVoice(el, seconds, onEnd) {
  const wave = el.querySelector('.voice-wave, .wa-wave');
  if (!wave || el.dataset.playing) return;
  el.dataset.playing = '1';
  el.classList.add('playing');
  const bars = [...wave.querySelectorAll('i')];
  const duration = Math.min(2000, Math.max(900, seconds * 45));
  const start = performance.now();
  let raf;
  const step = (now) => {
    const t = (now - start) / duration;
    if (t >= 1) {
      bars.forEach((b) => (b.style.opacity = ''));
      delete el.dataset.playing;
      el.classList.remove('playing');
      if (onEnd) onEnd();
      return;
    }
    bars.forEach((b, i) => {
      const active = Math.floor(t * bars.length);
      b.style.opacity = i <= active ? '1' : '';
    });
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

export function fmtWhen(iso) {
  if (!iso) return 'to be confirmed';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

export function hashOf(str) {
  let h = 0;
  for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) % 99991;
  return h;
}
