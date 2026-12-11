'use strict';

/**
 * Rapid Automatized Naming (RAN) item bank.
 * Grids of colours, letters, digits, and objects.
 * Calm speed game with no pressure messaging.
 */
const PRACTICE = [
  { id: 'ran_prac_1', kind: 'colours', grid: ['red', 'blue', 'green', 'yellow', 'blue', 'red'], prompt: 'Tap each colour name as you say it aloud (practice).' },
  { id: 'ran_prac_2', kind: 'digits', grid: ['2', '5', '7', '2', '7', '5'], prompt: 'Tap each number as you say it aloud (practice).' },
];

const RAN_SETS = [
  { id: 'ran_colours_1', kind: 'colours', prompt: 'Colours — say each colour from left to right and tap "Done" when finished.', grid: ['red', 'blue', 'green', 'yellow', 'blue', 'yellow', 'red', 'green', 'green', 'red', 'yellow', 'blue', 'yellow', 'green', 'blue', 'red'] },
  { id: 'ran_letters_1', kind: 'letters', prompt: 'Letters — name each letter from left to right and tap "Done".', grid: ['a', 's', 'd', 'o', 'p', 'o', 'a', 'p', 's', 'd', 'd', 'o', 's', 'a', 'p', 'a'] },
  { id: 'ran_digits_1', kind: 'digits', prompt: 'Numbers — name each number from left to right and tap "Done".', grid: ['2', '4', '6', '7', '9', '6', '2', '9', '4', '7', '7', '9', '2', '6', '4', '2'] },
  { id: 'ran_objects_1', kind: 'objects', prompt: 'Objects — name each picture from left to right and tap "Done".', grid: ['🍎', '⭐', '🚗', '🐶', '⭐', '🐶', '🍎', '🚗', '🚗', '🍎', '🐶', '⭐', '🐶', '🚗', '⭐', '🍎'] },
];

function getRanItems(band) {
  // Repeat/expand sets so every band has at least 4 RAN grids (covering all 4 types)
  return RAN_SETS.map((s) => ({ ...s, id: `${s.id}_${band}`, ageBand: band }));
}

const ITEMS_BY_BAND = {
  '5-6': getRanItems('5-6'),
  '7-8': getRanItems('7-8'),
  '9-10': getRanItems('9-10'),
  '11-13': getRanItems('11-13'),
  '14-17': getRanItems('14-17'),
  '18+': getRanItems('18+'),
};

module.exports = { PRACTICE, ITEMS_BY_BAND };
