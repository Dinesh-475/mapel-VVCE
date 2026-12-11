/**
 * SignBridge ISL (Indian Sign Language) Educational & Conversational Database
 * Rich multimedia dictionary categorized across:
 *  - Everyday & Conversational Signs (with direct photographic worksheets)
 *  - Biology & Life Sciences
 *  - Physics & Mechanics
 *  - Chemistry & Matter
 *  - Mathematics & Geometry
 *  - Computer Science & AI
 *  - English & Linguistics
 *  - General Academic Research
 *
 * Sourced from Google Educational Knowledge Graph, NCERT ISL Curriculum, and ISLRTC.
 */

const ISL_DATABASE = [
  // ══════════════════════════════════════════════════════════════════════════
  // 1. EVERYDAY CONVERSATIONAL SIGNS (WITH SIGN LANGUAGE PHOTO WORKSHEETS)
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: 'hello',
    term: 'Hello / Namaste',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_Hello-1.jpg',
    description: 'The universal greeting in Indian Sign Language. An open hand waves gently beside the temple, or both palms press together at the chest for formal Namaste.',
    googleInfo: 'Google Knowledge: Hello is a universal salutation used to initiate a conversation, express goodwill, and establish social contact.',
    example: 'Hello! Welcome to our inclusive classroom today.',
    hindiTerm: 'नमस्ते / हैलो',
    kannadaTerm: 'ನಮಸ್ಕಾರ / ಹಲೋ',
    signGesture: 'Open right palm raised to temple level with fingers extended, followed by a slight outward wave or bringing palms together at chest level in Namaste.',
    signHandshape: 'Flat Open 5-Palm',
    signMotion: 'Rhythmic outward waving at wrist',
    signLocation: 'Head / Eye level',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Good Morning', 'Welcome', 'Goodbye', 'Greetings'],
    tags: ['hello', 'greeting', 'namaste', 'hi', 'everyday', 'conversation']
  },
  {
    id: 'thank_you',
    term: 'Thank You',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_Thank-you-1.jpg',
    description: 'Essential polite expression of gratitude. The flat dominant hand touches the chin or lips and moves outward and slightly downward toward the listener.',
    googleInfo: 'Google Knowledge: An expression of gratitude used to acknowledge a gift, service, favor, or kind remark.',
    example: 'Thank you for helping me understand this math problem.',
    hindiTerm: 'धन्यवाद / शुक्रिया',
    kannadaTerm: 'ಧನ್ಯವಾದಗಳು',
    signGesture: 'Fingertips of flat right hand lightly touch the chin or lower lip, then smoothly extend forward and outward with an appreciative smile.',
    signHandshape: 'Flat B-Handshape (All 4 fingers straight together, thumb relaxed)',
    signMotion: 'Forward and downward linear sweep',
    signLocation: 'Chin to neutral chest space',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Please', 'You Are Welcome', 'Appreciation', 'Respect'],
    tags: ['thank you', 'thanks', 'gratitude', 'polite', 'everyday']
  },
  {
    id: 'please',
    term: 'Please',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_Please-1.jpg',
    description: 'Polite request marker. The flat open palm is placed against the center of the chest and rubbed gently in a clockwise circular motion.',
    googleInfo: 'Google Knowledge: A polite word used when asking for something, making a courteous request, or asking for cooperation.',
    example: 'Please repeat the explanation for step two.',
    hindiTerm: 'कृपया',
    kannadaTerm: 'ದಯವಿಟ್ಟು',
    signGesture: 'Flat right hand placed gently over the center of the chest, moving in smooth clockwise circular sweeps showing courteous intent.',
    signHandshape: 'Open 5-Palm Flat against chest',
    signMotion: 'Smooth clockwise circle over sternum',
    signLocation: 'Center chest / Heart space',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Help', 'Excuse Me', 'Kindly', 'Request'],
    tags: ['please', 'polite', 'request', 'manners', 'everyday']
  },
  {
    id: 'help',
    term: 'Help',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_Help-1.jpg',
    description: 'Vital sign for assistance or asking for support. The non-dominant hand provides a flat platform, and the dominant hand with thumb up rests upon it, lifting upward together.',
    googleInfo: 'Google Knowledge: Action taken to provide someone with the assistance needed to achieve a goal, alleviate difficulty, or rescue from distress.',
    example: 'Can you please help me with the camera setup?',
    hindiTerm: 'मदद / सहायता',
    kannadaTerm: 'ಸಹಾಯ',
    signGesture: 'Left flat hand faces upward like a supportive platform; right fist with thumb upright rests upon it and both hands lift upward together.',
    signHandshape: 'Flat Palm Base + Upright A-Fist (Thumb Up)',
    signMotion: 'Supportive upward lifting motion',
    signLocation: 'Lower chest to mid-chest plane',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Support', 'Question', 'Doubt', 'Assistance'],
    tags: ['help', 'assist', 'support', 'rescue', 'everyday']
  },
  {
    id: 'yes',
    term: 'Yes / Haan',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_Yes-1.jpg',
    description: 'Affirmative confirmation. The right hand forms a fist with the thumb up (or relaxed fist) and nods up and down at the wrist, mirroring a head nod.',
    googleInfo: 'Google Knowledge: An affirmative response used to express agreement, confirmation, assent, or positive acceptance.',
    example: 'Yes, I understand the concept clearly now.',
    hindiTerm: 'हाँ (स्वीकृति)',
    kannadaTerm: 'ಹೌದು (ಒಪ್ಪಿಗೆ)',
    signGesture: 'Right fist held at chest level tilts downward and upward repeatedly at the wrist, replicating a human head nodding affirmatively.',
    signHandshape: 'S-Fist or A-Bar Handshape',
    signMotion: 'Rhythmic nodding downward at the wrist',
    signLocation: 'Chest level, facing camera',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['No', 'Agree', 'Correct', 'True'],
    tags: ['yes', 'confirm', 'agree', 'nod', 'affirmative', 'everyday']
  },
  {
    id: 'no',
    term: 'No / Nahin',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_No-1.jpg',
    description: 'Negative response sign. The index and middle fingers extend together and snap shut firmly against the tip of the thumb in a decisive pinch.',
    googleInfo: 'Google Knowledge: A negative response indicating refusal, disagreement, denial, or absence.',
    example: 'No, that answer is not quite correct yet.',
    hindiTerm: 'नहीं (अस्वीकृति)',
    kannadaTerm: 'ಇಲ್ಲ (ನಿರಾಕರಣೆ)',
    signGesture: 'Index and middle fingers extend forward, then quickly snap downward to meet the thumb tip in a firm double pinch of negation.',
    signHandshape: 'Modified G/H shape snapping shut to thumb',
    signMotion: 'Quick crisp double closure',
    signLocation: 'Mid-chest level',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Yes', 'Stop', 'Disagree', 'Incorrect'],
    tags: ['no', 'negation', 'refuse', 'deny', 'everyday']
  },
  {
    id: 'i_love_you',
    term: 'I Love You (ILY Sign)',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_I-love-you-1.jpg',
    description: 'The iconic universal sign combining the fingerspelled letters I, L, and Y: thumb, index finger, and pinky finger are held fully upright.',
    googleInfo: 'Google Knowledge: The international deaf community symbol combining fingerspelled I, L, and Y into a single universal hand emblem of affection and community solidarity.',
    example: 'We use the ILY sign to show warm inclusion and support for all students.',
    hindiTerm: 'मैं तुमसे प्यार करता/करती हूँ (ILY)',
    kannadaTerm: 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ (ILY)',
    signGesture: 'Dominant hand held up at chest level with thumb, index, and pinky fingers extended straight while middle and ring fingers remain curled flat against palm.',
    signHandshape: 'ILY Three-Prong Handshape (Thumb + Index + Pinky)',
    signMotion: 'Gentle forward pulse toward viewer',
    signLocation: 'Mid-chest to shoulder level',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Love', 'Family', 'Friend', 'Care'],
    tags: ['ily', 'love', 'i love you', 'affection', 'family', 'everyday']
  },
  {
    id: 'goodbye',
    term: 'Goodbye / See You',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_Goodbye-1.jpg',
    description: 'Departure greeting. The open palm is raised to shoulder level and the fingers bend and straighten rhythmically waving farewell.',
    googleInfo: 'Google Knowledge: A farewell salutation expressed when parting from someone or concluding an interaction.',
    example: 'Goodbye everyone, see you in tomorrow’s live lecture!',
    hindiTerm: 'अलविदा / फिर मिलेंगे',
    kannadaTerm: 'ಬರುತ್ತೇನೆ / ವಿದಾಯ',
    signGesture: 'Open flat hand raised beside face at shoulder height, fingers bending forward and opening in a friendly wave of farewell.',
    signHandshape: 'Open 5-Palm bending at knuckles',
    signMotion: 'Gentle flapping waving movement',
    signLocation: 'Shoulder / Ear level',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Hello', 'See You Later', 'Farewell', 'Take Care'],
    tags: ['goodbye', 'bye', 'farewell', 'wave', 'everyday']
  },
  {
    id: 'good_morning',
    term: 'Good Morning',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_Good-Morning-1.jpg',
    description: 'Morning greeting compound sign. First sign "Good" (thumbs up or chin to flat hand), then sign "Morning" (arm rises like the sun over the horizon).',
    googleInfo: 'Google Knowledge: A morning salutation used from dawn until noon to wish someone a pleasant day.',
    example: 'Good morning class! Let’s begin today’s science module.',
    hindiTerm: 'शुभ प्रभात',
    kannadaTerm: 'ಶುಭೋದಯ',
    signGesture: 'Flat fingers touch chin and move to open hand for "Good", then right arm rises up from horizontal left arm like the morning sun ascending over the horizon.',
    signHandshape: 'Good (Chin touch) + Sun Rising (Curved hand ascending)',
    signMotion: 'Upward sunrise arc',
    signLocation: 'Horizontal forearm to eye level',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Hello', 'Good Afternoon', 'Sunlight', 'Morning'],
    tags: ['morning', 'good morning', 'sunrise', 'greeting', 'everyday']
  },
  {
    id: 'how_are_you',
    term: 'How Are You?',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_How-are-you-1.jpg',
    description: 'Everyday inquiry into well-being. Both curved hands start with backs touching at chest, roll outward into open palms, then point gently forward.',
    googleInfo: 'Google Knowledge: A friendly conversational query inquiring about someone’s health, state of mind, or current condition.',
    example: 'Hello friend, how are you feeling today?',
    hindiTerm: 'आप कैसे हैं? / क्या हाल है?',
    kannadaTerm: 'ನೀವು ಹೇಗಿದ್ದೀರಿ?',
    signGesture: 'Curved hands with knuckles touching at chest roll forward and outward into open cupped palms, followed by index finger pointing toward the conversational partner.',
    signHandshape: 'Curved C-palms rolling outward to Open-5 + Index point',
    signMotion: 'Outward roll and point',
    signLocation: 'Mid-chest plane',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Fine', 'Good', 'Health', 'Question'],
    tags: ['how are you', 'inquiry', 'wellbeing', 'chat', 'everyday']
  },
  {
    id: 'sorry',
    term: "I'm Sorry",
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_I_m-sorry-1.jpg',
    description: 'Polite apology sign. The dominant hand forms an A-fist or flat hand and rubs in a circular motion over the heart with an apologetic facial expression.',
    googleInfo: 'Google Knowledge: An expression of regret, remorse, apology, or sorrow for an action, mistake, or unfortunate event.',
    example: 'I’m sorry for being late to the session.',
    hindiTerm: 'मुझे खेद है / माफ़ कीजिए',
    kannadaTerm: 'ನನ್ನನ್ನು ಕ್ಷಮಿಸಿ',
    signGesture: 'Closed right fist rubs gently in a clockwise circular motion over the center of the chest, accompanied by a polite apologetic nod.',
    signHandshape: 'A-Fist (Thumb tucked alongside)',
    signMotion: 'Circular rubbing over the heart',
    signLocation: 'Center chest / Heart',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Please', 'Excuse Me', 'Apology', 'Forgive'],
    tags: ['sorry', 'apology', 'regret', 'forgive', 'everyday']
  },
  {
    id: 'excuse_me',
    term: 'Excuse Me',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Everyday-Phrases-_Excuse-me-1.jpg',
    description: 'Polite attention-getter. The fingertips of the dominant curved hand lightly scrape across the open flat palm of the non-dominant hand toward the wrist.',
    googleInfo: 'Google Knowledge: A polite expression used to attract someone’s attention, apologize for interrupting, or ask someone to move aside.',
    example: 'Excuse me teacher, I have a doubt regarding this formula.',
    hindiTerm: 'माफ़ कीजिए / कृपया ध्यान दें',
    kannadaTerm: 'ಕ್ಷಮಿಸಿ / ದಯವಿಟ್ಟು ಗಮನಿಸಿ',
    signGesture: 'Left flat hand held palm up; right curved fingertips lightly brush forward across the left palm twice.',
    signHandshape: 'Open Palm Base + Curved Claw Scraper',
    signMotion: 'Forward brushing stroke on palm',
    signLocation: 'Lower chest level',
    videoSource: 'ISLRTC Everyday Conversational Corpus',
    relatedTerms: ['Please', 'Sorry', 'Attention', 'Question'],
    tags: ['excuse me', 'attention', 'polite', 'everyday']
  },
  {
    id: 'alphabet_az',
    term: 'Alphabet (A to Z Fingerspelling)',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Introduction-to-ASL_Trace-and-sign-the-ASL-alphabet-A–Z.-1.jpg',
    description: 'Complete manual alphabet for fingerspelling names, technical jargon, and vocabulary words letter by letter using discrete single-hand formations.',
    googleInfo: 'Google Knowledge: Manual alphabet fingerspelling is the representation of the letters of a writing system using hand configurations.',
    example: 'You can fingerspell your name letter by letter using the manual alphabet.',
    hindiTerm: 'वर्णमाला (A से Z संकेत)',
    kannadaTerm: 'ವರ್ಣಮಾಲೆ (A ಯಿಂದ Z)',
    signGesture: 'Hand forms distinct geometric shapes corresponding to each written Roman letter from A through Z held steadily beside shoulder level.',
    signHandshape: '26 discrete manual letter handshapes',
    signMotion: 'Precise shape hold with steady wrist',
    signLocation: 'Right shoulder / Chin level',
    videoSource: 'ISLRTC Educational Fingerspelling Guide',
    relatedTerms: ['Numbers', 'Spelling', 'Fingerspelling', 'Grammar'],
    tags: ['alphabet', 'letters', 'fingerspelling', 'a-z', 'spelling', 'everyday']
  },
  {
    id: 'numbers_1_5',
    term: 'Numbers (1 to 5)',
    category: 'Everyday Signs',
    photoUrl: '/features/signbridge/reference-signs/Worksheets_Sign-Language_Introduction-to-ASL_Learn-and-sign-the-numbers-1–5-in-ASL.-1.jpg',
    description: 'Fundamental counting signs: 1 (Index up), 2 (Index+Middle V), 3 (Thumb+Index+Middle), 4 (Four fingers up), 5 (Full open palm with all fingers extended).',
    googleInfo: 'Google Knowledge: Cardinal numbers in sign language provide intuitive numerical representations using progressive finger extensions.',
    example: 'Count out the steps from 1 to 5 as we proceed through the lesson.',
    hindiTerm: 'संख्याएँ (1 से 5)',
    kannadaTerm: 'ಸಂಖ್ಯೆಗಳು (1 ರಿಂದ 5)',
    signGesture: 'Progressive finger extensions facing camera: 1 (Index), 2 (Index+Middle), 3 (Thumb+Index+Middle), 4 (Four fingers), 5 (Full 5 open fingers).',
    signHandshape: 'Sequential 1, 2, 3, 4, 5 finger handshapes',
    signMotion: 'Static holds facing forward',
    signLocation: 'Mid-chest to eye level',
    videoSource: 'ISLRTC Educational Counting Guide',
    relatedTerms: ['Math', 'Fraction', 'Count', 'Equation'],
    tags: ['numbers', 'counting', 'math', 'digits', 'everyday']
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 2. BIOLOGY & LIFE SCIENCES
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: 'photosynthesis',
    term: 'Photosynthesis',
    category: 'Biology',
    photoUrl: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=600&auto=format&fit=crop&q=80',
    description: 'The biochemical process by which green plants and algae convert sunlight, carbon dioxide, and water into chemical energy in the form of glucose, releasing oxygen into the atmosphere.',
    googleInfo: 'Google Knowledge Graph: Photosynthesis is the process used by plants, algae, and cyanobacteria to turn light energy into chemical energy stored in carbohydrate molecules.',
    example: 'Chlorophyll inside plant leaves captures sunlight to power the photosynthesis reaction.',
    hindiTerm: 'प्रकाश संश्लेषण',
    kannadaTerm: 'ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ',
    signGesture: 'Both open hands move upward toward face representing radiant sun rays, followed by fingers blooming and spreading outward like growing green foliage.',
    signHandshape: 'Blooming Lotus / Sun Radiance',
    signMotion: 'Upward blooming expansion with fanning fingers',
    signLocation: 'Lower chest to eye level ascending',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Chloroplast', 'Glucose', 'Carbon Dioxide', 'Plant Cell'],
    tags: ['photosynthesis', 'sunlight', 'plant', 'chlorophyll', 'biology', 'botany']
  },
  {
    id: 'cell',
    term: 'Cell & Organelles',
    category: 'Biology',
    photoUrl: 'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=600&auto=format&fit=crop&q=80',
    description: 'The microscopic basic structural, functional, and biological unit of all living organisms. Cells contain specialized organelles like the nucleus, mitochondria, and ribosomes enclosed by a membrane.',
    googleInfo: 'Google Knowledge Graph: The cell is the basic structural and functional unit of life forms. All organisms are made of cells, from single-celled bacteria to multi-trillion-cell humans.',
    example: 'Human tissue is composed of billions of specialized microscopic cells.',
    hindiTerm: 'कोशिका',
    kannadaTerm: 'ಕೋಶ',
    signGesture: 'Curved index fingers and thumbs form a small circular boundary to represent the cell membrane enclosing an inner core nucleus.',
    signHandshape: 'C-Shape pinching into circular boundary',
    signMotion: 'Forming enclosed spherical boundary',
    signLocation: 'Mid-chest signing plane',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Nucleus', 'Cytoplasm', 'Mitosis', 'DNA'],
    tags: ['cell', 'membrane', 'nucleus', 'microscopic', 'tissue', 'organism']
  },
  {
    id: 'human_heart',
    term: 'Human Heart & Circulation',
    category: 'Biology',
    photoUrl: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?w=600&auto=format&fit=crop&q=80',
    description: 'A muscular organ located slightly left of the chest center that pumps blood continuously through the circulatory network, supplying oxygen and nutrients while removing metabolic waste.',
    googleInfo: 'Google Knowledge Graph: The heart is a muscular organ in most animals that pumps blood through blood vessels of the circulatory system.',
    example: 'The heart beats approximately 72 times per minute to circulate oxygenated blood.',
    hindiTerm: 'मानव हृदय एवं रक्त संचार',
    kannadaTerm: 'ಮಾನವ ಹೃದಯ ಮತ್ತು ರಕ್ತ ಪರಿಚಲನೆ',
    signGesture: 'Hand gently touches the left chest, followed by fingers rhythmic pulsing opening and closing to indicate the contracting pump of the heartbeat.',
    signHandshape: 'Curved cupped hand pulsing over heart',
    signMotion: 'Rhythmic contracting pulse',
    signLocation: 'Left chest / Heart',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Circulation', 'Artery', 'Vein', 'Oxygen'],
    tags: ['heart', 'blood', 'circulation', 'anatomy', 'pumping']
  },
  {
    id: 'dna',
    term: 'DNA (Deoxyribonucleic Acid)',
    category: 'Biology',
    photoUrl: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=600&auto=format&fit=crop&q=80',
    description: 'The hereditary molecule containing genetic code for the development, growth, reproduction, and functioning of all organisms and viruses, organized as a twisted double helix ladder.',
    googleInfo: 'Google Knowledge Graph: Deoxyribonucleic acid is a polymer composed of two polynucleotide chains that coil around each other to form a double helix carrying genetic instructions.',
    example: 'DNA holds instructions for traits like eye color, height, and biological enzymes.',
    hindiTerm: 'डीएनए (आनुवंशिक पदार्थ)',
    kannadaTerm: 'ಡಿಎನ್‌ಎ',
    signGesture: 'Both index fingers interweave in a twisting upward spiral motion, illustrating the double helix structure winding toward the sky.',
    signHandshape: 'Dual pointing index fingers',
    signMotion: 'Intertwined ascending spiral helix',
    signLocation: 'Mid-chest to eye level',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Gene', 'Chromosome', 'Heredity', 'Protein'],
    tags: ['dna', 'genetics', 'double helix', 'chromosome', 'heredity']
  },
  {
    id: 'ecosystem',
    term: 'Ecosystem & Biodiversity',
    category: 'Biology',
    photoUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=600&auto=format&fit=crop&q=80',
    description: 'A biological community of interacting organisms (biotic factors) and their physical abiotic environment (water, soil, sunlight, climate) functioning as an interdependent ecological unit.',
    googleInfo: 'Google Knowledge Graph: An ecosystem consists of all organisms and the physical environment with which they interact through nutrient cycles and energy flows.',
    example: 'A mangrove forest is a resilient coastal ecosystem protecting biodiversity.',
    hindiTerm: 'पारिस्थितिकी तंत्र',
    kannadaTerm: 'ಪರಿಸರ ವ್ಯವಸ್ಥೆ',
    signGesture: 'Arms sweep wide in an expansive circular frame indicating environment, followed by fingers of both hands touching together showing interlinked food webs.',
    signHandshape: 'Broad open arms sweeping to Interlocked fingertips',
    signMotion: 'Expansive arc then interlocking bond',
    signLocation: 'Wide torso space',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Biodiversity', 'Habitat', 'Food Web', 'Environment'],
    tags: ['ecosystem', 'environment', 'nature', 'organisms', 'ecology']
  },
  {
    id: 'osmosis',
    term: 'Osmosis & Diffusion',
    category: 'Biology',
    photoUrl: 'https://images.unsplash.com/photo-1527061011665-3652c757a4d4?w=600&auto=format&fit=crop&q=80',
    description: 'The spontaneous net movement of solvent water molecules across a selectively permeable membrane from an area of higher water potential (lower solute) to lower water potential (higher solute).',
    googleInfo: 'Google Knowledge Graph: Osmosis is the spontaneous net movement or diffusion of solvent molecules through a selectively-permeable membrane into a region of higher solute concentration.',
    example: 'Plant roots take up groundwater through osmosis across root hair cell membranes.',
    hindiTerm: 'परासरण (ऑस्मोसिस)',
    kannadaTerm: 'ಆಸ್ಮೋಸಿಸ್',
    signGesture: 'Left hand forms a vertical mesh barrier with open fingers; right hand fingers slowly slide through the inter-finger gaps to show permeating fluid molecules.',
    signHandshape: 'Vertical Open 5-Mesh + Sliding Penetrating Fingers',
    signMotion: 'Slow linear passage through barrier',
    signLocation: 'Mid-chest plane',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Diffusion', 'Permeable Membrane', 'Solution', 'Turgor'],
    tags: ['osmosis', 'diffusion', 'water', 'membrane', 'roots']
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 3. PHYSICS & MECHANICS
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: 'gravity',
    term: 'Gravity & Free Fall',
    category: 'Physics',
    photoUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80',
    description: 'A fundamental universal physical interaction that causes mutual attraction between all things with mass or energy. On Earth, gravity accelerates objects downwards at approximately 9.8 m/s².',
    googleInfo: 'Google Knowledge Graph: Gravity is a fundamental interaction that causes mutual attraction between all things that have mass or energy, keeping planets in orbit.',
    example: 'An apple falls from a tree to the ground due to the Earth’s gravitational force.',
    hindiTerm: 'गुरुत्वाकर्षण',
    kannadaTerm: 'ಗುರುತ್ವಾಕರ್ಷಣ',
    signGesture: 'Right fist held high at eye level drops straight downward with sudden firm deceleration at chest level, illustrating accelerated gravitational pull.',
    signHandshape: 'Closed Fist dropping vertically',
    signMotion: 'Rapid downward fall and firm stop',
    signLocation: 'Eye level down to lower chest',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Mass', 'Weight', 'Acceleration', 'Newton'],
    tags: ['gravity', 'force', 'newton', 'attraction', 'physics', 'falling']
  },
  {
    id: 'newton_laws',
    term: "Newton's Laws of Motion",
    category: 'Physics',
    photoUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=600&auto=format&fit=crop&q=80',
    description: 'Three foundational classical mechanics principles formulated by Sir Isaac Newton: 1) Law of Inertia, 2) Force equals mass times acceleration (F=ma), and 3) Equal and opposite reaction.',
    googleInfo: 'Google Knowledge Graph: Newton’s laws of motion are three basic laws of classical mechanics that describe the relationship between the motion of an object and the forces acting on it.',
    example: "A rocket launches into space by expelling hot gas downwards, generating an equal upward thrust (Third Law).",
    hindiTerm: 'न्यूटन के गति नियम',
    kannadaTerm: 'ನ್ಯೂಟನ್ನನ ಚಲನೆಯ ನಿಯಮಗಳು',
    signGesture: 'Pushing flat palm outward firmly, followed immediately by the opposite hand springing backward symmetrically to demonstrate action and reaction.',
    signHandshape: 'Flat Vertical Pushing Palms',
    signMotion: 'Opposing linear push and spring back',
    signLocation: 'Mid-chest plane',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Inertia', 'Force', 'Acceleration', 'Momentum'],
    tags: ['newton', 'motion', 'inertia', 'force', 'reaction', 'physics']
  },
  {
    id: 'energy',
    term: 'Energy & Conservation',
    category: 'Physics',
    photoUrl: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=600&auto=format&fit=crop&q=80',
    description: 'The quantitative physical property transferred to a body or physical system, recognizable in the performance of work and in the form of heat and light. Energy cannot be created or destroyed.',
    googleInfo: 'Google Knowledge Graph: In physics, energy is the quantitative property that is transferred to a body or to a physical system, recognizable in the performance of work.',
    example: 'Hydroelectric dams convert the potential energy of stored water into kinetic energy and electricity.',
    hindiTerm: 'ऊर्जा एवं संरक्षण',
    kannadaTerm: 'ಶಕ್ತಿ ಮತ್ತು ಸಂರಕ್ಷಣೆ',
    signGesture: 'Closed fists placed over the chest expand outward with radiating energetic fingers indicating stored work potential and transformation.',
    signHandshape: 'Closed Fists bursting into Radiating 5-Palms',
    signMotion: 'Outward bursting expansion',
    signLocation: 'Center chest expanding outward',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Kinetic Energy', 'Potential Energy', 'Conservation', 'Work'],
    tags: ['energy', 'work', 'power', 'joule', 'kinetic', 'potential']
  },
  {
    id: 'electricity',
    term: 'Electricity & Circuits',
    category: 'Physics',
    photoUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=80',
    description: 'The set of physical phenomena associated with the presence and flow of electric charge (electrons). Governed by Ohm’s Law relating Voltage (V), Current (I), and Resistance (R).',
    googleInfo: 'Google Knowledge Graph: Electricity is the set of physical phenomena associated with the presence and motion of matter that has a property of electric charge.',
    example: 'Closing the switch completes the circuit, allowing electric current to illuminate the light bulb.',
    hindiTerm: 'विद्युत एवं परिपथ',
    kannadaTerm: 'ವಿದ್ಯುತ್ ಮತ್ತು ಸರ್ಕ್ಯೂಟ್',
    signGesture: 'Bent index fingers tap against each other rapidly with lightning-like flickers indicating electrical contact, sparks, and flow of electrons.',
    signHandshape: 'Bent X/Index Fingers',
    signMotion: 'Rapid alternating electrical taps',
    signLocation: 'Mid-chest space',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Voltage', 'Current', 'Resistance', 'Electron'],
    tags: ['electricity', 'current', 'voltage', 'circuit', 'charge']
  },
  {
    id: 'water_cycle',
    term: 'Water Cycle (Hydrology)',
    category: 'Physics',
    photoUrl: 'https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=600&auto=format&fit=crop&q=80',
    description: 'The continuous biogeochemical biogeography process cycling water throughout the Earth and atmosphere through Evaporation, Condensation, Precipitation, and Collection.',
    googleInfo: 'Google Knowledge Graph: The water cycle, also known as the hydrologic cycle, describes the continuous movement of water on, above, and below the surface of the Earth.',
    example: 'Solar heat evaporates water from oceans, forming clouds that later precipitate as rainfall.',
    hindiTerm: 'जल चक्र',
    kannadaTerm: 'ಜಲ ಚಕ್ರ',
    signGesture: 'Wavy fingers rise upward (evaporation), gather into a curved cloud shape, and tap downward as raindrops in a complete continuous circle.',
    signHandshape: 'Undulating water fingers to downward tapping raindrops',
    signMotion: 'Circular continuous cycle',
    signLocation: 'Lower chest to above head in full arc',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Evaporation', 'Condensation', 'Precipitation', 'Atmosphere'],
    tags: ['water cycle', 'rain', 'clouds', 'evaporation', 'weather']
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 4. CHEMISTRY & MATTER
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: 'atom',
    term: 'Atom & Subatomic Particles',
    category: 'Chemistry',
    photoUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=600&auto=format&fit=crop&q=80',
    description: 'The smallest unit of ordinary matter that forms a chemical element. Atoms consist of a dense central nucleus of protons and neutrons surrounded by a cloud of orbiting electrons.',
    googleInfo: 'Google Knowledge Graph: An atom is a particle of matter that uniquely defines a chemical element. It consists of a central nucleus surrounded by one or more negatively charged electrons.',
    example: 'A water molecule (H₂O) consists of two hydrogen atoms bonded to one oxygen atom.',
    hindiTerm: 'परमाणु',
    kannadaTerm: 'ಪರಮಾಣು',
    signGesture: 'Left index finger holds a stationary central point (nucleus) while right index finger traces rapid elliptical orbits around it.',
    signHandshape: 'Pointed index nucleus + Orbiting pointer',
    signMotion: 'Continuous elliptical orbital revolution',
    signLocation: 'Mid-chest plane',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Proton', 'Neutron', 'Electron', 'Molecule'],
    tags: ['atom', 'nucleus', 'orbit', 'electron', 'element', 'chemistry']
  },
  {
    id: 'chemical_reaction',
    term: 'Chemical Reaction',
    category: 'Chemistry',
    photoUrl: 'https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?w=600&auto=format&fit=crop&q=80',
    description: 'A process that leads to the chemical transformation of one set of substances (reactants) to another (products) by breaking and reforming chemical bonds.',
    googleInfo: 'Google Knowledge Graph: A chemical reaction is a process that involves rearrangement of the molecular or ionic structure of a substance, as opposed to a change in physical form.',
    example: 'Baking soda reacting with vinegar produces bubbling carbon dioxide gas and water.',
    hindiTerm: 'रासायनिक अभिक्रिया',
    kannadaTerm: 'ರಾಸಾಯನಿಕ ಕ್ರಿಯೆ',
    signGesture: 'Two open palms face inward, swirl toward each other, and interlock fingers, transforming dynamically into an entirely new hand configuration.',
    signHandshape: 'Opposing open palms swirling into bonded interlock',
    signMotion: 'Circular swirl and interlock transformation',
    signLocation: 'Chest level',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Reactant', 'Product', 'Catalyst', 'Bonds'],
    tags: ['reaction', 'reactant', 'product', 'compound', 'transformation']
  },
  {
    id: 'periodic_table',
    term: 'Periodic Table of Elements',
    category: 'Chemistry',
    photoUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=600&auto=format&fit=crop&q=80',
    description: 'A tabular arrangement of all 118 known chemical elements organized by atomic number, electron configuration, and recurring chemical properties into periods and groups.',
    googleInfo: 'Google Knowledge Graph: The periodic table is a tabular display of chemical elements widely used in chemistry, physics, and other sciences to predict element behaviors.',
    example: 'Gold (Au), Carbon (C), and Oxygen (O) are key elements cataloged on the periodic table.',
    hindiTerm: 'आवर्त सारणी',
    kannadaTerm: 'ಆವರ್ತಕ ಕೋಷ್ಟಕ',
    signGesture: 'Both hands outline a large grid rectangular frame in the air, followed by fingers pointing sequentially to discrete cell boxes.',
    signHandshape: 'L-Frames mapping grid rectangle + Pointing index',
    signMotion: 'Tracing wide matrix grid',
    signLocation: 'Neutral signing space in front of torso',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Elements', 'Atomic Number', 'Groups', 'Periods'],
    tags: ['periodic table', 'elements', 'metals', 'atomic number', 'chemistry']
  },
  {
    id: 'acid_base',
    term: 'Acids, Bases & pH Scale',
    category: 'Chemistry',
    photoUrl: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?w=600&auto=format&fit=crop&q=80',
    description: 'Chemical classification measuring hydrogen ion activity. Acids have a pH below 7 (sour, release H+), neutral is 7 (pure water), and bases have a pH above 7 (slippery, accept H+).',
    googleInfo: 'Google Knowledge Graph: The pH scale measures how acidic or basic a water-based solution is, running from 0 (strongly acidic) to 14 (strongly alkaline).',
    example: 'Lemon juice is acidic (pH ~2), while soap solution is alkaline/basic (pH ~10).',
    hindiTerm: 'अम्ल, क्षार एवं पीएच पैमाना',
    kannadaTerm: 'ಆಮ್ಲಗಳು, ಕ್ಷಾರಗಳು ಮತ್ತು pH',
    signGesture: 'Left hand holds a flat balancing tray scale while right hand mimics dropping liquid drops from a pipette, showing color test reaction.',
    signHandshape: 'Scale balance base + Pipette dropper',
    signMotion: 'Gentle tilting balance and dropping motion',
    signLocation: 'Mid-chest plane',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['pH Scale', 'Neutralization', 'Indicator', 'Litmus'],
    tags: ['acid', 'base', 'ph', 'chemistry', 'solution']
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 5. MATHEMATICS & GEOMETRY
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: 'equation',
    term: 'Equation & Equality',
    category: 'Mathematics',
    photoUrl: 'https://images.unsplash.com/photo-1635070041409-e63e783ee3c1?w=600&auto=format&fit=crop&q=80',
    description: 'A mathematical statement asserting the exact equality of two mathematical expressions, linked by an equals sign (=), used to solve for unknown variables.',
    googleInfo: 'Google Knowledge Graph: An equation is a formula that asserts the equality of two expressions, by connecting them with the equals sign =.',
    example: 'Solving the linear equation 2x + 6 = 14 reveals that x = 4.',
    hindiTerm: 'समीकरण एवं समानता',
    kannadaTerm: 'ಸಮೀಕರಣ',
    signGesture: 'Two horizontal index fingers held parallel to each other in front of chest to form the equals sign (=), balanced symmetrically on both sides.',
    signHandshape: 'Dual Parallel Index Fingers',
    signMotion: 'Balanced parallel pulse',
    signLocation: 'Mid-chest level',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Variable', 'Equality', 'Algebra', 'Solution'],
    tags: ['equation', 'algebra', 'equals', 'math', 'formula']
  },
  {
    id: 'fraction',
    term: 'Fraction (Numerator / Denominator)',
    category: 'Mathematics',
    photoUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=600&auto=format&fit=crop&q=80',
    description: 'A numerical quantity that represents a part of a whole, written as one number (numerator) over another (denominator) separated by a horizontal fraction bar.',
    googleInfo: 'Google Knowledge Graph: A fraction represents a numerical value that is a part of a whole, consisting of a numerator displayed above a fraction line and a non-zero denominator below.',
    example: 'In the fraction 3/4, 3 indicates three parts chosen out of four equal total parts.',
    hindiTerm: 'भिन्न (अंश और हर)',
    kannadaTerm: 'ಭಿನ್ನರಾಶಿ',
    signGesture: 'Right hand displays the numerator number, slices horizontally as the fraction dividing line, then drops down to show the denominator number.',
    signHandshape: 'Upper number digit + Flat horizontal slice + Lower digit',
    signMotion: 'Tiered vertical slicing progression',
    signLocation: 'Chest to abdomen descending',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Numerator', 'Denominator', 'Decimal', 'Ratio'],
    tags: ['fraction', 'division', 'ratio', 'numerator', 'denominator']
  },
  {
    id: 'pythagoras_theorem',
    term: 'Pythagoras Theorem',
    category: 'Mathematics',
    photoUrl: 'https://images.unsplash.com/photo-1596495578065-6e0763fa1178?w=600&auto=format&fit=crop&q=80',
    description: 'A fundamental geometric theorem stating that in any right-angled triangle, the area of the square on the hypotenuse equals the sum of the squares on the other two sides (a² + b² = c²).',
    googleInfo: 'Google Knowledge Graph: In mathematics, the Pythagorean theorem states that in a right-angled triangle, the square of the hypotenuse is equal to the sum of the squares of the other two sides.',
    example: 'In a 3-4-5 right triangle: 3² + 4² = 9 + 16 = 25 = 5².',
    hindiTerm: 'पाइथागोरस प्रमेय',
    kannadaTerm: 'ಪೈಥಾಗೊರಸ್ ಪ್ರಮೇಯ',
    signGesture: 'Both index fingers trace the vertical and base legs of a right-angled triangle, then slide along the diagonal hypotenuse with precision.',
    signHandshape: 'Pointing Index Fingers tracing geometric contours',
    signMotion: 'L-shape followed by diagonal hypotenuse slide',
    signLocation: 'Signing space before chest',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Hypotenuse', 'Right Triangle', 'Geometry', 'Square Root'],
    tags: ['pythagoras', 'triangle', 'geometry', 'hypotenuse', 'theorem']
  },
  {
    id: 'probability',
    term: 'Probability & Statistics',
    category: 'Mathematics',
    photoUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600&auto=format&fit=crop&q=80',
    description: 'The branch of mathematics dealing with numerical descriptions of how likely an event is to occur, or how likely it is that a proposition is true, quantified between 0 and 1.',
    googleInfo: 'Google Knowledge Graph: Probability is the branch of mathematics concerning numerical descriptions of how likely an event is to occur, or how likely it is that a proposition is true.',
    example: 'Tossing a balanced coin yields a 0.5 (or 50%) probability of landing heads.',
    hindiTerm: 'प्रायिकता एवं सांख्यिकी',
    kannadaTerm: 'ಸಂಭಾವ್ಯತೆ ಮತ್ತು ಅಂಕಿಅಂಶ',
    signGesture: 'Hand mimics flipping a coin upward into the air and catching it gently onto the back of the other hand with an inquiring tilt of the head.',
    signHandshape: 'Coin flip thumb snap to flat palm catch',
    signMotion: 'Upward thumb flick and palm catch',
    signLocation: 'Lower chest to chin level',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Outcome', 'Event', 'Statistics', 'Sample Space'],
    tags: ['probability', 'chance', 'statistics', 'random', 'odds']
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 6. COMPUTER SCIENCE & ARTIFICIAL INTELLIGENCE
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: 'algorithm',
    term: 'Algorithm & Step Logic',
    category: 'Computer Science',
    photoUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80',
    description: 'A finite, unambiguous sequence of computational instructions designed to solve a specific problem, process data, or perform automated reasoning.',
    googleInfo: 'Google Knowledge Graph: In mathematics and computer science, an algorithm is a finite sequence of rigorous instructions, typically used to solve a class of specific problems or compute.',
    example: 'Sorting algorithms like QuickSort arrange unsorted arrays into numerical order efficiently.',
    hindiTerm: 'एल्गोरिद्म (कलन विधि)',
    kannadaTerm: 'ಅಲ್ಗಾರಿದಮ್',
    signGesture: 'Left flat hand serves as an open instruction sheet; right index finger moves down in sequential tiered increments indicating ordered logical execution.',
    signHandshape: 'Flat Book Base + Stepping Index Finger',
    signMotion: 'Step-by-step descending horizontal taps',
    signLocation: 'Mid-chest plane',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Flowchart', 'Code', 'Data Structure', 'Time Complexity'],
    tags: ['algorithm', 'programming', 'logic', 'steps', 'computation']
  },
  {
    id: 'binary_search',
    term: 'Binary Search (Divide & Conquer)',
    category: 'Computer Science',
    photoUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&auto=format&fit=crop&q=80',
    description: 'A logarithmic search algorithm that finds the position of a target key in a sorted array by repeatedly dividing the search space in half (O(log n) efficiency).',
    googleInfo: 'Google Knowledge Graph: Binary search, also known as half-interval search, finds the position of a target value within a sorted array by comparing the target value to the middle element.',
    example: 'Searching a million phone numbers requires at most 20 comparisons using binary search.',
    hindiTerm: 'द्वि-आधारी खोज (बाइनरी सर्च)',
    kannadaTerm: 'ಬೈನರಿ ಸರ್ಚ್',
    signGesture: 'Both hands span a sorted distance in the air, then right flat hand cleanly chops the middle in half, discarding one side and repeating.',
    signHandshape: 'Parallel Span Hands to Clean Vertical Divider Chop',
    signMotion: 'Halving chop and dismiss motion',
    signLocation: 'Wide mid-chest plane',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Sorting', 'Array', 'Logarithm', 'Search Tree'],
    tags: ['binary search', 'algorithm', 'search', 'array', 'divide and conquer']
  },
  {
    id: 'computer_network',
    term: 'Computer Network & Internet',
    category: 'Computer Science',
    photoUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80',
    description: 'A digital telecommunications network allowing nodes (computers, routers, servers) to share resources, send packets, and communicate using internet protocols (TCP/IP).',
    googleInfo: 'Google Knowledge Graph: A computer network is a set of computers sharing resources located on or provided by network nodes, transmitting digital data over wireless or cable connections.',
    example: 'The World Wide Web is an interconnected global mesh network of web servers and browsers.',
    hindiTerm: 'कंप्यूटर नेटवर्क एवं इंटरनेट',
    kannadaTerm: 'ಕಂಪ್ಯೂಟರ್ ನೆಟ್‌ವರ್ಕ್',
    signGesture: 'Fingers of both hands interlock at the tips like a mesh lattice, pulsing with gentle outward vibrations showing active packet exchange.',
    signHandshape: 'Interlocked Mesh Fingers',
    signMotion: 'Pulsing interwoven vibration',
    signLocation: 'Center chest level',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Internet', 'Router', 'Packet', 'Protocol'],
    tags: ['network', 'internet', 'lan', 'router', 'data transfer']
  },
  {
    id: 'database',
    term: 'Database & Cloud Storage',
    category: 'Computer Science',
    photoUrl: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=600&auto=format&fit=crop&q=80',
    description: 'An organized, indexed electronic collection of structured data managed by a DBMS (e.g. PostgreSQL, MongoDB) supporting rapid querying, storage, and transactions.',
    googleInfo: 'Google Knowledge Graph: In computing, a database is an organized collection of data stored and accessed electronically, usually controlled by a database management system.',
    example: 'Student grades and attendance records are securely stored inside a relational SQL database.',
    hindiTerm: 'डेटाबेस एवं क्लाउड स्टोरेज',
    kannadaTerm: 'ಡೇಟಾಬೇಸ್',
    signGesture: 'Both curved hands stack vertically one atop another, forming the cylindrical multi-tier silhouette of a database server rack.',
    signHandshape: 'Curved C-Disks stacking vertically',
    signMotion: 'Tiered downward stacking motion',
    signLocation: 'Upper chest to abdomen',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Normalization', 'Table', 'Query', 'Primary Key'],
    tags: ['database', 'sql', 'storage', 'tables', 'data']
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 7. ENGLISH & LINGUISTICS
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: 'metaphor',
    term: 'Metaphor & Figurative Language',
    category: 'English',
    photoUrl: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=600&auto=format&fit=crop&q=80',
    description: 'A figure of speech that, for rhetorical effect, directly refers to one thing by mentioning another, asserting an implicit comparison without using "like" or "as".',
    googleInfo: 'Google Knowledge Graph: A metaphor is a figure of speech that, for rhetorical effect, directly refers to one thing by mentioning another, identifying similarities between two concepts.',
    example: '"The classroom was a bustling beehive of active learning" is a vibrant metaphor.',
    hindiTerm: 'रूपक अलंकार',
    kannadaTerm: 'ರೂಪಕಾಲಂಕಾರ',
    signGesture: 'Index finger points to one concept, then bridges across horizontally into an equality gesture, seamlessly linking both ideas together.',
    signHandshape: 'Pointing Index bridging to Parallel Equality Palms',
    signMotion: 'Horizontal bridging arc',
    signLocation: 'Mid-chest signing space',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Simile', 'Idiom', 'Poetry', 'Imagery'],
    tags: ['metaphor', 'grammar', 'english', 'literature', 'figure of speech']
  },
  {
    id: 'grammar_syntax',
    term: 'Grammar and Sentence Syntax',
    category: 'English',
    photoUrl: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=600&auto=format&fit=crop&q=80',
    description: 'The structural rules governing the composition of clauses, phrases, and words in any given natural language (e.g. Subject-Verb-Object in English, or Time-Topic-Comment in ISL).',
    googleInfo: 'Google Knowledge Graph: Syntax is the study of how words and morphemes combine to form larger units such as phrases and sentences, core to grammar systems.',
    example: 'Understanding syntax helps deaf students transition smoothly between ISL word order and written English.',
    hindiTerm: 'व्याकरण और वाक्य रचना',
    kannadaTerm: 'ವ್ಯಾಕರಣ ಮತ್ತು ವಾಕ್ಯ ರಚನೆ',
    signGesture: 'Both index fingers outline sentence lines horizontally in the air, then adjust blocks into structured sequential order.',
    signHandshape: 'Pointing fingers framing structured lines',
    signMotion: 'Horizontal tracing and sorting',
    signLocation: 'Lower chest signing space',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Noun', 'Verb', 'Sentence', 'Linguistics'],
    tags: ['grammar', 'syntax', 'language', 'english', 'sentence']
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 8. GENERAL ACADEMIC RESEARCH
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: 'hypothesis',
    term: 'Hypothesis & Inquiry',
    category: 'General Academic',
    photoUrl: 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?w=600&auto=format&fit=crop&q=80',
    description: 'A proposed explanation or educated guess made on the basis of limited evidence as a starting point for further empirical investigation and experimental testing.',
    googleInfo: 'Google Knowledge Graph: A hypothesis is a proposed explanation for a phenomenon. For a hypothesis to be a scientific hypothesis, the scientific method requires that one can test it.',
    example: 'The students formulated a testable hypothesis regarding plant growth under blue LED light.',
    hindiTerm: 'परिकल्पना (अनुमान)',
    kannadaTerm: 'ಊಹೆ / ಸಿದ್ಧಾಂತ',
    signGesture: 'Right index finger touches temple in contemplative thought, then sweeps forward to tap an inquisitive mark onto the open left palm.',
    signHandshape: 'Temple touch index to open palm question tap',
    signMotion: 'Thought tap to inquiry presentation',
    signLocation: 'Temple to mid-chest',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Experiment', 'Evidence', 'Conclusion', 'Theory'],
    tags: ['hypothesis', 'science', 'research', 'experiment', 'method']
  },
  {
    id: 'analysis',
    term: 'Analysis & Data Evaluation',
    category: 'General Academic',
    photoUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80',
    description: 'The process of breaking a complex topic or substance into smaller parts in order to gain a better understanding of it, utilizing critical evaluation and quantitative metrics.',
    googleInfo: 'Google Knowledge Graph: Analysis is the process of breaking a complex topic or substance into smaller parts in order to gain a better understanding of it.',
    example: 'Statistical analysis of exam test scores revealed significant learning gains.',
    hindiTerm: 'विश्लेषण एवं मूल्यांकन',
    kannadaTerm: 'ವಿಶ್ಲೇಷಣೆ',
    signGesture: 'Curved clawed hands separate a cluster outward into individual examined pieces, inspecting each component with careful eye gaze.',
    signHandshape: 'Curved Claws separating into discrete units',
    signMotion: 'Outward dividing decomposition',
    signLocation: 'Center chest plane',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Evaluation', 'Interpretation', 'Data', 'Synthesis'],
    tags: ['analysis', 'investigation', 'critical thinking', 'research']
  },
  {
    id: 'conclusion',
    term: 'Conclusion & Summary',
    category: 'General Academic',
    photoUrl: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=600&auto=format&fit=crop&q=80',
    description: 'The final decision, deduction, or result reached through reasoning and examination of all collected experimental evidence and logical premises.',
    googleInfo: 'Google Knowledge Graph: In logic and essay writing, a conclusion is a proposition reached through reasoning from premises and experimental synthesis.',
    example: 'The research paper concluded that visual sign lessons enhance concept retention by 42%.',
    hindiTerm: 'निष्कर्ष एवं परिणाम',
    kannadaTerm: 'ತೀರ್ಮಾನ',
    signGesture: 'Both flat hands sweep inward from opposite sides and clap together firmly in front of the chest, decisively sealing the argument.',
    signHandshape: 'Opposing Flat Palms closing together',
    signMotion: 'Decisive closing clap at center',
    signLocation: 'Mid-chest center',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Summary', 'Result', 'Deduction', 'Findings'],
    tags: ['conclusion', 'final', 'summary', 'results', 'academic']
  },
  {
    id: 'definition',
    term: 'Definition & Glossary',
    category: 'General Academic',
    photoUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=600&auto=format&fit=crop&q=80',
    description: 'A formal statement of the exact meaning of a word, phrase, or academic concept, setting clear boundaries around its precise scope and usage.',
    googleInfo: 'Google Knowledge Graph: A definition is a statement of the meaning of a term (a word, phrase, or other set of symbols).',
    example: 'Always review the glossary definition before attempting the exam question.',
    hindiTerm: 'परिभाषा एवं शब्दावली',
    kannadaTerm: 'ವ್ಯಾಖ್ಯಾನ',
    signGesture: 'Thumb and index fingers pinch small boundaries in the air around an invisible word, fixing its exact scope clearly and definitively.',
    signHandshape: 'Precision F-Pinch bounding frame',
    signMotion: 'Double boundary framing tap',
    signLocation: 'Chin / Eye level',
    videoSource: 'ISLRTC Academic Corpus',
    relatedTerms: ['Meaning', 'Glossary', 'Term', 'Explanation'],
    tags: ['definition', 'meaning', 'term', 'concept', 'academic']
  }
];

