'use strict';

const crypto = require('node:crypto');
const { getDb } = require('../../../core/db-client');
const auth = require('../../../core/portal-auth');

function doctorFor(req, res) {
  const doctor = auth.requireUser(req, res);
  if (doctor && !auth.requireRole(doctor, 'doctor')) {
    res.status(403).json({ error: 'Doctor access required.' });
    return null;
  }
  return doctor;
}

function linkedStudent(doctorId, studentId) {
  return getDb().prepare("SELECT 1 FROM core_links WHERE related_user_id=? AND user_id=? AND relationship='doctor_student' AND status='approved'").get(doctorId, studentId);
}

function registerRoutes(app) {
  app.post('/api/doctor/invites', (req, res) => {
    const doctor = doctorFor(req, res);
    if (!doctor) return;
    const role = req.body?.role;
    const studentId = req.body?.studentId ? Number(req.body.studentId) : null;
    if (!['student', 'guardian'].includes(role)) return res.status(400).json({ error: 'Choose student or guardian.' });
    if (role === 'guardian' && !linkedStudent(doctor.id, studentId)) return res.status(400).json({ error: 'Choose one of your linked students for this guardian invite.' });
    const code = crypto.randomBytes(5).toString('hex').toUpperCase();
    const hash = crypto.createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    getDb().prepare('INSERT INTO core_invites(user_id,code_hash,role,target_user_id,expires_at) VALUES(?,?,?,?,?)').run(doctor.id, hash, role, studentId, expiresAt);
    auth.event(doctor.id, doctor.id, 'invite_created', { role, studentId });
    res.status(201).json({ code, role, expiresAt });
  });

  app.post('/api/doctor/access/accept', (req, res) => {
    const doctor = doctorFor(req, res);
    if (!doctor) return;
    const code = String(req.body?.code || '').trim().toUpperCase();
    const hash = crypto.createHash('sha256').update(code).digest('hex');
    const validAfter = new Date(Date.now() - 7 * 86400000).toISOString();
    const link = getDb().prepare("SELECT id,user_id,invite_email FROM core_links WHERE invite_code=? AND relationship='doctor_student' AND status='pending' AND created_at>=?").get(hash, validAfter);
    if (!link || (link.invite_email && link.invite_email.toLowerCase() !== doctor.email.toLowerCase())) return res.status(400).json({ error: 'That guardian access code is invalid or not for this doctor.' });
    getDb().prepare("UPDATE core_links SET related_user_id=?,status='approved',approved_at=?,invite_code=NULL WHERE id=?")
      .run(doctor.id, new Date().toISOString(), link.id);
    auth.audit(doctor.id, 'doctor_access_accepted', link.user_id);
    res.json({ ok: true, studentId: link.user_id });
  });

  app.get('/api/doctor/students', (req, res) => {
    const doctor = doctorFor(req, res);
    if (!doctor) return;
    const db = getDb();
    const students = db.prepare("SELECT u.id,u.name,u.email FROM core_links l JOIN core_users u ON u.id=l.user_id WHERE l.related_user_id=? AND l.relationship='doctor_student' AND l.status='approved' ORDER BY u.name").all(doctor.id);
    for (const student of students) auth.audit(doctor.id, 'doctor_read_student_record', student.id);
    const records = students.map((student) => {
      const attempts = db.prepare('SELECT id,age_band,summary_json,answers_json,created_at FROM core_screening_records WHERE user_id=? ORDER BY created_at DESC').all(student.id)
        .map((attempt) => ({ ...attempt, summary: JSON.parse(attempt.summary_json), answers: JSON.parse(attempt.answers_json) }));
      const notes = db.prepare('SELECT id,note,created_at FROM core_clinician_notes WHERE author_user_id=? AND user_id=? ORDER BY created_at DESC').all(doctor.id, student.id);
      const tasks = db.prepare('SELECT id,title,detail,status,due_at FROM core_tasks WHERE user_id=? AND assigned_by_user_id=? ORDER BY created_at DESC').all(student.id, doctor.id);
      return { ...student, attempts, notes, tasks };
    });
    res.json({ students: records });
  });

  app.post('/api/doctor/students/:id/notes', (req, res) => {
    const doctor = doctorFor(req, res);
    if (!doctor) return;
    const studentId = Number(req.params.id);
    const note = String(req.body?.note || '').trim();
    if (!note || note.length > 4000) return res.status(400).json({ error: 'Add a note up to 4,000 characters.' });
    if (!linkedStudent(doctor.id, studentId)) return res.status(404).json({ error: 'Student record not found.' });
    getDb().prepare('INSERT INTO core_clinician_notes(user_id,author_user_id,note) VALUES(?,?,?)').run(studentId, doctor.id, note);
    auth.event(studentId, doctor.id, 'doctor_note_added', {}, { feature: 'doctor-portal' });
    res.status(201).json({ ok: true });
  });

  app.post('/api/doctor/students/:id/tasks', (req, res) => {
    const doctor = doctorFor(req, res);
    if (!doctor) return;
    const studentId = Number(req.params.id);
    const title = String(req.body?.title || '').trim();
    const detail = String(req.body?.detail || '').trim();
    if (!title || title.length > 120) return res.status(400).json({ error: 'Task title must be 1–120 characters.' });
    if (detail.length > 500) return res.status(400).json({ error: 'Task details must be 500 characters or fewer.' });
    if (!linkedStudent(doctor.id, studentId)) return res.status(404).json({ error: 'Student record not found.' });
    getDb().prepare('INSERT INTO core_tasks(user_id,assigned_by_user_id,title,detail) VALUES(?,?,?,?)').run(studentId, doctor.id, title, detail);
    auth.event(studentId, doctor.id, 'task_assigned', { title }, { feature: 'tasks' });
    res.status(201).json({ ok: true });
  });
}

module.exports = { registerRoutes };
