/**
 * ADAPT — CLAY MICROINTERACTIONS ENGINE
 * Synthesized Web Audio sound cues, canvas confetti bursts,
 * and tactile button feedback for the Claymorphism design system.
 *
 * All effects respect:
 * - Calm Mode (data-theme-mode="calm") → suppressed
 * - prefers-reduced-motion: reduce → animations disabled
 * - Sound mute toggle → audio suppressed
 * - Mascot hidden → companion reactions suppressed
 *
 * Zero external audio file dependencies — 100% Web Audio API synthesis.
 */

/* ==========================================================================
   1. CLAY AUDIO — Synthesized Sound Cues
   ========================================================================== */
const ClayAudio = {
  _ctx: null,
  _muted: false,
  _initialized: false,

  /**
   * Lazy-init AudioContext (must happen after user gesture on some browsers)
   */
  _ensureContext: function() {
    if (this._ctx) return this._ctx;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this._ctx = new AudioCtx();
        this._initialized = true;
      }
    } catch (e) {
      // Web Audio not supported — degrade silently
    }
    return this._ctx;
  },

  /**
   * Check if audio should play
   */
  _shouldPlay: function() {
    if (this._muted) return false;
    if (typeof document !== 'undefined') {
      // Suppress in Calm Mode
      if (document.documentElement.getAttribute('data-theme-mode') === 'calm') return false;
    }
    return true;
  },

  /**
   * Play a named synthesized sound cue
   * @param {string} name - 'pop' | 'success' | 'hint' | 'chime' | 'click' | 'whoosh' | 'error'
   */
  play: function(name) {
    if (!this._shouldPlay()) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    // Resume context if suspended (autoplay policy)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    try {
      switch (name) {
        case 'pop':
          this._playPop(ctx);
          break;
        case 'success':
          this._playSuccess(ctx);
          break;
        case 'hint':
          this._playHint(ctx);
          break;
        case 'chime':
          this._playChime(ctx);
          break;
        case 'click':
          this._playClick(ctx);
          break;
        case 'whoosh':
          this._playWhoosh(ctx);
          break;
        case 'error':
          this._playError(ctx);
          break;
        default:
          this._playPop(ctx);
      }
    } catch (e) {
      // Silently fail — sound is non-essential
    }
  },

  /** Soft clay pop — button press, card select */
  _playPop: function(ctx) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.08);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  },

  /** Celebratory rising arpeggio — correct answer, achievement */
  _playSuccess: function(ctx) {
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.09);
      gain.gain.setValueAtTime(0, t + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.12, t + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.09);
      osc.stop(t + i * 0.09 + 0.22);
    });
  },

  /** Gentle questioning tone — hint, suggestion */
  _playHint: function(ctx) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.linearRampToValueAtTime(554.37, t + 0.15);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  },

  /** Bright two-note chime — notification, level up */
  _playChime: function(ctx) {
    const t = ctx.currentTime;
    [659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.12);
      gain.gain.setValueAtTime(0.13, t + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.12);
      osc.stop(t + i * 0.12 + 0.32);
    });
  },

  /** Micro click — subtle tactile feedback */
  _playClick: function(ctx) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.03);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  },

  /** Soft whoosh — page transition, slide */
  _playWhoosh: function(ctx) {
    const t = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2000, t);
    filter.frequency.exponentialRampToValueAtTime(500, t + 0.15);
    filter.Q.value = 2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t);
  },

  /** Gentle descending tone — wrong answer (not harsh!) */
  _playError: function(ctx) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(350, t);
    osc.frequency.linearRampToValueAtTime(250, t + 0.18);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  },

  /**
   * Mute / unmute all audio
   * @param {boolean} muted
   */
  setMuted: function(muted) {
    this._muted = muted;
    localStorage.setItem('adapt_audio_muted', muted ? 'true' : 'false');
  },

  /** Check if currently muted */
  isMuted: function() {
    return this._muted;
  },

  /** Initialize from saved preferences */
  init: function() {
    const saved = localStorage.getItem('adapt_audio_muted');
    if (saved === 'true') {
      this._muted = true;
    }
  }
};

/* ==========================================================================
   2. CLAY CONFETTI — Lightweight Canvas Confetti Burst
   ========================================================================== */
