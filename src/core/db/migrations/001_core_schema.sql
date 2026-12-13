-- Migration: 001_core_schema
-- Core tables: users, sessions, accessibility profile, global preferences.
-- All feature tables have a foreign key to core_users.user_id via user_id column only.
-- No foreign keys between feature tables.

-- ============================================================
-- SCHEMA VERSION TRACKER
-- ============================================================
CREATE TABLE IF NOT EXISTS _maple_migrations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE,
  applied_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================================
-- USERS  (core)
-- guest_token is a UUID stored in the browser and sent as a header/param;
-- email/password_hash are NULL for guests.
-- ============================================================
CREATE TABLE IF NOT EXISTS core_users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_token    TEXT    UNIQUE,                   -- UUID cookie / localStorage key
  name           TEXT    NOT NULL DEFAULT 'Guest',
  email          TEXT    UNIQUE,
  password_hash  TEXT,                             -- NULL = guest / OAuth user
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_core_users_guest_token ON core_users(guest_token);
CREATE INDEX IF NOT EXISTS idx_core_users_email       ON core_users(email);

-- ============================================================
-- SESSIONS  (core)
-- ============================================================
CREATE TABLE IF NOT EXISTS core_sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  token      TEXT    NOT NULL UNIQUE,
  expires_at TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_core_sessions_user_id ON core_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_core_sessions_token   ON core_sessions(token);

-- ============================================================
-- ACCESSIBILITY PROFILE  (core)
-- Flags for dyslexia/ADHD mode; persisted so they survive browser clears.
-- ============================================================
CREATE TABLE IF NOT EXISTS core_accessibility_profiles (
  user_id              INTEGER PRIMARY KEY REFERENCES core_users(id) ON DELETE CASCADE,
  dyslexia_mode        INTEGER NOT NULL DEFAULT 0,  -- boolean
  adhd_mode            INTEGER NOT NULL DEFAULT 0,
  posture_guard        INTEGER NOT NULL DEFAULT 0,
  sign_bridge          INTEGER NOT NULL DEFAULT 0,
  font_size            TEXT    NOT NULL DEFAULT 'medium',  -- small|medium|large|xl
  high_contrast        INTEGER NOT NULL DEFAULT 0,
  updated_at           TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================================
-- USER PREFERENCES  (core)
-- Theme, notification settings, etc.
-- ============================================================
CREATE TABLE IF NOT EXISTS core_preferences (
  user_id      INTEGER PRIMARY KEY REFERENCES core_users(id) ON DELETE CASCADE,
  theme        TEXT NOT NULL DEFAULT 'light',  -- light|dark|auto
  locale       TEXT NOT NULL DEFAULT 'en',
  prefs_json   TEXT NOT NULL DEFAULT '{}',    -- overflow bucket for future prefs
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
