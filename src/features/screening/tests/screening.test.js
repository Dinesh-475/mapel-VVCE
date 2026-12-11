'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');

const {
  classifySpellingError,
  computeZScore,
  computeTestMetrics,
  computeSkillScores,
  determinePattern,
  computeRelatedFlags,
  computeSeverityLevel,
  computeConfidence,
  buildAccessibilitySuggestions,
  analyzeScreening,
} = require('../analysis');
const { canAccessStudentProfile } = require('../api/routes');

const BENCHMARKS = {
  phonological: { mean: 0.78, sd: 0.14, is_placeholder: 1, cutoffs_json: '{"direction":"higher_better","mild":-0.8,"moderate":-1.5,"strong":-2.0}' },
  nonword: { mean: 0.74, sd: 0.15, is_placeholder: 1, cutoffs_json: '{"direction":"higher_better","mild":-0.8,"moderate":-1.5,"strong":-2.0}' },
  ran: { mean: 28000, sd: 6000, is_placeholder: 1, cutoffs_json: '{"direction":"lower_better","mild":-0.8,"moderate":-1.5,"strong":-2.0}' },
  orthographic: { mean: 0.77, sd: 0.14, is_placeholder: 1, cutoffs_json: '{"direction":"higher_better","mild":-0.8,"moderate":-1.5,"strong":-2.0}' },
  spelling: { mean: 0.72, sd: 0.15, is_placeholder: 1, cutoffs_json: '{"direction":"higher_better","mild":-0.8,"moderate":-1.5,"strong":-2.0}' },
  passage: { mean: 0.78, sd: 0.15, is_placeholder: 1, cutoffs_json: '{"direction":"higher_better","mild":-0.8,"moderate":-1.5,"strong":-2.0}' },
  working_memory: { mean: 0.74, sd: 0.15, is_placeholder: 1, cutoffs_json: '{"direction":"higher_better","mild":-0.8,"moderate":-1.5,"strong":-2.0}' },
  visual_motor_number: { mean: 0.78, sd: 0.14, is_placeholder: 1, cutoffs_json: '{"direction":"higher_better","mild":-0.8,"moderate":-1.5,"strong":-2.0}' },
};

function makeTrials(testKey, correctCount, totalCount, rtMs = 3000, extra = {}) {
  return Array.from({ length: totalCount }, (_, i) => ({
    test_key: testKey,
    item_id: `${testKey}_${i + 1}`,
    correct: i < correctCount ? 1 : 0,
    response_ms: rtMs,
    hesitation_ms: 600,
    error_type: i < correctCount ? 'none' : (extra.error_type || 'incorrect'),
    asr_scored: extra.asr_scored || 0,
    meta: extra.meta || null,
  }));
}

test('classifySpellingError classifies correct, reversal, omission, addition, substitution, phonetic_but_wrong, and non_phonetic', () => {
  assert.equal(classifySpellingError('friend', 'friend'), 'correct');
  assert.equal(classifySpellingError('bed', 'ded'), 'reversal');
  assert.equal(classifySpellingError('was', 'saw'), 'reversal');
  assert.equal(classifySpellingError('plant', 'plat'), 'omission');
  assert.equal(classifySpellingError('frog', 'frogg'), 'addition');
  assert.equal(classifySpellingError('cat', 'cab'), 'substitution');
  assert.equal(classifySpellingError('women', 'wimen', ['wimen']), 'phonetic_but_wrong');
  assert.equal(classifySpellingError('phone', 'fone', []), 'phonetic_but_wrong');
  assert.equal(classifySpellingError('knight', 'zqx'), 'non_phonetic');
});

test('computeZScore handles higher_better and lower_better directions', () => {
  assert.equal(computeZScore(0.92, 0.78, 0.14, 'higher_better'), 1.0);
  assert.equal(computeZScore(0.64, 0.78, 0.14, 'higher_better'), -1.0);
  assert.equal(computeZScore(34000, 28000, 6000, 'lower_better'), -1.0);
  assert.equal(computeZScore(22000, 28000, 6000, 'lower_better'), 1.0);
});

