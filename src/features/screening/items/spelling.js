'use strict';

/**
 * Spelling from dictation item bank.
 * Mixes regular (phonetic) and irregular (orthographic/surface) words.
 */
const PRACTICE = [
  { id: 'sp_prac_1', word: 'dog', isRegular: true, speech: 'Spell the word: dog. The dog wagged its tail.', prompt: 'Listen and type the word you hear.' },
  { id: 'sp_prac_2', word: 'sun', isRegular: true, speech: 'Spell the word: sun. The sun is bright.', prompt: 'Listen and type the word you hear.' },
];

function makeBandItems(band, words) {
  return words.map((w, i) => ({
    id: `sp_${band}_${i + 1}`,
    ageBand: band,
    word: w.word,
    isRegular: w.isRegular,
    phoneticVariants: w.phonetic || [],
    speech: `Spell the word: ${w.word}. ${w.sentence}`,
    prompt: 'Listen to the word and type your spelling.',
  }));
}

const ITEMS_BY_BAND = {
  '5-6': makeBandItems('5-6', [
    { word: 'cat', isRegular: true, sentence: 'The cat is sleeping.', phonetic: ['kat'] },
    { word: 'bed', isRegular: true, sentence: 'Time for bed.', phonetic: ['deb'] },
    { word: 'pig', isRegular: true, sentence: 'The pig is pink.', phonetic: [] },
    { word: 'hot', isRegular: true, sentence: 'The soup is hot.', phonetic: [] },
    { word: 'map', isRegular: true, sentence: 'Look at the map.', phonetic: [] },
    { word: 'run', isRegular: true, sentence: 'I can run fast.', phonetic: [] },
    { word: 'said', isRegular: false, sentence: 'She said hello.', phonetic: ['sed', 'sayd'] },
    { word: 'was', isRegular: false, sentence: 'It was fun.', phonetic: ['wuz', 'woz'] },
    { word: 'one', isRegular: false, sentence: 'I have one apple.', phonetic: ['wun'] },
    { word: 'two', isRegular: false, sentence: 'I have two shoes.', phonetic: ['tu', 'too'] },
    { word: 'they', isRegular: false, sentence: 'They went outside.', phonetic: ['thay', 'dhay'] },
    { word: 'come', isRegular: false, sentence: 'Please come here.', phonetic: ['kum', 'cum'] },
  ]),
  '7-8': makeBandItems('7-8', [
    { word: 'frog', isRegular: true, sentence: 'The frog jumped.', phonetic: [] },
    { word: 'plant', isRegular: true, sentence: 'Water the plant.', phonetic: [] },
    { word: 'stamp', isRegular: true, sentence: 'Put a stamp on the letter.', phonetic: [] },
    { word: 'clock', isRegular: true, sentence: 'Check the clock.', phonetic: ['klok', 'clok'] },
    { word: 'rain', isRegular: true, sentence: 'Rain fell softly.', phonetic: ['rane', 'rayn'] },
    { word: 'ship', isRegular: true, sentence: 'The ship sailed away.', phonetic: [] },
    { word: 'friend', isRegular: false, sentence: 'My friend helped me.', phonetic: ['frend'] },
    { word: 'people', isRegular: false, sentence: 'Many people cheered.', phonetic: ['peple', 'peeple', 'peepul'] },
    { word: 'night', isRegular: false, sentence: 'Stars shine at night.', phonetic: ['nite', 'niet'] },
    { word: 'could', isRegular: false, sentence: 'We could try again.', phonetic: ['kud', 'cud', 'cood'] },
    { word: 'water', isRegular: false, sentence: 'Drink some water.', phonetic: ['woter', 'watur'] },
    { word: 'laugh', isRegular: false, sentence: 'That made us laugh.', phonetic: ['laff', 'laf'] },
  ]),
  '9-10': makeBandItems('9-10', [
    { word: 'planet', isRegular: true, sentence: 'Earth is a planet.', phonetic: [] },
    { word: 'basket', isRegular: true, sentence: 'Carry the basket.', phonetic: [] },
    { word: 'thunder', isRegular: true, sentence: 'We heard thunder.', phonetic: [] },
    { word: 'stream', isRegular: true, sentence: 'The stream is clear.', phonetic: ['streem'] },
    { word: 'bright', isRegular: false, sentence: 'The light is bright.', phonetic: ['brite'] },
    { word: 'thought', isRegular: false, sentence: 'I thought about it.', phonetic: ['thot', 'thaut'] },
    { word: 'enough', isRegular: false, sentence: 'That is enough.', phonetic: ['enuf', 'enuff'] },
    { word: 'island', isRegular: false, sentence: 'We visited an island.', phonetic: ['iland', 'ieland'] },
    { word: 'women', isRegular: false, sentence: 'Two women led the team.', phonetic: ['wimen', 'wimmin'] },
    { word: 'answer', isRegular: false, sentence: 'Write your answer.', phonetic: ['anser', 'ansur'] },
    { word: 'kitchen', isRegular: true, sentence: 'Bake in the kitchen.', phonetic: ['kichen'] },
    { word: 'school', isRegular: false, sentence: 'Walk to school.', phonetic: ['skool', 'scool'] },
  ]),
  '11-13': makeBandItems('11-13', [
    { word: 'confident', isRegular: true, sentence: 'She felt confident.', phonetic: ['konfident'] },
    { word: 'fantastic', isRegular: true, sentence: 'A fantastic effort.', phonetic: [] },
    { word: 'subtract', isRegular: true, sentence: 'Subtract five from ten.', phonetic: [] },
    { word: 'umbrella', isRegular: true, sentence: 'Bring an umbrella.', phonetic: [] },
    { word: 'separate', isRegular: false, sentence: 'Keep them separate.', phonetic: ['seperate', 'seprate'] },
    { word: 'necessary', isRegular: false, sentence: 'Rest is necessary.', phonetic: ['neccessary', 'nesessary'] },
    { word: 'rhythm', isRegular: false, sentence: 'Clap to the rhythm.', phonetic: ['rithm', 'rythm'] },
    { word: 'receipt', isRegular: false, sentence: 'Keep your receipt.', phonetic: ['reseet', 'receit'] },
    { word: 'believe', isRegular: false, sentence: 'I believe you can.', phonetic: ['beleive', 'beleev'] },
    { word: 'knowledge', isRegular: false, sentence: 'Share your knowledge.', phonetic: ['nolege', 'nowlege'] },
    { word: 'mountain', isRegular: true, sentence: 'Climb the mountain.', phonetic: ['mountin'] },
    { word: 'whisper', isRegular: true, sentence: 'Speak in a whisper.', phonetic: ['wisper'] },
  ]),
};

ITEMS_BY_BAND['14-17'] = makeBandItems('14-17', ITEMS_BY_BAND['11-13'].map((x) => ({ word: x.word, isRegular: x.isRegular, sentence: x.speech.split('. ').slice(1).join('. '), phonetic: x.phoneticVariants })));
ITEMS_BY_BAND['18+'] = makeBandItems('18+', ITEMS_BY_BAND['11-13'].map((x) => ({ word: x.word, isRegular: x.isRegular, sentence: x.speech.split('. ').slice(1).join('. '), phonetic: x.phoneticVariants })));

module.exports = { PRACTICE, ITEMS_BY_BAND };