const ClayConfetti = {
  _canvas: null,
  _ctx: null,
  _animId: null,

  /** Check if confetti should fire */
  _shouldAnimate: function() {
    if (typeof document === 'undefined') return false;
    // Suppress in Calm Mode
    if (document.documentElement.getAttribute('data-theme-mode') === 'calm') return false;
    // Suppress for reduced motion
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
  },

  /**
   * Ensure we have a full-viewport overlay canvas
   */
  _ensureCanvas: function() {
    if (this._canvas) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'clay-confetti-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:99999;';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    this._canvas = canvas;
    this._ctx = canvas.getContext('2d');

    // Resize handler
    window.addEventListener('resize', () => {
      if (this._canvas) {
        this._canvas.width = window.innerWidth;
        this._canvas.height = window.innerHeight;
      }
    });
  },

  /**
   * Fire a confetti burst at the specified viewport coordinates
   * @param {number} x - Viewport X coordinate (center of burst)
   * @param {number} y - Viewport Y coordinate (center of burst)
   * @param {object} [options] - { count, spread, colors, gravity, duration }
   */
  burst: function(x, y, options = {}) {
    if (!this._shouldAnimate()) return;
    this._ensureCanvas();

    const count = options.count || 40;
    const spread = options.spread || 360;
    const gravity = options.gravity || 0.6;
    const duration = options.duration || 1800;
    const colors = options.colors || [
      '#58CC76', '#75C8F7', '#B8A2FF', '#FFD76A', '#FFB8CA',
      '#3DAF5B', '#4AAFE6', '#8E6FEB', '#F59E0B', '#E07D97'
    ];

    const particles = [];
    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * spread - spread / 2) * (Math.PI / 180) - Math.PI / 2;
      const velocity = 4 + Math.random() * 6;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        w: 4 + Math.random() * 5,
        h: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 12,
        opacity: 1,
        shape: Math.random() > 0.5 ? 'rect' : 'circle'
      });
    }

    const startTime = performance.now();
    const ctx = this._ctx;
    const canvas = this._canvas;

    const animate = (now) => {
      const elapsed = now - startTime;
      if (elapsed > duration) {
        // Clear the canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const progress = elapsed / duration;

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += gravity * 0.15;
        p.vx *= 0.99;
        p.rotation += p.rotSpeed;
        p.opacity = 1 - progress;

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      this._animId = requestAnimationFrame(animate);
    };

    // Cancel any ongoing animation
    if (this._animId) {
      cancelAnimationFrame(this._animId);
    }
    this._animId = requestAnimationFrame(animate);
  },

  /**
   * Center-screen celebration burst
   */
  celebrate: function() {
    if (typeof window === 'undefined') return;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    this.burst(cx, cy, { count: 60, spread: 360 });
  }
};

/* ==========================================================================
   3. TACTILE BUTTON FEEDBACK — Auto-attach to Clay Buttons
   ========================================================================== */
const ClayTactile = {
  _bound: false,

  /**
   * Bind tactile feedback to all clay buttons and selection cards
   */
  bind: function() {
    if (this._bound || typeof document === 'undefined') return;

    // Delegate clicks on .clay-btn
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.clay-btn');
      if (btn && !btn.disabled) {
        ClayAudio.play('click');
      }
    }, { passive: true });

    // Delegate clicks on .clay-selection-card
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.clay-selection-card');
      if (card) {
        ClayAudio.play('pop');
      }
    }, { passive: true });

    // Delegate clicks on .answer-clay-card (quiz answers)
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.answer-clay-card');
      if (card) {
        ClayAudio.play('pop');
      }
    }, { passive: true });

    // Delegate clicks on .path-node-card (learning path nodes)
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.path-node-card');
      if (card) {
        ClayAudio.play('click');
      }
    }, { passive: true });

    this._bound = true;
  }
};

/* ==========================================================================
   4. SOUND TOGGLE UI CONTROL
   ========================================================================== */
const ClaySoundToggle = {
  /**
   * Create and insert a sound mute toggle button
   * @param {string|Element} container - Container selector or element
   * @returns {HTMLButtonElement}
   */
  create: function(container) {
    if (typeof document === 'undefined') return null;

    const btn = document.createElement('button');
    btn.className = 'clay-btn clay-btn--sm clay-btn--outline clay-sound-toggle';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Toggle sound effects');
    btn.setAttribute('title', 'Toggle sound effects');

    const updateUI = () => {
      const muted = ClayAudio.isMuted();
      btn.innerHTML = muted
        ? '<i class="ph-fill ph-speaker-slash"></i>'
        : '<i class="ph-fill ph-speaker-high"></i>';
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.title = muted ? 'Sound: Off. Click to unmute' : 'Sound: On. Click to mute';
    };

    btn.addEventListener('click', () => {
      ClayAudio.setMuted(!ClayAudio.isMuted());
      updateUI();
      if (typeof ClayUI !== 'undefined') {
        ClayUI.announceA11y(ClayAudio.isMuted() ? 'Sound effects muted' : 'Sound effects enabled');
      }
    });

    updateUI();

    // Insert into container
    const target = typeof container === 'string' ? document.querySelector(container) : container;
    if (target) {
      target.appendChild(btn);
    }

    return btn;
  }
};

/* ==========================================================================
   5. GLOBAL INITIALIZATION
   ========================================================================== */
if (typeof window !== 'undefined') {
  window.ClayAudio = ClayAudio;
  window.ClayConfetti = ClayConfetti;
  window.ClayTactile = ClayTactile;
  window.ClaySoundToggle = ClaySoundToggle;
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    ClayAudio.init();
    ClayTactile.bind();
  });
}

// Export for Node.js testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ClayAudio, ClayConfetti, ClayTactile, ClaySoundToggle };
}
