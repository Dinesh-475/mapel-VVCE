// ─── JOONY AI COMPANION ───
const JOONY_MESSAGES = {
    idle: [
        "Ready to explore the galaxy?",
        "You're doing amazing today!",
        "Every mistake is a lesson, Explorer!",
        "The universe believes in you!",
        "Keep going — stars don't quit!",
    ],
    correct: [
        "Stellar work! Keep it up!",
        "YES! You're a true Space Explorer!",
        "Incredible! The galaxy cheers for you!",
        "That's it! You're on fire!",
        "Perfect! You're climbing the ranks!",
    ],
    wrong: [
        "Almost! Try looking more closely.",
        "Not quite — I believe you can get it!",
        "That one was tricky. Let's try again!",
        "No worries! Every explorer learns from mistakes.",
        "Close! Keep your focus, Explorer.",
    ],
    combo: [
        "COMBO! You're unstoppable!",
        "Look at you go — COMBO CHAIN!",
        "The stars are aligning for you!",
        "AMAZING streak! Don't stop now!",
    ],
    start: [
        "Let's blast off! You've got this!",
        "Welcome to the adventure, Explorer!",
        "Your mission begins now — good luck!",
    ],
    milestone: [
        "Rank up! The galaxy acknowledges you!",
        "New achievement! You're legendary!",
        "Look how far you've come!",
    ],
    hint: {
        lexa: [
            "Hint: 'b' has a belly facing RIGHT, 'd' faces LEFT.",
            "Tip: Think of 'bed' — b is the headboard, d is the footboard!",
            "Remember: 'p' hangs below the line, 'q' also hangs but faces right.",
        ],
        wordoria: [
            "Tip: Say each syllable out loud as you place it!",
            "Hint: Start with the first sound you hear.",
        ],
        novaquest: [
            "Tip: Close your eyes and listen carefully to the instructions.",
            "Hint: Repeat the instructions out loud to help you remember!",
        ],
        echox: [
            "Tip: Speak clearly and take a breath first.",
            "Hint: Break the word into syllables and say each one.",
        ],
        memorise: [
            "Tip: Try to remember the position of each card!",
            "Hint: Match the word to the picture it describes.",
        ],
        numeron: [
            "Hint: Count the curves — 3 has two curves, 8 has three!",
            "Tip: + means 'add together', x means 'groups of'.",
        ],
    }
};

const JOONY = {
    el: null,
    bubble: null,
    currentPlanet: null,
    messageQueue: [],
    isTalking: false,
    idleTimer: null,

    init(planet = null) {
        this.el = document.getElementById('joony-sprite');
        this.bubble = document.getElementById('joony-bubble');
        this.currentPlanet = planet;
        if (!this.el) return;
        this.el.addEventListener('click', () => this.giveHint());
        this.scheduleIdle();
    },

    say(message, duration = 3500) {
        if (!this.bubble) return;
        clearTimeout(this._bubbleTimer);
        this.bubble.textContent = message;
        this.bubble.classList.add('visible');
        this.el?.classList.remove('joony-celebrate', 'joony-sad');
        this._bubbleTimer = setTimeout(() => {
            this.bubble.classList.remove('visible');
        }, duration);
    },

    celebrate() {
        this.el?.classList.add('joony-celebrate');
        const msgs = JOONY_MESSAGES.correct;
        this.say(msgs[Math.floor(Math.random() * msgs.length)]);
        setTimeout(() => this.el?.classList.remove('joony-celebrate'), 2400);
    },

    react(type = 'correct') {
        if (type === 'correct') {
            this.celebrate();
        } else {
            this.el?.classList.add('joony-sad');
            const msgs = JOONY_MESSAGES.wrong;
            this.say(msgs[Math.floor(Math.random() * msgs.length)]);
            setTimeout(() => this.el?.classList.remove('joony-sad'), 2000);
        }
    },

    comboReact(combo) {
        if (combo >= 5) {
            this.el?.classList.add('joony-celebrate');
            const msgs = JOONY_MESSAGES.combo;
            this.say(msgs[Math.floor(Math.random() * msgs.length)], 2500);
            setTimeout(() => this.el?.classList.remove('joony-celebrate'), 2400);
        }
    },

    greet() {
        const msgs = JOONY_MESSAGES.start;
        this.say(msgs[Math.floor(Math.random() * msgs.length)], 4000);
    },

    giveHint() {
        const planetHints = JOONY_MESSAGES.hint[this.currentPlanet];
        if (planetHints) {
            const hint = planetHints[Math.floor(Math.random() * planetHints.length)];
            this.say(hint, 5000);
        } else {
            const msgs = JOONY_MESSAGES.idle;
            this.say(msgs[Math.floor(Math.random() * msgs.length)]);
        }
    },

    scheduleIdle() {
        clearTimeout(this.idleTimer);
        this.idleTimer = setTimeout(() => {
            const msgs = JOONY_MESSAGES.idle;
            this.say(msgs[Math.floor(Math.random() * msgs.length)]);
            this.scheduleIdle();
        }, 12000 + Math.random() * 8000);
    }
};

