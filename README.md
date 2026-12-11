# DyslexiAide (Mapel)

DyslexiAide is an assistive learning and screening platform built with Node.js, Express, and vanilla JavaScript. It combines dyslexia-friendly learning tools with dedicated screening, doctor, and guardian portals.

<p align="center">
  <img src="src/shared/assets/boy_reading.png" alt="Reading Assistant" width="220" />
  <img src="src/shared/assets/boy_studying.png" alt="Learning Studio" width="220" />
  <img src="src/shared/assets/boy_listening.png" alt="Audio Learning" width="220" />
</p>

## Getting Started

```bash
npm install
npm run migrate
npm run seed
npm start
```

Open [http://localhost:3005](http://localhost:3005) in your browser. The root route opens the DyslexiAide Home dashboard.

## Canonical Routes & Portals

| Route | Purpose |
| :--- | :--- |
| `/` | DyslexiAide Home dashboard |
| `/screen` | Dyslexia screening portal |
| `/doctor` | Doctor portal for clinical review & management |
| `/guardian` | Guardian portal for tracking & support |
| `/login` | Portal authentication |
| `/tasks` | Assigned learning & support tasks |

## Learning Tools

- **Home Dashboard** — Central hub for accessing all tools
- **Reading Assistant** — Guided reading support with dyslexia-friendly typography
- **Visual Story Mode** — Visual storytelling and comprehension aids
- **Mind Mapping** — Interactive visual concept mapping
- **Phonics Learning** — Phonemic awareness and sound-letter exercises
- **Learning Games** — Interactive game worlds for skill reinforcement
- **Audio Learning** — Auditory learning modules
- **Text to Speech** — Speech synthesis for written content
- **Writing Helper** — Assisted writing and composition tools
- **NeuroLens** — Visual focus and reading comfort adjustments
- **DyslexiAide Settings** — Personalization and accessibility preferences
- **Progress and Insights** — Companion analytics dashboard (`src/features/progress-dashboard/`)

## Project Structure

```text
├── src/
│   ├── app/                  # Express server entry point (server.js)
│   ├── core/                 # Auth, database migrations, and shared core logic
│   │   ├── db/migrations/    # Numbered SQLite migrations
│   │   └── portal-auth.js    # Portal authentication
│   ├── features/             # Independent feature modules
│   │   ├── dyslexia-aide/    # Core learning tools and pages
│   │   ├── doctor-portal/    # Doctor portal
│   │   ├── guardian-portal/  # Guardian portal
│   │   ├── screening/        # Screening portal
│   │   └── progress-dashboard/ # Analytics companion app
│   ├── registry/             # Feature registry
│   └── shared/               # Shared assets, styles, UI components, and analytics
├── scripts/                  # Build checks and database seeding scripts
└── data/                     # SQLite database (maple.db)
```

## Available Scripts

- `npm start` / `npm run dev` — Start the Express server on port `3005`
- `npm run build` — Run build and link checks (`scripts/build-check.js`)
- `npm test` — Run tests (`node --test`)
- `npm run migrate` — Run database migrations
- `npm run migrate:status` — Check migration status
- `npm run seed` — Seed initial database records
