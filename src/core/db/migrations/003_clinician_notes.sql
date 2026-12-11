CREATE TABLE IF NOT EXISTS core_clinician_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  author_user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_core_clinician_notes_student ON core_clinician_notes(user_id, created_at DESC);
