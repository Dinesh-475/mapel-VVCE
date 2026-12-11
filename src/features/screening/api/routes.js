'use strict';
const crypto = require('node:crypto');
const { getDb } = require('../../../core/db-client');
const auth = require('../../../core/portal-auth');

function registerRoutes(app) {
  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password, inviteCode } = req.body || {};
    if (!name?.trim() || !email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 10) return res.status(400).json({ error: 'Enter your name, a valid email, and a password with at least 10 characters.' });
    const db = getDb();
    const invite = db.prepare('SELECT * FROM core_invites WHERE code_hash=? AND used_at IS NULL AND expires_at>?').get(crypto.createHash('sha256').update(String(inviteCode || '')).digest('hex'), new Date().toISOString());
    if (!invite) return res.status(400).json({ error: 'Use a valid, unused invite code from your doctor or caregiver.' });
    try {
      const result = db.prepare('INSERT INTO core_users(name,email,password_hash) VALUES(?,?,?)').run(name.trim(), email.trim().toLowerCase(), await auth.hashPassword(password));
      const id = Number(result.lastInsertRowid);
      db.prepare('INSERT INTO core_user_roles(user_id,role) VALUES(?,?)').run(id, invite.role);
      if (invite.role === 'student') {
        db.prepare('INSERT INTO core_relationships(user_id,related_user_id,relationship) VALUES(?,?,?)').run(invite.user_id, id, 'doctor_student');
      } else {
        db.prepare('INSERT INTO core_relationships(user_id,related_user_id,relationship) VALUES(?,?,?)').run(id, invite.target_user_id, 'guardian_student');
      }
      db.prepare('UPDATE core_invites SET used_at=? WHERE id=?').run(new Date().toISOString(), invite.id);
      db.prepare('INSERT OR IGNORE INTO core_accessibility_profiles(user_id) VALUES(?)').run(id);
      auth.issueSession(res, id); auth.event(id, id, 'account_created', { role: invite.role });
      return res.status(201).json({ user: { id, name: name.trim(), email: email.trim().toLowerCase(), roles: [invite.role] } });
    } catch (error) { if (String(error.code).includes('CONSTRAINT')) return res.status(409).json({ error: 'That email is already registered.' }); throw error; }
  });
  app.post('/api/auth/login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase(); const password = String(req.body?.password || '');
    const row = getDb().prepare('SELECT id,name,email,password_hash FROM core_users WHERE email=?').get(email);
    if (!row || !await auth.verifyPassword(password, row.password_hash)) return res.status(401).json({ error: 'Email or password was not recognized.' });
    auth.issueSession(res, row.id); return res.json({ user: { id: row.id, name: row.name, email: row.email, roles: getDb().prepare('SELECT role FROM core_user_roles WHERE user_id=?').all(row.id).map((x) => x.role) } });
  });
  app.post('/api/auth/logout', (req, res) => {
    const user = auth.userFromRequest(req); const cookie = (req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(`${auth.COOKIE}=`));
    if (cookie) getDb().prepare('DELETE FROM core_sessions WHERE token=?').run(decodeURIComponent(cookie.slice(auth.COOKIE.length + 1)));
    res.setHeader('Set-Cookie', `${auth.COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`); if (user) auth.event(user.id,user.id,'logout'); res.json({ ok: true });
  });
  app.get('/api/auth/me', (req, res) => { const user = auth.userFromRequest(req); return user ? res.json({ user }) : res.status(401).json({ error: 'Please sign in.' }); });
  app.get('/api/screening/items', (req, res) => {
    const user = auth.requireUser(req,res); if (!user) return;
    const band = req.query.ageBand; if (!['6-8','9-12'].includes(band)) return res.status(400).json({ error: 'Choose an age band.' });
    const rows = getDb().prepare('SELECT id,domain,prompt,options_json FROM screening_items WHERE age_band=? ORDER BY id').all(band).map((x) => ({ id:x.id,domain:x.domain,prompt:x.prompt,options:JSON.parse(x.options_json) }));
    res.json({ items: rows });
  });
  app.post('/api/screening/submit', (req,res) => {
    const user = auth.requireUser(req,res); if (!user) return; if (!auth.requireRole(user,'student')) return res.status(403).json({ error:'Student account required.' });
    const { ageBand, answers } = req.body || {}; if (!['6-8','9-12'].includes(ageBand) || !Array.isArray(answers)) return res.status(400).json({ error:'Check your answers and try again.' });
    const db=getDb(); const items=db.prepare('SELECT * FROM screening_items WHERE age_band=? ORDER BY id').all(ageBand);
    if (answers.length !== items.length || answers.some((a,i)=>a.itemId!==items[i].id || !Number.isInteger(a.answer) || a.answer<0 || a.answer>=JSON.parse(items[i].options_json).length)) return res.status(400).json({ error:'Please answer every activity.' });
    const byDomain={}; items.forEach((item,i)=>{ const d=byDomain[item.domain] ||= { correct:0,total:0 }; d.total++; if(answers[i].answer===item.answer_index)d.correct++; });
    const summary={ domains:Object.entries(byDomain).map(([domain,x])=>({domain,...x})), total:items.length, correct:items.reduce((n,item,i)=>n+(answers[i].answer===item.answer_index?1:0),0), message:'These activities show what to practise next. They are not a diagnosis.' };
    const adultAnswers = items.map((item,i)=>({domain:item.domain,prompt:item.prompt,selected:JSON.parse(item.options_json)[answers[i].answer],correct:JSON.parse(item.options_json)[item.answer_index],isCorrect:answers[i].answer===item.answer_index}));
    db.prepare('INSERT INTO core_screening_records(user_id,age_band,answers_json,summary_json) VALUES(?,?,?,?)').run(user.id,ageBand,JSON.stringify(adultAnswers),JSON.stringify(summary));
    auth.event(user.id,user.id,'screening_completed',{ageBand,summary}); res.status(201).json({summary});
  });
  app.get('/api/tasks', (req,res)=>{ const user=auth.requireUser(req,res); if(!user)return; res.json({tasks:getDb().prepare('SELECT id,title,detail,status,due_at,created_at FROM core_tasks WHERE user_id=? ORDER BY status,created_at DESC').all(user.id)}); });
  app.post('/api/tasks/:id/complete', (req,res)=>{ const user=auth.requireUser(req,res);if(!user)return; const result=getDb().prepare("UPDATE core_tasks SET status='done',completed_at=? WHERE id=? AND user_id=? AND status='open'").run(new Date().toISOString(),Number(req.params.id),user.id); if(!result.changes)return res.status(404).json({error:'Task not found.'}); auth.event(user.id,user.id,'task_completed',{taskId:Number(req.params.id)});res.json({ok:true}); });
}
module.exports = { registerRoutes };
