'use strict';

/**
 * Phonological awareness item bank (editable by professionals).
 * Subtypes: rhyme, syllable, first_sound, last_sound, deletion, blending.
 * Uses speechSynthesis for audio prompts + replay button.
 */
const PRACTICE = [
  { id: 'ph_prac_1', subtype: 'rhyme', speech: 'Which word rhymes with cat?', prompt: 'Listen and pick the word that rhymes with "cat".', options: ['hat', 'dog', 'sun'], answerIndex: 0 },
  { id: 'ph_prac_2', subtype: 'first_sound', speech: 'What is the first sound in sun?', prompt: 'Listen and pick the first sound in "sun".', options: ['/s/', '/m/', '/b/'], answerIndex: 0 },
];

function makeBandItems(band, list) {
  return list.map((item, idx) => ({ id: `ph_${band}_${idx + 1}`, ageBand: band, ...item }));
}

const ITEMS_BY_BAND = {
  '5-6': makeBandItems('5-6', [
    { subtype: 'rhyme', speech: 'Which word rhymes with bat?', prompt: 'Pick the word that rhymes with "bat".', options: ['mat', 'cup', 'fish'], answerIndex: 0 },
    { subtype: 'rhyme', speech: 'Which word rhymes with log?', prompt: 'Pick the word that rhymes with "log".', options: ['pen', 'frog', 'star'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many beats or syllables are in apple?', prompt: 'How many syllables are in "apple"?', options: ['1', '2', '3'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many beats or syllables are in elephant?', prompt: 'How many syllables are in "elephant"?', options: ['2', '3', '4'], answerIndex: 1 },
    { subtype: 'first_sound', speech: 'What is the first sound in ball?', prompt: 'Pick the first sound in "ball".', options: ['/b/', '/d/', '/t/'], answerIndex: 0 },
    { subtype: 'first_sound', speech: 'What is the first sound in moon?', prompt: 'Pick the first sound in "moon".', options: ['/n/', '/m/', '/s/'], answerIndex: 1 },
    { subtype: 'last_sound', speech: 'What is the last sound in dog?', prompt: 'Pick the last sound in "dog".', options: ['/d/', '/g/', '/k/'], answerIndex: 1 },
    { subtype: 'last_sound', speech: 'What is the last sound in hat?', prompt: 'Pick the last sound in "hat".', options: ['/t/', '/p/', '/h/'], answerIndex: 0 },
    { subtype: 'deletion', speech: 'Say cowboy without cow.', prompt: 'If you say "cowboy" without "cow", what is left?', options: ['boy', 'cow', 'toy'], answerIndex: 0 },
    { subtype: 'deletion', speech: 'Say cat without the kuh sound.', prompt: 'Say "cat" without the /k/ sound.', options: ['at', 'mat', 'car'], answerIndex: 0 },
    { subtype: 'blending', speech: 'Put these sounds together: mmm, aaa, ppp.', prompt: 'Blend the sounds /m/ /a/ /p/.', options: ['map', 'mop', 'nap'], answerIndex: 0 },
    { subtype: 'blending', speech: 'Put these sounds together: sss, uuu, nnn.', prompt: 'Blend the sounds /s/ /u/ /n/.', options: ['sit', 'sun', 'run'], answerIndex: 1 },
  ]),
  '7-8': makeBandItems('7-8', [
    { subtype: 'rhyme', speech: 'Which word rhymes with light?', prompt: 'Pick the word that rhymes with "light".', options: ['bright', 'late', 'leaf'], answerIndex: 0 },
    { subtype: 'rhyme', speech: 'Which word rhymes with train?', prompt: 'Pick the word that rhymes with "train".', options: ['tree', 'rain', 'trim'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many syllables are in butterfly?', prompt: 'How many syllables are in "butterfly"?', options: ['2', '3', '4'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many syllables are in umbrella?', prompt: 'How many syllables are in "umbrella"?', options: ['2', '3', '4'], answerIndex: 1 },
    { subtype: 'first_sound', speech: 'What is the first sound in ship?', prompt: 'Pick the first sound in "ship".', options: ['/sh/', '/s/', '/ch/'], answerIndex: 0 },
    { subtype: 'last_sound', speech: 'What is the last sound in lamp?', prompt: 'Pick the last sound in "lamp".', options: ['/m/', '/p/', '/t/'], answerIndex: 1 },
    { subtype: 'deletion', speech: 'Say smile without the sss sound.', prompt: 'Say "smile" without the /s/ sound.', options: ['mile', 'pile', 'smell'], answerIndex: 0 },
    { subtype: 'deletion', speech: 'Say stop without the sss sound.', prompt: 'Say "stop" without the /s/ sound.', options: ['top', 'pot', 'step'], answerIndex: 0 },
    { subtype: 'deletion', speech: 'Say meat without the mmm sound.', prompt: 'Say "meat" without the /m/ sound.', options: ['eat', 'seat', 'mat'], answerIndex: 0 },
    { subtype: 'blending', speech: 'Blend these sounds: fff, rrr, ooo, ggg.', prompt: 'Blend the sounds /f/ /r/ /o/ /g/.', options: ['fog', 'frog', 'log'], answerIndex: 1 },
    { subtype: 'blending', speech: 'Blend these sounds: sh, i, p.', prompt: 'Blend the sounds /sh/ /i/ /p/.', options: ['sip', 'ship', 'chip'], answerIndex: 1 },
    { subtype: 'last_sound', speech: 'What is the last sound in bench?', prompt: 'Pick the last sound in "bench".', options: ['/ch/', '/sh/', '/n/'], answerIndex: 0 },
  ]),
  '9-10': makeBandItems('9-10', [
    { subtype: 'rhyme', speech: 'Which word rhymes with though?', prompt: 'Pick the word that rhymes with "though".', options: ['rough', 'grow', 'thought'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many syllables are in remember?', prompt: 'How many syllables are in "remember"?', options: ['2', '3', '4'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many syllables are in caterpillar?', prompt: 'How many syllables are in "caterpillar"?', options: ['3', '4', '5'], answerIndex: 1 },
    { subtype: 'first_sound', speech: 'What is the first sound in phone?', prompt: 'Pick the first sound in "phone".', options: ['/p/', '/f/', '/v/'], answerIndex: 1 },
    { subtype: 'last_sound', speech: 'What is the last sound in cough?', prompt: 'Pick the last sound in "cough".', options: ['/g/', '/f/', '/t/'], answerIndex: 1 },
    { subtype: 'deletion', speech: 'Say plant without the lll sound.', prompt: 'Say "plant" without the /l/ sound.', options: ['pant', 'plan', 'ant'], answerIndex: 0 },
    { subtype: 'deletion', speech: 'Say blend without the lll sound.', prompt: 'Say "blend" without the /l/ sound.', options: ['bend', 'end', 'band'], answerIndex: 0 },
    { subtype: 'deletion', speech: 'Say crisp without the rrr sound.', prompt: 'Say "crisp" without the /r/ sound.', options: ['cisp', 'clip', 'skip'], answerIndex: 0 },
    { subtype: 'blending', speech: 'Blend these sounds: s, t, r, ea, m.', prompt: 'Blend the sounds /s/ /t/ /r/ /ee/ /m/.', options: ['steam', 'stream', 'scream'], answerIndex: 1 },
    { subtype: 'blending', speech: 'Blend these sounds: th, r, ow.', prompt: 'Blend the sounds /th/ /r/ /oa/.', options: ['throw', 'grow', 'though'], answerIndex: 0 },
    { subtype: 'rhyme', speech: 'Which word rhymes with height?', prompt: 'Pick the word that rhymes with "height".', options: ['weight', 'kite', 'heat'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many syllables are in dictionary?', prompt: 'How many syllables are in "dictionary"?', options: ['3', '4', '5'], answerIndex: 1 },
  ]),
  '11-13': makeBandItems('11-13', [
    { subtype: 'rhyme', speech: 'Which word rhymes with choir?', prompt: 'Pick the word that rhymes with "choir".', options: ['chair', 'wire', 'chore'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many syllables are in laboratory?', prompt: 'How many syllables are in "imagination"?', options: ['4', '5', '6'], answerIndex: 1 },
    { subtype: 'first_sound', speech: 'What is the first sound in knight?', prompt: 'Pick the first sound in "knight".', options: ['/k/', '/n/', '/t/'], answerIndex: 1 },
    { subtype: 'last_sound', speech: 'What is the last sound in watched?', prompt: 'Pick the last sound in "watched".', options: ['/d/', '/t/', '/ch/'], answerIndex: 1 },
    { subtype: 'deletion', speech: 'Say split without the lll sound.', prompt: 'Say "split" without the /l/ sound.', options: ['spit', 'slit', 'sit'], answerIndex: 0 },
    { subtype: 'deletion', speech: 'Say clasp without the lll sound.', prompt: 'Say "clasp" without the /l/ sound.', options: ['casp', 'clap', 'gasp'], answerIndex: 0 },
    { subtype: 'deletion', speech: 'Say strand without the rrr sound.', prompt: 'Say "strand" without the /r/ sound.', options: ['stand', 'sand', 'brand'], answerIndex: 0 },
    { subtype: 'blending', speech: 'Blend these sounds: s, p, l, a, sh.', prompt: 'Blend /s/ /p/ /l/ /a/ /sh/.', options: ['flash', 'splash', 'clash'], answerIndex: 1 },
    { subtype: 'blending', speech: 'Blend these sounds: s, k, r, a, p.', prompt: 'Blend /s/ /k/ /r/ /a/ /p/.', options: ['scrap', 'strap', 'snap'], answerIndex: 0 },
    { subtype: 'rhyme', speech: 'Which word rhymes with aisle?', prompt: 'Pick the word that rhymes with "aisle".', options: ['sail', 'smile', 'isle'], answerIndex: 1 },
    { subtype: 'syllable', speech: 'How many syllables are in temperature?', prompt: 'How many syllables are in "electricity"?', options: ['4', '5', '6'], answerIndex: 1 },
    { subtype: 'last_sound', speech: 'What is the last sound in buses?', prompt: 'Pick the last sound in "buses".', options: ['/s/', '/z/', '/ez/'], answerIndex: 1 },
  ]),
};

ITEMS_BY_BAND['14-17'] = makeBandItems('14-17', ITEMS_BY_BAND['11-13'].map(({ id, ageBand, ...rest }) => rest));
ITEMS_BY_BAND['18+'] = makeBandItems('18+', ITEMS_BY_BAND['11-13'].map(({ id, ageBand, ...rest }) => rest));

module.exports = { PRACTICE, ITEMS_BY_BAND };
