# Relais: project context

Last updated 28 November 2026, during the HEC Vibeathon. This file gives a person or a coding agent everything needed to work on Relais without the chat history. All alumni and students in the product are fictional, except Clementine (Clem), who agreed to appear.

## 1. The event and what is due

- **Event:** HEC Vibeathon, Saturday 28 November 2026, HEC Paris campus, Jouy-en-Josas. Organised by the HEC VIBE club. Clem is VIBE's VP Digital Ventures and is also competing.
- **Team:** two people, building with Claude Code and Mistral. No Lovable, no n8n.
- **Tracks:** HEC Talents (AI-powered alumni engagement) and Mistral AI (AI company transformation, with HEC Alumni as the company). The organisers confirmed one project can enter both. JOMO is a maybe if time allows.
- **Deadline:** submissions close at 16:00 Paris time; judging runs 16:00 to 17:30.
- **Deliverables:**
  - [ ] Live app link: https://relais-tkmy.onrender.com/ (deployed on Render)
  - [ ] Pitch deck
  - [ ] Loom demo, about 3 minutes
  - [ ] For Mistral, a one-page business case (section 12)
  - [ ] Handover doc for Mistral (link in section 13)
- **Mistral jurors listed:** Alisdair Broshar (Growth Engineer) and Joffrey Thomas (Developer Relations Engineer). The organisers' deck links Joffrey to a Voxtral event, so a voice-first demo plays to his work.

### What the HEC Talents brief asks

1. The specific alumni engagement problem
2. The solution from the alumni perspective
3. A realistic user journey or working proof of concept
4. Data, tools and resources for implementation
5. How to measure success

HEC scores five qualities: innovative, personalised, actionable inside the existing HEC Alumni ecosystem, scalable across countries and generations, and measurable. The brief also warns teams to think beyond a chatbot or a networking platform.

### What the Mistral brief asks

1. Pick a real company and build something it will value six months from now.
2. Say what AI can do now that it could not do before.
3. Show how Mistral is used to build it.

## 2. The product in one paragraph

Relais (working name; shortlist: Relais, Cordée, Passerelle, Envoy, Le Fil) gives every HEC member a Mistral-powered agent. The agent holds a giving policy, set once by voice, saying what the member will give, to whom and how often. When someone needs help, their agent negotiates with other members' agents and comes back with outcomes both sides have already agreed to: confirmed meetings, judges or speakers. Members mostly use Relais in WhatsApp; the HEC Alumni app and website hold a Relais module for the overview.

The pitch line on "more than a chatbot": Relais runs missions. You say what you want once; the work runs for days, agent to agent, and the result lands in WhatsApp and your calendar.

## 3. The problem

HEC Alumni has about 80,000 graduates in 152 countries, 89 international chapters and 1,200 volunteers. What the network lacks is attention that is willing and reachable.

**What we saw in the app and on hecalumni.fr** (student account, 28 Nov 2026):
- **Stale profiles.** Clem's profile still shows Madrid and "Etudiant", with duplicate MBA entries on another profile.
- **Nothing shows who is willing to help.** Directory cards show only name, employer and city.
- **Contact details hidden.** Privacy settings hide them ("Not provided"), so outreach moves to LinkedIn.
- **Big, quiet groups.** The International Paris Chapter has 20,043 members and "No event planned yet". Posts get 1 like on 236 views.
- **Untranslated content.** Some is French-only ("Sorry, this content is not available in English").
- **Recommendations that ignore the member.** Examples: identical suggested events, process-engineering jobs shown to an MBA.
- **Keyword search, not need.** "fintech Madrid" returned members matched on a past employer or a university.
- **Too much to browse.** 1,579 groups, and 112 upcoming events in one long list.

**What exists and Relais builds on:**
- One app for the whole offer
- "Around me" location
- Privacy settings per member
- A meeting-link field on profiles
- An interests field
- Event attendance data
- The Infinity Pass badge
- HEC Pulse mentoring (on My Job Glasses)

The website is built by AlumnForce, which lists an API and an "AI Copilot". Relais hands longer relationships to HEC Pulse rather than competing with it.

The brainstorm's main finding: alumni often do not answer, because requests are vague, come with no context and give no easy way to say no.

## 4. Features

### Giving policy

Set once by voice, for example: "Two student coffees a month, product and fintech, English or Spanish, Tuesdays, 20 minutes, here is my link. No recruiting asks." It becomes a policy card the member can change or pause at any time. The policy is the consent: a member without one is never contacted through Relais.

### Missions (agent to agent)

