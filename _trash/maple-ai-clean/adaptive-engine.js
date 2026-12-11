/**
 * Maple AI - Dynamic Adaptive Question Generation System
 * Generates highly variable, randomized, emotionally-safe learning experiences
 * while tracking internal behaviors to create Learning Profiles.
 */

// ---------------------------------------------------------
// 🧠 ADAPTIVE BEHAVIOR TRACKING SYSTEM
// ---------------------------------------------------------
const BehaviorTracker = {
    startTime: 0,
    totalTime: 0,
    hesitations: 0, 
    fastAnswers: 0, 
    retries: 0,
    currentQuestionStartTime: 0,

    startSession: function() {
        this.startTime = Date.now();
        this.totalTime = 0;
        this.hesitations = 0;
        this.fastAnswers = 0;
        this.retries = 0;
    },

    startQuestion: function() {
        this.currentQuestionStartTime = Date.now();
    },

    recordAnswer: function() {
        const timeTaken = (Date.now() - this.currentQuestionStartTime) / 1000;
        this.totalTime += timeTaken;
        if (timeTaken > 8) this.hesitations++;
        if (timeTaken < 3) this.fastAnswers++;
    },

    analyzeProfile: function() {
        let profile = "Guided Learner";
        let desc = "You take a steady approach to learning, preferring to carefully consider options before moving forward.";

        if (this.fastAnswers > this.hesitations) {
            profile = "Focus Burst Learner";
            desc = "You process information quickly in short, energetic bursts, making fast intuitive connections.";
        } else if (this.hesitations > 2) {
            profile = "Calm Pace Learner";
            desc = "You thrive in a relaxed environment, taking your time to deeply understand patterns without rushing.";
        } else {
            profile = "Visual Explorer";
            desc = "You engage well with visual elements and maintain a balanced, curious pace during observation tasks.";
        }

        return { title: profile, desc: desc };
    }
};

// ---------------------------------------------------------
// 🧪 DOMAIN STRUCTURE & RANDOMIZATION POOLS
// ---------------------------------------------------------

