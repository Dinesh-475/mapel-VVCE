/**
 * MAPLE FOCUSBUDDY — STUDY STUDIO & FOCUS MODE ENGINE
 * Gentle Interval Pacing, Web Audio Ambient Synthesizer,
 * Distraction Scratchpad & Session Logging.
 * Tagline: "One Little Step at a Time."
 */

(function (global) {
  'use strict';

  const SCRATCHPAD_KEY = 'maple_focusbuddy_scratchpad';
  const HISTORY_KEY = 'maple_focusbuddy_history';

  const FocusStudy = {
    timerDuration: 15 * 60, // 15 mins default
    timeLeft: 15 * 60,
    timerInterval: null,
    isRunning: false,
    selectedTask: null,
    selectedSubtask: null,
    audioCtx: null,
    ambientNode: null,
    ambientType: 'none',

    init: function () {
      this.loadTasks();
      this.initScratchpad();
      this.updateTimerDisplay();
      this.bindEvents();
    },

    bindEvents: function () {
      window.addEventListener('beforeunload', () => {
        this.stopAmbient();
      });
    },

    // 1. Task Integration
    loadTasks: function () {
      const selectEl = document.getElementById('fbStudyTaskSelect');
      if (!selectEl) return;

      const tasks = typeof FocusBuddyStorage !== 'undefined' ? FocusBuddyStorage.getTasks() : [];
      selectEl.innerHTML = '';

      if (!tasks || tasks.length === 0) {
        selectEl.innerHTML = '<option value="">No tasks found — Add one in My Study Plan</option>';
        document.getElementById('fbCurrentStepText').textContent = 'Open-ended study session (No task selected)';
        return;
      }

      let firstIncompleteFound = false;

      tasks.forEach(task => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = `${task.subject}: ${task.title}`;

        if (task.subtasks && task.subtasks.length > 0) {
          task.subtasks.forEach(st => {
            const opt = document.createElement('option');
            opt.value = `${task.id}:${st.id}`;
            opt.textContent = `${st.completed ? '✓ ' : '○ '}${st.title}`;
            if (!st.completed && !firstIncompleteFound) {
              opt.selected = true;
              firstIncompleteFound = true;
              this.selectedTask = task;
              this.selectedSubtask = st;
            }
            optgroup.appendChild(opt);
          });
        } else {
          const opt = document.createElement('option');
          opt.value = `${task.id}:main`;
          opt.textContent = `${task.completed ? '✓ ' : '○ '}Entire Task: ${task.title}`;
          if (!task.completed && !firstIncompleteFound) {
            opt.selected = true;
            firstIncompleteFound = true;
            this.selectedTask = task;
            this.selectedSubtask = null;
          }
          optgroup.appendChild(opt);
        }

        selectEl.appendChild(optgroup);
      });

      this.updateActiveStepDisplay();
    },

    handleTaskChange: function () {
      const selectEl = document.getElementById('fbStudyTaskSelect');
      if (!selectEl) return;
      const val = selectEl.value;
      if (!val) return;

      const [taskId, subtaskId] = val.split(':');
      const tasks = typeof FocusBuddyStorage !== 'undefined' ? FocusBuddyStorage.getTasks() : [];
      const task = tasks.find(t => t.id === taskId);

      if (task) {
        this.selectedTask = task;
        if (subtaskId !== 'main' && task.subtasks) {
          this.selectedSubtask = task.subtasks.find(s => s.id === subtaskId);
        } else {
          this.selectedSubtask = null;
        }
      }

      this.updateActiveStepDisplay();
    },

    updateActiveStepDisplay: function () {
      const titleEl = document.getElementById('fbCurrentStepText');
      const subjectBadge = document.getElementById('fbCurrentSubjectBadge');
      if (!titleEl) return;

      if (this.selectedSubtask) {
        titleEl.textContent = this.selectedSubtask.title;
        if (subjectBadge) subjectBadge.textContent = this.selectedTask ? this.selectedTask.subject : 'General';
      } else if (this.selectedTask) {
        titleEl.textContent = this.selectedTask.title;
        if (subjectBadge) subjectBadge.textContent = this.selectedTask.subject;
      } else {
        titleEl.textContent = 'Freeform focus session';
        if (subjectBadge) subjectBadge.textContent = 'Focus';
      }
    },

    markStepComplete: function () {
      if (!this.selectedTask) return;

      if (this.selectedSubtask) {
        FocusBuddyStorage.toggleSubtask(this.selectedTask.id, this.selectedSubtask.id);
      } else {
        FocusBuddyStorage.toggleTask(this.selectedTask.id);
      }

      // Record session history
      this.recordSession(true);

      // Play victory chime
      this.playGentleChime(587.33, 'triangle', 0.4);

      // Reload tasks
      this.loadTasks();

      if (typeof FocusBuddy !== 'undefined' && typeof FocusBuddy.announce === 'function') {
        FocusBuddy.announce('Step marked completed! Amazing job.');
      }
    },

    // 2. Timer System
    setTimerPacing: function (minutes, btnElement) {
      if (this.isRunning) this.pauseTimer();

      this.timerDuration = minutes * 60;
      this.timeLeft = this.timerDuration;
      this.updateTimerDisplay();

      // Update active button state
      const buttons = document.querySelectorAll('.fb-timer-pill-btn');
      buttons.forEach(b => b.classList.remove('is-active'));
      if (btnElement) btnElement.classList.add('is-active');
    },

    startTimer: function () {
      if (this.isRunning) return;
      this.isRunning = true;

      const playBtn = document.getElementById('fbTimerPlayBtn');
      if (playBtn) {
        playBtn.innerHTML = '<i class="ph-bold ph-pause"></i> Pause';
        playBtn.classList.replace('fb-btn--primary', 'fb-btn--secondary');
      }

      this.timerInterval = setInterval(() => {
        if (this.timeLeft > 0) {
          this.timeLeft -= 1;
          this.updateTimerDisplay();
        } else {
          this.completeTimer();
        }
      }, 1000);
    },

    pauseTimer: function () {
      this.isRunning = false;
      clearInterval(this.timerInterval);

      const playBtn = document.getElementById('fbTimerPlayBtn');
      if (playBtn) {
        playBtn.innerHTML = '<i class="ph-bold ph-play"></i> Start';
        playBtn.classList.replace('fb-btn--secondary', 'fb-btn--primary');
      }
    },

    toggleTimer: function () {
      if (this.isRunning) {
        this.pauseTimer();
      } else {
        this.startTimer();
      }
    },

    resetTimer: function () {
      this.pauseTimer();
      this.timeLeft = this.timerDuration;
      this.updateTimerDisplay();
    },

    updateTimerDisplay: function () {
      const display = document.getElementById('fbTimerDisplay');
      if (!display) return;

      const mins = Math.floor(this.timeLeft / 60);
      const secs = this.timeLeft % 60;
      display.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    },

    completeTimer: function () {
      this.pauseTimer();
      this.playGentleChime(523.25, 'sine', 0.6); // C5 gentle note

      // Record session history
      const elapsedMins = Math.round(this.timerDuration / 60);
      this.recordSession(false, elapsedMins);

      // Offer a Breather Break
      this.openBreatherModal();
    },

    // 3. Web Audio Ambient Synthesizer (Zero External Audio Files)
    getAudioCtx: function () {
      if (!this.audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      return this.audioCtx;
    },

    playGentleChime: function (freq = 440, type = 'sine', duration = 0.5) {
      try {
        const ctx = this.getAudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch (e) {}
    },

    setAmbient: function (type, btnElement) {
      this.stopAmbient();
      this.ambientType = type;

      const buttons = document.querySelectorAll('.fb-ambient-btn');
      buttons.forEach(b => b.classList.remove('is-active'));

      if (type === 'none') return;
      if (btnElement) btnElement.classList.add('is-active');

      try {
        const ctx = this.getAudioCtx();

        if (type === 'rain' || type === 'brown') {
          // Generate soothing synthesized pink/brown noise
          const bufferSize = ctx.sampleRate * 2;
          const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const output = noiseBuffer.getChannelData(0);
          let lastOut = 0.0;
          for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            output[i] = (lastOut + (0.02 * white)) / 1.02; // Brown noise curve
            lastOut = output[i];
            output[i] *= 3.5;
          }

          const whiteNoise = ctx.createBufferSource();
          whiteNoise.buffer = noiseBuffer;
          whiteNoise.loop = true;

          const filter = ctx.createBiquadFilter();
          filter.type = type === 'rain' ? 'lowpass' : 'bandpass';
          filter.frequency.setValueAtTime(type === 'rain' ? 800 : 400, ctx.currentTime);

          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.08, ctx.currentTime);

          whiteNoise.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);

          whiteNoise.start();
          this.ambientNode = { source: whiteNoise, gain: gain };
        } else if (type === 'binaural') {
          // 40Hz Gamma Focus frequency pair (200Hz and 240Hz)
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(200, ctx.currentTime);
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(240, ctx.currentTime);

          gain.gain.setValueAtTime(0.04, ctx.currentTime);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          osc1.start();
          osc2.start();

          this.ambientNode = {
            stop: () => {
              try { osc1.stop(); osc2.stop(); } catch(e){}
            }
          };
        }
      } catch (e) {
        console.warn('Ambient audio error:', e);
      }
    },

    stopAmbient: function () {
      if (this.ambientNode) {
        try {
          if (this.ambientNode.source) this.ambientNode.source.stop();
          if (this.ambientNode.stop) this.ambientNode.stop();
        } catch (e) {}
        this.ambientNode = null;
      }
    },

    // 4. Distraction Scratchpad
    initScratchpad: function () {
      const pad = document.getElementById('fbScratchpadInput');
      if (!pad) return;

      const saved = localStorage.getItem(SCRATCHPAD_KEY);
      if (saved) pad.value = saved;

      pad.addEventListener('input', () => {
        localStorage.setItem(SCRATCHPAD_KEY, pad.value);
      });
    },

    clearScratchpad: function () {
      const pad = document.getElementById('fbScratchpadInput');
      if (pad) pad.value = '';
      localStorage.removeItem(SCRATCHPAD_KEY);
    },

    // 5. Sensory Breather Modal
    openBreatherModal: function () {
      const modal = document.getElementById('fbBreatherModal');
      if (modal) {
        modal.classList.add('is-active');
        this.runBreatherCycle();
      }
    },

    closeBreatherModal: function () {
      const modal = document.getElementById('fbBreatherModal');
      if (modal) modal.classList.remove('is-active');
    },

    runBreatherCycle: function () {
      const circle = document.getElementById('fbBreatherCircle');
      const text = document.getElementById('fbBreatherText');
      if (!circle || !text) return;

      text.textContent = 'Inhale (4s)';
      circle.className = 'fb-breather-circle inhale';

      setTimeout(() => {
        text.textContent = 'Hold (4s)';
        circle.className = 'fb-breather-circle hold';

        setTimeout(() => {
          text.textContent = 'Exhale (6s)';
          circle.className = 'fb-breather-circle exhale';
        }, 4000);
      }, 4000);
    },

    // 6. Session History Recording (Real Data)
    recordSession: function (isCompletedStep = false, minutes = 15) {
      try {
        const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        const taskTitle = this.selectedSubtask
          ? `${this.selectedTask.title}: ${this.selectedSubtask.title}`
          : (this.selectedTask ? this.selectedTask.title : 'Freeform Focus');

        const sessionEntry = {
          id: 'sess_' + Date.now(),
          title: taskTitle,
          subject: this.selectedTask ? this.selectedTask.subject : 'General',
          minutes: minutes,
          completedStep: isCompletedStep,
          type: 'study',
          timestamp: new Date().toISOString()
        };

        history.unshift(sessionEntry);
        // Keep last 50 entries
        if (history.length > 50) history.pop();
        localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
      } catch (e) {
        console.warn('Session recording error:', e);
      }
    }
  };

  global.FocusStudy = FocusStudy;

  document.addEventListener('DOMContentLoaded', () => {
    FocusStudy.init();
  });

})(typeof window !== 'undefined' ? window : this);
