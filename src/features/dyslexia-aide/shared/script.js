window.applyGlobalSettings = function applyGlobalSettings() {
    let read = (key, fallback = '') => {
        try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; }
    };
    const root = document.documentElement;
    const body = document.body;
    const contrast = read('da_contrast') === 'true';
    root.style.setProperty('--font-main', read('da_font', "'Lexend', sans-serif"));
    root.style.setProperty('--bg-color', read('da_theme', '#F8F9FB'));
    root.style.setProperty('--text-primary', contrast ? '#000000' : '#1E293B');
    root.style.setProperty('--text-secondary', contrast ? '#1F2937' : '#64748B');
    body.style.fontSize = `${parseFloat(read('da_size', '16px')) || 16}px`;
    body.style.letterSpacing = read('da_letter', '0em');
    body.style.wordSpacing = read('da_word', '0em');
    body.style.lineHeight = read('da_line', '1.6');
    body.classList.toggle('reduce-motion', read('da_motion') === 'true');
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
