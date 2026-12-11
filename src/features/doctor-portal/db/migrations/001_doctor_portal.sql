CREATE TABLE IF NOT EXISTS doctor_notes (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 student_user_id INTEGER NOT NULL,
 note TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_doctor_notes_student ON doctor_notes(student_user_id,created_at DESC);
