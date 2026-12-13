-- Migration: 002_screening_full
-- Full Dyslexia Screening tables: sessions, trials, scores, questionnaire, benchmarks, profiles.
-- No foreign keys to other feature tables (only user_id -> core_users.id).

CREATE TABLE IF NOT EXISTS screening_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  age_band TEXT NOT NULL CHECK (age_band IN ('5-6', '7-8', '9-10', '11-13', '14-17', '18+')),
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ended_at TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'abandoned')),
  mood_before INTEGER CHECK (mood_before IS NULL OR (mood_before BETWEEN 1 AND 5)),
  energy_before INTEGER CHECK (energy_before IS NULL OR (energy_before BETWEEN 1 AND 5)),
  device TEXT NOT NULL DEFAULT 'web',
  notes TEXT NOT NULL DEFAULT '',
  is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_screening_sessions_user ON screening_sessions(user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS screening_trials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES screening_sessions(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  test_key TEXT NOT NULL,
  item_id TEXT NOT NULL,
  prompt TEXT NOT NULL DEFAULT '',
  response TEXT NOT NULL DEFAULT '',
  correct INTEGER,
  response_ms INTEGER,
  hesitation_ms INTEGER,
  attempts INTEGER NOT NULL DEFAULT 1,
  error_type TEXT NOT NULL DEFAULT 'none',
  audio_ref TEXT,
  asr_scored INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_screening_trials_session ON screening_trials(session_id, test_key);
CREATE INDEX IF NOT EXISTS idx_screening_trials_user_test ON screening_trials(user_id, test_key, created_at DESC);

CREATE TABLE IF NOT EXISTS screening_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES screening_sessions(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  test_key TEXT NOT NULL,
  raw_score REAL NOT NULL DEFAULT 0,
  accuracy REAL NOT NULL DEFAULT 0,
  median_response_ms INTEGER,
  n_items INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (session_id, test_key)
);
CREATE INDEX IF NOT EXISTS idx_screening_scores_user ON screening_scores(user_id, test_key);

CREATE TABLE IF NOT EXISTS screening_questionnaire (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  answered_by TEXT NOT NULL CHECK (answered_by IN ('guardian', 'teacher', 'self')),
  answers_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_screening_questionnaire_user ON screening_questionnaire(user_id, created_at DESC);

DROP TABLE IF EXISTS screening_profiles;
DROP TABLE IF EXISTS screening_benchmarks;

CREATE TABLE IF NOT EXISTS screening_benchmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  age_band TEXT NOT NULL CHECK (age_band IN ('5-6', '7-8', '9-10', '11-13', '14-17', '18+')),
  test_key TEXT NOT NULL,
  mean REAL NOT NULL,
  sd REAL NOT NULL,
  cutoffs_json TEXT NOT NULL,
  is_placeholder INTEGER NOT NULL DEFAULT 1,
  edited_by TEXT NOT NULL DEFAULT 'system_placeholder',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (age_band, test_key)
);

CREATE TABLE IF NOT EXISTS screening_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  age_band TEXT NOT NULL DEFAULT '7-8',
  skill_scores_json TEXT NOT NULL,
  pattern TEXT NOT NULL,
  pattern_confidence TEXT NOT NULL CHECK (pattern_confidence IN ('low', 'medium', 'high')),
  severity_level INTEGER NOT NULL CHECK (severity_level BETWEEN 0 AND 3),
  flags_json TEXT NOT NULL,
  evidence_json TEXT NOT NULL,
  data_quality_json TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_screening_profiles_user ON screening_profiles(user_id, version DESC);

-- Seed PLACEHOLDER benchmarks (is_placeholder = 1) for all 6 age bands x 8 tests.
-- Norms are placeholders until reviewed and calibrated by a qualified professional.
INSERT OR IGNORE INTO screening_benchmarks (age_band, test_key, mean, sd, cutoffs_json, is_placeholder, edited_by) VALUES
  -- 5-6
  ('5-6', 'phonological', 0.72, 0.16, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":4200,"rt_sd_ms":1200}', 1, 'PLACEHOLDER'),
  ('5-6', 'nonword', 0.65, 0.18, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":4500,"rt_sd_ms":1400}', 1, 'PLACEHOLDER'),
  ('5-6', 'ran', 34000, 7500, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"lower_better"}', 1, 'PLACEHOLDER'),
  ('5-6', 'orthographic', 0.70, 0.17, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":4000,"rt_sd_ms":1100}', 1, 'PLACEHOLDER'),
  ('5-6', 'spelling', 0.64, 0.18, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":6500,"rt_sd_ms":2000}', 1, 'PLACEHOLDER'),
  ('5-6', 'passage', 0.72, 0.18, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","wpm_mean":45,"wpm_sd":15}', 1, 'PLACEHOLDER'),
  ('5-6', 'working_memory', 0.68, 0.16, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":4500,"rt_sd_ms":1200}', 1, 'PLACEHOLDER'),
  ('5-6', 'visual_motor_number', 0.72, 0.16, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":4500,"rt_sd_ms":1300}', 1, 'PLACEHOLDER'),
  -- 7-8
  ('7-8', 'phonological', 0.78, 0.14, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3500,"rt_sd_ms":1000}', 1, 'PLACEHOLDER'),
  ('7-8', 'nonword', 0.74, 0.15, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3800,"rt_sd_ms":1200}', 1, 'PLACEHOLDER'),
  ('7-8', 'ran', 28000, 6000, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"lower_better"}', 1, 'PLACEHOLDER'),
  ('7-8', 'orthographic', 0.77, 0.14, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3200,"rt_sd_ms":900}', 1, 'PLACEHOLDER'),
  ('7-8', 'spelling', 0.72, 0.15, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":5500,"rt_sd_ms":1700}', 1, 'PLACEHOLDER'),
  ('7-8', 'passage', 0.78, 0.15, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","wpm_mean":75,"wpm_sd":20}', 1, 'PLACEHOLDER'),
  ('7-8', 'working_memory', 0.74, 0.15, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3900,"rt_sd_ms":1100}', 1, 'PLACEHOLDER'),
  ('7-8', 'visual_motor_number', 0.78, 0.14, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3800,"rt_sd_ms":1100}', 1, 'PLACEHOLDER'),
  -- 9-10
  ('9-10', 'phonological', 0.83, 0.12, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3000,"rt_sd_ms":850}', 1, 'PLACEHOLDER'),
  ('9-10', 'nonword', 0.80, 0.13, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3200,"rt_sd_ms":950}', 1, 'PLACEHOLDER'),
  ('9-10', 'ran', 24000, 5000, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"lower_better"}', 1, 'PLACEHOLDER'),
  ('9-10', 'orthographic', 0.82, 0.12, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2700,"rt_sd_ms":750}', 1, 'PLACEHOLDER'),
  ('9-10', 'spelling', 0.78, 0.13, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":4800,"rt_sd_ms":1400}', 1, 'PLACEHOLDER'),
  ('9-10', 'passage', 0.82, 0.13, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","wpm_mean":105,"wpm_sd":24}', 1, 'PLACEHOLDER'),
  ('9-10', 'working_memory', 0.79, 0.13, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3400,"rt_sd_ms":950}', 1, 'PLACEHOLDER'),
  ('9-10', 'visual_motor_number', 0.82, 0.12, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3200,"rt_sd_ms":900}', 1, 'PLACEHOLDER'),
  -- 11-13
  ('11-13', 'phonological', 0.86, 0.10, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2600,"rt_sd_ms":750}', 1, 'PLACEHOLDER'),
  ('11-13', 'nonword', 0.84, 0.11, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2800,"rt_sd_ms":850}', 1, 'PLACEHOLDER'),
  ('11-13', 'ran', 21000, 4200, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"lower_better"}', 1, 'PLACEHOLDER'),
  ('11-13', 'orthographic', 0.86, 0.10, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2400,"rt_sd_ms":650}', 1, 'PLACEHOLDER'),
  ('11-13', 'spelling', 0.82, 0.12, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":4200,"rt_sd_ms":1200}', 1, 'PLACEHOLDER'),
  ('11-13', 'passage', 0.85, 0.11, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","wpm_mean":130,"wpm_sd":28}', 1, 'PLACEHOLDER'),
  ('11-13', 'working_memory', 0.83, 0.11, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3000,"rt_sd_ms":850}', 1, 'PLACEHOLDER'),
  ('11-13', 'visual_motor_number', 0.86, 0.10, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2800,"rt_sd_ms":800}', 1, 'PLACEHOLDER'),
  -- 14-17
  ('14-17', 'phonological', 0.88, 0.09, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2300,"rt_sd_ms":650}', 1, 'PLACEHOLDER'),
  ('14-17', 'nonword', 0.87, 0.10, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2500,"rt_sd_ms":750}', 1, 'PLACEHOLDER'),
  ('14-17', 'ran', 18500, 3600, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"lower_better"}', 1, 'PLACEHOLDER'),
  ('14-17', 'orthographic', 0.88, 0.09, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2100,"rt_sd_ms":600}', 1, 'PLACEHOLDER'),
  ('14-17', 'spelling', 0.85, 0.10, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3800,"rt_sd_ms":1000}', 1, 'PLACEHOLDER'),
  ('14-17', 'passage', 0.88, 0.10, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","wpm_mean":155,"wpm_sd":30}', 1, 'PLACEHOLDER'),
  ('14-17', 'working_memory', 0.86, 0.10, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2700,"rt_sd_ms":750}', 1, 'PLACEHOLDER'),
  ('14-17', 'visual_motor_number', 0.88, 0.09, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2500,"rt_sd_ms":700}', 1, 'PLACEHOLDER'),
  -- 18+
  ('18+', 'phonological', 0.90, 0.08, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2100,"rt_sd_ms":600}', 1, 'PLACEHOLDER'),
  ('18+', 'nonword', 0.89, 0.09, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2300,"rt_sd_ms":650}', 1, 'PLACEHOLDER'),
  ('18+', 'ran', 17500, 3200, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"lower_better"}', 1, 'PLACEHOLDER'),
  ('18+', 'orthographic', 0.90, 0.08, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":1900,"rt_sd_ms":550}', 1, 'PLACEHOLDER'),
  ('18+', 'spelling', 0.87, 0.09, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":3500,"rt_sd_ms":900}', 1, 'PLACEHOLDER'),
  ('18+', 'passage', 0.90, 0.09, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","wpm_mean":175,"wpm_sd":35}', 1, 'PLACEHOLDER'),
  ('18+', 'working_memory', 0.88, 0.09, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2500,"rt_sd_ms":700}', 1, 'PLACEHOLDER'),
  ('18+', 'visual_motor_number', 0.90, 0.08, '{"mild":-0.8,"moderate":-1.5,"strong":-2.0,"direction":"higher_better","rt_mean_ms":2300,"rt_sd_ms":650}', 1, 'PLACEHOLDER');
