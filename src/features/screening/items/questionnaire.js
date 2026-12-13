'use strict';

/**
 * Clinical-standard developmental & literacy background questionnaire
 * (based on hospital/clinic intake history: family history, speech, phonology,
 * fluency, orthography, sequencing, motor/handwriting, vision/hearing).
 * Answers: 'yes' | 'sometimes' | 'no'
 */
const QUESTIONNAIRE_ITEMS = [
  { id: 'q_family_history', text: 'Is there a family history of reading, spelling, or language learning difficulty?', domain: 'history' },
  { id: 'q_late_talking', text: 'Was there delayed speech onset or difficulty pronouncing multi-syllable words?', domain: 'speech' },
  { id: 'q_letter_sounds', text: 'Was learning letter-sound correspondence (phonics) unusually slow or effortful?', domain: 'phonology' },
  { id: 'q_slow_reading', text: 'Is oral or silent reading noticeably slow, hesitant, or tiring for age?', domain: 'fluency' },
  { id: 'q_spelling_diff', text: 'Does spelling show inconsistent phonetic errors or persistent letter reversals (b/d, p/q, was/saw)?', domain: 'orthography' },
  { id: 'q_sequences', text: 'Is there difficulty recalling ordered sequences (days, months, multi-step instructions, multiplication facts)?', domain: 'working_memory' },
  { id: 'q_handwriting', text: 'Does handwriting or copying from a board require excessive effort or show uneven spacing?', domain: 'visual_motor' },
  { id: 'q_vision_hearing', text: 'Have vision and hearing been clinically screened within the past 24 months?', domain: 'medical_check' },
];

module.exports = { QUESTIONNAIRE_ITEMS };
