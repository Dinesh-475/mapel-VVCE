'use strict';

/**
 * Orthographic recognition & letter/word reversal item bank.
 * Covers b/d, p/q, m/w, n/u, was/saw, on/no, and "which spelling looks right" (rain/rane, phone/fone).
 */
const PRACTICE = [
  { id: 'ort_prac_1', subtype: 'reversal_letter', prompt: 'Tap the letter "b".', options: ['b', 'd', 'p'], answerIndex: 0 },
  { id: 'ort_prac_2', subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['rain', 'rane'], answerIndex: 0 },
];

function makeBandItems(band, list) {
  return list.map((item, idx) => ({ id: `ort_${band}_${idx + 1}`, ageBand: band, ...item }));
}

const CORE_REVERSALS = [
  { subtype: 'reversal_letter', prompt: 'Tap the letter "b".', options: ['d', 'b', 'p'], answerIndex: 1, reversalTarget: 'b/d' },
  { subtype: 'reversal_letter', prompt: 'Tap the letter "d".', options: ['b', 'q', 'd'], answerIndex: 2, reversalTarget: 'b/d' },
  { subtype: 'reversal_letter', prompt: 'Tap the letter "p".', options: ['q', 'p', 'b'], answerIndex: 1, reversalTarget: 'p/q' },
  { subtype: 'reversal_letter', prompt: 'Tap the letter "q".', options: ['p', 'g', 'q'], answerIndex: 2, reversalTarget: 'p/q' },
  { subtype: 'reversal_letter', prompt: 'Tap the letter "m".', options: ['w', 'n', 'm'], answerIndex: 2, reversalTarget: 'm/w' },
  { subtype: 'reversal_letter', prompt: 'Tap the letter "n".', options: ['u', 'n', 'h'], answerIndex: 1, reversalTarget: 'n/u' },
  { subtype: 'reversal_word', prompt: 'Tap the word "was".', options: ['saw', 'was', 'as'], answerIndex: 1, reversalTarget: 'was/saw' },
  { subtype: 'reversal_word', prompt: 'Tap the word "on".', options: ['no', 'on', 'of'], answerIndex: 1, reversalTarget: 'on/no' },
];

const ITEMS_BY_BAND = {
  '5-6': makeBandItems('5-6', [
    ...CORE_REVERSALS,
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['cat', 'kat'], answerIndex: 0 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['rane', 'rain'], answerIndex: 1 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['boat', 'bote'], answerIndex: 0 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['play', 'plai'], answerIndex: 0 },
  ]),
  '7-8': makeBandItems('7-8', [
    ...CORE_REVERSALS,
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['phone', 'fone'], answerIndex: 0 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['nite', 'night'], answerIndex: 1 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['friend', 'frend'], answerIndex: 0 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['sed', 'said'], answerIndex: 1 },
  ]),
  '9-10': makeBandItems('9-10', [
    ...CORE_REVERSALS,
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['laugh', 'laff'], answerIndex: 0 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['peple', 'people'], answerIndex: 1 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['because', 'becuz'], answerIndex: 0 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['wimen', 'women'], answerIndex: 1 },
  ]),
  '11-13': makeBandItems('11-13', [
    ...CORE_REVERSALS,
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['separate', 'seperate'], answerIndex: 0 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['definate', 'definite'], answerIndex: 1 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['necessary', 'neccessary'], answerIndex: 0 },
    { subtype: 'orthographic_choice', prompt: 'Which spelling looks right?', options: ['beleive', 'believe'], answerIndex: 1 },
  ]),
};

ITEMS_BY_BAND['14-17'] = makeBandItems('14-17', ITEMS_BY_BAND['11-13'].map(({ id, ageBand, ...rest }) => rest));
ITEMS_BY_BAND['18+'] = makeBandItems('18+', ITEMS_BY_BAND['11-13'].map(({ id, ageBand, ...rest }) => rest));

module.exports = { PRACTICE, ITEMS_BY_BAND };
