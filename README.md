# MAPLE AI — DyslexiAide & Accessible Healthcare

**MAPLE AI** is a modular Node.js, Express, and vanilla JavaScript platform designed to make healthcare information and learning accessible by addressing **dyslexia** and **communication barriers**.

---

## Understanding the Problem

### 1. Dyslexia — How Text Looks & Why It Matters

> **"Dyslexia is not a problem with intelligence. It's a different way the brain processes information."**

For individuals with dyslexia, standard dense text—especially complex medical prescriptions, dosage schedules, and academic passages—can appear visually unstable and exhausting to decode:

- **Letters may look jumbled or move around** (e.g., crowding, reversals like `b`/`d` or `p`/`q`, and shifting baselines).
- **Words can be hard to focus on**, making it easy to lose one's place across lines.
- **Reading takes significantly more effort and energy**, leading to fatigue and misread instructions.

<p align="center">
  <img src="docs/images/dyslexia-normal-vs-perspective.jpg" alt="How Text Looks: Normal Vision vs. Dyslexia Perspective" width="760" />
</p>

**How MAPLE AI solves this:** DyslexiAide personalises the entire reading experience—applying dyslexia-friendly fonts, adjustable line/letter spacing, calming colour overlays, simplified plain-language rewrites, voice guidance, and structured prescription mind maps.

---

### 2. Breaking Healthcare Communication Barriers (SignBridge & Accessible Care)

Patients who are **Deaf, hard-of-hearing, or speech-impaired**—as well as patients struggling with unfamiliar medical terminology—often face critical communication barriers during clinical consultations.

<p align="center">
  <img src="docs/images/communication-barrier-signbridge.jpg" alt="Breaking Healthcare Communication Barriers with MAPLE AI SignBridge" width="760" />
</p>

**How MAPLE AI solves this:** SignBridge and NeuroLens AI bridge the gap between patients and healthcare professionals by converting complex clinical notes into clear, visual, voice-assisted, and accessible formats.

---

## Platform Features & Visual Tour

<p align="center">
  <img src="src/shared/assets/boy_reading.png" alt="Reading Assistant" width="210" />
  <img src="src/shared/assets/boy_studying.png" alt="Learning Studio & Mind Mapping" width="210" />
  <img src="src/shared/assets/boy_listening.png" alt="Audio & Phonics Learning" width="210" />
</p>

### DyslexiAide Learning & Healthcare Suite

| Feature | Route | What It Does |
| :--- | :--- | :--- |
| **NeuroLens AI** | `/neuro` | Smart reading & writing assistant with eye-tracking focus support and distraction-free guidance. |
| **Reading Assistant** | `/read` | Simplifies medical prescriptions and dense documents with OCR, voice read-aloud, and custom colour overlays. |
| **Prescription Mind Mapping** | `/mindmap` | Converts handwritten or complex prescriptions into structured visual mind maps with spelling resolution and voice control. |
| **Visual Story Mode** | `/story` | Turns lessons and healthcare concepts into engaging visual stories. |
| **Phonics & Audio Learning** | `/phonics`, `/audio` | Interactive letter-sound tracing, phonetic breakdowns, and audio-first study modules. |
| **Comfort & Personalisation** | `/settings` | Customises fonts, text size, line/letter spacing, colour themes, and language (**English, Tamil, Kannada, Hindi**) across the entire app, with one-click reset. |
| **Screening Hub & Tasks** | `/screen`, `/tasks` | Multi-step screening games, comfort profiling, and daily practice tasks tailored to each learner. |
| **Progress & Insights** | `/progress` | Real-time hexagon analytics tracking reading, phonics, memory, and daily consistency. |
| **Guardian Portal** | `/guardian` | Secure guardian dashboard for monitoring student progress, tasks, and consent. |

### Interactive Learning Game Worlds (`/games`)

Six adaptive mini-games build phonological awareness, letter recognition, working memory, auditory processing, and numerical fluency:

