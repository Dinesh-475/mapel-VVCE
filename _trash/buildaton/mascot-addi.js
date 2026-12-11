/**
 * ADDI — THE OFFICIAL ADAPT LEARNING BUDDY
 * Original 3D Soft Clay Mascot Illustration & Component System
 * Personality: Curious, Supportive, Playful, Encouraging, Inclusive.
 * 100% Original Vector & 3D Clay Aesthetic (Not an owl, not a generic emoji).
 */

const ADDI_EXPRESSIONS = {
  WAVE: 'wave',
  THINK: 'think',
  CHEER: 'cheer',
  SUPPORT: 'support',
  STUDY: 'study',
  CELEBRATION: 'celebration',
  EMPTY: 'empty'
};

const AddiMascot = {
  /**
   * Generates scalable SVG markup for ADDI in various emotional poses
   * @param {string} expression - 'wave' | 'think' | 'cheer' | 'support' | 'study'
   * @param {object} options - { size: number, label: string, isDecorative: boolean }
   * @returns {string} SVG HTML string
   */
  render: function(expression = 'wave', options = {}) {
    const size = options.size || 120;
    const isDecorative = options.isDecorative !== undefined ? options.isDecorative : false;
    const label = options.label || `ADDI the learning buddy feeling ${expression}`;
    const ariaAttr = isDecorative 
      ? 'aria-hidden="true"' 
      : `role="img" aria-label="${label}"`;

    let armLeft = '';
    let armRight = '';
    let eyes = '';
    let mouth = '';
    let extraProp = '';

    // Different expressive states
    switch (expression) {
      case 'cheer':
        // Arms up in excitement, wide smile, stars floating
        armLeft = `<path d="M 38 65 C 22 50, 18 30, 28 22 C 34 18, 42 30, 48 48 Z" fill="url(#addiBodyGrad)" filter="url(#clayLight)" stroke="#D9A620" stroke-width="2"/>`;
        armRight = `<path d="M 82 65 C 98 50, 102 30, 92 22 C 86 18, 78 30, 72 48 Z" fill="url(#addiBodyGrad)" filter="url(#clayLight)" stroke="#D9A620" stroke-width="2"/>`;
        eyes = `
          <!-- Excited Sparkle Eyes -->
          <circle cx="48" cy="56" r="6.5" fill="#25324A" />
          <circle cx="50" cy="54" r="2.2" fill="#FFFFFF" />
          <circle cx="72" cy="56" r="6.5" fill="#25324A" />
          <circle cx="74" cy="54" r="2.2" fill="#FFFFFF" />
        `;
        mouth = `<path d="M 52 68 Q 60 80, 68 68 Q 60 72, 52 68 Z" fill="#E07D97" stroke="#A32448" stroke-width="1.5" />`;
        extraProp = `
          <!-- Celebration Mini Stars -->
          <path d="M 18 20 L 22 25 L 28 22 L 24 28 L 28 34 L 21 32 L 18 38 L 16 31 L 10 32 L 14 26 Z" fill="#58CC76" opacity="0.9"/>
          <path d="M 102 20 L 106 25 L 112 22 L 108 28 L 112 34 L 105 32 L 102 38 L 100 31 L 94 32 L 98 26 Z" fill="#75C8F7" opacity="0.9"/>
        `;
        break;

      case 'think':
        // One hand on chin, head tilted, wondering eyes
        armLeft = `<path d="M 42 70 C 30 75, 26 88, 38 92 C 46 94, 50 82, 48 74 Z" fill="url(#addiBodyGrad)" stroke="#D9A620" stroke-width="2"/>`;
        armRight = `<path d="M 78 68 C 88 64, 82 52, 70 58 C 66 60, 68 68, 74 72 Z" fill="url(#addiBodyGrad)" filter="url(#clayLight)" stroke="#D9A620" stroke-width="2"/>`;
        eyes = `
          <!-- Curious Looking-Up Eyes -->
          <circle cx="48" cy="54" r="6" fill="#25324A" />
          <circle cx="46" cy="51" r="2.2" fill="#FFFFFF" />
          <circle cx="72" cy="54" r="6" fill="#25324A" />
          <circle cx="70" cy="51" r="2.2" fill="#FFFFFF" />
        `;
        mouth = `<ellipse cx="60" cy="69" rx="3.5" ry="4.5" fill="#25324A" />`;
        extraProp = `
          <!-- Wondering thought bubble dots -->
          <circle cx="92" cy="38" r="3" fill="#B8A2FF" opacity="0.7"/>
          <circle cx="102" cy="28" r="5" fill="#B8A2FF" opacity="0.8"/>
          <circle cx="112" cy="18" r="8" fill="#B8A2FF" opacity="0.9"/>
          <text x="108" y="23" font-size="11" font-weight="900" fill="#FFFFFF">?</text>
        `;
        break;

      case 'support':
        // Gentle reassuring open hug with a little warm heart
        armLeft = `<path d="M 40 68 C 25 72, 28 86, 44 82 C 48 80, 50 74, 46 70 Z" fill="url(#addiBodyGrad)" stroke="#D9A620" stroke-width="2"/>`;
        armRight = `<path d="M 80 68 C 95 72, 92 86, 76 82 C 72 80, 70 74, 74 70 Z" fill="url(#addiBodyGrad)" stroke="#D9A620" stroke-width="2"/>`;
        eyes = `
          <!-- Gentle Smiling Eyes (Happy Arcs) -->
          <path d="M 43 57 Q 49 51, 55 57" stroke="#25324A" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M 65 57 Q 71 51, 77 57" stroke="#25324A" stroke-width="3" fill="none" stroke-linecap="round"/>
        `;
        mouth = `<path d="M 54 67 Q 60 74, 66 67" stroke="#25324A" stroke-width="3" fill="none" stroke-linecap="round"/>`;
        extraProp = `
          <!-- Floating Heart of Encouragement -->
          <path d="M 95 32 C 95 27, 88 25, 88 30 C 88 35, 95 40, 95 40 C 95 40, 102 35, 102 30 C 102 25, 95 27, 95 32 Z" fill="#FFB8CA" stroke="#E07D97" stroke-width="1.5"/>
        `;
        break;

      case 'study':
        // Holding an open colorful book
        armLeft = `<path d="M 42 70 C 35 78, 45 88, 52 82 Z" fill="url(#addiBodyGrad)" stroke="#D9A620" stroke-width="2"/>`;
        armRight = `<path d="M 78 70 C 85 78, 75 88, 68 82 Z" fill="url(#addiBodyGrad)" stroke="#D9A620" stroke-width="2"/>`;
        eyes = `
          <circle cx="48" cy="57" r="6" fill="#25324A" />
          <circle cx="50" cy="59" r="2.2" fill="#FFFFFF" />
          <circle cx="72" cy="57" r="6" fill="#25324A" />
          <circle cx="70" cy="59" r="2.2" fill="#FFFFFF" />
        `;
        mouth = `<path d="M 55 69 Q 60 73, 65 69" stroke="#25324A" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
        extraProp = `
          <!-- Colorful Open Book in hands -->
          <g transform="translate(42, 75)">
            <path d="M 0 10 Q 18 4, 36 10 L 36 24 Q 18 18, 0 24 Z" fill="#75C8F7" stroke="#4AAFE6" stroke-width="1.5"/>
            <path d="M 18 6 L 18 20" stroke="#FFFFFF" stroke-width="2"/>
            <line x1="4" y1="13" x2="14" y2="12" stroke="#FFFFFF" stroke-width="1.5"/>
            <line x1="22" y1="12" x2="32" y2="13" stroke="#FFFFFF" stroke-width="1.5"/>
          </g>
        `;
        break;

      case 'celebration':
        // Arms up with full confetti explosion, jumping pose, sparkle crown
        armLeft = `<path d="M 36 62 C 18 44, 14 22, 26 16 C 34 12, 42 28, 48 46 Z" fill="url(#addiBodyGrad)" filter="url(#clayLight)" stroke="#D9A620" stroke-width="2"/>`;
        armRight = `<path d="M 84 62 C 102 44, 106 22, 94 16 C 86 12, 78 28, 72 46 Z" fill="url(#addiBodyGrad)" filter="url(#clayLight)" stroke="#D9A620" stroke-width="2"/>`;
        eyes = `
          <!-- Overjoyed Sparkle Eyes with Star Highlights -->
          <circle cx="48" cy="55" r="7" fill="#25324A" />
          <path d="M 46 51 L 47 53 L 49 52 L 48 54 L 50 55 L 48 55.5 L 49 57.5 L 47 56 L 45.5 58 L 46 55.5 L 44 55 L 46 54 Z" fill="#FFFFFF" />
          <circle cx="72" cy="55" r="7" fill="#25324A" />
          <path d="M 70 51 L 71 53 L 73 52 L 72 54 L 74 55 L 72 55.5 L 73 57.5 L 71 56 L 69.5 58 L 70 55.5 L 68 55 L 70 54 Z" fill="#FFFFFF" />
        `;
        mouth = `<path d="M 50 67 Q 55 78, 60 78 Q 65 78, 70 67 Q 60 72, 50 67 Z" fill="#E07D97" stroke="#A32448" stroke-width="1.5" />`;
        extraProp = `
          <!-- Confetti Burst Pattern -->
          <circle cx="16" cy="18" r="3.5" fill="#58CC76" opacity="0.9"/>
          <rect x="106" y="14" width="5" height="5" rx="1" fill="#75C8F7" opacity="0.9" transform="rotate(30 108 16)"/>
          <circle cx="22" cy="34" r="2.5" fill="#FFD76A" opacity="0.85"/>
          <rect x="96" y="32" width="4" height="4" rx="1" fill="#B8A2FF" opacity="0.85" transform="rotate(-20 98 34)"/>
          <circle cx="10" cy="28" r="2" fill="#FFB8CA" opacity="0.8"/>
          <rect x="110" y="24" width="3" height="6" rx="1" fill="#FFD76A" opacity="0.8" transform="rotate(45 112 27)"/>
          <circle cx="30" cy="12" r="2" fill="#75C8F7" opacity="0.75"/>
          <circle cx="90" cy="10" r="2.5" fill="#FFB8CA" opacity="0.75"/>
          <!-- Crown / Trophy Sparkle above head -->
          <path d="M 50 8 L 54 16 L 60 10 L 66 16 L 70 8 L 68 18 L 52 18 Z" fill="#FFD76A" stroke="#D9A620" stroke-width="1.2" opacity="0.95"/>
          <circle cx="60" cy="5" r="3" fill="#FFD76A" opacity="0.6"/>
        `;
        break;

      case 'empty':
        // Curious looking around with magnifying glass, searching pose
        armLeft = `<path d="M 42 70 C 30 75, 26 88, 38 92 C 46 94, 50 82, 48 74 Z" fill="url(#addiBodyGrad)" stroke="#D9A620" stroke-width="2"/>`;
        armRight = `<path d="M 78 68 C 92 62, 98 48, 88 42 C 82 38, 74 48, 72 58 Z" fill="url(#addiBodyGrad)" filter="url(#clayLight)" stroke="#D9A620" stroke-width="2"/>`;
        eyes = `
          <!-- Curious Wide Searching Eyes -->
          <circle cx="48" cy="55" r="6.5" fill="#25324A" />
          <circle cx="52" cy="54" r="2.2" fill="#FFFFFF" />
          <circle cx="72" cy="55" r="6.5" fill="#25324A" />
          <circle cx="76" cy="54" r="2.2" fill="#FFFFFF" />
        `;
        mouth = `<path d="M 55 69 Q 60 72, 65 69" stroke="#25324A" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
        extraProp = `
          <!-- Magnifying Glass in Right Hand -->
          <g transform="translate(86, 30)">
            <circle cx="10" cy="10" r="10" fill="none" stroke="#75C8F7" stroke-width="3"/>
            <circle cx="10" cy="10" r="7" fill="rgba(117, 200, 247, 0.15)"/>
            <line x1="18" y1="18" x2="26" y2="26" stroke="#4AAFE6" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="7" cy="7" r="2.5" fill="rgba(255,255,255,0.6)"/>
          </g>
          <!-- Scattered Empty-State Dots -->
          <circle cx="14" cy="40" r="3" fill="#E8EEF5" opacity="0.7"/>
          <circle cx="22" cy="26" r="2" fill="#E8EEF5" opacity="0.5"/>
          <circle cx="112" cy="50" r="2.5" fill="#E8EEF5" opacity="0.6"/>
        `;
        break;

      case 'wave':
      default:
        // Left arm resting, Right arm up waving friendly
        armLeft = `<path d="M 38 68 C 24 74, 26 88, 40 84 C 45 82, 46 75, 43 70 Z" fill="url(#addiBodyGrad)" stroke="#D9A620" stroke-width="2"/>`;
        armRight = `<path d="M 80 65 C 96 52, 102 34, 94 28 C 88 24, 80 38, 74 52 Z" fill="url(#addiBodyGrad)" filter="url(#clayLight)" stroke="#D9A620" stroke-width="2"/>`;
        eyes = `
          <!-- Welcoming Shiny Eyes -->
          <circle cx="48" cy="55" r="6.5" fill="#25324A" />
          <circle cx="50" cy="53" r="2.4" fill="#FFFFFF" />
          <circle cx="46" cy="57" r="1.2" fill="#FFFFFF" />
          <circle cx="72" cy="55" r="6.5" fill="#25324A" />
          <circle cx="74" cy="53" r="2.4" fill="#FFFFFF" />
          <circle cx="70" cy="57" r="1.2" fill="#FFFFFF" />
        `;
        mouth = `<path d="M 53 67 Q 60 75, 67 67" stroke="#25324A" stroke-width="3" fill="none" stroke-linecap="round"/>`;
        extraProp = `
          <!-- Gentle Waving Lines -->
          <path d="M 98 22 Q 102 26, 98 30" stroke="#75C8F7" stroke-width="2" fill="none" stroke-linecap="round"/>
          <path d="M 103 20 Q 107 26, 103 32" stroke="#75C8F7" stroke-width="2" fill="none" stroke-linecap="round"/>
        `;
        break;
    }

    return `
      <svg class="addi-mascot addi-mascot--${expression}" width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" ${ariaAttr}>
        <defs>
          <!-- 3D Clay Body Gradient (Soft Warm Clay Yellow) -->
          <radialGradient id="addiBodyGrad" cx="40%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#FFF8D6" />
            <stop offset="35%" stop-color="#FFDF7B" />
            <stop offset="75%" stop-color="#FFD152" />
            <stop offset="100%" stop-color="#F2BA29" />
          </radialGradient>

          <!-- Sprout Antenna Gradient (Vibrant Green) -->
          <linearGradient id="addiSproutGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#7CE396" />
            <stop offset="100%" stop-color="#40B75E" />
          </linearGradient>

          <!-- Soft Clay Shadow Filter -->
          <filter id="clayShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="rgba(37, 50, 74, 0.12)" />
          </filter>

          <!-- Gentle Inner Clay Highlight Filter -->
          <filter id="clayLight" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="blur"/>
            <feSpecularLighting in="blur" surfaceScale="2" specularConstant="0.6" specularExponent="15" result="spec">
              <fePointLight x="40" y="30" z="80" />
            </feSpecularLighting>
            <feComposite in="SourceGraphic" in2="spec" operator="arithmetic" k1="0" k2="1" k3="0.5" k4="0" />
          </filter>
        </defs>

        <!-- Ambient Floor Shadow -->
        <ellipse cx="60" cy="110" rx="34" ry="7" fill="rgba(37, 50, 74, 0.08)" />

        <!-- ADDI Sprout / Antennule (Original Silhouette Marker) -->
        <g class="addi-sprout">
          <path d="M 60 30 Q 60 16, 68 12 Q 74 16, 64 24" fill="url(#addiSproutGrad)" stroke="#3DAF5B" stroke-width="1.5" />
          <circle cx="68" cy="12" r="5" fill="#58CC76" filter="url(#clayLight)" stroke="#3DAF5B" stroke-width="1.2"/>
          <circle cx="69.5" cy="10.5" r="1.5" fill="#FFFFFF" />
        </g>

        <!-- ADDI Feet (Chunky Soft Rounded Clay Paws) -->
        <ellipse cx="46" cy="104" rx="10" ry="7" fill="#F2BA29" stroke="#D9A620" stroke-width="1.8"/>
        <ellipse cx="74" cy="104" rx="10" ry="7" fill="#F2BA29" stroke="#D9A620" stroke-width="1.8"/>

        <!-- ADDI Main Clay Body (Puffy Pear-Star Silhouette) -->
        <path d="M 60 28 C 82 28, 96 46, 95 68 C 94 92, 84 104, 60 104 C 36 104, 26 92, 25 68 C 24 46, 38 28, 60 28 Z" 
              fill="url(#addiBodyGrad)" 
              filter="url(#clayShadow)"
              stroke="#D9A620" 
              stroke-width="2.5" />

        <!-- 3D Clay Specular Top Highlight -->
        <ellipse cx="50" cy="40" rx="18" ry="8" fill="rgba(255, 255, 255, 0.45)" transform="rotate(-15 50 40)"/>

        <!-- Rosy Clay Cheeks -->
        <ellipse cx="40" cy="66" rx="6" ry="4" fill="#FFB8CA" opacity="0.85"/>
        <ellipse cx="80" cy="66" rx="6" ry="4" fill="#FFB8CA" opacity="0.85"/>

        <!-- Eyes -->
        ${eyes}

        <!-- Mouth -->
        ${mouth}

        <!-- Left & Right Animated Arms -->
        ${armLeft}
        ${armRight}

        <!-- Extra Prop / Accessories (Book, question mark, stars, heart) -->
        ${extraProp}
      </svg>
    `;
  },

  /**
   * Set global mascot visibility (for learners who prefer zero visual distraction)
   * @param {boolean} visible 
   */
  setVisibility: function(visible) {
    if (visible) {
      document.body.classList.remove('mascot-hidden');
      localStorage.setItem('adapt_mascot_visible', 'true');
    } else {
      document.body.classList.add('mascot-hidden');
      localStorage.setItem('adapt_mascot_visible', 'false');
    }
  },

  /**
   * Initialize saved mascot preferences
   */
  init: function() {
    const saved = localStorage.getItem('adapt_mascot_visible');
    if (saved === 'false') {
      document.body.classList.add('mascot-hidden');
    }
  }
};

