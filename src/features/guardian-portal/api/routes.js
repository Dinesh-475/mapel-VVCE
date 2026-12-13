'use strict';

const crypto = require('node:crypto');
const { getDb } = require('../../../core/db-client');
const auth = require('../../../core/portal-auth');
const { CONSENT_VERSION } = require('../../../core/routes');

function guardianFor(req, res) {
  const guardian = auth.requireUser(req, res);
  if (guardian && guardian.role !== 'guardian') {
    res.status(403).json({ error: 'Guardian access required.' });
    return null;
  }
  return guardian;
}

function linkedStudent(guardianId, studentId) {
  return getDb().prepare("SELECT 1 FROM core_links WHERE user_id=? AND related_user_id=? AND relationship='guardian_student' AND status='approved'").get(studentId, guardianId);
}

function registerRoutes(app) {
  app.get('/api/guardian/students', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const db = getDb();
    const students = db.prepare("SELECT u.id,u.name FROM core_links l JOIN core_users u ON u.id=l.user_id WHERE l.related_user_id=? AND l.relationship='guardian_student' AND l.status='approved' ORDER BY u.name").all(guardian.id);
    const records = students.map((student) => {
      auth.audit(guardian.id, 'guardian_read_student_record', student.id);
      const attempts = db.prepare('SELECT id,age_band,summary_json,answers_json,created_at FROM core_screening_records WHERE user_id=? ORDER BY created_at DESC').all(student.id)
        .map((attempt) => ({ ...attempt, summary: JSON.parse(attempt.summary_json), answers: JSON.parse(attempt.answers_json) }));
      const tasks = db.prepare('SELECT id,title,detail,status,due_at FROM core_tasks WHERE user_id=? ORDER BY status,created_at DESC').all(student.id);
      const clinicianNotes = db.prepare('SELECT n.id,n.note,n.created_at,u.name AS clinician FROM core_clinician_notes n JOIN core_users u ON u.id=n.author_user_id WHERE n.user_id=? ORDER BY n.created_at DESC').all(student.id);
      const notes = db.prepare('SELECT id,note,created_at FROM guardian_notes WHERE user_id=? AND student_user_id=? ORDER BY created_at DESC').all(guardian.id, student.id);
      const pendingDoctors = db.prepare("SELECT l.related_user_id AS id,u.name,u.email FROM core_links l JOIN core_users u ON u.id=l.related_user_id WHERE l.user_id=? AND l.relationship='doctor_student' AND l.status='pending'").all(student.id);
      const consent = Boolean(db.prepare("SELECT 1 FROM core_consents WHERE user_id=? AND type='minor_data' AND version=?").get(student.id, CONSENT_VERSION));
      return { ...student, attempts, tasks, clinicianNotes, notes, pendingDoctors, consent };
    });
    res.json({ students: records });
  });

  app.post('/api/guardian/students/:id/doctors/:doctorId/approve', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const studentId = Number(req.params.id);
    const doctorId = Number(req.params.doctorId);
    if (!linkedStudent(guardian.id, studentId)) return res.status(404).json({ error: 'Student record not found.' });
    const result = getDb().prepare("UPDATE core_links SET status='approved',approved_at=? WHERE user_id=? AND related_user_id=? AND relationship='doctor_student' AND status='pending'").run(new Date().toISOString(), studentId, doctorId);
    if (!result.changes) return res.status(404).json({ error: 'Pending doctor request not found.' });
    auth.audit(guardian.id, 'guardian_approved_doctor_access', studentId);
    res.json({ ok: true });
  });

  app.post('/api/guardian/students/:id/doctor-invite', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const studentId = Number(req.params.id);
    const doctorEmail = String(req.body?.doctorEmail || '').trim().toLowerCase();
    if (!linkedStudent(guardian.id, studentId)) return res.status(404).json({ error: 'Student record not found.' });
    const doctor = getDb().prepare("SELECT id FROM core_users WHERE email=? AND role='doctor'").get(doctorEmail);
    if (!doctor) return res.status(404).json({ error: 'Ask the doctor to create an account first, then try their email again.' });
    const code = crypto.randomBytes(6).toString('hex').toUpperCase();
    const hash = crypto.createHash('sha256').update(code).digest('hex');
    getDb().prepare("INSERT INTO core_links(user_id,related_user_id,relationship,status,invite_code,invite_email) VALUES(?,?,'doctor_student','pending',?,?)")
      .run(studentId, doctor.id, hash, doctorEmail);
    res.status(201).json({ code, doctorEmail, instruction: 'Ask the doctor to sign in and enter this code to confirm access.' });
  });

  app.post('/api/guardian/students/:id/consent', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const studentId = Number(req.params.id);
    if (!linkedStudent(guardian.id, studentId)) return res.status(404).json({ error: 'Student record not found.' });
    getDb().prepare("INSERT OR IGNORE INTO core_consents(user_id,type,version,accepted_at,granted_by_user_id) VALUES(?,'minor_data',?,?,?)")
      .run(studentId, CONSENT_VERSION, new Date().toISOString(), guardian.id);
    auth.audit(guardian.id, 'guardian_accepted_minor_data_consent', studentId);
    res.json({ ok: true, version: CONSENT_VERSION });
  });

  app.post('/api/guardian/students/:id/notes', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const studentId = Number(req.params.id);
    const note = String(req.body?.note || '').trim();
    if (!note || note.length > 2000) return res.status(400).json({ error: 'Add a note up to 2,000 characters.' });
    if (!linkedStudent(guardian.id, studentId)) return res.status(404).json({ error: 'Student record not found.' });
    getDb().prepare('INSERT INTO guardian_notes(user_id,student_user_id,note) VALUES(?,?,?)').run(guardian.id, studentId, note);
    auth.event(studentId, guardian.id, 'caregiver_note_added', {}, { feature: 'guardian-portal' });
    res.status(201).json({ ok: true });
  });

  app.post('/api/guardian/tasks/:id/complete', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const task = getDb().prepare("SELECT t.id,t.user_id FROM core_tasks t JOIN core_links l ON l.user_id=t.user_id AND l.related_user_id=? AND l.relationship='guardian_student' AND l.status='approved' WHERE t.id=? AND t.status='open'").get(guardian.id, Number(req.params.id));
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    getDb().prepare("UPDATE core_tasks SET status='done',completed_at=? WHERE id=?").run(new Date().toISOString(), task.id);
    auth.event(task.user_id, guardian.id, 'task_completed', { taskId: task.id }, { feature: 'tasks' });
    res.json({ ok: true });
  });
}

module.exports = { registerRoutes };
