// ─── XP & PROGRESSION SYSTEM ───
const XP_SYSTEM = {
    RANKS: [
        { name: 'Space Cadet',     minXP: 0,     cssClass: 'rank-cadet',     icon: '🛸', color: '#94A3B8' },
        { name: 'Cosmonaut',       minXP: 200,   cssClass: 'rank-cosmo',     icon: '🚀', color: '#60A5FA' },
        { name: 'Star Pilot',      minXP: 600,   cssClass: 'rank-pilot',     icon: '⭐', color: '#A78BFA' },
        { name: 'Galaxy Commander',minXP: 1500,  cssClass: 'rank-commander', icon: '🌌', color: '#FBBF24' },
    ],
    ACHIEVEMENTS: [
        { id: 'first_flight',  name: 'First Flight',   desc: 'Play your first game!',          xp: 50,  icon: '🚀' },
        { id: 'combo_5',       name: 'Combo Star',     desc: 'Hit a 5x combo!',                xp: 30,  icon: '⚡' },
        { id: 'combo_10',      name: 'Combo King',     desc: 'Hit a 10x combo!',               xp: 60,  icon: '👑' },
        { id: 'perfect_lexa',  name: 'Letter Hero',    desc: 'Perfect score on Planet Lexa!',  xp: 100, icon: '🔤' },
        { id: 'streak_3',      name: 'Streak Starter', desc: '3-day streak!',                  xp: 50,  icon: '🔥' },
        { id: 'streak_7',      name: 'Week Warrior',   desc: '7-day streak!',                  xp: 150, icon: '💫' },
        { id: 'galaxy_master', name: 'Galaxy Master',  desc: 'Reach 1500 XP!',                 xp: 0,   icon: '🌌' },
    ],

    get data() {
        const raw = localStorage.getItem('dyslexiaide_xp');
        return raw ? JSON.parse(raw) : {
            xp: 0, totalXP: 0,
            streak: 0, lastPlayDate: null,
            achievements: [], unlockedPlanets: ['lexa'],
            gamesPlayed: 0, highScores: {}
        };
    },

    save(data) {
        localStorage.setItem('dyslexiaide_xp', JSON.stringify(data));
    },

    addXP(amount, reason = '') {
        const data = this.data;
        data.xp += amount;
        data.totalXP += amount;
        this.save(data);
        this.checkAchievements();
        this.updateUI();
        if (amount > 0) spawnXPPopup(amount);
        return data;
    },

    checkStreak() {
        const data = this.data;
        const today = new Date().toDateString();
        if (data.lastPlayDate === today) return;
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        data.streak = data.lastPlayDate === yesterday ? (data.streak + 1) : 1;
        data.lastPlayDate = today;
        data.gamesPlayed = (data.gamesPlayed || 0) + 1;
        this.save(data);
        if (data.streak === 3) this.unlock('streak_3');
        if (data.streak === 7) this.unlock('streak_7');
    },

    unlock(id) {
        const data = this.data;
        if (data.achievements.includes(id)) return;
        const ach = this.ACHIEVEMENTS.find(a => a.id === id);
        if (!ach) return;
        data.achievements.push(id);
        data.xp += ach.xp;
        data.totalXP += ach.xp;
        this.save(data);
        showAchievementToast(ach);
    },

    checkAchievements() {
        const data = this.data;
        if (data.gamesPlayed >= 1) this.unlock('first_flight');
        if (data.totalXP >= 1500) this.unlock('galaxy_master');
    },

    getRank(xp) {
        let rank = this.RANKS[0];
        for (const r of this.RANKS) {
            if (xp >= r.minXP) rank = r;
        }
        return rank;
    },

    getNextRankXP(xp) {
        for (const r of this.RANKS) {
            if (xp < r.minXP) return r.minXP;
        }
        return null;
    },

    getProgressToNext(xp) {
        const ranks = this.RANKS;
        for (let i = 0; i < ranks.length - 1; i++) {
            if (xp < ranks[i+1].minXP) {
                const range = ranks[i+1].minXP - ranks[i].minXP;
                const progress = xp - ranks[i].minXP;
                return Math.min(100, Math.round((progress / range) * 100));
            }
        }
        return 100;
    },

    updateUI() {
        const data = this.data;
        const xpFill = document.getElementById('xp-bar-fill');
        const xpLabel = document.getElementById('xp-label');
        const rankBadge = document.getElementById('rank-badge');
        const streakEl = document.getElementById('streak-count');

        if (xpFill) xpFill.style.width = this.getProgressToNext(data.xp) + '%';
        if (xpLabel) xpLabel.textContent = `${data.xp} XP`;

        if (rankBadge) {
            const rank = this.getRank(data.xp);
            rankBadge.textContent = rank.icon + ' ' + rank.name;
            rankBadge.className = 'rank-badge ' + rank.cssClass;
        }

        if (streakEl) streakEl.textContent = data.streak || 0;
    },

    saveHighScore(planet, score) {
        const data = this.data;
        data.highScores = data.highScores || {};
        if (!data.highScores[planet] || score > data.highScores[planet]) {
            data.highScores[planet] = score;
        }
        this.save(data);
    }
};

