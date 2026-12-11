'use strict';

const crypto = require('node:crypto');
const { getDb } = require('./db-client');
const auth = require('./portal-auth');

const CONSENT_VERSION = '1.0';
const publicUser = ({ sessionToken, ...user }) => user;
const codeHash = (code) => crypto.createHash('sha256').update(String(code || '').trim().toUpperCase()).digest('hex');

function registerCoreRoutes(app) {
  app.post('/api/auth/register', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const role = String(req.body?.role || 'student');
    const inviteCode = String(req.body?.inviteCode || '').trim();
    const guardianAge = req.body?.guardianAge != null ? Number(req.body.guardianAge) : null;
    if (!name || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || !['student', 'doctor', 'guardian'].includes(role)) {
      return res.status(400).json({ error: 'Enter a name, valid email, password of at least 10 characters, and account type.' });
    }
    if (role === 'guardian' && (guardianAge === null || !Number.isFinite(guardianAge) || guardianAge < 18)) {
      return res.status(400).json({ error: 'A guardian must be 18 or older to create a guardian account.' });
    }
    const db = getDb();
    const hash = inviteCode ? codeHash(inviteCode) : null;
    const validAfter = new Date(Date.now() - 7 * 86400000).toISOString();
    const guardianInvite = role === 'guardian' && hash
      ? db.prepare("SELECT * FROM core_links WHERE invite_code=? AND relationship='guardian_student' AND status='pending' AND related_user_id IS NULL AND created_at>=?").get(hash, validAfter)
      : null;
    const legacyInvite = hash ? db.prepare('SELECT * FROM core_invites WHERE code_hash=? AND used_at IS NULL AND expires_at>?').get(hash, new Date().toISOString()) : null;
    const doctorInvite = role === 'doctor' && hash
      ? db.prepare("SELECT * FROM core_links WHERE invite_code=? AND relationship='doctor_student' AND status='pending' AND related_user_id IS NULL AND created_at>=?").get(hash, validAfter)
      : null;
    if (role === 'guardian' && inviteCode && !guardianInvite && !(legacyInvite?.role === 'guardian')) return res.status(400).json({ error: 'That student invite code is invalid or expired.' });
    if (role === 'doctor' && inviteCode && !doctorInvite) return res.status(400).json({ error: 'That doctor access code is invalid or expired.' });
    if (role === 'student' && inviteCode && legacyInvite?.role !== 'student') return res.status(400).json({ error: 'That student invite code is invalid or expired.' });

    try {
      db.exec('BEGIN IMMEDIATE');
      const result = db.prepare('INSERT INTO core_users(name,email,password_hash,role) VALUES(?,?,?,?)').run(name, email, await auth.hashPassword(password), role);
      const userId = Number(result.lastInsertRowid);
      db.prepare('INSERT OR IGNORE INTO core_accessibility_profiles(user_id) VALUES(?)').run(userId);
      db.prepare('INSERT OR IGNORE INTO core_preferences(user_id) VALUES(?)').run(userId);
      if (guardianInvite) {
        db.prepare("UPDATE core_links SET related_user_id=?,status='approved',approved_at=?,invite_code=NULL WHERE id=?")
          .run(userId, new Date().toISOString(), guardianInvite.id);
      } else if (legacyInvite?.role === 'guardian' && legacyInvite.target_user_id) {
        db.prepare("INSERT INTO core_links(user_id,related_user_id,relationship,status,approved_at) VALUES(?,?,'guardian_student','approved',?)")
          .run(legacyInvite.target_user_id, userId, new Date().toISOString());
        db.prepare('UPDATE core_invites SET used_at=? WHERE id=?').run(new Date().toISOString(), legacyInvite.id);
      }
      if (legacyInvite?.role === 'student') {
        db.prepare("INSERT INTO core_links(user_id,related_user_id,relationship,status) VALUES(?,?,'doctor_student','pending')").run(userId, legacyInvite.user_id);
        db.prepare('UPDATE core_invites SET used_at=? WHERE id=?').run(new Date().toISOString(), legacyInvite.id);
      }
      if (doctorInvite) {
        if (doctorInvite.invite_email && doctorInvite.invite_email.toLowerCase() !== email) throw Object.assign(new Error('This code was issued to a different doctor email.'), { status: 400 });
        db.prepare("UPDATE core_links SET related_user_id=?,status='approved',approved_at=?,invite_code=NULL WHERE id=?")
          .run(userId, new Date().toISOString(), doctorInvite.id);
      }
      auth.issueSession(res, userId);
      auth.event(userId, userId, 'account_created', { role });
      db.exec('COMMIT');
      return res.status(201).json({ user: { id: userId, name, email, role, roles: [role], guest: false } });
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch (_) {}
      if (error.status) return res.status(error.status).json({ error: error.message });
      if (String(error.code).includes('CONSTRAINT')) return res.status(409).json({ error: 'That email is already registered.' });
      throw error;
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const row = getDb().prepare('SELECT id,name,email,password_hash,role FROM core_users WHERE email=?').get(email);
    if (!row || !row.password_hash || !await auth.verifyPassword(password, row.password_hash)) return res.status(401).json({ error: 'Email or password was not recognized.' });
    auth.issueSession(res, row.id);
    return res.json({ user: { id: row.id, name: row.name, email: row.email, role: row.role, roles: [row.role], guest: false } });
  });

  app.post('/api/auth/demo', (req, res) => {
    const db = getDb();
    let row = db.prepare('SELECT id,name,email,role FROM core_users WHERE email=?').get('bob@maple.local');
    if (!row) {
      const { seedDemoStudent } = require('../../scripts/seed-demo-progress');
      const seeded = seedDemoStudent(db);
      row = { id: seeded.id, name: seeded.name, email: 'bob@maple.local', role: 'student' };
    }
    auth.issueSession(res, row.id);
    return res.json({ user: { id: row.id, name: row.name, email: row.email, role: row.role, roles: [row.role], guest: false } });
  });

  app.post('/api/auth/logout', (req, res) => {
    const user = auth.userFromRequest(req);
    const cookie = (req.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(`${auth.COOKIE}=`));
    if (cookie) getDb().prepare('DELETE FROM core_sessions WHERE token=?').run(decodeURIComponent(cookie.slice(auth.COOKIE.length + 1)));
    res.setHeader('Set-Cookie', `${auth.COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    if (user) auth.event(user.id, user.id, 'logout');
    res.json({ ok: true });
  });

  app.get(['/api/me', '/api/auth/me'], (req, res) => {
    const existingUser = auth.userFromRequest(req);
    if (existingUser) {
      auth.refreshSession(res, existingUser);
      return res.json({ user: publicUser(existingUser) });
    }
    const db = getDb();
    const guestToken = crypto.randomUUID();
    const result = db.prepare("INSERT INTO core_users(guest_token,name,role) VALUES(?,'Guest Learner','student')").run(guestToken);
    const userId = Number(result.lastInsertRowid);
    db.prepare('INSERT OR IGNORE INTO core_accessibility_profiles(user_id) VALUES(?)').run(userId);
    db.prepare('INSERT OR IGNORE INTO core_preferences(user_id) VALUES(?)').run(userId);
    auth.issueSession(res, userId);
    return res.json({ user: { id: userId, name: 'Guest Learner', email: null, role: 'student', roles: ['student'], guest: true } });
  });

  app.patch('/api/me', (req, res) => {
    const actor = auth.requireUser(req, res);
    if (!actor) return;
    const name = String(req.body?.name || '').trim();
    const email = req.body?.email != null ? String(req.body.email).trim().toLowerCase() : actor.email;
    if (!name || name.length > 80) return res.status(400).json({ error: 'Enter a name up to 80 characters.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    try {
      getDb().prepare('UPDATE core_users SET name=?, email=?, updated_at=? WHERE id=?')
        .run(name, email || null, new Date().toISOString(), actor.id);
      return res.json({ user: { ...actor, name, email: email || null } });
    } catch (err) {
      if (String(err.code).includes('CONSTRAINT')) return res.status(409).json({ error: 'That email is already in use.' });
      throw err;
    }
  });

  app.get('/api/me/accessibility', (req, res) => {
    const actor = auth.userFromRequest(req);
    if (!actor) return res.json({ profile: null });
    const db = getDb();
    db.prepare('INSERT OR IGNORE INTO core_accessibility_profiles(user_id) VALUES(?)').run(actor.id);
    const profile = db.prepare('SELECT * FROM core_accessibility_profiles WHERE user_id=?').get(actor.id);
    return res.json({ profile: profile || null });
  });

  app.patch('/api/me/accessibility', (req, res) => {
    const actor = auth.requireUser(req, res);
    if (!actor) return;
    const db = getDb();
    db.prepare('INSERT OR IGNORE INTO core_accessibility_profiles(user_id) VALUES(?)').run(actor.id);
    const allowedCols = new Set(db.prepare('PRAGMA table_info(core_accessibility_profiles)').all().map((c) => c.name));
    allowedCols.delete('user_id');
    allowedCols.delete('updated_at');

    const body = req.body || {};
    const updates = [];
    const vals = [];
    for (const [key, val] of Object.entries(body)) {
      if (!allowedCols.has(key) || val === undefined) continue;
      updates.push(`${key}=?`);
      vals.push(typeof val === 'object' && val !== null ? JSON.stringify(val) : val);
    }
    if (updates.length) {
      updates.push('updated_at=?');
      vals.push(new Date().toISOString(), actor.id);
      db.prepare(`UPDATE core_accessibility_profiles SET ${updates.join(', ')} WHERE user_id=?`).run(...vals);
    }
    const profile = db.prepare('SELECT * FROM core_accessibility_profiles WHERE user_id=?').get(actor.id);
    return res.json({ ok: true, profile });
  });

  app.get('/api/consent/status', (req, res) => {
    const user = auth.requireUser(req, res);
    if (!user) return;
    const accepted = Boolean(getDb().prepare("SELECT 1 FROM core_consents WHERE user_id=? AND type='minor_data' AND version=?").get(user.id, CONSENT_VERSION));
    res.json({ required: user.role === 'student' && !user.guest, accepted, version: CONSENT_VERSION, guardianLinked: Boolean(getDb().prepare("SELECT 1 FROM core_links WHERE user_id=? AND relationship='guardian_student' AND status='approved'").get(user.id)) });
  });

  app.post('/api/links/guardian-invite', (req, res) => {
    const student = auth.requireUser(req, res);
    if (!student) return;
    if (student.role !== 'student') return res.status(403).json({ error: 'Student accounts can invite a guardian.' });
    const code = crypto.randomBytes(6).toString('hex').toUpperCase();
    const hashed = codeHash(code);
    const existing = getDb().prepare("SELECT id FROM core_links WHERE user_id=? AND relationship='guardian_student' AND status='pending' AND related_user_id IS NULL").get(student.id);
    if (existing) getDb().prepare('UPDATE core_links SET invite_code=?,created_at=?,approved_at=NULL WHERE id=?').run(hashed, new Date().toISOString(), existing.id);
    else getDb().prepare("INSERT INTO core_links(user_id,relationship,status,invite_code) VALUES(?,'guardian_student','pending',?)").run(student.id, hashed);
    auth.event(student.id, student.id, 'guardian_invite_created');
    res.status(201).json({ code, expiresInDays: 7 });
  });

  app.post('/api/activity/events', (req, res) => {
    const actor = auth.requireUser(req, res);
    if (!actor) return;
    if (actor.role !== 'student' || actor.guest) return res.status(403).json({ error: 'Activity tracking is available to signed-in student accounts.' });
    if (!dbConsent(getDb(), actor.id)) return res.status(403).json({ error: 'Guardian consent is required before activity is saved.' });
    const body = req.body || {};
    const feature = String(body.feature || 'general');
    const eventType = String(body.eventType || 'interaction');
    const durationMs = body.durationMs == null ? null : Number(body.durationMs);
    const correct = body.correct == null ? null : Number(Boolean(body.correct));
    const meta = body.meta && typeof body.meta === 'object' ? body.meta : {};
    const metaJson = JSON.stringify(meta);
    if (!/^[a-z0-9-]{1,64}$/i.test(feature) || !/^[a-z0-9_-]{1,64}$/i.test(eventType)) return res.status(400).json({ error: 'Invalid activity event.' });
    if (durationMs !== null && (!Number.isFinite(durationMs) || durationMs < 0 || durationMs > 12 * 60 * 60 * 1000)) return res.status(400).json({ error: 'Activity duration is out of range.' });
    if (metaJson.length > 8000) return res.status(413).json({ error: 'Activity details are too large.' });
    const eventId = /^[a-z0-9-]{16,64}$/i.test(String(body.eventId || '')) ? String(body.eventId) : crypto.randomUUID();
    const at = new Date().toISOString();
    const result = getDb().prepare(`INSERT OR IGNORE INTO core_activity_events
      (user_id,actor_user_id,event_type,payload_json,feature,duration_ms,correct,meta_json,at,event_id)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).run(actor.id, actor.id, eventType, metaJson, feature, durationMs, correct, metaJson, at, eventId);
    if (result.changes && eventType === 'reading_complete' && feature === 'reading-assistant') {
      getDb().prepare(`INSERT INTO dyslexia_reading_sessions(user_id,mode,duration_seconds,words_read,completed_at)
        VALUES(?,'reading-assistant',?,?,?)`).run(actor.id, Math.round((durationMs || 0) / 1000), Math.max(0, Number(meta.wordsRead || 0)), at);
    }
    if (result.changes && eventType === 'answer' && feature === 'phonics') {
      const phoneme = String(meta.domain || 'general').slice(0, 80);
      const existing = getDb().prepare('SELECT id FROM dyslexia_phonics_progress WHERE user_id=? AND phoneme=? ORDER BY id LIMIT 1').get(actor.id, phoneme);
      if (existing) getDb().prepare('UPDATE dyslexia_phonics_progress SET attempts=attempts+1,correct=correct+?,updated_at=? WHERE id=?').run(correct ? 1 : 0, at, existing.id);
      else getDb().prepare('INSERT INTO dyslexia_phonics_progress(user_id,phoneme,attempts,correct,updated_at) VALUES(?,?,1,?,?)').run(actor.id, phoneme, correct ? 1 : 0, at);
    }
    if (result.changes && eventType === 'game_score' && feature === 'games') {
      const gameId = String(meta.gameId || 'dyslexia-game').replace(/[^a-z0-9-]/gi, '').slice(0, 64) || 'dyslexia-game';
      getDb().prepare('INSERT INTO dyslexia_game_scores(user_id,game_id,score,xp_earned,played_at) VALUES(?,?,?,?,?)')
        .run(actor.id, gameId, Math.max(0, Number(meta.score || 0)), Math.max(0, Number(meta.xpEarned || 0)), at);
    }
    res.status(result.changes ? 201 : 200).json({ ok: true, eventId, duplicate: !result.changes });
  });

  app.get('/api/activity/events', (req, res) => {
    const actor = auth.requireUser(req, res);
    if (!actor) return;
    const requestedId = Number(req.query.userId || actor.id);
    if (requestedId !== actor.id) {
      if (!['doctor', 'guardian'].includes(actor.role)) return res.status(403).json({ error: 'You cannot view another learner’s activity.' });
      const relationship = actor.role === 'doctor' ? 'doctor_student' : 'guardian_student';
      const linked = getDb().prepare("SELECT 1 FROM core_links WHERE user_id=? AND related_user_id=? AND relationship=? AND status='approved'").get(requestedId, actor.id, relationship);
      if (!linked) return res.status(404).json({ error: 'Learner activity is not available to this account.' });
      auth.audit(actor.id, `${actor.role}_read_activity`, requestedId);
    } else if (actor.guest || actor.role !== 'student') {
      return res.json({ events: [] });
    }
    if (!dbConsent(getDb(), requestedId)) return res.json({ events: [] });
    const limit = Math.min(1000, Math.max(1, Number(req.query.limit) || 500));
    const rows = getDb().prepare('SELECT id,event_id,feature,event_type,duration_ms,correct,meta_json,at FROM core_activity_events WHERE user_id=? ORDER BY at DESC LIMIT ?').all(requestedId, limit);
    const events = rows.reverse().map((row) => ({ ...row, correct: row.correct == null ? null : Boolean(row.correct), meta: JSON.parse(row.meta_json || '{}') }));
    res.json({ events });
  });
}

module.exports = { registerCoreRoutes, CONSENT_VERSION };

function dbConsent(db, userId) {
  return Boolean(db.prepare("SELECT 1 FROM core_consents WHERE user_id=? AND type='minor_data' AND version=?").get(userId, CONSENT_VERSION));
}
