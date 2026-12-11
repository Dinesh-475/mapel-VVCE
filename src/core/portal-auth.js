'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { getDb } = require('./db-client');
const scrypt = promisify(crypto.scrypt);
const COOKIE = 'dyslexia_session';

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
  const row = db.prepare(`SELECT u.id, u.name, u.email, s.expires_at FROM core_sessions s JOIN core_users u ON u.id=s.user_id WHERE s.token=?`).get(decodeURIComponent(token));
  if (!row || row.expires_at <= new Date().toISOString()) {
    if (row) db.prepare('DELETE FROM core_sessions WHERE token=?').run(token);
    return null;
  }
  const roles = db.prepare('SELECT role FROM core_user_roles WHERE user_id=?').all(row.id).map((x) => x.role);
  return { id: row.id, name: row.name, email: row.email, roles };
}
function requireUser(req, res) {
  const user = userFromRequest(req);
  if (!user) { res.status(401).json({ error: 'Please sign in.' }); return null; }
  return user;
}
function requireRole(user, role) { return user.roles.includes(role); }
function issueSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 14 * 86400000).toISOString();
  getDb().prepare('INSERT INTO core_sessions (user_id,token,expires_at) VALUES (?,?,?)').run(userId, token, expiresAt);
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(14 * 86400)}`);
}
function event(userId, actorId, type, payload = {}) {
  getDb().prepare('INSERT INTO core_activity_events (user_id,actor_user_id,event_type,payload_json) VALUES (?,?,?,?)').run(userId, actorId, type, JSON.stringify(payload));
}
module.exports = { COOKIE, hashPassword, verifyPassword, userFromRequest, requireUser, requireRole, issueSession, event };
