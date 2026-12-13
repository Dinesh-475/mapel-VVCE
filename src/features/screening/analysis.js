'use strict';

/**
 * Pure-function Dyslexia Screening Analysis Engine.
 * Works out:
 *  (a) most likely pattern of difficulty with evidence
 *  (b) severity level (strength of indicators, 0-3) with plain explanation
 *  (c) independent related-area flags (dysgraphia, dyscalculia, working memory, attention/fatigue)
 *  (d) confidence & data quality notes
 *  (e) accessibility suggestions (never overriding locked doctor settings)
 *
 * Wording rule: always "indicators suggest" or "possible indicators", never "diagnosed" or "has dyslexia".
 */

const REVERSAL_CHAR_PAIRS = [['b', 'd'], ['p', 'q'], ['m', 'w'], ['n', 'u']];

function median(values) {
  const nums = (values || []).filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!nums.length) return null;
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 === 0 ? Math.round((nums[mid - 1] + nums[mid]) / 2) : Math.round(nums[mid]);
}

function isReversalError(target, response) {
  const t = String(target || '').trim().toLowerCase();
  const r = String(response || '').trim().toLowerCase();
  if (!t || !r || t === r) return false;
  if (t.length === r.length) {
    let diffIndices = [];
    for (let i = 0; i < t.length; i++) {
      if (t[i] !== r[i]) diffIndices.push(i);
    }
    if (diffIndices.length === 1) {
      const idx = diffIndices[0];
      for (const [a, b] of REVERSAL_CHAR_PAIRS) {
        if ((t[idx] === a && r[idx] === b) || (t[idx] === b && r[idx] === a)) return true;
      }
    }
    // Adjacent transposition or full mirror word (e.g. was/saw, on/no)
    if (t.split('').reverse().join('') === r) return true;
    if (diffIndices.length === 2 && diffIndices[1] === diffIndices[0] + 1) {
      const [i, j] = diffIndices;
      if (t[i] === r[j] && t[j] === r[i]) return true;
    }
  }
  return false;
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

function isPhoneticSkeletonMatch(target, response) {
  const norm = (s) => String(s || '').toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/gh/g, 'f')
    .replace(/kn/g, 'n')
    .replace(/wr/g, 'r')
    .replace(/qu/g, 'kw')
    .replace(/[ck]+/g, 'k')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/[aeiouy]+/g, 'a');
  const nt = norm(target);
  const nr = norm(response);
  return nt.length > 0 && nt === nr;
}

/**
 * Classify a spelling response against target word.
 * Returns: 'correct' | 'reversal' | 'omission' | 'addition' | 'substitution' | 'phonetic_but_wrong' | 'non_phonetic'
 */
function classifySpellingError(target, response, phoneticVariants = []) {
  const t = String(target || '').trim().toLowerCase();
  const r = String(response || '').trim().toLowerCase();
  if (!t) return 'none';
  if (t === r) return 'correct';
  if (!r) return 'omission';

  if (isReversalError(t, r)) return 'reversal';

  const variants = (phoneticVariants || []).map((v) => String(v).trim().toLowerCase());
  if (variants.includes(r)) return 'phonetic_but_wrong';

  const dist = levenshtein(t, r);
  if (r.length < t.length && dist === t.length - r.length) return 'omission';
  if (r.length > t.length && dist === r.length - t.length) return 'addition';
  if (r.length === t.length && dist === 1) return 'substitution';

  if (isPhoneticSkeletonMatch(t, r)) return 'phonetic_but_wrong';

  return 'non_phonetic';
}

function computeZScore(value, mean, sd, direction = 'higher_better') {
  if (value == null || !Number.isFinite(value) || !Number.isFinite(mean) || !Number.isFinite(sd) || sd <= 0) {
    return null;
  }
  const rawZ = (value - mean) / sd;
  return Number((direction === 'lower_better' ? -rawZ : rawZ).toFixed(2));
}

