'use strict';

/**
 * Original passage reading & comprehension item bank (2-3 levels per age band).
 */
const PRACTICE = [
  {
    id: 'pas_prac_1',
    level: 'Practice',
    title: 'The Red Kite',
    text: 'Sam took his red kite to the hill. The wind blew softly, and the kite rose into the blue sky.',
    wordCount: 21,
    questions: [
      { id: 'pq1', prompt: 'What colour was Sam’s kite?', options: ['Red', 'Green', 'Yellow'], answerIndex: 0 },
    ],
  },
];

const PASSAGES_BY_BAND = {
  '5-6': [
    {
      id: 'pas_5-6_1', level: 'Level 1', title: 'Pip the Pup',
      text: 'Pip is a small brown pup. He likes to dig in the soft mud and chase yellow leaves in the yard. When Pip gets tired, he naps on a warm rug by the door.',
      wordCount: 34,
      questions: [
        { id: 'q1', prompt: 'What does Pip like to chase?', options: ['Yellow leaves', 'Big cars', 'Blue birds'], answerIndex: 0 },
        { id: 'q2', prompt: 'Where does Pip nap?', options: ['On a warm rug', 'In a tree', 'On a bed'], answerIndex: 0 },
      ],
    },
    {
      id: 'pas_5-6_2', level: 'Level 2', title: 'The Garden Snail',
      text: 'A little snail slid across a wet leaf after the rain. It carried its round shell slowly up the stem to find a sunny spot to rest.',
      wordCount: 27,
      questions: [
        { id: 'q1', prompt: 'When did the snail slide across the leaf?', options: ['After the rain', 'In the snow', 'At midnight'], answerIndex: 0 },
        { id: 'q2', prompt: 'What did the snail carry?', options: ['Its round shell', 'A tiny pebble', 'A red berry'], answerIndex: 0 },
      ],
    },
  ],
  '7-8': [
    {
      id: 'pas_7-8_1', level: 'Level 1', title: 'The Lantern Boat',
      text: 'Maya folded a paper boat from a bright blue sheet. She placed a tiny paper star inside it and floated it down the calm garden stream. Her brother watched from the wooden bridge as the boat drifted past smooth pebbles and green reeds.',
      wordCount: 43,
      questions: [
        { id: 'q1', prompt: 'What did Maya put inside the paper boat?', options: ['A tiny paper star', 'A smooth pebble', 'A green leaf'], answerIndex: 0 },
        { id: 'q2', prompt: 'Where did her brother watch from?', options: ['The wooden bridge', 'The tall tree', 'The front porch'], answerIndex: 0 },
      ],
    },
    {
      id: 'pas_7-8_2', level: 'Level 2', title: 'Owl in the Oak',
      text: 'Every evening at dusk, a quiet barn owl landed on the highest branch of the old oak tree. Its feathers were speckled like tree bark, making it hard to spot against the twilight sky. Only its soft hoot gave away its perch.',
      wordCount: 42,
      questions: [
        { id: 'q1', prompt: 'When did the owl land on the oak tree?', options: ['At dusk', 'At noon', 'At breakfast'], answerIndex: 0 },
        { id: 'q2', prompt: 'Why was the owl hard to spot?', options: ['Its feathers looked like tree bark', 'It hid inside a cave', 'It flew too fast'], answerIndex: 0 },
      ],
    },
  ],
  '9-10': [
    {
      id: 'pas_9-10_1', level: 'Level 1', title: 'The Clockmaker’s Apprentice',
      text: 'Inside the quiet workshop, dozens of brass gears ticked in steady rhythm. Leo carefully aligned the smallest spring using tweezers, checking that each tooth of the wheel met the next without friction. When the chime finally rang out clear and true, his mentor smiled and nodded.',
      wordCount: 46,
      questions: [
        { id: 'q1', prompt: 'What tool did Leo use to align the spring?', options: ['Tweezers', 'A hammer', 'A paintbrush'], answerIndex: 0 },
        { id: 'q2', prompt: 'How did the mentor react when the chime rang?', options: ['Smiled and nodded', 'Asked Leo to start over', 'Left the room'], answerIndex: 0 },
      ],
    },
    {
      id: 'pas_9-10_2', level: 'Level 2', title: 'Tidepool Explorers',
      text: 'At low tide, the rocky shore revealed dozens of miniature pools teeming with life. Starfish clung firmly to damp crevices while tiny crabs darted beneath ribbons of kelp. Knowing the ocean would return within hours, the students sketched each creature carefully rather than disturbing its home.',
      wordCount: 47,
      questions: [
        { id: 'q1', prompt: 'Why did the students sketch instead of taking creatures?', options: ['So they would not disturb their home', 'Because they forgot their buckets', 'Because the tide was too high'], answerIndex: 0 },
        { id: 'q2', prompt: 'Where did the tiny crabs hide?', options: ['Beneath ribbons of kelp', 'Inside empty shells', 'On dry sand'], answerIndex: 0 },
      ],
    },
  ],
  '11-13': [
    {
      id: 'pas_11-13_1', level: 'Level 1', title: 'Signals Across the Valley',
      text: 'Long before radio towers existed, mountain lookouts communicated across wide valleys using polished mirrors and timed flashes of sunlight. A brief series of reflections could warn neighbouring villages of sudden storms or guide travellers safely through fog. Although simple in design, the system demanded sharp focus and careful timing.',
      wordCount: 49,
      questions: [
        { id: 'q1', prompt: 'How did mountain lookouts send signals?', options: ['Polished mirrors and flashes of sunlight', 'Drums and bells', 'Pigeons and letters'], answerIndex: 0 },
        { id: 'q2', prompt: 'What did the system require to work well?', options: ['Sharp focus and careful timing', 'Heavy machinery', 'Electric wires'], answerIndex: 0 },
      ],
    },
  ],
};

PASSAGES_BY_BAND['14-17'] = PASSAGES_BY_BAND['11-13'];
PASSAGES_BY_BAND['18+'] = PASSAGES_BY_BAND['11-13'];

module.exports = { PRACTICE, PASSAGES_BY_BAND };
