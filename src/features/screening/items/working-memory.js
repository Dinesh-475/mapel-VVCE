'use strict';

/**
 * Working memory item bank:
 * - digit_forward (digit span forward)
 * - digit_backward (digit span backward)
 * - shape_sequence (tap order of shown shapes)
 * - word_recall (simple word-list recall)
 */
const PRACTICE = [
  { id: 'wm_prac_1', subtype: 'digit_forward', sequence: ['3', '7'], prompt: 'Remember these numbers in order: 3, 7' },
  { id: 'wm_prac_2', subtype: 'shape_sequence', sequence: ['⭐', '🔵'], choices: ['⭐', '🔵', '🔺'], prompt: 'Tap the shapes in the exact order shown.' },
];

function makeBandItems(band, list) {
  return list.map((item, idx) => ({ id: `wm_${band}_${idx + 1}`, ageBand: band, ...item }));
}

const ITEMS_BY_BAND = {
  '5-6': makeBandItems('5-6', [
    { subtype: 'digit_forward', sequence: ['2', '9'], prompt: 'Type the numbers in the same order.' },
    { subtype: 'digit_forward', sequence: ['4', '1', '6'], prompt: 'Type the numbers in the same order.' },
    { subtype: 'digit_forward', sequence: ['8', '3', '5'], prompt: 'Type the numbers in the same order.' },
    { subtype: 'digit_backward', sequence: ['3', '8'], prompt: 'Type the numbers BACKWARDS.' },
    { subtype: 'digit_backward', sequence: ['5', '2'], prompt: 'Type the numbers BACKWARDS.' },
    { subtype: 'digit_backward', sequence: ['1', '4', '7'], prompt: 'Type the numbers BACKWARDS.' },
    { subtype: 'shape_sequence', sequence: ['⭐', '🔺'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
    { subtype: 'shape_sequence', sequence: ['🔵', '🟩', '⭐'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
    { subtype: 'shape_sequence', sequence: ['🔺', '⭐', '🔵'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
    { subtype: 'word_recall', words: ['cat', 'sun'], choices: ['cat', 'sun', 'hat', 'cup'], prompt: 'Pick the words you saw.' },
    { subtype: 'word_recall', words: ['dog', 'tree', 'ball'], choices: ['dog', 'tree', 'ball', 'fish', 'moon'], prompt: 'Pick the words you saw.' },
    { subtype: 'word_recall', words: ['book', 'star', 'rain'], choices: ['book', 'star', 'rain', 'shoe', 'frog'], prompt: 'Pick the words you saw.' },
  ]),
  '7-8': makeBandItems('7-8', [
    { subtype: 'digit_forward', sequence: ['5', '2', '8'], prompt: 'Type the numbers in the same order.' },
    { subtype: 'digit_forward', sequence: ['7', '1', '4', '9'], prompt: 'Type the numbers in the same order.' },
    { subtype: 'digit_forward', sequence: ['3', '6', '2', '8'], prompt: 'Type the numbers in the same order.' },
    { subtype: 'digit_backward', sequence: ['4', '9'], prompt: 'Type the numbers BACKWARDS.' },
    { subtype: 'digit_backward', sequence: ['2', '7', '5'], prompt: 'Type the numbers BACKWARDS.' },
    { subtype: 'digit_backward', sequence: ['6', '1', '8'], prompt: 'Type the numbers BACKWARDS.' },
    { subtype: 'shape_sequence', sequence: ['⭐', '🔵', '🔺'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
    { subtype: 'shape_sequence', sequence: ['🟩', '🔺', '⭐', '🔵'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
    { subtype: 'shape_sequence', sequence: ['🔵', '⭐', '🟩', '🔺'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
    { subtype: 'word_recall', words: ['apple', 'cloud', 'river'], choices: ['apple', 'cloud', 'river', 'stone', 'lamp'], prompt: 'Pick the words you saw.' },
    { subtype: 'word_recall', words: ['train', 'leaf', 'clock', 'bird'], choices: ['train', 'leaf', 'clock', 'bird', 'desk', 'shoe'], prompt: 'Pick the words you saw.' },
    { subtype: 'word_recall', words: ['music', 'bridge', 'snow'], choices: ['music', 'bridge', 'snow', 'chair', 'boat'], prompt: 'Pick the words you saw.' },
  ]),
};

ITEMS_BY_BAND['9-10'] = makeBandItems('9-10', [
  { subtype: 'digit_forward', sequence: ['4', '8', '1', '5'], prompt: 'Type the numbers in the same order.' },
  { subtype: 'digit_forward', sequence: ['9', '2', '6', '3', '7'], prompt: 'Type the numbers in the same order.' },
  { subtype: 'digit_forward', sequence: ['3', '7', '1', '8', '4'], prompt: 'Type the numbers in the same order.' },
  { subtype: 'digit_backward', sequence: ['5', '9', '2'], prompt: 'Type the numbers BACKWARDS.' },
  { subtype: 'digit_backward', sequence: ['8', '3', '6', '1'], prompt: 'Type the numbers BACKWARDS.' },
  { subtype: 'digit_backward', sequence: ['4', '7', '2', '9'], prompt: 'Type the numbers BACKWARDS.' },
  { subtype: 'shape_sequence', sequence: ['🔺', '🟩', '🔵', '⭐'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
  { subtype: 'shape_sequence', sequence: ['⭐', '🔺', '🟩', '🔵', '⭐'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
  { subtype: 'shape_sequence', sequence: ['🔵', '🔺', '⭐', '🟩'], choices: ['⭐', '🔵', '🔺', '🟩'], prompt: 'Tap the shapes in the same order.' },
  { subtype: 'word_recall', words: ['planet', 'compass', 'lantern', 'forest'], choices: ['planet', 'compass', 'lantern', 'forest', 'anchor', 'mirror'], prompt: 'Pick the words you saw.' },
  { subtype: 'word_recall', words: ['harbor', 'silver', 'canyon', 'feather'], choices: ['harbor', 'silver', 'canyon', 'feather', 'castle', 'garden'], prompt: 'Pick the words you saw.' },
  { subtype: 'word_recall', words: ['thunder', 'ribbon', 'valley'], choices: ['thunder', 'ribbon', 'valley', 'rocket', 'pocket'], prompt: 'Pick the words you saw.' },
]);

ITEMS_BY_BAND['11-13'] = makeBandItems('11-13', ITEMS_BY_BAND['9-10'].map(({ id, ageBand, ...rest }) => rest));
ITEMS_BY_BAND['14-17'] = makeBandItems('14-17', ITEMS_BY_BAND['9-10'].map(({ id, ageBand, ...rest }) => rest));
ITEMS_BY_BAND['18+'] = makeBandItems('18+', ITEMS_BY_BAND['9-10'].map(({ id, ageBand, ...rest }) => rest));

module.exports = { PRACTICE, ITEMS_BY_BAND };
