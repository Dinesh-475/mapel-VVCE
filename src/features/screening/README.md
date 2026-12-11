# Dyslexia Screening Feature

Calm, game-like dyslexia screening module (`id: "screening"`, canonical routes `/screen`, `/screen/test/:key`, `/screen/result`, plus `/login`, `/signup`, `/consent`, `/tasks`).

> **Note on Norms:** The seeded values in `screening_benchmarks` are **PLACEHOLDER** norms (`is_placeholder = 1`) and are **not clinically validated**. They must be reviewed and calibrated by a qualified professional before clinical use.

## Architecture
- `items/*.js` — Editable item banks per test (`phonological`, `nonword`, `ran`, `orthographic`, `spelling`, `passage`, `working_memory`, `visual_motor_number`, `questionnaire`).
- `analysis.js` — Pure-function analysis engine computing z-scores, pattern classification with evidence, severity level (0–3), related flags, confidence/data quality, and accessibility suggestions.
- `api/routes.js` — Role-checked screening API (`/api/screening/*`) with `core_audit_log` tracking.
- `db/migrations/002_screening_full.sql` — Feature-owned tables (`screening_sessions`, `screening_trials`, `screening_scores`, `screening_questionnaire`, `screening_benchmarks`, `screening_profiles`).
- `tests/screening.test.js` — Unit tests (`node --test`).
