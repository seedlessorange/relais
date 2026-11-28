# Relais: network agents for HEC Alumni

Nov 28, 2026 · @Clementine

## Summary

Relais (working name) gives every HEC alumnus a network agent that holds their giving policy and brokers introductions for them. We enter it in two Vibeathon tracks: HEC Talents (AI-powered alumni engagement) and Mistral AI (AI company transformation), with HEC Alumni as the company.

The network has people: [80,000 graduates in 152 countries, 89 international chapters and 1,200 volunteers](https://www.hec.edu/en/association). What it lacks is attention that is willing and reachable. Profiles go stale, contact details are hidden, and nobody can tell who is open to a coffee.

Relais works in three moves. A profile agent keeps each profile current from a 60-second voice note or a CV. A giving policy, set once by voice, says what each alum will offer, to whom and how often. When someone asks for help, their agent negotiates with the alumni agents and comes back with meetings both sides have already agreed to.

## Two briefs, one product

Mistral asks teams to pick a real company and build a product it will value six months from now. HEC Alumni is a real organisation, and the HEC Talents brief already names its pain, so one build can answer both juries.

| Jury asks | Source | Where Relais answers it |
| --- | --- | --- |
| The specific alumni engagement problem | HEC Talents (1) | Willing, reachable attention is scarce; see the app analysis and problem sections |
| The solution from the alumni perspective | HEC Talents (2) | A personal agent and a giving policy set once by voice |
| A realistic user journey or functional proof of concept | HEC Talents (3) | Four journeys and a working demo |
| Data, tools and resources for implementation | HEC Talents (4) | Data, tools and resources section |
| How to measure success | HEC Talents (5) | Metrics section |
| Why will this matter to the company in six months? | Mistral (Value) | Six-month pilot and business case |
| What can AI do now that it could not before? | Mistral (AI capabilities) | Agents that act under delegated consent, in any language, at a cost that scales to 80,000 people |
| How will you use Mistral to build it? | Mistral (Build) | Voxtral, Mistral OCR, Mistral Medium 3.5 and the Agents API |
| One-page business case | Mistral deliverable | Business case section |

HEC also scores five qualities: innovative, personalized, actionable within the existing HEC Alumni ecosystem, scalable across countries and generations, and measurable. The brief adds one warning that shapes this design: think beyond a chatbot or a networking platform. Relais has no chat window; its output is a booked meeting.

Logistics for today: Milestone 1 at 12:00, Milestone 2 at 14:30, submissions close at 16:00 (live app link, pitch, Loom demo), judging 16:00 to 17:30. The Mistral jurors listed are Alisdair Broshar (Growth Engineer) and Joffrey Thomas (Developer Relations Engineer); the deck notes link Joffrey to a Voxtral event, so a voice-first demo plays to his work.

Confirmed with the organisers: one project can be submitted to both tracks.

## The current app: what already works

The HEC Alumni app already has most of the plumbing Relais needs, so we plug into it rather than replace it. This reading comes from screenshots taken in the app on 28 November 2026 with a student account.

| What works | Seen in the app | Why it matters for Relais |
| --- | --- | --- |
| One app for the whole offer | Bottom bar: Home, Agenda, Job Board, Clubs, Menu | Relais can live as one more module, not a new app to download |
| Location-aware directory | "Around me" button and a "Recently updated profiles" list | The relocation journey already has a geographic hook |
| Privacy controls per member | Notice that the member has set data privacy preferences, so some contact details are hidden | Members already expect to control what is shared; Relais builds on that habit |
| Meeting link on the profile | "Add a meeting link" button on the member profile | Agents can book a slot without exposing email or phone |
| Interests field | "Edit your interests" dialog, comma-separated | Raw material for matching once it is structured |
| Large, active communities | HEC We&men has 27,016 members; HEC International Paris Chapter has 20,043 | The audience for targeted invitations already exists |
| Events with ticketing and social proof | Generation Share talk shows 60 attendees and 1 interested, attendee photos, a "Follow the event" toggle | Attendance data can feed recommendations and success metrics |
| Giving built into checkout | Club HEC Vins order (€70) offers a donation to the HEC Foundation | Engagement and fundraising already sit in the same flow |
| Engagement counters | Post with 236 views and 1 like; comments with timestamps | Baselines for measuring change are already logged |
| Membership badges | Infinity Pass badge on profiles | A natural place to show a giving record |

Mentoring runs on [HEC Pulse, managed on the My Job Glasses Experience platform](https://hecalumni.fr/en/page/mentoring), and the [App Store notes](https://apps.apple.com/fr/app/hec-alumni/id6474420589) say members can join a programme and manage mentoring relationships from the app. Relais should hand a coffee that turns into mentoring over to Pulse, not compete with it.

## The current app: where it loses alumni

The app stores who people were and broadcasts to large groups, but it cannot tell anyone who is willing to help right now. Seven gaps show up in the screenshots.

| Gap | Evidence in the app | Effect |
| --- | --- | --- |
| Stale, inconsistent profiles | A current MBA student's profile still shows Madrid, "Etudiant", an empty job title and 0 contacts. Another profile lists "MBA HEC, Graduated 2023" and "MBA HEC, Pending graduation 2023" | Any matching built on this data misfires, and members stop trusting the directory |
| No signal of willingness | Directory cards show name, employer and city only | Students guess who to contact; alumni receive cold, vague requests |
| Contact details hidden | Email and phone show "Not provided" on a profile with privacy settings on | The directory ends in a dead end, so outreach moves to LinkedIn |
| Language | Generation Share event page: "Sorry, this content is not available in English" | International alumni miss part of the programme |
| Big groups, little activity | International Paris Chapter: 20,043 members and "No event planned yet". Club HEC Vins post: 236 views, 1 like. HEC We&men post: 1 like | Broadcast feeds reach many people and connect very few |
| Recommendations that ignore the member | "Suggested events" shows a grid of identical Île-de-France Ouest badges; the job board shows EDF process-engineering roles to an MBA student | Relevance is HEC's first criterion, and the app does not use what it knows |
| Interests as free text | "Edit your interests": one box, "separate your interests with commas" | Hard to match on, and nothing prompts members to fill it |

These are observations from one account on one day. To size them we need HEC Alumni figures: share of profiles updated in the last 12 months, share with hidden contact details, reply rates on directory messages, and event attendance by member.

## The website: richer than the app, same gap

The website at hecalumni.fr, built by AlumnForce, offers more than the app: HEC Pulse mentoring with matching, a filtered directory, 1,579 groups and 112 upcoming events. Yet it still cannot say who is willing to help, and the member does all the searching. Reviewed logged in with a student account on 28 November 2026.

| What the website has | What we saw | What it means for Relais |
| --- | --- | --- |
| HEC Pulse mentoring | Long-term mentoring (6 months) and flash mentoring (30 minutes to 1 hour); "smart matching" from interests and goals; built-in messaging and video, no contact details shared. Mentees must be up to date with their membership fee | Relais does not compete with Pulse. It covers what Pulse does not: asks smaller than a mentoring session, asks bigger than one person, and channels outside the platform |
| Detailed directory filters | Class, sector, programme, city, country, clubs, language abilities, expertise, position, current and previous company, current situation, plus a map view | The data needed for matching already exists |
| Detailed privacy settings | Twelve kinds of data (personal email, phone, professional aspirations, CV and more), each shareable with the whole network, contacts, class, graduates, students or recruiters | Members control who sees what. Nobody can say what they are open to |
| Profile nudge | "Your profile is 32% complete" on the home page | A natural entry point for the voice profile refresh |
| Recruiter area and volunteer listings | CV library, candidate alerts, volunteer opportunities on the job board | More asks Relais could route |

Where the website falls short:

- Search is by keyword, not by need. "fintech Madrid" returned 10 members, some matched only through a past employer or a Madrid university, and one based in Montpellier. Nothing shows who would say yes.
- 1,579 groups, sorted by size or name, with no guidance on which ones fit a member.
- 112 upcoming events in one list, titles in a mix of French and English. Several online sessions show single-digit registrations.
- Stale data again: the account still shows a Madrid address, flagged as invalid, and the English interface shows an untranslated field ("Nombre d'enfants").

Two consequences for the pitch. First, the giving policy is the missing column in the privacy settings: next to "who can see my phone number" sits "what I am open to, and how often", which makes Relais an extension of what members already use. Second, AlumnForce lists an API and an "AI Copilot" among its features ([GetApp](https://www.getapp.com.au/software/129715/alumnforce)), so a chatbot may arrive from the vendor anyway. Relais stands apart through missions and agent-to-agent negotiation, not chat.

## The problem, from both sides

An alum who would happily give 30 minutes a month has no way to say so, and the student who needs those 30 minutes has no way to find them. Our brainstorm listed what each side wants; every item maps to a part of Relais.

| Need from the brainstorm | Who | How Relais handles it |
| --- | --- | --- |
| Know who is open to a coffee | Students | Giving policies make willingness visible before anyone asks |
| Jobs, internships and research help | Students | Asks are routed to alumni whose policy covers that topic |
| Alumni businesses near you | Students | Location from refreshed profiles plus the "Around me" directory |
| Alumni events worth going to | Both | Personal picks from interests and past attendance, in the reader's language |
| An easier way to update a profile (voice, LinkedIn) | Alumni | Profile agent: a voice note or a LinkedIn "Save to PDF" export becomes a diff to confirm |
| Find similar alumni by interest | Alumni | Matching on structured interests, not a comma-separated box |
| Feel good about helping students | Alumni | A giving record on the profile and a short note after each meeting |
| Reconnect with classmates; yearly reunion | Alumni | Community agent spots class clusters by city and drafts the reunion |
| Exchange expertise: you get if you give | Alumni | Give-and-get ledger; givers get priority on their own asks |
| Find talent for your own projects; opportunities for your kids | Alumni | Asks work in both directions, alumni to students too |

The life moments that trigger most asks, also from the brainstorm: moving to a new city, career help, support for a new venture, and social connection. People already coordinate over WhatsApp and Telegram, Handshake and personal meeting links, so Relais should deliver into those channels rather than ask people to check one more inbox.

One more point from the brainstorm: alumni often do not answer. Our reading is that they get too many vague requests with no context, and no easy way to say no. That is a design problem agents can solve.

## The solution: agents that spend alumni attention well

Relais treats each alum's time as a budget they control. A giving policy says what they will give and how often; agents enforce it, so every request that reaches a person is one they already said yes to in principle.

| Part | What it does | What the person sees |
| --- | --- | --- |
| Profile agent | Turns a 60-second voice note, a CV or a LinkedIn "Save to PDF" export into a proposed profile update. Nudges when a profile looks stale or a life moment shows up (new city, new role) | A diff card: old value, new value, confirm or edit |
| Giving policy | Set once by voice: topics, who can ask (students, alumni, which programmes), monthly budget, languages, format, meeting link, dates to avoid | A policy card they can change at any time |
| Network agent (one per member) | Takes an ask, shortlists people, writes each a short brief, negotiates with their agents, books the slot | Two or three confirmed meetings, each with a reason |
| Alumni agent (one per alum) | Answers for its alum inside the policy: accept, propose another slot, decline politely, or pass to the human when unsure | A weekly digest: what was accepted, what was declined, what needs them |
| Community agent | For chapter and club leads: spots clusters of demand (for example newcomers to one city) and drafts the event and its invitation list. Translates events and posts into each reader's language | A suggested event with its audience, ready to publish |
| Give-and-get ledger | Records meetings given and received. Givers get priority when they ask | A giving record on the profile, next to the Infinity Pass badge |

Three rules hold everywhere:

1. Nothing goes out under a person's name without their policy or their explicit yes.
2. Contact details are never shared until both sides agree; the meeting link does the job.
3. Relais reads only what members give it. No scraping of LinkedIn or anything else.

This answers "think beyond a chatbot" directly. Nobody chats with Relais. You say what you need or what you will give, and meetings happen.

## Beyond the app: missions, not chats

You say what you want once, and Relais turns it into a mission that runs for days, in the channels people already use, and comes back with confirmed people. That is what separates it from a chatbot.

|  | A chatbot | A Relais mission |
| --- | --- | --- |
| What you get | Answers | Confirmed meetings, judges, speakers |
| How long it works | While you type | For days after you leave |
| What starts it | You open the app | You, or a change: a new city, a new event, a visit to Paris |
| Who it talks to | You | An agent on each side, negotiating |

### Where it lives

- WhatsApp, for production: voice notes and reply buttons, where international alumni already are. It runs on Meta's WhatsApp Business Platform, which needs business verification, so it is not today's demo channel.
- Telegram, for the demo: a bot that takes voice notes and shows buttons, set up in minutes and wired through n8n.
- Email and calendar: every booked meeting arrives as a calendar invite; the Friday digest is an email.
- The HEC Alumni app: home of profiles, policies and the chapter dashboard, but not where daily interaction has to happen.

### Missions beyond networking

| Mission | Who sets it | What Relais does |
| --- | --- | --- |
| Staff a campus event | A student club, for example VIBE: "five alumni judges with AI or finance backgrounds, Jouy-en-Josas, Saturday afternoon" | Finds alumni whose policy includes campus events, negotiates, sends travel details (RER C, then bus 6132), collects bios for the deck, sends thanks and photos, offers the winning team a follow-up mentor |
| MBA and HEC student swaps | Any student | MBAs share industry experience; Grande École students offer Paris and French admin know-how, languages, tech skills. The ledger keeps it balanced. Also forms teams for hackathons and startups across programmes |
| 30-second answers | Anyone with a precise question | Routes it to three alumni who reply by voice note, then compiles a short brief. The smallest unit of giving |
| Alumni in town | An alum: "I'm in Paris 3 to 5 December" | Fills the visit with a guest talk in a class or two student coffees |
| Reunion autopilot | A class anniversary | Finds the class, polls dates, drafts the event for a volunteer to publish |

The giving ladder runs from a 30-second voice answer, to a 15-minute call, to judging or speaking on campus, to mentoring on HEC Pulse. Most alumni will never mentor; many will answer a voice note.

The demo leads with event staffing. The organisers' own Vibeathon deck marks the jury as still to be confirmed, so we built the agent we needed.

## User journeys

Four people, all fictional, cover the brief: a relocator, a student, a giving alum and a chapter lead. The demo runs the first three live.

### 1. Marc moves from Paris to Singapore (the HEC example)

1. Marc records a voice note in the app: "I'm moving to Singapore in March to join a payments company. I'd like to meet people in fintech and find a running group."
2. The profile agent proposes the update (city, employer, start date). Marc confirms.
3. His network agent finds the Singapore chapter, checks the policies of alumni there who accept newcomers, and negotiates.
4. Within a day Marc has two coffees booked through their meeting links, an invitation to the next chapter event, and a note on who runs the chapter.
5. Two weeks after each coffee, a one-tap check-in asks whether it happened and whether it helped.

### 2. Sofia, an MBA student, looks for a product role

1. Sofia asks, in English: "I want to understand product roles in fintech in Madrid before I apply."
2. Her agent shortlists six alumni and sends each agent a three-line brief.
3. Agent A accepts a Tuesday slot. Agent B proposes a date after 15 January. Agent C declines politely because students are outside that alum's policy this month.
4. Sofia sees the outcome, not the negotiation: two meetings and one waitlist spot, each with a sentence on why this person fits.

### 3. Inès, MBA alumna, decides what she will give

1. Inès records once: "Two student coffees a month, product and fintech, English or Spanish, Tuesdays, 20 minutes, here is my link. No recruiting asks."
2. The policy agent turns this into a policy card. She adjusts one field.
3. From then on her agent handles requests. Her Friday digest says: "Two accepted under your rules, three declined for you, one needs you: a founder asking about hiring."
4. After each coffee her giving record grows, and her own asks get priority.

### 4. Théo leads a chapter with 20,000 members and no events planned

1. The community agent tells Théo that 38 members of his chapter mentioned wanting to meet internationals this month (a demo figure).
2. It drafts an event, an invitation list and the text in English and French.
3. Théo edits one line and publishes. Attendance and follow-up meetings flow into his chapter dashboard.

## How it is built with Mistral

Every agent runs on Mistral models; HEC Alumni keeps the data, and the existing app stays the place where people act.

&#91;embedded content: Relais architecture · 3 inputs, 4 agents, data and the app\]

The network agent is the centre of the demo: it talks to alumni agents, and each alumni agent answers from its own policy.

| Job | Mistral model | Note |
| --- | --- | --- |
| Voice to text | Voxtral Mini Transcribe V2 | [$0.003 per minute through the API](https://mistral.ai/news/voxtral-transcribe-2) |
| Read CVs and LinkedIn PDFs | Mistral OCR 4.1 (`mistral-ocr-latest`) | [Mistral changelog](https://docs.mistral.ai/resources/changelogs) |
| Agent reasoning, structured output, translation | Mistral Medium 3.5 | [Default model in Le Chat](https://heise.de/-11278054) |
| Matching at scale | Mistral embeddings | Needed past a few hundred profiles; the demo ranks in context |
| Hosting agents with tools | Agents API | The demo can use plain chat completions with the same prompts |
| Option to run voice on HEC servers | Voxtral Realtime, open weights under Apache 2.0 | [Deployable on edge for privacy-first apps](https://mistral.ai/news/voxtral-transcribe-2) |

Check exact model IDs in the Mistral console before wiring them in.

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

- Profile agent: given the current profile and a transcript, return a list of changes as `{field, old, new, confidence}`. Never invent a value that was not said.
- Policy agent: turn the voice note into the policy JSON above; ask one follow-up question if the budget or audience is missing.
- Alumni agent: you act for one alum and their policy. Accept only if topic, asker type, language and budget all fit. Counter if only the date fails. Decline politely without revealing the policy. Escalate hiring, investment and press asks. Never share contact details.
- Network agent: tools `search_alumni`, `send_brief`, `book_slot`. Shortlist at most six people, write each a three-line brief, stop after two accepts.

### Hackathon stack

Two people, Claude Code and Mistral, n8n where it saves time. One builds the Telegram flow in n8n: voice note in, Voxtral transcription, Mistral Medium 3.5 turns it into an ask or a mission, reply with buttons. The other builds the web app with Claude Code: profile diff, live negotiation log, event staffing screen and dashboard, deployed for the live link. Both share one JSON file of 50 synthetic alumni with profiles and policies, labelled as fictional. The Mistral key stays server-side, in n8n credentials and the web app's server.

Voice cost at scale: if each of 80,000 alumni records two minutes a year, that is 160,000 minutes, about $480 a year at $0.003 a minute. Text-model cost still needs the Medium 3.5 per-token price from Mistral's pricing page.

## Privacy, consent and fit with HEC Alumni

Relais turns the app's privacy settings from a dead end into a feature: agents broker the introduction, so nobody has to publish an email or phone number to be reachable.

Consent is layered and opt-in:

1. Joining Relais is a choice; a member without a policy is never contacted through it.
2. The policy is the consent. Members see it as a card, change it at any time, and can pause it in one tap.
3. Profile updates are proposals. Nothing changes until the member confirms the diff.
4. Contact details and meeting links are shared only after both sides say yes.
5. Voice notes are transcribed and then deleted; only the confirmed text is kept.

Why Mistral fits the data question: this is personal data held by a French public-interest association, much of it about EU residents. Mistral offers EU-hosted inference, and its open-weight models, such as Voxtral Realtime, let HEC run parts of the stack on its own servers. Whether the association needs that level of control is a question for its data protection officer, not something we assume.

Fit with what exists today:

- Relais sits inside the HEC Alumni app as a module, next to the directory, agenda and job board.
- It reuses fields the app already has: meeting link, interests, location, group membership, event attendance.
- When a coffee turns into a mentoring relationship, Relais hands it over to HEC Pulse on My Job Glasses.
- Chapter and club leads keep publishing events in the app; the community agent only drafts.

Open question: who builds and hosts the current app, and does it offer an API or webhooks? That decides whether Relais plugs in through an API, an embedded web view, or a data export in the pilot.

## Data, tools and resources

Most of the data Relais needs already exists in the app; four new records are added, and the team needed for a pilot is small.

| Resource | Used for | Exists today? |
| --- | --- | --- |
| Directory profiles (role, employer, city, programme, year) | Matching and shortlists | Yes, often stale |
| Interests field | Matching on topics | Yes, free text |
| Meeting link field | Booking without sharing contact details | Yes |
| Group and chapter membership | Routing newcomers; event audiences | Yes |
| Event attendance and follows | Recommendations; success metrics | Yes |
| Job board | Matching career asks to employers with alumni inside | Yes |
| HEC Pulse mentoring data | Handover for longer relationships | Yes, on a separate platform |
| Giving policies | What each alum will give | New |
| Asks and decisions | Negotiation log; reply-rate metrics | New |
| Give-and-get ledger | Giving record and priority | New |
| Meeting check-ins | Did it happen, did it help | New |

Tools: the Mistral API (or self-hosted open-weight models for voice), the app's API or a web view to embed Relais, an email or WhatsApp sender for digests, and a small database for the new records.

People for a six-month pilot: a product owner inside the HEC Alumni team, one or two developers, the data protection officer for a review, and three chapter leads who volunteer their chapters. Budget is still to be estimated once the app integration route is known.

## Measuring success

The headline metric is meetings that happen and help, per active member. Everything else explains why that number moves.

| Metric | How it is measured | Baseline today | Pilot target |
| --- | --- | --- | --- |
| Ask reply rate | Share of asks that get an answer (accept, counter or decline) within 72 hours | Unknown; need directory message data | To set once the baseline is known |
| Meetings that happened | Check-ins confirming the meeting took place | Not measured today | To set |
| Meetings that helped | Share of check-ins rated useful | Not measured today | To set |
| Time to first connection after a move | Days from a city change on the profile to the first meeting in that city | Not measured today | To set |
| Fresh profiles | Share of members who updated their profile in the last 6 months | Need HEC Alumni figure | To set |
| Givers | Share of pilot alumni with an active giving policy | 0 (new) | To set |
| Attention kept within budget | Share of alumni who never received more asks than their policy allows | 0 (new) | 100% by design |
| Dormant alumni re-engaged | Alumni with no app activity for 24 months who accept an ask | Need HEC Alumni figure | To set |
| Content readable in the member's language | Share of events and posts available in English and French | Need HEC Alumni figure | To set |
| Event attendance from recommendations | Tickets bought after a Relais suggestion | Not measured today | To set |

We deliberately leave targets blank rather than invent them. The first month of the pilot measures baselines; targets are agreed with HEC Alumni after that. In the demo, the dashboard runs on synthetic data and says so on screen.

## Six-month plan and business case

In six months HEC Alumni can have Relais running in three chapters with measured results, enough to decide whether to roll it out to all 80,000 members.

1. Month 1: consent design and DPO review, integration route agreed with the app provider, baselines pulled from the app.
2. Month 2: profile and policy agents live for the pilot chapters (for example Singapore, London and New York); chapter leads recruit the first givers.
3. Months 3 to 5: asks and negotiation live; Friday digests; monthly review of the metrics table with the chapter leads.
4. Month 6: results against baselines and a go or no-go on rolling out to all chapters and clubs.

### One-page business case

Problem. HEC Alumni has 80,000 graduates, 89 international chapters and 1,200 volunteers, but members cannot see who is willing to help, contact details are often hidden, and profiles go stale. Large groups broadcast to thousands and connect few.

Product. Relais gives each member an agent that holds a giving policy and brokers introductions. A profile agent keeps data current from a voice note or a CV. A community agent helps chapter leads turn demand into events, in every member's language.

Value to HEC Alumni in six months. More meetings that happen, measured from check-ins. Fresher directory data for every other service the association runs. Less volunteer time spent matching people by hand. A stronger reason to hold the paid Infinity Pass, which funds the association. More event attendance, and with it more donations at checkout to the HEC Foundation.

Why now. Until recently a system like this needed people to fill forms. Today a model can understand a voice note in any of many languages, keep to a written policy, and explain a match in a sentence, at a cost that works for tens of thousands of members.

Why Mistral. Speech, document reading and reasoning come from one European provider, with EU hosting and open-weight models HEC could run itself.

Cost. Voice transcription for every member is about $480 a year at list price (two minutes per member per year); text-model cost and integration work are still to be estimated.

Risks. Low adoption by givers; integration limits of the current app; matching quality on stale data. Each is covered in the risks section.

## Today: build plan, demo and pitch

The demo must show one negotiation happening live; everything else can be a clean screen with synthetic data.

### Build plan to 16:00

- [ ] By 13:00: synthetic dataset (50 alumni, 10 students, 1 campus event); Mistral key working in n8n and in the web app
- [ ] 13:00 to 14:30 (Milestone 2), person A: Telegram bot in n8n, voice note to Voxtral to a structured mission, reply with buttons
- [ ] 13:00 to 14:30 (Milestone 2), person B: negotiation endpoint (network agent plus alumni agents) with a live log in the web app
- [ ] 14:30 to 15:15: event staffing mission for the Vibeathon jury; profile diff on Clem's real profile; policy card
- [ ] 15:15 to 15:40: dashboard on synthetic data; translation of one French event page; one-page business case
- [ ] 15:40 to 16:00: record the Loom, submit the app link, pitch and business case

### Demo script (about 3 minutes)

1. Open on the real app: Clem's stale profile, "Not provided", the 20,043-member chapter with no event planned. One line: the network is not short of people, it is short of willing, reachable attention.
2. On a phone, in Telegram, the VIBE organiser sends a voice note: "We need five alumni judges for Saturday's hackathon."
3. On the web screen the negotiation log streams: one agent accepts, one proposes a later slot, one declines politely. Judges confirmed, travel details and bios gathered.
4. An alum's phone shows a Telegram card with Accept and Other time buttons: the agent only asks the human when the policy cannot decide.
5. Profile refresh: a voice note corrects Clem's city, role and programme; confirm.
6. Chapter dashboard on synthetic data, then the six-month pilot.

### Pitch outline

1. The problem, shown in the real app
2. Who feels it: students who cannot find help, alumni who get vague asks
3. Relais in one sentence and one drawing
4. Live demo
5. How it is built with Mistral, and why Mistral
6. Privacy and fit with the HEC Alumni app
7. What we measure, and the six-month pilot
8. The ask: three pilot chapters and access to baseline data

## Risks, open questions and sources

The biggest risk is that too few alumni set a giving policy; the pilot starts with chapter leads and active volunteers for that reason.

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Few givers sign up | No supply, no meetings | Start with the 1,200 volunteers; giving record and priority on own asks |
| An agent says yes to something the alum would refuse | Trust breaks fast | Narrow policies, escalate anything unusual, weekly digest shows every decision |
| Matching on stale data | Wrong people get briefed | Profile refresh comes first in the pilot; low-confidence matches are dropped |
| The current app has no API | Integration stalls | Embedded web view or nightly data export for the pilot |
| Privacy concerns | Members opt out | Opt-in only, no scraping, nothing shared before both say yes, DPO review in month 1 |
| Many teams build the Singapore example | We look like the rest | Lead with the agent negotiation and the attention budget, not the relocation story |

### Open questions

- [ ] The website and app are built by AlumnForce, which lists an API: confirm with HEC Alumni what access a pilot would get
- [ ] HEC Alumni baselines: none available today, so month 1 of the pilot measures them
- [ ] Name: shortlist Relais, Cordée, Passerelle, Envoy; decide by Milestone 2
- [ ] Exact Mistral model IDs and the Medium 3.5 per-token price
- [ ] JOMO track: need the JOMO brief to see whether the same engine fits

Settled: both tracks are allowed, and Clem's profile can appear in the demo.

### Sources

- [HEC Alumni association, key figures (hec.edu)](https://www.hec.edu/en/association)
- [HEC Alumni mentoring, HEC Pulse on My Job Glasses](https://hecalumni.fr/en/page/mentoring)
- [HEC Alumni app, App Store listing](https://apps.apple.com/fr/app/hec-alumni/id6474420589)
- [Voxtral Transcribe 2 announcement, pricing and open weights](https://mistral.ai/news/voxtral-transcribe-2)
- [Mistral changelog, OCR 4.1](https://docs.mistral.ai/resources/changelogs)
- [Mistral Medium 3.5 announcement coverage (heise)](https://heise.de/-11278054)
- Vibeathon 2026 deck and challenge briefs, provided by the organisers
- HEC Alumni app screenshots and team brainstorm notes, 28 November 2026

* hecalumni.fr pages reviewed while logged in (home, directory, mentoring, groups, agenda, account settings), 28 November 2026
* [AlumnForce features, GetApp](https://www.getapp.com.au/software/129715/alumnforce)