// Generate the Joony SVG robot
function createJoonySVG() {
    return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" id="joony-sprite">
    <defs>
        <radialGradient id="bodyGrad" cx="50%" cy="40%">
            <stop offset="0%" stop-color="#7C3AED"/>
            <stop offset="100%" stop-color="#3730A3"/>
        </radialGradient>
        <radialGradient id="eyeGrad" cx="50%" cy="50%">
            <stop offset="0%" stop-color="#67E8F9"/>
            <stop offset="100%" stop-color="#0891B2"/>
        </radialGradient>
        <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
    </defs>
    <!-- Rocket boosters -->
    <ellipse cx="22" cy="68" rx="6" ry="4" fill="#4F46E5" opacity="0.7"/>
    <ellipse cx="58" cy="68" rx="6" ry="4" fill="#4F46E5" opacity="0.7"/>
    <!-- Booster flame L -->
    <ellipse cx="22" cy="73" rx="4" ry="5" fill="#F59E0B" opacity="0.8">
        <animate attributeName="ry" values="4;7;4" dur="0.4s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.6;1;0.6" dur="0.4s" repeatCount="indefinite"/>
    </ellipse>
    <!-- Booster flame R -->
    <ellipse cx="58" cy="73" rx="4" ry="5" fill="#F59E0B" opacity="0.8">
        <animate attributeName="ry" values="5;3;5" dur="0.4s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.8;0.5;0.8" dur="0.4s" repeatCount="indefinite"/>
    </ellipse>
    <!-- Body -->
    <rect x="20" y="34" width="40" height="34" rx="10" fill="url(#bodyGrad)" filter="url(#glow)"/>
    <!-- Chest panel -->
    <rect x="27" y="42" width="26" height="16" rx="5" fill="rgba(255,255,255,0.1)" stroke="rgba(103,232,249,0.4)" stroke-width="1"/>
    <!-- Chest lights -->
    <circle cx="34" cy="50" r="3" fill="#34D399"><animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite"/></circle>
    <circle cx="42" cy="50" r="3" fill="#F472B6"><animate attributeName="opacity" values="0.3;1;0.3" dur="1.2s" repeatCount="indefinite"/></circle>
    <circle cx="50" cy="50" r="3" fill="#FBBF24"><animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite"/></circle>
    <!-- Head -->
    <rect x="18" y="12" width="44" height="28" rx="12" fill="url(#bodyGrad)" filter="url(#glow)"/>
    <!-- Antenna -->
    <line x1="40" y1="12" x2="40" y2="4" stroke="#A78BFA" stroke-width="2"/>
    <circle cx="40" cy="3" r="3" fill="#67E8F9" filter="url(#glow)">
        <animate attributeName="r" values="2.5;4;2.5" dur="1.5s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.7;1;0.7" dur="1.5s" repeatCount="indefinite"/>
    </circle>
    <!-- Eyes -->
    <ellipse cx="30" cy="26" rx="8" ry="7" fill="rgba(0,0,0,0.5)"/>
    <ellipse cx="50" cy="26" rx="8" ry="7" fill="rgba(0,0,0,0.5)"/>
    <ellipse id="eye-l" cx="30" cy="26" rx="6" ry="5" fill="url(#eyeGrad)" filter="url(#glow)">
        <animate attributeName="ry" values="5;1;5" dur="3s" repeatCount="indefinite" begin="2s"/>
    </ellipse>
    <ellipse id="eye-r" cx="50" cy="26" rx="6" ry="5" fill="url(#eyeGrad)" filter="url(#glow)">
        <animate attributeName="ry" values="5;1;5" dur="3s" repeatCount="indefinite" begin="2s"/>
    </ellipse>
    <!-- Eye shine -->
    <circle cx="33" cy="23" r="2" fill="white" opacity="0.6"/>
    <circle cx="53" cy="23" r="2" fill="white" opacity="0.6"/>
    <!-- Mouth -->
    <path id="joony-mouth" d="M 33 34 Q 40 38 47 34" stroke="#67E8F9" stroke-width="2" fill="none" stroke-linecap="round"/>
    <!-- Arms -->
    <rect x="10" y="36" width="12" height="6" rx="3" fill="#4338CA"/>
    <rect x="58" y="36" width="12" height="6" rx="3" fill="#4338CA"/>
</svg>`;
}

// Inject Joony into page
function injectJoony(planet = null) {
    const container = document.getElementById('joony-container');
    if (!container) return;
    container.innerHTML = createJoonySVG() + `<div id="joony-bubble"></div>`;

    // Re-order so bubble appears above sprite
    const bubble = container.querySelector('#joony-bubble');
    container.insertBefore(bubble, container.querySelector('#joony-sprite'));

    JOONY.init(planet);
    setTimeout(() => JOONY.greet(), 1200);
}

document.addEventListener('DOMContentLoaded', () => {
    const planet = document.body.dataset.planet || null;
    injectJoony(planet);
});