function computeTestMetrics(trials = [], testKey = '') {
  const nItems = trials.length;
  if (!nItems) {
    return {
      testKey,
      nItems: 0,
      rawScore: 0,
      accuracy: null,
      medianResponseMs: null,
      medianHesitationMs: null,
      errorCounts: {},
      asrRatio: 0,
      fastRandomCount: 0,
      slowCount: 0,
      irregularAccuracy: null,
      regularAccuracy: null,
      wpm: null,
      visualMotorAccuracy: null,
      numberSenseAccuracy: null,
    };
  }

  let correctCount = 0;
  let gradedCount = 0;
  const rts = [];
  const hesitations = [];
  const errorCounts = {};
  let asrCount = 0;
  let fastRandomCount = 0;
  let slowCount = 0;

  let regularTotal = 0;
  let regularCorrect = 0;
  let irregularTotal = 0;
  let irregularCorrect = 0;
  let vmTotal = 0;
  let vmCorrect = 0;
  let nsTotal = 0;
  let nsCorrect = 0;
  const wpms = [];
  const motionIndices = [];
  let attentionShifts = 0;

  for (const t of trials) {
    if (t.correct !== null && t.correct !== undefined) {
      gradedCount++;
      if (Number(t.correct) === 1 || t.correct === true) correctCount++;
    }
    if (typeof t.response_ms === 'number' && Number.isFinite(t.response_ms)) {
      rts.push(t.response_ms);
      if (t.response_ms > 0 && t.response_ms < 400 && testKey !== 'ran') fastRandomCount++;
      if (t.response_ms > 15000) slowCount++;
    }
    if (typeof t.hesitation_ms === 'number' && Number.isFinite(t.hesitation_ms)) {
      hesitations.push(t.hesitation_ms);
    }
    if (t.asr_scored) asrCount++;
    const err = t.error_type || 'none';
    if (err !== 'none' && err !== 'correct') {
      errorCounts[err] = (errorCounts[err] || 0) + 1;
    }

    // Parse optional JSON meta in prompt/response if structured
    let meta = t.meta || null;
    if (!meta && typeof t.response === 'string' && t.response.startsWith('{')) {
      try { meta = JSON.parse(t.response); } catch (_) {}
    }

    if (testKey === 'spelling') {
      const isReg = meta?.isRegular ?? (t.prompt?.includes('[regular]') ? true : t.prompt?.includes('[irregular]') ? false : null);
      if (isReg === true) {
        regularTotal++;
        if (Number(t.correct) === 1 || t.correct === true) regularCorrect++;
      } else if (isReg === false) {
        irregularTotal++;
        if (Number(t.correct) === 1 || t.correct === true) irregularCorrect++;
      }
    }

    if (testKey === 'passage' && meta && typeof meta.wpm === 'number' && Number.isFinite(meta.wpm)) {
      wpms.push(meta.wpm);
    }

    if (meta?.camera) {
      if (typeof meta.camera.motionIndex === 'number' && Number.isFinite(meta.camera.motionIndex)) {
        motionIndices.push(meta.camera.motionIndex);
      }
      if (typeof meta.camera.attentionShifts === 'number' && Number.isFinite(meta.camera.attentionShifts)) {
        attentionShifts += meta.camera.attentionShifts;
      }
    }

    if (testKey === 'visual_motor_number') {
      const subtype = meta?.subtype || (String(t.item_id).includes('copy') || String(t.prompt).toLowerCase().includes('draw') || String(t.prompt).toLowerCase().includes('copy') ? 'copy_shape' : 'number');
      if (subtype === 'copy_shape') {
        vmTotal++;
        if (Number(t.correct) === 1 || t.correct === true) vmCorrect++;
      } else {
        nsTotal++;
        if (Number(t.correct) === 1 || t.correct === true) nsCorrect++;
      }
    }
  }

  const accuracy = gradedCount > 0 ? Number((correctCount / gradedCount).toFixed(3)) : null;
  const medRt = median(rts);
  const medHes = median(hesitations);
  const regularAccuracy = regularTotal > 0 ? Number((regularCorrect / regularTotal).toFixed(3)) : null;
  const irregularAccuracy = irregularTotal > 0 ? Number((irregularCorrect / irregularTotal).toFixed(3)) : null;
  return {
    testKey,
    nItems,
    rawScore: correctCount,
    accuracy,
    medianResponseMs: medRt,
    medianHesitationMs: medHes,
    hesitationRatio: medRt && medHes ? Number((medHes / medRt).toFixed(2)) : null,
    reversalRate: Number(((errorCounts.reversal || 0) / nItems).toFixed(2)),
    errorCounts,
    asrRatio: Number((asrCount / nItems).toFixed(2)),
    fastRandomCount,
    slowCount,
    regularAccuracy,
    irregularAccuracy,
    regularVsIrregularGap: regularAccuracy != null && irregularAccuracy != null ? Number((regularAccuracy - irregularAccuracy).toFixed(3)) : null,
    wpm: wpms.length ? median(wpms) : null,
    visualMotorAccuracy: vmTotal > 0 ? Number((vmCorrect / vmTotal).toFixed(3)) : null,
    numberSenseAccuracy: nsTotal > 0 ? Number((nsCorrect / nsTotal).toFixed(3)) : null,
    cameraMetrics: motionIndices.length ? {
      avgMotionIndex: Number((motionIndices.reduce((a, b) => a + b, 0) / motionIndices.length).toFixed(2)),
      attentionShifts,
      cameraTrials: motionIndices.length,
    } : null,
  };
}

