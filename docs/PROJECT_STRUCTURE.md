# Project Structure & File Extraction Guide

MAPLE AI uses a **modular, feature-isolated architecture** so you can locate, inspect, or extract any single feature or module without touching unrelated code.

---

## Top-Level Layout

```text
Mapel/
├── server.js                  # Root entry point (starts src/app/server.js)
├── package.json               # Dependencies & npm scripts
├── .env.example               # Template for local API keys (copy to .env)
├── .gitignore                 # Excludes secrets, node_modules, WAL files
├── README.md                  # Overview, dyslexia & communication barrier guide
├── AGENTS.md                  # Architecture rules & route conventions
├── docs/
│   ├── PROJECT_STRUCTURE.md   # This map & extraction guide
│   └── images/                # Visual diagrams for README
├── data/
│   ├── maple.db               # SQLite database (local dev)
│   └── chat-history/          # Saved chat JSON history
├── scripts/
│   ├── build-check.js         # Verifies JS syntax, links & boundaries
│   ├── check-boundaries.js    # Ensures zero cross-feature imports
│   ├── list-tables.js         # Prints SQLite schema tables
│   ├── seed-demo-progress.js  # Seeds demo progress metrics
│   ├── seed-doctor.js         # Seeds sample clinician account
│   └── seed-screening.js      # Seeds demo screening profiles
└── src/
    ├── app/                   # Express app & landing page
    ├── core/                  # Shared auth, DB client, migrations, AI client
    ├── registry/              # Auto-discovers src/features/* modules
    ├── shared/                # Shared CSS, UI components, analytics, images
    └── features/              # Self-contained feature folders (0 cross-imports)
        ├── dyslexia-aide/     # Reading, mind mapping, phonics, games, settings
        ├── screening/         # Dyslexia screening games, scoring & reports
        ├── progress-dashboard/# Real-time analytics dashboard
        └── guardian-portal/   # Guardian monitoring & consent portal
```

---

## Quick File Extraction Guide

Need just one part of MAPLE AI? Grab the exact folder or file below:

| What You Need | Folder / File Path | Notes |
| :--- | :--- | :--- |
| **Landing Page** | `src/app/landing/` | `landing.html`, `landing.css`, `landing.js` |
| **Express Server & Routes** | `src/app/server.js` + `src/registry/index.js` | Auto-mounts every feature in `src/features/` |
| **Database Schema & Migrations** | `src/core/db/migrations/` | Numbered SQLite `.sql` & `.down.sql` migrations |
| **Auth & Role Middleware** | `src/core/portal-auth.js`, `src/core/role-middleware.js` | Shared identity & access control |
| **AI Client (Gemini wrapper)** | `src/core/ai-client.js` | Reads `GEMINI_API_KEY` from `.env` |
| **Multi-language (EN/TA/KN/HI)** | `src/shared/ui/maple-i18n.js` | Drop-in i18n script |
| **Shared Design System & Styles** | `src/shared/styles/` | `clay-design-system.css`, `portal.css`, `topbar.css` |
| **Reading Assistant** | `src/features/dyslexia-aide/reading-assistant/` | Standalone HTML/JS tool |
| **Prescription Mind Mapping** | `src/features/dyslexia-aide/mind-mapping/` | Prescription-to-mind-map engine |
| **Visual Story Mode** | `src/features/dyslexia-aide/visual-story/` | Story & visual learning UI |
| **Phonics & Audio Learning** | `src/features/dyslexia-aide/phonics-learning/`, `audio-learning/` | Multi-sensory learning modules |
| **6 Learning Game Worlds** | `src/features/dyslexia-aide/games-worlds/` | NovaQuest, Lexa, Wordoria, Memorise, EchoX, Numeron |
| **NeuroLens AI / SignBridge Entry** | `src/features/dyslexia-aide/pages/neurolens.html` | Focus & assistive interface |
| **Dyslexia Settings & Comfort** | `src/features/dyslexia-aide/settings/` | Fonts, spacing, overlays, reset |
| **Screening Hub & Scoring Logic** | `src/features/screening/` | Includes `analysis.js`, `items/`, `pages/`, and unit tests |
| **Progress & Insights Dashboard** | `src/features/progress-dashboard/` | Live hexagon & metric charts |
| **Guardian Portal** | `src/features/guardian-portal/` | Independent guardian feature module |

---

## Verification Commands

- `npm run build` — Verifies JS syntax, internal links, and zero cross-feature imports.
- `npm test` — Runs unit tests (`node --test`).
- `npm run migrate:status` — Checks applied SQLite migrations.
