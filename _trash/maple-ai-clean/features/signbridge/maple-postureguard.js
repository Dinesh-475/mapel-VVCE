/**
 * MAPLE PostureGuard — Phase A Core Module
 * "Study Smarter. Sit Better."
 * 
 * Provides:
 * - Header button binding & Claymorphism modals
 * - Start Monitoring panel with device enumeration & privacy notice
 * - Draggable Floating Monitoring Widget with timer & controls
 * - Settings modal with persistence (localStorage)
 * - History modal with genuine session records (no fake data)
 * - Standby telemetry displays without fabricated metrics (Phase B ready)
 * - Cross-page session persistence across MAPLE
 */

(function () {
  'use strict';

  // Prevent multiple initializations in the same window
  if (window.MaplePostureGuard) {
    return;
  }

  const STORAGE_KEYS = {
    SETTINGS: 'maple_postureguard_settings',
    HISTORY: 'maple_postureguard_history',
    ACTIVE_SESSION: 'maple_postureguard_active_session',
    WIDGET_POS: 'maple_postureguard_widget_pos'
  };

  const DEFAULT_SETTINGS = {
    sensitivity: 'medium',
    detectionDuration: 10,
    beepAlert: true,
    voiceAlert: false,
    alertVolume: 80,
    alertCooldown: 60,
    showCameraPreview: true,
    compactWidget: false,
    showLandmarks: true,
    reducedMotion: false,
    storeHistory: true,
    selectedCameraId: '',
    selectedAudioOutputId: ''
  };

  class PostureGuardManager {
    constructor() {
      this.status = 'idle'; // 'idle' | 'monitoring' | 'paused' | 'stopped'
      this.settings = this.loadSettings();
      this.devices = {
        cameras: [],
        audioOutputs: [],
        selectedCameraLabel: 'Default Camera',
        selectedAudioOutputLabel: 'System Default Audio Output'
      };
      
      this.session = {
        id: null,
        startTime: null,
        pausedTime: null,
        elapsedSeconds: 0,
        slouchCount: 0,
        timerInterval: null
      };

      this.elements = {};
      this.isDragging = false;
      this.dragOffset = { x: 0, y: 0 };

      // Initialize on DOM ready
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.init());
      } else {
        this.init();
      }
    }

    init() {
      this.injectMarkup();
      this.cacheElements();
      this.bindEvents();
      this.enumerateDevices();
      this.applySavedWidgetPosition();
      this.restoreActiveSession();
      this.updateHeaderButtonState();
    }

    loadSettings() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
        if (raw) {
          return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(raw));
        }
      } catch (err) {
        console.warn('PostureGuard: failed to parse settings', err);
      }
      return Object.assign({}, DEFAULT_SETTINGS);
    }

    saveSettings() {
      try {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      } catch (err) {
        console.warn('PostureGuard: failed to save settings', err);
      }
    }

    loadHistory() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
        return raw ? JSON.parse(raw) : [];
      } catch (err) {
        console.warn('PostureGuard: failed to load history', err);
        return [];
      }
    }

    saveHistory(history) {
      try {
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
      } catch (err) {
        console.warn('PostureGuard: failed to write history', err);
      }
    }

    clearHistory() {
      try {
        localStorage.removeItem(STORAGE_KEYS.HISTORY);
        this.renderHistory();
      } catch (err) {
        console.warn('PostureGuard: failed to clear history', err);
      }
    }

    /* ------------------------------------------------------------------------
       DOM Injection & Templates
       ------------------------------------------------------------------------ */
    injectMarkup() {
      // Check if already injected
      if (document.getElementById('pgModalOverlay')) return;

      const container = document.createElement('div');
      container.id = 'maple-postureguard-root';
      container.innerHTML = `
        <!-- Modals Backdrop Overlay -->
        <div class="pg-modal-overlay" id="pgModalOverlay" aria-hidden="true">
          
          <!-- START MONITORING MODAL -->
          <div class="pg-clay-modal" id="pgStartModal" role="dialog" aria-labelledby="pgStartTitle" style="display: none;">
            <div class="pg-modal-header">
              <div class="pg-modal-title-wrap">
                <div class="pg-modal-icon-badge">
                  <i class="ph-bold ph-user-focus"></i>
                </div>
                <div>
                  <h2 id="pgStartTitle">MAPLE PostureGuard</h2>
                  <p>Your Smart Study Posture Companion</p>
                </div>
              </div>
              <button class="pg-close-btn" id="pgStartCloseBtn" title="Close" aria-label="Close modal">
                <i class="ph-bold ph-x"></i>
              </button>
            </div>

            <!-- Privacy Guarantee Banner -->
            <div class="pg-privacy-notice">
              <i class="ph-bold ph-shield-check"></i>
              <div>
                <strong>Privacy Guaranteed:</strong> PostureGuard processes your camera feed locally for posture awareness. It does not record or upload your video.
              </div>
            </div>

            <!-- Hardware & Device Selection -->
            <div class="pg-clay-card">
              <div class="pg-card-title">
                <i class="ph-bold ph-video-camera"></i> Hardware & Audio Selection
              </div>
              
              <div class="pg-form-group">
                <label class="pg-form-label" for="pgCameraSelect">Camera Device</label>
                <select class="pg-select" id="pgCameraSelect" aria-label="Select camera">
                  <option value="">Detecting available cameras…</option>
                </select>
              </div>

              <div class="pg-form-group">
                <label class="pg-form-label" for="pgAudioOutputSelect">Audio Output Device</label>
                <select class="pg-select" id="pgAudioOutputSelect" aria-label="Select audio output device">
                  <option value="">System Default Audio Output</option>
                </select>
                <div class="pg-form-sublabel" id="pgAudioSupportNote">Browser-supported output selection</div>
              </div>

              <div class="pg-form-group" style="margin-top: 12px; display: flex; align-items: center; justify-content: space-between;">
                <span class="pg-form-label" style="margin: 0;">Camera Status:</span>
                <span class="pg-status-pill" id="pgCamStatusPill">
                  <span class="pg-status-dot"></span> Camera Off (Click Start)
                </span>
              </div>
            </div>

            <!-- Quick Alert Settings Preview -->
            <div class="pg-clay-card">
              <div class="pg-card-title">
                <i class="ph-bold ph-bell-simple"></i> Posture Alert Preferences
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <div>
                  <div style="font-size: 13px; font-weight: 600;">Gentle Sound Reminder</div>
                  <div class="pg-form-sublabel">Soft chime upon sustained slouch</div>
                </div>
                <label class="pg-switch">
                  <input type="checkbox" id="pgQuickBeepToggle">
                  <span class="pg-slider"></span>
                </label>
              </div>
              <div style="display: flex; justify-content: flex-end;">
                <button type="button" class="pg-btn-secondary" id="pgQuickTestSoundBtn" style="padding: 6px 14px; font-size: 12px;">
                  <i class="ph-bold ph-speaker-high"></i> Test Sound
                </button>
              </div>
            </div>

            <!-- Action Controls -->
            <button class="pg-btn-primary" id="pgLaunchMonitoringBtn">
              <i class="ph-bold ph-play"></i> Start Monitoring
            </button>

            <div class="pg-btn-secondary-row">
              <button class="pg-btn-secondary" id="pgOpenHistoryBtn">
                <i class="ph-bold ph-clock-counter-clockwise"></i> History
              </button>
              <button class="pg-btn-secondary" id="pgOpenSettingsBtn">
                <i class="ph-bold ph-sliders"></i> Settings
              </button>
            </div>
          </div>

          <!-- SETTINGS MODAL -->
          <div class="pg-clay-modal" id="pgSettingsModal" role="dialog" aria-labelledby="pgSettingsTitle" style="display: none;">
            <div class="pg-modal-header">
              <div class="pg-modal-title-wrap">
                <div class="pg-modal-icon-badge">
                  <i class="ph-bold ph-sliders"></i>
                </div>
                <div>
                  <h2 id="pgSettingsTitle">PostureGuard Settings</h2>
                  <p>Fine-tune sensitivity, alerts, and display</p>
                </div>
              </div>
              <button class="pg-close-btn" id="pgSettingsCloseBtn" title="Close" aria-label="Close settings">
                <i class="ph-bold ph-x"></i>
              </button>
            </div>

            <!-- Settings Tabs -->
            <div class="pg-settings-nav">
              <button class="pg-tab-btn active" data-tab="tab-monitoring">Monitoring</button>
              <button class="pg-tab-btn" data-tab="tab-audio">Audio</button>
              <button class="pg-tab-btn" data-tab="tab-display">Display</button>
              <button class="pg-tab-btn" data-tab="tab-privacy">Privacy</button>
            </div>

            <!-- Tab: Monitoring -->
            <div class="pg-tab-content active" id="tab-monitoring">
              <div class="pg-clay-card">
                <div class="pg-form-group">
                  <label class="pg-form-label" for="pgSettingSensitivity">Sensitivity Adjustment</label>
                  <select class="pg-select" id="pgSettingSensitivity">
                    <option value="low">Gentle (Larger deviation allowed)</option>
                    <option value="medium" selected>Balanced (Recommended for study)</option>
                    <option value="high">Strict (Notice slight forward leaning)</option>
                  </select>
                </div>
                <div class="pg-form-group">
                  <label class="pg-form-label" for="pgSettingDuration">
                    Sustained Slouch Duration: <span id="pgDurationVal" style="color: var(--pg-primary); font-weight: 700;">10s</span>
                  </label>
                  <input type="range" class="pg-range" id="pgSettingDuration" min="5" max="30" value="10">
                  <div class="pg-form-sublabel">Only count slouch when posture deviates longer than this threshold</div>
                </div>
                <div class="pg-form-group">
                  <button type="button" class="pg-btn-secondary" id="pgRecalibrateBtn" style="width: 100%; margin-top: 8px;">
                    <i class="ph-bold ph-arrows-counter-clockwise"></i> Recalibrate Posture Baseline
                  </button>
                </div>
              </div>
            </div>

            <!-- Tab: Audio -->
            <div class="pg-tab-content" id="tab-audio">
              <div class="pg-clay-card">
                <div class="pg-toggle-label" style="margin-bottom: 14px;">
                  <div>
                    <div style="font-size: 13.5px; font-weight: 600;">Enable Audio Alerts</div>
                    <div class="pg-form-sublabel">Soft audio reminder on sustained slouch</div>
                  </div>
                  <label class="pg-switch">
                    <input type="checkbox" id="pgSettingBeep">
                    <span class="pg-slider"></span>
                  </label>
                </div>

                <div class="pg-form-group">
                  <label class="pg-form-label" for="pgSettingVolume">
                    Alert Volume: <span id="pgVolumeVal" style="color: var(--pg-primary); font-weight: 700;">80%</span>
                  </label>
                  <input type="range" class="pg-range" id="pgSettingVolume" min="10" max="100" value="80">
                </div>

                <div class="pg-form-group">
                  <label class="pg-form-label" for="pgSettingCooldown">
                    Notification Cooldown: <span id="pgCooldownVal" style="color: var(--pg-primary); font-weight: 700;">60s</span>
                  </label>
                  <input type="range" class="pg-range" id="pgSettingCooldown" min="15" max="180" step="5" value="60">
                  <div class="pg-form-sublabel">Minimum pause between repeated audio reminders</div>
                </div>

                <button type="button" class="pg-btn-secondary" id="pgTestAlertAudioBtn" style="width: 100%; margin-top: 8px;">
                  <i class="ph-bold ph-speaker-high"></i> Play Test Sound
                </button>
              </div>
            </div>

            <!-- Tab: Display -->
            <div class="pg-tab-content" id="tab-display">
              <div class="pg-clay-card">
                <div class="pg-toggle-label" style="margin-bottom: 14px;">
                  <div>
                    <div style="font-size: 13.5px; font-weight: 600;">Show Camera Preview</div>
                    <div class="pg-form-sublabel">Display video frame in the floating widget</div>
                  </div>
                  <label class="pg-switch">
                    <input type="checkbox" id="pgSettingPreview">
                    <span class="pg-slider"></span>
                  </label>
                </div>

                <div class="pg-toggle-label" style="margin-bottom: 14px;">
                  <div>
                    <div style="font-size: 13.5px; font-weight: 600;">Compact Widget Mode</div>
                    <div class="pg-form-sublabel">Keep widget slimmed down by default</div>
                  </div>
                  <label class="pg-switch">
                    <input type="checkbox" id="pgSettingCompact">
                    <span class="pg-slider"></span>
                  </label>
                </div>

                <div class="pg-toggle-label">
                  <div>
                    <div style="font-size: 13.5px; font-weight: 600;">Reduced Motion Mode</div>
                    <div class="pg-form-sublabel">Minimize UI pulses and transition animations</div>
                  </div>
                  <label class="pg-switch">
                    <input type="checkbox" id="pgSettingReducedMotion">
                    <span class="pg-slider"></span>
                  </label>
                </div>
              </div>
            </div>

            <!-- Tab: Privacy -->
            <div class="pg-tab-content" id="tab-privacy">
              <div class="pg-clay-card">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px; color: var(--pg-primary); font-weight: 700; font-size: 14px;">
                  <i class="ph-bold ph-shield-check" style="font-size: 20px;"></i> 100% On-Device Processing
                </div>
                <p style="font-size: 12.5px; line-height: 1.5; color: var(--pg-clay-text-muted); margin-bottom: 14px;">
                  All facial landmarks and shoulder orientation models execute strictly within your local web browser. No photos, camera frames, or posture coordinates leave your computer.
                </p>

                <div class="pg-toggle-label" style="margin-bottom: 14px;">
                  <div>
                    <div style="font-size: 13.5px; font-weight: 600;">Store Session History</div>
                    <div class="pg-form-sublabel">Save aggregated session durations locally</div>
                  </div>
                  <label class="pg-switch">
                    <input type="checkbox" id="pgSettingStoreHistory">
                    <span class="pg-slider"></span>
                  </label>
                </div>

                <button type="button" class="pg-btn-secondary" id="pgClearHistoryBtn" style="width: 100%; color: var(--pg-danger); margin-bottom: 8px;">
                  <i class="ph-bold ph-trash"></i> Clear Saved Session History
                </button>
              </div>
            </div>

            <button class="pg-btn-primary" id="pgSaveSettingsBtn" style="margin-top: 14px; margin-bottom: 0;">
              <i class="ph-bold ph-check"></i> Save & Close
            </button>
          </div>

          <!-- HISTORY MODAL -->
          <div class="pg-clay-modal" id="pgHistoryModal" role="dialog" aria-labelledby="pgHistoryTitle" style="display: none;">
            <div class="pg-modal-header">
              <div class="pg-modal-title-wrap">
                <div class="pg-modal-icon-badge">
                  <i class="ph-bold ph-clock-counter-clockwise"></i>
                </div>
                <div>
                  <h2 id="pgHistoryTitle">PostureGuard History</h2>
                  <p>Recorded study posture sessions</p>
                </div>
              </div>
              <button class="pg-close-btn" id="pgHistoryCloseBtn" title="Close" aria-label="Close history">
                <i class="ph-bold ph-x"></i>
              </button>
            </div>

            <div class="pg-clay-card" style="margin-bottom: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 12.5px; font-weight: 600; color: var(--pg-clay-text-muted);">Recorded Sessions</span>
              <button type="button" class="pg-btn-secondary" id="pgHistoryClearAllBtn" style="padding: 4px 10px; font-size: 11.5px; color: var(--pg-danger);">
                <i class="ph-bold ph-trash"></i> Clear All
              </button>
            </div>

            <div class="pg-history-list" id="pgHistoryList">
              <!-- Dynamically rendered -->
            </div>

            <button class="pg-btn-secondary" id="pgHistoryDoneBtn" style="width: 100%;">
              Close
            </button>
          </div>

        </div>

        <!-- FLOATING MONITORING WIDGET -->
        <div id="pgFloatingWidget" aria-label="PostureGuard floating monitor">
          <!-- Widget Header / Drag Handle -->
          <div class="pg-widget-header" id="pgWidgetHeader" title="Drag to reposition">
            <div class="pg-widget-title">
              <i class="ph-bold ph-user-focus"></i>
              <span>PostureGuard</span>
              <span class="pg-min-timer" id="pgMinTimer">00:00</span>
            </div>
            <div class="pg-widget-actions">
              <button class="pg-widget-btn-mini" id="pgWidgetToggleMinBtn" title="Minimize / Expand" aria-label="Toggle minimized mode">
                <i class="ph-bold ph-minus"></i>
              </button>
              <button class="pg-widget-btn-mini" id="pgWidgetStopMiniBtn" title="Stop Monitoring" aria-label="Stop monitoring">
                <i class="ph-bold ph-x"></i>
              </button>
            </div>
          </div>

          <!-- Widget Body (Expanded) -->
          <div class="pg-widget-body" id="pgWidgetBody">
            <!-- Camera Preview Box -->
            <div class="pg-camera-preview-box" id="pgCameraPreviewBox">
              <div class="pg-preview-standby-graphic">
                <i class="ph-bold ph-camera"></i>
                <div class="pg-preview-standby-text">Standby Ready (Phase A)</div>
                <div style="font-size: 10px; color: #94a3b8; max-width: 200px;">Camera & AI models will activate in Phase B</div>
              </div>
              <div class="pg-preview-badge">
                <span class="pg-badge-dot"></span> Standby
              </div>
            </div>

            <!-- Telemetry Metrics Grid -->
            <div class="pg-metric-row">
              <div class="pg-stat-box">
                <div class="pg-stat-label">Posture Score</div>
                <div class="pg-stat-val" id="pgScoreVal">--</div>
                <div class="pg-stat-sub" id="pgScoreStatus">Standby / No Feed</div>
              </div>
              <div class="pg-stat-box">
                <div class="pg-stat-label">Head Pitch</div>
                <div class="pg-stat-val" id="pgPitchVal" style="font-size: 14px; font-weight: 700; margin-top: 4px;">Angle unavailable</div>
                <div class="pg-stat-sub" style="color: var(--pg-clay-text-muted);">Awaiting baseline</div>
              </div>
            </div>

            <!-- Posture Score Bar -->
            <div class="pg-score-bar-wrap">
              <div class="pg-score-bar-labels">
                <span>Alignment</span>
                <span id="pgScorePctLabel">Standby</span>
              </div>
              <div class="pg-score-bar-track">
                <div class="pg-score-bar-fill" id="pgScoreBarFill"></div>
              </div>
            </div>

            <!-- Secondary Metrics Strip -->
            <div class="pg-info-strip">
              <div>Session: <strong id="pgSessionTimerVal">00:00</strong></div>
              <div>Slouches: <strong id="pgSlouchCountVal">0</strong></div>
              <div class="pg-audio-out-indicator" id="pgAudioOutIndicator" title="System Default Audio Output">
                <i class="ph-bold ph-speaker-high"></i> <span>Default Out</span>
              </div>
            </div>

            <!-- Action Controls -->
            <div class="pg-widget-controls">
              <button class="pg-btn-widget-action" id="pgWidgetPauseBtn">
                <i class="ph-bold ph-pause"></i> <span>Pause</span>
              </button>
              <button class="pg-btn-widget-action" id="pgWidgetSettingsBtn" title="PostureGuard Settings">
                <i class="ph-bold ph-gear"></i>
              </button>
              <button class="pg-btn-widget-action pg-btn-widget-stop" id="pgWidgetStopBtn" title="Stop Session">
                <i class="ph-bold ph-stop"></i> <span>Stop</span>
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(container);
    }

    cacheElements() {
      this.elements = {
        overlay: document.getElementById('pgModalOverlay'),
        startModal: document.getElementById('pgStartModal'),
        settingsModal: document.getElementById('pgSettingsModal'),
        historyModal: document.getElementById('pgHistoryModal'),
        floatingWidget: document.getElementById('pgFloatingWidget'),
        widgetHeader: document.getElementById('pgWidgetHeader'),
        widgetBody: document.getElementById('pgWidgetBody'),
        
        cameraSelect: document.getElementById('pgCameraSelect'),
        audioOutputSelect: document.getElementById('pgAudioOutputSelect'),
        audioSupportNote: document.getElementById('pgAudioSupportNote'),
        camStatusPill: document.getElementById('pgCamStatusPill'),
        
        sessionTimer: document.getElementById('pgSessionTimerVal'),
        minTimer: document.getElementById('pgMinTimer'),
        scoreVal: document.getElementById('pgScoreVal'),
        scoreStatus: document.getElementById('pgScoreStatus'),
        pitchVal: document.getElementById('pgPitchVal'),
        scoreBarFill: document.getElementById('pgScoreBarFill'),
        scorePctLabel: document.getElementById('pgScorePctLabel'),
        slouchVal: document.getElementById('pgSlouchCountVal'),
        audioOutIndicator: document.getElementById('pgAudioOutIndicator'),
        pauseBtn: document.getElementById('pgWidgetPauseBtn'),
        
        historyList: document.getElementById('pgHistoryList')
      };
    }

    bindEvents() {
      // Header button binding
      const headerBtn = document.getElementById('postureGuardHeaderBtn');
      if (headerBtn) {
        headerBtn.addEventListener('click', (e) => {
          e.preventDefault();
          if (this.status === 'monitoring' || this.status === 'paused') {
            // Expand and highlight floating widget
            this.expandWidget();
            this.pulseWidget();
          } else {
            this.openStartModal();
          }
        });
      }

      // Close buttons
      document.getElementById('pgStartCloseBtn')?.addEventListener('click', () => this.closeModals());
      document.getElementById('pgSettingsCloseBtn')?.addEventListener('click', () => this.closeModals());
      document.getElementById('pgHistoryCloseBtn')?.addEventListener('click', () => this.closeModals());
      document.getElementById('pgHistoryDoneBtn')?.addEventListener('click', () => this.closeModals());

      // Overlay background click
      this.elements.overlay?.addEventListener('click', (e) => {
        if (e.target === this.elements.overlay) {
          this.closeModals();
        }
      });

      // Escape key to close modals
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.elements.overlay.classList.contains('open')) {
          this.closeModals();
        }
      });

      // Start Monitoring Button
      document.getElementById('pgLaunchMonitoringBtn')?.addEventListener('click', () => {
        this.startMonitoring();
      });

      // Open Settings & History from Start Modal
      document.getElementById('pgOpenSettingsBtn')?.addEventListener('click', () => this.openSettingsModal());
      document.getElementById('pgOpenHistoryBtn')?.addEventListener('click', () => this.openHistoryModal());

      // Widget Controls
      this.elements.pauseBtn?.addEventListener('click', () => this.togglePause());
      document.getElementById('pgWidgetStopBtn')?.addEventListener('click', () => this.stopMonitoring());
      document.getElementById('pgWidgetStopMiniBtn')?.addEventListener('click', () => this.stopMonitoring());
      document.getElementById('pgWidgetSettingsBtn')?.addEventListener('click', () => this.openSettingsModal());
      document.getElementById('pgWidgetToggleMinBtn')?.addEventListener('click', () => this.toggleMinimizeWidget());
      
      // Minimized pill click to expand
      this.elements.floatingWidget?.addEventListener('click', (e) => {
        if (this.elements.floatingWidget.classList.contains('minimized')) {
          // If clicked anywhere on pill except stop
          if (!e.target.closest('#pgWidgetStopMiniBtn')) {
            this.expandWidget();
          }
        }
      });

      // Quick Alert Toggles & Test
      const quickBeep = document.getElementById('pgQuickBeepToggle');
      if (quickBeep) {
        quickBeep.checked = this.settings.beepAlert;
        quickBeep.addEventListener('change', () => {
          this.settings.beepAlert = quickBeep.checked;
          this.saveSettings();
        });
      }

      document.getElementById('pgQuickTestSoundBtn')?.addEventListener('click', () => this.playTestChime());
      document.getElementById('pgTestAlertAudioBtn')?.addEventListener('click', () => this.playTestChime());

      // Settings Navigation Tabs
      const tabBtns = document.querySelectorAll('.pg-tab-btn');
      tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const targetTab = btn.dataset.tab;
          tabBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          document.querySelectorAll('.pg-tab-content').forEach(c => {
            c.classList.toggle('active', c.id === targetTab);
          });
        });
      });

      // Settings Inputs Bindings
      this.bindSettingsInputs();

      // Clear History buttons
      document.getElementById('pgClearHistoryBtn')?.addEventListener('click', () => {
        if (confirm('Clear all saved PostureGuard sessions?')) {
          this.clearHistory();
        }
      });
      document.getElementById('pgHistoryClearAllBtn')?.addEventListener('click', () => {
        if (confirm('Clear all saved PostureGuard sessions?')) {
          this.clearHistory();
        }
      });

      // Draggable Widget setup
      this.initDraggable();
    }

    /* ------------------------------------------------------------------------
       Hardware Devices & Audio Output Selection
       ------------------------------------------------------------------------ */
    async enumerateDevices() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        this.populateDeviceFallbacks();
        return;
      }

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(d => d.kind === 'videoinput');
        const audioOutputs = devices.filter(d => d.kind === 'audiooutput');

        this.devices.cameras = videoDevices;
        this.devices.audioOutputs = audioOutputs;

        // Populate camera select
        const camSelect = this.elements.cameraSelect;
        if (camSelect) {
          camSelect.innerHTML = '';
          if (videoDevices.length === 0) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = 'Default Camera (Will prompt on start)';
            camSelect.appendChild(opt);
          } else {
            videoDevices.forEach((dev, idx) => {
              const opt = document.createElement('option');
              opt.value = dev.deviceId;
              opt.textContent = dev.label || `Camera ${idx + 1}`;
              camSelect.appendChild(opt);
            });
          }
        }

        // Populate audio output select
        const audioSelect = this.elements.audioOutputSelect;
        if (audioSelect) {
          audioSelect.innerHTML = '';
          const defaultOpt = document.createElement('option');
          defaultOpt.value = '';
          defaultOpt.textContent = 'System Default Audio Output';
          audioSelect.appendChild(defaultOpt);

          // Check if setSinkId is supported in current browser
          const sinkSupported = 'setSinkId' in HTMLMediaElement.prototype;
          if (!sinkSupported && this.elements.audioSupportNote) {
            this.elements.audioSupportNote.textContent = 'System Default used (selectAudioOutput unsupported in this browser)';
          }

          audioOutputs.forEach(dev => {
            if (dev.deviceId !== 'default') {
              const opt = document.createElement('option');
              opt.value = dev.deviceId;
              opt.textContent = dev.label || `Audio Output (${dev.deviceId.slice(0, 5)}…)`;
              audioSelect.appendChild(opt);
            }
          });
        }
      } catch (err) {
        console.warn('PostureGuard: device enumeration info', err);
        this.populateDeviceFallbacks();
      }
    }

    populateDeviceFallbacks() {
      if (this.elements.cameraSelect) {
        this.elements.cameraSelect.innerHTML = '<option value="">Default Camera</option>';
      }
      if (this.elements.audioOutputSelect) {
        this.elements.audioOutputSelect.innerHTML = '<option value="">System Default Audio Output</option>';
      }
    }

    /* ------------------------------------------------------------------------
       Modal Control
       ------------------------------------------------------------------------ */
    openStartModal() {
      this.closeModals();
      this.elements.startModal.style.display = 'block';
      this.elements.overlay.classList.add('open');
      this.elements.overlay.setAttribute('aria-hidden', 'false');
      this.enumerateDevices();
    }

    openSettingsModal() {
      this.closeModals();
      this.populateSettingsForm();
      this.elements.settingsModal.style.display = 'block';
      this.elements.overlay.classList.add('open');
      this.elements.overlay.setAttribute('aria-hidden', 'false');
    }

    openHistoryModal() {
      this.closeModals();
      this.renderHistory();
      this.elements.historyModal.style.display = 'block';
      this.elements.overlay.classList.add('open');
      this.elements.overlay.setAttribute('aria-hidden', 'false');
    }

    closeModals() {
      if (this.elements.startModal) this.elements.startModal.style.display = 'none';
      if (this.elements.settingsModal) this.elements.settingsModal.style.display = 'none';
      if (this.elements.historyModal) this.elements.historyModal.style.display = 'none';
      if (this.elements.overlay) {
        this.elements.overlay.classList.remove('open');
        this.elements.overlay.setAttribute('aria-hidden', 'true');
      }
    }

    /* ------------------------------------------------------------------------
       Settings Binding & Form Population
       ------------------------------------------------------------------------ */
    bindSettingsInputs() {
      const durRange = document.getElementById('pgSettingDuration');
      const durVal = document.getElementById('pgDurationVal');
      if (durRange && durVal) {
        durRange.addEventListener('input', () => {
          durVal.textContent = `${durRange.value}s`;
        });
      }

      const volRange = document.getElementById('pgSettingVolume');
      const volVal = document.getElementById('pgVolumeVal');
      if (volRange && volVal) {
        volRange.addEventListener('input', () => {
          volVal.textContent = `${volRange.value}%`;
        });
      }

      const coolRange = document.getElementById('pgSettingCooldown');
      const coolVal = document.getElementById('pgCooldownVal');
      if (coolRange && coolVal) {
        coolRange.addEventListener('input', () => {
          coolVal.textContent = `${coolRange.value}s`;
        });
      }

      document.getElementById('pgSaveSettingsBtn')?.addEventListener('click', () => {
        this.saveSettingsFromForm();
        this.closeModals();
      });

      document.getElementById('pgRecalibrateBtn')?.addEventListener('click', () => {
        alert('Posture calibration baseline ready. Sit upright in your natural study position before starting Phase B.');
      });
    }

    populateSettingsForm() {
      const s = this.settings;
      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val;
      };
      const setCheck = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.checked = !!val;
      };

      setVal('pgSettingSensitivity', s.sensitivity);
      setVal('pgSettingDuration', s.detectionDuration);
      if (document.getElementById('pgDurationVal')) {
        document.getElementById('pgDurationVal').textContent = `${s.detectionDuration}s`;
      }

      setCheck('pgSettingBeep', s.beepAlert);
      setVal('pgSettingVolume', s.alertVolume);
      if (document.getElementById('pgVolumeVal')) {
        document.getElementById('pgVolumeVal').textContent = `${s.alertVolume}%`;
      }

      setVal('pgSettingCooldown', s.alertCooldown);
      if (document.getElementById('pgCooldownVal')) {
        document.getElementById('pgCooldownVal').textContent = `${s.alertCooldown}s`;
      }

      setCheck('pgSettingPreview', s.showCameraPreview);
      setCheck('pgSettingCompact', s.compactWidget);
      setCheck('pgSettingReducedMotion', s.reducedMotion);
      setCheck('pgSettingStoreHistory', s.storeHistory);
    }

    saveSettingsFromForm() {
      const getVal = (id) => document.getElementById(id)?.value;
      const getCheck = (id) => document.getElementById(id)?.checked;

      this.settings.sensitivity = getVal('pgSettingSensitivity') || this.settings.sensitivity;
      this.settings.detectionDuration = parseInt(getVal('pgSettingDuration'), 10) || this.settings.detectionDuration;
      this.settings.beepAlert = getCheck('pgSettingBeep');
      this.settings.alertVolume = parseInt(getVal('pgSettingVolume'), 10) || this.settings.alertVolume;
      this.settings.alertCooldown = parseInt(getVal('pgSettingCooldown'), 10) || this.settings.alertCooldown;
      this.settings.showCameraPreview = getCheck('pgSettingPreview');
      this.settings.compactWidget = getCheck('pgSettingCompact');
      this.settings.reducedMotion = getCheck('pgSettingReducedMotion');
      this.settings.storeHistory = getCheck('pgSettingStoreHistory');

      this.saveSettings();

      // Apply preview toggle to active widget
      const previewBox = document.getElementById('pgCameraPreviewBox');
      if (previewBox) {
        previewBox.style.display = this.settings.showCameraPreview ? 'flex' : 'none';
      }
    }

    /* ------------------------------------------------------------------------
       History Rendering
       ------------------------------------------------------------------------ */
    renderHistory() {
      const list = this.elements.historyList;
      if (!list) return;

      const history = this.loadHistory();
      if (!history || history.length === 0) {
        list.innerHTML = `
          <div class="pg-history-empty">
            <i class="ph-bold ph-calendar-blank"></i>
            <div style="font-weight: 700; margin-bottom: 4px; color: var(--pg-clay-text);">No Sessions Recorded Yet</div>
            <div style="font-size: 12px;">Start a PostureGuard session to monitor and record your study posture habits.</div>
          </div>
        `;
        return;
      }

      list.innerHTML = '';
      history.slice().reverse().forEach(item => {
        const row = document.createElement('div');
        row.className = 'pg-history-item';
        
        const dateStr = new Date(item.startTime).toLocaleDateString([], {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        const mins = Math.floor(item.duration / 60);
        const secs = item.duration % 60;
        const durStr = `${mins}m ${secs}s`;

        row.innerHTML = `
          <div class="pg-history-meta">
            <div class="pg-history-date">${dateStr}</div>
            <div class="pg-history-duration">Duration: ${durStr}</div>
          </div>
          <div class="pg-history-stats">
            <div>
              <div style="font-size: 11px; color: var(--pg-clay-text-muted);">Score</div>
              <div style="font-weight: 700; color: var(--pg-primary);">${item.avgScore !== null ? item.avgScore : 'Standby'}</div>
            </div>
            <div>
              <div style="font-size: 11px; color: var(--pg-clay-text-muted);">Slouches</div>
              <div style="font-weight: 700; color: var(--pg-clay-text);">${item.slouchCount || 0}</div>
            </div>
          </div>
        `;
        list.appendChild(row);
      });
    }

    /* ------------------------------------------------------------------------
       Monitoring Lifecycle (Start / Pause / Resume / Stop)
       ------------------------------------------------------------------------ */
    startMonitoring() {
      this.closeModals();

      // Check selected devices
      const camSelect = this.elements.cameraSelect;
      if (camSelect && camSelect.selectedOptions[0]) {
        this.devices.selectedCameraLabel = camSelect.selectedOptions[0].textContent;
        this.settings.selectedCameraId = camSelect.value;
      }
      const audioSelect = this.elements.audioOutputSelect;
      if (audioSelect && audioSelect.selectedOptions[0]) {
        this.devices.selectedAudioOutputLabel = audioSelect.selectedOptions[0].textContent;
        this.settings.selectedAudioOutputId = audioSelect.value;
      }
      this.saveSettings();

      // Start new session
      this.session = {
        id: 'pg_' + Date.now(),
        startTime: Date.now(),
        pausedTime: null,
        elapsedSeconds: 0,
        slouchCount: 0,
        timerInterval: null
      };

      this.status = 'monitoring';
      this.showFloatingWidget();
      this.startTimer();
      this.persistActiveSession();
      this.updateHeaderButtonState();

      // Update Audio output indicator in widget
      if (this.elements.audioOutIndicator) {
        this.elements.audioOutIndicator.querySelector('span').textContent = 
          this.devices.selectedAudioOutputLabel.length > 18 
            ? this.devices.selectedAudioOutputLabel.slice(0, 16) + '…' 
            : this.devices.selectedAudioOutputLabel;
        this.elements.audioOutIndicator.title = this.devices.selectedAudioOutputLabel;
      }
    }

    startTimer() {
      if (this.session.timerInterval) clearInterval(this.session.timerInterval);
      this.session.timerInterval = setInterval(() => {
        if (this.status === 'monitoring') {
          this.session.elapsedSeconds++;
          this.updateTimerDisplay();
          this.persistActiveSession();
        }
      }, 1000);
    }

    updateTimerDisplay() {
      const m = Math.floor(this.session.elapsedSeconds / 60).toString().padStart(2, '0');
      const s = (this.session.elapsedSeconds % 60).toString().padStart(2, '0');
      const timeStr = `${m}:${s}`;
      
      if (this.elements.sessionTimer) {
        this.elements.sessionTimer.textContent = timeStr;
      }
      if (this.elements.minTimer) {
        this.elements.minTimer.textContent = timeStr;
      }
    }

    togglePause() {
      if (this.status === 'monitoring') {
        this.pauseMonitoring();
      } else if (this.status === 'paused') {
        this.resumeMonitoring();
      }
    }

    pauseMonitoring() {
      this.status = 'paused';
      this.session.pausedTime = Date.now();
      if (this.elements.pauseBtn) {
        this.elements.pauseBtn.innerHTML = '<i class="ph-bold ph-play"></i> <span>Resume</span>';
      }
      if (this.elements.scoreStatus) {
        this.elements.scoreStatus.textContent = 'Session Paused';
      }
      this.persistActiveSession();
      this.updateHeaderButtonState();
    }

    resumeMonitoring() {
      this.status = 'monitoring';
      if (this.elements.pauseBtn) {
        this.elements.pauseBtn.innerHTML = '<i class="ph-bold ph-pause"></i> <span>Pause</span>';
      }
      if (this.elements.scoreStatus) {
        this.elements.scoreStatus.textContent = 'Standby / No Feed';
      }
      this.persistActiveSession();
      this.updateHeaderButtonState();
    }

    stopMonitoring() {
      if (this.session.timerInterval) {
        clearInterval(this.session.timerInterval);
        this.session.timerInterval = null;
      }

      // Record session in history if duration > 3 seconds and history is enabled
      if (this.settings.storeHistory && this.session.elapsedSeconds >= 3) {
        const history = this.loadHistory();
        history.push({
          id: this.session.id,
          startTime: this.session.startTime,
          endTime: Date.now(),
          duration: this.session.elapsedSeconds,
          slouchCount: this.session.slouchCount,
          avgScore: null // Genuine Phase A representation
        });
        this.saveHistory(history);
      }

      this.status = 'stopped';
      this.hideFloatingWidget();
      this.clearActiveSessionStorage();
      this.updateHeaderButtonState();
    }

    /* ------------------------------------------------------------------------
       Cross-Page Persistence
       ------------------------------------------------------------------------ */
    persistActiveSession() {
      try {
        const payload = {
          status: this.status,
          session: {
            id: this.session.id,
            startTime: this.session.startTime,
            elapsedSeconds: this.session.elapsedSeconds,
            slouchCount: this.session.slouchCount
          },
          savedAt: Date.now()
        };
        sessionStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(payload));
      } catch (err) {
        console.warn('PostureGuard: failed to persist session', err);
      }
    }

    restoreActiveSession() {
      try {
        const raw = sessionStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION);
        if (!raw) return;

        const data = JSON.parse(raw);
        if (data && (data.status === 'monitoring' || data.status === 'paused')) {
          this.status = data.status;
          this.session = {
            id: data.session.id,
            startTime: data.session.startTime,
            elapsedSeconds: data.session.elapsedSeconds,
            slouchCount: data.session.slouchCount || 0,
            timerInterval: null
          };

          // Account for elapsed time during page reload if monitoring
          if (this.status === 'monitoring') {
            const delta = Math.floor((Date.now() - data.savedAt) / 1000);
            if (delta > 0 && delta < 60) {
              this.session.elapsedSeconds += delta;
            }
          }

          this.showFloatingWidget();
          this.updateTimerDisplay();
          
          if (this.status === 'monitoring') {
            this.startTimer();
          } else {
            this.pauseMonitoring();
          }
        }
      } catch (err) {
        console.warn('PostureGuard: error restoring session', err);
      }
    }

    clearActiveSessionStorage() {
      try {
        sessionStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
      } catch (err) {
        console.warn('PostureGuard: failed to clear session storage', err);
      }
    }

    updateHeaderButtonState() {
      const btn = document.getElementById('postureGuardHeaderBtn');
      if (btn) {
        if (this.status === 'monitoring' || this.status === 'paused') {
          btn.classList.add('is-active');
          btn.title = `PostureGuard Active (${this.status === 'paused' ? 'Paused' : 'Monitoring'}) — Click to view`;
        } else {
          btn.classList.remove('is-active');
          btn.title = 'PostureGuard — Study Smarter. Sit Better.';
        }
      }
    }

    /* ------------------------------------------------------------------------
       Floating Widget Presentation & Desktop Draggable
       ------------------------------------------------------------------------ */
    showFloatingWidget() {
      if (this.elements.floatingWidget) {
        this.elements.floatingWidget.classList.add('active');
        if (this.settings.compactWidget) {
          this.minimizeWidget();
        } else {
          this.expandWidget();
        }
      }
    }

    hideFloatingWidget() {
      if (this.elements.floatingWidget) {
        this.elements.floatingWidget.classList.remove('active');
      }
    }

    toggleMinimizeWidget() {
      if (this.elements.floatingWidget.classList.contains('minimized')) {
        this.expandWidget();
      } else {
        this.minimizeWidget();
      }
    }

    minimizeWidget() {
      if (this.elements.floatingWidget) {
        this.elements.floatingWidget.classList.add('minimized');
      }
    }

    expandWidget() {
      if (this.elements.floatingWidget) {
        this.elements.floatingWidget.classList.remove('minimized');
      }
    }

    pulseWidget() {
      if (this.elements.floatingWidget) {
        this.elements.floatingWidget.style.transform = 'scale(1.04)';
        setTimeout(() => {
          this.elements.floatingWidget.style.transform = 'scale(1)';
        }, 200);
      }
    }

    initDraggable() {
      const widget = this.elements.floatingWidget;
      const header = this.elements.widgetHeader;
      if (!widget || !header) return;

      const onMouseDown = (e) => {
        // Only trigger on left-click and not on buttons
        if (e.button !== 0 || e.target.closest('button')) return;
        
        this.isDragging = true;
        widget.classList.add('dragging');
        
        const rect = widget.getBoundingClientRect();
        this.dragOffset = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        e.preventDefault();
      };

      const onMouseMove = (e) => {
        if (!this.isDragging) return;

        let left = e.clientX - this.dragOffset.x;
        let top = e.clientY - this.dragOffset.y;

        // Viewport bounds constraints
        const maxLeft = window.innerWidth - widget.offsetWidth - 10;
        const maxTop = window.innerHeight - widget.offsetHeight - 10;

        left = Math.max(10, Math.min(left, maxLeft));
        top = Math.max(10, Math.min(top, maxTop));

        widget.style.left = `${left}px`;
        widget.style.top = `${top}px`;
        widget.style.right = 'auto';
        widget.style.bottom = 'auto';
      };

      const onMouseUp = () => {
        if (!this.isDragging) return;
        this.isDragging = false;
        widget.classList.remove('dragging');

        // Save position in localStorage
        try {
          const rect = widget.getBoundingClientRect();
          localStorage.setItem(STORAGE_KEYS.WIDGET_POS, JSON.stringify({
            x: rect.left,
            y: rect.top
          }));
        } catch (err) {
          console.warn('PostureGuard: failed to save widget pos', err);
        }

        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      };

      header.addEventListener('mousedown', onMouseDown);
    }

    applySavedWidgetPosition() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.WIDGET_POS);
        if (!raw || !this.elements.floatingWidget) return;

        const pos = JSON.parse(raw);
        if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
          // Verify coordinates fit in current viewport
          if (pos.x < window.innerWidth - 80 && pos.y < window.innerHeight - 80) {
            this.elements.floatingWidget.style.left = `${pos.x}px`;
            this.elements.floatingWidget.style.top = `${pos.y}px`;
            this.elements.floatingWidget.style.right = 'auto';
            this.elements.floatingWidget.style.bottom = 'auto';
          }
        }
      } catch (err) {
        console.warn('PostureGuard: failed to apply saved widget pos', err);
      }
    }

    /* ------------------------------------------------------------------------
       Audio Alert Test Sound Generator (Web Audio API)
       ------------------------------------------------------------------------ */
    playTestChime() {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;

        const ctx = new AudioContextClass();
        const now = ctx.currentTime;
        const vol = (this.settings.alertVolume / 100) * 0.3;

        // Two-tone gentle ergonomic chime (A4 to D5)
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(440, now); // A4
        osc1.frequency.exponentialRampToValueAtTime(587.33, now + 0.15); // D5

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(880, now);
        osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.15);

        gainNode.gain.setValueAtTime(vol, now);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.5);
        osc2.stop(now + 0.5);
      } catch (err) {
        console.warn('PostureGuard: Web Audio test alert error', err);
      }
    }
  }

  // Instantiate and export singleton
  window.MaplePostureGuard = new PostureGuardManager();
})();