/**
 * ADDI COMPANION — Floating Learning Buddy Widget
 * A persistent, non-intrusive floating ADDI that provides encouragement.
 * Hidden in Calm Mode, hidden when mascot visibility is off.
 * Fully keyboard accessible and screen-reader friendly.
 */
const AddiCompanion = {
  _mounted: false,
  _container: null,
  _speechTimeout: null,

  /** Encouraging messages pool — never negative, never rushing */
  MESSAGES: [
    "You've got this! 💪",
    "Take your time — no rush!",
    "Every small step counts! 🌟",
    "You're doing great!",
    "Curious minds learn best! 🔍",
    "Keep going — I believe in you!",
    "Learning is an adventure! 🗺️",
    "Mistakes help us grow! 🌱",
    "Your brain is amazing! 🧠",
    "One step at a time! 👣"
  ],

  /**
   * Mount the floating companion into the page
   * @param {object} options - { position: 'bottom-right'|'bottom-left' }
   */
  mount: function(options = {}) {
    if (this._mounted || typeof document === 'undefined') return;

    const position = options.position || 'bottom-right';

    // Create companion container
    const container = document.createElement('div');
    container.className = 'addi-companion';
    container.setAttribute('data-position', position);
    container.setAttribute('role', 'complementary');
    container.setAttribute('aria-label', 'ADDI learning companion');

    // Speech bubble (hidden initially)
    const speech = document.createElement('div');
    speech.className = 'addi-companion-speech';
    speech.setAttribute('aria-live', 'polite');
    speech.setAttribute('aria-atomic', 'true');

    // ADDI button
    const btn = document.createElement('button');
    btn.className = 'addi-companion-btn';
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-label', 'Talk to ADDI, your learning buddy');
    btn.innerHTML = AddiMascot.render('wave', { size: 56, isDecorative: true });

    // Click to show encouragement
    btn.addEventListener('click', () => {
      this.showEncouragement();
      // Play pop sound if available
      if (typeof ClayAudio !== 'undefined') {
        ClayAudio.play('pop');
      }
    });

    // Keyboard support
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        btn.click();
      }
    });

    container.appendChild(speech);
    container.appendChild(btn);
    document.body.appendChild(container);

    this._container = container;
    this._mounted = true;

    // Show initial greeting after a brief delay
    setTimeout(() => {
      if (!document.body.classList.contains('mascot-hidden') &&
          document.documentElement.getAttribute('data-theme-mode') !== 'calm') {
        this.showEncouragement("Hi there! I'm ADDI — click me anytime! 👋");
      }
    }, 2500);
  },

  /**
   * Show an encouraging speech bubble
   * @param {string} [message] - Specific message, or random from pool
   */
  showEncouragement: function(message) {
    if (!this._container) return;

    // Don't show in calm mode or when mascot is hidden
    if (document.body.classList.contains('mascot-hidden') ||
        document.documentElement.getAttribute('data-theme-mode') === 'calm') {
      return;
    }

    const speech = this._container.querySelector('.addi-companion-speech');
    if (!speech) return;

    // Pick message
    const msg = message || this.MESSAGES[Math.floor(Math.random() * this.MESSAGES.length)];
    speech.textContent = msg;
    speech.classList.add('is-visible');

    // Swap ADDI to cheer
    const btn = this._container.querySelector('.addi-companion-btn');
    if (btn) {
      btn.innerHTML = AddiMascot.render('cheer', { size: 56, isDecorative: true });
    }

    // Auto-hide after 4 seconds
    clearTimeout(this._speechTimeout);
    this._speechTimeout = setTimeout(() => {
      speech.classList.remove('is-visible');
      if (btn) {
        btn.innerHTML = AddiMascot.render('wave', { size: 56, isDecorative: true });
      }
    }, 4000);
  },

  /**
   * React to specific learning events
   * @param {string} event - 'correct'|'incorrect'|'complete'|'start'|'streak'
   */
  react: function(event) {
    if (!this._container) return;

    const reactions = {
      correct: { msg: "That's right! Amazing! 🎉", pose: 'cheer' },
      incorrect: { msg: "No worries — try again! 💪", pose: 'support' },
      complete: { msg: "You finished! I'm so proud! 🏆", pose: 'celebration' },
      start: { msg: "Let's learn something new! 📚", pose: 'study' },
      streak: { msg: "You're on a roll! Keep going! 🔥", pose: 'celebration' }
    };

    const reaction = reactions[event] || reactions.correct;

    // Don't show in calm mode or when mascot is hidden
    if (document.body.classList.contains('mascot-hidden') ||
        document.documentElement.getAttribute('data-theme-mode') === 'calm') {
      return;
    }

    const speech = this._container.querySelector('.addi-companion-speech');
    const btn = this._container.querySelector('.addi-companion-btn');

    if (speech) {
      speech.textContent = reaction.msg;
      speech.classList.add('is-visible');
    }

    if (btn) {
      btn.innerHTML = AddiMascot.render(reaction.pose, { size: 56, isDecorative: true });
    }

    clearTimeout(this._speechTimeout);
    this._speechTimeout = setTimeout(() => {
      if (speech) speech.classList.remove('is-visible');
      if (btn) btn.innerHTML = AddiMascot.render('wave', { size: 56, isDecorative: true });
    }, 4500);
  },

  /** Unmount the companion widget */
  unmount: function() {
    if (this._container && this._container.parentNode) {
      this._container.parentNode.removeChild(this._container);
    }
    this._mounted = false;
    this._container = null;
    clearTimeout(this._speechTimeout);
  }
};

// Global window attachment for browsers
if (typeof window !== 'undefined') {
  window.AddiMascot = AddiMascot;
  window.AddiCompanion = AddiCompanion;
}

// Auto initialize on DOM ready
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    AddiMascot.init();
  });
}

// Node.js module export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AddiMascot, AddiCompanion, ADDI_EXPRESSIONS };
}