test('computeTestMetrics scores each test type accurately', () => {
  const ph = computeTestMetrics(makeTrials('phonological', 6, 8, 2500), 'phonological');
  assert.equal(ph.accuracy, 0.75);
  assert.equal(ph.medianResponseMs, 2500);

  const vmnTrials = [
    ...makeTrials('visual_motor_number', 1, 4, 4000, { meta: { subtype: 'copy_shape' } }),
    ...makeTrials('visual_motor_number', 7, 8, 2500, { meta: { subtype: 'number_compare' } }),
  ];
  const vmn = computeTestMetrics(vmnTrials, 'visual_motor_number');
  assert.equal(vmn.visualMotorAccuracy, 0.25);
  assert.equal(vmn.numberSenseAccuracy, 0.875);
});

test('determinePattern identifies phonological, surface_orthographic, rapid_naming, double_deficit, mixed, no_clear_indicators, and inconclusive', () => {
  // Inconclusive
  assert.equal(determinePattern({}, { severeInsufficientData: true }).pattern, 'inconclusive');

  // Phonological
  const phSkills = {
    phonological_awareness: { zScore: -1.6 },
    decoding: { zScore: -1.4 },
    orthographic_knowledge: { zScore: 0.1, errorCounts: {} },
    rapid_naming: { zScore: 0.2 },
    reading_fluency: { zScore: -0.4 },
  };
  const phRes = determinePattern(phSkills, {});
  assert.equal(phRes.pattern, 'phonological');
  assert.ok(phRes.evidence.length >= 2);

  // Surface / orthographic
  const surfSkills = {
    phonological_awareness: { zScore: 0.2 },
    decoding: { zScore: 0.1 },
    orthographic_knowledge: { zScore: -1.5, errorCounts: { reversal: 3 } },
    rapid_naming: { zScore: 0.0 },
    reading_fluency: { zScore: -1.2 },
  };
  assert.equal(determinePattern(surfSkills, {}).pattern, 'surface_orthographic');

  // Rapid naming
  const ranSkills = {
    phonological_awareness: { zScore: 0.3 },
    decoding: { zScore: 0.2 },
    orthographic_knowledge: { zScore: 0.1, errorCounts: {} },
    rapid_naming: { zScore: -1.7 },
    reading_fluency: { zScore: -0.3 },
  };
  assert.equal(determinePattern(ranSkills, {}).pattern, 'rapid_naming');

  // Double deficit
  const ddSkills = {
    phonological_awareness: { zScore: -1.5 },
    decoding: { zScore: -1.3 },
    orthographic_knowledge: { zScore: -0.2, errorCounts: {} },
    rapid_naming: { zScore: -1.6 },
    reading_fluency: { zScore: -1.4 },
  };
  assert.equal(determinePattern(ddSkills, {}).pattern, 'double_deficit');

  // Mixed
  const mixSkills = {
    phonological_awareness: { zScore: -1.2 },
    decoding: { zScore: -0.3 },
    orthographic_knowledge: { zScore: -1.2, errorCounts: {} },
    rapid_naming: { zScore: 0.1 },
    reading_fluency: { zScore: -1.1 },
  };
  assert.equal(determinePattern(mixSkills, {}).pattern, 'mixed');

  // No clear indicators
  const okSkills = {
    phonological_awareness: { zScore: 0.4 },
    decoding: { zScore: 0.3 },
    orthographic_knowledge: { zScore: 0.2, errorCounts: {} },
    rapid_naming: { zScore: 0.5 },
    reading_fluency: { zScore: 0.1 },
  };
  assert.equal(determinePattern(okSkills, {}).pattern, 'no_clear_indicators');
});

test('computeSeverityLevel returns levels 0 to 3 with plain explanations', () => {
  assert.equal(computeSeverityLevel({ phonological_awareness: { zScore: 0.2 } }, 'no_clear_indicators').level, 0);
  assert.equal(computeSeverityLevel({ phonological_awareness: { zScore: -1.0 }, decoding: { zScore: 0.1 } }, 'phonological').level, 1);
  assert.equal(computeSeverityLevel({ phonological_awareness: { zScore: -1.6 }, decoding: { zScore: -0.4 } }, 'phonological').level, 2);
  assert.equal(computeSeverityLevel({ phonological_awareness: { zScore: -2.2 }, decoding: { zScore: -2.1 } }, 'phonological').level, 3);
});

