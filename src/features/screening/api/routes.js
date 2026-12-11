'use strict';

const { getDb } = require('../../../core/db-client');
const auth = require('../../../core/portal-auth');
const { CONSENT_VERSION } = require('../../../core/routes');

function consented(userId) {
  return Boolean(getDb().prepare("SELECT 1 FROM core_consents WHERE user_id=? AND type='minor_data' AND version=?").get(userId, CONSENT_VERSION));
}

function registerRoutes(app) {
  app.get('/api/screening/items', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    if (user.role !== 'student') return res.status(403).json({ error: 'This check-in is for a student account.' });
    if (user.guest || !consented(user.id)) return res.status(403).json({ error: 'A guardian must provide consent before screening begins.', consentRequired: true });
    const band = req.query.ageBand;
    if (!['6-8', '9-12'].includes(band)) return res.status(400).json({ error: 'Choose an age band.' });
    const items = getDb().prepare('SELECT id,domain,prompt,options_json FROM screening_items WHERE age_band=? ORDER BY id').all(band)
      .map((item) => ({ id: item.id, domain: item.domain, prompt: item.prompt, options: JSON.parse(item.options_json) }));
    res.json({ items });
  });

  app.post('/api/screening/submit', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    if (user.role !== 'student') return res.status(403).json({ error: 'Student account required.' });
    if (user.guest || !consented(user.id)) return res.status(403).json({ error: 'A guardian must provide consent before screening begins.', consentRequired: true });
    const { ageBand, answers } = req.body || {};
    const durationMs = req.body?.durationMs == null ? null : Number(req.body.durationMs);
    if (durationMs !== null && (!Number.isFinite(durationMs) || durationMs < 0 || durationMs > 12 * 60 * 60 * 1000)) return res.status(400).json({ error: 'Check-in duration is out of range.' });
    if (!['6-8', '9-12'].includes(ageBand) || !Array.isArray(answers)) return res.status(400).json({ error: 'Check your answers and try again.' });
    const db = getDb();
    const items = db.prepare('SELECT * FROM screening_items WHERE age_band=? ORDER BY id').all(ageBand);
    if (answers.length !== items.length || answers.some((answer, i) => answer.itemId !== items[i].id || !Number.isInteger(answer.answer) || answer.answer < 0 || answer.answer >= JSON.parse(items[i].options_json).length)) {
      return res.status(400).json({ error: 'Please answer every activity.' });
    }
    const domains = {};
    items.forEach((item, i) => {
      const score = domains[item.domain] ||= { correct: 0, total: 0 };
      score.total++;
      if (answers[i].answer === item.answer_index) score.correct++;
    });
    const summary = {
      domains: Object.entries(domains).map(([domain, score]) => ({ domain, ...score })),
      total: items.length,
      correct: items.reduce((score, item, i) => score + Number(answers[i].answer === item.answer_index), 0),
      message: 'These activities show what to practise next. They are not a diagnosis.',
    };
    const detailedAnswers = items.map((item, i) => {
      const options = JSON.parse(item.options_json);
      return { domain: item.domain, prompt: item.prompt, selected: options[answers[i].answer], correct: options[item.answer_index], isCorrect: answers[i].answer === item.answer_index };
    });
    db.prepare('INSERT INTO core_screening_records(user_id,age_band,answers_json,summary_json) VALUES(?,?,?,?)')
      .run(user.id, ageBand, JSON.stringify(detailedAnswers), JSON.stringify(summary));
    auth.event(user.id, user.id, 'screening_completed', { ageBand, summary }, { feature: 'screening', durationMs, correct: summary.correct, meta: { ageBand, total: summary.total } });
    res.status(201).json({ summary });
  });

  app.get('/api/tasks', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    res.json({ tasks: getDb().prepare('SELECT id,title,detail,status,due_at,created_at FROM core_tasks WHERE user_id=? ORDER BY status,created_at DESC').all(user.id) });
  });

  app.post('/api/tasks/:id/complete', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    const result = getDb().prepare("UPDATE core_tasks SET status='done',completed_at=? WHERE id=? AND user_id=? AND status='open'")
      .run(new Date().toISOString(), Number(req.params.id), user.id);
    if (!result.changes) return res.status(404).json({ error: 'Task not found.' });
    auth.event(user.id, user.id, 'task_completed', { taskId: Number(req.params.id) }, { feature: 'tasks' });
    res.json({ ok: true });
  });
}

module.exports = { registerRoutes };
