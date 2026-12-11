/**
 * MAPLE PostureGuard — Core Logic & State Management (Phase A)
 * Tagline: Study Smarter. Sit Better.
 * 
 * Implements Phase A interface, Claymorphism modals, floating widget,
 * device enumeration, settings persistence, history, and state management.
 * (Live camera inference & MediaPipe vision begin in Phase B).
 */

(function () {
  'use strict';

  const SETTINGS_STORAGE_KEY = 'maple_postureguard_settings';
  const HISTORY_STORAGE_KEY = 'maple_postureguard_history';

  // Default user settings
  const defaultSettings = {
    camera: '',
    audioOutput: '',
    alertMethod: 'beep', // 'beep' | 'voice' | 'silent'
    alertVolume: 80,
    alertCooldown: 60,
    sensitivity: 'standard', // 'low' | 'standard' | 'high'
    detectionDuration: 10,
    showPreview: true,
    widgetCompact: false,
    showLandmarks: true,
    reducedMotion: false,
    storeHistory: true,
  };

  class PostureGuardManager {
    constructor() {
      this.state = {
        status: 'idle', // 'idle' | 'calibrating' | 'monitoring' | 'paused'
        currentScore: null,
        headPitch: null,
        slouchCount: 0,
        sessionStartTime: null,
        sessionDuration: 0,
        timerInterval: null,
        selectedCameraId: '',
        selectedAudioId: '',
        audioOutputSupported: (typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype) || (typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype),
        selectAudioOutputSupported: typeof navigator !== 'undefined' && !!navigator.mediaDevices && typeof navigator.mediaDevices.selectAudioOutput === 'function',
        selectedAudioDeviceLabel: 'System Default Audio Output',
        cameraPermissionStatus: 'prompt', // 'prompt' | 'granted' | 'denied' | 'unavailable'
        widgetMinimized: false,
        widgetExpanded: true,
        widgetDockPosition: 'bottom-right', // 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
        isDragging: false,
        dragOffset: { x: 0, y: 0 },

        // Phase B Vision & Inference
        mediaStream: null,
        poseModel: null,
        isModelLoading: false,
        modelReady: false,
        inferenceInterval: null,
        isProcessingFrame: false,

        // Personal Calibration Baseline
        isCalibrated: false,
        calibrationSecondsLeft: 0,
        calibrationInterval: null,
        calibrationSamples: [],
        baseline: null,

        // Sustained Posture & Alert Tracking
        sustainedSlouchStart: null,
        lastAlertTime: 0,
        smoothedScore: null,
        scoreHistory: [],
        postureCategory: 'good', // 'good' | 'suggested' | 'check' | 'unrecognized'
        isUserRecognized: false,

        // Session Category Time & Trend Analytics (Phase E)
        categoryTimes: {
          good: 0,
          suggested: 0,
          check: 0,
          absent: 0
        },
        scoreSamples: []
      };

      this.settings = this.loadSettings();
      this.history = this.loadHistory();
      this.audioContext = null;
      this.previouslyFocusedElement = null;

      this.init();
    }

    /* ==========================================================================
       Initialization
       ========================================================================== */

    init() {
      // Check device capabilities
      this.checkPermissionsStatus();
      this.enumerateDevices();

      // Listen for hardware device changes
      if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
        navigator.mediaDevices.addEventListener('devicechange', () => this.enumerateDevices());
      }

      // Handle visibility changes (browser tab active/inactive)
      document.addEventListener('visibilitychange', () => this.handleVisibilityChange());

      // Safely release camera on page navigation or reload
      window.addEventListener('beforeunload', () => this.stopMonitoring());

      // Keyboard accessibility: Escape closes modal, Tab traps focus
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeStartModal();
          this.closeSettingsModal();
          this.closeHistoryModal();
        } else if (e.key === 'Tab') {
          this.handleTabKey(e);
        }
      });

      // Inject UI into DOM once ready
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          this.injectUI();
          this.applySettings();
        });
      } else {
        this.injectUI();
        this.applySettings();
      }
    }

    loadSettings() {
      try {
        const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
        return saved ? { ...defaultSettings, ...JSON.parse(saved) } : { ...defaultSettings };
      } catch (_) {
        return { ...defaultSettings };
      }
    }

    saveSettings() {
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
      } catch (_) {}
      this.applySettings();
    }

    applySettings() {
      // 1. Reduced motion class on body
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.toggle('pg-reduced-motion', !!this.settings.reducedMotion);
      }

      // 2. Camera preview window visibility
      const win = document.getElementById('pgCameraWindow');
      if (win) {
        win.style.display = this.settings.showPreview ? 'flex' : 'none';
      }

      // 3. Compact mode
      if (this.settings.widgetCompact && this.state.widgetExpanded) {
        this.minimizeWidget();
      }
    }

    loadHistory() {
      try {
        const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
        return saved ? JSON.parse(saved) : [];
      } catch (_) {
        return [];
      }
    }

    saveHistory() {
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(this.history));
      } catch (_) {}
    }

    /* ==========================================================================
       Device & Permission Enumeration
       ========================================================================== */

    async checkPermissionsStatus() {
      if (navigator.permissions && navigator.permissions.query) {
        try {
          const camPermission = await navigator.permissions.query({ name: 'camera' });
          this.state.cameraPermissionStatus = camPermission.state; // 'granted', 'prompt', 'denied'
          camPermission.onchange = () => {
            this.state.cameraPermissionStatus = camPermission.state;
            this.updateStartModalDevices();
          };
        } catch (_) {
          // Camera query not supported in all browsers
        }
      }
    }

    async enumerateDevices() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        this.state.cameraPermissionStatus = 'unavailable';
        return;
      }

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        this.videoDevices = devices.filter(d => d.kind === 'videoinput');
        this.audioDevices = devices.filter(d => d.kind === 'audiooutput');

        // Disconnected device handling: check if chosen output device still exists
        if (this.settings.audioOutput && this.audioDevices && this.audioDevices.length > 0) {
          const stillExists = this.audioDevices.some(d => d.deviceId === this.settings.audioOutput);
          if (!stillExists) {
            console.warn('[PostureGuard] Selected audio output disconnected, falling back to System Default');
            this.settings.audioOutput = '';
            this.saveSettings();
          }
        }

        this.updateAudioDeviceLabels();
        this.updateStartModalDevices();
      } catch (err) {
        console.warn('[PostureGuard] Error enumerating devices:', err);
      }
    }

    updateAudioDeviceLabels() {
      if (this.settings.audioOutput && this.audioDevices && this.audioDevices.length > 0) {
        const match = this.audioDevices.find(d => d.deviceId === this.settings.audioOutput);
        this.state.selectedAudioDeviceLabel = match && match.label ? match.label : 'Speaker / Headphone';
      } else {
        this.state.selectedAudioDeviceLabel = 'System Default Audio Output';
      }

      const widgetAudio = document.getElementById('pgWidgetAudioDeviceName');
      if (widgetAudio) {
        widgetAudio.textContent = this.state.selectedAudioDeviceLabel;
      }

      const supportLabels = [
        document.getElementById('pgAudioSupportText'),
        document.getElementById('pgSettingAudioSupportText')
      ];
      supportLabels.forEach(el => {
        if (el) {
          el.textContent = this.state.audioOutputSupported ? 'Browser Supported' : 'System Default Only';
        }
      });
    }

    updateStartModalDevices() {
      const camSelect = document.getElementById('pgCameraSelect');
      const permBadge = document.getElementById('pgPermBadge');

      if (permBadge) {
        if (this.state.cameraPermissionStatus === 'granted') {
          permBadge.className = 'pg-status-pill status-ready';
          permBadge.innerHTML = '<i class="ph-fill ph-check-circle"></i> Camera Permission Granted';
        } else if (this.state.cameraPermissionStatus === 'denied') {
          permBadge.className = 'pg-status-pill status-denied';
          permBadge.innerHTML = '<i class="ph-fill ph-x-circle"></i> Camera Permission Denied';
        } else {
          permBadge.className = 'pg-status-pill status-prompt';
          permBadge.innerHTML = '<i class="ph-fill ph-shield-check"></i> Permission Requested on Start';
        }
      }

      const camSelects = [
        document.getElementById('pgCameraSelect'),
        document.getElementById('pgSettingCamera')
      ];

      camSelects.forEach(camSelect => {
        if (!camSelect || !this.videoDevices) return;
        const curVal = camSelect.value || this.settings.camera;
        camSelect.innerHTML = '';
        if (this.videoDevices.length === 0) {
          const opt = document.createElement('option');
          opt.value = '';
          opt.textContent = 'Default Camera (Auto-detect)';
          camSelect.appendChild(opt);
        } else {
          this.videoDevices.forEach((device, index) => {
            const opt = document.createElement('option');
            opt.value = device.deviceId;
            opt.textContent = device.label || `Camera ${index + 1}`;
            camSelect.appendChild(opt);
          });
        }
        if (curVal) camSelect.value = curVal;
      });

      // Synchronize both audio output selectors
      const audioSelects = [
        document.getElementById('pgAudioOutputSelect'),
        document.getElementById('pgSettingAudioOutput')
      ];

      audioSelects.forEach(selectEl => {
        if (!selectEl) return;
        selectEl.innerHTML = '';
        const defOpt = document.createElement('option');
        defOpt.value = '';
        defOpt.textContent = 'System Default Audio Output';
        selectEl.appendChild(defOpt);

        if (this.state.audioOutputSupported && this.audioDevices && this.audioDevices.length > 0) {
          this.audioDevices.forEach((device, index) => {
            if (device.deviceId && device.deviceId !== 'default') {
              const opt = document.createElement('option');
              opt.value = device.deviceId;
              opt.textContent = device.label || `Speaker / Headphone ${index + 1}`;
              selectEl.appendChild(opt);
            }
          });
        }
        if (this.settings.audioOutput) selectEl.value = this.settings.audioOutput;
      });

      this.updateAudioDeviceLabels();
    }

    async requestAudioOutputSelection() {
      if (navigator.mediaDevices && typeof navigator.mediaDevices.selectAudioOutput === 'function') {
        try {
          const device = await navigator.mediaDevices.selectAudioOutput();
          if (device && device.deviceId) {
            this.settings.audioOutput = device.deviceId;
            this.state.selectedAudioDeviceLabel = device.label || 'Speaker / Headphone';
            this.saveSettings();
            await this.enumerateDevices();
            this.playTestAlert();
          }
        } catch (err) {
          if (err.name !== 'AbortError' && err.name !== 'NotAllowedError') {
            console.warn('[PostureGuard] Error selecting audio output:', err);
          }
        }
      }
    }

    async routeAudioOutput(ctx) {
      if (!ctx || !this.settings.audioOutput) return;
      if (typeof ctx.setSinkId === 'function') {
        try {
          await ctx.setSinkId(this.settings.audioOutput);
        } catch (err) {
          console.warn('[PostureGuard] Error routing AudioContext to sinkId:', err);
        }
      }
    }

    /* ==========================================================================
       Audio Feedback & Alerts (Phase D Multi-Modal Audio)
       ========================================================================== */

    async playTestAlert(forceMethod = null) {
      const method = forceMethod || this.settings.alertMethod || 'beep';

      // Provide visual feedback on test buttons
      const testBtns = [
        document.getElementById('pgTestAlertBtn'),
        document.getElementById('pgSettingTestAlertBtn')
      ];
      testBtns.forEach(btn => {
        if (!btn) return;
        const origHtml = (btn.dataset && btn.dataset.origHtml) || btn.innerHTML;
        if (btn.dataset) btn.dataset.origHtml = origHtml;
        btn.innerHTML = '<i class="ph-bold ph-speaker-high" style="color:var(--pg-primary);"></i> Testing...';
        btn.disabled = true;
        setTimeout(() => {
          btn.innerHTML = origHtml;
          btn.disabled = false;
        }, 1200);
      });

      if (method === 'silent') {
        this.showSlouchToast('Test: Silent visual reminder active');
        return;
      }

      if (method === 'voice') {
        if ('speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance('PostureGuard test: Please check your posture');
            utter.volume = Math.max(0.1, (this.settings.alertVolume / 100));
            utter.rate = 1.0;
            window.speechSynthesis.speak(utter);
            this.showSlouchToast('Test: Voice reminder playing');
            return;
          } catch (_) {}
        }
      }

      // Default or 'beep' alert
      await this.playAlertBeep(false);
      this.showSlouchToast('Test: Gentle chime played');
    }

    async playAlertBeep(isDouble = false) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.audioContext) this.audioContext = new AudioCtx();
        if (this.audioContext.state === 'suspended') await this.audioContext.resume();

        const ctx = this.audioContext;
        await this.routeAudioOutput(ctx);

        const now = ctx.currentTime;
        const vol = (this.settings.alertVolume / 100) * 0.35;

        if (isDouble) {
          // Double beep when in red zone or beyond minus ("beep beep")
          const osc1 = ctx.createOscillator();
          const gain1 = ctx.createGain();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(740, now); // F#5
          gain1.gain.setValueAtTime(0.001, now);
          gain1.gain.exponentialRampToValueAtTime(vol, now + 0.02);
          gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc1.connect(gain1);
          gain1.connect(ctx.destination);
          osc1.start(now);
          osc1.stop(now + 0.13);

          // Second beep after short silence (at now + 0.19s)
          const t2 = now + 0.19;
          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(740, t2); // F#5
          gain2.gain.setValueAtTime(0.001, t2);
          gain2.gain.exponentialRampToValueAtTime(vol, t2 + 0.02);
          gain2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.14);
          osc2.connect(gain2);
          gain2.connect(ctx.destination);
          osc2.start(t2);
          osc2.stop(t2 + 0.15);
        } else {
          // Standard gentle chime (E5 and G#5)
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gainNode = ctx.createGain();

          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(659.25, now); // E5
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(830.61, now + 0.12); // G#5

          gainNode.gain.setValueAtTime(0.001, now);
          gainNode.gain.exponentialRampToValueAtTime(vol, now + 0.04);
          gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

          osc1.connect(gainNode);
          osc2.connect(gainNode);
          gainNode.connect(ctx.destination);

          osc1.start(now);
          osc1.stop(now + 0.25);
          osc2.start(now + 0.12);
          osc2.stop(now + 0.5);
        }
      } catch (err) {
        console.warn('[PostureGuard] Audio alert playback error:', err);
      }
    }

    async playCalibrationSuccessChime() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.audioContext) this.audioContext = new AudioCtx();
        if (this.audioContext.state === 'suspended') await this.audioContext.resume();

        const ctx = this.audioContext;
        await this.routeAudioOutput(ctx);

        const now = ctx.currentTime;
        const vol = (this.settings.alertVolume / 100) * 0.25;

        // Ascending major triad: C5 (523.25Hz), E5 (659.25Hz), G5 (783.99Hz)
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const startTime = now + (idx * 0.1);

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startTime);

          gain.gain.setValueAtTime(0.001, startTime);
          gain.gain.exponentialRampToValueAtTime(vol, startTime + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(startTime);
          osc.stop(startTime + 0.4);
        });
      } catch (err) {
        console.warn('[PostureGuard] Calibration chime error:', err);
      }
    }

    /* ==========================================================================
       DOM UI Template Injection
       ========================================================================== */

    injectUI() {
      if (document.getElementById('pgStartModal')) return;

      const container = document.createElement('div');
      container.id = 'maplePostureGuardRoot';
      container.innerHTML = `
        <!-- Start Monitoring Panel Modal -->
        <div class="pg-overlay" id="pgStartModal" role="dialog" aria-modal="true" aria-labelledby="pgModalTitle">
          <div class="pg-modal-clay">
            <div class="pg-modal-header">
              <div class="pg-modal-title-area">
                <div class="pg-modal-icon-badge">
                  <i class="ph-bold ph-user-focus"></i>
                </div>
                <div>
                  <h3 class="pg-modal-title" id="pgModalTitle">MAPLE PostureGuard</h3>
                  <div class="pg-modal-subtitle">Your Smart Study Posture Companion</div>
                  <div class="pg-tagline-badge">
                    <i class="ph-bold ph-sparkle"></i> Study Smarter. Sit Better.
                  </div>
                </div>
              </div>
              <button class="pg-close-btn" id="pgStartCloseBtn" type="button" aria-label="Close PostureGuard">
                <i class="ph-bold ph-x"></i>
              </button>
            </div>

            <div class="pg-privacy-notice">
              <i class="ph-fill ph-shield-check"></i>
              <div>
                <strong>Local & Private by Design:</strong>
                PostureGuard processes your camera feed locally in your browser for posture awareness. It does not record or upload your video.
              </div>
            </div>

            <!-- Hardware & Configuration Card -->
            <div class="pg-clay-card">
              <div class="pg-card-title">
                <i class="ph-bold ph-gear-six"></i> Device Setup
              </div>

              <div class="pg-control-row">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <label class="pg-label" for="pgCameraSelect" style="margin-bottom:0;">Camera Input</label>
                  <span class="pg-status-pill status-prompt" id="pgPermBadge">
                    <i class="ph-fill ph-shield-check"></i> Permission on Start
                  </span>
                </div>
                <select class="pg-select" id="pgCameraSelect" aria-label="Select camera device">
                  <option value="">Default Camera (Auto-detect)</option>
                </select>
              </div>

              <div class="pg-control-row">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <label class="pg-label" for="pgAudioOutputSelect" style="margin-bottom:0;">Audio Reminder Output</label>
                  <span style="font-size: 11px; color: var(--pg-text-muted);" id="pgAudioSupportText">
                    ${this.state.audioOutputSupported ? 'Supported' : 'System Default'}
                  </span>
                </div>
                <select class="pg-select" id="pgAudioOutputSelect" aria-label="Select audio output device">
                  <option value="">System Default Audio Output</option>
                </select>
              </div>

              <div class="pg-control-row" style="display: flex; align-items: center; justify-content: space-between; padding-top: 8px;">
                <span style="font-size: 13px; font-weight: 600;">Audio Alert Tone</span>
                <button class="pg-btn-clay pg-btn-secondary" id="pgTestAlertBtn" type="button" style="height: 34px; padding: 0 14px; font-size: 12px;">
                  <i class="ph-bold ph-speaker-high"></i> Test Sound
                </button>
              </div>
            </div>

            <!-- Modal Action Buttons -->
            <div class="pg-modal-actions">
              <button class="pg-btn-clay pg-btn-primary" id="pgStartMonitoringBtn" type="button">
                <i class="ph-bold ph-play"></i> Start Monitoring
              </button>
              <button class="pg-btn-clay pg-btn-secondary" id="pgOpenHistoryBtn" type="button">
                <i class="ph-bold ph-clock-counter-clockwise"></i> History
              </button>
              <button class="pg-btn-clay pg-btn-secondary" id="pgOpenSettingsBtn" type="button">
                <i class="ph-bold ph-sliders"></i> Settings
              </button>
            </div>
          </div>
        </div>

        <!-- Floating Monitoring Widget -->
        <aside class="pg-floating-widget pos-bottom-right" id="pgFloatingWidget" role="complementary" aria-label="PostureGuard active monitoring" hidden>
          <!-- Drag / Control Handle -->
          <div class="pg-widget-drag-handle" id="pgWidgetDragHandle">
            <div class="pg-widget-brand">
              <span class="postureguard-pulse-dot"></span>
              <span>PostureGuard</span>
            </div>
            <div class="pg-widget-tools">
              <button class="pg-tool-btn" id="pgWidgetRecalibrateBtn" type="button" title="Recalibrate upright baseline" aria-label="Recalibrate upright baseline">
                <i class="ph-bold ph-arrows-clockwise"></i>
              </button>
              <button class="pg-tool-btn" id="pgWidgetDockBtn" type="button" title="Cycle screen position" aria-label="Dock widget in next corner">
                <i class="ph-bold ph-corners-out"></i>
              </button>
              <button class="pg-tool-btn" id="pgWidgetMinBtn" type="button" title="Minimize widget" aria-label="Minimize monitoring widget">
                <i class="ph-bold ph-minus"></i>
              </button>
            </div>
          </div>

          <!-- Minimized Pill View -->
          <div class="pg-minimized-content" id="pgMinimizedView" style="display: none;">
            <span class="postureguard-pulse-dot"></span>
            <span>PostureGuard</span>
            <span style="font-size: 12px; color: var(--pg-text-muted);" id="pgMinTimer">00:00</span>
            <span class="pg-status-pill status-ready" id="pgMinScorePill" style="padding: 2px 8px; font-size: 10px;">--</span>
            <i class="ph-bold ph-caret-up" style="color: var(--pg-text-muted);"></i>
          </div>

          <!-- Widget Body Content -->
          <div class="pg-widget-body" id="pgWidgetBody">
            <!-- Camera Preview / Standby Window -->
            <div class="pg-camera-preview-container" id="pgCameraWindow">
              <video id="pgVideoEl" autoplay playsinline muted style="display: none;"></video>
              <canvas id="pgCanvasEl" style="display: none;"></canvas>
              <div class="pg-camera-standby-placeholder" id="pgStandbyPlaceholder">
                <i class="ph-bold ph-video-camera"></i>
                <span id="pgStandbyText">Camera Standby<br><small style="opacity: 0.8;">Local & Private Vision</small></span>
              </div>
            </div>

            <!-- Score Progress Bar -->
            <div class="pg-score-bar-container">
              <div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; margin-bottom: 4px;">
                <span>Posture Score</span>
                <span id="pgScoreText" style="color: var(--pg-primary);">-- / 100</span>
              </div>
              <div class="pg-score-bar-track">
                <div class="pg-score-bar-fill good" id="pgScoreBar" style="width: 100%;"></div>
              </div>
            </div>

            <!-- Metrics Grid -->
            <div class="pg-metrics-grid">
              <div class="pg-metric-box">
                <div class="pg-metric-label">Head Pitch</div>
                <div class="pg-metric-value" style="font-size: 12px; margin-top: 4px;" id="pgHeadPitchVal">Angle unavailable</div>
                <div class="pg-metric-subtext">Phase B model</div>
              </div>
              <div class="pg-metric-box">
                <div class="pg-metric-label">Slouch Events</div>
                <div class="pg-metric-value" id="pgSlouchCountVal">0</div>
                <div class="pg-metric-subtext">Sustained alerts</div>
              </div>
            </div>

            <!-- Status Message Strip -->
            <div class="pg-status-strip">
              <i class="ph-fill ph-check-circle" id="pgStatusIcon"></i>
              <div style="flex:1;">
                <div id="pgStatusMessage" style="font-weight: 700;" aria-live="polite">Standby & Calibrated</div>
                <div style="font-size: 10px; color: var(--pg-text-muted);" id="pgSessionTimerText">Session: 00:00:00</div>
              </div>
            </div>

            <!-- Audio Output & Device Strip (Phase D) -->
            <div class="pg-audio-indicator-strip" id="pgWidgetAudioStrip" title="Active audio alert output device">
              <i class="ph-bold ph-speaker-high"></i>
              <span id="pgWidgetAudioDeviceName">${this.state.selectedAudioDeviceLabel || 'System Default Audio Output'}</span>
            </div>

            <!-- Widget Controls -->
            <div class="pg-widget-controls">
              <button class="pg-widget-btn" id="pgPauseResumeBtn" type="button">
                <i class="ph-bold ph-pause"></i> <span>Pause</span>
              </button>
              <button class="pg-widget-btn" id="pgWidgetSettingsBtn" type="button">
                <i class="ph-bold ph-sliders"></i> <span>Settings</span>
              </button>
              <button class="pg-widget-btn btn-stop pg-btn-full" id="pgStopMonitoringBtn" type="button">
                <i class="ph-bold ph-stop"></i> <span>Stop Monitoring</span>
              </button>
            </div>
          </div>
        </aside>

        <!-- Settings Modal -->
        <div class="pg-overlay" id="pgSettingsModal" role="dialog" aria-modal="true" aria-labelledby="pgSettingsTitle" hidden>
          <div class="pg-modal-clay" style="max-width: 580px;">
            <div class="pg-modal-header">
              <div class="pg-modal-title-area">
                <div class="pg-modal-icon-badge">
                  <i class="ph-bold ph-sliders"></i>
                </div>
                <div>
                  <h3 class="pg-modal-title" id="pgSettingsTitle">PostureGuard Settings</h3>
                  <div class="pg-modal-subtitle">Customize monitoring, alerts, and ergonomics</div>
                </div>
              </div>
              <button class="pg-close-btn" id="pgSettingsCloseBtn" type="button" aria-label="Close Settings">
                <i class="ph-bold ph-x"></i>
              </button>
            </div>

            <!-- Tab Navigation -->
            <div class="pg-tabs" role="tablist">
              <button class="pg-tab-btn is-active" data-tab="monitoring" type="button">Monitoring</button>
              <button class="pg-tab-btn" data-tab="audio" type="button">Audio</button>
              <button class="pg-tab-btn" data-tab="display" type="button">Display</button>
              <button class="pg-tab-btn" data-tab="privacy" type="button">Privacy</button>
            </div>

            <!-- Tab Content: Monitoring -->
            <div class="pg-tab-pane" id="pgTabMonitoring">
              <div class="pg-clay-card">
                <div class="pg-control-row">
                  <label class="pg-label" for="pgSettingCamera">Camera Input Device</label>
                  <select class="pg-select" id="pgSettingCamera" aria-label="Select camera">
                    <option value="">Default Camera (Auto-detect)</option>
                  </select>
                </div>
                <div class="pg-control-row">
                  <label class="pg-label" for="pgSettingSensitivity">Sensitivity Threshold</label>
                  <select class="pg-select" id="pgSettingSensitivity">
                    <option value="low">Low (Fewer alerts, relaxed sitting)</option>
                    <option value="standard" selected>Standard (Balanced study posture)</option>
                    <option value="high">High (Strict ergonomic awareness)</option>
                  </select>
                </div>
                <div class="pg-control-row">
                  <label class="pg-label" for="pgSettingDuration">Sustained Slouch Duration</label>
                  <select class="pg-select" id="pgSettingDuration">
                    <option value="5">5 seconds (Quick check)</option>
                    <option value="10" selected>10 seconds (Recommended)</option>
                    <option value="15">15 seconds (Relaxed)</option>
                    <option value="30">30 seconds (Long-form study)</option>
                  </select>
                </div>
                <div class="pg-control-row" style="padding-top: 8px;">
                  <button class="pg-btn-clay pg-btn-secondary" id="pgRecalibrateBtn" type="button" style="width: 100%;">
                    <i class="ph-bold ph-arrows-clockwise"></i> Recalibrate Upright Baseline
                  </button>
                </div>
              </div>
            </div>

            <!-- Tab Content: Audio (Phase D) -->
            <div class="pg-tab-pane" id="pgTabAudio" style="display:none;">
              <div class="pg-clay-card">
                <div class="pg-control-row">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                    <label class="pg-label" for="pgSettingAudioOutput" style="margin-bottom:0;">Audio Output Device</label>
                    <span style="font-size: 11px; color: var(--pg-text-muted);" id="pgSettingAudioSupportText">
                      ${this.state.audioOutputSupported ? 'Browser Supported' : 'System Default Only'}
                    </span>
                  </div>
                  <select class="pg-select" id="pgSettingAudioOutput" aria-label="Select audio output device">
                    <option value="">System Default Audio Output</option>
                  </select>
                  ${this.state.selectAudioOutputSupported ? `
                  <button class="pg-btn-clay pg-btn-secondary" id="pgSettingSelectAudioBtn" type="button" style="margin-top: 8px; width: 100%; height: 34px; font-size: 12px;">
                    <i class="ph-bold ph-faders"></i> Choose Speaker / Headphones...
                  </button>
                  ` : ''}
                </div>

                <div class="pg-control-row">
                  <label class="pg-label" for="pgSettingAlertMethod">Alert Method</label>
                  <select class="pg-select" id="pgSettingAlertMethod">
                    <option value="beep" ${this.settings.alertMethod === 'beep' ? 'selected' : ''}>Gentle Beep (Chime)</option>
                    <option value="voice" ${this.settings.alertMethod === 'voice' ? 'selected' : ''}>Voice Reminder ("Please check your posture")</option>
                    <option value="silent" ${this.settings.alertMethod === 'silent' ? 'selected' : ''}>Silent (Visual indicator only)</option>
                  </select>
                </div>

                <div class="pg-control-row">
                  <label class="pg-label">Alert Volume (<span id="pgVolumeDisplay">${this.settings.alertVolume}%</span>)</label>
                  <div class="pg-range-wrap">
                    <i class="ph-bold ph-speaker-low" style="color:var(--pg-text-muted);"></i>
                    <input type="range" class="pg-range-input" id="pgSettingVolume" min="0" max="100" value="${this.settings.alertVolume}">
                    <i class="ph-bold ph-speaker-high" style="color:var(--pg-text-muted);"></i>
                  </div>
                </div>

                <div class="pg-control-row">
                  <label class="pg-label" for="pgSettingCooldown">Notification Cooldown</label>
                  <select class="pg-select" id="pgSettingCooldown">
                    <option value="15" ${this.settings.alertCooldown === 15 ? 'selected' : ''}>15 seconds (Frequent checks)</option>
                    <option value="30" ${this.settings.alertCooldown === 30 ? 'selected' : ''}>30 seconds</option>
                    <option value="60" ${this.settings.alertCooldown === 60 ? 'selected' : ''}>60 seconds (Default)</option>
                    <option value="120" ${this.settings.alertCooldown === 120 ? 'selected' : ''}>2 minutes</option>
                  </select>
                </div>

                <div class="pg-control-row" style="padding-top: 8px;">
                  <button class="pg-btn-clay pg-btn-secondary" id="pgSettingTestAlertBtn" type="button" style="width: 100%;">
                    <i class="ph-bold ph-speaker-high"></i> Test Sound / Notification
                  </button>
                </div>
              </div>
            </div>

            <!-- Tab Content: Display -->
            <div class="pg-tab-pane" id="pgTabDisplay" style="display:none;">
              <div class="pg-clay-card">
                <div class="pg-control-row">
                  <label class="pg-switch-label">
                    <div>
                      <div style="font-weight: 700; font-size: 13px;">Show Camera Preview</div>
                      <div style="font-size: 11px; color: var(--pg-text-muted);">Display camera feed inside widget</div>
                    </div>
                    <div class="pg-switch">
                      <input type="checkbox" id="pgSettingPreview" checked>
                      <span class="pg-switch-slider"></span>
                    </div>
                  </label>
                </div>
                <div class="pg-control-row">
                  <label class="pg-switch-label">
                    <div>
                      <div style="font-weight: 700; font-size: 13px;">Compact Widget Mode</div>
                      <div style="font-size: 11px; color: var(--pg-text-muted);">Hide preview window by default</div>
                    </div>
                    <div class="pg-switch">
                      <input type="checkbox" id="pgSettingCompact">
                      <span class="pg-switch-slider"></span>
                    </div>
                  </label>
                </div>
                <div class="pg-control-row">
                  <label class="pg-switch-label">
                    <div>
                      <div style="font-weight: 700; font-size: 13px;">Landmark Overlay</div>
                      <div style="font-size: 11px; color: var(--pg-text-muted);">Show subtle posture tracking lines</div>
                    </div>
                    <div class="pg-switch">
                      <input type="checkbox" id="pgSettingLandmarks" checked>
                      <span class="pg-switch-slider"></span>
                    </div>
                  </label>
                </div>
                <div class="pg-control-row">
                  <label class="pg-switch-label">
                    <div>
                      <div style="font-weight: 700; font-size: 13px;">Reduced Motion Support</div>
                      <div style="font-size: 11px; color: var(--pg-text-muted);">Disable animated pulses and transitions</div>
                    </div>
                    <div class="pg-switch">
                      <input type="checkbox" id="pgSettingReducedMotion">
                      <span class="pg-switch-slider"></span>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <!-- Tab Content: Privacy -->
            <div class="pg-tab-pane" id="pgTabPrivacy" style="display:none;">
              <div class="pg-clay-card">
                <div class="pg-control-row" style="margin-bottom: 16px;">
                  <span class="pg-status-pill status-ready" style="padding: 6px 12px; font-size: 12px;">
                    <i class="ph-fill ph-check-circle"></i> 100% Local On-Device Vision
                  </span>
                  <p style="font-size: 12px; color: var(--pg-text-muted); margin-top: 8px; line-height: 1.5;">
                    PostureGuard processes your camera feed locally for posture awareness. It does not record or upload your video.
                  </p>
                </div>
                <div class="pg-control-row">
                  <label class="pg-switch-label">
                    <div>
                      <div style="font-weight: 700; font-size: 13px;">Store Session History</div>
                      <div style="font-size: 11px; color: var(--pg-text-muted);">Save anonymous session scores locally</div>
                    </div>
                    <div class="pg-switch">
                      <input type="checkbox" id="pgSettingStoreHistory" checked>
                      <span class="pg-switch-slider"></span>
                    </div>
                  </label>
                </div>
                <div class="pg-control-row" style="padding-top: 12px; border-top: 1px solid var(--pg-clay-border); display: flex; gap: 10px;">
                  <button class="pg-btn-clay pg-btn-secondary" id="pgSettingStopCameraBtn" type="button" style="color: var(--pg-danger); flex: 1;">
                    <i class="ph-bold ph-video-camera-slash"></i> Stop Camera Access
                  </button>
                  <button class="pg-btn-clay pg-btn-secondary" id="pgClearHistoryBtn" type="button" style="color: var(--pg-danger); flex: 1;">
                    <i class="ph-bold ph-trash"></i> Clear Saved History
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- History Dashboard Modal -->
        <div class="pg-overlay" id="pgHistoryModal" role="dialog" aria-modal="true" aria-labelledby="pgHistoryTitle" hidden>
          <div class="pg-modal-clay" style="max-width: 620px;">
            <div class="pg-modal-header">
              <div class="pg-modal-title-area">
                <div class="pg-modal-icon-badge">
                  <i class="ph-bold ph-clock-counter-clockwise"></i>
                </div>
                <div>
                  <h3 class="pg-modal-title" id="pgHistoryTitle">Posture Sessions</h3>
                  <div class="pg-modal-subtitle">Your personal study posture history & trends</div>
                </div>
              </div>
              <button class="pg-close-btn" id="pgHistoryCloseBtn" type="button" aria-label="Close History">
                <i class="ph-bold ph-x"></i>
              </button>
            </div>

            <!-- History Toolbar -->
            <div class="pg-history-toolbar" id="pgHistoryToolbar">
              <div class="pg-history-summary-text" id="pgHistorySummaryText">
                <i class="ph-bold ph-chart-line-up"></i>
                <span>Loading sessions...</span>
              </div>
              <div class="pg-history-toolbar-actions">
                <button class="pg-btn-clay pg-btn-secondary" id="pgExportHistoryBtn" type="button" style="height: 32px; padding: 0 12px; font-size: 11px;">
                  <i class="ph-bold ph-download-simple"></i> Export CSV
                </button>
                <button class="pg-btn-clay pg-btn-secondary" id="pgModalClearHistoryBtn" type="button" style="height: 32px; padding: 0 12px; font-size: 11px; color: var(--pg-danger);">
                  <i class="ph-bold ph-trash"></i> Clear
                </button>
              </div>
            <div class="pg-history-list" id="pgHistoryList">
              <!-- Dynamically populated or empty state -->
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(container);
      this.attachEventListeners();
    }

    /* ==========================================================================
       Event Listeners
       ========================================================================== */

    attachEventListeners() {
      // Header button
      const navBtn = document.getElementById('postureGuardNavBtn');
      if (navBtn) {
        navBtn.addEventListener('click', () => {
          if (this.state.status === 'monitoring' || this.state.status === 'paused') {
            this.expandWidget();
          } else {
            this.openStartModal();
          }
        });
      }

      // Start Modal close
      document.getElementById('pgStartCloseBtn')?.addEventListener('click', () => this.closeStartModal());
      document.getElementById('pgStartModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'pgStartModal') this.closeStartModal();
      });

      // Start Monitoring trigger
      document.getElementById('pgStartMonitoringBtn')?.addEventListener('click', () => this.startMonitoring());

      // Audio Output device change handlers (synchronized)
      document.getElementById('pgAudioOutputSelect')?.addEventListener('change', (e) => {
        this.settings.audioOutput = e.target.value;
        const settingAudio = document.getElementById('pgSettingAudioOutput');
        if (settingAudio) settingAudio.value = e.target.value;
        this.updateAudioDeviceLabels();
        this.saveSettings();
      });

      document.getElementById('pgSettingAudioOutput')?.addEventListener('change', (e) => {
        this.settings.audioOutput = e.target.value;
        const startAudio = document.getElementById('pgAudioOutputSelect');
        if (startAudio) startAudio.value = e.target.value;
        this.updateAudioDeviceLabels();
        this.saveSettings();
      });

      // System Audio Output Picker button (selectAudioOutput)
      document.getElementById('pgSettingSelectAudioBtn')?.addEventListener('click', () => {
        this.requestAudioOutputSelection();
      });

      // Test Alert Sound buttons
      document.getElementById('pgTestAlertBtn')?.addEventListener('click', () => this.playTestAlert());
      document.getElementById('pgSettingTestAlertBtn')?.addEventListener('click', () => this.playTestAlert());

      // Open Settings Modal
      document.getElementById('pgOpenSettingsBtn')?.addEventListener('click', () => this.openSettingsModal());
      document.getElementById('pgWidgetSettingsBtn')?.addEventListener('click', () => this.openSettingsModal());
      document.getElementById('pgSettingsCloseBtn')?.addEventListener('click', () => this.closeSettingsModal());
      document.getElementById('pgSettingsModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'pgSettingsModal') this.closeSettingsModal();
      });

      // Settings Tabs
      document.querySelectorAll('.pg-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.pg-tab-btn').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          const tab = btn.dataset.tab;
          document.getElementById('pgTabMonitoring').style.display = tab === 'monitoring' ? 'block' : 'none';
          document.getElementById('pgTabAudio').style.display = tab === 'audio' ? 'block' : 'none';
          document.getElementById('pgTabDisplay').style.display = tab === 'display' ? 'block' : 'none';
          document.getElementById('pgTabPrivacy').style.display = tab === 'privacy' ? 'block' : 'none';
        });
      });

      // Settings volume slider display
      const volInput = document.getElementById('pgSettingVolume');
      const volDisplay = document.getElementById('pgVolumeDisplay');
      if (volInput && volDisplay) {
        volInput.addEventListener('input', () => {
          volDisplay.textContent = `${volInput.value}%`;
          this.settings.alertVolume = parseInt(volInput.value, 10);
          this.saveSettings();
        });
      }

      // Settings input handlers
      document.getElementById('pgSettingSensitivity')?.addEventListener('change', (e) => {
        this.settings.sensitivity = e.target.value;
        this.saveSettings();
      });
      document.getElementById('pgSettingDuration')?.addEventListener('change', (e) => {
        this.settings.detectionDuration = parseInt(e.target.value, 10);
        this.saveSettings();
      });
      document.getElementById('pgSettingAlertMethod')?.addEventListener('change', (e) => {
        this.settings.alertMethod = e.target.value;
        this.saveSettings();
      });
      document.getElementById('pgSettingCooldown')?.addEventListener('change', (e) => {
        this.settings.alertCooldown = parseInt(e.target.value, 10);
        this.saveSettings();
      });
      document.getElementById('pgSettingPreview')?.addEventListener('change', (e) => {
        this.settings.showPreview = e.target.checked;
        const win = document.getElementById('pgCameraWindow');
        if (win) win.style.display = e.target.checked ? 'flex' : 'none';
        this.saveSettings();
      });
      document.getElementById('pgSettingCompact')?.addEventListener('change', (e) => {
        this.settings.widgetCompact = e.target.checked;
        this.saveSettings();
      });
      document.getElementById('pgSettingLandmarks')?.addEventListener('change', (e) => {
        this.settings.showLandmarks = e.target.checked;
        this.saveSettings();
      });
      document.getElementById('pgSettingStoreHistory')?.addEventListener('change', (e) => {
        this.settings.storeHistory = e.target.checked;
        this.saveSettings();
      });
      document.getElementById('pgClearHistoryBtn')?.addEventListener('click', () => this.clearHistory());

      // Settings Camera selector — syncs with Start Modal and switches live stream
      document.getElementById('pgSettingCamera')?.addEventListener('change', (e) => {
        this.settings.camera = e.target.value;
        this.state.selectedCameraId = e.target.value;
        const startCam = document.getElementById('pgCameraSelect');
        if (startCam) startCam.value = e.target.value;
        this.saveSettings();
        // If currently monitoring, hot-switch the camera
        if (this.state.status === 'monitoring' || this.state.status === 'calibrating') {
          this.switchCamera(e.target.value);
        }
      });

      // Reduced Motion toggle
      document.getElementById('pgSettingReducedMotion')?.addEventListener('change', (e) => {
        this.settings.reducedMotion = e.target.checked;
        this.saveSettings();
      });

      // Stop Camera Access button (Privacy tab)
      document.getElementById('pgSettingStopCameraBtn')?.addEventListener('click', () => {
        this.stopMonitoring();
        this.closeSettingsModal();
      });

      // History Modal: Export CSV
      document.getElementById('pgExportHistoryBtn')?.addEventListener('click', () => this.exportHistoryCSV());

      // History Modal: Clear History
      document.getElementById('pgModalClearHistoryBtn')?.addEventListener('click', () => this.clearHistory());

      // Open History Modal
      document.getElementById('pgOpenHistoryBtn')?.addEventListener('click', () => this.openHistoryModal());
      document.getElementById('pgHistoryCloseBtn')?.addEventListener('click', () => this.closeHistoryModal());
      document.getElementById('pgHistoryModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'pgHistoryModal') this.closeHistoryModal();
      });

      // Recalibrate buttons (Settings and Widget)
      document.getElementById('pgRecalibrateBtn')?.addEventListener('click', () => this.recalibrate());
      document.getElementById('pgWidgetRecalibrateBtn')?.addEventListener('click', () => this.recalibrate());

      // Floating Widget Controls
      document.getElementById('pgPauseResumeBtn')?.addEventListener('click', () => this.togglePauseResume());
      document.getElementById('pgStopMonitoringBtn')?.addEventListener('click', () => this.stopMonitoring());
      document.getElementById('pgWidgetMinBtn')?.addEventListener('click', () => this.minimizeWidget());
      document.getElementById('pgMinimizedView')?.addEventListener('click', () => this.expandWidget());
      document.getElementById('pgWidgetDockBtn')?.addEventListener('click', () => this.cycleDockPosition());

      // Make widget draggable on desktop
      this.initDraggable();
    }

    /* ==========================================================================
       Modal Open, Close & Focus Trapping (Phase F Accessibility)
       ========================================================================== */

    openStartModal() {
      this.openModal('pgStartModal');
    }

    closeStartModal() {
      this.closeModal('pgStartModal');
    }

    openSettingsModal() {
      this.syncSettingsToUI();
      this.openModal('pgSettingsModal');
    }

    syncSettingsToUI() {
      const sens = document.getElementById('pgSettingSensitivity');
      if (sens && this.settings.sensitivity) sens.value = this.settings.sensitivity;

      const dur = document.getElementById('pgSettingDuration');
      if (dur && this.settings.detectionDuration) dur.value = String(this.settings.detectionDuration);

      const cam = document.getElementById('pgSettingCamera');
      if (cam && this.settings.camera) cam.value = this.settings.camera;

      const alertM = document.getElementById('pgSettingAlertMethod');
      if (alertM && this.settings.alertMethod) alertM.value = this.settings.alertMethod;

      const vol = document.getElementById('pgSettingVolume');
      const volDisp = document.getElementById('pgVolumeDisplay');
      if (vol) {
        vol.value = this.settings.alertVolume !== undefined ? this.settings.alertVolume : 80;
        if (volDisp) volDisp.textContent = `${vol.value}%`;
      }

      const cooldown = document.getElementById('pgSettingCooldown');
      if (cooldown && this.settings.alertCooldown) cooldown.value = String(this.settings.alertCooldown);

      const preview = document.getElementById('pgSettingPreview');
      if (preview) preview.checked = this.settings.showPreview !== false;

      const compact = document.getElementById('pgSettingCompact');
      if (compact) compact.checked = !!this.settings.widgetCompact;

      const landmarks = document.getElementById('pgSettingLandmarks');
      if (landmarks) landmarks.checked = this.settings.showLandmarks !== false;

      const redMot = document.getElementById('pgSettingReducedMotion');
      if (redMot) redMot.checked = !!this.settings.reducedMotion;

      const storeHist = document.getElementById('pgSettingStoreHistory');
      if (storeHist) storeHist.checked = this.settings.storeHistory !== false;

      const audioOut = document.getElementById('pgSettingAudioOutput');
      if (audioOut && this.settings.audioOutput) audioOut.value = this.settings.audioOutput;
    }

    closeSettingsModal() {
      this.closeModal('pgSettingsModal');
    }

    openHistoryModal() {
      this.renderHistoryList();
      this.openModal('pgHistoryModal');
    }

    closeHistoryModal() {
      this.closeModal('pgHistoryModal');
    }

    openModal(modalId) {
      const modal = document.getElementById(modalId);
      if (!modal) return;
      this.previouslyFocusedElement = document.activeElement;
      modal.hidden = false;
      requestAnimationFrame(() => {
        modal.classList.add('is-open');
        const focusable = modal.querySelector('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (focusable) {
          focusable.focus();
        }
      });
    }

    closeModal(modalId) {
      const modal = document.getElementById(modalId);
      if (!modal) return;
      modal.classList.remove('is-open');
      setTimeout(() => {
        modal.hidden = true;
        if (this.previouslyFocusedElement && typeof this.previouslyFocusedElement.focus === 'function') {
          try { this.previouslyFocusedElement.focus(); } catch (_) {}
          this.previouslyFocusedElement = null;
        }
      }, 250);
    }

    handleTabKey(e) {
      const activeModal = document.querySelector('.pg-overlay.is-open');
      if (!activeModal) return;

      const focusables = Array.from(activeModal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter(el => el.offsetParent !== null || (el.getClientRects && el.getClientRects().length > 0));

      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }

      const firstElement = focusables[0];
      const lastElement = focusables[focusables.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstElement || !activeModal.contains(document.activeElement)) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement || !activeModal.contains(document.activeElement)) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    }

    /* ==========================================================================
       Monitoring Lifecycle & Computer Vision (Phase B)
       ========================================================================== */

    async startMonitoring() {
      this.closeStartModal();

      // Read selected devices
      const camSelect = document.getElementById('pgCameraSelect');
      const audioSelect = document.getElementById('pgAudioOutputSelect');
      if (camSelect && camSelect.value) {
        this.state.selectedCameraId = camSelect.value;
        this.settings.camera = camSelect.value;
      } else if (this.settings.camera) {
        this.state.selectedCameraId = this.settings.camera;
      }

      if (audioSelect && audioSelect.value) {
        this.state.selectedAudioId = audioSelect.value;
        this.settings.audioOutput = audioSelect.value;
        this.saveSettings();
        this.updateAudioDeviceLabels();
      }

      this.state.status = 'calibrating';
      this.state.sessionStartTime = Date.now();
      this.state.sessionDuration = 0;
      this.state.slouchCount = 0;
      this.state.smoothedScore = null;
      this.state.scoreHistory = [];
      this.state.sustainedSlouchStart = null;
      this.state.lastAlertTime = 0;
      this.state.isUserRecognized = false;
      this.state.categoryTimes = { good: 0, suggested: 0, check: 0, absent: 0 };
      this.state.scoreSamples = [];

      // Show Floating Widget
      const widget = document.getElementById('pgFloatingWidget');
      if (widget) {
        widget.hidden = false;
        widget.style.opacity = '1';
        this.expandWidget();
      }

      // Update Nav Button Active Indicator
      const navBtn = document.getElementById('postureGuardNavBtn');
      if (navBtn) {
        navBtn.classList.add('is-active');
        if (!navBtn.querySelector('.postureguard-pulse-dot')) {
          const dot = document.createElement('span');
          dot.className = 'postureguard-pulse-dot';
          navBtn.appendChild(dot);
        }
      }

      // Start Session Timer & Analytics Tracker
      if (this.state.timerInterval) clearInterval(this.state.timerInterval);
      this.state.timerInterval = setInterval(() => {
        if (this.state.status === 'monitoring' || this.state.status === 'calibrating') {
          this.state.sessionDuration++;
          this.updateSessionTimerUI();

          if (this.state.status === 'monitoring') {
            if (!this.state.isUserRecognized) {
              this.state.categoryTimes.absent++;
            } else if (this.state.currentScore >= 85) {
              this.state.categoryTimes.good++;
            } else if (this.state.currentScore >= 65) {
              this.state.categoryTimes.suggested++;
            } else if (this.state.currentScore !== null) {
              this.state.categoryTimes.check++;
            }

            // Record trajectory point every 5 seconds
            if (this.state.sessionDuration % 5 === 0) {
              this.state.scoreSamples.push(this.state.isUserRecognized ? this.state.currentScore : null);
            }
          }
        }
      }, 1000);

      try {
        // 1. Initialize Webcam Stream
        this.updateStatusStrip('Requesting camera...', 'ph-bold ph-video-camera');
        await this.startWebcamStream();

        // 2. Initialize MediaPipe Pose Model
        this.updateStatusStrip('Loading Pose Vision...', 'ph-bold ph-spinner');
        await this.initMediaPipe();

        // 3. Start Throttled Inference Loop
        this.startInferenceLoop();

        // 4. Begin Personal Baseline Calibration
        this.startCalibrationCountdown();
      } catch (err) {
        console.error('[PostureGuard] Error launching session:', err);
      }
    }

    async startWebcamStream() {
      const video = document.getElementById('pgVideoEl');
      const standby = document.getElementById('pgStandbyPlaceholder');
      const canvas = document.getElementById('pgCanvasEl');

      const constraints = {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 15, max: 30 }
        },
        audio: false
      };

      if (this.state.selectedCameraId) {
        constraints.video.deviceId = { exact: this.state.selectedCameraId };
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        this.state.mediaStream = stream;
        this.state.cameraPermissionStatus = 'granted';

        if (video) {
          video.srcObject = stream;
          video.style.display = 'block';
          await video.play();
        }
        if (standby) standby.style.display = 'none';
        if (canvas) canvas.style.display = 'block';

        return stream;
      } catch (err) {
        this.state.cameraPermissionStatus = 'denied';
        this.handleCameraError(err);
        throw err;
      }
    }

    async switchCamera(deviceId) {
      // Hot-swap camera without restarting the monitoring session
      try {
        // Stop existing tracks
        if (this.state.mediaStream) {
          this.state.mediaStream.getTracks().forEach(t => t.stop());
        }

        this.state.selectedCameraId = deviceId;

        const video = document.getElementById('pgVideoEl');
        const constraints = {
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 15, max: 30 }
          },
          audio: false
        };
        if (deviceId) {
          constraints.video.deviceId = { exact: deviceId };
        }

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        this.state.mediaStream = stream;

        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        this.updateStatusStrip('Camera Switched', 'ph-bold ph-camera-rotate');
        setTimeout(() => {
          if (this.state.status === 'monitoring') {
            this.updateStatusStrip('Monitoring Active', 'ph-fill ph-check-circle');
          }
        }, 2000);
      } catch (err) {
        console.error('[PostureGuard] Camera switch failed:', err);
        this.handleCameraError(err);
      }
    }

    handleCameraError(err) {
      const standby = document.getElementById('pgStandbyPlaceholder');
      const standbyText = document.getElementById('pgStandbyText');
      if (standby) standby.style.display = 'flex';

      let msg = 'Camera access denied.<br><small style="opacity:0.8;">Please allow camera permission in browser settings.</small>';
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No camera device detected.<br><small style="opacity:0.8;">Please connect a webcam.</small>';
      } else if (err.name === 'NotReadableError') {
        msg = 'Camera is currently in use.<br><small style="opacity:0.8;">Please close other apps using the camera.</small>';
      }

      if (standbyText) standbyText.innerHTML = msg;
      this.updateStatusStrip('Camera unavailable', 'ph-bold ph-warning');
    }

    async loadMediaPipeScript() {
      if (typeof window.Pose !== 'undefined') return;

      return new Promise((resolve, reject) => {
        const existing = document.querySelector('script[src*="mediapipe/pose"]');
        if (existing) {
          existing.addEventListener('load', () => resolve());
          existing.addEventListener('error', () => reject(new Error('Failed to load MediaPipe Pose')));
          return;
        }

        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js';
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load MediaPipe Pose script'));
        document.head.appendChild(script);
      });
    }

    async initMediaPipe() {
      if (this.state.poseModel) return this.state.poseModel;
      if (this.state.isModelLoading) return null;

      this.state.isModelLoading = true;

      try {
        if (typeof window.Pose === 'undefined') {
          await this.loadMediaPipeScript();
        }

        if (typeof window.Pose === 'undefined') {
          throw new Error('window.Pose is not available');
        }

        const pose = new window.Pose({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
        });

        pose.setOptions({
          modelComplexity: 0, // 0: ultra-fast and lightweight for study sessions
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });

        pose.onResults((results) => this.onPoseResults(results));

        this.state.poseModel = pose;
        this.state.modelReady = true;
        this.state.isModelLoading = false;
        return pose;
      } catch (err) {
        console.error('[PostureGuard] MediaPipe init error:', err);
        this.state.isModelLoading = false;
        this.updateStatusStrip('Vision engine offline', 'ph-bold ph-warning');
        throw err;
      }
    }

    startCalibrationCountdown(isRecalibration = false) {
      this.state.status = 'calibrating';
      this.state.calibrationSamples = [];
      this.state.calibrationSecondsLeft = 3;

      const cameraWindow = document.getElementById('pgCameraWindow');
      if (!cameraWindow) return;

      let overlay = document.getElementById('pgCalibrationOverlay');
      if (overlay) overlay.remove();

      overlay = document.createElement('div');
      overlay.className = 'pg-calibration-overlay';
      overlay.id = 'pgCalibrationOverlay';
      overlay.innerHTML = `
        <div class="pg-countdown-number" id="pgCountdownNum">3</div>
        <div class="pg-calibration-text" id="pgCountdownText">
          ${isRecalibration ? 'Sit comfortably upright to recalibrate' : 'Sit comfortably upright in your natural study position'}
        </div>
      `;
      cameraWindow.appendChild(overlay);

      this.updateStatusStrip('Calibrating Upright Baseline...', 'ph-bold ph-arrows-clockwise');

      if (this.state.calibrationInterval) clearInterval(this.state.calibrationInterval);

      this.state.calibrationInterval = setInterval(() => {
        this.state.calibrationSecondsLeft--;

        const numEl = document.getElementById('pgCountdownNum');
        const textEl = document.getElementById('pgCountdownText');

        if (this.state.calibrationSecondsLeft > 0) {
          if (numEl) numEl.textContent = this.state.calibrationSecondsLeft;
        } else {
          clearInterval(this.state.calibrationInterval);
          this.state.calibrationInterval = null;
          this.finalizeCalibration();
        }
      }, 1000);
    }

    recordCalibrationSample({ nose, leftEar, rightEar, leftShoulder, rightShoulder }) {
      const earMidY = (leftEar.y + rightEar.y) / 2;
      const shoulderMidY = (leftShoulder.y + rightShoulder.y) / 2;
      const shoulderMidX = (leftShoulder.x + rightShoulder.x) / 2;
      const shoulderWidth = Math.hypot(rightShoulder.x - leftShoulder.x, rightShoulder.y - leftShoulder.y);
      const shoulderAngle = Math.atan2(rightShoulder.y - leftShoulder.y, rightShoulder.x - leftShoulder.x) * 180 / Math.PI;
      const noseToEarY = nose.y - earMidY;

      this.state.calibrationSamples.push({
        noseY: nose.y,
        earMidY,
        shoulderMidY,
        shoulderMidX,
        shoulderWidth,
        shoulderAngle,
        noseToEarY
      });
    }

    finalizeCalibration() {
      const overlay = document.getElementById('pgCalibrationOverlay');
      const numEl = document.getElementById('pgCountdownNum');
      const textEl = document.getElementById('pgCountdownText');

      if (this.state.calibrationSamples.length < 2) {
        if (numEl) numEl.textContent = '!';
        if (textEl) textEl.textContent = 'Position not detected. Please ensure your head & shoulders are visible.';
        setTimeout(() => {
          this.startCalibrationCountdown();
        }, 1500);
        return;
      }

      const n = this.state.calibrationSamples.length;
      const avg = (fn) => this.state.calibrationSamples.reduce((sum, s) => sum + fn(s), 0) / n;

      this.state.baseline = {
        noseY: avg(s => s.noseY),
        earMidY: avg(s => s.earMidY),
        shoulderMidY: avg(s => s.shoulderMidY),
        shoulderMidX: avg(s => s.shoulderMidX),
        shoulderWidth: avg(s => s.shoulderWidth),
        shoulderAngle: avg(s => s.shoulderAngle),
        noseToEarY: avg(s => s.noseToEarY)
      };

      this.state.isCalibrated = true;
      this.state.status = 'monitoring';

      if (numEl) {
        numEl.innerHTML = '<i class="ph-bold ph-check" style="font-size:36px; color:var(--pg-primary);"></i>';
      }
      if (textEl) textEl.textContent = 'Calibrated! Monitoring active.';

      this.playCalibrationSuccessChime();

      setTimeout(() => {
        if (overlay) {
          overlay.style.opacity = '0';
          setTimeout(() => overlay.remove(), 280);
        }
        this.updateStatusStrip('Monitoring Active — Good Posture', 'ph-fill ph-check-circle');
      }, 800);
    }

    recalibrate() {
      this.closeSettingsModal();
      if (this.state.status === 'monitoring' || this.state.status === 'paused') {
        this.expandWidget();
        this.startCalibrationCountdown(true);
      }
    }

    startInferenceLoop() {
      if (this.state.inferenceInterval) clearInterval(this.state.inferenceInterval);

      const video = document.getElementById('pgVideoEl');
      if (!video) return;

      // Throttled frame processing at ~10 FPS (100ms)
      this.state.inferenceInterval = setInterval(async () => {
        if (this.state.status !== 'monitoring' && this.state.status !== 'calibrating') return;
        if (this.state.isProcessingFrame) return;
        if (!this.state.poseModel || !this.state.mediaStream) return;
        if (video.readyState < 2) return;

        this.state.isProcessingFrame = true;
        try {
          await this.state.poseModel.send({ image: video });
        } catch (_) {
          // Ignore transient frame skips
        } finally {
          this.state.isProcessingFrame = false;
        }
      }, 100);
    }

    onPoseResults(results) {
      const landmarks = results.poseLandmarks;
      const canvas = document.getElementById('pgCanvasEl');
      const video = document.getElementById('pgVideoEl');

      if (canvas && video && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
      }

      // Verify human presence with required face & shoulder landmarks
      if (!landmarks || landmarks.length < 13) {
        this.handleUserNotRecognized();
        if (canvas) this.clearCanvas(canvas);
        return;
      }

      const nose = landmarks[0];
      const leftEar = landmarks[7];
      const rightEar = landmarks[8];
      const leftShoulder = landmarks[11];
      const rightShoulder = landmarks[12];

      // Strict human recognition: Face AND both shoulders must be clearly detected in view
      const minConf = 0.45;
      const shouldersVis = (leftShoulder.visibility || 1) >= minConf && (rightShoulder.visibility || 1) >= minConf;
      const faceVis = (nose.visibility || 1) >= minConf || ((leftEar.visibility || 1) >= minConf && (rightEar.visibility || 1) >= minConf);
      
      // Anthropometric checks for genuine human study posture:
      // 1. Shoulders must be below the nose
      const isNaturalAnatomy = leftShoulder.y > nose.y && rightShoulder.y > nose.y;
      // 2. Shoulder span should be anatomically realistic
      const shoulderSpan = Math.hypot(rightShoulder.x - leftShoulder.x, rightShoulder.y - leftShoulder.y);
      const isRealisticSpan = shoulderSpan >= 0.08 && shoulderSpan <= 0.95;
      // 3. Vertical distance from head to shoulders should match human proportions
      const headToShoulderDist = ((leftShoulder.y + rightShoulder.y) / 2) - nose.y;
      const isRealisticProportion = headToShoulderDist >= 0.04 && headToShoulderDist <= 0.65;

      if (!shouldersVis || !faceVis || !isNaturalAnatomy || !isRealisticSpan || !isRealisticProportion) {
        this.handleUserNotRecognized();
        if (canvas) this.clearCanvas(canvas);
        return;
      }

      // User positively recognized: hide unrecognized overlay
      this.hideUserNotRecognizedOverlay();

      if (this.settings.showLandmarks && canvas) {
        this.drawLandmarksOverlay(canvas, { nose, leftEar, rightEar, leftShoulder, rightShoulder });
      } else if (canvas) {
        this.clearCanvas(canvas);
      }

      if (this.state.status === 'calibrating') {
        this.recordCalibrationSample({ nose, leftEar, rightEar, leftShoulder, rightShoulder });
        return;
      }

      if (this.state.status === 'monitoring' && this.state.isCalibrated) {
        this.evaluatePosture({ nose, leftEar, rightEar, leftShoulder, rightShoulder });
      }
    }

    evaluatePosture({ nose, leftEar, rightEar, leftShoulder, rightShoulder }) {
      if (!this.state.baseline || !this.state.isCalibrated) return;

      const earMidY = (leftEar.y + rightEar.y) / 2;
      const shoulderMidY = (leftShoulder.y + rightShoulder.y) / 2;
      const currentWidth = Math.hypot(rightShoulder.x - leftShoulder.x, rightShoulder.y - leftShoulder.y);
      const currentAngle = Math.atan2(rightShoulder.y - leftShoulder.y, rightShoulder.x - leftShoulder.x) * 180 / Math.PI;
      const currentNoseToEarY = nose.y - earMidY;

      // 1. Head Pitch: estimated degrees from calibrated baseline
      const pitchDiff = (currentNoseToEarY - this.state.baseline.noseToEarY) * 200;
      const headPitchDeg = Math.round(pitchDiff);

      // 2. Shoulder Slump (vertical drop)
      const slumpDiff = (shoulderMidY - this.state.baseline.shoulderMidY);

      // 3. Forward Lean (distance proxy via shoulder width expansion)
      const leanRatio = currentWidth / this.state.baseline.shoulderWidth;
      const leanDiff = Math.max(0, leanRatio - 1.0);

      // 4. Shoulder Tilt / Asymmetry
      const tiltDiff = Math.abs(currentAngle - this.state.baseline.shoulderAngle);

      // Sensitivity multiplier from settings
      let sensMult = 1.0;
      if (this.settings.sensitivity === 'low') sensMult = 1.35;
      else if (this.settings.sensitivity === 'high') sensMult = 0.75;

      // Penalties
      const pitchPenalty = Math.max(0, (Math.abs(headPitchDeg) - (7 * sensMult))) * 2.2;
      const slumpPenalty = Math.max(0, (slumpDiff - (0.025 * sensMult))) * 450;
      const leanPenalty = Math.max(0, (leanDiff - (0.07 * sensMult))) * 180;
      const tiltPenalty = Math.max(0, (tiltDiff - (4.0 * sensMult))) * 2.0;

      const totalPenalty = pitchPenalty + slumpPenalty + leanPenalty + tiltPenalty;
      const rawScore = Math.max(0, Math.min(100, Math.round(100 - totalPenalty)));

      // Exponential Moving Average smoothing
      this.state.smoothedScore = this.state.smoothedScore === null
        ? rawScore
        : Math.round(0.25 * rawScore + 0.75 * this.state.smoothedScore);

      const score = this.state.smoothedScore;
      this.state.currentScore = score;
      this.state.headPitch = headPitchDeg;

      if (this.state.scoreHistory) {
        this.state.scoreHistory.push(score);
        if (this.state.scoreHistory.length > 300) this.state.scoreHistory.shift();
      }

      this.updateMetricsUI(score, headPitchDeg, { slumpDiff, leanRatio, tiltDiff });
      this.handleSustainedSlouch(score, headPitchDeg, slumpDiff, leanDiff);
    }

    updateMetricsUI(score, headPitchDeg, details) {
      const scoreText = document.getElementById('pgScoreText');
      const scoreBar = document.getElementById('pgScoreBar');
      const minScore = document.getElementById('pgMinScorePill');
      const headPitchVal = document.getElementById('pgHeadPitchVal');
      const msgEl = document.getElementById('pgStatusMessage');
      const iconEl = document.getElementById('pgStatusIcon');
      const widget = document.getElementById('pgFloatingWidget');

      if (scoreText) scoreText.textContent = `${score} / 100`;
      if (scoreBar) {
        scoreBar.style.width = `${score}%`;
        scoreBar.className = 'pg-score-bar-fill';
        if (score >= 85) scoreBar.classList.add('good');
        else if (score >= 65) scoreBar.classList.add('suggested');
        else scoreBar.classList.add('check');
      }

      if (minScore) {
        minScore.textContent = `${score}`;
        minScore.className = 'pg-status-pill';
        if (score >= 85) minScore.classList.add('status-good');
        else if (score >= 65) minScore.classList.add('status-warning');
        else minScore.classList.add('status-danger');
      }

      if (headPitchVal) {
        if (Math.abs(headPitchDeg) <= 6) {
          headPitchVal.textContent = '0° (Upright)';
          headPitchVal.style.color = 'var(--pg-primary)';
        } else if (headPitchDeg > 6) {
          headPitchVal.textContent = `-${headPitchDeg}° (Looking down)`;
          headPitchVal.style.color = score < 65 ? 'var(--pg-danger)' : 'var(--pg-warning)';
        } else {
          headPitchVal.textContent = `+${Math.abs(headPitchDeg)}° (Looking up)`;
          headPitchVal.style.color = 'var(--pg-text-main)';
        }
      }

      if (score >= 85) {
        this.state.postureCategory = 'good';
        if (msgEl) msgEl.textContent = 'Upright & Aligned';
        if (iconEl) {
          iconEl.className = 'ph-fill ph-check-circle';
          iconEl.style.color = 'var(--pg-primary)';
        }
        if (widget) widget.classList.remove('is-warning');
      } else if (score >= 65) {
        this.state.postureCategory = 'suggested';
        let hint = 'Adjustment Suggested';
        if (headPitchDeg > 9) hint = 'Head tilted down';
        else if (details && details.slumpDiff > 0.04) hint = 'Shoulders slumping';
        else if (details && details.leanRatio > 1.1) hint = 'Leaning toward screen';
        if (msgEl) msgEl.textContent = hint;
        if (iconEl) {
          iconEl.className = 'ph-bold ph-arrow-circle-up';
          iconEl.style.color = 'var(--pg-warning)';
        }
        if (widget) {
          widget.classList.add('is-warning');
          widget.classList.remove('is-alerting');
        }
      } else {
        this.state.postureCategory = 'check';
        if (msgEl) msgEl.textContent = 'Check Your Posture';
        if (iconEl) {
          iconEl.className = 'ph-fill ph-warning-circle';
          iconEl.style.color = 'var(--pg-danger)';
        }
      }
    }

    handleSustainedSlouch(score, headPitchDeg, slumpDiff, leanDiff) {
      const threshold = this.settings.detectionDuration || 10;
      const cooldown = (this.settings.alertCooldown || 60) * 1000;
      const now = Date.now();
      const widget = document.getElementById('pgFloatingWidget');

      if (score < 65) {
        if (!this.state.sustainedSlouchStart) {
          this.state.sustainedSlouchStart = now;
        }

        const elapsedSecs = (now - this.state.sustainedSlouchStart) / 1000;

        if (elapsedSecs >= threshold) {
          if (now - this.state.lastAlertTime >= cooldown) {
            this.triggerSlouchAlert();
            this.state.lastAlertTime = now;
          }
        }
      } else if (score >= 75) {
        this.state.sustainedSlouchStart = null;
        if (widget) {
          widget.classList.remove('is-alerting');
        }
        const toast = document.getElementById('pgSlouchToast');
        if (toast) toast.remove();
      }
    }

    triggerSlouchAlert() {
      this.state.slouchCount++;
      const countEl = document.getElementById('pgSlouchCountVal');
      if (countEl) countEl.textContent = this.state.slouchCount;

      const widget = document.getElementById('pgFloatingWidget');
      if (widget) {
        widget.classList.add('is-alerting');
      }

      // Check if posture score is in RED zone (< 65) or severe downward head pitch ("beyond minus like in red")
      const isRedAlert = (this.state.currentScore !== null && this.state.currentScore < 65) ||
                         (this.state.headPitch !== null && this.state.headPitch > 12);

      if (this.settings.alertMethod === 'beep') {
        this.playAlertBeep(isRedAlert);
      } else if (this.settings.alertMethod === 'voice') {
        if ('speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance('Please check your posture');
            utter.volume = Math.max(0.1, (this.settings.alertVolume / 100));
            utter.rate = 1.0;
            window.speechSynthesis.speak(utter);
            if (isRedAlert) {
              setTimeout(() => this.playAlertBeep(true), 1200);
            }
          } catch (_) {
            this.playAlertBeep(isRedAlert);
          }
        } else {
          this.playAlertBeep(isRedAlert);
        }
      }

      this.showSlouchToast(isRedAlert ? 'Severe slouch detected: Sit upright!' : 'Posture reminder: Gently sit upright');

      const navBtn = document.getElementById('postureGuardNavBtn');
      if (navBtn) {
        navBtn.classList.add('has-alert');
        setTimeout(() => navBtn.classList.remove('has-alert'), 4000);
      }
    }

    showSlouchToast(text) {
      let toast = document.getElementById('pgSlouchToast');
      if (toast) toast.remove();

      const widget = document.getElementById('pgFloatingWidget');
      if (!widget) return;

      toast = document.createElement('div');
      toast.id = 'pgSlouchToast';
      toast.className = 'pg-slouch-toast';
      if (typeof toast.setAttribute === 'function') {
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'assertive');
      }
      toast.innerHTML = `<i class="ph-bold ph-user-focus"></i> <span>${text}</span>`;
      widget.appendChild(toast);

      setTimeout(() => {
        if (toast && toast.parentNode) toast.remove();
      }, 4500);
    }

    handleMissingLandmarks() {
      this.handleUserNotRecognized();
    }

    handleUserNotRecognized() {
      this.state.isUserRecognized = false;
      this.state.sustainedSlouchStart = null; // Do NOT count user absence as a slouch

      const msgEl = document.getElementById('pgStatusMessage');
      const iconEl = document.getElementById('pgStatusIcon');
      const pitchVal = document.getElementById('pgHeadPitchVal');
      const scoreText = document.getElementById('pgScoreText');
      const scoreBar = document.getElementById('pgScoreBar');
      const minScore = document.getElementById('pgMinScorePill');
      const widget = document.getElementById('pgFloatingWidget');
      const cameraWindow = document.getElementById('pgCameraWindow');

      if (msgEl) msgEl.textContent = 'User Not Recognized — Nobody in View';
      if (iconEl) {
        iconEl.className = 'ph-bold ph-user-minus';
        iconEl.style.color = 'var(--pg-warning)';
      }
      if (pitchVal) {
        pitchVal.textContent = 'User Not Detected';
        pitchVal.style.color = 'var(--pg-text-muted)';
      }
      if (scoreText) scoreText.textContent = '-- / 100';
      if (scoreBar) {
        scoreBar.style.width = '0%';
      }
      if (minScore) {
        minScore.textContent = '--';
        minScore.className = 'pg-status-pill status-ready';
      }
      if (widget) {
        widget.classList.add('is-user-absent');
        widget.classList.remove('is-alerting', 'is-warning');
      }

      // Show user unrecognized overlay banner over video if not already present
      if (cameraWindow && !document.getElementById('pgUserUnrecognizedOverlay') && !document.getElementById('pgCalibrationOverlay')) {
        const overlay = document.createElement('div');
        overlay.className = 'pg-user-unrecognized-overlay';
        overlay.id = 'pgUserUnrecognizedOverlay';
        overlay.innerHTML = `
          <div class="pg-user-unrecognized-icon"><i class="ph-bold ph-user-minus"></i></div>
          <div class="pg-user-unrecognized-title">User Not Recognized</div>
          <div class="pg-user-unrecognized-desc">Please sit in front of the camera with face & shoulders visible</div>
        `;
        cameraWindow.appendChild(overlay);
      }
    }

    hideUserNotRecognizedOverlay() {
      this.state.isUserRecognized = true;
      const overlay = document.getElementById('pgUserUnrecognizedOverlay');
      if (overlay) overlay.remove();

      const widget = document.getElementById('pgFloatingWidget');
      if (widget) widget.classList.remove('is-user-absent');
    }

    drawLandmarksOverlay(canvas, { nose, leftEar, rightEar, leftShoulder, rightShoulder }) {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      let strokeColor = 'rgba(16, 185, 129, 0.85)';
      if (this.state.postureCategory === 'suggested') strokeColor = 'rgba(245, 158, 11, 0.85)';
      else if (this.state.postureCategory === 'check') strokeColor = 'rgba(239, 68, 68, 0.85)';

      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = strokeColor;

      // Shoulder horizontal line
      ctx.beginPath();
      ctx.moveTo(leftShoulder.x * w, leftShoulder.y * h);
      ctx.lineTo(rightShoulder.x * w, rightShoulder.y * h);
      ctx.stroke();

      // Mid-shoulder to head dashed line
      const midShoulderX = ((leftShoulder.x + rightShoulder.x) / 2) * w;
      const midShoulderY = ((leftShoulder.y + rightShoulder.y) / 2) * h;
      const headX = nose.x * w;
      const headY = nose.y * h;

      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(midShoulderX, midShoulderY);
      ctx.lineTo(headX, headY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing landmark dots
      const drawDot = (x, y, r, fill) => {
        ctx.beginPath();
        ctx.arc(x * w, y * h, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      };

      drawDot(leftShoulder.x, leftShoulder.y, 5, strokeColor);
      drawDot(rightShoulder.x, rightShoulder.y, 5, strokeColor);
      drawDot(nose.x, nose.y, 4, strokeColor);
    }

    clearCanvas(canvas) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    updateStatusStrip(text, iconClass) {
      const msg = document.getElementById('pgStatusMessage');
      const icon = document.getElementById('pgStatusIcon');
      if (msg) msg.textContent = text;
      if (icon) {
        icon.className = iconClass;
        icon.style.color = '';
      }
    }

    togglePauseResume() {
      const btn = document.getElementById('pgPauseResumeBtn');
      const msg = document.getElementById('pgStatusMessage');
      const icon = document.getElementById('pgStatusIcon');

      if (this.state.status === 'monitoring') {
        this.state.status = 'paused';
        if (btn) btn.innerHTML = '<i class="ph-bold ph-play"></i> <span>Resume</span>';
        if (msg) msg.textContent = 'Tracking Paused';
        if (icon) {
          icon.className = 'ph-fill ph-pause-circle';
          icon.style.color = 'var(--pg-text-muted)';
        }
      } else if (this.state.status === 'paused') {
        this.state.status = 'monitoring';
        if (btn) btn.innerHTML = '<i class="ph-bold ph-pause"></i> <span>Pause</span>';
        if (msg) msg.textContent = 'Monitoring Active';
        if (icon) {
          icon.className = 'ph-fill ph-check-circle';
          icon.style.color = 'var(--pg-primary)';
        }
      }
    }

    stopMonitoring() {
      if (this.state.status === 'idle') return;

      const duration = this.state.sessionDuration;
      const startTime = this.state.sessionStartTime;

      // 1. Stop timers
      if (this.state.timerInterval) {
        clearInterval(this.state.timerInterval);
        this.state.timerInterval = null;
      }
      if (this.state.calibrationInterval) {
        clearInterval(this.state.calibrationInterval);
        this.state.calibrationInterval = null;
      }
      if (this.state.inferenceInterval) {
        clearInterval(this.state.inferenceInterval);
        this.state.inferenceInterval = null;
      }

      // 2. Stop camera tracks
      if (this.state.mediaStream) {
        try {
          this.state.mediaStream.getTracks().forEach(track => track.stop());
        } catch (_) {}
        this.state.mediaStream = null;
      }

      const video = document.getElementById('pgVideoEl');
      if (video) {
        video.srcObject = null;
        video.style.display = 'none';
      }

      const canvas = document.getElementById('pgCanvasEl');
      if (canvas) {
        this.clearCanvas(canvas);
        canvas.style.display = 'none';
      }

      const standby = document.getElementById('pgStandbyPlaceholder');
      if (standby) standby.style.display = 'flex';

      const calOverlay = document.getElementById('pgCalibrationOverlay');
      if (calOverlay) calOverlay.remove();

      const unrecOverlay = document.getElementById('pgUserUnrecognizedOverlay');
      if (unrecOverlay) unrecOverlay.remove();

      const toast = document.getElementById('pgSlouchToast');
      if (toast) toast.remove();

      // 3. Compute session average score
      let avgScore = null;
      if (this.state.scoreHistory && this.state.scoreHistory.length > 0) {
        const sum = this.state.scoreHistory.reduce((a, b) => a + b, 0);
        avgScore = Math.round(sum / this.state.scoreHistory.length);
      }

      // 4. Record session in history if duration >= 3 seconds
      if (this.settings.storeHistory && duration >= 3) {
        const sessionRecord = {
          id: Date.now().toString(),
          startTime: startTime,
          endTime: Date.now(),
          duration: duration,
          averageScore: avgScore,
          slouchCount: this.state.slouchCount,
          categoryTimes: { ...this.state.categoryTimes },
          scoreSamples: [ ...this.state.scoreSamples ],
        };
        this.history.unshift(sessionRecord);
        this.saveHistory();
      }

      this.state.status = 'idle';
      this.state.isCalibrated = false;

      // 5. Hide floating widget
      const widget = document.getElementById('pgFloatingWidget');
      if (widget) {
        widget.classList.remove('is-alerting', 'is-warning');
        widget.hidden = true;
      }

      // 6. Reset nav button state
      const navBtn = document.getElementById('postureGuardNavBtn');
      if (navBtn) {
        navBtn.classList.remove('is-active', 'has-alert');
        const dot = navBtn.querySelector('.postureguard-pulse-dot');
        if (dot) dot.remove();
      }
    }

    updateSessionTimerUI() {
      const secs = this.state.sessionDuration;
      const h = Math.floor(secs / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = secs % 60;
      const fmt = `${h > 0 ? String(h).padStart(2, '0') + ':' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      const text = document.getElementById('pgSessionTimerText');
      if (text) text.textContent = `Session: ${fmt}`;

      const minText = document.getElementById('pgMinTimer');
      if (minText) minText.textContent = fmt;
    }

    /* ==========================================================================
       Widget Positioning & Drag Engine
       ========================================================================== */

    minimizeWidget() {
      this.state.widgetMinimized = true;
      const widget = document.getElementById('pgFloatingWidget');
      const minView = document.getElementById('pgMinimizedView');
      if (widget && minView) {
        widget.classList.add('is-minimized');
        minView.style.display = 'flex';
      }
    }

    expandWidget() {
      this.state.widgetMinimized = false;
      const widget = document.getElementById('pgFloatingWidget');
      const minView = document.getElementById('pgMinimizedView');
      if (widget && minView) {
        widget.classList.remove('is-minimized');
        minView.style.display = 'none';
      }
    }

    cycleDockPosition() {
      const positions = ['bottom-right', 'bottom-left', 'top-left', 'top-right'];
      const curIndex = positions.indexOf(this.state.widgetDockPosition);
      const nextPos = positions[(curIndex + 1) % positions.length];
      this.setDockPosition(nextPos);
    }

    setDockPosition(pos) {
      const widget = document.getElementById('pgFloatingWidget');
      if (!widget) return;
      widget.classList.remove('pos-bottom-right', 'pos-bottom-left', 'pos-top-left', 'pos-top-right');
      widget.classList.add(`pos-${pos}`);
      widget.style.top = '';
      widget.style.left = '';
      widget.style.bottom = '';
      widget.style.right = '';
      this.state.widgetDockPosition = pos;
    }

    initDraggable() {
      const widget = document.getElementById('pgFloatingWidget');
      const handle = document.getElementById('pgWidgetDragHandle');
      if (!widget || !handle) return;

      let isDragging = false;
      let startX, startY, initialLeft, initialTop;

      const onPointerDown = (e) => {
        if (e.target.closest('.pg-tool-btn')) return;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;

        const rect = widget.getBoundingClientRect();
        initialLeft = rect.left;
        initialTop = rect.top;

        // Clear CSS position classes when dragged manually
        widget.classList.remove('pos-bottom-right', 'pos-bottom-left', 'pos-top-left', 'pos-top-right');
        widget.style.left = `${initialLeft}px`;
        widget.style.top = `${initialTop}px`;
        widget.style.bottom = 'auto';
        widget.style.right = 'auto';

        document.addEventListener('pointermove', onPointerMove);
        document.addEventListener('pointerup', onPointerUp);
      };

      const onPointerMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        const maxLeft = window.innerWidth - widget.offsetWidth - 12;
        const maxTop = window.innerHeight - widget.offsetHeight - 12;

        const newLeft = Math.max(12, Math.min(initialLeft + dx, maxLeft));
        const newTop = Math.max(12, Math.min(initialTop + dy, maxTop));

        widget.style.left = `${newLeft}px`;
        widget.style.top = `${newTop}px`;
      };

      const onPointerUp = () => {
        isDragging = false;
        document.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerup', onPointerUp);
      };

      handle.addEventListener('pointerdown', onPointerDown);
    }

    /* ==========================================================================
       History Rendering & Management
       ========================================================================== */

    renderHistoryList() {
      const list = document.getElementById('pgHistoryList');
      const summaryEl = document.getElementById('pgHistorySummaryText');
      const toolbarEl = document.getElementById('pgHistoryToolbar');
      if (!list) return;

      // Empty state
      if (!this.history || this.history.length === 0) {
        if (toolbarEl) toolbarEl.style.display = 'none';
        list.innerHTML = `
          <div class="pg-empty-state">
            <i class="ph-bold ph-heartbeat"></i>
            <h4>No Sessions Recorded Yet</h4>
            <p>Start a study session with PostureGuard to track posture trends and build ergonomic habits.</p>
          </div>
        `;
        return;
      }

      // Show toolbar
      if (toolbarEl) toolbarEl.style.display = 'flex';

      // Compute summary stats
      const totalSessions = this.history.length;
      const totalDurationSecs = this.history.reduce((acc, s) => acc + (s.duration || 0), 0);
      const totalMins = Math.round(totalDurationSecs / 60);
      const totalHours = Math.floor(totalMins / 60);
      const remainMins = totalMins % 60;
      const durationStr = totalHours > 0 ? `${totalHours}h ${remainMins}m` : `${totalMins}m`;

      const scoredSessions = this.history.filter(s => s.averageScore !== null && s.averageScore !== undefined);
      const overallAvg = scoredSessions.length > 0
        ? Math.round(scoredSessions.reduce((a, s) => a + s.averageScore, 0) / scoredSessions.length)
        : null;

      if (summaryEl) {
        summaryEl.innerHTML = `
          <i class="ph-bold ph-chart-line-up"></i>
          <span>${totalSessions} session${totalSessions !== 1 ? 's' : ''} • ${durationStr} total${overallAvg !== null ? ` • Avg: ${overallAvg}%` : ''}</span>
        `;
      }

      const todayStr = new Date().toDateString();
      const todaySessions = this.history.filter(s => new Date(s.startTime).toDateString() === todayStr);
      const earlierSessions = this.history.filter(s => new Date(s.startTime).toDateString() !== todayStr);

      const fmtTime = (ts) => {
        const d = new Date(ts);
        return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      };

      const renderSessionCard = (session) => {
        const dateStr = new Date(session.startTime).toLocaleDateString(undefined, {
          month: 'short', day: 'numeric'
        });
        const startTimeStr = fmtTime(session.startTime);
        const endTimeStr = session.endTime ? fmtTime(session.endTime) : fmtTime(session.startTime + (session.duration || 0) * 1000);
        const mins = Math.max(1, Math.round(session.duration / 60));
        const score = session.averageScore !== null && session.averageScore !== undefined ? session.averageScore : null;

        let badgeClass = 'badge-good';
        if (score !== null && score < 65) badgeClass = 'badge-check';
        else if (score !== null && score < 85) badgeClass = 'badge-suggested';

        // Sparkline curve
        const samples = session.scoreSamples && session.scoreSamples.length > 1
          ? session.scoreSamples.map(s => s === null ? 50 : s)
          : (score !== null ? [score, score] : []);

        let chartHtml = '';
        if (samples.length >= 2) {
          const w = 300;
          const h = 40;
          const n = samples.length;
          const coords = samples.map((val, idx) => {
            const x = (idx / (n - 1)) * w;
            const y = h - ((val / 100) * (h - 8)) - 4;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          }).join(' ');

          const gradId = `pgGrad-${session.id}`;
          chartHtml = `
            <div class="pg-history-chart-row">
              <div class="pg-chart-label">Posture Score Trajectory</div>
              <svg class="pg-history-sparkline" viewBox="0 0 300 40" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#10b981" stop-opacity="0.35"/>
                    <stop offset="100%" stop-color="#10b981" stop-opacity="0.0"/>
                  </linearGradient>
                </defs>
                <polygon fill="url(#${gradId})" points="0,40 ${coords} 300,40"/>
                <polyline fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${coords}"/>
              </svg>
            </div>
          `;
        }

        // 4-segment category time breakdown (good, suggested, check, absent)
        const cat = session.categoryTimes || { good: session.duration || 1, suggested: 0, check: 0, absent: 0 };
        const total = Math.max(1, (cat.good || 0) + (cat.suggested || 0) + (cat.check || 0) + (cat.absent || 0));
        const pctGood = Math.round(((cat.good || 0) / total) * 100);
        const pctSuggested = Math.round(((cat.suggested || 0) / total) * 100);
        const pctAbsent = Math.round(((cat.absent || 0) / total) * 100);
        const pctCheck = Math.max(0, 100 - pctGood - pctSuggested - pctAbsent);

        const breakdownHtml = `
          <div class="pg-category-bar">
            <div class="pg-cat-segment cat-good" style="width: ${pctGood}%;" title="Good: ${pctGood}%"></div>
            <div class="pg-cat-segment cat-suggested" style="width: ${pctSuggested}%;" title="Suggested: ${pctSuggested}%"></div>
            <div class="pg-cat-segment cat-check" style="width: ${pctCheck}%;" title="Slouch: ${pctCheck}%"></div>
            <div class="pg-cat-segment cat-absent" style="width: ${pctAbsent}%;" title="Away: ${pctAbsent}%"></div>
          </div>
          <div class="pg-category-legend">
            <span class="pg-legend-item"><span class="pg-legend-dot dot-good"></span> Good: ${pctGood}%</span>
            <span class="pg-legend-item"><span class="pg-legend-dot dot-suggested"></span> Suggested: ${pctSuggested}%</span>
            <span class="pg-legend-item"><span class="pg-legend-dot dot-check"></span> Slouch: ${pctCheck}%</span>
            <span class="pg-legend-item"><span class="pg-legend-dot dot-absent"></span> Away: ${pctAbsent}%</span>
          </div>
        `;

        return `
          <div class="pg-history-item">
            <div class="pg-history-top">
              <div class="pg-history-meta">
                <span class="pg-history-date">${dateStr}</span>
                <div class="pg-history-time-range">
                  <i class="ph-bold ph-clock"></i>
                  <span>${startTimeStr} – ${endTimeStr}</span>
                </div>
                <span class="pg-history-stats">Duration: ${mins} min • ${session.slouchCount || 0} posture checks</span>
              </div>
              <div class="pg-history-score-badge ${badgeClass}">
                ${score !== null ? `${score}%` : 'Recorded'}
              </div>
            </div>
            ${chartHtml}
            ${breakdownHtml}
          </div>
        `;
      };

      let html = '';
      if (todaySessions.length > 0) {
        html += `<div class="pg-history-group-title"><i class="ph-bold ph-calendar"></i> Today</div>`;
        html += todaySessions.map(renderSessionCard).join('');
      }
      if (earlierSessions.length > 0) {
        html += `<div class="pg-history-group-title"><i class="ph-bold ph-clock-counter-clockwise"></i> Previous Sessions</div>`;
        html += earlierSessions.map(renderSessionCard).join('');
      }

      list.innerHTML = html;
    }

    exportHistoryCSV() {
      if (!this.history || this.history.length === 0) {
        alert('No session history to export.');
        return;
      }

      const headers = [
        'Session ID', 'Start Time', 'End Time', 'Duration (sec)',
        'Average Score', 'Slouch Count',
        'Good (sec)', 'Suggested (sec)', 'Check (sec)', 'Absent (sec)'
      ];

      const rows = this.history.map(s => {
        const cat = s.categoryTimes || {};
        return [
          s.id || '',
          s.startTime ? new Date(s.startTime).toISOString() : '',
          s.endTime ? new Date(s.endTime).toISOString() : '',
          s.duration || 0,
          s.averageScore !== null && s.averageScore !== undefined ? s.averageScore : '',
          s.slouchCount || 0,
          cat.good || 0,
          cat.suggested || 0,
          cat.check || 0,
          cat.absent || 0
        ];
      });

      const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `postureguard_history_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    clearHistory() {
      if (confirm('Are you sure you want to clear your PostureGuard session history?')) {
        this.history = [];
        this.saveHistory();
        this.renderHistoryList();
      }
    }

    handleVisibilityChange() {
      if (document.hidden) {
        if (this.state.status === 'monitoring' || this.state.status === 'calibrating') {
          // Pause inference to conserve battery and CPU in background tab
          if (this.state.inferenceInterval) {
            clearInterval(this.state.inferenceInterval);
            this.state.inferenceInterval = null;
          }
          this.updateStatusStrip('Backgrounded (Tracking Suspended)', 'ph-bold ph-eye-slash');
        }
      } else {
        if (this.state.status === 'monitoring') {
          this.startInferenceLoop();
          this.updateStatusStrip('Monitoring Active', 'ph-fill ph-check-circle');
        }
      }
    }
  }

  // Initialize and attach to global scope
  window.MaplePostureGuard = new PostureGuardManager();
})();
