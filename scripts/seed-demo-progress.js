'use strict';

/**
 * Seeds a rich Demo Student Account (`demo.student@maple.local`) with realistic
 * multi-feature activity events, tasks, and screening trials/profile so
 * /progress and /screen/result showcase full real-time analytics.
 */
const crypto = require('node:crypto');
const { getDb, closeDb } = require('../src/core/db-client');
const { CONSENT_VERSION } = require('../src/core/routes');
const { analyzeScreening } = require('../src/features/screening/analysis');

function seedDemoStudent(db) {
  const email = 'bob@maple.local';
  let user = db.prepare('SELECT id, name FROM core_users WHERE email=?').get(email);
  if (!user) {
    const info = db.prepare("INSERT INTO core_users (name, email, role) VALUES ('Bob', ?, 'student')").run(email);
    user = { id: Number(info.lastInsertRowid), name: 'Bob' };
  }
  const userId = user.id;

  db.prepare('INSERT OR IGNORE INTO core_accessibility_profiles (user_id) VALUES (?)').run(userId);
  db.prepare('INSERT OR IGNORE INTO core_preferences (user_id) VALUES (?)').run(userId);
  db.prepare("INSERT OR IGNORE INTO core_consents (user_id, type, version, accepted_at, granted_by_user_id) VALUES (?, 'minor_data', ?, ?, ?)")
    .run(userId, CONSENT_VERSION, new Date().toISOString(), userId);

  // Clear previous demo events/tasks/screening for clean re-seed
  db.prepare('DELETE FROM core_activity_events WHERE user_id=?').run(userId);
  db.prepare('DELETE FROM core_tasks WHERE user_id=?').run(userId);
  db.prepare('DELETE FROM screening_sessions WHERE user_id=?').run(userId);
  db.prepare('DELETE FROM screening_profiles WHERE user_id=?').run(userId);

  const now = Date.now();
  const sampleEvents = [
    // Reading Assistant (4/5 = 80%)
    { feature: 'reading-assistant', type: 'reading_complete', daysAgo: 0, dur: 420000, correct: 1 },
    { feature: 'reading-assistant', type: 'reading_complete', daysAgo: 1, dur: 360000, correct: 1 },
    { feature: 'reading-assistant', type: 'answer', daysAgo: 1, dur: 42000, correct: 1 },
    { feature: 'reading-assistant', type: 'answer', daysAgo: 2, dur: 58000, correct: 0 },
    { feature: 'reading-assistant', type: 'answer', daysAgo: 2, dur: 39000, correct: 1 },
    // Visual Story Mode (3/4 = 75%)
    { feature: 'visual-story', type: 'story_complete', daysAgo: 0, dur: 300000, correct: 1 },
    { feature: 'visual-story', type: 'story_complete', daysAgo: 2, dur: 280000, correct: 1 },
    { feature: 'visual-story', type: 'answer', daysAgo: 3, dur: 45000, correct: 0 },
    { feature: 'visual-story', type: 'answer', daysAgo: 3, dur: 36000, correct: 1 },
    // Phonics Learning (3/5 = 60%)
    { feature: 'phonics', type: 'answer', daysAgo: 0, dur: 45000, correct: 1 },
    { feature: 'phonics', type: 'answer', daysAgo: 0, dur: 52000, correct: 0 },
    { feature: 'phonics', type: 'answer', daysAgo: 1, dur: 38000, correct: 1 },
    { feature: 'phonics', type: 'answer', daysAgo: 2, dur: 61000, correct: 0 },
    { feature: 'phonics', type: 'answer', daysAgo: 2, dur: 44000, correct: 1 },
    // Learning Games (4/6 = 67%)
    { feature: 'games', type: 'game_score', daysAgo: 0, dur: 240000, correct: 1 },
    { feature: 'games', type: 'game_score', daysAgo: 1, dur: 190000, correct: 0 },
    { feature: 'games', type: 'game_score', daysAgo: 2, dur: 210000, correct: 1 },
    { feature: 'games', type: 'game_score', daysAgo: 3, dur: 185000, correct: 1 },
    { feature: 'games', type: 'game_score', daysAgo: 4, dur: 230000, correct: 0 },
    { feature: 'games', type: 'game_score', daysAgo: 4, dur: 195000, correct: 1 },
    // Audio Learning (3/4 = 75%)
    { feature: 'audio', type: 'audio_session', daysAgo: 1, dur: 310000, correct: 1 },
    { feature: 'audio', type: 'answer', daysAgo: 1, dur: 48000, correct: 1 },
    { feature: 'audio', type: 'answer', daysAgo: 2, dur: 55000, correct: 0 },
    { feature: 'audio', type: 'answer', daysAgo: 3, dur: 41000, correct: 1 },
    // Mind Mapping (2/3 = 67%)
    { feature: 'mindmap', type: 'mindmap_created', daysAgo: 2, dur: 190000, correct: 1 },
    { feature: 'mindmap', type: 'answer', daysAgo: 2, dur: 64000, correct: 0 },
    { feature: 'mindmap', type: 'answer', daysAgo: 4, dur: 51000, correct: 1 },
    // Screening (2/4 = 50%)
    { feature: 'screening', type: 'screening_trial', daysAgo: 0, dur: 180000, correct: 1 },
    { feature: 'screening', type: 'screening_trial', daysAgo: 0, dur: 42000, correct: 0 },
    { feature: 'screening', type: 'screening_trial', daysAgo: 0, dur: 51000, correct: 0 },
    { feature: 'screening', type: 'screening_trial', daysAgo: 0, dur: 35000, correct: 1 },
  ];

  const insertEv = db.prepare(`
    INSERT INTO core_activity_events
    (user_id, actor_user_id, event_type, payload_json, feature, duration_ms, correct, meta_json, at, event_id)
    VALUES (?, ?, ?, '{}', ?, ?, ?, '{}', ?, ?)
  `);
  for (const ev of sampleEvents) {
    const at = new Date(now - ev.daysAgo * 86400000 - 3600000).toISOString();
    insertEv.run(userId, userId, ev.type, ev.feature, ev.dur, ev.correct, at, crypto.randomUUID());
  }

  // Tasks
  db.prepare('INSERT INTO core_tasks (user_id, assigned_by_user_id, title, detail, status) VALUES (?, ?, ?, ?, ?)')
    .run(userId, userId, 'Practise b/d letter spotting', '5 minutes in Letter & Word Spotter', 'open');
  db.prepare('INSERT INTO core_tasks (user_id, assigned_by_user_id, title, detail, status, completed_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(userId, userId, 'Read 1 short story with Reading Ruler', 'Completed in Reading Assistant', 'done', new Date().toISOString());

  // Screening session + trials showing clear phonological + mild reversal indicators
  const sessId = Number(db.prepare(
    "INSERT INTO screening_sessions (user_id, age_band, status, mood_before, energy_before, notes, is_demo) VALUES (?, '7-8', 'completed', 4, 4, 'Demo student baseline', 0)"
  ).run(userId).lastInsertRowid);

  const trialsByTest = {
    phonological: [
      { test_key: 'phonological', item_id: 'd_ph_1', prompt: 'Rhyme bat', response: 'mat', correct: 1, response_ms: 3100, hesitation_ms: 700, error_type: 'none' },
      { test_key: 'phonological', item_id: 'd_ph_2', prompt: 'Delete /s/ from smile', response: 'smell', correct: 0, response_ms: 5400, hesitation_ms: 1400, error_type: 'phoneme_elision' },
      { test_key: 'phonological', item_id: 'd_ph_3', prompt: 'Blend /f/ /r/ /o/ /g/', response: 'fog', correct: 0, response_ms: 4900, hesitation_ms: 1200, error_type: 'blending_omission' },
      { test_key: 'phonological', item_id: 'd_ph_4', prompt: 'Syllables in butterfly', response: '3', correct: 1, response_ms: 3400, hesitation_ms: 800, error_type: 'none' },
    ],
    orthographic: [
      { test_key: 'orthographic', item_id: 'd_ort_1', prompt: 'Tap b', response: 'd', correct: 0, response_ms: 3800, hesitation_ms: 900, error_type: 'reversal' },
      { test_key: 'orthographic', item_id: 'd_ort_2', prompt: 'Tap was', response: 'saw', correct: 0, response_ms: 4100, hesitation_ms: 1100, error_type: 'reversal' },
      { test_key: 'orthographic', item_id: 'd_ort_3', prompt: 'Right spelling: rain', response: 'rain', correct: 1, response_ms: 2500, hesitation_ms: 600, error_type: 'none' },
      { test_key: 'orthographic', item_id: 'd_ort_4', prompt: 'Right spelling: phone', response: 'phone', correct: 1, response_ms: 2700, hesitation_ms: 650, error_type: 'none' },
    ],
    ran: [
      { test_key: 'ran', item_id: 'd_ran_1', prompt: 'Colours RAN', response: 'tapped:16/16', correct: 1, response_ms: 31000, hesitation_ms: 800, error_type: 'none' },
      { test_key: 'ran', item_id: 'd_ran_2', prompt: 'Letters RAN', response: 'tapped:16/16', correct: 1, response_ms: 33000, hesitation_ms: 900, error_type: 'none' },
    ],
    passage: [
      { test_key: 'passage', item_id: 'd_pas_1', prompt: 'The Lantern Boat', response: JSON.stringify({ answer: 'A tiny paper star', wpm: 68 }), correct: 1, response_ms: 3800, hesitation_ms: 700, error_type: 'none' },
    ],
  };

  const insertTrial = db.prepare(`
    INSERT INTO screening_trials (session_id, user_id, test_key, item_id, prompt, response, correct, response_ms, hesitation_ms, error_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const [tk, list] of Object.entries(trialsByTest)) {
    for (const t of list) {
      insertTrial.run(sessId, userId, tk, t.item_id, t.prompt, t.response, t.correct, t.response_ms, t.hesitation_ms, t.error_type);
    }
    const corr = list.filter((x) => x.correct === 1).length;
    db.prepare(`
      INSERT INTO screening_scores (session_id, user_id, test_key, raw_score, accuracy, median_response_ms, n_items, completed)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `).run(sessId, userId, tk, corr, corr / list.length, list[0].response_ms, list.length);
  }

  const benchmarks = {};
  for (const r of db.prepare("SELECT * FROM screening_benchmarks WHERE age_band='7-8'").all()) {
    benchmarks[r.test_key] = r;
  }
  const result = analyzeScreening({
    ageBand: '7-8',
    trialsByTest,
    benchmarks,
    sessions: [{ mood_before: 4, energy_before: 4 }],
    questionnaireAnswers: { q_letter_sounds: 'yes', q_spelling_diff: 'sometimes' },
  });

  db.prepare(`
    INSERT INTO screening_profiles
    (user_id, version, age_band, skill_scores_json, pattern, pattern_confidence, severity_level, flags_json, evidence_json, data_quality_json, is_demo)
    VALUES (?, 1, '7-8', ?, ?, ?, ?, ?, ?, ?, 0)
  `).run(
    userId,
    JSON.stringify(result.skillScores),
    result.pattern,
    result.patternConfidence,
    result.severityLevel,
    JSON.stringify(result.flags),
    JSON.stringify({ evidence: result.evidence, severityLabel: result.severityLabel, severityExplanation: result.severityExplanation }),
    JSON.stringify(result.dataQuality)
  );

  return user;
}

if (require.main === module) {
  const db = getDb();
  const user = seedDemoStudent(db);
  console.log(`Seeded demo student: ${user.name} (id=${user.id})`);
  closeDb();
}

module.exports = { seedDemoStudent };
