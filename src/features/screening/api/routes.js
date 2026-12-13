'use strict';

const { getDb } = require('../../../core/db-client');
const auth = require('../../../core/portal-auth');
const { CONSENT_VERSION } = require('../../../core/routes');
const { AGE_BANDS, TEST_META, ALL_TEST_META, QUESTIONNAIRE_ITEMS, getTestItems } = require('../items');
const { classifySpellingError, computeTestMetrics, analyzeScreening, buildRecommendedExercises, buildAccessibilitySuggestions } = require('../analysis');

function consented(userId) {
  return Boolean(getDb().prepare("SELECT 1 FROM core_consents WHERE user_id=? AND type='minor_data' AND version=?").get(userId, CONSENT_VERSION));
}

function canAccessStudentProfile(db, actor, targetUserId) {
  if (!actor || !Number.isInteger(targetUserId) || targetUserId <= 0) return { ok: false, status: 400, error: 'Invalid user.' };
  if (actor.id === targetUserId) return { ok: true, relationship: 'self' };
  if (actor.role === 'guardian') {
    const linked = db.prepare("SELECT 1 FROM core_links WHERE user_id=? AND related_user_id=? AND relationship='guardian_student' AND status='approved'").get(targetUserId, actor.id);
    return linked ? { ok: true, relationship: 'guardian_student' } : { ok: false, status: 403, error: 'This student is not linked to your guardian account.' };
  }
  if (actor.role === 'doctor') {
    const linked = db.prepare("SELECT 1 FROM core_links WHERE user_id=? AND related_user_id=? AND relationship='doctor_student' AND status='approved'").get(targetUserId, actor.id);
    return linked ? { ok: true, relationship: 'doctor_student' } : { ok: false, status: 403, error: 'Guardian approval is required before a doctor can view this record.' };
  }
  return { ok: false, status: 403, error: 'Access denied.' };
}

function getIncompleteGames(db, userId) {
  const rows = db.prepare(`
    SELECT sc.test_key, sc.n_items, sc.updated_at, ss.age_band, ss.status
    FROM screening_scores sc
    JOIN screening_sessions ss ON ss.id = sc.session_id
    WHERE sc.user_id=? AND ss.is_demo=0 AND sc.completed=0 AND sc.n_items > 0
    ORDER BY sc.updated_at DESC
  `).all(userId);
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    if (seen.has(row.test_key)) continue;
    seen.add(row.test_key);
    out.push({
      testKey: row.test_key,
      title: ALL_TEST_META.find((t) => t.key === row.test_key)?.title || row.test_key,
      nItemsDone: row.n_items,
      ageBand: row.age_band,
      status: row.status,
    });
  }
  return out;
}

function loadBenchmarksMap(db, ageBand) {
  const rows = db.prepare('SELECT * FROM screening_benchmarks WHERE age_band=?').all(ageBand);
  const map = {};
  for (const r of rows) map[r.test_key] = r;
  return map;
}

function requireStudentConsentIfMinor(req, res, ageBand) {
  const user = auth.requireUser(req, res);
  if (!user) return null;
  if (user.role !== 'student') {
    res.status(403).json({ error: 'Screening activities are for a student account.' });
    return null;
  }
  const isAdult = ageBand === '18+';
  if (!isAdult && (user.guest || !consented(user.id))) {
    res.status(403).json({ error: 'A guardian must provide consent before screening begins.', consentRequired: true });
    return null;
  }
  return user;
}

