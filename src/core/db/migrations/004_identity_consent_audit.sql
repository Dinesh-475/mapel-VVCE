-- Add explicit single-role identity, approved relationships, consent, and access audit.
ALTER TABLE core_users ADD COLUMN role TEXT NOT NULL DEFAULT 'student'
  CHECK (role IN ('student', 'doctor', 'guardian'));
UPDATE core_users
SET role = (
  SELECT r.role FROM core_user_roles r
  WHERE r.user_id = core_users.id
  ORDER BY CASE r.role WHEN 'doctor' THEN 3 WHEN 'guardian' THEN 2 ELSE 1 END DESC
  LIMIT 1
)
WHERE EXISTS (SELECT 1 FROM core_user_roles r WHERE r.user_id = core_users.id);

CREATE TABLE IF NOT EXISTS core_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  related_user_id INTEGER REFERENCES core_users(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL CHECK (relationship IN ('guardian_student', 'doctor_student')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
  invite_code TEXT UNIQUE,
  invite_email TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  approved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_core_links_subject ON core_links(user_id, relationship, status);
CREATE INDEX IF NOT EXISTS idx_core_links_related ON core_links(related_user_id, relationship, status);

-- Existing guardian links are explicit, already accepted. Existing doctor links
-- require guardian approval before they can reveal a student's record.
INSERT INTO core_links(user_id, related_user_id, relationship, status, approved_at)
SELECT related_user_id, user_id, relationship,
  CASE relationship WHEN 'guardian_student' THEN 'approved' ELSE 'pending' END,
  CASE relationship WHEN 'guardian_student' THEN created_at ELSE NULL END
FROM core_relationships;

CREATE TABLE IF NOT EXISTS core_consents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  version TEXT NOT NULL,
  accepted_at TEXT NOT NULL,
  granted_by_user_id INTEGER REFERENCES core_users(id) ON DELETE SET NULL,
  UNIQUE(user_id, type, version)
);
CREATE INDEX IF NOT EXISTS idx_core_consents_user ON core_consents(user_id, type);

CREATE TABLE IF NOT EXISTS core_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER REFERENCES core_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_user_id INTEGER REFERENCES core_users(id) ON DELETE SET NULL,
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_core_audit_target ON core_audit_log(target_user_id, at DESC);

ALTER TABLE core_activity_events ADD COLUMN feature TEXT NOT NULL DEFAULT 'general';
ALTER TABLE core_activity_events ADD COLUMN duration_ms INTEGER;
ALTER TABLE core_activity_events ADD COLUMN correct INTEGER;
ALTER TABLE core_activity_events ADD COLUMN meta_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE core_activity_events ADD COLUMN at TEXT;
UPDATE core_activity_events SET at = created_at WHERE at IS NULL;