function computeSkillScores(testMetricsMap = {}, benchmarksMap = {}) {
  const getBench = (key) => benchmarksMap[key] || null;
  const parseCutoffs = (b) => {
    if (!b) return { direction: 'higher_better', mild: -0.8, moderate: -1.5, strong: -2.0 };
    if (typeof b.cutoffs === 'object' && b.cutoffs) return b.cutoffs;
    try { return JSON.parse(b.cutoffs_json || '{}'); } catch (_) { return { direction: 'higher_better' }; }
  };

  const skills = {};

  const addSkill = (skillKey, label, testKey, valueOverride = null, benchOverride = null) => {
    const m = testMetricsMap[testKey];
    const b = benchOverride || getBench(testKey);
    const cutoffs = parseCutoffs(b);
    const value = valueOverride !== null ? valueOverride : (cutoffs.direction === 'lower_better' ? m?.medianResponseMs : m?.accuracy);
    const z = b && value != null ? computeZScore(value, b.mean, b.sd, cutoffs.direction || 'higher_better') : null;
    skills[skillKey] = {
      label,
      testKey,
      value: value ?? null,
      zScore: z,
      nItems: m?.nItems || 0,
      medianResponseMs: m?.medianResponseMs ?? null,
      errorCounts: m?.errorCounts || {},
      isPlaceholderBenchmark: b ? Boolean(b.is_placeholder ?? 1) : true,
    };
  };

  addSkill('phonological_awareness', 'Phonological Awareness', 'phonological');
  addSkill('decoding', 'Nonword Decoding', 'nonword');

  // Orthographic/surface knowledge blends orthographic test + irregular spelling if available
  const ortM = testMetricsMap.orthographic;
  const spM = testMetricsMap.spelling;
  let ortValue = ortM?.accuracy ?? null;
  if (ortValue != null && spM?.irregularAccuracy != null) {
    ortValue = Number(((ortValue + spM.irregularAccuracy) / 2).toFixed(3));
  } else if (ortValue == null && spM?.irregularAccuracy != null) {
    ortValue = spM.irregularAccuracy;
  }
  addSkill('orthographic_knowledge', 'Orthographic & Surface Knowledge', 'orthographic', ortValue);

  addSkill('rapid_naming', 'Rapid Automatized Naming', 'ran');
  addSkill('reading_fluency', 'Reading Fluency & Comprehension', 'passage');
  addSkill('working_memory', 'Working Memory', 'working_memory');

  const vmn = testMetricsMap.visual_motor_number;
  addSkill('visual_motor', 'Visual-Motor Copying', 'visual_motor_number', vmn?.visualMotorAccuracy ?? null);
  addSkill('number_sense', 'Number Sense & Fact Fluency', 'visual_motor_number', vmn?.numberSenseAccuracy ?? null);

  return skills;
}

