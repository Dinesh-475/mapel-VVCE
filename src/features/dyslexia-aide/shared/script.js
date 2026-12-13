window.applyGlobalSettings = function applyGlobalSettings() {
    let read = (key, fallback = '') => {
        try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; }
    };
    let pers = null;
    try { pers = JSON.parse(localStorage.getItem('maple_personalization_v1') || 'null'); } catch (_) {}

    const root = document.documentElement;
    const body = document.body;
    const isDyslexia = body.classList.contains('dyslexia-mode') || read('dyslexiaMode') === 'true' || Boolean(pers?.enabled && pers?.dyslexiaFont);
    const contrast = read('da_contrast') === 'true' || Boolean(pers?.highContrast);

    const fontVal = isDyslexia
      ? "'OpenDyslexic', 'Comic Sans MS', sans-serif"
      : (read('da_font', '') || (pers?.enabled && pers?.fontFamily ? pers.fontFamily : "'Lexend', sans-serif"));
    const tintMap = { warm: '#fdf6e3', cream: '#fff8e7', blue: '#eef6ff', green: '#eefbf3', lavender: '#f5f3ff' };
    const bgVal = isDyslexia
      ? '#FFFBEB'
      : (read('da_theme', '') || (pers?.enabled ? (pers.overlayTint === 'custom' && pers.customBgColor ? pers.customBgColor : (tintMap[pers.overlayTint] || '')) : '') || '#F8F9FB');
    const sizePx = parseFloat(read('da_size', '')) || (pers?.enabled && pers?.textScale ? Math.round(Number(pers.textScale) * 16) : 16);
    const letterVal = isDyslexia ? (read('da_letter', '') || '0.05em') : (read('da_letter', '') || (pers?.enabled && pers?.letterSpacing != null ? `${pers.letterSpacing}em` : '0em'));
    const wordVal = isDyslexia ? (read('da_word', '') || '0.1em') : read('da_word', '0em');
    const lineVal = isDyslexia ? (read('da_line', '') || '1.75') : (read('da_line', '') || (pers?.enabled && pers?.lineHeight != null ? String(pers.lineHeight) : '1.6'));

    root.style.setProperty('--font-main', fontVal);
    root.style.setProperty('--bg-color', bgVal);
    root.style.setProperty('--text-primary', contrast ? '#000000' : '#1E293B');
    root.style.setProperty('--text-secondary', contrast ? '#1F2937' : '#64748B');

    body.style.fontFamily = fontVal;
    body.style.backgroundColor = bgVal;
    body.style.fontSize = `${sizePx}px`;
    body.style.letterSpacing = letterVal;
    body.style.wordSpacing = wordVal;
    body.style.lineHeight = lineVal;
    const mainEl = document.querySelector('.main-content');
    if (mainEl) mainEl.style.backgroundColor = bgVal;

    body.classList.toggle('reduce-motion', read('da_motion') === 'true' || Boolean(pers?.reducedMotion));
    if (pers?.enabled && pers?.dyslexiaFont) body.classList.add('dyslexia-mode');
};

document.addEventListener('DOMContentLoaded', () => {
    window.applyGlobalSettings();
    const dyslexiaToggle = document.getElementById('dyslexia-toggle');
    const body = document.body;

    // Check if user previously enabled dyslexia mode
    let savedDyslexiaMode = false;
    try { savedDyslexiaMode = localStorage.getItem('dyslexiaMode') === 'true'; } catch (_) {}
    if (savedDyslexiaMode) {
        body.classList.add('dyslexia-mode');
        updateToggleButton();
    }

    if (dyslexiaToggle) {
        dyslexiaToggle.addEventListener('click', () => {
            body.classList.toggle('dyslexia-mode');
            const isEnabled = body.classList.contains('dyslexia-mode');
            
            try { localStorage.setItem('dyslexiaMode', isEnabled); } catch (_) {}
            window.applyGlobalSettings();
            updateToggleButton(isEnabled);
            
            // Add a gentle micro-animation to cards when mode switches
            const cards = document.querySelectorAll('.feature-card, .continue-card');
            cards.forEach(card => {
                card.style.transform = 'scale(0.98)';
                setTimeout(() => {
                    card.style.transform = '';
                }, 150);
            });
        });
    }

    document.querySelectorAll('[id^="set-"]').forEach((control) => {
        const key = `da_${control.id.slice(4)}`;
        if (['da_font', 'da_size', 'da_letter', 'da_word', 'da_line', 'da_contrast'].includes(key)) return;
        const saved = readSetting(key);
        if (saved !== null) {
            if (control.type === 'checkbox') control.checked = saved === 'true';
            else control.value = saved;
        }
        const save = () => {
            try { localStorage.setItem(key, control.type === 'checkbox' ? control.checked : control.value); } catch (_) {}
            window.applyGlobalSettings();
        };
        control.addEventListener(control.type === 'range' ? 'input' : 'change', save);
    });

    const calibrateButton = document.querySelector('[data-open-neurolens]');
    calibrateButton?.addEventListener('click', () => { window.location.href = '/neuro'; });

    function updateToggleButton(isEnabled) {
        if (!dyslexiaToggle) return;
        if (body.classList.contains('dyslexia-mode')) {
            dyslexiaToggle.style.backgroundColor = 'var(--primary)';
            dyslexiaToggle.style.color = 'white';
        } else {
            dyslexiaToggle.style.backgroundColor = 'var(--primary-light)';
            dyslexiaToggle.style.color = 'var(--primary)';
        }
    }

    function readSetting(key) {
        try { return localStorage.getItem(key); } catch (_) { return null; }
    }

    // Add simple hover sounds or voice-over placeholders for accessibility
    // (This would typically use the Web Speech API)
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach(card => {
        card.addEventListener('mouseenter', () => {
        });
    });
});
