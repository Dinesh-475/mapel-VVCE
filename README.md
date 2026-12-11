# DyslexiAide (Mapel)

DyslexiAide is a modular Node.js, Express, and vanilla JavaScript assistive learning, screening, and progress-tracking platform.

<p align="center">
  <img src="src/shared/assets/boy_reading.png" alt="Reading Assistant" width="200" />
  <img src="src/shared/assets/boy_studying.png" alt="Learning Studio" width="200" />
  <img src="src/shared/assets/boy_listening.png" alt="Audio Learning" width="200" />
</p>

## Quick Start

```bash
npm install
npm run migrate
npm run seed
npm start
```

Open [http://localhost:3005](http://localhost:3005).

## Clean Modular Structure (Merge-Ready)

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