const LOW_Z = -0.8;

function determinePattern(skillScores = {}, dataQuality = {}) {
  const coreKeys = ['phonological_awareness', 'decoding', 'orthographic_knowledge', 'rapid_naming', 'reading_fluency'];
  const completedCore = coreKeys.filter((k) => skillScores[k]?.zScore != null);

  if (completedCore.length < 2 || dataQuality.severeInsufficientData) {
    return {
      pattern: 'inconclusive',
      evidence: ['Not enough completed core activities or data quality was too low to identify a clear pattern.'],
    };
  }

  const zPh = skillScores.phonological_awareness?.zScore;
  const zDec = skillScores.decoding?.zScore;
  const zOrt = skillScores.orthographic_knowledge?.zScore;
  const zRan = skillScores.rapid_naming?.zScore;
  const zFlu = skillScores.reading_fluency?.zScore;

  const phLow = (zPh != null && zPh <= LOW_Z) || (zDec != null && zDec <= LOW_Z);
  const phBothLow = (zPh != null && zPh <= LOW_Z) && (zDec == null || zDec <= LOW_Z);
  const ranLow = zRan != null && zRan <= LOW_Z;
  const ortLow = zOrt != null && zOrt <= LOW_Z;
  const fluLow = zFlu != null && zFlu <= LOW_Z;

  const reversals = (skillScores.orthographic_knowledge?.errorCounts?.reversal || 0);
  const evidence = [];

  if (phBothLow && ranLow) {
    evidence.push(`Phonological awareness z=${zPh}${zDec != null ? `, nonword decoding z=${zDec}` : ''} and rapid naming z=${zRan} all fell below expected range.`);
    return { pattern: 'double_deficit', evidence };
  }

  if (phLow && (zOrt == null || zOrt > LOW_Z)) {
    if (zPh != null && zPh <= LOW_Z) evidence.push(`Phonological awareness indicators below benchmark (z=${zPh}).`);
    if (zDec != null && zDec <= LOW_Z) evidence.push(`Nonword decoding accuracy below benchmark (z=${zDec}).`);
    if (zOrt != null) evidence.push(`Orthographic / irregular word recognition remained comparatively stronger (z=${zOrt}).`);
    return { pattern: 'phonological', evidence };
  }

  if ((ortLow || reversals >= 2) && (zPh == null || zPh > LOW_Z) && (zDec == null || zDec > LOW_Z)) {
    if (ortLow) evidence.push(`Orthographic / irregular word knowledge fell below benchmark (z=${zOrt}).`);
    if (reversals >= 2) evidence.push(`Observed ${reversals} letter/word reversal errors.`);
    if (fluLow) evidence.push(`Reading fluency was slower or less accurate (z=${zFlu}).`);
    if (zPh != null) evidence.push(`Phonological awareness remained within expected range (z=${zPh}).`);
    return { pattern: 'surface_orthographic', evidence };
  }

  if (ranLow && (zPh == null || zPh > LOW_Z) && !ortLow) {
    evidence.push(`Rapid automatized naming speed was slower than expected (z=${zRan}), while phonological awareness remained intact (z=${zPh ?? 'n/a'}).`);
    return { pattern: 'rapid_naming', evidence };
  }

  const lowCount = [phLow, ortLow, ranLow, fluLow].filter(Boolean).length;
  if (lowCount >= 2) {
    if (phLow) evidence.push(`Phonological/decoding z-scores below expected range (PA=${zPh ?? 'n/a'}, Dec=${zDec ?? 'n/a'}).`);
    if (ortLow) evidence.push(`Orthographic knowledge below expected range (z=${zOrt}).`);
    if (ranLow) evidence.push(`Rapid naming below expected range (z=${zRan}).`);
    if (fluLow) evidence.push(`Reading fluency below expected range (z=${zFlu}).`);
    return { pattern: 'mixed', evidence };
  }

  evidence.push('All completed core literacy skill areas fell within the expected benchmark range.');
  return { pattern: 'no_clear_indicators', evidence };
}

