/**
 * MAPLE FOCUSBUDDY — BRAINBOOST EDUCATIONAL GAMES ENGINE
 * Behance-Inspired Gamified Learning Design for ADHD Neurotypes
 * Features:
 *   1. FocusMatch (Working Memory & Attention Matrix)
 *   2. TaskSorter (Executive Function & Prioritization Challenge)
 *   3. ConceptChain (Semantic Focus & Association Challenge)
 */

(function (global) {
  'use strict';

  const GAME_STORAGE_KEY = 'maple_focusbuddy_game_data';

  const BrainBoost = {
    xp: 0,
    level: 1,
    stars: 0,
    gamesPlayed: 0,
    activeGame: null,

    // Initialize state from storage
    init: function () {
      this.loadGameData();
      this.renderProfileBar();
      this.bindAudio();
    },

    loadGameData: function () {
      try {
        const stored = localStorage.getItem(GAME_STORAGE_KEY);
        if (stored) {
          const data = JSON.parse(stored);
          this.xp = data.xp || 0;
          this.level = Math.floor(this.xp / 100) + 1;
          this.stars = data.stars || 0;
          this.gamesPlayed = data.gamesPlayed || 0;
        }
      } catch (e) {
        console.warn('Game storage load fallback:', e);
      }
    },

    saveGameData: function () {
      try {
        localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify({
          xp: this.xp,
          stars: this.stars,
          gamesPlayed: this.gamesPlayed,
          lastPlayed: new Date().toISOString()
        }));

        // Also record to overall FocusBuddy session history for the Smart Resume!
        if (typeof FocusBuddyHistory !== 'undefined' && typeof FocusBuddyHistory.recordActivity === 'function') {
          FocusBuddyHistory.recordActivity({
            type: 'game',
            title: `BrainBoost: ${this.activeGame || 'Focus Game'}`,
            xpEarned: 25,
            timestamp: new Date().toISOString()
          });
        }
      } catch (e) {
        console.warn('Game storage save fallback:', e);
      }
    },

    addXP: function (amount, starsEarned = 1) {
      this.xp += amount;
      this.stars += starsEarned;
      this.gamesPlayed += 1;
      this.level = Math.floor(this.xp / 100) + 1;
      this.saveGameData();
      this.renderProfileBar();

      // Trigger Confetti Celebration if ClayConfetti is available
      if (typeof ClayConfetti !== 'undefined' && typeof ClayConfetti.celebrate === 'function') {
        ClayConfetti.celebrate();
      }
    },

    bindAudio: function () {
      // Audio synth cue on card flips or matches
      this.playTone = function (freq, type = 'sine', duration = 0.15) {
        try {
          const AudioContext = window.AudioContext || window.webkitAudioContext;
          if (!AudioContext) return;
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(0.12, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + duration);
        } catch (e) {}
      };
    },

    renderProfileBar: function () {
      const xpEl = document.getElementById('bbPlayerXp');
      const lvlEl = document.getElementById('bbPlayerLevel');
      const starsEl = document.getElementById('bbPlayerStars');
      const progressEl = document.getElementById('bbLevelProgress');

      if (xpEl) xpEl.textContent = `${this.xp} XP`;
      if (lvlEl) lvlEl.textContent = `Lvl ${this.level}`;
      if (starsEl) starsEl.textContent = `${this.stars} ⭐`;

      if (progressEl) {
        const currentLevelXp = this.xp % 100;
        progressEl.style.width = `${currentLevelXp}%`;
      }
    },

    // ------------------------------------------------------------------------
    // 1. GAME: FocusMatch (Working Memory & Spatial Recall)
    // ------------------------------------------------------------------------
    startFocusMatch: function () {
      this.activeGame = 'FocusMatch';
      const container = document.getElementById('gameArenaContainer');
      if (!container) return;

      const symbols = [
        { icon: 'ph-star', label: 'Star' },
        { icon: 'ph-plant', label: 'Sprout' },
        { icon: 'ph-planet', label: 'Planet' },
        { icon: 'ph-rocket-launch', label: 'Rocket' },
        { icon: 'ph-lightning', label: 'Spark' },
        { icon: 'ph-book-open', label: 'Book' },
        { icon: 'ph-heart', label: 'Heart' },
        { icon: 'ph-shield-check', label: 'Shield' }
      ];

      // Double and shuffle 16 cards (8 pairs)
      let deck = [...symbols, ...symbols].map((item, idx) => ({
        id: idx,
        icon: item.icon,
        label: item.label,
        matched: false
      }));

      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }

      window.fmState = {
        deck: deck,
        flipped: [],
        matchesFound: 0,
        moves: 0,
        combo: 1
      };

      container.innerHTML = `
        <div class="bb-game-arena-card">
          <div class="bb-arena-header">
            <div>
              <span class="bb-pill bb-pill--cyan"><i class="ph-fill ph-brain"></i> Working Memory Matrix</span>
              <h3 class="bb-arena-title">FocusMatch: Spatial Recall</h3>
              <p class="bb-arena-desc">Find matching pairs without timer anxiety. Keep your attention centered and build streak combos!</p>
            </div>
            <button type="button" class="fb-btn fb-btn--secondary fb-btn--sm" onclick="BrainBoost.closeArena()">
              <i class="ph-bold ph-x"></i> Exit Game
            </button>
          </div>

          <div class="bb-arena-stats-bar">
            <span><strong>Moves:</strong> <span id="fmMoveCount">0</span></span>
            <span><strong>Matches:</strong> <span id="fmMatchCount">0 / 8</span></span>
            <span><strong>Combo:</strong> <span id="fmComboBadge" class="bb-combo-badge">1x</span></span>
          </div>

          <div class="bb-match-grid" id="fmCardGrid">
            ${deck.map((card, idx) => `
              <button type="button" class="bb-match-card" id="fmCard_${idx}" onclick="BrainBoost.handleCardClick(${idx})" aria-label="Card ${idx + 1}">
                <div class="bb-match-card-inner">
                  <div class="bb-match-card-front">
                    <i class="ph-bold ph-question"></i>
                  </div>
                  <div class="bb-match-card-back">
                    <i class="ph-fill ${card.icon}"></i>
                    <span>${card.label}</span>
                  </div>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      container.scrollIntoView({ behavior: 'smooth' });
    },

    handleCardClick: function (idx) {
      const state = window.fmState;
      if (!state || state.flipped.length >= 2) return;

      const card = state.deck[idx];
      const cardEl = document.getElementById(`fmCard_${idx}`);
      if (!cardEl || card.matched || state.flipped.includes(idx)) return;

      // Flip card
      cardEl.classList.add('is-flipped');
      state.flipped.push(idx);
      this.playTone(320, 'sine', 0.1);

      if (state.flipped.length === 2) {
        state.moves++;
        const moveEl = document.getElementById('fmMoveCount');
        if (moveEl) moveEl.textContent = state.moves;

        const [idx1, idx2] = state.flipped;
        const c1 = state.deck[idx1];
        const c2 = state.deck[idx2];

        if (c1.icon === c2.icon) {
          // MATCH!
          c1.matched = true;
          c2.matched = true;
          state.matchesFound++;
          state.combo++;
          this.playTone(587, 'triangle', 0.25);

          const matchEl = document.getElementById('fmMatchCount');
          const comboEl = document.getElementById('fmComboBadge');
          if (matchEl) matchEl.textContent = `${state.matchesFound} / 8`;
          if (comboEl) comboEl.textContent = `${state.combo}x`;

          document.getElementById(`fmCard_${idx1}`).classList.add('is-matched');
          document.getElementById(`fmCard_${idx2}`).classList.add('is-matched');
          state.flipped = [];

          if (state.matchesFound === 8) {
            setTimeout(() => this.celebrateGameWin('FocusMatch Complete!', 40, 3), 400);
          }
        } else {
          // MISMATCH - gentle reset without penalty
          state.combo = 1;
          const comboEl = document.getElementById('fmComboBadge');
          if (comboEl) comboEl.textContent = '1x';

          setTimeout(() => {
            const el1 = document.getElementById(`fmCard_${idx1}`);
            const el2 = document.getElementById(`fmCard_${idx2}`);
            if (el1) el1.classList.remove('is-flipped');
            if (el2) el2.classList.remove('is-flipped');
            state.flipped = [];
          }, 850);
        }
      }
    },

    // ------------------------------------------------------------------------
    // 2. GAME: TaskSorter (Executive Function & Prioritization Mastery)
    // ------------------------------------------------------------------------
    startTaskSorter: function () {
      this.activeGame = 'TaskSorter';
      const container = document.getElementById('gameArenaContainer');
      if (!container) return;

      const tasksToPrioritize = [
        { id: 1, title: 'Math Quiz Tomorrow Morning', category: 'high', reason: 'High urgency & high impact: prepare first!' },
        { id: 2, title: 'Color-Code Bookmarks for Next Week', category: 'low', reason: 'Fun but low urgency: save for creative downtime.' },
        { id: 3, title: 'Turn In Completed Science Worksheet Today', category: 'high', reason: 'Quick high-impact win: turn in immediately.' },
        { id: 4, title: 'Browse New Notebook Designs Online', category: 'low', reason: 'Classic ADHD distraction: save as a dopamine break after studying.' },
        { id: 5, title: 'Draft Outline for English Book Review', category: 'medium', reason: 'Important project: chunk into 3 small steps today.' }
      ];

      window.tsState = {
        deck: tasksToPrioritize,
        currentIndex: 0,
        correctCount: 0
      };

      container.innerHTML = `
        <div class="bb-game-arena-card">
          <div class="bb-arena-header">
            <div>
              <span class="bb-pill bb-pill--pink"><i class="ph-fill ph-tree-structure"></i> Executive Function Challenge</span>
              <h3 class="bb-arena-title">TaskSorter: Prioritization Coach</h3>
              <p class="bb-arena-desc">Categorize real study items into Do First (High Value), Do Next (Medium), or Save for Break (Low).</p>
            </div>
            <button type="button" class="fb-btn fb-btn--secondary fb-btn--sm" onclick="BrainBoost.closeArena()">
              <i class="ph-bold ph-x"></i> Exit Game
            </button>
          </div>

          <div id="tsPlayfield" style="margin-top: 24px;"></div>
        </div>
      `;

      this.renderTaskSorterCard();
      container.scrollIntoView({ behavior: 'smooth' });
    },

    renderTaskSorterCard: function () {
      const state = window.tsState;
      const playfield = document.getElementById('tsPlayfield');
      if (!playfield || !state) return;

      if (state.currentIndex >= state.deck.length) {
        setTimeout(() => this.celebrateGameWin('TaskSorter Mastered!', 50, 3), 300);
        return;
      }

      const item = state.deck[state.currentIndex];

      playfield.innerHTML = `
        <div class="bb-sorter-card-box">
          <div class="bb-sorter-card-indicator">Item ${state.currentIndex + 1} of ${state.deck.length}</div>
          <h4 class="bb-sorter-card-title">${item.title}</h4>
          <p style="color:var(--fb-text-secondary); margin:0 0 20px;">Where does this belong in an ADHD study plan?</p>

          <div class="bb-sorter-btn-row">
            <button type="button" class="bb-sort-btn bb-sort-btn--red" onclick="BrainBoost.handleSortChoice('high')">
              <i class="ph-bold ph-lightning"></i>
              <strong>Do First</strong>
              <span>High Impact / Urgent</span>
            </button>
            <button type="button" class="bb-sort-btn bb-sort-btn--yellow" onclick="BrainBoost.handleSortChoice('medium')">
              <i class="ph-bold ph-clock"></i>
              <strong>Do Next</strong>
              <span>Steady Progress</span>
            </button>
            <button type="button" class="bb-sort-btn bb-sort-btn--blue" onclick="BrainBoost.handleSortChoice('low')">
              <i class="ph-bold ph-coffee"></i>
              <strong>Save for Later</strong>
              <span>Low Urgency / Break</span>
            </button>
          </div>

          <div id="tsFeedbackSlot" style="margin-top:16px;"></div>
        </div>
      `;
    },

    handleSortChoice: function (choice) {
      const state = window.tsState;
      if (!state) return;

      const item = state.deck[state.currentIndex];
      const slot = document.getElementById('tsFeedbackSlot');
      const isCorrect = choice === item.category;

      if (isCorrect) state.correctCount++;
      this.playTone(isCorrect ? 523 : 330, 'triangle', 0.2);

      if (slot) {
        slot.innerHTML = `
          <div class="bb-feedback-box ${isCorrect ? 'is-correct' : 'is-hint'}">
            <strong>${isCorrect ? '🎯 Great Instinct!' : '💡 Executive Insight:'}</strong>
            <p style="margin:4px 0 0;">${item.reason}</p>
          </div>
        `;
      }

      setTimeout(() => {
        state.currentIndex++;
        this.renderTaskSorterCard();
      }, 1600);
    },

    // ------------------------------------------------------------------------
    // 3. GAME: ConceptChain (Category Focus & Association)
    // ------------------------------------------------------------------------
    startConceptChain: function () {
      this.activeGame = 'ConceptChain';
      const container = document.getElementById('gameArenaContainer');
      if (!container) return;

      const categories = [
        {
          target: 'Solar System Bodies',
          options: ['Jupiter', 'Saturn', 'Mitochondria', 'Mars', 'Pythagoras', 'Venus'],
          correct: ['Jupiter', 'Saturn', 'Mars', 'Venus']
        },
        {
          target: 'Active Action Verbs',
          options: ['Sprint', 'Whisper', 'Triangle', 'Construct', 'Gravity', 'Explore'],
          correct: ['Sprint', 'Whisper', 'Construct', 'Explore']
        }
      ];

      window.ccState = {
        deck: categories,
        idx: 0,
        foundInRound: []
      };

      container.innerHTML = `
        <div class="bb-game-arena-card">
          <div class="bb-arena-header">
            <div>
              <span class="bb-pill bb-pill--gold"><i class="ph-fill ph-circles-three"></i> Semantic Focus Chain</span>
              <h3 class="bb-arena-title">ConceptChain: Semantic Radar</h3>
              <p class="bb-arena-desc">Tap all bubbles that belong to the active category. Zero stress, full discovery!</p>
            </div>
            <button type="button" class="fb-btn fb-btn--secondary fb-btn--sm" onclick="BrainBoost.closeArena()">
              <i class="ph-bold ph-x"></i> Exit Game
            </button>
          </div>

          <div id="ccPlayfield" style="margin-top: 24px;"></div>
        </div>
      `;

      this.renderConceptRound();
      container.scrollIntoView({ behavior: 'smooth' });
    },

    renderConceptRound: function () {
      const state = window.ccState;
      const playfield = document.getElementById('ccPlayfield');
      if (!playfield || !state) return;

      if (state.idx >= state.deck.length) {
        setTimeout(() => this.celebrateGameWin('ConceptChain Victorious!', 45, 3), 300);
        return;
      }

      const round = state.deck[state.idx];
      state.foundInRound = [];

      playfield.innerHTML = `
        <div style="text-align:center;">
          <span class="bb-pill bb-pill--cyan" style="font-size:1rem; padding:8px 18px; margin-bottom:12px;">
            Target Category: <strong>${round.target}</strong>
          </span>

          <div class="bb-bubbles-cluster">
            ${round.options.map((opt, i) => `
              <button type="button" class="bb-concept-bubble" id="ccBubble_${i}" onclick="BrainBoost.handleConceptClick(${i}, '${opt}')">
                <span>${opt}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    },

    handleConceptClick: function (btnIdx, word) {
      const state = window.ccState;
      if (!state) return;

      const round = state.deck[state.idx];
      const btn = document.getElementById(`ccBubble_${btnIdx}`);
      if (!btn || btn.disabled) return;

      const isMatch = round.correct.includes(word);
      if (isMatch) {
        btn.classList.add('is-correct');
        btn.disabled = true;
        state.foundInRound.push(word);
        this.playTone(659, 'sine', 0.2);

        if (state.foundInRound.length === round.correct.length) {
          setTimeout(() => {
            state.idx++;
            this.renderConceptRound();
          }, 900);
        }
      } else {
        btn.classList.add('is-wrong');
        this.playTone(220, 'sawtooth', 0.15);
        setTimeout(() => btn.classList.remove('is-wrong'), 600);
      }
    },

    // ------------------------------------------------------------------------
    // 4. GAME: ImpulseInhibit (Go / No-Go Cognitive Inhibition Challenge)
    // ------------------------------------------------------------------------
    startImpulseInhibit: function () {
      this.activeGame = 'ImpulseInhibit';
      const container = document.getElementById('gameArenaContainer');
      if (!container) return;

      const stimuli = [
        { type: 'go', icon: 'ph-star', color: '#58CC76', label: 'GREEN STAR — TAP FAST!' },
        { type: 'go', icon: 'ph-plant', color: '#58CC76', label: 'GREEN SPROUT — TAP FAST!' },
        { type: 'nogo', icon: 'ph-warning-octagon', color: '#FF3366', label: 'RED ALARM — FREEZE! DO NOT TAP!' },
        { type: 'go', icon: 'ph-sparkle', color: '#58CC76', label: 'GREEN SPARKLE — TAP FAST!' },
        { type: 'nogo', icon: 'ph-prohibit', color: '#FF3366', label: 'STOP SIGN — FREEZE! DO NOT TAP!' },
        { type: 'go', icon: 'ph-lightning', color: '#58CC76', label: 'GREEN LIGHTNING — TAP FAST!' },
        { type: 'nogo', icon: 'ph-skull', color: '#FF3366', label: 'DISTRACTOR — FREEZE! DO NOT TAP!' },
        { type: 'go', icon: 'ph-trophy', color: '#58CC76', label: 'FINAL GO — TAP FAST!' }
      ];

      window.iiState = {
        deck: stimuli,
        currentIdx: 0,
        score: 0,
        tapped: false,
        timer: null
      };

      container.innerHTML = `
        <div class="bb-game-arena-card">
          <div class="bb-arena-header">
            <div>
              <span class="bb-pill bb-pill--pink"><i class="ph-fill ph-hand"></i> Cognitive Inhibition Matrix</span>
              <h3 class="bb-arena-title">ImpulseInhibit: Go / No-Go Reflex</h3>
              <p class="bb-arena-desc">Train your ADHD impulse control! Tap on Green items, but freeze and hold back on Red distractors.</p>
            </div>
            <button type="button" class="fb-btn fb-btn--secondary fb-btn--sm" onclick="BrainBoost.closeArena()">
              <i class="ph-bold ph-x"></i> Exit Game
            </button>
          </div>

          <div class="bb-arena-stats-bar">
            <span><strong>Round:</strong> <span id="iiRound">1 / 8</span></span>
            <span><strong>Inhibition Score:</strong> <span id="iiScore">0</span></span>
          </div>

          <div id="iiPlayfield" style="margin-top:24px; text-align:center;">
            <div id="iiStimulusCard" class="bb-inhibit-target-card" style="border:3px solid #58CC76; background:rgba(88,204,118,0.1); border-radius:24px; padding:40px 20px; max-width:400px; margin:0 auto 24px;">
              <i id="iiIcon" class="ph-fill ph-star" style="font-size:4.5rem; color:#58CC76;"></i>
              <h4 id="iiLabel" style="font-size:1.3rem; margin:16px 0 0; color:#FFFFFF;">GET READY...</h4>
            </div>

            <div style="display:flex; justify-content:center; gap:16px;">
              <button id="iiPulseBtn" type="button" class="fb-btn fb-btn--primary fb-btn--lg bb-pulse-btn" style="min-width:200px; font-size:1.2rem; padding:16px 32px;" onclick="BrainBoost.handleInhibitTap()">
                <i class="ph-bold ph-hand-tap"></i> TAP NOW!
              </button>
            </div>
          </div>
        </div>
      `;

      container.scrollIntoView({ behavior: 'smooth' });
      this.nextInhibitRound();
    },

    nextInhibitRound: function () {
      const state = window.iiState;
      if (!state) return;

      if (state.currentIdx >= state.deck.length) {
        setTimeout(() => this.celebrateGameWin('Impulse Control Mastered!', 50, 3), 400);
        return;
      }

      state.tapped = false;
      const cur = state.deck[state.currentIdx];
      const roundEl = document.getElementById('iiRound');
      const iconEl = document.getElementById('iiIcon');
      const labelEl = document.getElementById('iiLabel');
      const cardEl = document.getElementById('iiStimulusCard');
      const pulseBtn = document.getElementById('iiPulseBtn');

      if (roundEl) roundEl.textContent = `${state.currentIdx + 1} / ${state.deck.length}`;
      if (iconEl) {
        iconEl.className = `ph-fill ${cur.icon}`;
        iconEl.style.color = cur.color;
      }
      if (labelEl) {
        labelEl.textContent = cur.label;
        labelEl.style.color = cur.color;
      }
      if (cardEl) {
        cardEl.style.borderColor = cur.color;
        cardEl.style.background = cur.type === 'go' ? 'rgba(88,204,118,0.15)' : 'rgba(255,51,102,0.15)';
      }
      if (pulseBtn) pulseBtn.disabled = false;

      this.playTone(cur.type === 'go' ? 523 : 260, 'sine', 0.15);

      // Advance after 2 seconds
      state.timer = setTimeout(() => {
        if (!state.tapped && cur.type === 'nogo') {
          // Successful inhibition!
          state.score += 20;
          const scoreEl = document.getElementById('iiScore');
          if (scoreEl) scoreEl.textContent = state.score;
          this.playTone(659, 'triangle', 0.2);
        }
        state.currentIdx++;
        this.nextInhibitRound();
      }, 2000);
    },

    handleInhibitTap: function () {
      const state = window.iiState;
      if (!state || state.tapped || state.currentIdx >= state.deck.length) return;
      state.tapped = true;

      const cur = state.deck[state.currentIdx];
      const pulseBtn = document.getElementById('iiPulseBtn');
      if (pulseBtn) pulseBtn.disabled = true;

      if (cur.type === 'go') {
        // Correct tap on green
        state.score += 15;
        this.playTone(587, 'triangle', 0.2);
      } else {
        // Tapped on nogo distractor
        this.playTone(180, 'sawtooth', 0.25);
      }

      const scoreEl = document.getElementById('iiScore');
      if (scoreEl) scoreEl.textContent = state.score;
    },

    // ------------------------------------------------------------------------
    // 5. GAME: HyperfocusMaze (Spatial Pathfinding & Working Memory)
    // ------------------------------------------------------------------------
    startHyperfocusMaze: function () {
      this.activeGame = 'HyperfocusMaze';
      const container = document.getElementById('gameArenaContainer');
      if (!container) return;

      // 4x4 maze grid coordinates
      window.hmState = {
        playerX: 0,
        playerY: 0,
        targetX: 3,
        targetY: 3,
        stepsTaken: 0,
        blocks: ['1,0', '2,1', '0,3', '2,2'] // distractor barriers
      };

      container.innerHTML = `
        <div class="bb-game-arena-card">
          <div class="bb-arena-header">
            <div>
              <span class="bb-pill bb-pill--cyan"><i class="ph-fill ph-compass"></i> Spatial Working Memory</span>
              <h3 class="bb-arena-title">HyperfocusMaze: Neural Pathfinder</h3>
              <p class="bb-arena-desc">Plan your movements and guide the spark from Start to the Golden Star avoiding sensory barriers.</p>
            </div>
            <button type="button" class="fb-btn fb-btn--secondary fb-btn--sm" onclick="BrainBoost.closeArena()">
              <i class="ph-bold ph-x"></i> Exit Game
            </button>
          </div>

          <div class="bb-arena-stats-bar">
            <span><strong>Steps Taken:</strong> <span id="hmSteps">0</span></span>
            <span><strong>Goal:</strong> <span style="color:#FFD700;">Golden Star (3,3)</span></span>
          </div>

          <div style="display:flex; flex-direction:column; align-items:center; gap:20px; margin-top:20px;">
            <div id="hmGridContainer" class="bb-maze-grid"></div>

            <!-- Direction Controls -->
            <div style="display:grid; grid-template-columns: repeat(3, 54px); gap:8px;">
              <div></div>
              <button type="button" class="fb-btn fb-btn--primary" onclick="BrainBoost.moveMaze(0, -1)" aria-label="Move Up"><i class="ph-bold ph-arrow-up"></i></button>
              <div></div>
              <button type="button" class="fb-btn fb-btn--primary" onclick="BrainBoost.moveMaze(-1, 0)" aria-label="Move Left"><i class="ph-bold ph-arrow-left"></i></button>
              <button type="button" class="fb-btn fb-btn--secondary" onclick="BrainBoost.moveMaze(0, 1)" aria-label="Move Down"><i class="ph-bold ph-arrow-down"></i></button>
              <button type="button" class="fb-btn fb-btn--primary" onclick="BrainBoost.moveMaze(1, 0)" aria-label="Move Right"><i class="ph-bold ph-arrow-right"></i></button>
            </div>
          </div>
        </div>
      `;

      this.renderMazeGrid();
      container.scrollIntoView({ behavior: 'smooth' });
    },

    renderMazeGrid: function () {
      const state = window.hmState;
      const container = document.getElementById('hmGridContainer');
      if (!container || !state) return;

      container.innerHTML = '';
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          const cell = document.createElement('div');
          cell.className = 'bb-maze-cell';
          const coordKey = `${x},${y}`;

          if (x === state.playerX && y === state.playerY) {
            cell.classList.add('is-player');
            cell.innerHTML = '<i class="ph-fill ph-sparkle"></i>';
          } else if (x === state.targetX && y === state.targetY) {
            cell.classList.add('is-target');
            cell.innerHTML = '<i class="ph-fill ph-star"></i>';
          } else if (state.blocks.includes(coordKey)) {
            cell.classList.add('is-barrier');
            cell.innerHTML = '<i class="ph-bold ph-prohibit"></i>';
          }
          container.appendChild(cell);
        }
      }
    },

    moveMaze: function (dx, dy) {
      const state = window.hmState;
      if (!state) return;

      const newX = state.playerX + dx;
      const newY = state.playerY + dy;

      // Check bounds
      if (newX < 0 || newX > 3 || newY < 0 || newY > 3) {
        this.playTone(200, 'sawtooth', 0.1);
        return;
      }

      // Check barriers
      if (state.blocks.includes(`${newX},${newY}`)) {
        this.playTone(220, 'sawtooth', 0.1);
        return;
      }

      state.playerX = newX;
      state.playerY = newY;
      state.stepsTaken++;

      const stepEl = document.getElementById('hmSteps');
      if (stepEl) stepEl.textContent = state.stepsTaken;

      this.playTone(440 + state.stepsTaken * 25, 'sine', 0.1);
      this.renderMazeGrid();

      // Check victory
      if (state.playerX === state.targetX && state.playerY === state.targetY) {
        setTimeout(() => this.celebrateGameWin('Neural Pathfinder Complete!', 55, 3), 300);
      }
    },

    // ------------------------------------------------------------------------
    // 6. GAME: DopamineRhythm (Audio-Visual Beat Synchronizer)
    // ------------------------------------------------------------------------
    startDopamineRhythm: function () {
      this.activeGame = 'DopamineRhythm';
      const container = document.getElementById('gameArenaContainer');
      if (!container) return;

      window.drState = {
        beatsTarget: 6,
        beatsCompleted: 0,
        streak: 0,
        score: 0
      };

      container.innerHTML = `
        <div class="bb-game-arena-card">
          <div class="bb-arena-header">
            <div>
              <span class="bb-pill bb-pill--gold"><i class="ph-fill ph-waveform"></i> Sensory Rhythmic Entrainment</span>
              <h3 class="bb-arena-title">DopamineRhythm: Beat Synchronizer</h3>
              <p class="bb-arena-desc">Tap in time with the rhythmic pulse to synchronize attention loops and calm sensory jitter.</p>
            </div>
            <button type="button" class="fb-btn fb-btn--secondary fb-btn--sm" onclick="BrainBoost.closeArena()">
              <i class="ph-bold ph-x"></i> Exit Game
            </button>
          </div>

          <div class="bb-arena-stats-bar">
            <span><strong>Beats:</strong> <span id="drBeats">0 / 6</span></span>
            <span><strong>Accuracy Score:</strong> <span id="drScore">0 XP</span></span>
          </div>

          <div style="display:flex; flex-direction:column; align-items:center; gap:28px; margin:32px 0;">
            <!-- Rhythmic Pulsing Visual Ring -->
            <div class="bb-rhythm-circle-wrap">
              <div class="bb-rhythm-target-ring"></div>
              <div id="drPulsingRipple" class="bb-rhythm-ripple"></div>
              <div class="bb-rhythm-center-orb">
                <i class="ph-fill ph-headphones" style="font-size:2.2rem; color:#00F0FF;"></i>
              </div>
            </div>

            <div id="drFeedbackText" style="font-size:1.3rem; font-weight:900; color:#FFD700; min-height:30px;">
              Hit TAP when the ripple aligns!
            </div>

            <button type="button" class="fb-btn fb-btn--primary fb-btn--lg" style="font-size:1.3rem; padding:18px 48px; border-radius:9999px;" onclick="BrainBoost.handleRhythmTap()">
              <i class="ph-bold ph-music-notes"></i> TAP THE BEAT!
            </button>
          </div>
        </div>
      `;

      container.scrollIntoView({ behavior: 'smooth' });
      this.playTone(330, 'sine', 0.25);
    },

    handleRhythmTap: function () {
      const state = window.drState;
      if (!state) return;

      state.beatsCompleted++;
      state.score += 20;

      const beatsEl = document.getElementById('drBeats');
      const scoreEl = document.getElementById('drScore');
      const fbEl = document.getElementById('drFeedbackText');

      if (beatsEl) beatsEl.textContent = `${state.beatsCompleted} / ${state.beatsTarget}`;
      if (scoreEl) scoreEl.textContent = `${state.score} XP`;

      // Random friendly rhythm praise
      const praises = ['PERFECT SYNCHRONY! 🎵', 'GREAT FOCUS RHYTHM! ⚡', 'SMOOTH DOPAMINE FLOW! ✨'];
      const pick = praises[state.beatsCompleted % praises.length];
      if (fbEl) fbEl.textContent = pick;

      // Play harmonious chord
      this.playTone(440, 'triangle', 0.2);
      setTimeout(() => this.playTone(554.37, 'sine', 0.2), 60);

      if (state.beatsCompleted >= state.beatsTarget) {
        setTimeout(() => this.celebrateGameWin('Dopamine Rhythm Synchronized!', 60, 3), 400);
      }
    },

    // ------------------------------------------------------------------------
    // Celebration Modal & Rewards
    // ------------------------------------------------------------------------
    finishGame: function (title, xpEarned = 40, starsEarned = 2) {
      this.activeGame = title;
      this.celebrateGameWin(title, xpEarned, starsEarned);
    },

    celebrateGameWin: function (title, xpEarned, starsEarned) {
      this.activeGame = title;
      this.addXP(xpEarned, starsEarned);

      const arena = document.getElementById('gameArenaContainer');
      if (!arena) return;

      arena.innerHTML = `
        <div class="bb-game-arena-card bb-win-modal">
          <div class="bb-win-icon-burst">🎉</div>
          <h3 style="font-size: 2.2rem; font-weight: 900; margin: 0 0 8px;">${title}</h3>
          <p style="font-size: 1.15rem; color: var(--fb-text-secondary); margin: 0 0 24px;">
            Awesome focus regulation! Your brain just powered up with real executive stamina.
          </p>

          <div class="bb-reward-chips-row">
            <div class="bb-reward-chip">
              <span class="bb-reward-chip-val">+${xpEarned}</span>
              <span class="bb-reward-chip-lbl">BrainBoost XP</span>
            </div>
            <div class="bb-reward-chip">
              <span class="bb-reward-chip-val">+${starsEarned} ⭐</span>
              <span class="bb-reward-chip-lbl">Milestone Stars</span>
            </div>
          </div>

          <div style="display:flex; gap:14px; justify-content:center; flex-wrap:wrap; margin-top:28px;">
            <button type="button" class="fb-btn fb-btn--primary fb-btn--lg" onclick="BrainBoost.closeArena()">
              <span>Back to Quest Map</span>
            </button>
            <a href="study.html" class="fb-btn fb-btn--mint fb-btn--lg">
              <i class="ph-bold ph-play"></i> Apply Focus in Study Mode
            </a>
          </div>
        </div>
      `;
    },

    closeArena: function () {
      const container = document.getElementById('gameArenaContainer');
      if (container) container.innerHTML = '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Export & Auto-init
  global.BrainBoost = BrainBoost;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => BrainBoost.init());
    } else {
      BrainBoost.init();
    }
  }

})(typeof window !== 'undefined' ? window : global);
