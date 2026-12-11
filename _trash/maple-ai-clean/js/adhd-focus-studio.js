(function (root, factory) {
  "use strict";

  const studio = factory();
  if (typeof module === "object" && module.exports) module.exports = studio;
  if (typeof window !== "undefined" && window.document) studio.init();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const STATE_KEY = "maple_adhd_focus_studio_v1";
  const PROFILE_KEY = "maple_focus_momentum_v1";
  const PRESET_DEFAULT = 25 * 60;
  const TIMER_PRESETS = [600, 900, 1500, 0];
  const STRETCH_PROMPTS = {
    shoulders:
      "Let your shoulders rise gently, roll them back, then let them rest.",
    reach:
      "Reach toward the ceiling only as far as feels comfortable, then let your arms settle.",
    distance:
      "Let your eyes rest on something across the room or out a window for a few breaths.",
  };

  function clampStepCount(count) {
    return Math.max(3, Math.min(5, Math.round(Number(count) || 4)));
  }

  function generateMicroSteps(taskTitle, count = 4) {
    const title = String(taskTitle || "this task").trim() || "this task";
    const normalized = title.toLowerCase();
    let templates;

    if (/essay|write|report|paragraph|story/.test(normalized)) {
      templates = [
        "Open a blank page and write the task title.",
        "Jot down two ideas you might include in “{task}”.",
        "Choose one idea and add a single supporting detail.",
        "Draft one small paragraph without editing it yet.",
        "Read that paragraph once and choose a next step.",
      ];
    } else if (/math|equation|fraction|problem|algebra|geometry/.test(normalized)) {
      templates = [
        "Find the first question in the part you want to work on.",
        "Write down what the first question is asking.",
        "Try one small step and show your working.",
        "Check that step against your notes or an example.",
        "Mark where to begin the next question, if you want to continue.",
      ];
    } else if (/read|chapter|book|textbook|article/.test(normalized)) {
      templates = [
        "Open “{task}” and find a comfortable place to begin.",
        "Read one short paragraph or a few lines.",
        "Say or write one idea you remember.",
        "Read one more small section, if that feels okay.",
        "Bookmark your place and note one thing you learned.",
      ];
    } else {
      templates = [
        "Gather one thing you need for “{task}”.",
        "Choose the smallest useful part of “{task}” to begin.",
        "Work on that one part for a little while.",
        "Notice what you have finished and what can wait.",
        "Save your progress and choose a next step, if you want one.",
      ];
    }

    return templates
      .slice(0, clampStepCount(count))
      .map((step) => step.replaceAll("{task}", title));
  }

  function completeMicroStep(task) {
    if (!task || !Array.isArray(task.steps) || task.completed) {
      return { task, completedStep: false, taskComplete: Boolean(task?.completed) };
    }
    const steps = task.steps.map((step) => ({ ...step }));
    const currentIndex = steps.findIndex((step) => !step.completed);
    if (currentIndex < 0) {
      return { task: { ...task, steps, completed: true }, completedStep: false, taskComplete: true };
    }
    steps[currentIndex].completed = true;
    const taskComplete = steps.every((step) => step.completed);
    return {
      task: { ...task, steps, completed: taskComplete },
      completedStep: true,
      taskComplete,
    };
  }

  function getCurrentStepIndex(task) {
    if (!task || !Array.isArray(task.steps)) return -1;
    return task.steps.findIndex((step) => !step.completed);
  }

  function getTaskProgress(task) {
    if (!task || !Array.isArray(task.steps) || !task.steps.length) return 0;
    return Math.round(
      (task.steps.filter((step) => step.completed).length / task.steps.length) * 100,
    );
  }

  function calculateTimer(timer, now = Date.now()) {
    const duration = Math.max(0, Number(timer?.durationSeconds) || 0);
    const savedElapsed = Math.max(0, Number(timer?.elapsedSeconds) || 0);
    const liveElapsed = timer?.running && timer.startedAt
      ? Math.max(0, Math.floor((now - Number(timer.startedAt)) / 1000))
      : 0;
    const elapsed = savedElapsed + liveElapsed;
    const completed = Boolean(timer?.completed) || (duration > 0 && elapsed >= duration);
    const boundedElapsed = duration > 0 ? Math.min(elapsed, duration) : elapsed;
    const remaining = duration > 0 ? Math.max(0, duration - elapsed) : null;
    const progress = duration > 0
      ? Math.min(100, Math.round((boundedElapsed / duration) * 100))
      : Math.min(100, Math.round((elapsed / 1800) * 100));
    return { elapsed: boundedElapsed, remaining, progress, completed };
  }

  function formatTime(seconds) {
    const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
    const minutes = Math.floor(safeSeconds / 60);
    const remainder = safeSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  function recordMomentum(profile, points = 5, dayKey = new Date().toISOString().slice(0, 10)) {
    const next = {
      xp: Math.max(0, Number(profile?.xp) || 0) + Math.max(0, Number(points) || 0),
      focusDays: Math.max(0, Number(profile?.focusDays) || 0),
      lastFocusDay: profile?.lastFocusDay || "",
    };
    if (next.lastFocusDay !== dayKey) {
      next.focusDays += 1;
      next.lastFocusDay = dayKey;
    }
    return next;
  }

  function safeRead(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value == null ? fallback : value;
    } catch (_) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function safeGetText(key) {
    try {
      return localStorage.getItem(key) || "";
    } catch (_) {
      return "";
    }
  }

  function makeId() {
    return globalThis.crypto?.randomUUID?.() || `step-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function init() {
    const required = ["taskForm", "timerStartPause", "studioAnnouncement"];
    if (required.some((id) => !document.getElementById(id))) return;

    const defaults = {
      tasks: [],
      activeTaskId: null,
      timer: {
        preset: PRESET_DEFAULT,
        durationSeconds: PRESET_DEFAULT,
        elapsedSeconds: 0,
        startedAt: null,
        running: false,
        completed: false,
        displayMode: "left",
      },
      momentum: { xp: Number(safeRead("maple_userXP", 0)) || 0, focusDays: 0, lastFocusDay: "" },
      bubblePops: 0,
    };
    const stored = safeRead(STATE_KEY, {});
    const state = {
      ...defaults,
      ...stored,
      tasks: Array.isArray(stored.tasks) ? stored.tasks : [],
      timer: { ...defaults.timer, ...(stored.timer || {}) },
      momentum: { ...defaults.momentum, ...(stored.momentum || {}) },
      bubblePops: Math.max(0, Number(stored.bubblePops) || 0),
    };

    const byId = (id) => document.getElementById(id);
    const taskTitleInput = byId("taskTitleInput");
    const stepCountInput = byId("stepCount");
    const taskForm = byId("taskForm");
    const taskEmptyState = byId("taskEmptyState");
    const activeTaskView = byId("activeTaskView");
    const activeTaskTitle = byId("activeTaskTitle");
    const activeStepTitle = byId("activeStepTitle");
    const activeStepPanel = byId("activeStepPanel");
    const taskProgress = byId("taskProgress");
    const taskProgressFill = byId("taskProgressFill");
    const stepPosition = byId("stepPosition");
    const stepChecklist = byId("stepChecklist");
    const taskCompleteMessage = byId("taskCompleteMessage");
    const savedTasksDetails = byId("savedTasksDetails");
    const savedTaskList = byId("savedTaskList");
    const timerDisplay = byId("timerDisplay");
    const timerRing = byId("timerRing");
    const timerLabel = byId("timerLabel");
    const timerSubtext = byId("timerSubtext");
    const timerMessage = byId("timerMessage");
    const startPauseButton = byId("timerStartPause");
    const timerShield = byId("focusShield");
    const breathingDialog = byId("breathingDialog");
    let tickHandle = null;
    let breathingHandle = null;
    let breathingStartedAt = null;
    let lastBreathingPhase = "";
    let previousFocus = null;
    let selectedSoundscape = "";
    let addi = null;

    function save() {
      safeWrite(STATE_KEY, state);
      safeWrite(PROFILE_KEY, state.momentum);
      try {
        localStorage.setItem("maple_userXP", String(state.momentum.xp));
      } catch (_) {}
    }

    function activeTask() {
      return state.tasks.find((task) => task.id === state.activeTaskId) || null;
    }

    function announce(message) {
      byId("studioAnnouncement").textContent = message;
      if (window.ClayUI) window.ClayUI.announce(message);
    }

    function addMomentum(points) {
      const day = new Date();
      const dayKey = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
      state.momentum = recordMomentum(state.momentum, points, dayKey);
      renderProfile();
      save();
    }

    function renderProfile() {
      const learnerName = safeGetText("maple_userName") || "Guest learner";
      byId("profileName").textContent = learnerName;
      byId("profileInitials").textContent = learnerName.trim().charAt(0).toUpperCase() || "M";
      byId("xpCount").textContent = String(state.momentum.xp);
      byId("streakCount").textContent = String(state.momentum.focusDays);
    }

    function renderSavedTasks() {
      savedTaskList.replaceChildren();
      const otherTasks = state.tasks.filter((task) => task.id !== state.activeTaskId);
      savedTasksDetails.hidden = otherTasks.length === 0;
      otherTasks.slice().reverse().forEach((task) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "saved-task-button";
        button.textContent = `${task.title}${task.completed ? " · Finished" : " · Continue"}`;
        button.addEventListener("click", () => {
          state.activeTaskId = task.id;
          save();
          renderTask();
        });
        savedTaskList.appendChild(button);
      });
    }

    function renderChecklist(task, currentIndex) {
      stepChecklist.replaceChildren();
      task.steps.forEach((step, index) => {
        const item = document.createElement("li");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = Boolean(step.completed);
        checkbox.disabled = index !== currentIndex;
        checkbox.setAttribute(
          "aria-label",
          step.completed
            ? `Completed: ${step.label}`
            : `Complete step ${index + 1}: ${step.label}`,
        );
        if (index === currentIndex) item.setAttribute("aria-current", "step");
        if (step.completed) item.classList.add("is-complete");
        const stepLabel = document.createElement("span");
        stepLabel.textContent = step.label;
        if (index === currentIndex) {
          checkbox.addEventListener("change", completeActiveStep);
        }
        const checkboxLabel = document.createElement("label");
        checkboxLabel.className = "step-checklist__item";
        checkboxLabel.append(checkbox, stepLabel);
        item.append(checkboxLabel);
        stepChecklist.appendChild(item);
      });
    }

    function renderTask() {
      const task = activeTask();
      taskEmptyState.hidden = Boolean(task);
      activeTaskView.hidden = !task;
      if (!task) {
        renderSavedTasks();
        return;
      }

      activeTaskTitle.textContent = task.title;
      const currentIndex = getCurrentStepIndex(task);
      const completedCount = task.steps.filter((step) => step.completed).length;
      taskProgress.setAttribute("aria-valuemax", String(task.steps.length));
      taskProgress.setAttribute("aria-valuenow", String(completedCount));
      taskProgressFill.style.width = `${getTaskProgress(task)}%`;
      stepPosition.textContent = task.completed
        ? `All ${task.steps.length} small steps complete`
        : `Step ${currentIndex + 1} of ${task.steps.length}`;
      activeStepPanel.hidden = task.completed;
      taskCompleteMessage.hidden = !task.completed;
      if (currentIndex >= 0) activeStepTitle.textContent = task.steps[currentIndex].label;
      renderChecklist(task, currentIndex);
      renderSavedTasks();
      syncFocusShield();
    }

    function miniStar() {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const star = document.createElement("span");
      star.className = "task-star-pop";
      star.setAttribute("aria-hidden", "true");
      star.textContent = "✦";
      activeStepPanel.appendChild(star);
      window.setTimeout(() => star.remove(), 720);
    }

    function completeActiveStep() {
      const result = completeMicroStep(activeTask());
      if (!result.completedStep) return;
      state.tasks = state.tasks.map((task) =>
        task.id === result.task.id ? result.task : task,
      );
      addMomentum(5);
      window.ClayAudio?.play("success");
      window.ClayTactile?.tap();
      miniStar();
      if (result.taskComplete) {
        window.ClayConfetti?.celebrate();
        addi?.setPose("celebration", "You made a plan and carried it through. Lovely work!");
        announce(`You finished ${result.task.title}. Your effort counts.`);
      } else {
        addi?.setPose("cheer", "That step counts. One small win!");
        announce(`Step completed. ${getCurrentStepIndex(result.task) + 1} small step is ready when you are.`);
      }
      save();
      renderTask();
      if (result.taskComplete) taskCompleteMessage.focus();
      else byId("completeStepButton").focus();
    }

    function timerSnapshot(now = Date.now()) {
      return calculateTimer(state.timer, now);
    }

    function renderTimer() {
      const timer = state.timer;
      const snapshot = timerSnapshot();
      const freeflow = timer.durationSeconds === 0;
      const displayInvested = freeflow || timer.displayMode === "invested";
      timerLabel.textContent = displayInvested ? "TIME INVESTED" : "TIME LEFT";
      timerDisplay.textContent = formatTime(
        displayInvested ? snapshot.elapsed : snapshot.remaining,
      );
      timerRing.style.setProperty("--progress", String(snapshot.progress));
      timerRing.setAttribute("aria-valuenow", String(snapshot.progress));
      timerRing.setAttribute(
        "aria-valuetext",
        displayInvested
          ? `${formatTime(snapshot.elapsed)} invested`
          : `${formatTime(snapshot.remaining)} remaining`,
      );
      timerSubtext.textContent = snapshot.completed
        ? "Your focus time is complete"
        : timer.running
          ? "You’re here, and that’s enough"
          : snapshot.elapsed > 0
            ? "Paused whenever you need"
            : "A gentle start";
      const buttonLabel = timer.running
        ? "Pause focus"
        : snapshot.completed
          ? "Start another focus block"
          : "Start focus";
      startPauseButton.innerHTML = `${timer.running ? '<i class="ph-bold ph-pause" aria-hidden="true"></i>' : '<i class="ph-bold ph-play" aria-hidden="true"></i>'}<span>${buttonLabel}</span>`;
      byId("shieldStartPause").textContent = timer.running ? "Pause focus" : "Start focus";
      byId("shieldCompleteStep").disabled = !activeTask() || activeTask().completed;
      byId("showTimeLeft").disabled = freeflow;
      byId("showTimeLeft").setAttribute("aria-pressed", String(!displayInvested));
      byId("showTimeInvested").setAttribute("aria-pressed", String(displayInvested));
      if (timer.running) timerMessage.textContent = "You can pause at any time. Your progress will be here.";
      else if (snapshot.completed) timerMessage.textContent = "That was time you gave yourself. Take a breath when you’re ready.";
      syncFocusShield();
    }

    function syncFocusShield() {
      const task = activeTask();
      const currentIndex = getCurrentStepIndex(task);
      byId("shieldTaskTitle").textContent = task?.title || "No task chosen. You can focus on anything you like.";
      byId("shieldStepTitle").textContent = currentIndex >= 0
        ? task.steps[currentIndex].label
        : task?.completed
          ? "All your small steps are finished. Rest or choose another task."
          : "Your attention can rest here.";
      if (timerDisplay) byId("shieldTimerDisplay").textContent = timerDisplay.textContent;
    }

    function pauseTimer(message = "Timer paused. Your focus days and task steps are safe.") {
      if (!state.timer.running) return;
      const snapshot = timerSnapshot();
      state.timer.elapsedSeconds = snapshot.elapsed;
      state.timer.running = false;
      state.timer.startedAt = null;
      if (tickHandle) window.clearInterval(tickHandle);
      tickHandle = null;
      timerMessage.textContent = message;
      addi?.setPose("support", "A pause is part of your focus rhythm.");
      save();
      renderTimer();
    }

    function finishTimer() {
      if (state.timer.completed) return;
      state.timer.elapsedSeconds = state.timer.durationSeconds;
      state.timer.startedAt = null;
      state.timer.running = false;
      state.timer.completed = true;
      if (tickHandle) window.clearInterval(tickHandle);
      tickHandle = null;
      timerMessage.textContent = "Your focus block is complete. Continue, or let this be enough.";
      window.ClayAudio?.play("complete");
      window.ClayConfetti?.celebrate();
      addi?.setPose("celebration", "Focus block finished! Take the credit, then choose what feels good.");
      addMomentum(10);
      save();
      renderTimer();
      announce("Your focus block is complete. Continue or pause; your streak stays safe either way.");
    }

    function tickTimer() {
      const snapshot = timerSnapshot();
      if (state.timer.durationSeconds > 0 && snapshot.elapsed >= state.timer.durationSeconds) {
        finishTimer();
        return;
      }
      renderTimer();
    }

    function startTimer() {
      if (state.timer.running) {
        pauseTimer();
        return;
      }
      if (state.timer.completed) {
        state.timer.elapsedSeconds = 0;
        state.timer.completed = false;
      }
      state.timer.startedAt = Date.now();
      state.timer.running = true;
      addi?.setPose("study", "I’ll keep you company while you focus.");
      timerMessage.textContent = "One moment at a time. You can pause whenever you need.";
      save();
      if (tickHandle) window.clearInterval(tickHandle);
      tickHandle = window.setInterval(tickTimer, 250);
      renderTimer();
    }

    function selectTimerPreset(duration) {
      if (state.timer.running) pauseTimer("A fresh interval is ready when you are.");
      state.timer = {
        preset: duration,
        durationSeconds: duration,
        elapsedSeconds: 0,
        startedAt: null,
        running: false,
        completed: false,
        displayMode: duration === 0 ? "invested" : state.timer.displayMode,
      };
      document.querySelectorAll(".timer-preset").forEach((button) => {
        const selected = Number(button.dataset.duration) === duration;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      timerMessage.textContent = duration === 0
        ? "Freeflow keeps counting while you work, with no finish line."
        : "Your pace is the right pace.";
      save();
      renderTimer();
    }

    function resetTimer() {
      if (tickHandle) window.clearInterval(tickHandle);
      tickHandle = null;
      state.timer.running = false;
      state.timer.startedAt = null;
      state.timer.elapsedSeconds = 0;
      state.timer.completed = false;
      timerMessage.textContent = "The timer is ready whenever you are.";
      addi?.setPose("study", "No rush. Begin when you feel ready.");
      save();
      renderTimer();
    }

    function toggleFocusShield() {
      if (timerShield.open) {
        timerShield.close();
        return;
      }
      previousFocus = document.activeElement;
      syncFocusShield();
      timerShield.showModal();
      byId("focusShieldClose").focus();
    }

    function phaseAt(elapsedSeconds) {
      const cycle = elapsedSeconds % 12;
      if (cycle < 4) return { name: "inhale", text: "Breathe in gently", className: "is-inhale" };
      if (cycle < 6) return { name: "hold", text: "Rest softly", className: "is-hold" };
      return { name: "exhale", text: "Let your breath out", className: "is-exhale" };
    }

    function stopBreathing(message = "Breathing reset complete. Thank you for taking a moment.") {
      if (breathingHandle) window.clearInterval(breathingHandle);
      breathingHandle = null;
      breathingStartedAt = null;
      byId("breathingSphere").className = "breathing-sphere";
      byId("breathingPhase").textContent = "Ready when you are";
      byId("breathingCount").textContent = "60 seconds";
      if (breathingDialog.open) breathingDialog.close();
      addi?.setPose("study", "Thank you for making room for a reset.");
      announce(message);
    }

    function tickBreathing() {
      const elapsed = Math.floor((Date.now() - breathingStartedAt) / 1000);
      const remaining = Math.max(0, 60 - elapsed);
      byId("breathingCount").textContent = `${remaining} ${remaining === 1 ? "second" : "seconds"} left`;
      if (remaining <= 0) {
        stopBreathing("Your 60-second reset is complete. You can carry on or rest.");
        return;
      }
      const phase = phaseAt(elapsed);
      const sphere = byId("breathingSphere");
      sphere.classList.remove("is-inhale", "is-hold", "is-exhale");
      sphere.classList.add(phase.className);
      if (phase.name !== lastBreathingPhase) {
        lastBreathingPhase = phase.name;
        byId("breathingPhase").textContent = phase.text;
        announce(phase.text);
      }
    }

    function beginBreathing() {
      if (breathingHandle) window.clearInterval(breathingHandle);
      breathingStartedAt = Date.now();
      lastBreathingPhase = "";
      byId("breathingBegin").textContent = "Breathing together";
      addi?.setPose("support", "There is no perfect breath. Just notice this one.");
      tickBreathing();
      breathingHandle = window.setInterval(tickBreathing, 250);
    }

    function openBreathing(beginNow = true) {
      if (!breathingDialog.open) breathingDialog.showModal();
      byId("breathingClose").focus();
      if (beginNow) beginBreathing();
    }

    function setSoundSelection(soundscape) {
      selectedSoundscape = soundscape;
      const success = window.ClaySoundToggle?.playSoundscape(soundscape);
      document.querySelectorAll(".soundscape-choice").forEach((button) => {
        const selected = button.dataset.soundscape === soundscape;
        button.setAttribute("aria-pressed", String(selected));
      });
      if (success) {
        byId("soundToggle").setAttribute("aria-pressed", "true");
        byId("soundToggle").innerHTML = '<i class="ph ph-speaker-high" aria-hidden="true"></i><span>Sound on</span>';
        byId("soundStatus").textContent = `${soundscapeLabel(soundscape)} is playing softly. Use the volume control or mute at any time.`;
      } else {
        byId("soundStatus").textContent = "Audio is unavailable in this browser. Your other focus tools still work.";
      }
    }

    function soundscapeLabel(soundscape) {
      return {
        "40hz": "The gentle 40 hertz tone",
        pink: "Pink noise",
        brown: "Brown noise",
        rain: "Soft rain",
        cafe: "Quiet café ambience",
        white: "White noise",
        forest: "Forest stream ambience",
      }[soundscape] || "Soundscape";
    }

    function toggleSound() {
      const enable = byId("soundToggle").getAttribute("aria-pressed") !== "true";
      if (!enable) {
        window.ClaySoundToggle?.setEnabled(false);
        byId("soundToggle").setAttribute("aria-pressed", "false");
        byId("soundToggle").innerHTML = '<i class="ph ph-speaker-slash" aria-hidden="true"></i><span>Sound off</span>';
        byId("soundStatus").textContent = "Sound is off. Your selected soundscape is saved for this visit.";
        return;
      }
      if (selectedSoundscape) {
        setSoundSelection(selectedSoundscape);
      } else {
        window.ClaySoundToggle?.setEnabled(true);
        byId("soundToggle").setAttribute("aria-pressed", "true");
        byId("soundToggle").innerHTML = '<i class="ph ph-speaker-high" aria-hidden="true"></i><span>Sound on</span>';
        byId("soundStatus").textContent = "Sound is ready. Choose a soft soundscape when you like.";
      }
    }

    function renderBubbles() {
      const bubbleGrid = byId("bubbleGrid");
      bubbleGrid.replaceChildren();
      for (let index = 0; index < 7; index += 1) {
        const bubble = document.createElement("button");
        bubble.type = "button";
        bubble.className = "clay-bubble";
        bubble.setAttribute("aria-label", `Pop soft focus bubble ${index + 1}`);
        bubble.setAttribute("title", "Pop this soft bubble");
        bubble.textContent = "✦";
        bubble.addEventListener("click", () => {
          if (bubble.disabled) return;
          bubble.disabled = true;
          bubble.classList.add("is-popped");
          bubble.textContent = "✓";
          state.bubblePops += 1;
          byId("bubbleCount").textContent = `${state.bubblePops} ${state.bubblePops === 1 ? "pop" : "pops"}`;
          save();
          window.ClayAudio?.play("pop");
          window.ClayTactile?.tap();
          addi?.setPose("cheer", "A little sensory reset can help your body settle.");
          window.setTimeout(() => {
            bubble.disabled = false;
            bubble.classList.remove("is-popped");
            bubble.textContent = "✦";
          }, 360);
        });
        bubbleGrid.appendChild(bubble);
      }
      byId("bubbleCount").textContent = `${state.bubblePops} ${state.bubblePops === 1 ? "pop" : "pops"}`;
    }

    function targetIsEditable(target) {
      return Boolean(
        target?.closest?.(
          'input, textarea, select, button, a, [contenteditable="true"], [role="textbox"]',
        ),
      );
    }

    function handleShortcut(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const key = event.key.toLowerCase();
      if (key === "f" && timerShield.open) {
        event.preventDefault();
        toggleFocusShield();
        return;
      }
      if (targetIsEditable(event.target)) return;
      if (event.code === "Space") {
        event.preventDefault();
        startTimer();
      } else if (key === "f") {
        event.preventDefault();
        toggleFocusShield();
      } else if (key === "b") {
        event.preventDefault();
        openBreathing(true);
      }
    }

    function syncThemeControls() {
      const calm = window.ClayUI.getThemeMode() === "calm";
      byId("themeModeToggle").setAttribute("aria-pressed", String(calm));
      byId("themeModeToggle").setAttribute(
        "aria-label",
        calm ? "Switch to playful mode" : "Switch to calm mode",
      );
      byId("themeModeToggle").querySelector("[data-theme-mode-label]").textContent = calm ? "Calm" : "Playful";
      const dark = window.ClayUI.isDarkMode();
      byId("darkModeToggle").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      byId("darkModeToggle").title = dark ? "Switch to light mode" : "Switch to dark mode";
      byId("darkModeToggle").innerHTML = `<i class="ph ${dark ? "ph-sun" : "ph-moon"}" aria-hidden="true"></i>`;
      const dyslexiaFont = document.documentElement.classList.contains("adhd-dyslexia-font");
      byId("dyslexiaFontToggle").setAttribute("aria-pressed", String(dyslexiaFont));
      byId("dyslexiaFontToggle").setAttribute("aria-label", dyslexiaFont ? "Turn off dyslexia-friendly font" : "Turn on dyslexia-friendly font");
    }

    function bindEvents() {
      taskForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const title = taskTitleInput.value.trim();
        if (!title) {
          taskTitleInput.focus();
          return;
        }
        const count = clampStepCount(stepCountInput.value);
        const task = {
          id: makeId(),
          title,
          createdAt: Date.now(),
          completed: false,
          steps: generateMicroSteps(title, count).map((label) => ({ label, completed: false })),
        };
        state.tasks.push(task);
        state.activeTaskId = task.id;
        taskTitleInput.value = "";
        save();
        renderTask();
        addi?.setPose("study", "We’ll stay with one small step at a time.");
        announce(`A small plan for ${title} is ready. The first step is on screen.`);
        activeTaskTitle.focus?.();
      });

      byId("completeStepButton").addEventListener("click", completeActiveStep);
      byId("newTaskButton").addEventListener("click", () => {
        state.activeTaskId = null;
        save();
        renderTask();
        taskTitleInput.focus();
      });

      document.querySelectorAll(".timer-preset").forEach((button) => {
        button.addEventListener("click", () => selectTimerPreset(Number(button.dataset.duration)));
      });
      startPauseButton.addEventListener("click", startTimer);
      byId("shieldStartPause").addEventListener("click", startTimer);
      byId("timerReset").addEventListener("click", resetTimer);
      byId("showTimeLeft").addEventListener("click", () => {
        if (state.timer.durationSeconds === 0) return;
        state.timer.displayMode = "left";
        save();
        renderTimer();
      });
      byId("showTimeInvested").addEventListener("click", () => {
        state.timer.displayMode = "invested";
        save();
        renderTimer();
      });
      byId("focusShieldOpen").addEventListener("click", toggleFocusShield);
      byId("focusShieldClose").addEventListener("click", () => timerShield.close());
      byId("shieldCompleteStep").addEventListener("click", completeActiveStep);
      timerShield.addEventListener("close", () => previousFocus?.focus?.());

      byId("startBreathing").addEventListener("click", () => openBreathing(true));
      byId("breathingBegin").addEventListener("click", beginBreathing);
      byId("breathingStop").addEventListener("click", () => stopBreathing());
      byId("breathingClose").addEventListener("click", () => stopBreathing("Breathing paused. You can return any time."));
      breathingDialog.addEventListener("cancel", () => stopBreathing("Breathing paused. You can return any time."));

      document.querySelectorAll(".stretch-choice").forEach((button) => {
        button.addEventListener("click", () => {
          document.querySelectorAll(".stretch-choice").forEach((choice) => {
            const selected = choice === button;
            choice.classList.toggle("is-selected", selected);
            choice.setAttribute("aria-pressed", String(selected));
          });
          byId("stretchPrompt").textContent = STRETCH_PROMPTS[button.dataset.stretch];
          addi?.setPose("support", "Move only in a way that feels comfortable for you.");
        });
      });

      document.querySelectorAll(".soundscape-choice").forEach((button) => {
        button.addEventListener("click", () => setSoundSelection(button.dataset.soundscape));
      });
      byId("soundToggle").addEventListener("click", toggleSound);
      byId("soundVolume").addEventListener("input", (event) => {
        const nextVolume = Number(event.currentTarget.value);
        window.ClaySoundToggle?.setVolume(nextVolume / 100);
        byId("soundVolumeValue").value = `${nextVolume}%`;
        if (nextVolume === 0 && byId("soundToggle").getAttribute("aria-pressed") === "true") {
          byId("soundStatus").textContent = "Volume is at zero. Raise it or turn sound off whenever you like.";
        }
      });

      byId("themeModeToggle").addEventListener("click", () => {
        window.ClayUI.toggleThemeMode();
        syncThemeControls();
      });
      byId("darkModeToggle").addEventListener("click", () => {
        window.ClayUI.toggleDarkMode();
        syncThemeControls();
      });
      byId("dyslexiaFontToggle").addEventListener("click", () => {
        const enabled = !document.documentElement.classList.contains("adhd-dyslexia-font");
        document.documentElement.classList.toggle("adhd-dyslexia-font", enabled);
        safeWrite("maple_focus_dyslexia_font", enabled);
        syncThemeControls();
        announce(`Dyslexia-friendly font ${enabled ? "on" : "off"}.`);
      });
      document.addEventListener("clay:theme-mode-change", syncThemeControls);
      document.addEventListener("clay:dark-mode-change", syncThemeControls);
      byId("postureGuardOpen").addEventListener("click", () => window.PostureGuard.openPanel());
      document.addEventListener("keydown", handleShortcut);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          pauseTimer("Timer paused while this page was away. Your steps and focus days are safe.");
          window.ClaySoundToggle?.setEnabled(false);
          byId("soundToggle").setAttribute("aria-pressed", "false");
          byId("soundToggle").innerHTML = '<i class="ph ph-speaker-slash" aria-hidden="true"></i><span>Sound off</span>';
          byId("soundStatus").textContent = "Sound paused while you were away.";
        }
      });
    }

    const savedFontPreference = safeRead("maple_focus_dyslexia_font", false);
    document.documentElement.classList.toggle("adhd-dyslexia-font", savedFontPreference === true);
    window.PostureGuard = window.PostureGuard || {
      openPanel() {
        window.MaplePostureGuard?.openStartModal?.();
      },
      openSettings() {
        window.MaplePostureGuard?.openSettingsModal?.();
      },
    };
    addi = window.AddiCompanion?.mount({ message: "One little step is enough." }) || null;
    bindEvents();
    renderProfile();
    renderTask();
    renderBubbles();
    syncThemeControls();
    document.querySelectorAll(".timer-preset").forEach((button) => {
      const selected = Number(button.dataset.duration) === state.timer.durationSeconds;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    renderTimer();
    if (state.timer.running) {
      if (!state.timer.startedAt) {
        state.timer.startedAt = Date.now() - state.timer.elapsedSeconds * 1000;
      }
      tickHandle = window.setInterval(tickTimer, 250);
    }
  }

  return {
    init,
    clampStepCount,
    generateMicroSteps,
    completeMicroStep,
    getCurrentStepIndex,
    getTaskProgress,
    calculateTimer,
    formatTime,
    recordMomentum,
    timerPresets: TIMER_PRESETS.slice(),
  };
});
