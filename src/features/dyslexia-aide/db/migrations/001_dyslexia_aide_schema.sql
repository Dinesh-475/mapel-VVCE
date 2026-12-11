-- Migration: 001_dyslexia_aide_schema
CREATE TABLE IF NOT EXISTS dyslexia_reading_sessions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id          INTEGER REFERENCES core_users(id) ON DELETE CASCADE,
  mode             TEXT NOT NULL DEFAULT 'reading-assistant',
  content_hash     TEXT,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  words_read       INTEGER NOT NULL DEFAULT 0,
  completed_at     TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_dyslexia_reading_user_id ON dyslexia_reading_sessions(user_id);

CREATE TABLE IF NOT EXISTS dyslexia_phonics_progress (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES core_users(id) ON DELETE CASCADE,
  phoneme    TEXT NOT NULL,
  attempts   INTEGER NOT NULL DEFAULT 0,
  correct    INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_dyslexia_phonics_user_id ON dyslexia_phonics_progress(user_id);

CREATE TABLE IF NOT EXISTS dyslexia_game_scores (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES core_users(id) ON DELETE CASCADE,
  game_id    TEXT NOT NULL,  -- e.g. 'planet-wordoria', 'planet-echox'
  score      INTEGER NOT NULL DEFAULT 0,
  xp_earned  INTEGER NOT NULL DEFAULT 0,
  played_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_dyslexia_game_user_id ON dyslexia_game_scores(user_id, game_id);