| Mission | Set by | What Relais does |
| --- | --- | --- |
| Staff a campus event (the hero demo) | A club, e.g. VIBE: "five alumni judges with AI or finance backgrounds, Saturday afternoon" | Finds alumni whose policy includes campus events, negotiates, sends travel details (RER C, then bus 6132), collects bios, sends thanks |
| Alumni in town | An alum: "I'm in Paris 3 to 5 December" | Fills the visit with a guest talk or student coffees |
| Reunion autopilot | A class anniversary | Finds the class, polls dates, drafts the event |
| MBA and Grande École swaps | Any student | Pairs industry experience with Paris and French admin know-how; forms hackathon teams |
| Relocation | Anyone moving city | Chapter intro, newcomer coffees, first events |

The hero demo is staffing the Vibeathon jury itself; the organisers' deck marked the jury as still to be confirmed.

### Ask the network (30-second voice answers)

1. A question goes to three alumni whose policy covers the topic.
2. Each gets a WhatsApp message with the question, who asked and why they were picked, plus two buttons: Answer by voice and Not this time.
3. Each answers with a voice note of about 30 seconds.
4. Relais transcribes the three, merges them into one brief with every point credited to its author, and sends it back. The asker can play the original notes.

No pay per answer. The incentives:
- **Low effort:** one voice note, no writing, no meeting.
- **Give and get:** each answer earns a credit in the ledger, and members with credits get priority when they ask.
- **Recognition:** thanks by name, and an answer count on the profile.
- **Reach:** with consent, a good answer is reused, still credited.
- **Tallies:** class and chapter tallies per term.
- **Campus access:** first invitations to judge or speak. This is a proposal that needs HEC's agreement.

Nobody receives more questions than their policy allows. Not this time is never followed by a reminder.

Giving ladder: 30-second answer, then a 15-minute call, then judging or speaking on campus, then mentoring on HEC Pulse.

### Profile sync with LinkedIn

- Members keep editing LinkedIn; Relais copies the change to the HEC profile automatically, **with no confirm step**. Each change shows in the weekly digest and the profile history with Undo, and sync can be switched off.
- Changes heard in a voice note are read back before they apply, because transcripts can mishear names. This is an open choice (section 14).
- Outside apps cannot write job history into LinkedIn.

| LinkedIn route | What it gives | Status |
| --- | --- | --- |
| Member Data Portability API | Snapshot plus 28-day changelog, with member consent | Official, EU/EEA/CH members only, needs LinkedIn approval; a member self-serve token exists |
| Sign In with LinkedIn (OIDC) | Name, email, photo | Self-serve, identity only |
| Verified on LinkedIn, Plus tier | Current job, latest education | Partner programme, not open to us |
| Data export / Save to PDF | Full history, uploaded by the member | Manual fallback |
| Add to Profile button | Degrees and certifications on LinkedIn | Free for a school page; HEC could use it on graduation day |
| Share API (`w_member_social`) | Post on the member's behalf with consent | "I judged the HEC Vibeathon" |
| Unipile, Beeper | Session-based scraping | Not used: against LinkedIn's terms |

### Student to alumni

The same account shows the student view until the graduation date and the alumni view after. On graduation day Relais does four things:
- Shows "7 alumni helped you this year".
- Drafts a first giving policy from what the member asked for as a student.
- Moves them into their class and city chapter.
- Keeps classmates as their first alumni contacts.

### Home screens built from goals

Status sets permissions; goals set the home. A member can hold several goals.

**Goals:** Looking for a role, Running an event, Giving back, Hiring, Moving city, Building a startup, Reconnecting.

**Cards** (each can be switched on or off and reordered):
- Missions
- Ask the network
- Picked for your goals
- Events near you
- Requests for you
- Giving this month
- Chapter demand

Every home has an **Edit home** button that opens one screen: goals to pick, cards to toggle and reorder. A profile change can suggest a goal, for example Moving city for 60 days after a new city.

| Role (demo person) | Goals | Home leads with |
| --- | --- | --- |
| Alum: Inès, MBA 2019, product lead in Madrid | Giving back, Hiring | Requests that fit her policy (judge the Vibeathon, a student question to answer by voice), 3 students open to product internships, giving this month |
| Organiser: Théo, H2010, chapter lead in Paris | Running a chapter, Welcoming newcomers | What members ask for (38 want to meet internationals in English, demo figure), next event (42 going, 4 hosts confirmed by agents), 12 newcomers to welcome |
| Student: Clementine, MBA 2027, organising the Vibeathon | Running an event, Looking for a role | Ask the network with voice, missions (Vibeathon jury 3 of 5, product roles in Madrid fintech), alumni who take student calls |

### Other agents

