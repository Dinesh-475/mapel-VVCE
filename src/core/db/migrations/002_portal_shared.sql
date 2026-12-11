-- Shared identity roles, linked records, tasks, and activity.
CREATE TABLE IF NOT EXISTS core_user_roles (
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('student', 'doctor', 'guardian')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, role)
);

CREATE TABLE IF NOT EXISTS core_relationships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  related_user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL CHECK (relationship IN ('doctor_student', 'guardian_student')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_id, related_user_id, relationship)
);
CREATE INDEX IF NOT EXISTS idx_core_relationships_user ON core_relationships(user_id, relationship);
CREATE INDEX IF NOT EXISTS idx_core_relationships_related ON core_relationships(related_user_id, relationship);

CREATE TABLE IF NOT EXISTS core_invites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('student', 'guardian')),
  target_user_id INTEGER REFERENCES core_users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_core_invites_user ON core_invites(user_id);

CREATE TABLE IF NOT EXISTS core_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  assigned_by_user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
  due_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_core_tasks_user ON core_tasks(user_id, status);

CREATE TABLE IF NOT EXISTS core_activity_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  actor_user_id INTEGER REFERENCES core_users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_core_activity_user ON core_activity_events(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS core_screening_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  age_band TEXT NOT NULL CHECK (age_band IN ('6-8', '9-12')),
  answers_json TEXT NOT NULL,
  summary_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_core_screening_records_user ON core_screening_records(user_id, created_at DESC);