test('computeRelatedFlags and computeConfidence handle dysgraphia, dyscalculia, working memory, fatigue, ASR, and questionnaire', () => {
  const flags = computeRelatedFlags(
    { visual_motor: { zScore: -1.4 }, number_sense: { zScore: -1.2 }, working_memory: { zScore: -1.1 } },
    {},
    { lowMoodOrEnergy: true, highFastRandom: true }
  );
  const keys = flags.map((f) => f.key);
  assert.ok(keys.includes('possible_dysgraphia_indicators'));
  assert.ok(keys.includes('possible_dyscalculia_indicators'));
  assert.ok(keys.includes('working_memory_difficulty'));
  assert.ok(keys.includes('possible_attention_fatigue_effects'));

  const conf = computeConfidence(
    { phonological: { nItems: 10 }, nonword: { nItems: 10 }, ran: { nItems: 4 } },
    { lowMoodOrEnergy: true, highFastRandom: true, highAsrRatio: true },
    { q1: 'yes', q2: 'no', q3: 'yes', q4: 'yes', q5: 'no', q6: 'no', q7: 'no', q8: 'no' }
  );
  assert.equal(conf.confidence, 'low');
  assert.ok(conf.notes.length >= 3);
});

test('buildAccessibilitySuggestions respects doctor-locked fields', () => {
  const suggestions = buildAccessibilitySuggestions(
    'surface_orthographic',
    [{ key: 'working_memory_difficulty' }],
    { locked_by_doctor_json: '{"font_family":true}', enabled_modules_json: '{}' }
  );
  assert.equal(suggestions.font_family, undefined);
  assert.equal(suggestions.reading_ruler, 1);
  assert.equal(suggestions.overlay_tint, 'warm');
  assert.equal(JSON.parse(suggestions.enabled_modules_json).small_steps, true);
});

test('analyzeScreening end-to-end produces complete profile with disclaimer', () => {
  const result = analyzeScreening({
    ageBand: '7-8',
    trialsByTest: {
      phonological: makeTrials('phonological', 4, 10, 4200),
      nonword: makeTrials('nonword', 3, 10, 4500),
      orthographic: makeTrials('orthographic', 8, 10, 2900),
      ran: makeTrials('ran', 4, 4, 27000),
      passage: makeTrials('passage', 3, 4, 3000),
    },
    benchmarks: BENCHMARKS,
    sessions: [{ mood_before: 4, energy_before: 4 }],
    questionnaireAnswers: { q_letter_sounds: 'yes' },
  });
  assert.equal(result.pattern, 'phonological');
  assert.ok(result.severityLevel >= 2);
  assert.match(result.disclaimer, /does not replace a clinical diagnosis/i);
});

test('canAccessStudentProfile enforces student self, approved guardian, and approved doctor only', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE core_links (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      related_user_id INTEGER,
      relationship TEXT NOT NULL,
      status TEXT NOT NULL
    );
    INSERT INTO core_links (user_id, related_user_id, relationship, status) VALUES
      (10, 20, 'guardian_student', 'approved'),
      (10, 30, 'doctor_student', 'approved'),
      (10, 31, 'doctor_student', 'pending');
  `);

  assert.equal(canAccessStudentProfile(db, { id: 10, role: 'student' }, 10).ok, true);
  assert.equal(canAccessStudentProfile(db, { id: 11, role: 'student' }, 10).ok, false);
  assert.equal(canAccessStudentProfile(db, { id: 20, role: 'guardian' }, 10).ok, true);
  assert.equal(canAccessStudentProfile(db, { id: 21, role: 'guardian' }, 10).ok, false);
  assert.equal(canAccessStudentProfile(db, { id: 30, role: 'doctor' }, 10).ok, true);
  assert.equal(canAccessStudentProfile(db, { id: 31, role: 'doctor' }, 10).ok, false);
});
