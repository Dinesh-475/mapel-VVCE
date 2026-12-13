'use strict';

/**
 * Dev/demo seed script — inserts one guest user + sample rows per feature.
 * Safe to run repeatedly (uses INSERT OR IGNORE).
 *
 * Usage: node src/core/db/seed.js
 */

const { getDb } = require('../db-client');

const db = getDb();

console.log('Seeding dev data…\n');

// ── Core: guest user ─────────────────────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO core_users (id, guest_token, name)
  VALUES (1, 'dev-guest-00000000-0000-0000-0000-000000000001', 'Dev User');

  INSERT OR IGNORE INTO core_accessibility_profiles (user_id)
  VALUES (1);

  INSERT OR IGNORE INTO core_preferences (user_id)
  VALUES (1);
`);

// ── Dashboard: sample chat session ───────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO dashboard_chat_sessions (id, client_uuid, user_id)
  VALUES (1, 'dev-guest-00000000-0000-0000-0000-000000000001', 1);
`);
db.prepare(`INSERT OR IGNORE INTO dashboard_chat_messages (session_id, role, content)
  VALUES (1, 'user', 'What is photosynthesis?')`).run();
db.prepare(`INSERT OR IGNORE INTO dashboard_chat_messages (session_id, role, content)
  VALUES (1, 'ai', 'Photosynthesis is the process plants use to convert sunlight, water, and CO₂ into glucose and oxygen.')`).run();

// ── Test: sample test session ─────────────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO test_sessions (id, user_id, subject, score, total)
  VALUES (1, 1, 'Science', 8, 10);
`);

// ── Mistakes ──────────────────────────────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO mistakes_items (user_id, topic, question, correct_answer, user_answer)
  VALUES (1, 'Biology', 'What is the powerhouse of the cell?', 'Mitochondria', 'Nucleus');
`);

// ── Focus ────────────────────────────────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO focus_sessions (id, user_id, duration_seconds, focus_score)
  VALUES (1, 1, 1500, 87.5);
`);

// ── Performance DNA ───────────────────────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO performance_dna_snapshots (user_id, metric_key, metric_value)
  VALUES (1, 'accuracy', 80.0), (1, 'speed', 72.0), (1, 'retention', 68.5);
`);

// ── Career Galaxy ─────────────────────────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO career_galaxy_progress (id, user_id, career_path, progress_percent)
  VALUES (1, 1, 'Software Engineer', 25);
`);

// ── SignBridge: sample classroom ──────────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO sign_bridge_classrooms (code, title, teacher_name, status)
  VALUES ('DEMO-1', 'Demo Science Lecture', 'Prof. Maple', 'ended');
`);

// ── ADHD FocusBuddy ───────────────────────────────────────────────────────────
db.exec(`
  INSERT OR IGNORE INTO adhd_focusbuddy_momentum (user_id, total_xp, focus_days)
  VALUES (1, 150, 3);
`);
db.exec(`
  INSERT OR IGNORE INTO adhd_focusbuddy_tasks (id, user_id, title, steps_json)
  VALUES (1, 1, 'Study Chapter 3', '["Open textbook","Read pages 45-60","Summarize key points"]');
`);

console.log('Seed complete ✓');