- **Community agent** for chapter and club leads: spots demand, drafts events and invitation lists in English and French. It only drafts; leads publish.
- **Give-and-get ledger:** records what each member gave and received.
- **Weekly digest:** "Two accepted under your rules, three declined for you, one needs you."

## 5. Rules the product never breaks

- Nothing goes out under a person's name without their policy or their explicit yes.
- Contact details and meeting links stay hidden until both sides say yes.
- No scraping of LinkedIn or anything else. Relais reads only what members give it.
- Voice notes are transcribed, then deleted; only the text is kept.
- Agents decline politely without revealing the policy, and escalate hiring, investment and press asks to the human.
- Opt-in only. Joining Relais is a choice.

## 6. Channels

- **WhatsApp:** primary. Voice notes in; decision cards out with up to 3 reply buttons. Button titles max 20 characters, so "Play their voice notes" must be shortened, e.g. "Play voice notes".
- **Web module:** in the HEC Alumni app and website. This is the judges' live link, because the WhatsApp test number only reaches 5 phones.
- **Email and calendar:** booked meetings arrive as calendar invites; the digest can be an email.
- **Telegram:** fallback if Meta setup stalls.
- **iMessage:** later. There is no public API; Apple Messages for Business needs a Messaging Service Provider. Sendblue is an option.

## 7. Current build

- Zero-dependency Node server, `server.js`. Run with `npm start` (or `node server.js`), then open http://localhost:3000.
- Deployed at https://relais-tkmy.onrender.com/ on Render.
  - Listen on `process.env.PORT`.
  - On the free plan the server sleeps when idle and the first visit can take close to a minute, so open the link before recording and before judging.
- Web app routes (hash): `#/home`, `#/missions`, `#/ask`, `#/directory`, `#/profile`, `#/settings`. The header has a WhatsApp demo phone. The footer reads "Vibeathon demo · fictional data".
- Four agents, the web module, the WhatsApp demo phone, and a dataset of 50 fictional alumni with policies, 10 students and the Vibeathon event.
- 41 tests pass.
- Policy decisions are deterministic code today. Demo line: the alum answers "Yes, happy to judge, but only until five". **The app still calls this alum Hugo; rename to Inès** to match the deck and the canvas.
- Meeting links stay masked until both sides say yes.
- Mistral key is set on Render. Without a key the agents run simulated. **Check the replies are live**, not canned; if not, read the Render logs and check the variable name matches what `server.js` reads.
- WhatsApp webhook: `POST /api/webhook/whatsapp` exists. **The `GET` verification handler on the same path is still needed.**

### Target agent design (hybrid)

Mistral Medium 3.5 reads the ask and writes each reply; code checks every decision against the policy before anything goes out. A model error can never commit an alum to something outside their rules.

### Data shapes

Giving policy, produced from a voice note:

```json
{"alum_id": "a-0142", "topics": ["product", "fintech"], "who_can_ask": ["students", "alumni"], "monthly_budget": 2, "languages": ["en", "es"], "format": "20 min video", "days": ["Tue"], "avoid": ["recruiting asks"], "meeting_link": "https://cal.example/ines"}
```

Ask, produced by the network agent:

```json
{"from_id": "s-0007", "type": "student", "need": "understand product roles in fintech in Madrid", "topics": ["product", "fintech"], "city": "Madrid", "language": "en", "by": "2026-12-15"}
```

Decision, returned by an alumni agent:

```json
{"decision": "accept | counter | decline | escalate", "slot": "2026-12-08T18:00", "message": "Happy to help, Tuesday works.", "reason_code": "fits_policy"}
```

### Prompts, in short

- **Profile agent:** given the current profile and a transcript, return changes as `{field, old, new, confidence}`. Never invent a value that was not said.
- **Policy agent:** turn the voice note into the policy JSON; ask one follow-up if budget or audience is missing.
- **Alumni agent:** act for one alum and their policy. Accept only if topic, asker type, language and budget all fit. Counter if only the date fails. Decline politely without revealing the policy. Escalate hiring, investment and press asks. Never share contact details.
- **Network agent:** tools `search_alumni`, `send_brief`, `book_slot`. Shortlist at most six people, write each a three-line brief, stop after two accepts.

## 8. Mistral models

| Job | Model | Note |
| --- | --- | --- |
| Voice to text | Voxtral Mini Transcribe, `voxtral-mini-latest` via `POST https://api.mistral.ai/v1/audio/transcriptions` | $0.003 per minute. Newer docs name `voxtral-mini-transcribe-3`; confirm in the console |
| Reasoning, structured output, translation, replies | Mistral Medium 3.5 | Function calling and JSON output |
| Read CVs and LinkedIn PDFs | Mistral OCR 4.1 (`mistral-ocr-latest`) | |
| Matching past a few hundred profiles | Mistral embeddings | The demo ranks in context |
| Hosting agents with tools | Agents API | Plain chat completions work for the demo |
| Voice on HEC servers | Voxtral Realtime, open weights, Apache 2.0 | Privacy option for production |

