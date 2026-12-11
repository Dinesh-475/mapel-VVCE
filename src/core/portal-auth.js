'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { getDb } = require('./db-client');
const scrypt = promisify(crypto.scrypt);
const COOKIE = 'dyslexia_session';
const SESSION_IDLE_MS = 30 * 60 * 1000;

function safeEqual(a, b) {
  const left = Buffer.from(String(a)); const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${key.toString('hex')}`;
}
async function verifyPassword(password, encoded) {
  const [, salt, expected] = String(encoded || '').split('$');
  if (!salt || !expected) return false;
  const actual = await scrypt(password, salt, 64);
  return safeEqual(actual.toString('hex'), expected);
}
function cookieOptions(maxAge) { return `Path=/; HttpOnly; SameSite=Lax${maxAge ? `; Max-Age=${maxAge}` : ''}`; }
function userFromRequest(req) {
  const token = (req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!token) return null;
  const db = getDb();
  let decoded;
  try { decoded = decodeURIComponent(token); } catch (_) { return null; }
  const row = db.prepare(`SELECT u.id, u.name, u.email, u.role, u.guest_token, s.expires_at, s.token FROM core_sessions s JOIN core_users u ON u.id=s.user_id WHERE s.token=?`).get(decoded);
  if (!row || row.expires_at <= new Date().toISOString()) {
    if (row) db.prepare('DELETE FROM core_sessions WHERE token=?').run(token);
    return null;
  }
  const roles = row.role ? [row.role] : db.prepare('SELECT role FROM core_user_roles WHERE user_id=?').all(row.id).map((x) => x.role);
  const user = { id: row.id, name: row.name, email: row.email, role: row.role || roles[0] || 'student', roles, guest: Boolean(row.guest_token) };
  Object.defineProperty(user, 'sessionToken', { value: row.token, enumerable: false });
  return user;
}
function refreshSession(res, user) {
  const expiresAt = new Date(Date.now() + SESSION_IDLE_MS).toISOString();
  getDb().prepare('UPDATE core_sessions SET expires_at=? WHERE token=?').run(expiresAt, user.sessionToken);
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(user.sessionToken)}; ${cookieOptions(SESSION_IDLE_MS / 1000)}`);
}
function requireUser(req, res) {
  const user = userFromRequest(req);
  if (!user) { res.status(401).json({ error: 'Please sign in.' }); return null; }
  refreshSession(res, user);
  return user;
}
function requireRole(user, role) { return user.roles.includes(role); }
function issueSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_IDLE_MS).toISOString();
  getDb().prepare('INSERT INTO core_sessions (user_id,token,expires_at) VALUES (?,?,?)').run(userId, token, expiresAt);
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(SESSION_IDLE_MS / 1000)}`);
}
function event(userId, actorId, type, payload = {}, fields = {}) {
  const db = getDb();
  db.prepare('INSERT INTO core_activity_events (user_id,actor_user_id,event_type,payload_json,feature,duration_ms,correct,meta_json,at,event_id) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(userId, actorId, type, JSON.stringify(payload), fields.feature || 'general', fields.durationMs ?? null, fields.correct ?? null, JSON.stringify(fields.meta || payload), new Date().toISOString(), crypto.randomUUID());
}
function audit(actorId, action, targetUserId) {
  getDb().prepare('INSERT INTO core_audit_log(actor_id,action,target_user_id) VALUES(?,?,?)').run(actorId, action, targetUserId);
}
module.exports = { COOKIE, SESSION_IDLE_MS, hashPassword, verifyPassword, userFromRequest, refreshSession, requireUser, requireRole, issueSession, event, audit };
