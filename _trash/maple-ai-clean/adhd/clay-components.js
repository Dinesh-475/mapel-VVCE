/**
 * ADAPT — CLAYMORPHISM INTERACTIVE COMPONENTS & ACCESSIBILITY CONTROLLER
 * Supports WCAG 2.2 AA Keyboard Navigation, ARIA States, and Dual Theme Modes.
 */

const ClayUI = {
  /**
   * Theme & Accessibility State
   */
  state: {
    themeMode: 'playful', // 'playful' | 'calm'
    dyslexiaFont: false,
    mascotVisible: true,
    reducedMotion: false
  },

  /**
   * Initialize Clay UI System & restore saved user preferences
   */
  init: function() {
    // 1. Restore Theme Mode (Playful vs Calm)
    const savedTheme = localStorage.getItem('adapt_theme_mode') || 'playful';
    this.setThemeMode(savedTheme, false);

    // 2. Restore Dyslexia Font
    const savedFont = localStorage.getItem('adapt_font_dyslexic') === 'true' || 
                      localStorage.getItem('maple_dyslexiaMode') === 'true';
    this.setDyslexiaFont(savedFont, false);

    // 3. Restore Mascot Visibility
    const savedMascot = localStorage.getItem('adapt_mascot_visible') !== 'false';
    this.setMascotVisibility(savedMascot, false);

    // 4. Bind interactive elements
    this.bindModals();
    this.bindSelectionCards();
    this.bindTooltips();
    this.bindKeyboardShortcuts();
    this.injectSkipLink();

    // 5. Check System Reduced Motion
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.state.reducedMotion = true;
    }
  },

  /**
   * Switch between Playful (3D Clay) and Calm (Distraction-free) Modes
   */
  setThemeMode: function(mode, save = true) {
    this.state.themeMode = mode;
    document.documentElement.setAttribute('data-theme-mode', mode);
    if (mode === 'calm') {
      document.body.classList.add('theme-calm');
    } else {
      document.body.classList.remove('theme-calm');
    }
    if (save) {
      localStorage.setItem('adapt_theme_mode', mode);
      this.announceA11y(`Switched to ${mode} mode`);
    }
  },

  /**
   * Toggle Dyslexia-friendly typography
   */
  setDyslexiaFont: function(enabled, save = true) {
    this.state.dyslexiaFont = enabled;
    if (enabled) {
      document.body.classList.add('dyslexia-mode');
      document.documentElement.setAttribute('data-font', 'dyslexic');
    } else {
      document.body.classList.remove('dyslexia-mode');
      document.documentElement.removeAttribute('data-font');
    }
    if (save) {
      localStorage.setItem('adapt_font_dyslexic', enabled ? 'true' : 'false');
      localStorage.setItem('maple_dyslexiaMode', enabled ? 'true' : 'false');
      this.announceA11y(enabled ? 'Dyslexia friendly font enabled' : 'Standard font enabled');
    }
  },

  /**
   * Toggle Mascot Visibility
   */
  setMascotVisibility: function(visible, save = true) {
    this.state.mascotVisible = visible;
    if (visible) {
      document.body.classList.remove('mascot-hidden');
    } else {
      document.body.classList.add('mascot-hidden');
    }
    if (save) {
      localStorage.setItem('adapt_mascot_visible', visible ? 'true' : 'false');
      this.announceA11y(visible ? 'Mascot enabled' : 'Mascot hidden for focus');
    }
  },

  /**
   * Screen-reader live region announcement
   */
  announceA11y: function(message) {
    let announcer = document.getElementById('clayA11yAnnouncer');
    if (!announcer) {
      announcer = document.createElement('div');
      announcer.id = 'clayA11yAnnouncer';
      announcer.className = 'sr-only';
      announcer.setAttribute('aria-live', 'polite');
      announcer.setAttribute('aria-atomic', 'true');
      document.body.appendChild(announcer);
    }
    announcer.textContent = message;
  },

  /**
   * Modal Management with Accessible Focus Lock & ESC key handling
   */
  openModal: function(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');

    // Save previous active element for return focus
    this._lastFocusedElement = document.activeElement;

    // Focus close button or first actionable element
    const focusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusable) focusable.focus();

    // Keydown handler for Escape & Trap Focus
    this._modalKeyHandler = (e) => {
      if (e.key === 'Escape') {
        this.closeModal(modalId);
      }
      if (e.key === 'Tab') {
        const focusables = Array.from(modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    };
    document.addEventListener('keydown', this._modalKeyHandler);
    this.announceA11y('Dialog opened');
  },

  closeModal: function(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');

    if (this._modalKeyHandler) {
      document.removeEventListener('keydown', this._modalKeyHandler);
    }

    if (this._lastFocusedElement && typeof this._lastFocusedElement.focus === 'function') {
      this._lastFocusedElement.focus();
    }
    this.announceA11y('Dialog closed');
  },

  bindModals: function() {
    document.querySelectorAll('[data-clay-modal-target]').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-clay-modal-target');
        this.openModal(targetId);
      });
    });

    document.querySelectorAll('[data-clay-modal-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.clay-modal-overlay');
        if (modal && modal.id) {
          this.closeModal(modal.id);
        }
      });
    });

    // Close when clicking overlay backdrop directly
    document.querySelectorAll('.clay-modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          this.closeModal(overlay.id);
        }
      });
    });
  },

  /**
   * Selection Cards (Multi-select or single select with keyboard navigation)
   */
  bindSelectionCards: function() {
    document.querySelectorAll('.clay-selection-card').forEach(card => {
      const input = card.querySelector('input[type="checkbox"], input[type="radio"]');

      // Make card keyboard accessible
      if (!card.hasAttribute('tabindex')) {
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', input && input.type === 'radio' ? 'radio' : 'checkbox');
      }

      const syncState = () => {
        if (!input) return;
        if (input.type === 'radio' && input.checked) {
          // Unselect siblings
          const groupName = input.name;
          if (groupName) {
            document.querySelectorAll(`input[name="${groupName}"]`).forEach(siblingInput => {
              const siblingCard = siblingInput.closest('.clay-selection-card');
              if (siblingCard) {
                siblingCard.classList.remove('is-selected');
                siblingCard.setAttribute('aria-checked', 'false');
              }
            });
          }
        }
        if (input.checked) {
          card.classList.add('is-selected');
          card.setAttribute('aria-checked', 'true');
        } else {
          card.classList.remove('is-selected');
          card.setAttribute('aria-checked', 'false');
        }
      };

      // Click handler
      card.addEventListener('click', (e) => {
        if (e.target !== input) {
          if (input) {
            if (input.type === 'checkbox') {
              input.checked = !input.checked;
            } else if (input.type === 'radio') {
              input.checked = true;
            }
            input.dispatchEvent(new Event('change'));
          }
        }
        syncState();
      });

      // Keyboard Space/Enter handler
      card.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          card.click();
        }
      });

      if (input) {
        input.addEventListener('change', syncState);
        // Initial sync
        syncState();
      }
    });
  },

  /**
   * Accessible Tooltip Setup
   */
  bindTooltips: function() {
    document.querySelectorAll('[data-clay-tooltip]').forEach(el => {
      el.classList.add('clay-tooltip-trigger');
      if (!el.hasAttribute('tabindex') && el.tagName !== 'BUTTON' && el.tagName !== 'A') {
        el.setAttribute('tabindex', '0');
      }
      const text = el.getAttribute('data-clay-tooltip');
      let tooltip = el.querySelector('.clay-tooltip');
      if (!tooltip) {
        tooltip = document.createElement('span');
        tooltip.className = 'clay-tooltip';
        tooltip.setAttribute('role', 'tooltip');
        tooltip.textContent = text;
        el.appendChild(tooltip);
      }
    });
  },

  /**
   * Helper to set progress on a ClayProgressBar
   */
  setProgress: function(elementId, percent) {
    const track = document.getElementById(elementId);
    if (!track) return;
    const fill = track.querySelector('.clay-progress-fill');
    if (fill) {
      fill.style.width = `${Math.min(100, Math.max(0, percent))}%`;
      track.setAttribute('aria-valuenow', percent);
    }
  },

  /**
   * Global Keyboard Shortcuts (WCAG 2.1.1 & 2.1.4)
   * Alt+M: Toggle Playful/Calm Mode
   * Alt+D: Toggle Dyslexia Font
   * Alt+A: Talk to ADDI Companion
   * Alt+S: Toggle Sound Mute
   * Alt+H: Toggle Mascot Visibility
   */
  bindKeyboardShortcuts: function() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', (e) => {
      // Ignore if user is inside an input/textarea/editable
      const target = e.target;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isInput) return;

      if (e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'm' || key === 't') {
          e.preventDefault();
          const next = this.state.themeMode === 'playful' ? 'calm' : 'playful';
          this.setThemeMode(next);
        } else if (key === 'd') {
          e.preventDefault();
          this.setDyslexiaFont(!this.state.dyslexiaFont);
        } else if (key === 'a') {
          e.preventDefault();
          if (typeof AddiCompanion !== 'undefined') {
            AddiCompanion.showEncouragement();
          }
        } else if (key === 's') {
          e.preventDefault();
          if (typeof ClayAudio !== 'undefined') {
            ClayAudio.setMuted(!ClayAudio.isMuted());
            this.announceA11y(ClayAudio.isMuted() ? 'Sound muted' : 'Sound unmuted');
          }
        } else if (key === 'h') {
          e.preventDefault();
          this.setMascotVisibility(!this.state.mascotVisible);
        }
      }
    });
  },

  /**
   * Automatically injects an accessible "Skip to main content" link (WCAG 2.4.1)
   */
  injectSkipLink: function() {
    if (typeof document === 'undefined') return;
    if (document.querySelector('.skip-to-content')) return;

    const skipLink = document.createElement('a');
    skipLink.href = '#main-content';
    skipLink.className = 'skip-to-content';
    skipLink.textContent = 'Skip to main content';

    skipLink.addEventListener('click', (e) => {
      const main = document.getElementById('main-content') || document.querySelector('main');
      if (main) {
        e.preventDefault();
        main.setAttribute('tabindex', '-1');
        main.focus();
      }
    });

    if (document.body && document.body.firstChild) {
      document.body.insertBefore(skipLink, document.body.firstChild);
    }
  }
};

// Global mount
if (typeof window !== 'undefined') {
  window.ClayUI = ClayUI;
  document.addEventListener('DOMContentLoaded', () => {
    ClayUI.init();
  });
}

// Node.js module export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ClayUI;
}