Voice cost at scale: 80,000 members × 2 minutes a year = 160,000 minutes, about $480 a year.

## 9. Voice notes pipeline

**Common path.** Every voice note ends the same way:
1. Voxtral transcribes it.
2. Mistral Medium 3.5 turns the text into JSON: a mission, a policy, an answer or a profile change.
3. The audio is deleted.

**Web app:**
1. The browser records with MediaRecorder (WebM/Opus in Chrome, MP4 in Safari). Microphone access needs HTTPS or localhost.
2. The page posts the file to the server, e.g. `POST /api/transcribe` (route still to build).
3. The server calls the transcription endpoint with `model: voxtral-mini-latest` and a `context_bias` list: Vibeathon, HEC, VIBE, Jouy-en-Josas, Relais, plus the names in the dataset. The list takes up to 100 words or phrases.
4. Medium 3.5 parses the transcript; the server deletes the audio.

**WhatsApp:**
1. The webhook receives a message of type `audio` carrying a media id.
2. The server asks the Graph API for the media URL, then downloads the file (OGG/Opus) with the same Bearer token.
3. The server transcribes and parses it as above.
4. It replies with a button message inside the 24-hour window.

**Notes:**
- `language` (`en`/`fr`) cannot be combined with timestamp granularities.
- Context bias works best in English.
- Check Mistral's Audio formats and Limits page; if OGG is refused, convert with ffmpeg first.
- A 30-second answer costs about $0.0015 to transcribe.
- Keep a pre-recorded note for the Loom in case the microphone or network fails.

## 10. WhatsApp Cloud API setup

**Status:** Meta put a new-device security hold on Clem's login ("We are running additional checks on this new device. Please retry in 12 minutes"). Options:
- Wait the full time without retrying.
- Approve the login from a device already signed in to Facebook.
- Have the teammate set up the Meta app from her usual device and add Clem later.

**Cut-off:** if real WhatsApp is not working by about 15:00, record the Loom with the in-app demo phone.

**Steps once logged in:**
1. In developers.facebook.com, create the app, add WhatsApp, open API Setup, and add up to 5 recipient numbers (each verified by a code).
2. On Render, set:
   - `WHATSAPP_TOKEN`
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_VERIFY_TOKEN` (any word)
   - `MISTRAL_API_KEY`
3. Add the `GET` handler: when `hub.mode` is `subscribe` and `hub.verify_token` matches, return `hub.challenge` with status 200.
4. In Meta's webhook settings, set:
   - **Callback URL:** `https://relais-tkmy.onrender.com/api/webhook/whatsapp`
   - **Verify token:** the same word as in step 2.
5. Subscribe the webhook to the `messages` field.
6. Each tester messages the test number first, which opens the 24-hour window.

**Limits:**
- The temporary token expires after 24 hours; a system-user token lasts.
- Outside the 24-hour window, only approved templates can be sent.
- The test number reaches at most 5 recipients.

## 11. Design

### Web and app module (blue-soft, HEC-leaning)

- **Colours:**
  - Background `#EBEDF3`; cards `#FFFFFF` with a `#E3E3E3` border
  - Text `#010101`; muted text `#454545`
  - Primary `#1C3165` with text `#F3F5F9`; accent `#1F4196`
  - Success `#1E6B47`; pending `#8A5300`
- **Type and shape:** Inter; corner radius 8 to 10 px.
- **Navigation:** bottom nav Home, Missions, Answers, Giving, Profile.
- No cream backgrounds and no decorative filler.

### WhatsApp screens (must look like real WhatsApp)

- **Font:** Roboto.
- **Header:** white, with back arrow, navy avatar "R", "Relais · HEC Alumni" and "Business account".
- **Chat:** background `#EFEAE2`; incoming bubbles `#FFFFFF`, outgoing `#D9FDD3`; read ticks `#53BDEB`.
- **Buttons:** rows in `#027EB5` with a top border `#E9EDEF`.
- **Mic button:** `#00A884`.

### Canvas boards

- **WhatsApp row:**
  1. Organiser starts a mission
  2. Alum gets a decision card
  3. Student asks the network
  4. Alum answers by voice
