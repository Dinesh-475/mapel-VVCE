/**
 * GLOBAL PROFILE CONTEXT MANAGER
 * Syncs user profile state across all Maple pages using centralized LocalStorage hydration.
 */

document.addEventListener('DOMContentLoaded', () => {
    hydrateGlobalProfile();
});

function hydrateGlobalProfile() {
    // Target the shared sidebar profile card
    const signinCard = document.getElementById('sidebarSigninCard');
    
    // Attempt to hydrate Dyslexia Dashboard specific profile markers if they exist
    const dyslexiaAvatar = document.querySelector('.user-profile .avatar');
    const dyslexiaName = document.querySelector('.user-info h4');
    const dyslexiaLevel = document.querySelector('.user-info p');
    const dyslexiaGreeting = document.querySelector('.greeting-text h1');

    // Retrieve global state
    const name = localStorage.getItem('maple_userName');
    const gender = localStorage.getItem('maple_userGender');
    const level = localStorage.getItem('maple_userLevel') || '1';

    let avatarUrl = '';
    if (name) {
        // Generate stable avatar based on gender context
        avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}&backgroundColor=c0aede`;
        if (gender === 'Male') {
            avatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`;
        } else if (gender === 'Female') {
            avatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}123`;
        }
    }

    // Hydrate standard sidebar card
    if (signinCard) {
        if (name) {
            signinCard.innerHTML = `
                <div style="display: flex; align-items: center; gap: 12px; width: 100%;">
                    <img src="${avatarUrl}" alt="Profile" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; background: #e5e7eb; border: 1px solid rgba(0,0,0,0.1); flex-shrink: 0;">
                    <div style="text-align: left; flex: 1; overflow: hidden;">
                        <h4 style="margin:0 0 2px 0; font-size: 14px; color: var(--text-main); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${name}</h4>
                        <p style="margin:0; font-size: 12px; color: var(--text-muted); font-weight: 500;">Level ${level} <i class="ph-fill ph-star" style="color: #f59e0b;"></i></p>
                    </div>
                </div>
            `;
            signinCard.style.padding = '12px 16px';
            signinCard.style.display = 'flex';
            signinCard.style.alignItems = 'center';
            signinCard.style.background = '#ffffff';
            signinCard.style.border = '1px solid var(--border)';
            signinCard.style.boxShadow = '0 2px 10px rgba(0,0,0,0.02)';
            signinCard.style.textDecoration = 'none';
        } else {
            // Fallback for not logged in
            signinCard.innerHTML = `
                <div style="text-align: center; width: 100%;">
                    <i class="ph-fill ph-user-circle" style="font-size: 32px; color: var(--text-muted); margin-bottom: 8px;"></i>
                    <h4 style="margin: 0 0 4px 0; font-size: 14px; color: var(--text-main);">Guest Learner</h4>
                    <p style="margin: 0 0 12px 0; font-size: 12px; color: var(--text-muted);">Sign in to track progress</p>
                    <button onclick="if(typeof openLoginModal === 'function') { openLoginModal(); } else { window.location.href='index.html?login=1'; }" style="background: var(--primary); color: white; border: none; padding: 8px 16px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; width: 100%; transition: opacity 0.2s;">Log In</button>
                </div>
            `;
            signinCard.style.padding = '16px';
            signinCard.style.background = 'linear-gradient(135deg, rgba(147,51,234,0.03), rgba(59,130,246,0.03))';
            signinCard.style.border = '1px dashed var(--border)';
            signinCard.style.boxShadow = 'none';
        }
    }

    // Hydrate Dyslexia mode explicitly
    if (dyslexiaAvatar && name) {
        dyslexiaAvatar.src = avatarUrl;
        dyslexiaAvatar.style.visibility = 'visible';
        dyslexiaAvatar.style.objectFit = 'cover';
        dyslexiaAvatar.style.background = '#e5e7eb';
        if (dyslexiaName) dyslexiaName.textContent = name;
        if (dyslexiaLevel) dyslexiaLevel.innerHTML = `Level ${level} <i class="ph-fill ph-star" style="color: #FBBF24;"></i>`;
        if (dyslexiaGreeting) dyslexiaGreeting.innerHTML = `Hi ${name}! <span class="wave">👋</span>`;
    }
}
