'use strict';

const { getDb } = require('../src/core/db-client');
const { hashPassword, verifyPassword } = require('../src/core/portal-auth');

async function main() {
  const email = String(process.env.DOCTOR_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.DOCTOR_PASSWORD || '');
  const name = String(process.env.DOCTOR_NAME || 'Clinician').trim();
  if (!email || !password || password.length < 10) {
    console.error('Set DOCTOR_EMAIL and DOCTOR_PASSWORD (at least 10 characters). DOCTOR_NAME is optional.');
    process.exitCode = 1;
    return;
  }
  const db = getDb();
  const found = db.prepare('SELECT id,password_hash FROM core_users WHERE email=?').get(email);
  let userId;
  if (found) {
    if (found.password_hash && !found.password_hash.startsWith('scrypt$')) {
      console.error('The email belongs to an account with a different password format; no changes made.');
      process.exitCode = 1;
      return;
    }
    if (found.password_hash && !await verifyPassword(password, found.password_hash)) {
      console.error('That email already has a different password; no changes made.');
      process.exitCode = 1;
      return;
    }
    userId = found.id;
    if (!found.password_hash) db.prepare('UPDATE core_users SET name=?,password_hash=?,updated_at=? WHERE id=?').run(name, await hashPassword(password), new Date().toISOString(), userId);
  } else {
    userId = Number(db.prepare('INSERT INTO core_users(name,email,password_hash) VALUES(?,?,?)').run(name,email,await hashPassword(password)).lastInsertRowid);
  }
  db.prepare("INSERT OR IGNORE INTO core_user_roles(user_id,role) VALUES(?,'doctor')").run(userId);
  db.prepare("UPDATE core_users SET role='doctor' WHERE id=?").run(userId);
  db.prepare('INSERT OR IGNORE INTO core_accessibility_profiles(user_id) VALUES(?)').run(userId);
  console.log(`Doctor account ready: ${email}`);
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
