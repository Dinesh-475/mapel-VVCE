/**
 * MAPLE GLOBAL UI SYSTEM
 * Only two features:
 *   1. Bold "Maple AI" sidebar header (no SVG logo)
 *   2. Floating Quick Notes (bottom-right, with float animation)
 */

(function () {
    'use strict';

    const stickyCSS = `
        #maple-sticky-fab {
            position: fixed; bottom: 28px; right: 28px; z-index: 9000;
            width: 52px; height: 52px; border-radius: 16px; border: none; cursor: pointer;
            background: linear-gradient(135deg, #7e41fa 0%, #a78bfa 100%);
            color: white; font-size: 24px; display: flex; align-items: center; justify-content: center;
            box-shadow: 0 8px 24px rgba(126,65,250,0.35);
            animation: stickyFloat 3s ease-in-out infinite;
            transition: transform 0.2s;
        }
        #maple-sticky-fab:hover { animation: none; transform: scale(1.1); }
        @keyframes stickyFloat {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-6px); }
        }

        #maple-sticky-panel {
            position: fixed; bottom: 90px; right: 28px; z-index: 9001;
            width: 320px; max-height: 420px; background: var(--bg-card, #fff);
            border-radius: 20px; border: 1px solid var(--border, #e2e8f0);
            box-shadow: 0 20px 50px rgba(0,0,0,0.15);
            display: none; flex-direction: column; overflow: hidden;
            animation: panelSlideUp 0.35s cubic-bezier(0.175,0.885,0.32,1.275);
        }
        @keyframes panelSlideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        #maple-sticky-panel.open { display: flex; }

        .sn-header { padding: 16px 20px; border-bottom: 1px solid var(--border, #e2e8f0); display: flex; justify-content: space-between; align-items: center; }
        .sn-header h3 { margin: 0; font-size: 16px; font-weight: 700; color: var(--text-main, #0f172a); }
        .sn-close { background: none; border: none; font-size: 20px; cursor: pointer; color: var(--text-muted, #64748b); padding: 4px; }

        .sn-body { flex: 1; overflow-y: auto; padding: 16px 20px; }
        .sn-body::-webkit-scrollbar { width: 4px; }
        .sn-body::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 4px; }

        .sn-note {
            padding: 12px; border-radius: 12px; margin-bottom: 10px; position: relative;
            border-left: 4px solid var(--nc, #a78bfa); font-size: 13px; line-height: 1.5;
            color: var(--text-main, #0f172a); word-break: break-word;
        }
        .sn-note-del { position: absolute; top: 8px; right: 8px; background: none; border: none; cursor: pointer; font-size: 14px; color: var(--text-muted); opacity: 0.5; }
        .sn-note-del:hover { opacity: 1; color: #ef4444; }

        .sn-input-area { padding: 12px 20px 16px; border-top: 1px solid var(--border, #e2e8f0); }
        .sn-input-area input {
            width: 100%; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--border, #e2e8f0);
            background: var(--bg-main, #f8fafc); font-family: inherit; font-size: 13px; outline: none;
            margin-bottom: 10px; box-sizing: border-box; font-weight: 500;
        }
        .sn-input-area input:focus { border-color: #7e41fa; }
        .sn-bottom-row { display: flex; justify-content: space-between; align-items: center; }
        .sn-colors { display: flex; gap: 6px; }
        .sn-color-dot { width: 18px; height: 18px; border-radius: 50%; cursor: pointer; border: 2px solid transparent; transition: transform 0.2s; }
        .sn-color-dot:hover, .sn-color-dot.active { transform: scale(1.25); border-color: var(--text-main, #334155); }
        .sn-add-btn {
            background: #7e41fa; color: white; border: none; width: 30px; height: 30px; border-radius: 8px;
            display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 18px;
        }
        .sn-add-btn:hover { background: #6d28d9; }
    `;

    const globalOverrideCSS = `
        .sidebar-nav .nav-item { font-weight: 700 !important; font-size: 14.5px !important; letter-spacing: 0.2px; }
        .sidebar-nav .nav-section { font-weight: 800 !important; font-size: 12px !important; letter-spacing: 0.8px; color: #64748b !important; }
        .sidebar-nav .nav-item.active { background: #eff6ff !important; color: #2563eb !important; border-left: 4px solid #2563eb !important; border-radius: 0 10px 10px 0 !important; }
        .sidebar-nav .nav-item.active i { color: #2563eb !important; }
        #sidebarSigninCard h4, #sidebarSigninCard p { font-weight: 700 !important; }
        .sidebar-header { margin-bottom: 30px !important; }
    `;

    function injectStyles() {
        const style = document.createElement('style');
        style.id = 'maple-global-ui-css';
        style.textContent = globalOverrideCSS + stickyCSS;
        document.head.appendChild(style);
    }

    function fixSidebarHeader() {
        const headers = document.querySelectorAll('.sidebar-header');
        headers.forEach(h => {
            h.innerHTML = '<i class="ph-fill ph-sparkle" style="margin-right:8px; color: #06b6d4;"></i><span style="font-weight:800; font-size:28px; letter-spacing:-0.5px; background: linear-gradient(90deg, #06b6d4 0%, #3b82f6 50%, #d946ef 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; display: inline-block;">Maple AI</span>';
            h.style.display = 'flex';
            h.style.alignItems = 'center';
            h.style.justifyContent = 'center';
        });
    }

    function initStickyNotes() {
        const STORAGE_KEY = 'maple_sticky_notes';
        const COLORS = [
            { name: 'purple', hex: '#a78bfa', bg: 'rgba(167,139,250,0.15)' },
            { name: 'green',  hex: '#34d399', bg: 'rgba(52,211,153,0.15)' },
            { name: 'amber',  hex: '#fbbf24', bg: 'rgba(251,191,36,0.15)' },
            { name: 'pink',   hex: '#f472b6', bg: 'rgba(244,114,182,0.15)' }
        ];
        let selectedColor = 0;

        const fab = document.createElement('button');
        fab.id = 'maple-sticky-fab';
        fab.innerHTML = '<i class="ph-fill ph-note-pencil"></i>';
        fab.title = 'Quick Notes';
        document.body.appendChild(fab);

        const panel = document.createElement('div');
        panel.id = 'maple-sticky-panel';
        panel.innerHTML = `
            <div class="sn-header">
                <h3><i class="ph-fill ph-note-pencil" style="color:#7e41fa;"></i> Quick Notes</h3>
                <button class="sn-close"><i class="ph ph-x"></i></button>
            </div>
            <div class="sn-body" id="snBody"></div>
            <div class="sn-input-area">
                <input type="text" id="snInput" placeholder="Save an important topic or formula…" maxlength="200">
                <div class="sn-bottom-row">
                    <div class="sn-colors" id="snColors"></div>
                    <button class="sn-add-btn" id="snAddBtn"><i class="ph-bold ph-plus"></i></button>
                </div>
            </div>
        `;
        document.body.appendChild(panel);

        const colorsEl = panel.querySelector('#snColors');
        COLORS.forEach((c, i) => {
            const dot = document.createElement('div');
            dot.className = 'sn-color-dot' + (i === 0 ? ' active' : '');
            dot.style.background = c.hex;
            dot.addEventListener('click', () => {
                selectedColor = i;
                colorsEl.querySelectorAll('.sn-color-dot').forEach(d => d.classList.remove('active'));
                dot.classList.add('active');
            });
            colorsEl.appendChild(dot);
        });

        fab.addEventListener('click', () => panel.classList.toggle('open'));
        panel.querySelector('.sn-close').addEventListener('click', () => panel.classList.remove('open'));

        function load() { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
        function save(notes) { localStorage.setItem(STORAGE_KEY, JSON.stringify(notes)); }

        function render() {
            const body = panel.querySelector('#snBody');
            const notes = load();
            if (notes.length === 0) {
                body.innerHTML = '<p style="text-align:center; color:var(--text-muted); font-size:13px; padding:20px 0;">No notes yet. Save important topics here!</p>';
                return;
            }
            body.innerHTML = '';
            notes.forEach((n, i) => {
                const div = document.createElement('div');
                div.className = 'sn-note';
                div.style.setProperty('--nc', n.color);
                div.style.background = n.bg;
                div.innerHTML = `${n.text}<button class="sn-note-del" data-i="${i}"><i class="ph ph-x"></i></button>`;
                body.appendChild(div);
            });
            body.scrollTop = body.scrollHeight;
        }

        render();

        function addNote() {
            const input = panel.querySelector('#snInput');
            const text = input.value.trim();
            if (!text) return;
            const notes = load();
            notes.push({ text, color: COLORS[selectedColor].hex, bg: COLORS[selectedColor].bg, ts: Date.now() });
            if (notes.length > 50) notes.shift();
            save(notes);
            input.value = '';
            render();
        }

        panel.querySelector('#snAddBtn').addEventListener('click', addNote);
        panel.querySelector('#snInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') addNote(); });

        panel.querySelector('#snBody').addEventListener('click', (e) => {
            const btn = e.target.closest('.sn-note-del');
            if (!btn) return;
            const notes = load();
            notes.splice(parseInt(btn.dataset.i), 1);
            save(notes);
            render();
        });
    }
    function initSettings() {
        if (!document.getElementById('settingsModal')) {
            const overlay = document.createElement('div');
            overlay.className = 'settings-overlay';
            overlay.id = 'settingsOverlay';
            overlay.onclick = () => window.toggleSettings?.();
            
            const modal = document.createElement('div');
            modal.className = 'settings-modal';
            modal.id = 'settingsModal';
            modal.innerHTML = `
                <h3><i class="ph-fill ph-gear" style="color: #7e41fa;"></i> Settings</h3>
                <a href="#" class="settings-item" onclick="alert('Notifications enabled!'); toggleSettings();"><i class="ph ph-bell"></i> Notifications</a>
                <a href="#" class="settings-item" onclick="alert('Appearance changed!'); toggleSettings();"><i class="ph ph-palette"></i> Appearance</a>
                <a href="#" class="settings-item" onclick="localStorage.removeItem('maple_mistakes'); alert('Test history cleared!'); toggleSettings(); location.reload();"><i class="ph ph-trash"></i> Clear Test History</a>
                <a href="#" class="settings-item logout" onclick="logoutUser()"><i class="ph ph-sign-out"></i> Log Out</a>
            `;
            
            document.body.appendChild(overlay);
            document.body.appendChild(modal);
            
            const style = document.createElement('style');
            style.textContent = `
                .settings-modal { display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #ffffff; width: 320px; border-radius: 20px; padding: 24px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); z-index: 1000; border: 1px solid #e2e8f0; }
                .settings-modal.active { display: block; }
                .settings-modal h3 { margin: 0 0 20px 0; color: #0f172a; font-size: 20px; }
                .settings-item { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 12px; color: #0f172a; text-decoration: none; font-weight: 500; font-size: 15px; transition: background 0.2s; cursor: pointer; margin-bottom: 8px; }
                .settings-item:hover { background: #f8fafc; color: #7e41fa; }
                .settings-item.logout { color: #ef4444; }
                .settings-item.logout:hover { background: rgba(239, 68, 68, 0.1); }
                .settings-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 999; backdrop-filter: blur(4px); }
                .settings-overlay.active { display: block; }
                .sidebar-footer { padding: 12px 16px; border-top: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 4px; margin-top: auto; }
            `;
            document.head.appendChild(style);
        }
        
        window.toggleSettings = function() {
            document.getElementById('settingsOverlay').classList.toggle('active');
            document.getElementById('settingsModal').classList.toggle('active');
        };
        
        window.logoutUser = function() {
            localStorage.removeItem('maple_userName');
            localStorage.removeItem('maple_userAge');
            localStorage.removeItem('maple_userGender');
            localStorage.removeItem('maple_userLevel');
            window.location.href = '/index.html';
        };

        const sidebars = document.querySelectorAll('.sidebar');
        sidebars.forEach(sb => {
            if (!sb.querySelector('.sidebar-footer')) {
                const footer = document.createElement('div');
                footer.className = 'sidebar-footer';
                footer.innerHTML = '<a href="#" class="nav-item" onclick="toggleSettings()"><i class="ph ph-gear"></i> Settings</a>';
                sb.appendChild(footer);
            }
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        injectStyles();
        fixSidebarHeader();
        initStickyNotes();
        initSettings();
    });
})();
