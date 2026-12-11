INSERT OR IGNORE INTO core_clinician_notes(id,user_id,author_user_id,note,created_at)
SELECT id,student_user_id,user_id,note,created_at FROM doctor_notes;
DROP TABLE IF EXISTS doctor_notes;
