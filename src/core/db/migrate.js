'use strict';

/**
 * Maple DB migration runner.
 *
 * Discovers all *.sql (UP) migration files from:
 *   1. src/core/db/migrations/
 *   2. Each enabled feature's db/migrations/ folder (declared in feature.config.js)
 *
 * Files named *.down.sql are skipped by the UP runner (used by the down command).
 * Idempotent: each migration is recorded in _maple_migrations; re-runs are no-ops.
 *
 * Usage:
 *   node src/core/db/migrate.js          → run all pending UP migrations
 *   node src/core/db/migrate.js down     → run all DOWN migrations (reverse order)
 *   node src/core/db/migrate.js status   → print migration status table
 */

const path = require('path');
const fs = require('fs');
const { getDb } = require('../db-client');
const { discoverFeatures } = require('../../registry');

const ROOT = path.resolve(__dirname, '../../..');

function collectMigrationDirs() {
  const dirs = [path.join(ROOT, 'src/core/db/migrations')];
  const features = discoverFeatures();
  for (const f of features.filter((x) => x.enabled !== false)) {
    const migDir = path.join(f.dir, 'db/migrations');
    if (fs.existsSync(migDir)) dirs.push(migDir);
  }
  return dirs;
}

function collectUpMigrations() {
  const dirs = collectMigrationDirs();
  const all = [];
  for (const dir of dirs) {
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql') && !f.endsWith('.down.sql')).sort();
    for (const file of files) {
      const featureName = path.basename(path.dirname(path.dirname(dir)));
      all.push({ name: `${featureName}/${file}`, file: path.join(dir, file) });
    }
  }
  return all;
}

function collectDownMigrations() {
  const dirs = [...collectMigrationDirs()].reverse();
  const all = [];
  for (const dir of dirs) {
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.down.sql')).sort().reverse();
    for (const file of files) {
      all.push({ name: file, file: path.join(dir, file) });
    }
  }
  return all;
}

function ensureMigrationsTable(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _maple_migrations (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
}

function runUp() {
  const db = getDb();
  ensureMigrationsTable(db);

  const applied = new Set(
    db.prepare('SELECT name FROM _maple_migrations').all().map((r) => r.name)
  );

  const migrations = collectUpMigrations();
  let ran = 0;

  for (const { name, file } of migrations) {
    if (applied.has(name)) {
      console.log(`  [skip]  ${name}`);
      continue;
    }
    const sql = fs.readFileSync(file, 'utf8');
    db.exec(sql);
    db.prepare('INSERT INTO _maple_migrations (name) VALUES (?)').run(name);
    console.log(`  [ran]   ${name}`);
    ran++;
  }

  console.log(`\nMigrations complete: ${ran} applied, ${migrations.length - ran} already up-to-date.`);
}

function runDown() {
  const db = getDb();
  ensureMigrationsTable(db);
  const migrations = collectDownMigrations();
  let ran = 0;
  for (const { name, file } of migrations) {
    const sql = fs.readFileSync(file, 'utf8');
    db.exec(sql);
    console.log(`  [down]  ${name}`);
    ran++;
  }
  db.exec('DELETE FROM _maple_migrations');
  console.log(`\nDown migrations complete: ${ran} run.`);
}

function runStatus() {
  const db = getDb();
  ensureMigrationsTable(db);
  const applied = new Set(
    db.prepare('SELECT name FROM _maple_migrations').all().map((r) => r.name)
  );
  const all = collectUpMigrations();
  console.log('\nMigration Status:');
  console.log('─'.repeat(70));
  for (const { name } of all) {
    console.log(`  ${applied.has(name) ? '✓' : '○'} ${name}`);
  }
  console.log('─'.repeat(70));
  console.log(`${applied.size}/${all.length} applied\n`);
}

const cmd = process.argv[2] || 'up';
if (cmd === 'down') runDown();
else if (cmd === 'status') runStatus();
else runUp();