function computeRelatedFlags(skillScores = {}, testMetricsMap = {}, dataQuality = {}) {
  const flags = [];

  const vmZ = skillScores.visual_motor?.zScore;
  const spErrors = testMetricsMap.spelling?.errorCounts || {};
  if ((vmZ != null && vmZ <= -0.8) || (spErrors.omission || 0) + (spErrors.reversal || 0) >= 4) {
    flags.push({
      key: 'possible_dysgraphia_indicators',
      label: 'Possible dysgraphia indicators',
      reason: vmZ != null && vmZ <= -0.8
        ? `Visual-motor copying score was below benchmark (z=${vmZ}).`
        : 'Elevated spelling omissions/reversals suggest checking handwriting and motor-orthographic support.',
    });
  }

  const nsZ = skillScores.number_sense?.zScore;
  if (nsZ != null && nsZ <= -0.8) {
    flags.push({
      key: 'possible_dyscalculia_indicators',
      label: 'Possible dyscalculia indicators',
      reason: `Number comparison, number-line estimation, or fact fluency fell below benchmark (z=${nsZ}).`,
    });
  }

  const wmZ = skillScores.working_memory?.zScore;
  if (wmZ != null && wmZ <= -0.8) {
    flags.push({
      key: 'working_memory_difficulty',
      label: 'Possible working-memory difficulty',
      reason: `Digit/shape/word sequence recall fell below benchmark (z=${wmZ}).`,
    });
  }

  if (dataQuality.lowMoodOrEnergy || dataQuality.highFastRandom || dataQuality.highSlowResponses) {
    const parts = [];
    if (dataQuality.lowMoodOrEnergy) parts.push('low mood/energy reported before session');
    if (dataQuality.highFastRandom) parts.push('several very fast (<400ms) responses');
    if (dataQuality.highSlowResponses) parts.push('repeated slow responses (>15s)');
    flags.push({
      key: 'possible_attention_fatigue_effects',
      label: 'Possible attention or fatigue effects',
      reason: `Session observations included ${parts.join('; ')}.`,
    });
  }

  return flags;
}

function computeSeverityLevel(skillScores = {}, pattern = 'no_clear_indicators', cutoffs = { mild: -0.8, moderate: -1.5, strong: -2.0 }) {
  if (pattern === 'inconclusive') {
    return {
      level: 0,
      label: 'Inconclusive — recommend professional assessment or re-screening',
      explanation: 'There was not enough consistent data to estimate indicator strength.',
    };
  }
  const coreKeys = ['phonological_awareness', 'decoding', 'orthographic_knowledge', 'rapid_naming', 'reading_fluency'];
  const zs = coreKeys.map((k) => skillScores[k]?.zScore).filter((z) => z != null);
  const belowMild = zs.filter((z) => z <= cutoffs.mild).length;
  const belowModerate = zs.filter((z) => z <= cutoffs.moderate).length;
  const belowStrong = zs.filter((z) => z <= cutoffs.strong).length;

  if (belowStrong >= 2 || (belowStrong >= 1 && belowModerate >= 2) || belowModerate >= 3) {
    return {
      level: 3,
      label: 'Strong indicators',
      explanation: `${belowModerate} core skill area(s) fell well below placeholder benchmarks (including ${belowStrong} at or below z=${cutoffs.strong}). Recommend professional assessment.`,
    };
  }
  if (belowModerate >= 1 || belowMild >= 3) {
    return {
      level: 2,
      label: 'Moderate indicators',
      explanation: `${belowMild} core skill area(s) fell below placeholder benchmarks (${belowModerate} at or below z=${cutoffs.moderate}). Recommend professional assessment.`,
    };
  }
  if (belowMild >= 1) {
    return {
      level: 1,
      label: 'Mild indicators',
      explanation: `${belowMild} core skill area fell mildly below placeholder benchmarks (z <= ${cutoffs.mild}).`,
    };
  }
  return {
    level: 0,
    label: 'No clear indicators',
    explanation: 'Core literacy indicators were within the expected placeholder benchmark range.',
  };
}

