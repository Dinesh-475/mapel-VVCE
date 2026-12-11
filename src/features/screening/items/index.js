'use strict';

const phonological = require('./phonological');
const nonword = require('./nonword');
const ran = require('./ran');
const orthographic = require('./orthographic');
const spelling = require('./spelling');
const passage = require('./passage');
const workingMemory = require('./working-memory');
const visualMotorNumber = require('./visual-motor-number');
const { QUESTIONNAIRE_ITEMS } = require('./questionnaire');
const { generateForTest } = require('./generator');

const AGE_BANDS = ['5-6', '7-8', '9-10', '11-13', '14-17', '18+'];

// 4 streamlined clinical screening games shown on the hub
const TEST_META = [
  { key: 'phonological', title: 'Sound & Decoding', subtitle: 'CTOPP-style phoneme blending, deletion & sound play', minutes: '2–3 min', icon: 'ph ph-speaker-high', color: 'blue' },
  { key: 'orthographic', title: 'Letter & Word Spotter', subtitle: 'Hospital-standard reversal (b/d, p/q) & orthographic check', minutes: '2–3 min', icon: 'ph ph-eye', color: 'green' },
  { key: 'ran', title: 'Quick Naming (RAN)', subtitle: 'Rapid automatized naming of colours, letters, digits & objects', minutes: '2 min', icon: 'ph ph-lightning', color: 'yellow' },
  { key: 'passage', title: 'Reading & Comprehension', subtitle: 'Timed passage fluency with reading ruler & recall check', minutes: '3 min', icon: 'ph ph-book-open', color: 'purple' },
];

const ALL_TEST_META = [
  ...TEST_META,
  { key: 'nonword', title: 'Alien Words', subtitle: 'TOWRE-style nonword decoding', minutes: '2–3 min', icon: 'ph ph-planet', color: 'purple' },
  { key: 'spelling', title: 'Word Builder', subtitle: 'Regular & irregular word dictation', minutes: '3 min', icon: 'ph ph-pencil-simple', color: 'pink' },
  { key: 'working_memory', title: 'Memory Trail', subtitle: 'Digit span & sequence recall', minutes: '2–3 min', icon: 'ph ph-brain', color: 'purple' },
  { key: 'visual_motor_number', title: 'Shapes & Numbers', subtitle: 'Visual-motor copying & number sense', minutes: '2–3 min', icon: 'ph ph-shapes', color: 'green' },
];

const TEST_BANKS = {
  phonological,
  nonword,
  ran,
  orthographic,
  spelling,
  passage,
  working_memory: workingMemory,
  visual_motor_number: visualMotorNumber,
};

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Returns { practice, items } for a given testKey and ageBand,
 * avoiding items in excludeItemIds (seen within 30 days or earlier in session),
 * randomising item order, and capping at `limit` (default 5) items per round.
 */
function getTestItems(testKey, ageBand, excludeItemIds = new Set(), limit = 4) {
  const bank = TEST_BANKS[testKey];
  if (!bank) return null;
  const band = AGE_BANDS.includes(ageBand) ? ageBand : '7-8';
  const practice = (bank.PRACTICE || []).slice(0, 2);
  let rawItems;
  if (testKey === 'passage') {
    rawItems = bank.PASSAGES_BY_BAND[band] || bank.PASSAGES_BY_BAND['7-8'];
  } else {
    const curated = bank.ITEMS_BY_BAND[band] || bank.ITEMS_BY_BAND['7-8'];
    const generated = generateForTest(testKey, band);
    rawItems = [...curated, ...generated];
  }
  const fresh = rawItems.filter((item) => !excludeItemIds.has(item.id));
  const pool = fresh.length > 0 ? fresh : rawItems;
  return {
    practice,
    items: shuffle(pool).slice(0, Math.min(limit, pool.length)),
  };
}

module.exports = {
  AGE_BANDS,
  TEST_META,
  ALL_TEST_META,
  QUESTIONNAIRE_ITEMS,
  getTestItems,
  shuffle,
};