- **App row:** Mission tracker, Giving policy, Profile synced and credited.
- **Live-link row:** demo home page.
- **Role row:**
  1. Alum home (Inès)
  2. Organiser home (Théo)
  3. Student home (Clementine)
  4. Edit your home (interactive)

## 12. Business case and metrics

**One-page business case:**
- **Problem:** 80,000 graduates, but members cannot see who will help, contact details are hidden and profiles go stale.
- **Product:** each member's agent holds a giving policy and brokers help; profiles stay current from LinkedIn; chapter leads get demand they can act on.
- **Value in six months:**
  - More meetings that happen and help
  - Fresher directory data
  - Less volunteer time spent matching people
  - A stronger reason to hold the paid Infinity Pass
  - More event attendance, and with it donations at checkout to the HEC Foundation
- **Why now:** a model can understand a voice note in many languages, keep to a written policy and explain a match, at a cost that works for tens of thousands of members.
- **Why Mistral:** speech, documents and reasoning from one European provider, with EU hosting and open-weight models HEC could run itself.
- **Cost:** about $480 a year for voice at list price; text-model cost and integration still to estimate.

**Six-month pilot:**
- **Month 1:** consent design, data protection review, integration route with AlumnForce, baselines.
- **Month 2:** profile and policy agents live in three chapters (e.g. Singapore, London, New York).
- **Months 3 to 5:** missions and asks live; weekly digests; monthly metric reviews.
- **Month 6:** go or no-go on all chapters.

**Metrics:** headline is meetings that happen and help, per active member. Also:
- Ask reply rate within 72 hours
- Answers given
- Time to first connection after a move
- Share of fresh profiles
- Share of alumni with a policy
- Attention kept within budget (100% by design)
- Dormant alumni re-engaged
- Content readable in the member's language

Targets are left blank until month 1 measures baselines. Demo dashboards use synthetic data and say so.

## 13. Demo and pitch

**Loom script (about 3 minutes, phone and laptop side by side):**
1. The real app: Clem's stale profile, "Not provided", the 20,043-member chapter with no event. One line: the network is not short of people, it is short of willing, reachable attention.
2. In WhatsApp, the VIBE organiser sends a voice note: "We need five alumni judges for Saturday's hackathon."
3. On the web, the negotiation log streams: one agent accepts, one proposes a later slot, one declines politely.
4. Inès's phone gets a decision card with buttons; the agent only asks the human when the policy cannot decide. Her reply: yes, but only until five.
5. Ask the network: a student's question, three voice answers, one brief crediting each alum.
6. Profile sync: a job change on LinkedIn appears on Clem's HEC profile, with Undo.
7. The three homes and Edit home, then the six-month pilot.

**Pitch outline:**
1. The problem shown in the real app
2. Who feels it
3. Relais in one sentence
4. Live demo
5. How it is built with Mistral
6. Privacy and fit with HEC Alumni
7. Metrics and the pilot
8. The ask: three pilot chapters and access to baseline data

**Links:**
- Internal context doc: https://claude.ai/artifact/5c60aa92-0ab9-4b8f-b72a-cf4952d18c30
- Handover doc for Mistral: https://claude.ai/artifact/6234a350-732b-4974-8756-d39537bb7f18
- Pitch deck: https://claude.ai/artifact/81e5bebf-fa27-47ce-b7a1-12ed5bdcabe8. Its order is cover, problem, insight, solution, flow, three UI slides, missions, answers, Mistral, fit, measure, close. It still uses the old cream style; restyle to blue-soft.
- Design canvas: https://claude.ai/artifact/4ufys61tu9FCe1my3GnmQA

## 14. Open items

**Before 16:00:**
- [ ] Confirm Mistral calls are live on the deployed app
- [ ] GET webhook verification handler
- [ ] `/api/transcribe` route for browser voice notes
- [ ] Rename Hugo to Inès
- [ ] Three role homes and Edit home in the web app
- [ ] Shorten WhatsApp button titles to 20 characters or fewer
- [ ] Restyle the deck to blue-soft
- [ ] Record the Loom, submit

**Later:**
- [ ] Decide whether voice-note profile changes need a read-back or apply with Undo like LinkedIn changes
- [ ] Campus access as an answering reward needs HEC's agreement
- [ ] Confirm what API access AlumnForce would give a pilot
- [ ] Final name
- [ ] Medium 3.5 per-token price for the cost line
- [ ] JOMO track fit, if attempted

## 15. Writing rules for anything shared

Plain, flowing prose. No em dashes. No "not just X but Y" constructions, no reflexive lists of three, no closing summaries. Avoid words like delve, seamless, robust, leverage, unlock, empower, journey, landscape. Use specific names, numbers and dates. When a fact is missing, say so rather than filling the gap.
