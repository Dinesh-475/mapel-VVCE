'use strict';

const { getDb } = require('../../../core/db-client');
const auth = require('../../../core/portal-auth');

function guardianFor(req, res) {
  const guardian = auth.requireUser(req, res);
  if (guardian && !auth.requireRole(guardian, 'guardian')) {
    res.status(403).json({ error: 'Guardian access required.' });
    return null;
  }
  return guardian;
}

function linkedStudent(guardianId, studentId) {
  return getDb().prepare("SELECT 1 FROM core_relationships WHERE user_id=? AND related_user_id=? AND relationship='guardian_student'").get(guardianId, studentId);
}

function registerRoutes(app) {
  app.get('/api/guardian/students', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const db = getDb();
    const students = db.prepare("SELECT u.id,u.name FROM core_relationships r JOIN core_users u ON u.id=r.related_user_id WHERE r.user_id=? AND r.relationship='guardian_student' ORDER BY u.name").all(guardian.id);
    const records = students.map((student) => {
      const attempts = db.prepare('SELECT id,age_band,summary_json,answers_json,created_at FROM core_screening_records WHERE user_id=? ORDER BY created_at DESC').all(student.id)
        .map((attempt) => ({ ...attempt, summary: JSON.parse(attempt.summary_json), answers: JSON.parse(attempt.answers_json) }));
      const tasks = db.prepare('SELECT id,title,detail,status,due_at FROM core_tasks WHERE user_id=? ORDER BY status,created_at DESC').all(student.id);
      const notes = db.prepare('SELECT id,note,created_at FROM guardian_notes WHERE user_id=? AND student_user_id=? ORDER BY created_at DESC').all(guardian.id, student.id);
      return { ...student, attempts, tasks, notes };
    });
    res.json({ students: records });
  });

  app.post('/api/guardian/students/:id/notes', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const studentId = Number(req.params.id);
    const note = String(req.body?.note || '').trim();
    if (!note || note.length > 2000) return res.status(400).json({ error: 'Add a note up to 2,000 characters.' });
    if (!linkedStudent(guardian.id, studentId)) return res.status(404).json({ error: 'Student record not found.' });
    getDb().prepare('INSERT INTO guardian_notes(user_id,student_user_id,note) VALUES(?,?,?)').run(guardian.id, studentId, note);
    auth.event(studentId, guardian.id, 'caregiver_note_added');
    res.status(201).json({ ok: true });
  });

  app.post('/api/guardian/tasks/:id/complete', (req, res) => {
    const guardian = guardianFor(req, res);
    if (!guardian) return;
    const task = getDb().prepare("SELECT t.id,t.user_id FROM core_tasks t JOIN core_relationships r ON r.related_user_id=t.user_id AND r.user_id=? AND r.relationship='guardian_student' WHERE t.id=? AND t.status='open'").get(guardian.id, Number(req.params.id));
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    getDb().prepare("UPDATE core_tasks SET status='done',completed_at=? WHERE id=?").run(new Date().toISOString(), task.id);
    auth.event(task.user_id, guardian.id, 'task_completed', { taskId: task.id });
    res.json({ ok: true });
  });
}

module.exports = { registerRoutes };
