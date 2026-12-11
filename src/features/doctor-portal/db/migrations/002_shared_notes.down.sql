CREATE TABLE IF NOT EXISTS doctor_notes (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 student_user_id INTEGER NOT NULL,
 note TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT OR IGNORE INTO doctor_notes(id,user_id,student_user_id,note,created_at)
SELECT id,author_user_id,user_id,note,created_at FROM core_clinician_notes;