function computeConfidence(testMetricsMap = {}, dataQuality = {}, questionnaireAnswers = {}) {
  const completedTests = Object.values(testMetricsMap).filter((m) => m && m.nItems >= 4).length;
  let score = 0;
  const notes = [];

  if (completedTests >= 6) score += 2;
  else if (completedTests >= 3) score += 1;
  else notes.push(`Only ${completedTests} of 8 activities have sufficient trials.`);

  if (dataQuality.lowMoodOrEnergy) {
    score -= 1;
    notes.push('Low mood or energy was reported before one or more sessions.');
  }
  if (dataQuality.highFastRandom) {
    score -= 1;
    notes.push('Multiple very fast responses (<400ms) may reflect guessing.');
  }
  if (dataQuality.highAsrRatio) {
    score -= 1;
    notes.push('Nonword reading relied heavily on automated speech recognition (lower confidence).');
  }

  // Questionnaire adds supporting context & adjusts confidence slightly when consistent
  const qValues = Object.values(questionnaireAnswers || {});
  const qYesCount = qValues.filter((v) => v === 'yes' || v === 'sometimes').length;
  if (qValues.length >= 8) {
    notes.push(`Background questionnaire completed (${qYesCount} items marked yes/sometimes as supporting context).`);
  }

  const level = score >= 2 ? 'high' : score >= 1 ? 'medium' : 'low';
  return { confidence: level, notes };
}

function buildRecommendedExercises(pattern, flags = []) {
  const recs = [];
  if (pattern === 'phonological' || pattern === 'double_deficit' || pattern === 'mixed') {
    recs.push({ title: 'Phonics Learning', route: '/phonics', reason: 'Practise phoneme blending, segmentation, and sound-letter mapping.' });
    recs.push({ title: 'Audio Learning', route: '/audio', reason: 'Strengthen auditory processing and listening comprehension.' });
  }
  if (pattern === 'surface_orthographic' || pattern === 'mixed') {
    recs.push({ title: 'Reading Assistant', route: '/read', reason: 'Read with OpenDyslexic font, wider spacing, and a reading ruler.' });
    recs.push({ title: 'Visual Story Mode', route: '/story', reason: 'Build whole-word recognition with visual context.' });
  }
  if (pattern === 'rapid_naming' || pattern === 'double_deficit') {
    recs.push({ title: 'Learning Games', route: '/games', reason: 'Improve visual naming fluency and recall in calm game worlds.' });
  }
  if (flags.some((f) => f.key === 'working_memory_difficulty')) {
    recs.push({ title: 'Mind Mapping', route: '/mindmap', reason: 'Organize ideas visually to reduce working-memory load.' });
  }
  if (flags.some((f) => f.key === 'possible_dysgraphia_indicators')) {
    recs.push({ title: 'Writing Helper', route: '/write', reason: 'Practise guided writing with speech-to-text and spell support.' });
  }
  if (!recs.length) {
    recs.push({ title: 'Reading Assistant', route: '/read', reason: 'Continue building reading confidence at your own pace.' });
    recs.push({ title: 'Learning Games', route: '/games', reason: 'Keep skills sharp with fun, low-pressure games.' });
  }
  return recs;
}

function buildAccessibilitySuggestions(pattern, flags = [], currentProfile = {}) {
  let locks = {};
  try {
    locks = typeof currentProfile.locked_by_doctor_json === 'string'
      ? JSON.parse(currentProfile.locked_by_doctor_json || '{}')
      : (currentProfile.locked_by_doctor || {});
  } catch (_) {}

  let modules = {};
  try {
    modules = typeof currentProfile.enabled_modules_json === 'string'
      ? JSON.parse(currentProfile.enabled_modules_json || '{}')
      : (currentProfile.enabled_modules || {});
  } catch (_) {}

  const suggestions = {};
  const nextModules = { ...modules };

  if (pattern === 'phonological' || pattern === 'double_deficit' || pattern === 'mixed') {
    if (!locks.tts_highlight) suggestions.tts_highlight = 1;
    nextModules.audio = true;
  }
  if (pattern === 'surface_orthographic' || pattern === 'mixed') {
    if (!locks.font_family) suggestions.font_family = 'OpenDyslexic';
    if (!locks.letter_spacing) suggestions.letter_spacing = 0.08;
    if (!locks.overlay_tint) suggestions.overlay_tint = 'warm';
    if (!locks.reading_ruler) suggestions.reading_ruler = 1;
  }
  if (pattern === 'rapid_naming' || pattern === 'double_deficit') {
    nextModules.untimed = true;
  }
  if (flags.some((f) => f.key === 'working_memory_difficulty')) {
    nextModules.small_steps = true;
  }
  if (flags.some((f) => f.key === 'possible_dysgraphia_indicators')) {
    nextModules.speech_to_text = true;
  }

  if (!locks.enabled_modules_json) {
    nextModules.suggested_by_screening = true;
    suggestions.enabled_modules_json = JSON.stringify(nextModules);
  }
  return suggestions;
}