function registerRoutes(app) {
  // Overview for /screen hub
  app.get('/api/screening/overview', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    const db = getDb();
    const isConsented = !user.guest && consented(user.id);
    const sessions = db.prepare('SELECT * FROM screening_sessions WHERE user_id=? AND is_demo=0 ORDER BY started_at DESC LIMIT 20').all(user.id);
    const scores = db.prepare('SELECT * FROM screening_scores WHERE user_id=? ORDER BY updated_at DESC').all(user.id);
    const completedTests = new Set(scores.filter((s) => s.completed).map((s) => s.test_key));
    const inProgressTests = new Set(scores.filter((s) => !s.completed && s.n_items > 0).map((s) => s.test_key));
    const questionnaire = db.prepare('SELECT id, answered_by, answers_json, created_at FROM screening_questionnaire WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get(user.id);
    const latestProfile = db.prepare('SELECT id, version, age_band, pattern, pattern_confidence, severity_level, created_at FROM screening_profiles WHERE user_id=? AND is_demo=0 ORDER BY version DESC LIMIT 1').get(user.id);
    const accessibility = db.prepare('SELECT * FROM core_accessibility_profiles WHERE user_id=?').get(user.id);

    res.json({
      user: { id: user.id, name: user.name, role: user.role, guest: user.guest },
      consentAccepted: isConsented,
      ageBands: AGE_BANDS,
      tests: TEST_META.map((t) => ({
        ...t,
        completed: completedTests.has(t.key),
        inProgress: inProgressTests.has(t.key),
      })),
      completedCount: completedTests.size,
      totalTests: TEST_META.length,
      activeSession: sessions.find((s) => s.status === 'active' || s.status === 'paused') || null,
      questionnaireDone: Boolean(questionnaire),
      questionnaireQuestions: QUESTIONNAIRE_ITEMS,
      latestProfile: latestProfile || null,
      accessibility: accessibility || null,
    });
  });

  // Start or resume a session
  app.post('/api/screening/sessions', (req, res) => {
    const ageBand = AGE_BANDS.includes(req.body?.ageBand) ? req.body.ageBand : '7-8';
    const user = requireStudentConsentIfMinor(req, res, ageBand);
    if (!user) return;
    const moodBefore = req.body?.moodBefore == null ? null : Number(req.body.moodBefore);
    const energyBefore = req.body?.energyBefore == null ? null : Number(req.body.energyBefore);
    const device = String(req.body?.device || 'web').slice(0, 64);
    const db = getDb();
    const info = db.prepare(
      'INSERT INTO screening_sessions (user_id, age_band, mood_before, energy_before, device) VALUES (?, ?, ?, ?, ?)'
    ).run(user.id, ageBand, moodBefore, energyBefore, device);
    const session = db.prepare('SELECT * FROM screening_sessions WHERE id=?').get(info.lastInsertRowid);
    res.status(201).json({ session });
  });

  // Pause, resume, or complete a session
  app.patch('/api/screening/sessions/:id', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    const sessionId = Number(req.params.id);
    const db = getDb();
    const session = db.prepare('SELECT * FROM screening_sessions WHERE id=? AND user_id=?').get(sessionId, user.id);
    if (!session) return res.status(404).json({ error: 'Session not found.' });
    const status = ['active', 'paused', 'completed', 'abandoned'].includes(req.body?.status) ? req.body.status : session.status;
    const endedAt = status === 'completed' || status === 'abandoned' ? new Date().toISOString() : session.ended_at;
    const notes = req.body?.notes != null ? String(req.body.notes).slice(0, 500) : session.notes;
    db.prepare('UPDATE screening_sessions SET status=?, ended_at=?, notes=? WHERE id=?').run(status, endedAt, notes, sessionId);
    res.json({ session: db.prepare('SELECT * FROM screening_sessions WHERE id=?').get(sessionId) });
  });

  // Get randomised test items, avoiding repeats within 30 days
  app.get('/api/screening/tests/:testKey/items', (req, res) => {
    const ageBand = AGE_BANDS.includes(req.query.ageBand) ? req.query.ageBand : '7-8';
    const user = requireStudentConsentIfMinor(req, res, ageBand);
    if (!user) return;
    const testKey = String(req.params.testKey || '');
    const db = getDb();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString();
    const seenRows = db.prepare('SELECT DISTINCT item_id FROM screening_trials WHERE user_id=? AND test_key=? AND created_at>=?').all(user.id, testKey, thirtyDaysAgo);
    const seen = new Set(seenRows.map((r) => r.item_id));
    if (typeof req.query.exclude === 'string' && req.query.exclude.trim()) {
      for (const id of req.query.exclude.split(',')) {
        if (id.trim()) seen.add(id.trim());
      }
    }
    const pack = getTestItems(testKey, ageBand, seen, 4);
    if (!pack) return res.status(404).json({ error: 'Unknown screening test.' });
    const meta = ALL_TEST_META.find((t) => t.key === testKey);
    res.json({ test: meta, ageBand, ...pack });
  });

  // Save a single trial immediately
  app.post('/api/screening/trials', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    if (user.role !== 'student') return res.status(403).json({ error: 'Student account required.' });
    const b = req.body || {};
    const sessionId = Number(b.sessionId);
    const testKey = String(b.testKey || '');
    const itemId = String(b.itemId || '');
    if (!Number.isInteger(sessionId) || !testKey || !itemId) return res.status(400).json({ error: 'Missing trial fields.' });

    const db = getDb();
    const session = db.prepare('SELECT * FROM screening_sessions WHERE id=? AND user_id=?').get(sessionId, user.id);
    if (!session) return res.status(404).json({ error: 'Session not found.' });

    let errorType = String(b.errorType || 'none');
    let correct = b.correct == null ? null : (b.correct ? 1 : 0);
    if (testKey === 'spelling' && b.targetWord) {
      errorType = classifySpellingError(b.targetWord, b.response, b.phoneticVariants || []);
      correct = errorType === 'correct' ? 1 : 0;
    }

    const responseMs = b.responseMs == null ? null : Math.max(0, Math.round(Number(b.responseMs)));
    const hesitationMs = b.hesitationMs == null ? null : Math.max(0, Math.round(Number(b.hesitationMs)));
    const attempts = Math.max(1, Math.round(Number(b.attempts || 1)));
    const asrScored = b.asrScored ? 1 : 0;
    const audioRef = b.audioRef ? String(b.audioRef).slice(0, 255) : null;

    db.prepare(`
      INSERT INTO screening_trials
      (session_id, user_id, test_key, item_id, prompt, response, correct, response_ms, hesitation_ms, attempts, error_type, audio_ref, asr_scored)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(sessionId, user.id, testKey, itemId, String(b.prompt || '').slice(0, 1000), String(b.response ?? '').slice(0, 2000), correct, responseMs, hesitationMs, attempts, errorType, audioRef, asrScored);

    // Recompute screening_scores for this session + testKey
    const allTrials = db.prepare('SELECT * FROM screening_trials WHERE session_id=? AND test_key=?').all(sessionId, testKey);
    const metrics = computeTestMetrics(allTrials, testKey);
    const completed = b.testCompleted ? 1 : 0;
    db.prepare(`
      INSERT INTO screening_scores (session_id, user_id, test_key, raw_score, accuracy, median_response_ms, n_items, completed, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id, test_key) DO UPDATE SET
        raw_score=excluded.raw_score,
        accuracy=excluded.accuracy,
        median_response_ms=excluded.median_response_ms,
        n_items=excluded.n_items,
        completed=MAX(screening_scores.completed, excluded.completed),
        updated_at=excluded.updated_at
    `).run(sessionId, user.id, testKey, metrics.rawScore, metrics.accuracy ?? 0, metrics.medianResponseMs, metrics.nItems, completed, new Date().toISOString());

    res.status(201).json({ ok: true, errorType, metrics });
  });

  // Save background questionnaire
  app.post('/api/screening/questionnaire', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    if (user.role !== 'student') return res.status(403).json({ error: 'Student account required.' });
    const answeredBy = ['guardian', 'teacher', 'self'].includes(req.body?.answeredBy) ? req.body.answeredBy : 'guardian';
    const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    getDb().prepare('INSERT INTO screening_questionnaire (user_id, answered_by, answers_json) VALUES (?, ?, ?)').run(user.id, answeredBy, JSON.stringify(answers));
    res.status(201).json({ ok: true });
  });

  // Analyze collected screening trials & save versioned profile
  app.post('/api/screening/analyze', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    if (user.role !== 'student') return res.status(403).json({ error: 'Student account required.' });
    const db = getDb();
    const sessions = db.prepare('SELECT * FROM screening_sessions WHERE user_id=? AND is_demo=0 ORDER BY started_at DESC').all(user.id);
    const ageBand = AGE_BANDS.includes(req.body?.ageBand) ? req.body.ageBand : (sessions[0]?.age_band || '7-8');
    const trials = db.prepare(`
      SELECT t.* FROM screening_trials t
      JOIN screening_sessions s ON s.id = t.session_id
      WHERE t.user_id=? AND s.is_demo=0
      ORDER BY t.created_at ASC
    `).all(user.id);

    const trialsByTest = {};
    for (const t of trials) {
      if (!trialsByTest[t.test_key]) trialsByTest[t.test_key] = [];
      trialsByTest[t.test_key].push(t);
    }

    const qRow = db.prepare('SELECT answers_json FROM screening_questionnaire WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get(user.id);
    const questionnaireAnswers = qRow ? JSON.parse(qRow.answers_json || '{}') : {};
    const benchmarks = loadBenchmarksMap(db, ageBand);

    const result = analyzeScreening({ ageBand, trialsByTest, benchmarks, sessions, questionnaireAnswers });
    const latest = db.prepare('SELECT MAX(version) AS v FROM screening_profiles WHERE user_id=? AND is_demo=0').get(user.id);
    const nextVersion = Number(latest?.v || 0) + 1;

    db.prepare(`
      INSERT INTO screening_profiles
      (user_id, version, age_band, skill_scores_json, pattern, pattern_confidence, severity_level, flags_json, evidence_json, data_quality_json, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `).run(
      user.id,
      nextVersion,
      ageBand,
      JSON.stringify(result.skillScores),
      result.pattern,
      result.patternConfidence,
      result.severityLevel,
      JSON.stringify(result.flags),
      JSON.stringify({ evidence: result.evidence, severityLabel: result.severityLabel, severityExplanation: result.severityExplanation }),
      JSON.stringify(result.dataQuality)
    );

    // Personalisation hook: write suggested defaults to core_accessibility_profiles without overriding locked fields
    const accProfile = db.prepare('SELECT * FROM core_accessibility_profiles WHERE user_id=?').get(user.id);
    if (accProfile) {
      const validCols = new Set(db.prepare('PRAGMA table_info(core_accessibility_profiles)').all().map((c) => c.name));
      const suggestions = buildAccessibilitySuggestions(result.pattern, result.flags, accProfile);
      const keys = Object.keys(suggestions).filter((k) => validCols.has(k));
      if (keys.length) {
        db.prepare(`UPDATE core_accessibility_profiles SET ${keys.map((k) => `${k}=?`).join(',')}, updated_at=? WHERE user_id=?`)
          .run(...keys.map((k) => suggestions[k]), new Date().toISOString(), user.id);
      }
    }

    auth.event(user.id, user.id, 'screening_analyzed', { version: nextVersion, pattern: result.pattern, severityLevel: result.severityLevel }, { feature: 'screening' });
    res.status(201).json({ version: nextVersion, profile: result });
  });

  // Role-checked profile retrieval (student self, linked guardian, approved linked doctor)
  app.get('/api/screening/history/:userId', (req, res) => {
    const actor = auth.requireUser(req, res);
    if (!actor) return;
    const targetUserId = Number(req.params.userId);
    const db = getDb();
    const access = canAccessStudentProfile(db, actor, targetUserId);
    if (!access.ok) return res.status(access.status).json({ error: access.error });
    if (actor.id !== targetUserId) auth.audit(actor.id, `${actor.role}_read_screening_history`, targetUserId);

    const sessions = db.prepare(`
      SELECT id, age_band, started_at, ended_at, status FROM screening_sessions
      WHERE user_id=? AND is_demo=0 ORDER BY started_at DESC LIMIT 100
    `).all(targetUserId);
    const scores = db.prepare(`
      SELECT sc.session_id, sc.test_key, sc.raw_score, sc.accuracy, sc.median_response_ms,
             sc.n_items, sc.completed, sc.updated_at,
             SUM(CASE WHEN tr.correct=0 THEN 1 ELSE 0 END) AS incorrect_items
      FROM screening_scores sc
      JOIN screening_sessions ss ON ss.id=sc.session_id AND ss.is_demo=0
      LEFT JOIN screening_trials tr ON tr.session_id=sc.session_id AND tr.test_key=sc.test_key
      WHERE sc.user_id=? GROUP BY sc.session_id, sc.test_key ORDER BY sc.updated_at DESC
    `).all(targetUserId);
    res.json({ sessions, scores, disclaimer: 'These are descriptive screening observations. They do not diagnose a condition or predict treatment outcome.' });
  });

  app.get('/api/screening/profile/:userId', (req, res) => {
    const actor = auth.requireUser(req, res);
    if (!actor) return;
    const targetUserId = Number(req.params.userId);
    const db = getDb();
    const access = canAccessStudentProfile(db, actor, targetUserId);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    if (actor.id !== targetUserId) {
      auth.audit(actor.id, `${actor.role}_read_screening_profile`, targetUserId);
    }

    const profiles = db.prepare('SELECT * FROM screening_profiles WHERE user_id=? AND is_demo=0 ORDER BY version DESC').all(targetUserId).map((p) => {
      const flags = JSON.parse(p.flags_json || '[]');
      return {
        id: p.id,
        version: p.version,
        ageBand: p.age_band,
        skillScores: JSON.parse(p.skill_scores_json || '{}'),
        pattern: p.pattern,
        patternConfidence: p.pattern_confidence,
        severityLevel: p.severity_level,
        flags,
        recommendedExercises: buildRecommendedExercises(p.pattern, flags),
        evidenceMeta: JSON.parse(p.evidence_json || '{}'),
        dataQuality: JSON.parse(p.data_quality_json || '{}'),
        createdAt: p.created_at,
      };
    });

    const incompleteGames = getIncompleteGames(db, targetUserId);

    const questionnaire = db.prepare('SELECT answered_by, answers_json, created_at FROM screening_questionnaire WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get(targetUserId);
    const student = db.prepare('SELECT id, name FROM core_users WHERE id=?').get(targetUserId);
    const benchmarks = profiles[0] ? loadBenchmarksMap(db, profiles[0].ageBand) : {};
    const anyPlaceholder = Object.values(benchmarks).length === 0 || Object.values(benchmarks).some((b) => Boolean(b.is_placeholder));

    res.json({
      student,
      viewerRole: actor.role,
      profiles,
      incompleteGames,
      questionnaire: questionnaire ? { answeredBy: questionnaire.answered_by, answers: JSON.parse(questionnaire.answers_json || '{}'), createdAt: questionnaire.created_at } : null,
      usesPlaceholderBenchmarks: anyPlaceholder,
      disclaimer: 'This is a screening tool. It does not replace a clinical diagnosis. Please share results with a qualified professional.',
    });
  });

  // Benchmarks inspection & doctor editing
  app.get('/api/screening/benchmarks', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    const ageBand = req.query.ageBand;
    const db = getDb();
    const rows = ageBand
      ? db.prepare('SELECT * FROM screening_benchmarks WHERE age_band=? ORDER BY test_key').all(ageBand)
      : db.prepare('SELECT * FROM screening_benchmarks ORDER BY age_band, test_key').all();
    res.json({ benchmarks: rows });
  });

  app.put('/api/screening/benchmarks', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    if (user.role !== 'doctor') return res.status(403).json({ error: 'Only a doctor may update benchmark norms.' });
    const { ageBand, testKey, mean, sd, cutoffs } = req.body || {};
    if (!AGE_BANDS.includes(ageBand) || !testKey || !Number.isFinite(Number(mean)) || !Number.isFinite(Number(sd)) || Number(sd) <= 0) {
      return res.status(400).json({ error: 'Invalid benchmark values.' });
    }
    getDb().prepare(`
      UPDATE screening_benchmarks
      SET mean=?, sd=?, cutoffs_json=?, is_placeholder=0, edited_by=?, updated_at=?
      WHERE age_band=? AND test_key=?
    `).run(Number(mean), Number(sd), JSON.stringify(cutoffs || {}), user.email || String(user.id), new Date().toISOString(), ageBand, testKey);
    res.json({ ok: true });
  });

  // Legacy endpoints kept for backward compatibility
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

  app.get('/api/tasks', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    const db = getDb();
    const tasks = db.prepare('SELECT id,title,detail,status,due_at,created_at FROM core_tasks WHERE user_id=? ORDER BY status,created_at DESC').all(user.id);
    const incompleteGames = getIncompleteGames(db, user.id);
    res.json({ tasks, incompleteGames });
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

module.exports = { registerRoutes, canAccessStudentProfile };
