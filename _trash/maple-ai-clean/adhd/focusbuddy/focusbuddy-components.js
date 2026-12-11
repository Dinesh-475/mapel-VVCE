/**
 * MAPLE FOCUSBUDDY — REUSABLE CLAYMORPHISM COMPONENTS
 * Scoped, accessible, ADHD-friendly UI component library.
 * Tagline: "One Little Step at a Time."
 */

(function (global) {
  'use strict';

  const FocusBuddy = {
    version: '1.0.0',

    /**
     * Component: FocusBuddyCard
     * Renders a soft rounded puffy clay card with accessible hierarchy
     */
    Card: function (options = {}) {
      const {
        id = '',
        title = '',
        subtitle = '',
        icon = 'ph-brain',
        variant = 'lavender', // lavender, mint, blue, yellow, default
        content = '',
        footer = '',
        hoverable = true,
        className = '',
        ariaRole = 'region'
      } = options;

      const cardId = id ? `id="${id}"` : '';
      const hoverClass = hoverable ? 'fb-card--hoverable' : '';
      const variantClass = variant !== 'default' ? `fb-card--${variant}` : '';
      const iconVariantClass = variant !== 'default' ? `fb-card-icon-box--${variant}` : 'fb-card-icon-box--lavender';

      return `
        <div ${cardId} class="fb-card ${variantClass} ${hoverClass} ${className}" role="${ariaRole}" aria-label="${title || 'Focus Card'}">
          <div class="fb-card-header">
            <div>
              ${title ? `<h3 class="fb-card-title">${title}</h3>` : ''}
              ${subtitle ? `<p class="fb-card-subtitle">${subtitle}</p>` : ''}
            </div>
            ${icon ? `
              <div class="fb-card-icon-box ${iconVariantClass}" aria-hidden="true">
                <i class="ph-fill ${icon}"></i>
              </div>
            ` : ''}
          </div>
          <div class="fb-card-body">
            ${content}
          </div>
          ${footer ? `<div class="fb-card-footer">${footer}</div>` : ''}
        </div>
      `;
    },

    /**
     * Component: FocusBuddyButton
     * Chunky 3D tactile button with explicit interactive states
     */
    Button: function (options = {}) {
      const {
        id = '',
        text = 'Click',
        icon = '',
        variant = 'lavender', // lavender, primary, mint, secondary
        size = 'md', // sm, md, lg
        fullWidth = false,
        onClick = '',
        href = '',
        disabled = false,
        ariaLabel = '',
        className = '',
        type = 'button'
      } = options;

      const btnId = id ? `id="${id}"` : '';
      const sizeClass = size !== 'md' ? `fb-btn--${size}` : '';
      const fullClass = fullWidth ? 'fb-btn--full' : '';
      const variantClass = `fb-btn--${variant}`;
      const ariaAttr = ariaLabel ? `aria-label="${ariaLabel}"` : '';
      const iconHtml = icon ? `<i class="ph-bold ${icon}" aria-hidden="true"></i>` : '';

      if (href) {
        return `
          <a ${btnId} href="${href}" class="fb-btn ${variantClass} ${sizeClass} ${fullClass} ${className}" ${ariaAttr}>
            ${iconHtml}
            <span>${text}</span>
          </a>
        `;
      }

      const clickAttr = onClick ? `onclick="${onClick}"` : '';
      const disabledAttr = disabled ? 'disabled aria-disabled="true"' : '';

      return `
        <button ${btnId} type="${type}" class="fb-btn ${variantClass} ${sizeClass} ${fullClass} ${className}" ${clickAttr} ${disabledAttr} ${ariaAttr}>
          ${iconHtml}
          <span>${text}</span>
        </button>
      `;
    },

    /**
     * Component: FocusBuddyProgress
     * Visual 3D progress bar with full ARIA semantics
     */
    Progress: function (options = {}) {
      const {
        id = '',
        value = 0,
        max = 100,
        label = 'Focus Progress',
        showPercentage = true,
        className = ''
      } = options;

      const percent = Math.min(100, Math.max(0, Math.round((value / max) * 100)));
      const progressId = id ? `id="${id}"` : '';

      return `
        <div ${progressId} class="fb-progress-container ${className}">
          <div class="fb-progress-track" role="progressbar" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${max}" aria-label="${label}">
            <div class="fb-progress-fill" style="width: ${percent}%;"></div>
          </div>
          <div class="fb-progress-meta">
            <span>${label}</span>
            ${showPercentage ? `<span>${percent}%</span>` : `<span>${value} / ${max}</span>`}
          </div>
        </div>
      `;
    },

    /**
     * Component: FocusBuddyHeader
     * Top header bar with Back to MAPLE, Branding, Tagline and Accessibility Access
     */
    Header: function (options = {}) {
      const {
        activeRoute = 'overview', // overview, study, games, history, settings
        basePath = './',
        mapleHome = '../../index.html'
      } = options;

      return `
        <header class="fb-header" role="banner">
          <div class="focusbuddy-layout fb-header-inner">
            <div class="fb-brand-area">
              <a href="${mapleHome}" class="fb-back-btn" title="Back to MAPLE Main Portal" aria-label="Back to MAPLE Main Portal">
                <i class="ph-bold ph-arrow-left" aria-hidden="true"></i>
                <span>Back to MAPLE</span>
              </a>

              <a href="${basePath}index.html" class="fb-brand-link" aria-label="MAPLE FocusBuddy Home">
                <div class="fb-brand-icon" aria-hidden="true">
                  <i class="ph-fill ph-brain"></i>
                </div>
                <div>
                  <h1 class="fb-brand-title">MAPLE FocusBuddy</h1>
                  <span class="fb-brand-tagline">One Little Step at a Time.</span>
                </div>
              </a>
            </div>

            <div class="fb-header-actions" aria-label="Accessibility & Preferences">
              <!-- Playful / Calm Mode Toggle -->
              <button id="fbThemeToggle" class="fb-btn fb-btn--secondary fb-btn--sm" title="Toggle Playful 3D vs Calm Mode" aria-label="Toggle Playful 3D or Calm Mode" onclick="FocusBuddy.toggleTheme()">
                <i class="ph-bold ph-palette" aria-hidden="true"></i>
                <span id="fbThemeText">Playful 3D</span>
              </button>

              <!-- Dyslexia Font Toggle -->
              <button id="fbFontToggle" class="fb-btn fb-btn--secondary fb-btn--sm" title="Toggle OpenDyslexic Typeface" aria-label="Toggle OpenDyslexic Typeface" onclick="FocusBuddy.toggleFont()">
                <i class="ph-bold ph-text-aa" aria-hidden="true"></i>
                <span id="fbFontText">Nunito</span>
              </button>

              <!-- User Profile Indicator -->
              <div id="fbUserBadge" class="fb-badge fb-badge--lavender" style="font-size:0.9rem; padding:8px 14px;">
                <i class="ph-fill ph-user-circle" aria-hidden="true"></i>
                <span id="fbUserName">Alex</span>
              </div>
            </div>
          </div>
        </header>
      `;
    },

    /**
     * Component: FocusBuddyNavigation
     * Accessible sub-route tab navigation across all 5 FocusBuddy areas
     */
    Navigation: function (activeRoute = 'overview', basePath = './') {
      const routes = [
        { id: 'overview', label: 'Welcome Hub', icon: 'ph-compass', href: `${basePath}index.html` },
        { id: 'study', label: 'Study Sessions', icon: 'ph-timer', href: `${basePath}study.html` },
        { id: 'games', label: 'Focus Games', icon: 'ph-game-controller', href: `${basePath}games.html` },
        { id: 'history', label: 'Milestones & History', icon: 'ph-chart-line-up', href: `${basePath}history.html` },
        { id: 'settings', label: 'Sensory & Preferences', icon: 'ph-gear-six', href: `${basePath}settings.html` }
      ];

      const navItems = routes.map(route => {
        const isActive = route.id === activeRoute ? 'active' : '';
        const ariaCurrent = route.id === activeRoute ? 'aria-current="page"' : '';
        return `
          <a href="${route.href}" class="fb-nav-link ${isActive}" ${ariaCurrent}>
            <i class="ph-fill ${route.icon}" aria-hidden="true"></i>
            <span>${route.label}</span>
          </a>
        `;
      }).join('');

      return `
        <nav class="fb-nav-tabs" aria-label="FocusBuddy Sections">
          ${navItems}
        </nav>
      `;
    },

    /**
     * Component: FocusBuddyEmptyState
     * Standard empty/upcoming roadmap placeholder without deceptive controls
     */
    EmptyState: function (options = {}) {
      const {
        title = 'Upcoming Feature',
        description = 'This feature is currently in preparation.',
        icon = 'ph-sparkle',
        stageBadge = 'Upcoming',
        actionButton = ''
      } = options;

      return `
        <div class="fb-empty-state" role="region" aria-label="${title}">
          <div class="fb-empty-icon-wrap" aria-hidden="true">
            <i class="ph-fill ${icon}"></i>
          </div>
          ${stageBadge ? `<span class="fb-badge fb-badge--lavender" style="margin-bottom:16px;">${stageBadge}</span>` : ''}
          <h2 class="fb-empty-title">${title}</h2>
          <p class="fb-empty-desc">${description}</p>
          ${actionButton ? `<div class="fb-empty-action">${actionButton}</div>` : ''}
        </div>
      `;
    },

    /**
     * Component: FocusBuddyDialog
     * Accessible dialog modal with ESC key trapping and focus management
     */
    Dialog: function (options = {}) {
      const {
        id = 'fbModal',
        title = 'FocusBuddy Notice',
        content = '',
        confirmText = 'Got It',
        cancelText = 'Close',
        onConfirm = `FocusBuddy.closeDialog('${id}')`,
        onCancel = `FocusBuddy.closeDialog('${id}')`
      } = options;

      return `
        <div id="${id}" class="fb-dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="${id}Title" onclick="if(event.target===this)FocusBuddy.closeDialog('${id}')">
          <div class="fb-dialog" role="document">
            <div class="fb-dialog-head">
              <h2 id="${id}Title" class="fb-dialog-title">${title}</h2>
              <button class="fb-dialog-close" aria-label="Close dialog" onclick="${onCancel}">
                <i class="ph-bold ph-x" aria-hidden="true"></i>
              </button>
            </div>
            <div class="fb-dialog-body" style="font-size:1.05rem; line-height:1.6; color:var(--fb-text-secondary);">
              ${content}
            </div>
            <div class="fb-dialog-actions">
              ${cancelText ? FocusBuddy.Button({ text: cancelText, variant: 'secondary', size: 'sm', onClick: onCancel }) : ''}
              ${confirmText ? FocusBuddy.Button({ text: confirmText, variant: 'lavender', size: 'sm', onClick: onConfirm }) : ''}
            </div>
          </div>
        </div>
      `;
    },

    /**
     * Dialog Helpers
     */
    openDialog: function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add('is-open');
        const firstFocusable = el.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (firstFocusable) firstFocusable.focus();
        document.body.style.overflow = 'hidden';
      }
    },

    closeDialog: function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('is-open');
        document.body.style.overflow = '';
      }
    },

    /**
     * Accessibility Toggle: Playful vs Calm Mode
     */
    toggleTheme: function () {
      if (typeof ClayUI !== 'undefined' && typeof ClayUI.setThemeMode === 'function') {
        const current = document.documentElement.getAttribute('data-theme-mode') || 'playful';
        const next = current === 'playful' ? 'calm' : 'playful';
        ClayUI.setThemeMode(next);
      } else {
        const isCalm = document.body.classList.contains('theme-calm');
        if (isCalm) {
          document.body.classList.remove('theme-calm');
          document.documentElement.setAttribute('data-theme-mode', 'playful');
          localStorage.setItem('adapt_theme_mode', 'playful');
        } else {
          document.body.classList.add('theme-calm');
          document.documentElement.setAttribute('data-theme-mode', 'calm');
          localStorage.setItem('adapt_theme_mode', 'calm');
        }
      }
      this.syncA11yLabels();
    },

    /**
     * Accessibility Toggle: Dyslexia-friendly font
     */
    toggleFont: function () {
      if (typeof ClayUI !== 'undefined' && typeof ClayUI.setDyslexiaFont === 'function') {
        const isDys = document.body.classList.contains('dyslexia-mode');
        ClayUI.setDyslexiaFont(!isDys);
      } else {
        const isDys = document.body.classList.contains('dyslexia-mode');
        if (isDys) {
          document.body.classList.remove('dyslexia-mode');
          document.documentElement.removeAttribute('data-font');
          localStorage.setItem('adapt_font_dyslexic', 'false');
        } else {
          document.body.classList.add('dyslexia-mode');
          document.documentElement.setAttribute('data-font', 'dyslexic');
          localStorage.setItem('adapt_font_dyslexic', 'true');
        }
      }
      this.syncA11yLabels();
    },

    /**
     * Toggle Audio Cues & Sound FX
     */
    toggleSound: function () {
      const current = localStorage.getItem('adapt_sound_enabled') !== 'false';
      const next = !current;
      localStorage.setItem('adapt_sound_enabled', next ? 'true' : 'false');
      this.syncA11yLabels();
      return next;
    },

    /**
     * Toggle Dark / Light Color Mode
     */
    toggleDarkMode: function () {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || document.body.classList.contains('dark-mode');
      const next = !isDark;
      if (next) {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.body.classList.add('dark-mode');
        localStorage.setItem('adapt_dark_mode', 'true');
      } else {
        document.documentElement.removeAttribute('data-theme');
        document.body.classList.remove('dark-mode');
        localStorage.setItem('adapt_dark_mode', 'false');
      }
      this.syncA11yLabels();
      return next;
    },

    /**
     * Set Scoped Accent Color Swatch
     */
    setAccentColor: function (color) {
      document.documentElement.style.setProperty('--fb-lavender', color);
      localStorage.setItem('adapt_accent_color', color);
    },

    /**
     * Set Font Style (Nunito, OpenDyslexic, Lexend)
     */
    setFontStyle: function (fontName) {
      if (fontName === 'dyslexic') {
        document.body.classList.add('dyslexia-mode');
        document.documentElement.setAttribute('data-font', 'dyslexic');
        localStorage.setItem('adapt_font_dyslexic', 'true');
      } else if (fontName === 'lexend') {
        document.body.classList.remove('dyslexia-mode');
        document.documentElement.setAttribute('data-font', 'lexend');
        localStorage.setItem('adapt_font_dyslexic', 'lexend');
      } else {
        document.body.classList.remove('dyslexia-mode');
        document.documentElement.removeAttribute('data-font');
        localStorage.setItem('adapt_font_dyslexic', 'false');
      }
      this.syncA11yLabels();
    },

    /**
     * Sync Labels & Profile Hydration
     */
    syncA11yLabels: function () {
      const mode = document.documentElement.getAttribute('data-theme-mode') || 'playful';
      const themeText = document.getElementById('fbThemeText');
      if (themeText) {
        themeText.textContent = mode === 'playful' ? 'Playful 3D' : 'Calm Mode';
      }

      const isDys = document.body.classList.contains('dyslexia-mode');
      const fontText = document.getElementById('fbFontText');
      if (fontText) {
        fontText.textContent = isDys ? 'OpenDyslexic' : 'Nunito';
      }

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || document.body.classList.contains('dark-mode');
      const darkText = document.getElementById('fbDarkText');
      if (darkText) {
        darkText.textContent = isDark ? 'Dark Mode' : 'Light Mode';
      }

      const soundEnabled = localStorage.getItem('adapt_sound_enabled') !== 'false';
      const soundText = document.getElementById('fbSoundText');
      if (soundText) {
        soundText.textContent = soundEnabled ? 'Sound Enabled' : 'Sound Muted';
      }

      // Hydrate user name from MAPLE localStorage
      const savedName = localStorage.getItem('maple_userName') || 'Alex';
      const userNameEl = document.getElementById('fbUserName');
      if (userNameEl) {
        userNameEl.textContent = savedName;
      }
    },

    /**
     * Initialize FocusBuddy Global Event Listeners & ESC key handler
     */
    init: function () {
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const openDialog = document.querySelector('.fb-dialog-overlay.is-open');
          if (openDialog) {
            FocusBuddy.closeDialog(openDialog.id);
          }
        }
      });

      // Hydrate theme on load
      const savedTheme = localStorage.getItem('adapt_theme_mode') || 'playful';
      if (savedTheme === 'calm') {
        document.documentElement.setAttribute('data-theme-mode', 'calm');
        document.body.classList.add('theme-calm');
      }

      const savedDyslexia = localStorage.getItem('adapt_font_dyslexic') === 'true' || localStorage.getItem('maple_dyslexiaMode') === 'true';
      if (savedDyslexia) {
        document.body.classList.add('dyslexia-mode');
        document.documentElement.setAttribute('data-font', 'dyslexic');
      }

      // Hydrate Dark Mode
      const savedDark = localStorage.getItem('adapt_dark_mode') === 'true';
      if (savedDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.body.classList.add('dark-mode');
      }

      // Hydrate Accent Color
      const savedAccent = localStorage.getItem('adapt_accent_color');
      if (savedAccent) {
        document.documentElement.style.setProperty('--fb-lavender', savedAccent);
      }

      this.syncA11yLabels();
    }
  };

  // Auto-init on DOMContentLoaded if inside browser
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => FocusBuddy.init());
    } else {
      FocusBuddy.init();
    }
  }

  // Export to global scope
  global.FocusBuddy = FocusBuddy;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FocusBuddy;
  }
})(typeof window !== 'undefined' ? window : global);
