'use strict';

/**
 * Nonword (pseudoword) reading item bank.
 * Uses Web Speech API SpeechRecognition when available, or self-check fallback.
 */
const PRACTICE = [
  { id: 'nw_prac_1', word: 'mip', phonetic: 'mip', hint: 'Sound it out: /m/ /i/ /p/' },
  { id: 'nw_prac_2', word: 'fap', phonetic: 'fap', hint: 'Sound it out: /f/ /a/ /p/' },
];

function makeBandItems(band, words) {
  return words.map((w, i) => ({
    id: `nw_${band}_${i + 1}`,
    ageBand: band,
    word: w.word,
    acceptVariants: w.accept || [w.word],
    prompt: `Read this made-up word aloud: "${w.word}"`,
  }));
}

const ITEMS_BY_BAND = {
  '5-6': makeBandItems('5-6', [
    { word: 'tib', accept: ['tib', 'tip'] },
    { word: 'zop', accept: ['zop', 'zap'] },
    { word: 'nef', accept: ['nef', 'neff'] },
    { word: 'gub', accept: ['gub', 'gab'] },
    { word: 'dax', accept: ['dax', 'dacks'] },
    { word: 'vum', accept: ['vum'] },
    { word: 'pib', accept: ['pib'] },
    { word: 'lat', accept: ['lat'] },
    { word: 'mog', accept: ['mog'] },
    { word: 'sut', accept: ['sut'] },
    { word: 'kem', accept: ['kem'] },
    { word: 'rop', accept: ['rop'] },
  ]),
  '7-8': makeBandItems('7-8', [
    { word: 'glem', accept: ['glem'] },
    { word: 'frunk', accept: ['frunk'] },
    { word: 'stib', accept: ['stib'] },
    { word: 'plod', accept: ['plod'] },
    { word: 'snab', accept: ['snab'] },
    { word: 'chot', accept: ['chot'] },
    { word: 'shup', accept: ['shup'] },
    { word: 'trisp', accept: ['trisp'] },
    { word: 'blenk', accept: ['blenk'] },
    { word: 'drim', accept: ['drim'] },
    { word: 'skelp', accept: ['skelp'] },
    { word: 'flisp', accept: ['flisp'] },
  ]),
  '9-10': makeBandItems('9-10', [
    { word: 'thrame', accept: ['thrame'] },
    { word: 'sploak', accept: ['sploak', 'sploke'] },
    { word: 'grintle', accept: ['grintle'] },
    { word: 'brastle', accept: ['brastle'] },
    { word: 'clorny', accept: ['clorny'] },
    { word: 'stramble', accept: ['stramble'] },
    { word: 'quibber', accept: ['quibber'] },
    { word: 'flounder', accept: ['flounder'] },
    { word: 'snorble', accept: ['snorble'] },
    { word: 'prelve', accept: ['prelve'] },
    { word: 'skwint', accept: ['skwint', 'squint'] },
    { word: 'drastle', accept: ['drastle'] },
  ]),
  '11-13': makeBandItems('11-13', [
    { word: 'phlebot', accept: ['phlebot', 'flebot'] },
    { word: 'stragulate', accept: ['stragulate'] },
    { word: 'chrysom', accept: ['chrysom'] },
    { word: 'glimphid', accept: ['glimphid'] },
    { word: 'prestopia', accept: ['prestopia'] },
    { word: 'blantered', accept: ['blantered'] },
    { word: 'skrimblet', accept: ['skrimblet'] },
    { word: 'twendrix', accept: ['twendrix'] },
    { word: 'vorpalish', accept: ['vorpalish'] },
    { word: 'drelmish', accept: ['drelmish'] },
    { word: 'snorplix', accept: ['snorplix'] },
    { word: 'quandrix', accept: ['quandrix'] },
  ]),
};

ITEMS_BY_BAND['14-17'] = makeBandItems('14-17', ITEMS_BY_BAND['11-13'].map((x) => ({ word: x.word, accept: x.acceptVariants })));
ITEMS_BY_BAND['18+'] = makeBandItems('18+', ITEMS_BY_BAND['11-13'].map((x) => ({ word: x.word, accept: x.acceptVariants })));

module.exports = { PRACTICE, ITEMS_BY_BAND };