const DomainData = {
    'Science': {
        color: '#0ea5e9', icon: 'ph-flask',
        subjects: ['plants', 'space', 'weather', 'human body', 'ecosystems'],
        activities: ['visual reasoning', 'pattern recognition', 'cause/effect'],
        videos: ['x1MhwHEXhE8', '8mve0Ucco3Q', 'hMg0ls1AcxA', '_7dMAje8oVQ'],
        templates: [
            {
                q: "If a {subject} is placed in complete darkness, what is the most likely observation?",
                options: ["It will slowly adapt to use less energy", "It will rapidly change color", "It will begin to shrink immediately", "It will stretch to find light"],
                correct: "It will stretch to find light",
                explanation: "This is called etiolation. Organisms will rapidly stretch their structure trying to reach a light source before they run out of stored energy."
            },
            {
                q: "Look at this sequence regarding {subject}. Which outcome naturally follows?",
                options: ["Gradual growth", "Sudden stop", "Reverse cycle", "Continuous loop"],
                correct: "Continuous loop",
                explanation: "In nature, most systems operate in continuous feedback loops rather than suddenly stopping."
            }
        ]
    },
    'Language': {
        color: '#ec4899', icon: 'ph-translate',
        subjects: ['a bustling city', 'a quiet forest', 'a magical library', 'a busy kitchen'],
        activities: ['storytelling understanding', 'sentence arrangement', 'vocabulary comfort'],
        videos: ['nFwvO3wVwI8', 'sRptMqvv5X0', 'HwQG88bH89A'],
        templates: [
            {
                q: "Read this snippet about {subject}. What emotional tone does it set?",
                options: ["Calm and reflective", "Energetic and chaotic", "Mysterious and dark", "Joyful and bright"],
                correct: "Energetic and chaotic",
                explanation: "Descriptive words related to busy environments often convey an energetic, chaotic tone."
            }
        ]
    },
    'JEE': {
        color: '#f59e0b', icon: 'ph-atom',
        subjects: ['kinematics', 'thermodynamics', 'organic chemistry', 'calculus'],
        activities: ['logic patterns', 'sequence detection', 'low-pressure reasoning'],
        videos: ['t_ispmW03PI', 'V0m2k8xrqns', '8mve0Ucco3Q'],
        templates: [
            {
                q: "When approaching a complex problem involving {subject}, what is the best first step?",
                options: ["Write down all known variables", "Guess the final formula", "Start calculating immediately", "Skip it"],
                correct: "Write down all known variables",
                explanation: "Identifying knowns and unknowns (given/find) reduces cognitive load and reveals which formulas are actually applicable."
            }
        ]
    },
    'NEET': {
        color: '#10b981', icon: 'ph-heartbeat',
        subjects: ['cellular biology', 'human anatomy', 'genetics'],
        activities: ['visual identification', 'cause/effect'],
        videos: ['hMg0ls1AcxA', 'x1MhwHEXhE8', '_7dMAje8oVQ'],
        templates: [
            {
                q: "In {subject}, if an enzyme is exposed to extreme heat, what naturally occurs?",
                options: ["It works faster", "It changes shape (denatures)", "It multiplies", "It freezes"],
                correct: "It changes shape (denatures)",
                explanation: "Proteins and enzymes are sensitive to high temperatures, which break their bonds and alter their functional shape."
            }
        ]
    },
    'KCET': {
        color: '#3b82f6', icon: 'ph-graduation-cap',
        subjects: ['matrices', 'vectors', 'algebra'],
        activities: ['pattern recognition', 'speed math'],
        videos: ['V0m2k8xrqns', 't_ispmW03PI'],
        templates: [
            {
                q: "For a question in {subject}, recognizing the pattern early helps you do what?",
                options: ["Eliminate two wrong options immediately", "Calculate every step", "Draw a graph", "Guess randomly"],
                correct: "Eliminate two wrong options immediately",
                explanation: "Competitive exams reward the process of elimination. Finding the pattern lets you discard impossible answers without full calculation."
            }
        ]
    },
    'UPSC': {
        color: '#8b5cf6', icon: 'ph-bank',
        subjects: ['historical events', 'economic policies', 'geography'],
        activities: ['contextual reasoning', 'historical analysis'],
        videos: ['_7dMAje8oVQ', '8mve0Ucco3Q'],
        templates: [
            {
                q: "When analyzing {subject}, what is the most critical factor to consider?",
                options: ["The exact date", "The socio-economic context", "The names of everyone involved", "The geographical coordinates"],
                correct: "The socio-economic context",
                explanation: "UPSC focuses on 'why' and 'how'. Understanding the broader socio-economic context is more important than rote memorization of dates."
            }
        ]
    },
    'SAT': {
        color: '#ef4444', icon: 'ph-pencil-line',
        subjects: ['reading comprehension', 'data interpretation', 'grammar rules'],
        activities: ['passage analysis', 'graph reading'],
        videos: ['t_ispmW03PI', 'HwQG88bH89A'],
        templates: [
            {
                q: "When tackling a dense reading passage about {subject}, what should you read first?",
                options: ["The introductory blurb and questions", "The very last sentence", "Every word slowly", "Just the middle paragraph"],
                correct: "The introductory blurb and questions",
                explanation: "The intro blurb gives you the context, and skimming the questions beforehand tells you exactly what to look for in the passage."
            }
        ]
    },
    'IELTS': {
        color: '#0ea5e9', icon: 'ph-globe',
        subjects: ['an academic lecture', 'a daily conversation', 'a graph description'],
        activities: ['listening comprehension', 'speaking fluency'],
        videos: ['8mve0Ucco3Q', 'sRptMqvv5X0'],
        templates: [
            {
                q: "If you lose your train of thought while discussing {subject}, what is the best strategy?",
                options: ["Stop talking entirely", "Use a filler phrase like 'What I mean to say is...'", "Apologize repeatedly", "Switch to your native language"],
                correct: "Use a filler phrase like 'What I mean to say is...'",
                explanation: "Fluency is about keeping the conversation going smoothly. Native speakers use filler phrases to buy time while thinking."
            }
        ]
    },
    'General Learning': {
        color: '#10b981', icon: 'ph-globe-hemisphere-west',
        subjects: ['daily travel', 'cooking a meal', 'planting a garden'],
        activities: ['real-life reasoning', 'memory games'],
        videos: ['hMg0ls1AcxA', '8mve0Ucco3Q'],
        templates: [
            {
                q: "When you are {subject}, what is usually the most important first step?",
                options: ["Gathering materials", "Checking the time", "Asking for help", "Jumping right in"],
                correct: "Gathering materials",
                explanation: "Preparation (like 'mise en place' in cooking) ensures you don't scramble for things later."
            }
        ]
    },
    'Creative Skills': {
        color: '#8b5cf6', icon: 'ph-palette',
        subjects: ['a futuristic city', 'an underwater kingdom'],
        activities: ['imagination prompts', 'visual association'],
        videos: ['V0m2k8xrqns', 't_ispmW03PI'],
        templates: [
            { q: "If you were designing {subject}, what color palette feels most appropriate?", options: ["Neon and vibrant", "Soft pastels", "Dark and moody", "Earthy and warm"], correct: "Neon and vibrant", explanation: "Futuristic or fantastical settings often utilize high-contrast, neon colors to establish a sense of otherworldly energy." },
            { q: "Which art movement is known for using dream-like imagery?", options: ["Surrealism", "Cubism", "Realism", "Impressionism"], correct: "Surrealism", explanation: "Surrealism, led by artists like Salvador Dalí, focused on unlocking the creative potential of the unconscious mind." },
            { q: "What is the primary color theory principle behind complementary colors?", options: ["They are opposite on the color wheel", "They are next to each other", "They share the same hue", "They are all warm tones"], correct: "They are opposite on the color wheel", explanation: "Complementary colors sit opposite each other on the color wheel, creating maximum contrast and visual impact." },
            { q: "In visual storytelling, what does 'rule of thirds' help with?", options: ["Creating balanced compositions", "Choosing colors", "Selecting fonts", "Mixing audio"], correct: "Creating balanced compositions", explanation: "The rule of thirds divides the frame into a 3x3 grid, placing key elements along the lines for a more engaging composition." },
            { q: "Which technique creates the illusion of depth on a flat surface?", options: ["Perspective drawing", "Color blocking", "Stippling", "Cross-hatching"], correct: "Perspective drawing", explanation: "Perspective drawing uses vanishing points and converging lines to simulate three-dimensional depth on a 2D surface." }
        ]
    },
    'Mathematics': {
        color: '#3b82f6', icon: 'ph-calculator',
        subjects: ['arithmetic', 'geometry', 'fractions', 'algebra basics'],
        activities: ['problem solving', 'pattern recognition'],
        videos: ['t_ispmW03PI', 'V0m2k8xrqns'],
        templates: [
            { q: "What is 15 × 12?", options: ["180", "170", "160", "190"], correct: "180", explanation: "15 × 12 = 15 × 10 + 15 × 2 = 150 + 30 = 180. Breaking numbers makes multiplication easier!" },
            { q: "A triangle has angles 60° and 80°. What is the third angle?", options: ["40°", "50°", "30°", "60°"], correct: "40°", explanation: "The sum of angles in a triangle is always 180°. So 180 - 60 - 80 = 40°." },
            { q: "What is 3/4 + 1/2?", options: ["5/4", "4/6", "3/6", "2/4"], correct: "5/4", explanation: "Convert 1/2 to 2/4, then 3/4 + 2/4 = 5/4 or 1¼." },
            { q: "If x + 7 = 15, what is x?", options: ["8", "7", "9", "22"], correct: "8", explanation: "Subtract 7 from both sides: x = 15 - 7 = 8." },
            { q: "What is the perimeter of a rectangle with length 8 cm and width 5 cm?", options: ["26 cm", "40 cm", "13 cm", "30 cm"], correct: "26 cm", explanation: "Perimeter = 2 × (length + width) = 2 × (8 + 5) = 26 cm." }
        ]
    },
    'EVS': {
        color: '#10b981', icon: 'ph-leaf',
        subjects: ['plants', 'animals', 'water cycle', 'environment'],
        activities: ['observation', 'nature study'],
        videos: ['hMg0ls1AcxA', '8mve0Ucco3Q'],
        templates: [
            { q: "Which part of a plant makes food using sunlight?", options: ["Leaves", "Roots", "Stem", "Flower"], correct: "Leaves", explanation: "Leaves contain chlorophyll which captures sunlight to make food through photosynthesis." },
            { q: "What do we call animals that eat only plants?", options: ["Herbivores", "Carnivores", "Omnivores", "Decomposers"], correct: "Herbivores", explanation: "Herbivores like cows, rabbits, and deer eat only plants for their nutrition." },
            { q: "Where does rain come from?", options: ["Clouds formed by evaporated water", "Rivers flowing upward", "Mountains releasing water", "The moon pulling water"], correct: "Clouds formed by evaporated water", explanation: "The sun heats water from oceans and rivers, it evaporates into clouds, and falls back as rain — this is the water cycle!" },
            { q: "Which of these is a renewable source of energy?", options: ["Solar energy", "Coal", "Petrol", "Natural gas"], correct: "Solar energy", explanation: "Solar energy comes from the sun and will never run out, unlike fossil fuels which are limited." },
            { q: "Why should we plant more trees?", options: ["They give us oxygen and clean air", "They make roads wider", "They produce electricity", "They stop earthquakes"], correct: "They give us oxygen and clean air", explanation: "Trees absorb carbon dioxide and release oxygen. They also provide shade, prevent soil erosion, and support wildlife." }
        ]
    },
    'Science Basics': {
        color: '#0ea5e9', icon: 'ph-flask',
        subjects: ['matter', 'energy', 'forces', 'simple machines'],
        activities: ['experiments', 'observation'],
        videos: ['x1MhwHEXhE8', 'hMg0ls1AcxA'],
        templates: [
            { q: "What are the three states of matter?", options: ["Solid, Liquid, Gas", "Hot, Cold, Warm", "Big, Small, Medium", "Hard, Soft, Smooth"], correct: "Solid, Liquid, Gas", explanation: "Matter exists in three main states. Ice is solid, water is liquid, and steam is gas — all are H₂O!" },
            { q: "What force pulls everything toward the Earth?", options: ["Gravity", "Magnetism", "Friction", "Electricity"], correct: "Gravity", explanation: "Gravity is the invisible force that pulls all objects toward the center of the Earth. It's why things fall down!" },
            { q: "Which simple machine is a ramp?", options: ["Inclined plane", "Lever", "Pulley", "Wheel and axle"], correct: "Inclined plane", explanation: "An inclined plane (ramp) makes it easier to move heavy objects upward by spreading the effort over a longer distance." },
            { q: "What type of energy does a moving car have?", options: ["Kinetic energy", "Potential energy", "Sound energy", "Chemical energy"], correct: "Kinetic energy", explanation: "Any object in motion has kinetic energy. The faster it moves, the more kinetic energy it has." },
            { q: "What happens when you heat ice?", options: ["It melts into water", "It becomes harder", "It turns into gas directly", "Nothing happens"], correct: "It melts into water", explanation: "Heating ice adds energy to the molecules, causing them to move faster and change state from solid to liquid." }
        ]
    },
    'English': {
        color: '#ec4899', icon: 'ph-book-open',
        subjects: ['grammar', 'vocabulary', 'comprehension', 'writing'],
        activities: ['reading', 'sentence formation'],
        videos: ['nFwvO3wVwI8', 'HwQG88bH89A'],
        templates: [
            { q: "Which is a noun in this sentence: 'The cat sat on the mat'?", options: ["Cat", "Sat", "On", "The"], correct: "Cat", explanation: "A noun is a word that names a person, place, thing, or animal. 'Cat' and 'mat' are both nouns here." },
            { q: "What is the past tense of 'run'?", options: ["Ran", "Runned", "Running", "Runs"], correct: "Ran", explanation: "'Run' is an irregular verb. Its past tense is 'ran', not 'runned'." },
            { q: "Choose the correct spelling:", options: ["Beautiful", "Beutiful", "Beautifull", "Beatiful"], correct: "Beautiful", explanation: "B-E-A-U-T-I-F-U-L. A helpful trick: Big Elephants Are Ugly To Insects, Flies & Ugly Lizards!" },
            { q: "What is a synonym for 'happy'?", options: ["Joyful", "Sad", "Angry", "Tired"], correct: "Joyful", explanation: "Synonyms are words with similar meanings. Joyful, glad, and cheerful are all synonyms of happy." },
            { q: "Which punctuation mark ends a question?", options: ["?", "!", ".", ","], correct: "?", explanation: "A question mark (?) is always used at the end of a sentence that asks something." }
        ]
    },
    'Logical Reasoning': {
        color: '#f59e0b', icon: 'ph-puzzle-piece',
        subjects: ['patterns', 'sequences', 'puzzles', 'logic'],
        activities: ['critical thinking', 'problem solving'],
        videos: ['V0m2k8xrqns', 't_ispmW03PI'],
        templates: [
            { q: "What comes next: 2, 4, 8, 16, ?", options: ["32", "24", "20", "18"], correct: "32", explanation: "Each number is doubled (×2). So 16 × 2 = 32. This is a geometric sequence!" },
            { q: "If all roses are flowers and some flowers are red, which is true?", options: ["Some roses might be red", "All roses are red", "No roses are red", "All flowers are roses"], correct: "Some roses might be red", explanation: "Since roses are flowers and some flowers are red, it's possible (but not certain) that some roses are red." },
            { q: "Complete the pattern: A1, B2, C3, D?", options: ["4", "5", "D", "3"], correct: "4", explanation: "The letter goes up by 1 (A→B→C→D) and so does the number (1→2→3→4)." },
            { q: "If Monday is 2 days after Saturday, and today is Monday, what day was yesterday?", options: ["Sunday", "Saturday", "Friday", "Tuesday"], correct: "Sunday", explanation: "If today is Monday, yesterday was simply Sunday." },
            { q: "Which shape has exactly 4 equal sides and 4 right angles?", options: ["Square", "Rectangle", "Rhombus", "Trapezoid"], correct: "Square", explanation: "A square has 4 equal sides AND 4 right angles (90°). A rhombus has equal sides but not always right angles." }
        ]
    },
    'Creative Learning': {
        color: '#8b5cf6', icon: 'ph-palette',
        subjects: ['art', 'music', 'stories', 'imagination'],
        activities: ['creative thinking', 'visualization'],
        videos: ['V0m2k8xrqns', 't_ispmW03PI'],
        templates: [
            { q: "Which primary colors can you mix to make green?", options: ["Blue and Yellow", "Red and Blue", "Red and Yellow", "Black and White"], correct: "Blue and Yellow", explanation: "Mixing blue and yellow paint creates green. These are primary colors that combine to make secondary colors!" },
            { q: "In a story, what is the 'climax'?", options: ["The most exciting turning point", "The beginning", "The ending", "The character introduction"], correct: "The most exciting turning point", explanation: "The climax is the peak of tension in a story — the moment everything changes." },
            { q: "How many lines does a limerick poem have?", options: ["5", "4", "3", "7"], correct: "5", explanation: "A limerick has exactly 5 lines with a fun AABBA rhyme scheme. They're usually humorous!" },
            { q: "What instrument family does a violin belong to?", options: ["Strings", "Woodwind", "Brass", "Percussion"], correct: "Strings", explanation: "The violin has strings that vibrate when bowed or plucked to create sound." },
            { q: "What does 'brainstorming' mean in creative projects?", options: ["Generating many ideas freely", "Copying someone's work", "Working alone silently", "Following strict rules"], correct: "Generating many ideas freely", explanation: "Brainstorming means freely thinking up as many ideas as possible without judging them — quantity first, quality later!" }
        ]
    },
    'Physics': {
        color: '#3b82f6', icon: 'ph-atom',
        subjects: ['mechanics', 'optics', 'electricity', 'thermodynamics'],
        activities: ['problem solving', 'conceptual analysis'],
        videos: ['t_ispmW03PI', 'V0m2k8xrqns'],
        templates: [
            { q: "A body at rest will remain at rest unless acted upon by an external force. This is:", options: ["Newton's First Law", "Newton's Second Law", "Newton's Third Law", "Law of Gravitation"], correct: "Newton's First Law", explanation: "Newton's First Law (Law of Inertia) states that objects resist changes in their state of motion." },
            { q: "What is the SI unit of electric current?", options: ["Ampere", "Volt", "Ohm", "Watt"], correct: "Ampere", explanation: "The Ampere (A) measures the rate of flow of electric charge through a conductor." },
            { q: "The phenomenon of splitting white light into seven colors is called:", options: ["Dispersion", "Reflection", "Refraction", "Diffraction"], correct: "Dispersion", explanation: "A prism disperses white light into its component colors (VIBGYOR) because each wavelength bends differently." },
            { q: "What is the formula for kinetic energy?", options: ["½mv²", "mgh", "F×d", "P×t"], correct: "½mv²", explanation: "Kinetic energy = ½ × mass × velocity². It depends on both mass and the square of speed." },
            { q: "Sound cannot travel through:", options: ["Vacuum", "Water", "Air", "Steel"], correct: "Vacuum", explanation: "Sound needs a medium (solid, liquid, or gas) to travel. In a vacuum there are no particles to vibrate." }
        ]
    },
    'Chemistry': {
        color: '#ec4899', icon: 'ph-flask',
        subjects: ['elements', 'reactions', 'periodic table', 'bonding'],
        activities: ['chemical analysis', 'equation balancing'],
        videos: ['8mve0Ucco3Q', 'hMg0ls1AcxA'],
        templates: [
            { q: "What is the chemical formula of water?", options: ["H₂O", "CO₂", "NaCl", "O₂"], correct: "H₂O", explanation: "Water is made of 2 hydrogen atoms bonded to 1 oxygen atom — H₂O." },
            { q: "Which gas is produced when an acid reacts with a metal?", options: ["Hydrogen", "Oxygen", "Nitrogen", "Carbon dioxide"], correct: "Hydrogen", explanation: "Acid + Metal → Salt + Hydrogen gas. The H₂ gas can be tested with a burning splint (it pops!)." },
            { q: "What is the atomic number of Carbon?", options: ["6", "12", "8", "14"], correct: "6", explanation: "Carbon has 6 protons in its nucleus, so its atomic number is 6. Its mass number is 12." },
            { q: "pH value of a neutral solution is:", options: ["7", "0", "14", "1"], correct: "7", explanation: "pH 7 is neutral (pure water). Below 7 is acidic, above 7 is basic/alkaline." },
            { q: "Which type of bond involves sharing of electrons?", options: ["Covalent bond", "Ionic bond", "Metallic bond", "Hydrogen bond"], correct: "Covalent bond", explanation: "In covalent bonding, atoms share electron pairs to achieve stability — common in molecules like H₂, O₂, and CH₄." }
        ]
    },
    'Biology': {
        color: '#10b981', icon: 'ph-heartbeat',
        subjects: ['cells', 'genetics', 'ecology', 'human body'],
        activities: ['identification', 'diagram analysis'],
        videos: ['hMg0ls1AcxA', 'x1MhwHEXhE8'],
        templates: [
            { q: "What is the powerhouse of the cell?", options: ["Mitochondria", "Nucleus", "Ribosome", "Golgi body"], correct: "Mitochondria", explanation: "Mitochondria generate ATP (energy currency) through cellular respiration — hence called the powerhouse!" },
            { q: "DNA stands for:", options: ["Deoxyribonucleic Acid", "Dinitrogen Acid", "Dual Nucleic Acid", "Dynamic Nucleotide Array"], correct: "Deoxyribonucleic Acid", explanation: "DNA (Deoxyribonucleic Acid) carries the genetic instructions for the development and functioning of all living organisms." },
            { q: "Which blood cells fight infections?", options: ["White Blood Cells", "Red Blood Cells", "Platelets", "Plasma"], correct: "White Blood Cells", explanation: "White blood cells (WBCs/leukocytes) are part of the immune system and defend the body against infections." },
            { q: "Photosynthesis takes place in which organelle?", options: ["Chloroplast", "Mitochondria", "Nucleus", "Vacuole"], correct: "Chloroplast", explanation: "Chloroplasts contain chlorophyll that absorbs sunlight to convert CO₂ and water into glucose and oxygen." },
            { q: "The basic unit of life is:", options: ["Cell", "Tissue", "Organ", "Atom"], correct: "Cell", explanation: "The cell is the smallest structural and functional unit of all living organisms — the building block of life." }
        ]
    },
    'Computer Science': {
        color: '#8b5cf6', icon: 'ph-code',
        subjects: ['programming', 'data structures', 'algorithms', 'networks'],
        activities: ['logic building', 'code analysis'],
        videos: ['V0m2k8xrqns', 't_ispmW03PI'],
        templates: [
            { q: "What does HTML stand for?", options: ["HyperText Markup Language", "High Tech Modern Language", "Hyper Transfer Machine Language", "Home Tool Markup Language"], correct: "HyperText Markup Language", explanation: "HTML is the standard markup language used to create and structure content on web pages." },
            { q: "Which data structure uses FIFO (First In First Out)?", options: ["Queue", "Stack", "Array", "Tree"], correct: "Queue", explanation: "A Queue follows FIFO — like a line at a ticket counter. The first person in line gets served first." },
            { q: "What is the binary representation of the number 5?", options: ["101", "110", "011", "100"], correct: "101", explanation: "In binary: 5 = 4+1 = 1×2² + 0×2¹ + 1×2⁰ = 101." },
            { q: "Which of these is a programming language?", options: ["Python", "Firefox", "Windows", "Google"], correct: "Python", explanation: "Python is a popular, beginner-friendly programming language used for web dev, AI, data science, and more." },
            { q: "What does CPU stand for?", options: ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Core Processing Unit"], correct: "Central Processing Unit", explanation: "The CPU is the 'brain' of a computer that executes instructions and processes data." }
        ]
    },
    'Commerce': {
        color: '#0ea5e9', icon: 'ph-chart-line-up',
        subjects: ['accounting', 'economics', 'business', 'finance'],
        activities: ['analysis', 'calculation'],
        videos: ['8mve0Ucco3Q', '_7dMAje8oVQ'],
        templates: [
            { q: "What is the full form of GST?", options: ["Goods and Services Tax", "General Sales Tax", "Government Service Tax", "Gross Sales Total"], correct: "Goods and Services Tax", explanation: "GST is a comprehensive indirect tax on the supply of goods and services across India, replacing multiple older taxes." },
            { q: "The father of Economics is considered to be:", options: ["Adam Smith", "Karl Marx", "John Keynes", "Alfred Marshall"], correct: "Adam Smith", explanation: "Adam Smith wrote 'The Wealth of Nations' (1776), which laid the foundations of modern economics." },
            { q: "Assets = Liabilities + ?", options: ["Owner's Equity", "Revenue", "Expenses", "Cash"], correct: "Owner's Equity", explanation: "This is the fundamental accounting equation. Assets must always equal the sum of liabilities and owner's equity." },
            { q: "What is inflation?", options: ["General rise in price levels", "Decrease in money supply", "Increase in employment", "Reduction in exports"], correct: "General rise in price levels", explanation: "Inflation means the purchasing power of money decreases as the general level of prices for goods and services rises." },
            { q: "Which document is issued by a seller to a buyer showing the amount due?", options: ["Invoice", "Receipt", "Voucher", "Ledger"], correct: "Invoice", explanation: "An invoice is a bill sent by the seller detailing the products/services provided and the payment amount due." }
        ]
    }
};

const EncouragingMessages = [
    "Let's try another style!",
    "Nice observation!",
    "You're exploring well.",
    "Take your time, you're doing great.",
    "Interesting choice! Let's keep going.",
    "Great focus."
];

// ---------------------------------------------------------
// 🔄 ENGINE LOGIC
// ---------------------------------------------------------

let currentDomain = '';
let questionCount = 0;
const maxQuestions = 5;
let currentTemplate = null;
let currentSubject = '';
let currentQuestionText = '';
let _analyticsSession = null;  // live analytics session
let generatedQuestions = [];
let correctAnswers = 0; // Internal score tracker

function getRandomElement(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

async function startAssessment(domainName) {
    currentDomain = domainName;
    questionCount = 0;
    correctAnswers = 0;
    BehaviorTracker.startSession();

    // Start a real analytics session
    if (typeof MapleAnalytics !== 'undefined') {
        _analyticsSession = MapleAnalytics.startSession(domainName);
    }

    document.getElementById('domainSelection').style.display = 'none';
    const examSec = document.getElementById('examSelection');
    if(examSec) examSec.style.display = 'none';
    const diffSec = document.getElementById('difficultySelection');
    if(diffSec) diffSec.style.display = 'none';
    
    const ui = document.getElementById('assessmentUI');
    ui.style.display = 'block';

    const data = DomainData[domainName] || { color: '#7e41fa', icon: 'ph-brain' };
    const badge = document.getElementById('currentDomainBadge');
    badge.innerHTML = `<i class="ph-fill ${data.icon || 'ph-brain'}"></i> <span>${domainName}</span>`;
    badge.style.color = data.color || '#7e41fa';
    badge.style.backgroundColor = (data.color || '#7e41fa') + '20';

    generateProgressDots();
    
    document.getElementById('qTitle').innerHTML = "<i class='ph ph-spinner ph-spin'></i> AI is generating your customized test...";
    document.getElementById('optionsGrid').innerHTML = "";
    
    await fetchQuestionsFromAI(domainName);
}

async function fetchQuestionsFromAI(domainName) {
    const age = localStorage.getItem('maple_userAge') || '10';
    const grade = localStorage.getItem('maple_userGrade') || 'classes1_9';
    const exactClass = localStorage.getItem('maple_userExactClass') || '';
    const diff = window.currentDifficulty || 'Medium';

    const diffGuidance = {
        'Easy':   'Use simple vocabulary. Questions should test basic recall and fundamental concepts. Avoid multi-step reasoning.',
        'Medium': 'Use moderate complexity. Questions should require understanding and application of concepts, not just recall.',
        'Hard':   'Use advanced reasoning. Questions should require deep analysis, multi-step thinking, and conceptual mastery.'
    };

    const prompt = `You are an expert AI tutor for Indian students. Generate exactly 5 multiple choice questions for the subject "${domainName}".
Student age: ${age} years old.
Grade category: ${grade}${exactClass ? ' ' + exactClass : ''}.
Difficulty: ${diff}. ${diffGuidance[diff] || diffGuidance['Medium']}
IMPORTANT: Questions MUST be directly about "${domainName}". Do NOT use generic templates.
Output ONLY a valid JSON array. No markdown, no code fences, no explanation text — ONLY the raw JSON array.
Each object in the array must have exactly these 4 keys:
"q": "The full question text",
"options": ["Option A", "Option B", "Option C", "Option D"],
"correct": "The exact text of the correct option (must match one of the options exactly)",
"explanation": "A brief, encouraging explanation (1-2 sentences)"
Generate 5 varied questions covering different subtopics within "${domainName}".`;

    try {
        const MAPLE_API = window.location.protocol === 'file:' ? 'http://localhost:3005' : '';
        const response = await MapleAPI.request(`${MAPLE_API}/api/gemini/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt,
                generationConfig: { temperature: 0.9, maxOutputTokens: 2048 },
            }),
        });
        const data = await response.json();

        if (!response.ok) {
            console.error('API Error:', data.error);
            throw new Error(data.error || 'Gemini request failed');
        }

        let jsonStr = data.text;
        
        // Strip markdown code fences if present
        jsonStr = jsonStr.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
        
        // Extract just the JSON array
        const startIdx = jsonStr.indexOf('[');
        const endIdx = jsonStr.lastIndexOf(']');
        if (startIdx !== -1 && endIdx !== -1) {
            jsonStr = jsonStr.substring(startIdx, endIdx + 1);
        }
        
        generatedQuestions = JSON.parse(jsonStr);

        if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
            throw new Error("Invalid format from AI");
        }

        // Pad to 5 if AI returned fewer
        while (generatedQuestions.length < maxQuestions) {
            generatedQuestions.push(generatedQuestions[generatedQuestions.length - 1]);
        }

        loadNextQuestion();
    } catch (e) {
        console.error("AI Generation failed, using local domain question bank for difficulty:", window.currentDifficulty, e);
        const fallbackData = DomainData[currentDomain] || DomainData['General Learning'];
        const allTemplates = fallbackData.templates || [];
        
        // Use difficulty to pick a different slice of questions
        const diff = window.currentDifficulty || 'Medium';
        const diffOffset = { 'Easy': 0, 'Medium': 2, 'Hard': 1 };
        const offset = diffOffset[diff] || 0;

        // Rotate the array by offset so each difficulty level gets different questions
        const rotated = [...allTemplates.slice(offset), ...allTemplates.slice(0, offset)];
        const shuffled = shuffleArray([...rotated]);
        generatedQuestions = [];

        for (let i = 0; i < maxQuestions; i++) {
            const template = shuffled[i % shuffled.length];
            const pseudoSubject = (fallbackData.subjects && fallbackData.subjects.length > 0)
                ? getRandomElement(fallbackData.subjects) : currentDomain;

            generatedQuestions.push({
                q: template.q.includes('{subject}')
                    ? template.q.replace('{subject}', `<b>${pseudoSubject}</b>`)
                    : template.q,
                options: shuffleArray([...template.options]),
                correct: template.correct,
                explanation: template.explanation
            });
        }
        loadNextQuestion();
    }
}

function generateProgressDots() {
    const dotsContainer = document.getElementById('progressDots');
    dotsContainer.innerHTML = '';
    for (let i = 0; i < maxQuestions; i++) {
        const dot = document.createElement('div');
        dot.className = 'progress-dot';
        if (i === 0) dot.classList.add('active');
        dotsContainer.appendChild(dot);
    }
}

function loadNextQuestion() {
    if (questionCount >= maxQuestions) {
        finishAssessment();
        return;
    }

    const dots = document.querySelectorAll('.progress-dot');
    dots.forEach((dot, index) => {
        dot.className = 'progress-dot';
        if (index === questionCount) dot.classList.add('active');
        else if (index < questionCount) {
            const fallbackColor = (DomainData[currentDomain] || {color: '#7e41fa'}).color;
            dot.style.background = fallbackColor;
        }
    });

    currentTemplate = generatedQuestions[questionCount];
    currentQuestionText = currentTemplate.q;

    document.getElementById('qTitle').innerHTML = currentQuestionText;

    const optionsGrid = document.getElementById('optionsGrid');
    optionsGrid.innerHTML = '';

    const shuffledOptions = shuffleArray([...currentTemplate.options]);

    shuffledOptions.forEach(optText => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span>${optText}</span>`;
        btn.onclick = () => selectOption(btn, optText);
        optionsGrid.appendChild(btn);
    });

    BehaviorTracker.startQuestion();
}

function selectOption(btnElement, selectedText) {
    const _qResponseMs = Date.now() - BehaviorTracker.currentQuestionStartTime;
    BehaviorTracker.recordAnswer();

    // Record real analytics data
    const _isCorrect = selectedText === currentTemplate.correct;
    if (typeof MapleAnalytics !== 'undefined' && _analyticsSession) {
        MapleAnalytics.recordAnswer(_analyticsSession, {
            responseTimeMs: _qResponseMs,
            correct: _isCorrect,
            questionText: currentQuestionText,
            domain: currentDomain
        });
    }

    const allBtns = document.querySelectorAll('.option-btn');
    allBtns.forEach(b => b.style.pointerEvents = 'none'); 
    btnElement.classList.add('selected');

    // MISTAKE TRACKING SYSTEM
    if (selectedText !== currentTemplate.correct) {
        btnElement.style.borderColor = '#ef4444';
        btnElement.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
        btnElement.style.color = '#ef4444';
        
        // Pick a random video from the domain's video pool if available, else a fallback
        const domainObj = DomainData[currentDomain];
        const domainVideos = domainObj && domainObj.videos ? domainObj.videos : ['t_ispmW03PI', 'sQK3Yr4Sc_k'];
        const randomVideoId = domainVideos[Math.floor(Math.random() * domainVideos.length)];

        // Save to Mistakes localStorage
        let mistakes = JSON.parse(localStorage.getItem('maple_mistakes') || '[]');
        mistakes.push({
            domain: currentDomain,
            question: currentQuestionText,
            wrongAnswer: selectedText,
            correctAnswer: currentTemplate.correct,
            explanation: currentTemplate.explanation,
            videoId: randomVideoId,
            icon: (domainObj && domainObj.icon) ? domainObj.icon : 'ph-brain',
            color: (domainObj && domainObj.color) ? domainObj.color : '#7e41fa'
        });
        localStorage.setItem('maple_mistakes', JSON.stringify(mistakes));
        
        showToast("Learning opportunity logged! We'll review this later.");
    } else {
        btnElement.style.borderColor = '#10b981';
        btnElement.style.backgroundColor = 'rgba(16, 185, 129, 0.1)';
        btnElement.style.color = '#10b981';
        correctAnswers++;
        showToast(getRandomElement(EncouragingMessages));
    }

    setTimeout(() => {
        questionCount++;
        loadNextQuestion();
    }, 1800);
}

function showToast(message) {
    const toast = document.getElementById('toast');
    document.getElementById('toastText').innerText = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2000);
}

function finishAssessment() {
    // Persist the analytics session with real data
    if (typeof MapleAnalytics !== 'undefined' && _analyticsSession) {
        MapleAnalytics.endSession(_analyticsSession);
    }

    document.getElementById('assessmentUI').style.display = 'none';
    const profileOutput = document.getElementById('profileOutput');
    profileOutput.style.display = 'block';

    // ---- INTERNAL SCORE (always works, no dependency) ----
    const pct = Math.round((correctAnswers / maxQuestions) * 100);
    const scoreColor = pct >= 80 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';

    // Score circle
    const circle = document.getElementById('scoreCircle');
    if (circle) {
        circle.style.background = `conic-gradient(${scoreColor} ${pct}%, #e2e8f0 ${pct}%)`;
    }
    const sv = document.getElementById('scoreValue');
    if (sv) {
        sv.textContent = `${correctAnswers}/${maxQuestions}`;
        sv.style.color = scoreColor;
    }

    // Progress bar (animated with slight delay)
    const bar = document.getElementById('progressBarFill');
    const lbl = document.getElementById('progressLabel');
    if (bar) setTimeout(() => { bar.style.width = pct + '%'; bar.style.background = `linear-gradient(90deg, ${scoreColor}, #06b6d4)`; }, 100);
    if (lbl) lbl.textContent = `${correctAnswers} / ${maxQuestions} Correct`;

    // Accuracy metric card
    const accEl = profileOutput.querySelector('[data-metric="accuracy"]');
    if (accEl) { accEl.textContent = pct + '%'; accEl.style.color = scoreColor; }

    // Avg response time
    const avgTime = BehaviorTracker.totalTime > 0 ? (BehaviorTracker.totalTime / maxQuestions).toFixed(1) : '—';
    const respEl = profileOutput.querySelector('[data-metric="response-time"]');
    if (respEl) respEl.textContent = avgTime + 's';

    // Domain & Difficulty
    const weakEl = profileOutput.querySelector('[data-metric="weakest"]');
    if (weakEl) weakEl.textContent = currentDomain;
    const confEl = profileOutput.querySelector('[data-metric="confidence"]');
    if (confEl) confEl.textContent = window.currentDifficulty || 'Medium';

    // AI Insight
    const insightEl = profileOutput.querySelector('[data-metric="ai-insight"]');
    if (insightEl) {
        if (pct === 100) insightEl.textContent = `Perfect score on ${currentDomain}! You answered every question correctly. You're ready for a harder level.`;
        else if (pct >= 60) insightEl.textContent = `Good work on ${currentDomain}! You got ${correctAnswers} out of ${maxQuestions}. Focus on reviewing the questions you missed.`;
        else insightEl.textContent = `${currentDomain} needs more practice. You got ${correctAnswers}/${maxQuestions}. Try the Easy level first to build confidence.`;
    }

    // Smart Recommendation
    const recEl = profileOutput.querySelector('[data-metric="ai-recommendation"]');
    if (recEl) {
        const diff = window.currentDifficulty || 'Medium';
        if (pct === 100) recEl.textContent = `Excellent! Try ${currentDomain} on Hard difficulty, or explore a new domain to broaden your knowledge.`;
        else if (pct >= 60) recEl.textContent = `You are progressing well. Revisit the Mistakes section for detailed explanations of the questions you missed.`;
        else recEl.textContent = `Visual explanation mode strongly recommended. Check the Mistakes section and try ${currentDomain} on Easy difficulty.`;
    }

    // ---- MapleAnalytics enrichment (bonus layer) ----
    const testInsights = (typeof MapleAnalytics !== 'undefined') ? MapleAnalytics.computeTestInsights() : null;
    if (testInsights && respEl) {
        respEl.textContent = testInsights.avgResponseSec + 's';
    }
}
