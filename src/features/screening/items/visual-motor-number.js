'use strict';

/**
 * Visual-motor (dysgraphia indicator) & Number sense (dyscalculia indicator) item bank.
 * Subtypes:
 *  - copy_shape: canvas drawing (stroke time + path smoothness)
 *  - number_compare: which quantity/number is larger
 *  - number_line: place target number on 0..100 line
 *  - fact_fluency: simple arithmetic fluency
 */
const PRACTICE = [
  { id: 'vm_prac_1', subtype: 'copy_shape', target: 'O', prompt: 'Trace or draw a circle like this: O' },
  { id: 'vm_prac_2', subtype: 'number_compare', left: '4', right: '9', prompt: 'Tap the larger number.', options: ['4', '9'], answerIndex: 1 },
];

function makeBandItems(band, list) {
  return list.map((item, idx) => ({ id: `vm_${band}_${idx + 1}`, ageBand: band, ...item }));
}

const ITEMS_BY_BAND = {
  '5-6': makeBandItems('5-6', [
    { subtype: 'copy_shape', target: '△', prompt: 'Draw a triangle like this: △' },
    { subtype: 'copy_shape', target: '□', prompt: 'Draw a square like this: □' },
    { subtype: 'copy_shape', target: 'b', prompt: 'Copy the letter: b' },
    { subtype: 'number_compare', left: '3', right: '7', prompt: 'Tap the larger number.', options: ['3', '7'], answerIndex: 1 },
    { subtype: 'number_compare', left: '8', right: '5', prompt: 'Tap the larger number.', options: ['8', '5'], answerIndex: 0 },
    { subtype: 'number_compare', left: '6', right: '9', prompt: 'Tap the larger number.', options: ['6', '9'], answerIndex: 1 },
    { subtype: 'number_line', min: 0, max: 10, target: 5, tolerance: 2, prompt: 'Place 5 on the number line (0 to 10).' },
    { subtype: 'number_line', min: 0, max: 10, target: 8, tolerance: 2, prompt: 'Place 8 on the number line (0 to 10).' },
    { subtype: 'number_line', min: 0, max: 20, target: 10, tolerance: 3, prompt: 'Place 10 on the number line (0 to 20).' },
    { subtype: 'fact_fluency', prompt: '2 + 3 = ?', options: ['4', '5', '6'], answerIndex: 1 },
    { subtype: 'fact_fluency', prompt: '5 - 2 = ?', options: ['2', '3', '4'], answerIndex: 1 },
    { subtype: 'fact_fluency', prompt: '4 + 4 = ?', options: ['7', '8', '9'], answerIndex: 1 },
  ]),
  '7-8': makeBandItems('7-8', [
    { subtype: 'copy_shape', target: '◇', prompt: 'Draw a diamond like this: ◇' },
    { subtype: 'copy_shape', target: 'd', prompt: 'Copy the letter: d' },
    { subtype: 'copy_shape', target: 'S', prompt: 'Copy the letter: S' },
    { subtype: 'number_compare', left: '27', right: '72', prompt: 'Tap the larger number.', options: ['27', '72'], answerIndex: 1 },
    { subtype: 'number_compare', left: '54', right: '45', prompt: 'Tap the larger number.', options: ['54', '45'], answerIndex: 0 },
    { subtype: 'number_compare', left: '89', right: '91', prompt: 'Tap the larger number.', options: ['89', '91'], answerIndex: 1 },
    { subtype: 'number_line', min: 0, max: 100, target: 25, tolerance: 12, prompt: 'Place 25 on the number line (0 to 100).' },
    { subtype: 'number_line', min: 0, max: 100, target: 50, tolerance: 10, prompt: 'Place 50 on the number line (0 to 100).' },
    { subtype: 'number_line', min: 0, max: 100, target: 75, tolerance: 12, prompt: 'Place 75 on the number line (0 to 100).' },
    { subtype: 'fact_fluency', prompt: '7 + 6 = ?', options: ['12', '13', '14'], answerIndex: 1 },
    { subtype: 'fact_fluency', prompt: '15 - 8 = ?', options: ['6', '7', '8'], answerIndex: 1 },
    { subtype: 'fact_fluency', prompt: '3 × 4 = ?', options: ['11', '12', '14'], answerIndex: 1 },
  ]),
};

ITEMS_BY_BAND['9-10'] = makeBandItems('9-10', [
  { subtype: 'copy_shape', target: '☆', prompt: 'Draw a star or pentagon shape.' },
  { subtype: 'copy_shape', target: 'q', prompt: 'Copy the letter: q' },
  { subtype: 'copy_shape', target: 'Z', prompt: 'Copy the letter: Z' },
  { subtype: 'number_compare', left: '309', right: '390', prompt: 'Tap the larger number.', options: ['309', '390'], answerIndex: 1 },
  { subtype: 'number_compare', left: '1042', right: '1024', prompt: 'Tap the larger number.', options: ['1042', '1024'], answerIndex: 0 },
  { subtype: 'number_compare', left: '0.5', right: '0.25', prompt: 'Tap the larger number.', options: ['0.5', '0.25'], answerIndex: 0 },
  { subtype: 'number_line', min: 0, max: 100, target: 33, tolerance: 10, prompt: 'Place 33 on the number line (0 to 100).' },
  { subtype: 'number_line', min: 0, max: 100, target: 68, tolerance: 10, prompt: 'Place 68 on the number line (0 to 100).' },
  { subtype: 'number_line', min: 0, max: 1000, target: 250, tolerance: 80, prompt: 'Place 250 on the number line (0 to 1000).' },
  { subtype: 'fact_fluency', prompt: '8 × 7 = ?', options: ['54', '56', '58'], answerIndex: 1 },
  { subtype: 'fact_fluency', prompt: '72 ÷ 9 = ?', options: ['7', '8', '9'], answerIndex: 1 },
  { subtype: 'fact_fluency', prompt: '26 + 19 = ?', options: ['44', '45', '46'], answerIndex: 1 },
]);

ITEMS_BY_BAND['11-13'] = makeBandItems('11-13', ITEMS_BY_BAND['9-10'].map(({ id, ageBand, ...rest }) => rest));
ITEMS_BY_BAND['14-17'] = makeBandItems('14-17', ITEMS_BY_BAND['9-10'].map(({ id, ageBand, ...rest }) => rest));
ITEMS_BY_BAND['18+'] = makeBandItems('18+', ITEMS_BY_BAND['9-10'].map(({ id, ageBand, ...rest }) => rest));

module.exports = { PRACTICE, ITEMS_BY_BAND };
