(function (global) {
  'use strict';

  if (!global.MapleI18n && !document.querySelector('script[src*="maple-i18n.js"]')) {
    const s = document.createElement('script');
    s.src = '/@shared/ui/maple-i18n.js';
    s.defer = true;
    document.head.appendChild(s);
  }

  const PERS_KEY = 'maple_personalization_v1';

  function injectBDStyles() {
    if (document.getElementById('maple-bd-styles')) return;
    const style = document.createElement('style');
    style.id = 'maple-bd-styles';
    style.textContent = `
      .maple-bd-b { border-bottom: 2.5px solid #3b82f6; background: rgba(59, 130, 246, 0.08); border-radius: 2px; }
      .maple-bd-d { border-bottom: 2.5px solid #f59e0b; background: rgba(245, 158, 11, 0.10); border-radius: 2px; }
      .maple-bd-p { border-bottom: 2px dotted #8b5cf6; border-radius: 3px; }
      .maple-bd-q { border-bottom: 2px dotted #10b981; border-radius: 3px; }
    `;
    document.head.appendChild(style);
  }

  function applyBDDistinction(container = document.body) {
    injectBDStyles();
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !/[bdpq]/i.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        const tag = node.parentElement?.tagName;
        if (!tag || ['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'CODE', 'PRE', 'BUTTON', 'A'].includes(tag)) return NodeFilter.FILTER_REJECT;
        if (node.parentElement.closest('header, nav, button, a, .scr-btn, .btn-dyslexia, .scr-brand, .scr-pill, [data-bd-processed]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach((textNode) => {
      const text = textNode.nodeValue;
      const frag = document.createDocumentFragment();
      for (const ch of text) {
        if (ch === 'b' || ch === 'B') {
          const s = document.createElement('span');
          s.className = 'maple-bd-b';
          s.setAttribute('data-bd-processed', '1');
          s.textContent = ch;
          frag.append(s);
        } else if (ch === 'd' || ch === 'D') {
          const s = document.createElement('span');
          s.className = 'maple-bd-d';
          s.setAttribute('data-bd-processed', '1');
          s.textContent = ch;
          frag.append(s);
        } else {
          frag.append(document.createTextNode(ch));
        }
      }
      textNode.parentNode?.replaceChild(frag, textNode);
    });
  }

  function applyDyslexiaModeClass(enabled) {
    document.body.classList.toggle('dyslexia-mode', enabled);
    const btn = document.getElementById('dyslexia-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.classList.toggle('active', enabled);
    }
  }

  function initDyslexiaToggle() {
    let enabled = false;
    try { enabled = localStorage.getItem('dyslexiaMode') === 'true'; } catch (_) {}
    applyDyslexiaModeClass(enabled);

    const btn = document.getElementById('dyslexia-toggle');
    if (btn) {
      btn.addEventListener('click', () => {
        enabled = !document.body.classList.contains('dyslexia-mode');
        applyDyslexiaModeClass(enabled);
        try {
          localStorage.setItem('dyslexiaMode', String(enabled));
          const pers = loadLocalPersonalization();
          if (pers) {
            pers.dyslexiaFont = enabled;
            if (!enabled && pers.fontFamily === 'OpenDyslexic') pers.fontFamily = 'sans';
            localStorage.setItem(PERS_KEY, JSON.stringify(pers));
          }
        } catch (_) {}
      });
    }
  }

  function applyPersonalization(prefs) {
    if (!prefs || !prefs.enabled) return;
    const tintMap = {
      default: '',
      warm: '#fdf6e3',
      cream: '#fff8e7',
      blue: '#eef6ff',
      green: '#eefbf3',
      lavender: '#f5f3ff',
    };
    if (prefs.dyslexiaFont || prefs.fontFamily === 'OpenDyslexic') {
      applyDyslexiaModeClass(true);
    } else if (prefs.fontFamily === 'sans') {
      applyDyslexiaModeClass(false);
    } else if (prefs.fontFamily) {
      document.body.style.fontFamily = prefs.fontFamily === 'rounded' ? 'Nunito, system-ui, sans-serif' : prefs.fontFamily;
    }
    if (prefs.letterSpacing != null) {
      document.body.style.letterSpacing = `${prefs.letterSpacing}em`;
    } else if (prefs.wideSpacing) {
      document.body.style.letterSpacing = '0.06em';
    }
    if (prefs.lineHeight != null) {
      document.body.style.lineHeight = String(prefs.lineHeight);
    } else if (prefs.wideSpacing) {
      document.body.style.lineHeight = '1.85';
    }
    if (prefs.textScale && Number(prefs.textScale) !== 1) {
      document.body.style.fontSize = `${Math.round(Number(prefs.textScale) * 100)}%`;
    }
    if (prefs.overlayTint === 'custom' && prefs.customBgColor) {
      document.body.style.backgroundColor = prefs.customBgColor;
    } else if (prefs.overlayTint && tintMap[prefs.overlayTint] !== undefined) {
      if (tintMap[prefs.overlayTint]) document.body.style.backgroundColor = tintMap[prefs.overlayTint];
    } else if (prefs.warmTint) {
      document.body.style.backgroundColor = '#fdf6e3';
    }
    if (prefs.customTextColor) {
      document.body.style.color = prefs.customTextColor;
    }
    if (prefs.bdDistinction) {
      applyBDDistinction(document.querySelector('main') || document.body);
    }
  }

  function savePersonalization(prefs) {
    try { localStorage.setItem(PERS_KEY, JSON.stringify(prefs)); } catch (_) {}
    if (prefs?.dyslexiaFont) {
      try { localStorage.setItem('dyslexiaMode', 'true'); } catch (_) {}
    }
  }

  function loadLocalPersonalization() {
    try { return JSON.parse(localStorage.getItem(PERS_KEY) || 'null'); } catch (_) { return null; }
  }

  function applyAccessibilityProfile(profile) {
    if (!profile) return;
    const body = document.body;
    if (profile.font_family === 'OpenDyslexic' || profile.dyslexia_mode) {
      applyDyslexiaModeClass(true);
    }
    if (profile.letter_spacing) body.style.letterSpacing = `${profile.letter_spacing}em`;
    if (profile.line_height) body.style.lineHeight = String(profile.line_height);
    if (profile.text_scale && Number(profile.text_scale) !== 1) {
      body.style.fontSize = `${Math.round(Number(profile.text_scale) * 100)}%`;
    }
    const tintMap = { warm: '#fff8e7', cream: '#fdf6e3', blue: '#eef6ff', green: '#eefbf3' };
    if (profile.overlay_tint && tintMap[profile.overlay_tint]) {
      body.style.backgroundColor = tintMap[profile.overlay_tint];
    } else if (profile.bg_color) {
      body.style.backgroundColor = profile.bg_color;
    }
    const mods = profile.enabled_modules || (() => {
      try { return JSON.parse(profile.enabled_modules_json || '{}'); } catch (_) { return {}; }
    })();
    if (mods.bd_distinction) applyBDDistinction(document.querySelector('main') || document.body);
  }

  async function loadAndApplyA11y() {
    initDyslexiaToggle();
    const localPrefs = loadLocalPersonalization();
    // Only apply personalisation / dyslexia theme when the user explicitly enabled it
    if (localPrefs && localPrefs.enabled) {
      applyPersonalization(localPrefs);
    }
    try {
      const res = await fetch('/api/me/accessibility', { credentials: 'same-origin' });
      if (!res.ok) return null;
      const data = await res.json();
      if (localPrefs && localPrefs.enabled) {
        applyAccessibilityProfile(data.profile);
      }
      return data.profile;
    } catch (_) {
      return null;
    }
  }

  global.ScreeningA11y = {
    applyAccessibilityProfile,
    loadAndApplyA11y,
    initDyslexiaToggle,
    applyPersonalization,
    savePersonalization,
    applyBDDistinction,
  };
})(window);