function analyzeScreening({
  ageBand = '7-8',
  trialsByTest = {},
  benchmarks = {},
  sessions = [],
  questionnaireAnswers = {},
}) {
  const testMetricsMap = {};
  let totalFastRandom = 0;
  let totalSlow = 0;
  let totalTrials = 0;
  let maxAsrRatio = 0;
  let totalAttentionShifts = 0;
  let cameraTrials = 0;

  for (const [testKey, trials] of Object.entries(trialsByTest)) {
    const m = computeTestMetrics(trials, testKey);
    testMetricsMap[testKey] = m;
    totalFastRandom += m.fastRandomCount;
    totalSlow += m.slowCount;
    totalTrials += m.nItems;
    if (m.asrRatio > maxAsrRatio) maxAsrRatio = m.asrRatio;
    if (m.cameraMetrics) {
      totalAttentionShifts += m.cameraMetrics.attentionShifts;
      cameraTrials += m.cameraMetrics.cameraTrials;
    }
  }

  const lowMoodOrEnergy = sessions.some((s) => (s.mood_before != null && s.mood_before <= 2) || (s.energy_before != null && s.energy_before <= 2));
  const dataQuality = {
    totalTrials,
    completedTests: Object.values(testMetricsMap).filter((m) => m.nItems >= 2).length,
    lowMoodOrEnergy,
    highFastRandom: totalTrials > 0 && totalFastRandom / totalTrials >= 0.2,
    highSlowResponses: totalTrials > 0 && totalSlow / totalTrials >= 0.25,
    highAsrRatio: maxAsrRatio >= 0.5,
    cameraUsed: cameraTrials > 0,
    totalAttentionShifts,
    severeInsufficientData: totalTrials < 4,
    usesPlaceholderBenchmarks: Object.values(benchmarks).length === 0 || Object.values(benchmarks).some((b) => Boolean(b.is_placeholder ?? 1)),
  };

  const skillScores = computeSkillScores(testMetricsMap, benchmarks);
  const { pattern, evidence } = determinePattern(skillScores, dataQuality);
  const flags = computeRelatedFlags(skillScores, testMetricsMap, dataQuality);
  const severity = computeSeverityLevel(skillScores, pattern);
  const { confidence, notes } = computeConfidence(testMetricsMap, dataQuality, questionnaireAnswers);

  return {
    ageBand,
    skillScores,
    testMetrics: testMetricsMap,
    pattern,
    patternConfidence: confidence,
    severityLevel: severity.level,
    severityLabel: severity.label,
    severityExplanation: severity.explanation,
    flags,
    evidence,
    recommendedExercises: buildRecommendedExercises(pattern, flags),
    dataQuality: { ...dataQuality, notes },
    disclaimer: 'This is a screening tool. It does not replace a clinical diagnosis. Please share results with a qualified professional.',
  };
}

module.exports = {
  median,
  classifySpellingError,
  computeZScore,
  computeTestMetrics,
  computeSkillScores,
  determinePattern,
  computeRelatedFlags,
  computeSeverityLevel,
  computeConfidence,
  buildRecommendedExercises,
  buildAccessibilitySuggestions,
  analyzeScreening,
};