<p align="center">
  <img src="src/features/dyslexia-aide/games-worlds/assets/novaquest_icon.png" alt="NovaQuest" width="90" />
  <img src="src/features/dyslexia-aide/games-worlds/assets/lexa_icon.png" alt="Lexa" width="90" />
  <img src="src/features/dyslexia-aide/games-worlds/assets/wordoria_icon.png" alt="Wordoria" width="90" />
  <img src="src/features/dyslexia-aide/games-worlds/assets/memorise_icon.png" alt="Memorise" width="90" />
  <img src="src/features/dyslexia-aide/games-worlds/assets/echox_icon.png" alt="EchoX" width="90" />
  <img src="src/features/dyslexia-aide/games-worlds/assets/numeron_icon.png" alt="Numeron" width="90" />
</p>

- **NovaQuest** — Visual focus & symbol tracking
- **Lexa** — Letter-sound & `b`/`d` discrimination
- **Wordoria** — Word building & spelling fluency
- **Memorise** — Visual & sequential working memory
- **EchoX** — Auditory discrimination & sound matching
- **Numeron** — Number sense & sequencing

---

## Quick Start

1. Install dependencies and configure your local `.env` file (never commit `.env` or API keys):
   ```bash
   npm install
   ```
   Optional environment variables in `.env`:
   - `GEMINI_API_KEY` — AI reading simplification & prescription mind-mapping
   - `YOUTUBE_API_KEY` — Visual story video search
   - `REPLICATE_API_KEY` — Visual story generation

2. Run migrations, seed sample data, and start the server:
   ```bash
   npm run migrate
   npm run seed
   npm start
   ```

Open [http://localhost:3005](http://localhost:3005).

## Clean Modular Structure (Merge-Ready)

For the full directory map and quick file extraction guide, see [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md).

Each feature in `src/features/` is self-contained (own `feature.config.js`, `pages/`, `api/`, `db/migrations/`, and `README.md`) with **zero cross-feature imports**:

```text
├── server.js                        # Root entry point (delegates to src/app/server.js)
├── package.json
├── scripts/
│   ├── build-check.js               # Verifies JS syntax, HTML links, and feature boundaries
│   ├── check-boundaries.js          # Enforces zero cross-feature imports
│   ├── seed-doctor.js               # Seeds sample doctor account
│   └── seed-screening.js            # Dev-only DEMO screening profiles (is_demo=1)
├── data/
│   └── maple.db                     # SQLite database (WAL mode)
└── src/
    ├── app/
    │   └── server.js                # Express app, static mounts, feature auto-discovery
    ├── registry/
    │   └── index.js                 # Discovers and mounts src/features/*/feature.config.js
    ├── core/                        # Shared auth, roles, consent, audit, DB client & migrations
    │   ├── db/migrations/           # Numbered core SQLite migrations (001–007)
    │   ├── portal-auth.js
    │   ├── role-middleware.js
    │   └── routes.js
    ├── shared/                      # Shared styles, assets, analytics, and UI components
    └── features/
        ├── dyslexia-aide/           # Learning tools (/home, /read, /story, /mindmap, /phonics, /games, /audio, /speak, /write, /neuro, /settings)
        ├── screening/               # Screening Hub, 4-question clinical games, analysis & reports (/screen, /screen/test/:key, /screen/result, /tasks, /login, /signup, /consent)
        ├── progress-dashboard/      # Real-time Progress & Insights (/progress)
        ├── doctor-portal/           # Clinician portal (/doctor)
        └── guardian-portal/         # Guardian portal (/guardian)
```

## Verification Commands

- `npm run build` — Checks JS syntax, HTML asset/route links, and feature boundaries
- `npm test` — Runs `node --test` unit tests
- `npm run migrate:status` — Shows applied core & feature migrations
- `npm run seed:screening` — Seeds dev-only DEMO profiles (`is_demo = 1`)
