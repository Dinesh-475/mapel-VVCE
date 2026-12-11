/**
 * MAPLE FOCUSBUDDY — HISTORY, PROGRESS & SMART LEARNING RESUME ENGINE
 * Aggregates verified real learner progress, calculates milestone badges,
 * and compiles the printable Smart Learning Resume.
 * Tagline: "One Little Step at a Time."
 */

(function (global) {
  'use strict';

  const HISTORY_KEY = 'maple_focusbuddy_history';
  const GAME_KEY = 'maple_focusbuddy_game_data';

  const FocusBuddyHistory = {
    sessions: [],
    gameData: {},
    tasks: [],

    init: function () {
      this.loadAllData();
      this.renderProgressMetrics();
      this.renderSessionTable();
      this.renderMilestoneBadges();
      this.renderSmartResume();
    },

    loadAllData: function () {
      try {
        this.sessions = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      } catch (e) {
        this.sessions = [];
      }

      try {
        this.gameData = JSON.parse(localStorage.getItem(GAME_KEY) || '{"xp":0,"stars":0,"gamesPlayed":0}');
      } catch (e) {
        this.gameData = { xp: 0, stars: 0, gamesPlayed: 0 };
      }

      if (typeof FocusBuddyStorage !== 'undefined') {
        this.tasks = FocusBuddyStorage.getTasks() || [];
      } else {
        try {
          this.tasks = JSON.parse(localStorage.getItem('maple_focusbuddy_tasks') || '[]');
        } catch (e) {
          this.tasks = [];
        }
      }
    },

    recordActivity: function (activity) {
      try {
        const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        history.unshift({
          id: 'act_' + Date.now(),
          title: activity.title || 'Learning Mission',
          subject: activity.subject || 'BrainBoost',
          minutes: activity.minutes || 5,
          completedStep: true,
          type: activity.type || 'general',
          timestamp: activity.timestamp || new Date().toISOString()
        });
        if (history.length > 50) history.pop();
        localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
      } catch (e) {}
    },

    // 1. Progress Metrics
    renderProgressMetrics: function () {
      let totalMinutes = 0;
      this.sessions.forEach(s => {
        totalMinutes += (s.minutes || 0);
      });

      let completedSubtasks = 0;
      let totalSubtasks = 0;
      this.tasks.forEach(t => {
        if (t.subtasks && t.subtasks.length > 0) {
          t.subtasks.forEach(st => {
            totalSubtasks++;
            if (st.completed) completedSubtasks++;
          });
        } else if (t.completed) {
          completedSubtasks++;
          totalSubtasks++;
        }
      });

      const totalXp = (this.gameData.xp || 0) + (completedSubtasks * 10);

      const elMinutes = document.getElementById('fbStatTotalMinutes');
      const elSubtasks = document.getElementById('fbStatCompletedSubtasks');
      const elGames = document.getElementById('fbStatGamesPlayed');
      const elXp = document.getElementById('fbStatTotalXP');

      if (elMinutes) elMinutes.textContent = `${totalMinutes} min`;
      if (elSubtasks) elSubtasks.textContent = `${completedSubtasks} / ${totalSubtasks}`;
      if (elGames) elGames.textContent = `${this.gameData.gamesPlayed || 0}`;
      if (elXp) elXp.textContent = `${totalXp} XP`;
    },

    // 2. Session History Table
    renderSessionTable: function () {
      const tbody = document.getElementById('fbSessionHistoryTbody');
      const emptyState = document.getElementById('fbSessionEmptyState');
      if (!tbody) return;

      if (!this.sessions || this.sessions.length === 0) {
        tbody.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        return;
      }

      if (emptyState) emptyState.style.display = 'none';
      tbody.innerHTML = '';

      this.sessions.slice(0, 15).forEach(sess => {
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid var(--fb-border)';

        const dateStr = new Date(sess.timestamp).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });

        tr.innerHTML = `
          <td style="padding:14px 16px; font-weight:700; color:var(--fb-text-primary);">
            <div style="display:flex; align-items:center; gap:8px;">
              <i class="ph-fill ph-${sess.type === 'game' ? 'game-controller' : 'timer'}" style="color:var(--fb-lavender-accessible);"></i>
              <span>${sess.title}</span>
            </div>
          </td>
          <td style="padding:14px 16px;">
            <span class="fb-badge fb-badge--blue" style="font-size:0.75rem;">${sess.subject || 'General'}</span>
          </td>
          <td style="padding:14px 16px; font-weight:700; color:var(--fb-mint-accessible);">
            +${sess.minutes} min
          </td>
          <td style="padding:14px 16px; font-size:0.85rem; color:var(--fb-text-muted);">
            ${dateStr}
          </td>
        `;

        tbody.appendChild(tr);
      });
    },

    // 3. Milestone Badges
    renderMilestoneBadges: function () {
      let completedSubtasks = 0;
      this.tasks.forEach(t => {
        if (t.subtasks) {
          t.subtasks.forEach(st => { if (st.completed) completedSubtasks++; });
        } else if (t.completed) {
          completedSubtasks++;
        }
      });

      let totalMinutes = 0;
      this.sessions.forEach(s => totalMinutes += (s.minutes || 0));

      const badges = [
        {
          id: 'b1',
          title: 'First Step Taken',
          desc: 'Completed your very first micro-step',
          icon: 'ph-footprints',
          color: 'lavender',
          unlocked: completedSubtasks >= 1
        },
        {
          id: 'b2',
          title: 'Focus Spark',
          desc: 'Logged at least 15 minutes of calm study',
          icon: 'ph-fire',
          color: 'mint',
          unlocked: totalMinutes >= 15
        },
        {
          id: 'b3',
          title: 'Memory Master',
          desc: 'Played a BrainBoost cognitive quest',
          icon: 'ph-brain',
          color: 'blue',
          unlocked: (this.gameData.gamesPlayed || 0) >= 1
        },
        {
          id: 'b4',
          title: 'Planner Pioneer',
          desc: 'Created an organized study plan',
          icon: 'ph-tree-structure',
          color: 'yellow',
          unlocked: this.tasks.length >= 1
        }
      ];

      const container = document.getElementById('fbBadgesGrid');
      if (!container) return;

      container.innerHTML = '';

      badges.forEach(b => {
        const card = document.createElement('div');
        card.className = `fb-badge-item ${b.unlocked ? '' : 'is-locked'}`;
        card.innerHTML = `
          <div class="fb-badge-item-icon" style="background:var(--fb-${b.color}-light); color:var(--fb-${b.color}-accessible); border:2px solid var(--fb-${b.color});">
            <i class="ph-fill ${b.icon}"></i>
          </div>
          <h4 style="margin:0 0 4px; font-size:1rem; font-weight:800; color:var(--fb-text-primary);">${b.title}</h4>
          <p style="margin:0; font-size:0.8rem; color:var(--fb-text-secondary);">${b.desc}</p>
          <span class="fb-badge fb-badge--${b.color}" style="margin-top:10px; font-size:0.75rem;">
            ${b.unlocked ? 'Unlocked 🎉' : 'Locked'}
          </span>
        `;
        container.appendChild(card);
      });
    },

    // 4. Smart Learning Resume (Exportable / Printable)
    renderSmartResume: function () {
      const studentName = document.getElementById('fbResumeStudentName');
      const dateEl = document.getElementById('fbResumeDate');
      if (studentName) {
        studentName.textContent = localStorage.getItem('adapt_user_name') || 'Alex Chen';
      }
      if (dateEl) {
        dateEl.textContent = new Date().toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }
    },

    printResume: function () {
      window.print();
    }
  };

  global.FocusBuddyHistory = FocusBuddyHistory;

  document.addEventListener('DOMContentLoaded', () => {
    FocusBuddyHistory.init();
  });

})(typeof window !== 'undefined' ? window : this);
