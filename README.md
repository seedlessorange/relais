# Relais

**The relay for HEC Alumni** — an agent network where a member's willingness is the missing
field: a giving policy set once by voice, profiles that keep themselves current, missions
negotiated agent to agent, and answers that credit their authors.

Built for the HEC Vibeathon 2026 (Mistral AI challenge + HEC Talents challenge). All alumni,
students, companies and events in the demo are fictional. Relais is a working name.

## Quick start

Requires Node 18+. Zero dependencies.

```bash
node server.js
# → http://localhost:3000
```

For live Mistral model calls (voice transcription, structured parsing, OCR):

```bash
MISTRAL_API_KEY=... node server.js
```

…or set the key in **Settings** in the web module. The key is stored server-side
(`data/runtime.json`, gitignored) and never served to a browser. Without a key, Relais runs
deterministic simulated agents — every flow works, and the same endpoints switch to live
models when a key is present.

## Deploying a public link (for judging)

The app is one zero-dependency Node process — any Node host can run it. On Render
(free tier, no credit card):

1. Push this repo to GitHub:
   ```bash
   git remote add origin https://github.com/<you>/relais.git
   git push -u origin main
   ```
2. On [render.com](https://render.com) → **New → Web Service** → connect the repo.
   The included `render.yaml` fills in everything; you only add the environment
   variable `MISTRAL_API_KEY` in the dashboard (never commit the key).
3. Render builds and gives you a public `https://relais-xxxx.onrender.com` link.

Notes for the public demo:

- **Free tier cold starts**: the service sleeps after ~15 min idle and takes about
  a minute to wake. Keep it warm during judging with a free pinger
  (e.g. cron-job.org hitting `/api/metrics` every 10 minutes).
- **Shared demo state**: everyone with the link shares one dataset — judges will see
  each other's missions and bookings. Restart the service to reset to the fictional data.
- The key set in the environment cannot be read or changed from the web module (403);
  the Settings view shows the mode only.
- Railway, Fly.io or any VPS work the same way: `npm install`, `node server.js`,
  set `MISTRAL_API_KEY`, keep the host's `PORT` variable.

## The demo walkthrough

1. **Home** — the problem in one page, the four agents, the pilot metrics.
2. **Missions** — press the organiser's voice note ("Five alumni judges, AI or finance,
   Saturday afternoon on campus"), watch the negotiation log stream: shortlist of six,
   three-line briefs, decisions from each alum's policy — one accepts, one declines on a
   used budget, one proposes joining by video.
3. **WhatsApp demo phone** (top right) — switch to the *Alum* persona: Hugo Mercier receives
   the card on WhatsApp, answers by voice "Yes, happy to judge, but only until five", and his
   agent records `until 17:00` and books the slot. The web log streams it live.
4. **Ask the network** — the student's voice question routes to three alumni; their voice
   notes arrive, and one brief is merged, credited to each author. A library question is
   answered instantly from past answers. Rate it, and — with permission — it joins the library.
5. **Profile sync** — the stale MBA profile (Madrid, "Etudiant", empty job title) is corrected
   from the LinkedIn changelog; the member gets one sentence on WhatsApp and a one-tap undo.
6. **Directory** — search `fintech Madrid`: the two Madrid fintech people, with their giving
   policy badges. Open any card to see the policy; pause it live.
7. **Settings** — the Mistral model IDs, the API key, and the open questions for the Mistral team.

## Architecture

```
WhatsApp (phone panel / n8n + Meta Cloud API webhook)
        │
        ▼
server.js  ── REST + SSE ──►  web module (public/)
  │
  ├─ lib/agents/profileAgent.js    syncs LinkedIn changes, spots life moments
  ├─ lib/agents/networkAgent.js    shortlists ≤6, writes 3-line briefs, books slots
  ├─ lib/agents/alumniAgent.js     decides accept/counter/decline/escalate from the policy
  ├─ lib/agents/answersAgent.js    library first, routes to 3, merges with credit
  ├─ lib/agents/policyParser.js    voice note → policy JSON (follow-up only if needed)
  ├─ lib/agents/missionParser.js   voice note → mission
  └─ lib/mistral.js                Voxtral / Medium (structured output) / OCR client
        │
        ▼
data/  — 50 fictional alumni, 10 students, 1 campus event, answer library,
          LinkedIn changelog, canned voice transcripts (all regenerable:
          `node tools/generate-data.mjs`)
```

### Design decisions worth knowing

- **Decisions are deterministic, language is not.** Alumni-agent decisions come from code
  applying the written policy — consistently, explainably, testably. Mistral models handle
  the speech-to-text and text-to-structured-data surfaces (and would phrase messages in live
  mode). An agent per member that applies a written policy consistently is the product.
- **The never list wins over escalation.** A member's explicit "never" is a prior answer:
  those requests are declined politely, without revealing the policy. Hiring, investment and
  press requests the policy hasn't refused are escalated to the human.
- **Only same-moment counters are absorbed.** "Until 17:00" or "by video" is booked with the
  constraint recorded; a proposal for another day is logged and skipped — the event is fixed.
- **Contact details are shared only after both sides say yes.** List responses mask meeting
  links; bookings mark `contact_shared: true`.
- **Members without a policy are never returned by search** — they are never contacted
  through Relais. Opt-in at every layer.

### API surface (what n8n flows attach to)

| Endpoint | Purpose |
| --- | --- |
| `GET/POST /api/webhook/whatsapp` | Meta Cloud API webhook: subscription handshake + inbound messages. Returns the messages in demo mode; **sends them** when WhatsApp credentials are configured |
| `POST /api/transcribe` | voice note → text (Voxtral in live mode) |
| `POST /api/policy/parse` · `POST /api/policy/:alumId` | policy card from a voice note; edits |
| `POST /api/missions` · `GET /api/missions/:id/events` | create mission; SSE negotiation log |
| `POST /api/phone/reply` | a human answers their card ("Yes, but only until five") |
| `POST /api/asks` · `POST /api/rate/:id/rating` · `POST /api/rate/:id/library` | ask flow |
| `POST /api/profile/sync` · `POST /api/profile/undo` | LinkedIn sync and one-tap undo |
| `GET /api/alumni?q=` · `GET /api/metrics` · `GET/POST /api/settings` | the rest |

### Connecting real WhatsApp (Meta test number)

The webhook speaks the Cloud API protocol end to end. To run it on the Meta
test number (up to 5 registered phones, no business verification):

1. On [developers.facebook.com](https://developers.facebook.com): create an
   app, add the **WhatsApp** product, and register up to five recipient
   phone numbers under "API Setup".
2. Configure the webhook: callback URL
   `https://<your-host>/api/webhook/whatsapp`, a verify token of your choice,
   and subscribe to the **messages** field.
3. Set the environment variables:
   - `WHATSAPP_TOKEN` — a system-user access token with messaging permission
     (the temporary token on the API Setup page expires in 24h)
   - `WHATSAPP_PHONE_NUMBER_ID` — shown on the API Setup page
   - `WHATSAPP_VERIFY_TOKEN` — the same string you typed in the webhook config
   - `WHATSAPP_APP_SECRET` (recommended) — enables signature verification, so
     nobody else can post fake inbound messages
   - `WHATSAPP_ORGANISER_NUMBER` / `WHATSAPP_STUDENT_NUMBER` / `WHATSAPP_ALUM_NUMBER` —
     your registered phones, mapping each to the organiser, student or alum
     agent (the alum persona plays Hugo Mercier)
4. Message the test number from a registered phone. Voice notes are
   downloaded and transcribed by Voxtral in live mode; with no key the agent
   asks the member to type instead.

## Tests

```bash
npm test        # 41 tests: agent policies, negotiation, sync, answers, parsers
```

## Regenerating the dataset

```bash
node tools/generate-data.mjs
```

## Layout

```
server.js            zero-dependency Node server (REST, SSE, static, webhook)
lib/                 the four agents + parsers + Mistral client
data/                fictional dataset (regenerable) + runtime state (gitignored)
public/              the web module (vanilla ES modules, no build step)
test/                node:test suites
tools/               dataset generator
```
