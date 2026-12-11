'use strict';

/**
 * Dev-only seed script: generates clearly labelled DEMO screening sessions and profiles
 * for each pattern (`is_demo = 1`). Never visible on real accounts.
 */
const { getDb, closeDb } = require('../src/core/db-client');
const { analyzeScreening } = require('../src/features/screening/analysis');

const DEMO_PATTERNS = [
  { key: 'phonological', email: 'demo-phonological@maple.local', name: 'DEMO Phonological', ph: [3, 10], nw: [3, 10], ort: [9, 10], ranMs: 26000 },
  { key: 'surface_orthographic', email: 'demo-surface@maple.local', name: 'DEMO Surface', ph: [9, 10], nw: [9, 10], ort: [3, 10], ranMs: 27000 },
  { key: 'rapid_naming', email: 'demo-ran@maple.local', name: 'DEMO Rapid Naming', ph: [9, 10], nw: [9, 10], ort: [9, 10], ranMs: 42000 },
  { key: 'double_deficit', email: 'demo-double@maple.local', name: 'DEMO Double Deficit', ph: [3, 10], nw: [3, 10], ort: [8, 10], ranMs: 41000 },
  { key: 'mixed', email: 'demo-mixed@maple.local', name: 'DEMO Mixed', ph: [4, 10], nw: [7, 10], ort: [4, 10], ranMs: 28000 },
  { key: 'no_clear_indicators', email: 'demo-typical@maple.local', name: 'DEMO No Clear Indicators', ph: [9, 10], nw: [9, 10], ort: [9, 10], ranMs: 25000 },
  { key: 'inconclusive', email: 'demo-inconclusive@maple.local', name: 'DEMO Inconclusive', ph: [2, 3], nw: [0, 0], ort: [0, 0], ranMs: 0 },
];

function makeTrials(testKey, correctCount, totalCount, rtMs = 3000) {
  return Array.from({ length: totalCount }, (_, i) => ({
    test_key: testKey,
    item_id: `demo_${testKey}_${i + 1}`,
    correct: i < correctCount ? 1 : 0,
    response_ms: rtMs,
    hesitation_ms: 500,
    error_type: i < correctCount ? 'none' : 'incorrect',
    asr_scored: 0,
  }));
}

function run() {
  const db = getDb();
  const benchmarks = {};
  for (const r of db.prepare("SELECT * FROM screening_benchmarks WHERE age_band='7-8'").all()) {
    benchmarks[r.test_key] = r;
  }

  for (const d of DEMO_PATTERNS) {
    let user = db.prepare('SELECT id FROM core_users WHERE email=?').get(d.email);
    if (!user) {
      const info = db.prepare("INSERT INTO core_users (name, email, role) VALUES (?, ?, 'student')").run(d.name, d.email);
      user = { id: Number(info.lastInsertRowid) };
    }

    // Clear previous demo rows for this demo user
    db.prepare('DELETE FROM screening_sessions WHERE user_id=? AND is_demo=1').run(user.id);
    db.prepare('DELETE FROM screening_profiles WHERE user_id=? AND is_demo=1').run(user.id);

    const sessInfo = db.prepare(
      "INSERT INTO screening_sessions (user_id, age_band, status, mood_before, energy_before, notes, is_demo) VALUES (?, '7-8', 'completed', 4, 4, 'DEMO SEED', 1)"
    ).run(user.id);
    const sessionId = Number(sessInfo.lastInsertRowid);

    const trialsByTest = {};
    if (d.ph[1] > 0) trialsByTest.phonological = makeTrials('phonological', d.ph[0], d.ph[1], 3200);
    if (d.nw[1] > 0) trialsByTest.nonword = makeTrials('nonword', d.nw[0], d.nw[1], 3500);
    if (d.ort[1] > 0) trialsByTest.orthographic = makeTrials('orthographic', d.ort[0], d.ort[1], 3000);
    if (d.ranMs > 0) trialsByTest.ran = makeTrials('ran', 4, 4, d.ranMs);

    for (const [testKey, list] of Object.entries(trialsByTest)) {
      for (const t of list) {
        db.prepare(
          'INSERT INTO screening_trials (session_id, user_id, test_key, item_id, prompt, response, correct, response_ms, hesitation_ms, error_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(sessionId, user.id, testKey, t.item_id, 'DEMO', 'demo', t.correct, t.response_ms, t.hesitation_ms, t.error_type);
      }
    }

    const result = analyzeScreening({
      ageBand: '7-8',
      trialsByTest,
      benchmarks,
      sessions: [{ mood_before: 4, energy_before: 4 }],
      questionnaireAnswers: {},
    });

    db.prepare(`
      INSERT INTO screening_profiles
      (user_id, version, age_band, skill_scores_json, pattern, pattern_confidence, severity_level, flags_json, evidence_json, data_quality_json, is_demo)
      VALUES (?, 1, '7-8', ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      user.id,
      JSON.stringify(result.skillScores),
      result.pattern,
      result.patternConfidence,
      result.severityLevel,
      JSON.stringify(result.flags),
      JSON.stringify({ evidence: result.evidence, severityLabel: result.severityLabel, severityExplanation: result.severityExplanation }),
      JSON.stringify(result.dataQuality)
    );
    console.log(`Seeded DEMO profile: ${d.name} -> pattern=${result.pattern}, severity=${result.severityLevel}`);
  }

  closeDb();
}

run();