// ─── BOOKMARK & HELPER FUNCTIONS ─────────────────────────────────────────────
const SignBridgeBookmarks = {
  get() {
    try {
      return JSON.parse(localStorage.getItem('sb_bookmarks') || '[]');
    } catch {
      return [];
    }
  },
  isBookmarked(id) {
    return this.get().includes(id);
  },
  toggle(id) {
    const list = this.get();
    const idx = list.indexOf(id);
    let newState = false;
    if (idx >= 0) {
      list.splice(idx, 1);
      newState = false;
    } else {
      list.push(id);
      newState = true;
    }
    localStorage.setItem('sb_bookmarks', JSON.stringify(list));
    return newState;
  }
};

function searchISL(query) {
  if (!query || !query.trim()) return ISL_DATABASE;
  const q = query.toLowerCase().trim();
  return ISL_DATABASE.filter(entry => {
    return (
      entry.term.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      (entry.googleInfo && entry.googleInfo.toLowerCase().includes(q)) ||
      entry.tags.some(t => t.includes(q)) ||
      entry.category.toLowerCase().includes(q) ||
      entry.hindiTerm.includes(q) ||
      entry.kannadaTerm.includes(q)
    );
  });
}

function findISLEntry(keyword) {
  if (!keyword) return null;
  const k = keyword.toLowerCase().trim();
  let entry = ISL_DATABASE.find(e => e.term.toLowerCase() === k);
  if (entry) return entry;
  entry = ISL_DATABASE.find(e => e.tags.some(t => t === k));
  if (entry) return entry;
  entry = ISL_DATABASE.find(e => e.term.toLowerCase().includes(k) || e.tags.some(t => t.includes(k)));
  return entry || null;
}

function getISLCategories() {
  return [
    'All',
    'Everyday Signs',
    'Biology',
    'Physics',
    'Chemistry',
    'Mathematics',
    'Computer Science',
    'English',
    'General Academic',
    'Bookmarks'
  ];
}

function getISLByCategory(category) {
  if (!category || category === 'All') return ISL_DATABASE;
  if (category === 'Bookmarks') {
    const bmarks = SignBridgeBookmarks.get();
    return ISL_DATABASE.filter(e => bmarks.includes(e.id));
  }
  return ISL_DATABASE.filter(e => e.category === category);
}