// ─── ACHIEVEMENT TOAST ───
function showAchievementToast(ach) {
    let toast = document.getElementById('achievement-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'achievement-toast';
        toast.className = 'achievement-toast';
        document.body.appendChild(toast);
    }
    toast.innerHTML = `${ach.icon} Achievement Unlocked: <strong>${ach.name}</strong>`;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3500);
}

// ─── XP POPUP ───
function spawnXPPopup(amount) {
    const el = document.createElement('div');
    el.textContent = '+' + amount + ' XP';
    el.style.cssText = `
        position:fixed; bottom:120px; right:120px; z-index:1001;
        font-family:var(--font-game,monospace); font-size:18px; font-weight:700;
        color:#FBBF24; text-shadow:0 0 10px rgba(251,191,36,0.8);
        pointer-events:none; animation:xp-float 1.2s ease-out forwards;
    `;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
}

// ─── XP FLOAT ANIMATION ───
if (!document.getElementById('xp-float-style')) {
    const s = document.createElement('style');
    s.id = 'xp-float-style';
    s.textContent = `@keyframes xp-float{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-60px);opacity:0}}`;
    document.head.appendChild(s);
}

// ─── PARTICLE BURST ───
function spawnParticles(x, y, color = '#A78BFA', count = 12) {
    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        const angle = (i / count) * 360;
        const dist = 40 + Math.random() * 60;
        const tx = Math.cos((angle * Math.PI) / 180) * dist;
        const ty = Math.sin((angle * Math.PI) / 180) * dist;
        const size = 4 + Math.random() * 6;
        p.className = 'particle';
        p.style.cssText = `
            left:${x}px; top:${y}px; width:${size}px; height:${size}px;
            background:${color}; --tx:${tx}px; --ty:${ty}px;
            box-shadow:0 0 6px ${color};
        `;
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 800);
    }
}

// ─── SCREEN FLASH ───
function screenFlash(type = 'correct') {
    const el = document.createElement('div');
    el.className = type === 'correct' ? 'screen-flash-correct' : 'screen-flash-wrong';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 400);
}

// ─── STAR CANVAS ───
function initStarCanvas(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let stars = [], w, h;

    function resize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
    }

    function createStars() {
        stars = [];
        const count = Math.floor((w * h) / 3000);
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.random() * w, y: Math.random() * h,
                r: Math.random() * 1.5 + 0.2,
                opacity: Math.random() * 0.8 + 0.2,
                speed: Math.random() * 0.3 + 0.05,
                twinkle: Math.random() * Math.PI * 2,
                twinkleSpeed: Math.random() * 0.02 + 0.005,
                color: ['#F8FAFC','#C7D2FE','#DDD6FE','#BAE6FD'][Math.floor(Math.random() * 4)]
            });
        }
    }

    let meteors = [];
    function spawnMeteor() {
        meteors.push({
            x: Math.random() * w * 0.8, y: -10,
            length: 80 + Math.random() * 120,
            speed: 4 + Math.random() * 6,
            opacity: 1, angle: 35 + Math.random() * 20
        });
    }

    setInterval(spawnMeteor, 4000 + Math.random() * 4000);

    function animate() {
        ctx.clearRect(0, 0, w, h);

        // Stars
        stars.forEach(s => {
            s.twinkle += s.twinkleSpeed;
            const alpha = s.opacity * (0.6 + 0.4 * Math.sin(s.twinkle));
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = s.color;
            ctx.globalAlpha = alpha;
            ctx.fill();
        });

        // Meteors
        ctx.globalAlpha = 1;
        meteors = meteors.filter(m => m.opacity > 0);
        meteors.forEach(m => {
            const rad = (m.angle * Math.PI) / 180;
            const ex = m.x + Math.cos(rad) * m.length;
            const ey = m.y + Math.sin(rad) * m.length;
            const grad = ctx.createLinearGradient(m.x, m.y, ex, ey);
            grad.addColorStop(0, `rgba(255,255,255,0)`);
            grad.addColorStop(0.7, `rgba(200,200,255,${m.opacity * 0.6})`);
            grad.addColorStop(1, `rgba(255,255,255,${m.opacity})`);
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(ex, ey);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            m.x += Math.cos(rad) * m.speed;
            m.y += Math.sin(rad) * m.speed;
            m.opacity -= 0.015;
        });

        requestAnimationFrame(animate);
    }

    window.addEventListener('resize', () => { resize(); createStars(); });
    resize();
    createStars();
    animate();
}

// Init on load
document.addEventListener('DOMContentLoaded', () => {
    initStarCanvas(document.getElementById('star-canvas'));
    XP_SYSTEM.checkStreak();
    XP_SYSTEM.updateUI();
});
