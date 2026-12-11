document.addEventListener('DOMContentLoaded', () => {
    const dyslexiaToggle = document.getElementById('dyslexia-toggle');
    const body = document.body;

    // Check if user previously enabled dyslexia mode
    if (localStorage.getItem('dyslexiaMode') === 'true') {
        body.classList.add('dyslexia-mode');
        updateToggleButton();
    }

    if (dyslexiaToggle) {
        dyslexiaToggle.addEventListener('click', () => {
            body.classList.toggle('dyslexia-mode');
            const isEnabled = body.classList.contains('dyslexia-mode');
            
            localStorage.setItem('dyslexiaMode', isEnabled);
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

    function updateToggleButton(isEnabled) {
        if (body.classList.contains('dyslexia-mode')) {
            dyslexiaToggle.style.backgroundColor = 'var(--primary)';
            dyslexiaToggle.style.color = 'white';
        } else {
            dyslexiaToggle.style.backgroundColor = 'var(--primary-light)';
            dyslexiaToggle.style.color = 'var(--primary)';
        }
    }

    // Add simple hover sounds or voice-over placeholders for accessibility
    // (This would typically use the Web Speech API)
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach(card => {
        card.addEventListener('mouseenter', () => {
        });
    });
});
