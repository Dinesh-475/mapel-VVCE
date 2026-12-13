'use strict';

/**
 * Data migration script: JSON chat-history → SQLite
 *
 * Idempotent: checks row count before and after, skips already-migrated sessions.
 * Always run against a COPY of the DB (or on fresh DB) first — documented in README.
 *
 * Usage:
 *   node src/core/db/migrate-data.js [--dry-run]
 */

const path = require('path');
const fs = require('fs');
const { getDb, DB_PATH } = require('../db-client');

const ROOT = path.resolve(__dirname, '../../..');
const CHAT_HISTORY_DIR = path.join(ROOT, 'data', 'chat-history');
const DRY_RUN = process.argv.includes('--dry-run');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

console.log(DRY_RUN ? '🧪 DRY RUN — no data will be written\n' : '');
console.log(`DB: ${DB_PATH}`);
console.log(`Source: ${CHAT_HISTORY_DIR}\n`);

if (!fs.existsSync(CHAT_HISTORY_DIR)) {
  console.log('No chat-history directory found — nothing to migrate.');
  process.exit(0);
}

const db = getDb();

// Pre-flight: row counts
const beforeSessions = db.prepare('SELECT COUNT(*) AS n FROM dashboard_chat_sessions').get().n;
const beforeMessages = db.prepare('SELECT COUNT(*) AS n FROM dashboard_chat_messages').get().n;
console.log(`Before: ${beforeSessions} sessions, ${beforeMessages} messages in DB\n`);

const files = fs.readdirSync(CHAT_HISTORY_DIR).filter((f) => f.endsWith('.json') && UUID_PATTERN.test(f.replace('.json', '')));

let sessionsAdded = 0;
let messagesAdded = 0;
let skipped = 0;

for (const file of files) {
  const uuid = file.replace('.json', '');
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(CHAT_HISTORY_DIR, file), 'utf8'));
  } catch {
    console.warn(`  ⚠ Could not parse ${file}, skipping.`);
    continue;
  }

  const history = Array.isArray(parsed.history) ? parsed.history : [];
  const existing = db.prepare('SELECT id FROM dashboard_chat_sessions WHERE client_uuid = ?').get(uuid);

  if (existing) {
    console.log(`  [skip]  ${file} — already in DB (session ${existing.id})`);
    skipped++;
    continue;
  }

  if (!DRY_RUN) {
    const insertSession = db.prepare(
      "INSERT INTO dashboard_chat_sessions (client_uuid, created_at, updated_at) VALUES (?, ?, ?)"
    );
    const insertMsg = db.prepare(
      "INSERT INTO dashboard_chat_messages (session_id, role, content, created_at) VALUES (?, ?, ?, ?)"
    );

    db.exec('BEGIN');
    try {
      const { lastInsertRowid: sessionId } = insertSession.run(
        uuid,
        parsed.updatedAt || new Date().toISOString(),
        parsed.updatedAt || new Date().toISOString()
      );

      for (const msg of history) {
        if (!['user', 'ai'].includes(msg.role) || typeof msg.content !== 'string') continue;
        insertMsg.run(sessionId, msg.role, msg.content, parsed.updatedAt || new Date().toISOString());
        messagesAdded++;
      }

      db.exec('COMMIT');
      sessionsAdded++;
      console.log(`  [migrated] ${file} → session ${sessionId} (${history.length} messages)`);
    } catch (err) {
      db.exec('ROLLBACK');
      console.error(`  ✗ Failed to migrate ${file}:`, err.message);
    }
  } else {
    console.log(`  [dry-run] Would migrate ${file} (${history.length} messages)`);
    sessionsAdded++;
    messagesAdded += history.length;
  }
}

// Post-flight: row counts
const afterSessions = db.prepare('SELECT COUNT(*) AS n FROM dashboard_chat_sessions').get().n;
const afterMessages = db.prepare('SELECT COUNT(*) AS n FROM dashboard_chat_messages').get().n;

console.log(`\n${'─'.repeat(50)}`);
console.log(`After:  ${afterSessions} sessions (+${afterSessions - beforeSessions}), ${afterMessages} messages (+${afterMessages - beforeMessages})`);
console.log(`Result: ${sessionsAdded} migrated, ${skipped} skipped`);
if (DRY_RUN) console.log('(dry run — no data written)');
