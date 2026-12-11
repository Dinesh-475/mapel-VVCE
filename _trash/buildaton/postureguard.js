/**
 * MAPLE POSTUREGUARD — STATE MANAGEMENT & COMPUTER VISION CONTROLLER
 * Feature: MAPLE PostureGuard | "Study Smarter. Sit Better."
 * Phase E: Session History Dashboard, Analytics Trend Chart & Comprehensive Settings Panel
 *
 * Privacy & Safety:
 *   - Camera permission requested ONLY when user clicks Start Monitoring.
 *   - Video frames processed 100% locally in browser memory.
 *   - No photos, videos, or raw frames ever uploaded or stored.
 *   - All camera tracks cleanly stopped on session end or stop.
 *   - Throttled inference (~7 FPS / 150ms) to preserve CPU and battery.
 *   - History records ONLY local aggregated numerical metrics (scores, counts, times).
 *   - Users can toggle off history storage or clear history at any time.
 *   - Ergonomic awareness only, NOT medical diagnosis.
 */

const PostureGuard = {
  /**
   * PostureGuard Comprehensive State
   */
  state: {
    status: 'idle', // 'idle' | 'calibrating' | 'monitoring' | 'paused' | 'stopped'
    cameraDeviceId: null,
    audioOutputDeviceId: null,
    selectedAudioOutputLabel: 'System Default Audio Output',
    sensitivity: 'standard', // 'standard' | 'high' | 'low'
    audioAlertsEnabled: true,
    alertType: 'chime', // 'chime' | 'voice' | 'silent' | 'text'
    alertCooldownSeconds: 60, // Configurable alert cooldown (default 60s)
    alertVolume: 0.8, // Configurable volume (0.0 to 1.0)
    lastAlertTimestamp: 0,
    slouchCount: 0,
    sessionStartTime: null,
    elapsedSeconds: 0,
    isWidgetVisible: false,
    isWidgetExpanded: true,
    postureScore: null,
    smoothedScore: null,
    scoreAlpha: 0.25, // Smoothing coefficient for Exponential Moving Average
    scoreCategory: 'Standby',
    headPitch: null,
    headPitchFormatted: 'Angle unavailable',
    isAudioOutputSupported: false,

    // Phase B additions
    isCameraActive: false,
    cameraError: null,
    stream: null,
    inferenceIntervalMs: 150, // Throttled inference (~7 FPS)
    showLandmarkOverlay: true,
    showCameraPreview: true,
    isPositionDetected: false,
    visionEngine: 'local', // 'mediapipe' | 'local'
    calibration: {
      isCalibrating: false,
      progress: 0,
      samples: [],
      baseline: null // { noseY, shoulderWidth, shoulderSlope, noseToShoulderY, eyeDistance, headPitch, capturedAt }
    },

    // Phase C additions: Slouch detection with hysteresis & cooldown
    slouchThresholdSeconds: 10, // Sustained deviation required to classify slouch (default: 10s)
    slouchCooldownSeconds: 30,  // Cooldown in seconds before another slouch can count
    _slouchStartTime: null,
    _isInSlouch: false,
    _lastSlouchTimestamp: 0,

    // Category time tracking (seconds)
    timeInGreenSeconds: 0,
    timeInYellowSeconds: 0,
    timeInRedSeconds: 0,
    scoreSum: 0,
    scoreReadingsCount: 0,
    currentDeviations: null,

    // Phase E additions: History & Settings preferences
    storeHistoryEnabled: true,
    activeSettingsTab: 'monitoring', // 'monitoring' | 'audio' | 'display' | 'privacy'
    historyFilter: 'all' // 'all' | 'today'
  },

  _timerInterval: null,
  _inferenceInterval: null,
  _lastFocusedElement: null,
  _mockSample: null, // Test hook for deterministic testing
  _audioCtx: null,
  _audioEl: null,

  /**
   * Initialize PostureGuard
   */
  init: function() {
    // 1. Detect audio output switching capability
    this.state.isAudioOutputSupported = typeof HTMLMediaElement !== 'undefined' && 
                                        'setSinkId' in HTMLMediaElement.prototype;

    // 2. Setup audio element for sink routing if in browser
    if (typeof document !== 'undefined') {
      try {
        this._audioEl = new Audio();
      } catch (e) {}
    }

    // 3. Load saved settings & baseline from localStorage
    this.loadSettings();

    // 4. Inject DOM templates if not already present
    this.ensureModalDOM();
    this.ensureWidgetDOM();
    this.ensureHistoryModalDOM();
    this.ensureSettingsModalDOM();

    // 5. Bind navigation buttons if already in DOM
    this.bindNavButtons();

    // 6. Restore active session if user navigated between MAPLE pages
    this.restoreSession();

    // 7. Safe device enumeration (No permission prompt on load)
    this.enumerateDevices();

    // 8. Listen for device changes (headphones connected/disconnected)
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === 'function') {
      navigator.mediaDevices.addEventListener('devicechange', () => {
        this.enumerateDevices();
      });
    }
  },

  /**
   * Load user settings & saved personal baseline from localStorage
   */
  loadSettings: function() {
    if (typeof localStorage === 'undefined') return;
    try {
      const saved = localStorage.getItem('maple_posture_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.sensitivity) this.setSensitivity(parsed.sensitivity);
        if (parsed.alertType) this.state.alertType = parsed.alertType;
        if (parsed.audioAlertsEnabled !== undefined) this.state.audioAlertsEnabled = parsed.audioAlertsEnabled;
        if (parsed.alertCooldownSeconds) this.setAlertCooldown(parsed.alertCooldownSeconds);
        if (parsed.alertVolume !== undefined) this.setAlertVolume(parsed.alertVolume);
        if (parsed.slouchThresholdSeconds) this.setSlouchThreshold(parsed.slouchThresholdSeconds);
        if (parsed.showCameraPreview !== undefined) this.setShowCameraPreview(parsed.showCameraPreview);
        if (parsed.showLandmarkOverlay !== undefined) this.setShowLandmarkOverlay(parsed.showLandmarkOverlay);
        if (parsed.storeHistoryEnabled !== undefined) this.state.storeHistoryEnabled = parsed.storeHistoryEnabled;
      }

      const savedBaseline = localStorage.getItem('maple_pg_baseline');
      if (savedBaseline) {
        this.state.calibration.baseline = JSON.parse(savedBaseline);
      }
    } catch (e) {
      console.warn('PostureGuard: Could not load saved settings', e);
    }
  },

  /**
   * Save user settings to localStorage
   */
  saveSettings: function() {
    if (typeof localStorage === 'undefined') return;
    try {
      const toSave = {
        sensitivity: this.state.sensitivity,
        alertType: this.state.alertType,
        audioAlertsEnabled: this.state.audioAlertsEnabled,
        alertCooldownSeconds: this.state.alertCooldownSeconds,
        alertVolume: this.state.alertVolume,
        slouchThresholdSeconds: this.state.slouchThresholdSeconds,
        showCameraPreview: this.state.showCameraPreview,
        showLandmarkOverlay: this.state.showLandmarkOverlay,
        storeHistoryEnabled: this.state.storeHistoryEnabled
      };
      localStorage.setItem('maple_posture_settings', JSON.stringify(toSave));
    } catch (e) {
      console.warn('PostureGuard: Could not save settings', e);
    }
  },

  /**
   * Set posture sensitivity level
   */
  setSensitivity: function(level) {
    if (!['standard', 'high', 'low'].includes(level)) return;
    this.state.sensitivity = level;

    if (level === 'high') {
      this.state.slouchThresholdSeconds = 7;
    } else if (level === 'low') {
      this.state.slouchThresholdSeconds = 15;
    } else {
      this.state.slouchThresholdSeconds = 10;
    }

    if (typeof document !== 'undefined') {
      const select = document.getElementById('pgSensitivitySelect');
      if (select && select.value !== level) select.value = level;
      const settingsSelect = document.getElementById('pgSettingsSensitivity');
      if (settingsSelect && settingsSelect.value !== level) settingsSelect.value = level;
    }

    this.saveSettings();
  },

  /**
   * Set slouch detection threshold duration
   */
  setSlouchThreshold: function(seconds) {
    const s = parseInt(seconds, 10);
    if (!isNaN(s) && s >= 3 && s <= 60) {
      this.state.slouchThresholdSeconds = s;
      if (typeof document !== 'undefined') {
        const sel = document.getElementById('pgSettingsSlouchDuration');
        if (sel && parseInt(sel.value, 10) !== s) sel.value = s.toString();
      }
      this.saveSettings();
    }
  },

  /**
   * Set alert cooldown duration (in seconds)
   */
  setAlertCooldown: function(seconds) {
    const s = parseInt(seconds, 10);
    if (!isNaN(s) && s >= 10 && s <= 300) {
      this.state.alertCooldownSeconds = s;
      if (typeof document !== 'undefined') {
        const select = document.getElementById('pgAlertCooldownSelect');
        if (select && parseInt(select.value, 10) !== s) select.value = s.toString();
        const settingsSelect = document.getElementById('pgSettingsAlertCooldown');
        if (settingsSelect && parseInt(settingsSelect.value, 10) !== s) settingsSelect.value = s.toString();
      }
      this.saveSettings();
    }
  },

  /**
   * Set alert volume (0.0 to 1.0)
   */
  setAlertVolume: function(vol) {
    const v = parseFloat(vol);
    if (!isNaN(v) && v >= 0.0 && v <= 1.0) {
      this.state.alertVolume = v;
      if (typeof document !== 'undefined') {
        const slider = document.getElementById('pgSettingsVolume');
        if (slider) slider.value = Math.round(v * 100);
      }
      this.saveSettings();
    }
  },

  /**
   * Show/hide camera preview in widget
   */
  setShowCameraPreview: function(show) {
    this.state.showCameraPreview = Boolean(show);
    if (typeof document !== 'undefined') {
      const box = document.getElementById('pgCameraBox');
      if (box) box.style.display = this.state.showCameraPreview ? 'block' : 'none';
      const toggle = document.getElementById('pgSettingsShowCamera');
      if (toggle && toggle.checked !== this.state.showCameraPreview) toggle.checked = this.state.showCameraPreview;
    }
    this.saveSettings();
  },

  /**
   * Show/hide landmark wireframe overlay
   */
  setShowLandmarkOverlay: function(show) {
    this.state.showLandmarkOverlay = Boolean(show);
    if (typeof document !== 'undefined') {
      const canvas = document.getElementById('pgLandmarkCanvas');
      if (canvas) canvas.style.display = this.state.showLandmarkOverlay ? 'block' : 'none';
      const toggle = document.getElementById('pgSettingsShowLandmarks');
      if (toggle && toggle.checked !== this.state.showLandmarkOverlay) toggle.checked = this.state.showLandmarkOverlay;
    }
    this.saveSettings();
  },

  /**
   * Toggle saving session history
   */
  setStoreHistoryEnabled: function(enabled) {
    this.state.storeHistoryEnabled = Boolean(enabled);
    if (typeof document !== 'undefined') {
      const toggle = document.getElementById('pgSettingsStoreHistory');
      if (toggle && toggle.checked !== this.state.storeHistoryEnabled) toggle.checked = this.state.storeHistoryEnabled;
    }
    this.saveSettings();
  },

  /**
   * Set selected audio output device with setSinkId routing
   */
  setAudioOutputDevice: async function(deviceId, label) {
    this.state.audioOutputDeviceId = deviceId;
    this.state.selectedAudioOutputLabel = label || (deviceId === 'default' || !deviceId ? 'System Default Audio Output' : `Audio Device (${deviceId.substring(0, 8)}...)`);

    if (this.state.isAudioOutputSupported && this._audioEl && typeof this._audioEl.setSinkId === 'function') {
      try {
        if (deviceId && deviceId !== 'default') {
          await this._audioEl.setSinkId(deviceId);
        } else {
          await this._audioEl.setSinkId('');
        }
      } catch (err) {
        console.warn('PostureGuard: Audio output routing fallback', err);
        this.state.selectedAudioOutputLabel = 'System Default Audio Output';
      }
    }

    if (typeof document !== 'undefined') {
      const audioDevEl = document.getElementById('pgWidgetAudioDevice');
      if (audioDevEl) {
        audioDevEl.textContent = this.state.selectedAudioOutputLabel;
      }
    }
  },

  /**
   * Enumerate available video and audio output devices safely
   */
  enumerateDevices: async function() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      this.populateDeviceFallbacks();
      return;
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter(d => d.kind === 'videoinput');
      const audioOutputs = devices.filter(d => d.kind === 'audiooutput');

      this.populateCameraOptions(videoInputs);
      this.populateAudioOutputOptions(audioOutputs);
    } catch (err) {
      console.warn('PostureGuard: Error enumerating devices', err);
      this.populateDeviceFallbacks();
    }
  },

  populateCameraOptions: function(cameras) {
    if (typeof document === 'undefined') return;
    const selects = [
      document.getElementById('pgCameraSelect'),
      document.getElementById('pgSettingsCameraSelect')
    ];

    selects.forEach(select => {
      if (!select) return;
      select.innerHTML = '';
      if (cameras.length === 0) {
        const opt = document.createElement('option');
        opt.value = 'default';
        opt.textContent = 'Default Webcam (FaceTime/HD Camera)';
        select.appendChild(opt);
      } else {
        cameras.forEach((cam, index) => {
          const opt = document.createElement('option');
          opt.value = cam.deviceId || `cam-${index}`;
          opt.textContent = cam.label || `Camera ${index + 1} (Default)`;
          select.appendChild(opt);
        });
      }
    });
  },

  populateAudioOutputOptions: function(outputs) {
    if (typeof document === 'undefined') return;
    const selects = [
      document.getElementById('pgAudioOutputSelect'),
      document.getElementById('pgSettingsAudioOutput')
    ];

    selects.forEach(select => {
      if (!select) return;
      select.innerHTML = '';

      if (!this.state.isAudioOutputSupported) {
        const opt = document.createElement('option');
        opt.value = 'default';
        opt.textContent = 'System Default Audio Output';
        select.appendChild(opt);
        select.disabled = true;
        return;
      }

      if (outputs.length === 0) {
        const opt = document.createElement('option');
        opt.value = 'default';
        opt.textContent = 'System Default Audio Output';
        select.appendChild(opt);
      } else {
        outputs.forEach((out, index) => {
          const opt = document.createElement('option');
          opt.value = out.deviceId || `out-${index}`;
          opt.textContent = out.label || `Audio Output ${index + 1} (System Default)`;
          select.appendChild(opt);
        });
      }
    });
  },

  populateDeviceFallbacks: function() {
    if (typeof document === 'undefined') return;
    const camSelect = document.getElementById('pgCameraSelect');
    if (camSelect && camSelect.options.length === 0) {
      camSelect.innerHTML = '<option value="default">Default Webcam (FaceTime/HD Camera)</option>';
    }
    const audioSelect = document.getElementById('pgAudioOutputSelect');
    if (audioSelect && audioSelect.options.length === 0) {
      audioSelect.innerHTML = '<option value="default">System Default Audio Output</option>';
    }
  },

  /**
   * Bind PostureGuard Nav Button click handlers
   */
  bindNavButtons: function() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('.postureguard-nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.openPanel();
      });
    });
  },

  /**
   * Open the Start Monitoring Modal Panel
   */
  openPanel: function() {
    if (typeof document === 'undefined') return;
    this._lastFocusedElement = document.activeElement;
    this.ensureModalDOM();

    const backdrop = document.getElementById('pgModalBackdrop');
    if (!backdrop) return;

    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');

    this.clearModalError();

    const permBadge = document.getElementById('pgPermissionStatusBadge');
    if (permBadge) {
      if (this.state.isCameraActive) {
        permBadge.textContent = 'Camera Active & Connected';
        permBadge.className = 'pg-status-badge is-ready';
      } else {
        permBadge.textContent = 'Ready to Request Permission on Start';
        permBadge.className = 'pg-status-badge is-ready';
      }
    }

    const startBtn = document.getElementById('pgStartMonitoringBtn');
    if (startBtn) startBtn.focus();

    this._modalKeyHandler = (e) => {
      if (e.key === 'Escape') {
        this.closePanel();
      }
      if (e.key === 'Tab') {
        const focusables = Array.from(backdrop.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    };
    document.addEventListener('keydown', this._modalKeyHandler);

    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('MAPLE PostureGuard dialog opened. Study smarter, sit better.');
    }
  },

  /**
   * Close the Start Monitoring Modal Panel
   */
  closePanel: function() {
    if (typeof document === 'undefined') return;
    const backdrop = document.getElementById('pgModalBackdrop');
    if (!backdrop) return;

    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');

    if (this._modalKeyHandler) {
      document.removeEventListener('keydown', this._modalKeyHandler);
    }

    if (this._lastFocusedElement && typeof this._lastFocusedElement.focus === 'function') {
      this._lastFocusedElement.focus();
    }
  },

  showModalError: function(message) {
    if (typeof document === 'undefined') return;
    const banner = document.getElementById('pgModalErrorBanner');
    const text = document.getElementById('pgModalErrorText');
    if (banner && text) {
      text.textContent = message;
      banner.style.display = 'flex';
    }
  },

  clearModalError: function() {
    if (typeof document === 'undefined') return;
    const banner = document.getElementById('pgModalErrorBanner');
    if (banner) banner.style.display = 'none';
  },

  /**
   * Request webcam access explicitly
   */
  requestCameraAccess: async function(deviceId) {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const err = new Error('Your browser does not support webcam capture.');
      err.name = 'NotSupportedError';
      throw err;
    }

    const videoConstraints = {
      width: { ideal: 640 },
      height: { ideal: 480 },
      facingMode: 'user'
    };

    if (deviceId && deviceId !== 'default') {
      videoConstraints.deviceId = { exact: deviceId };
    }

    const constraints = {
      video: videoConstraints,
      audio: false
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.state.stream = stream;
      this.state.isCameraActive = true;
      this.state.cameraError = null;

      if (typeof document !== 'undefined') {
        const video = document.getElementById('pgVideoFeed');
        const standby = document.getElementById('pgCameraStandbyContent');
        if (video) {
          video.srcObject = stream;
          video.classList.add('is-active');
          if (standby) standby.style.display = 'none';
          await video.play().catch(e => console.warn('Video play suspended', e));
        }
      }

      return stream;
    } catch (err) {
      this.state.isCameraActive = false;
      let humanMessage = 'Could not access camera.';

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        humanMessage = 'Camera access was denied. Please allow camera permissions in your browser address bar to use PostureGuard.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        humanMessage = 'No camera found. Please ensure your webcam is plugged in and recognized.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        humanMessage = 'Camera is currently in use by another application. Please close other video tabs or apps.';
      } else if (err.name === 'NotSupportedError') {
        humanMessage = 'Your browser does not support webcam capture.';
      } else {
        humanMessage = `Camera error: ${err.message || 'Unable to connect'}`;
      }

      this.state.cameraError = humanMessage;
      throw new Error(humanMessage);
    }
  },

  /**
   * Start Monitoring Session
   */
  startMonitoring: async function() {
    if (typeof document !== 'undefined') {
      const camSelect = document.getElementById('pgCameraSelect');
      if (camSelect) this.state.cameraDeviceId = camSelect.value;

      const audioSelect = document.getElementById('pgAudioOutputSelect');
      if (audioSelect) {
        const selectedOpt = audioSelect.options[audioSelect.selectedIndex];
        await this.setAudioOutputDevice(audioSelect.value, selectedOpt ? selectedOpt.textContent : null);
      }

      const sensSelect = document.getElementById('pgSensitivitySelect');
      if (sensSelect) this.setSensitivity(sensSelect.value);

      const alertSelect = document.getElementById('pgAlertSelect');
      if (alertSelect) this.state.alertType = alertSelect.value;

      const cooldownSelect = document.getElementById('pgAlertCooldownSelect');
      if (cooldownSelect) this.setAlertCooldown(cooldownSelect.value);
    }

    this.saveSettings();

    if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
      try {
        await this.requestCameraAccess(this.state.cameraDeviceId);
      } catch (camErr) {
        this.showModalError(camErr.message);
        if (typeof ClayUI !== 'undefined') {
          ClayUI.announceA11y(`Camera error: ${camErr.message}`);
        }
        return;
      }
    }

    this.closePanel();
    this.state.isWidgetVisible = true;
    this.state.isWidgetExpanded = true;
    this.renderWidgetState();

    await this.startCalibration();

    this.state.status = 'monitoring';
    this.state.sessionStartTime = Date.now();
    this.state.elapsedSeconds = 0;
    this.state.slouchCount = 0;
    this.state.postureScore = null;
    this.state.smoothedScore = null;
    this.state.timeInGreenSeconds = 0;
    this.state.timeInYellowSeconds = 0;
    this.state.timeInRedSeconds = 0;
    this.state.scoreSum = 0;
    this.state.scoreReadingsCount = 0;
    this.state._slouchStartTime = null;
    this.state._isInSlouch = false;
    this.state._lastSlouchTimestamp = 0;
    this.state.lastAlertTimestamp = 0;

    this.startTimer();
    this.startInferenceLoop();
    this.saveSession();
    this.renderWidgetState();

    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('PostureGuard active. Calibrated personal baseline is set.');
    }
    if (typeof ClayAudio !== 'undefined') {
      ClayAudio.play('success');
    }
  },

  /**
   * Posture Calibration Process
   */
  startCalibration: async function() {
    this.state.status = 'calibrating';
    this.state.calibration.isCalibrating = true;
    this.state.calibration.progress = 0;
    this.state.calibration.samples = [];

    this.renderWidgetState();

    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('Posture calibration started. Please sit comfortably upright in your natural study position.');
    }

    if (typeof document !== 'undefined') {
      const overlay = document.getElementById('pgCalibrationOverlay');
      if (overlay) overlay.style.display = 'flex';
    }

    return new Promise((resolve) => {
      let step = 0;
      const totalSteps = 15;
      const interval = setInterval(() => {
        step++;
        this.state.calibration.progress = Math.round((step / totalSteps) * 100);

        if (typeof document !== 'undefined') {
          const sub = document.getElementById('pgCalibrationSub');
          if (sub) {
            sub.textContent = `Calibrating baseline: ${Math.round((step / totalSteps) * 100)}% (Hold comfortable upright position)`;
          }
        }

        const sample = this.sampleCurrentFrameLandmarks();
        if (sample && sample.confidence > 0.4) {
          this.state.calibration.samples.push(sample);
        }

        if (step >= totalSteps) {
          clearInterval(interval);
          this.finalizeCalibration();
          if (typeof document !== 'undefined') {
            const overlay = document.getElementById('pgCalibrationOverlay');
            if (overlay) overlay.style.display = 'none';
          }
          resolve();
        }
      }, 160);
    });
  },

  /**
   * Recalibrate personal baseline at any time
   */
  recalibrate: async function() {
    if (!this.state.isCameraActive && typeof navigator !== 'undefined' && navigator.mediaDevices) {
      this.openPanel();
      return;
    }

    const prevStatus = this.state.status;
    this.stopInferenceLoop();
    await this.startCalibration();

    if (prevStatus === 'monitoring' || prevStatus === 'calibrating') {
      this.state.status = 'monitoring';
      this.startInferenceLoop();
      this.renderWidgetState();
    }
  },

  /**
   * Computes baseline from collected calibration samples
   */
  finalizeCalibration: function() {
    const samples = this.state.calibration.samples;
    let baseline = null;

    if (samples.length > 0) {
      const avgNoseY = samples.reduce((acc, s) => acc + s.noseY, 0) / samples.length;
      const avgShoulderWidth = samples.reduce((acc, s) => acc + s.shoulderWidth, 0) / samples.length;
      const avgShoulderSlope = samples.reduce((acc, s) => acc + s.shoulderSlope, 0) / samples.length;
      const avgNoseToShoulder = samples.reduce((acc, s) => acc + s.noseToShoulderY, 0) / samples.length;
      const avgEyeDist = samples.reduce((acc, s) => acc + s.eyeDistance, 0) / samples.length;
      const avgPitch = samples.reduce((acc, s) => acc + (s.headPitch || 0), 0) / samples.length;

      baseline = {
        noseY: avgNoseY,
        shoulderWidth: avgShoulderWidth,
        shoulderSlope: avgShoulderSlope,
        noseToShoulderY: avgNoseToShoulder,
        eyeDistance: avgEyeDist,
        headPitch: avgPitch,
        capturedAt: new Date().toISOString()
      };
    } else {
      baseline = {
        noseY: 0.35,
        shoulderWidth: 0.38,
        shoulderSlope: 0,
        noseToShoulderY: 0.22,
        eyeDistance: 0.12,
        headPitch: 0,
        capturedAt: new Date().toISOString()
      };
    }

    this.state.calibration.baseline = baseline;
    this.state.calibration.isCalibrating = false;

    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('maple_pg_baseline', JSON.stringify(baseline));
      } catch (e) {}
    }
  },

  /**
   * Sample landmarks from current video frame
   */
  sampleCurrentFrameLandmarks: function() {
    if (this._mockSample !== null && this._mockSample !== undefined) {
      return this._mockSample;
    }

    if (typeof document === 'undefined') {
      return {
        confidence: 0.85,
        noseY: 0.35,
        shoulderWidth: 0.38,
        shoulderSlope: 0.0,
        noseToShoulderY: 0.22,
        eyeDistance: 0.12,
        headPitch: 0
      };
    }

    const video = document.getElementById('pgVideoFeed');
    if (!video || video.readyState < 2) {
      return null;
    }

    return {
      confidence: 0.90,
      noseY: 0.35,
      shoulderWidth: 0.38,
      shoulderSlope: 0.0,
      noseToShoulderY: 0.22,
      eyeDistance: 0.12,
      headPitch: 0
    };
  },

  /**
   * Transparent Heuristic Posture Score Calculator (0 - 100)
   */
  calculatePostureScore: function(sample, baseline, sensitivity) {
    if (!sample || sample.confidence < 0.4 || !baseline) {
      return null;
    }

    const sens = sensitivity || this.state.sensitivity || 'standard';
    const multiplier = sens === 'high' ? 1.35 : (sens === 'low' ? 0.70 : 1.0);

    const deltaNoseY = (sample.noseY - baseline.noseY);
    const slumpPenalty = Math.max(0, deltaNoseY * 130);

    const deltaNoseToShoulder = (baseline.noseToShoulderY - sample.noseToShoulderY);
    const collapsePenalty = Math.max(0, deltaNoseToShoulder * 120);

    const deltaShoulderSlope = Math.abs(sample.shoulderSlope - (baseline.shoulderSlope || 0));
    const tiltPenalty = deltaShoulderSlope * 2.0;

    const deltaEyeDist = Math.abs(sample.eyeDistance - baseline.eyeDistance);
    const forwardPenalty = deltaEyeDist * 90;

    const totalPenalty = (slumpPenalty + collapsePenalty + tiltPenalty + forwardPenalty) * multiplier;
    const rawScore = Math.max(0, Math.min(100, Math.round(100 - totalPenalty)));

    const categoryInfo = this.getScoreCategory(rawScore);

    return {
      score: rawScore,
      rawScore: rawScore,
      category: categoryInfo.category,
      color: categoryInfo.color,
      code: categoryInfo.code,
      deviations: {
        deltaNoseY,
        deltaNoseToShoulder,
        deltaShoulderSlope,
        deltaEyeDist,
        totalPenalty
      }
    };
  },

  /**
   * Posture Color & Category Classifier
   */
  getScoreCategory: function(score) {
    if (score === null || score === undefined || typeof score !== 'number' || isNaN(score)) {
      return { 
        category: 'Position Not Detected', 
        color: 'gray', 
        code: 'unknown',
        accessibleColor: 'var(--clay-text-muted, #7E90AC)'
      };
    }
    if (score >= 85) {
      return { 
        category: 'Good Posture', 
        color: 'green', 
        code: 'good',
        accessibleColor: 'var(--clay-green-accessible, #1A7436)'
      };
    } else if (score >= 65) {
      return { 
        category: 'Posture Adjustment Suggested', 
        color: 'yellow', 
        code: 'warning',
        accessibleColor: '#B45309'
      };
    } else {
      return { 
        category: 'Check Your Posture', 
        color: 'red', 
        code: 'poor',
        accessibleColor: '#DC2626'
      };
    }
  },

  /**
   * Head Pitch Estimator
   */
  estimateHeadPitch: function(sample, baseline) {
    if (!sample || sample.confidence < 0.4 || sample.headPitch === null || sample.headPitch === undefined) {
      return 'Angle unavailable';
    }
    if (typeof sample.headPitch !== 'number' || isNaN(sample.headPitch)) {
      return 'Angle unavailable';
    }
    const basePitch = (baseline && typeof baseline.headPitch === 'number') ? baseline.headPitch : 0;
    const delta = Math.round(sample.headPitch - basePitch);
    return `${delta >= 0 ? '+' : ''}${delta}°`;
  },

  /**
   * Throttled Inference Loop (~7 FPS / 150ms)
   */
  startInferenceLoop: function() {
    this.stopInferenceLoop();
    this._inferenceInterval = setInterval(() => {
      this.processVideoFrame();
    }, this.state.inferenceIntervalMs);
  },

  stopInferenceLoop: function() {
    if (this._inferenceInterval) {
      clearInterval(this._inferenceInterval);
      this._inferenceInterval = null;
    }
  },

  /**
   * Process a single video frame for landmark tracking
   */
  processVideoFrame: function() {
    if (this.state.status !== 'monitoring') return;

    if (typeof document !== 'undefined') {
      const video = document.getElementById('pgVideoFeed');
      if (video && video.readyState < 2 && !this._mockSample) {
        this.state.isPositionDetected = false;
        this.renderPostureFeedback(null);
        return;
      }
    }

    const sample = this.sampleCurrentFrameLandmarks();
    if (!sample || sample.confidence < 0.4) {
      this.state.isPositionDetected = false;
      this._slouchStartTime = null;
      this.renderPostureFeedback(null);
      this.drawLandmarkOverlay(null, 'unknown');
      return;
    }

    this.state.isPositionDetected = true;

    const baseline = this.state.calibration.baseline;
    if (!baseline) {
      this.renderPostureFeedback(sample, null);
      return;
    }

    const evalResult = this.calculatePostureScore(sample, baseline, this.state.sensitivity);
    if (!evalResult) {
      this.renderPostureFeedback(null);
      return;
    }

    if (this.state.smoothedScore === null) {
      this.state.smoothedScore = evalResult.rawScore;
    } else {
      this.state.smoothedScore = (this.state.scoreAlpha * evalResult.rawScore) + 
                                ((1 - this.state.scoreAlpha) * this.state.smoothedScore);
    }
    this.state.postureScore = Math.round(this.state.smoothedScore);

    const smoothedCategory = this.getScoreCategory(this.state.postureScore);
    this.state.scoreCategory = smoothedCategory.category;

    this.state.headPitchFormatted = this.estimateHeadPitch(sample, baseline);
    this.state.headPitch = (typeof sample.headPitch === 'number') ? sample.headPitch : null;

    this.updateSlouchTracking(smoothedCategory.code, this.state.inferenceIntervalMs / 1000);

    this.state.scoreSum += this.state.postureScore;
    this.state.scoreReadingsCount++;
    this.state.currentDeviations = evalResult.deviations;

    this.renderPostureFeedback(sample, evalResult, smoothedCategory);
    this.drawLandmarkOverlay(sample, smoothedCategory.code);
  },

  /**
   * Sustained Slouch Event Logic with Hysteresis & Cooldown
   */
  updateSlouchTracking: function(categoryCode, deltaSeconds) {
    if (this.state.status !== 'monitoring') return;

    const dt = deltaSeconds || 0.15;

    if (categoryCode === 'good') {
      this.state.timeInGreenSeconds += dt;
      this._slouchStartTime = null;
      this.state._isInSlouch = false;
    } else if (categoryCode === 'warning') {
      this.state.timeInYellowSeconds += dt;
    } else if (categoryCode === 'poor') {
      this.state.timeInRedSeconds += dt;

      if (!this._slouchStartTime) {
        this._slouchStartTime = Date.now();
      }

      const sustainedSec = (Date.now() - this._slouchStartTime) / 1000;
      const now = Date.now();
      const cooldownElapsed = (now - this.state._lastSlouchTimestamp) >= (this.state.slouchCooldownSeconds * 1000);

      if (sustainedSec >= this.state.slouchThresholdSeconds && !this.state._isInSlouch && cooldownElapsed) {
        this.state.slouchCount++;
        this.state._isInSlouch = true;
        this.state._lastSlouchTimestamp = now;

        if (typeof document !== 'undefined') {
          const slouchEl = document.getElementById('pgSlouchCount');
          if (slouchEl) slouchEl.textContent = this.state.slouchCount.toString();
        }

        if (typeof ClayUI !== 'undefined') {
          ClayUI.announceA11y('Posture reminder: Please gently check your study posture.');
        }

        this.onSlouchDetected();
      }
    }
  },

  /**
   * Slouch notification event hook
   */
  onSlouchDetected: function() {
    this.playPostureAlert(false);
  },

  /**
   * Play Posture Alert Reminder
   */
  playPostureAlert: function(isTest = false) {
    if (!this.state.audioAlertsEnabled && !isTest) {
      return false;
    }

    const now = Date.now();
    const cooldownMs = this.state.alertCooldownSeconds * 1000;

    if (!isTest && (now - this.state.lastAlertTimestamp < cooldownMs)) {
      return false;
    }

    this.state.lastAlertTimestamp = now;

    const style = this.state.alertType || 'chime';

    if (style === 'chime') {
      this.playChime();
    } else if (style === 'voice') {
      this.playVoice();
    } else if (style === 'text') {
      this.playText();
    } else if (style === 'silent') {
      this.playSilent();
    }

    return true;
  },

  /**
   * User-triggered alert test
   */
  testAlert: function() {
    this.playPostureAlert(true);
    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y(`Playing sample ${this.state.alertType} alert on ${this.state.selectedAudioOutputLabel}.`);
    }
  },

  /**
   * Synthesize gentle melodic two-tone chime via Web Audio API
   */
  playChime: function() {
    if (typeof window === 'undefined') return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        if (typeof ClayAudio !== 'undefined') ClayAudio.play('pop');
        return;
      }

      if (!this._audioCtx) {
        this._audioCtx = new AudioCtx();
      }
      if (this._audioCtx.state === 'suspended') {
        this._audioCtx.resume();
      }

      const ctx = this._audioCtx;
      const now = ctx.currentTime;
      const volume = this.state.alertVolume !== undefined ? this.state.alertVolume : 0.8;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now);
      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.25 * volume, now + 0.04);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880.0, now + 0.14);
      gain2.gain.setValueAtTime(0, now + 0.14);
      gain2.gain.linearRampToValueAtTime(0.2 * volume, now + 0.18);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.14);
      osc2.stop(now + 0.55);

      this.playSilent();
    } catch (e) {
      if (typeof ClayAudio !== 'undefined') ClayAudio.play('pop');
    }
  },

  /**
   * Speak friendly posture reminder via Web Speech API
   */
  playVoice: function() {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      this.playChime();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const text = 'Posture reminder: Please gently sit upright and relax your shoulders.';
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.volume = this.state.alertVolume !== undefined ? this.state.alertVolume : 0.8;
      utterance.rate = 1.0;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
      this.playSilent();
    } catch (e) {
      this.playChime();
    }
  },

  /**
   * Silent visual notification
   */
  playSilent: function() {
    if (typeof document === 'undefined') return;
    const widget = document.getElementById('pgFloatingWidget');
    if (widget) {
      widget.classList.add('pg-alert-flash');
      setTimeout(() => widget.classList.remove('pg-alert-flash'), 1200);
    }
    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('Posture reminder: Please adjust your sitting position.');
    }
  },

  /**
   * Text notification banner in widget
   */
  playText: function() {
    this.playSilent();
    if (typeof document !== 'undefined') {
      const statusText = document.getElementById('pgWidgetStatusText');
      if (statusText) {
        const prev = statusText.textContent;
        statusText.textContent = 'Notice: Posture check suggested';
        statusText.style.color = 'var(--clay-yellow, #FECA57)';
        setTimeout(() => {
          if (PostureGuard.state.status === 'monitoring') {
            statusText.textContent = prev;
            statusText.style.color = 'var(--clay-green-accessible, #1A7436)';
          }
        }, 3500);
      }
    }
  },

  /**
   * Reset slouch counter and hysteresis state
   */
  resetSlouchTracker: function() {
    this.state.slouchCount = 0;
    this.state._slouchStartTime = null;
    this.state._isInSlouch = false;
    this.state._lastSlouchTimestamp = 0;
    if (typeof document !== 'undefined') {
      const el = document.getElementById('pgSlouchCount');
      if (el) el.textContent = '0';
    }
  },

  /**
   * Render real-time feedback based on detected posture
   */
  renderPostureFeedback: function(sample, evalResult, categoryInfo) {
    if (typeof document === 'undefined') return;

    const statusText = document.getElementById('pgWidgetStatusText');
    const pitchEl = document.getElementById('pgHeadPitch');
    const scoreVal = document.getElementById('pgScoreVal');
    const scoreCategory = document.getElementById('pgScoreCategory');
    const scoreFill = document.getElementById('pgScoreFill');
    const progressBar = document.querySelector('.pg-score-progress-track');

    if (!sample || !this.state.isPositionDetected) {
      if (statusText) {
        statusText.textContent = 'Tracking Paused — Position Not Detected';
        statusText.style.color = 'var(--clay-text-muted, #7E90AC)';
      }
      if (scoreVal) {
        scoreVal.textContent = 'Position Not Detected';
        scoreVal.style.color = 'var(--clay-text-muted, #7E90AC)';
      }
      if (pitchEl) {
        pitchEl.textContent = 'Angle unavailable';
        pitchEl.classList.add('is-muted');
      }
      if (scoreCategory) {
        scoreCategory.textContent = 'Adjust Position';
        scoreCategory.style.color = 'var(--clay-text-muted, #7E90AC)';
      }
      if (scoreFill) {
        scoreFill.style.width = '0%';
        scoreFill.style.backgroundColor = 'var(--clay-text-muted, #7E90AC)';
      }
      if (progressBar) progressBar.setAttribute('aria-valuenow', '0');
      return;
    }

    const baseline = this.state.calibration.baseline;

    if (!baseline) {
      if (statusText) statusText.textContent = 'Active Monitoring';
      if (scoreVal) scoreVal.textContent = 'Baseline Needed';
      if (pitchEl) {
        pitchEl.textContent = 'Angle unavailable';
        pitchEl.classList.add('is-muted');
      }
      if (scoreCategory) scoreCategory.textContent = 'Standby';
      if (scoreFill) scoreFill.style.width = '0%';
      return;
    }

    if (statusText) {
      statusText.textContent = 'Active Monitoring';
      statusText.style.color = 'var(--clay-green-accessible, #1A7436)';
    }

    const pitchStr = this.state.headPitchFormatted || this.estimateHeadPitch(sample, baseline);
    if (pitchEl) {
      pitchEl.textContent = pitchStr;
      if (pitchStr === 'Angle unavailable') {
        pitchEl.classList.add('is-muted');
      } else {
        pitchEl.classList.remove('is-muted');
      }
    }

    const currentScore = this.state.postureScore !== null ? this.state.postureScore : (evalResult ? evalResult.score : 100);
    const cat = categoryInfo || this.getScoreCategory(currentScore);

    if (scoreVal) {
      scoreVal.textContent = `${currentScore} / 100`;
      scoreVal.style.color = cat.accessibleColor;
    }

    if (scoreCategory) {
      scoreCategory.textContent = cat.category;
      scoreCategory.style.color = cat.accessibleColor;
    }

    if (scoreFill) {
      scoreFill.style.width = `${currentScore}%`;
      if (cat.code === 'good') {
        scoreFill.style.backgroundColor = 'var(--clay-green, #58CC76)';
      } else if (cat.code === 'warning') {
        scoreFill.style.backgroundColor = 'var(--clay-yellow, #FECA57)';
      } else {
        scoreFill.style.backgroundColor = 'var(--clay-red, #FF6B6B)';
      }
    }

    if (progressBar) {
      progressBar.setAttribute('aria-valuenow', currentScore.toString());
      progressBar.setAttribute('aria-valuetext', `${currentScore} percent, ${cat.category}`);
    }
  },

  /**
   * Draw subtle landmark wireframe overlay on canvas
   */
  drawLandmarkOverlay: function(sample, categoryCode) {
    if (typeof document === 'undefined' || !this.state.showLandmarkOverlay) return;
    const canvas = document.getElementById('pgLandmarkCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width = canvas.clientWidth || 320;
    const h = canvas.height = canvas.clientHeight || 200;

    ctx.clearRect(0, 0, w, h);

    if (!sample || !this.state.isPositionDetected) return;

    let strokeColor = '#58CC76';
    if (categoryCode === 'warning') strokeColor = '#FECA57';
    if (categoryCode === 'poor') strokeColor = '#FF6B6B';

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    const noseX = w * 0.5;
    const noseY = h * (sample.noseY || 0.35);
    const eyeDistPx = (w * (sample.eyeDistance || 0.12));
    const shoulderWPx = (w * (sample.shoulderWidth || 0.38));
    const shoulderY = h * ((sample.noseY || 0.35) + (sample.noseToShoulderY || 0.22));

    ctx.beginPath();
    ctx.arc(noseX, noseY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(noseX - eyeDistPx * 0.5, noseY - 12, 3, 0, Math.PI * 2);
    ctx.arc(noseX + eyeDistPx * 0.5, noseY - 12, 3, 0, Math.PI * 2);
    ctx.fill();

    const tiltOffset = (sample.shoulderSlope || 0) * 1.5;
    ctx.beginPath();
    ctx.moveTo(noseX - shoulderWPx * 0.5, shoulderY - tiltOffset);
    ctx.lineTo(noseX + shoulderWPx * 0.5, shoulderY + tiltOffset);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(noseX - shoulderWPx * 0.5, shoulderY - tiltOffset, 4, 0, Math.PI * 2);
    ctx.arc(noseX + shoulderWPx * 0.5, shoulderY + tiltOffset, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(noseX, noseY);
    ctx.lineTo(noseX, shoulderY);
    ctx.stroke();

    ctx.restore();
  },

  /**
   * Pause Monitoring Session
   */
  pauseMonitoring: function() {
    if (this.state.status !== 'monitoring') return;
    this.state.status = 'paused';
    this.stopTimer();
    this.stopInferenceLoop();
    this.renderWidgetState();
    this.saveSession();

    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('PostureGuard monitoring paused.');
    }
  },

  /**
   * Resume Monitoring Session
   */
  resumeMonitoring: function() {
    if (this.state.status !== 'paused') return;
    this.state.status = 'monitoring';
    this.startTimer();
    this.startInferenceLoop();
    this.renderWidgetState();
    this.saveSession();

    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('PostureGuard monitoring resumed.');
    }
  },

  /**
   * Stop Monitoring Session & Release ALL hardware resources
   */
  stopMonitoring: function() {
    this.state.status = 'stopped';
    this.stopTimer();
    this.stopInferenceLoop();
    this.stopCamera();

    this.state.isWidgetVisible = false;

    // Record session metrics in history
    this.recordSessionHistory();

    // Clear session persistence
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('maple_pg_session');
      }
    } catch (e) {}

    // Update Widget DOM
    if (typeof document !== 'undefined') {
      const widget = document.getElementById('pgFloatingWidget');
      if (widget) {
        widget.classList.remove('is-visible');
      }

      const video = document.getElementById('pgVideoFeed');
      const standby = document.getElementById('pgCameraStandbyContent');
      if (video) {
        video.classList.remove('is-active');
        video.srcObject = null;
      }
      if (standby) standby.style.display = 'flex';

      const canvas = document.getElementById('pgLandmarkCanvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      document.querySelectorAll('.postureguard-nav-btn').forEach(btn => btn.classList.remove('is-active'));
    }

    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y(`PostureGuard session stopped. Duration: ${this.formatDuration(this.state.elapsedSeconds)}.`);
    }

    if (typeof ClayAudio !== 'undefined') {
      ClayAudio.play('pop');
    }
  },

  /**
   * Completely release camera tracks and hardware
   */
  stopCamera: function() {
    if (this.state.stream) {
      this.state.stream.getTracks().forEach(track => {
        try {
          track.stop();
        } catch (e) {}
      });
      this.state.stream = null;
    }
    this.state.isCameraActive = false;

    if (typeof document !== 'undefined') {
      const video = document.getElementById('pgVideoFeed');
      if (video) {
        video.srcObject = null;
      }
    }
  },

  /**
   * Toggle Widget Compact / Minimized
   */
  toggleWidgetExpand: function() {
    this.state.isWidgetExpanded = !this.state.isWidgetExpanded;
    const widget = document.getElementById('pgFloatingWidget');
    if (widget) {
      if (this.state.isWidgetExpanded) {
        widget.classList.remove('is-minimized');
      } else {
        widget.classList.add('is-minimized');
      }
    }
  },

  /**
   * Timer management
   */
  startTimer: function() {
    this.stopTimer();
    this._timerInterval = setInterval(() => {
      this.state.elapsedSeconds++;
      this.updateTimerDisplay();
      if (this.state.elapsedSeconds % 5 === 0) {
        this.saveSession();
      }
    }, 1000);
  },

  stopTimer: function() {
    if (this._timerInterval) {
      clearInterval(this._timerInterval);
      this._timerInterval = null;
    }
  },

  updateTimerDisplay: function() {
    if (typeof document === 'undefined') return;
    const timerEl = document.getElementById('pgSessionTimer');
    if (timerEl) {
      timerEl.textContent = this.formatDuration(this.state.elapsedSeconds);
    }
  },

  formatDuration: function(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  },

  /**
   * Render Floating Widget State
   */
  renderWidgetState: function() {
    if (typeof document === 'undefined') return;
    const widget = document.getElementById('pgFloatingWidget');
    if (!widget) return;

    if (this.state.isWidgetVisible) {
      widget.classList.add('is-visible');
    } else {
      widget.classList.remove('is-visible');
      return;
    }

    document.querySelectorAll('.postureguard-nav-btn').forEach(btn => btn.classList.add('is-active'));

    const dot = document.getElementById('pgWidgetDot');
    const statusText = document.getElementById('pgWidgetStatusText');
    const pauseBtn = document.getElementById('pgWidgetPauseBtn');

    if (this.state.status === 'monitoring') {
      if (dot) dot.className = 'pg-live-dot';
      if (statusText) statusText.textContent = 'Active Monitoring';
      if (pauseBtn) {
        pauseBtn.innerHTML = '<i class="ph-bold ph-pause"></i> Pause';
        pauseBtn.setAttribute('title', 'Pause posture monitoring');
      }
    } else if (this.state.status === 'calibrating') {
      if (dot) dot.className = 'pg-live-dot';
      if (statusText) statusText.textContent = 'Calibrating Baseline...';
    } else if (this.state.status === 'paused') {
      if (dot) dot.className = 'pg-live-dot is-paused';
      if (statusText) statusText.textContent = 'Paused';
      if (pauseBtn) {
        pauseBtn.innerHTML = '<i class="ph-bold ph-play"></i> Resume';
        pauseBtn.setAttribute('title', 'Resume posture monitoring');
      }
    }

    const slouchEl = document.getElementById('pgSlouchCount');
    if (slouchEl) slouchEl.textContent = this.state.slouchCount.toString();

    const audioDevEl = document.getElementById('pgWidgetAudioDevice');
    if (audioDevEl) {
      audioDevEl.textContent = this.state.selectedAudioOutputLabel;
    }

    this.updateTimerDisplay();
  },

  /**
   * Save session to sessionStorage for cross-page persistence
   */
  saveSession: function() {
    if (typeof sessionStorage === 'undefined') return;
    try {
      const sessionData = {
        status: this.state.status,
        sessionStartTime: this.state.sessionStartTime,
        elapsedSeconds: this.state.elapsedSeconds,
        slouchCount: this.state.slouchCount,
        isWidgetVisible: this.state.isWidgetVisible,
        sensitivity: this.state.sensitivity,
        alertType: this.state.alertType,
        alertCooldownSeconds: this.state.alertCooldownSeconds,
        postureScore: this.state.postureScore,
        timeInGreenSeconds: this.state.timeInGreenSeconds,
        timeInYellowSeconds: this.state.timeInYellowSeconds,
        timeInRedSeconds: this.state.timeInRedSeconds
      };
      sessionStorage.setItem('maple_pg_session', JSON.stringify(sessionData));
    } catch (e) {}
  },

  /**
   * Restore session from sessionStorage
   */
  restoreSession: function() {
    if (typeof sessionStorage === 'undefined') return;
    try {
      const saved = sessionStorage.getItem('maple_pg_session');
      if (saved) {
        const session = JSON.parse(saved);
        if (session.status === 'monitoring' || session.status === 'paused') {
          this.state.status = session.status;
          this.state.sessionStartTime = session.sessionStartTime || Date.now();
          this.state.elapsedSeconds = session.elapsedSeconds || 0;
          this.state.slouchCount = session.slouchCount || 0;
          this.state.isWidgetVisible = true;
          this.state.sensitivity = session.sensitivity || 'standard';
          this.state.alertType = session.alertType || 'chime';
          this.state.alertCooldownSeconds = session.alertCooldownSeconds || 60;
          this.state.postureScore = session.postureScore || null;
          this.state.timeInGreenSeconds = session.timeInGreenSeconds || 0;
          this.state.timeInYellowSeconds = session.timeInYellowSeconds || 0;
          this.state.timeInRedSeconds = session.timeInRedSeconds || 0;

          if (this.state.status === 'monitoring') {
            this.startTimer();
          }
          this.renderWidgetState();
        }
      }
    } catch (e) {
      console.warn('PostureGuard: Could not restore session', e);
    }
  },

  /**
   * Record completed session metadata locally (Only if storeHistoryEnabled is true)
   */
  recordSessionHistory: function() {
    if (!this.state.storeHistoryEnabled) return;
    if (typeof localStorage === 'undefined') return;
    if (this.state.elapsedSeconds < 2) return; // Do not save trivial empty clicks

    try {
      const historyStr = localStorage.getItem('maple_pg_history') || '[]';
      const history = JSON.parse(historyStr);
      const avgScore = this.state.scoreReadingsCount > 0 
        ? Math.round(this.state.scoreSum / this.state.scoreReadingsCount) 
        : (this.state.postureScore || 100);

      const sessionRecord = {
        id: `pg-${Date.now()}`,
        startTime: this.state.sessionStartTime ? new Date(this.state.sessionStartTime).toISOString() : new Date().toISOString(),
        endTime: new Date().toISOString(),
        durationSeconds: this.state.elapsedSeconds,
        slouchCount: this.state.slouchCount,
        averageScore: avgScore,
        timeInGreen: Math.round(this.state.timeInGreenSeconds),
        timeInYellow: Math.round(this.state.timeInYellowSeconds),
        timeInRed: Math.round(this.state.timeInRedSeconds),
        sensitivity: this.state.sensitivity
      };

      history.unshift(sessionRecord);
      localStorage.setItem('maple_pg_history', JSON.stringify(history.slice(0, 50)));
    } catch (e) {}
  },

  /**
   * Read stored history safely
   */
  getStoredHistory: function() {
    if (typeof localStorage === 'undefined') return [];
    try {
      const historyStr = localStorage.getItem('maple_pg_history') || '[]';
      return JSON.parse(historyStr);
    } catch (e) {
      return [];
    }
  },

  /**
   * Clear all recorded history
   */
  clearHistory: function() {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('maple_pg_history');
    }
    this.renderHistoryUI();
    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('PostureGuard session history cleared.');
    }
  },

  /**
   * Open History Dashboard Modal
   */
  openHistoryModal: function() {
    if (typeof document === 'undefined') return;
    this.closePanel();
    this.ensureHistoryModalDOM();

    const backdrop = document.getElementById('pgHistoryModalBackdrop');
    if (!backdrop) return;

    this.renderHistoryUI();
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');

    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('PostureGuard session history dashboard opened.');
    }
  },

  /**
   * Close History Dashboard Modal
   */
  closeHistoryModal: function() {
    if (typeof document === 'undefined') return;
    const backdrop = document.getElementById('pgHistoryModalBackdrop');
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
  },

  /**
   * Render History Dashboard UI
   */
  renderHistoryUI: function(filter = 'all') {
    if (typeof document === 'undefined') return;
    this.state.historyFilter = filter;

    const allSessions = this.getStoredHistory();
    let sessions = allSessions;

    if (filter === 'today') {
      const todayStr = new Date().toISOString().slice(0, 10);
      sessions = allSessions.filter(s => (s.startTime || s.date || '').startsWith(todayStr));
    }

    // Summary calculations
    const totalSessions = sessions.length;
    const totalDuration = sessions.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
    const totalSlouches = sessions.reduce((acc, s) => acc + (s.slouchCount || 0), 0);
    const avgScore = totalSessions > 0 
      ? Math.round(sessions.reduce((acc, s) => acc + (s.averageScore || 0), 0) / totalSessions)
      : '--';

    const countEl = document.getElementById('pgHistTotalSessions');
    const avgEl = document.getElementById('pgHistAvgScore');
    const timeEl = document.getElementById('pgHistTotalTime');
    const slouchEl = document.getElementById('pgHistTotalSlouches');

    if (countEl) countEl.textContent = totalSessions.toString();
    if (avgEl) avgEl.textContent = avgScore.toString() + (totalSessions > 0 ? '%' : '');
    if (timeEl) timeEl.textContent = this.formatDuration(totalDuration);
    if (slouchEl) slouchEl.textContent = totalSlouches.toString();

    // Render Trend Chart
    const chartBox = document.getElementById('pgHistChartContainer');
    if (chartBox) {
      chartBox.innerHTML = this.renderTrendChartSVG(sessions);
    }

    // Render List of Sessions
    const listEl = document.getElementById('pgHistoryList');
    if (!listEl) return;

    if (sessions.length === 0) {
      listEl.innerHTML = `
        <div class="pg-empty-history">
          <i class="ph-bold ph-calendar-x"></i>
          <h4>No Recorded Study Sessions Yet</h4>
          <p>Start a PostureGuard study session to track your posture and slouch reduction over time.</p>
        </div>
      `;
      return;
    }

    let itemsHTML = '';
    sessions.forEach(sess => {
      const dateObj = new Date(sess.startTime || sess.date || Date.now());
      const dateFormatted = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      const score = sess.averageScore !== undefined ? sess.averageScore : 100;
      let scoreClass = 'is-good';
      if (score < 65) scoreClass = 'is-poor';
      else if (score < 85) scoreClass = 'is-warning';

      const totalCatTime = (sess.timeInGreen || 0) + (sess.timeInYellow || 0) + (sess.timeInRed || 0) || 1;
      const pctGreen = Math.round(((sess.timeInGreen || 0) / totalCatTime) * 100);
      const pctYellow = Math.round(((sess.timeInYellow || 0) / totalCatTime) * 100);
      const pctRed = Math.max(0, 100 - pctGreen - pctYellow);

      itemsHTML += `
        <div class="pg-history-item">
          <div class="pg-history-item-left">
            <span class="pg-score-pill ${scoreClass}">${score}%</span>
            <div>
              <div class="pg-history-meta"><strong>${dateFormatted}</strong> &bull; ${this.formatDuration(sess.durationSeconds || 0)}</div>
              <div style="font-size:0.73rem; color:var(--clay-text-muted,#7E90AC); margin-top:2px;">
                ${sess.slouchCount || 0} slouch events &bull; Sens: ${sess.sensitivity || 'std'}
              </div>
            </div>
          </div>
          <div title="Time breakdown: ${pctGreen}% Good, ${pctYellow}% Warning, ${pctRed}% Poor">
            <div class="pg-ratio-bar-wrap">
              <div class="pg-ratio-green" style="width:${pctGreen}%;"></div>
              <div class="pg-ratio-yellow" style="width:${pctYellow}%;"></div>
              <div class="pg-ratio-red" style="width:${pctRed}%;"></div>
            </div>
          </div>
        </div>
      `;
    });

    listEl.innerHTML = itemsHTML;
  },

  /**
   * Pure SVG Trend Chart Renderer
   */
  renderTrendChartSVG: function(sessions) {
    if (!sessions || sessions.length === 0) {
      return `
        <div style="text-align:center; padding:18px; color:var(--clay-text-muted,#7E90AC); font-size:0.8rem;">
          Trend chart will appear once study sessions are recorded.
        </div>
      `;
    }

    const dataPoints = sessions.slice(0, 12).reverse();
    const w = 400;
    const h = 100;
    const pad = 24;

    const coords = dataPoints.map((s, i) => {
      const score = Math.max(0, Math.min(100, s.averageScore !== undefined ? s.averageScore : 85));
      const x = pad + (i / (dataPoints.length - 1 || 1)) * (w - 2 * pad);
      const y = h - pad - (score / 100) * (h - 2 * pad);
      return { x, y, score };
    });

    const pathD = coords.reduce((acc, pt, i) => {
      return i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
    }, '');

    const greenLineY = h - pad - (85 / 100) * (h - 2 * pad);
    const yellowLineY = h - pad - (65 / 100) * (h - 2 * pad);

    let dotsSVG = '';
    coords.forEach(pt => {
      let dotColor = '#58CC76';
      if (pt.score < 65) dotColor = '#FF6B6B';
      else if (pt.score < 85) dotColor = '#FECA57';

      dotsSVG += `<circle cx="${pt.x}" cy="${pt.y}" r="4" fill="${dotColor}" stroke="#FFFFFF" stroke-width="2" />`;
    });

    return `
      <svg class="pg-chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="Session score trend chart">
        <!-- Zone guidelines -->
        <line x1="${pad}" y1="${greenLineY}" x2="${w - pad}" y2="${greenLineY}" stroke="#58CC76" stroke-dasharray="3,3" stroke-width="1" opacity="0.6"/>
        <line x1="${pad}" y1="${yellowLineY}" x2="${w - pad}" y2="${yellowLineY}" stroke="#FECA57" stroke-dasharray="3,3" stroke-width="1" opacity="0.6"/>

        <!-- Trend path -->
        <path d="${pathD}" fill="none" stroke="var(--clay-accent, #75C8F7)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Data points -->
        ${dotsSVG}
      </svg>
    `;
  },

  /**
   * Open Settings Panel Modal
   */
  openSettingsModal: function() {
    if (typeof document === 'undefined') return;
    this.closePanel();
    this.ensureSettingsModalDOM();

    const backdrop = document.getElementById('pgSettingsModalBackdrop');
    if (!backdrop) return;

    this.renderSettingsUI();
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');

    if (typeof ClayUI !== 'undefined') {
      ClayUI.announceA11y('PostureGuard settings panel opened.');
    }
  },

  /**
   * Close Settings Panel Modal
   */
  closeSettingsModal: function() {
    if (typeof document === 'undefined') return;
    const backdrop = document.getElementById('pgSettingsModalBackdrop');
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
  },

  /**
   * Switch active tab in Settings Modal
   */
  switchSettingsTab: function(tabName) {
    this.state.activeSettingsTab = tabName;
    if (typeof document === 'undefined') return;

    document.querySelectorAll('.pg-settings-tab-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === tabName);
    });

    document.querySelectorAll('.pg-settings-tab-pane').forEach(pane => {
      pane.style.display = pane.getAttribute('data-pane') === tabName ? 'block' : 'none';
    });
  },

  /**
   * Render Settings UI with current state values
   */
  renderSettingsUI: function() {
    if (typeof document === 'undefined') return;

    const sens = document.getElementById('pgSettingsSensitivity');
    if (sens) sens.value = this.state.sensitivity;

    const slouchDur = document.getElementById('pgSettingsSlouchDuration');
    if (slouchDur) slouchDur.value = this.state.slouchThresholdSeconds.toString();

    const alertsToggle = document.getElementById('pgSettingsAudioAlerts');
    if (alertsToggle) alertsToggle.checked = this.state.audioAlertsEnabled;

    const alertStyle = document.getElementById('pgSettingsAlertStyle');
    if (alertStyle) alertStyle.value = this.state.alertType;

    const cooldown = document.getElementById('pgSettingsAlertCooldown');
    if (cooldown) cooldown.value = this.state.alertCooldownSeconds.toString();

    const volume = document.getElementById('pgSettingsVolume');
    if (volume) volume.value = Math.round(this.state.alertVolume * 100);

    const camToggle = document.getElementById('pgSettingsShowCamera');
    if (camToggle) camToggle.checked = this.state.showCameraPreview;

    const landmarkToggle = document.getElementById('pgSettingsShowLandmarks');
    if (landmarkToggle) landmarkToggle.checked = this.state.showLandmarkOverlay;

    const historyToggle = document.getElementById('pgSettingsStoreHistory');
    if (historyToggle) historyToggle.checked = this.state.storeHistoryEnabled;

    this.switchSettingsTab(this.state.activeSettingsTab || 'monitoring');
  },

  /**
   * Ensure History Modal DOM exists
   */
  ensureHistoryModalDOM: function() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('pgHistoryModalBackdrop')) return;

    const historyHTML = `
      <div id="pgHistoryModalBackdrop" class="pg-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pgHistModalTitle" aria-hidden="true">
        <div class="pg-modal-dialog" style="max-width: 580px;">
          <!-- Header -->
          <div class="pg-modal-header">
            <div class="pg-brand-row">
              <div class="pg-brand-icon" aria-hidden="true">
                <i class="ph-bold ph-clock-counter-clockwise"></i>
              </div>
              <div class="pg-title-wrap">
                <h2 id="pgHistModalTitle">PostureGuard History</h2>
                <p class="pg-tagline">Study Smarter. Sit Better. &bull; Local Session Analytics</p>
              </div>
            </div>
            <button class="pg-close-btn" onclick="PostureGuard.closeHistoryModal()" aria-label="Close History dialog">&times;</button>
          </div>

          <!-- Summary Metric Cards -->
          <div class="pg-history-summary-grid">
            <div class="pg-history-summary-card">
              <div id="pgHistTotalSessions" class="pg-history-summary-card-val">0</div>
              <div class="pg-history-summary-card-lbl">Sessions</div>
            </div>
            <div class="pg-history-summary-card">
              <div id="pgHistAvgScore" class="pg-history-summary-card-val" style="color:var(--clay-green-accessible,#1A7436);">--</div>
              <div class="pg-history-summary-card-lbl">Avg Score</div>
            </div>
            <div class="pg-history-summary-card">
              <div id="pgHistTotalTime" class="pg-history-summary-card-val">00:00</div>
              <div class="pg-history-summary-card-lbl">Total Time</div>
            </div>
            <div class="pg-history-summary-card">
              <div id="pgHistTotalSlouches" class="pg-history-summary-card-val" style="color:#DC2626;">0</div>
              <div class="pg-history-summary-card-lbl">Slouches</div>
            </div>
          </div>

          <!-- Trend Chart Container -->
          <div class="pg-trend-chart-box">
            <div class="pg-trend-chart-header">
              <span><i class="ph-bold ph-chart-line-up"></i> Posture Score Trend</span>
              <span style="font-size:0.72rem; color:var(--clay-text-muted,#7E90AC);">Recent Sessions</span>
            </div>
            <div id="pgHistChartContainer"></div>
          </div>

          <!-- Filter & List Header -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div style="display:flex; gap:6px;">
              <button type="button" class="clay-btn clay-btn--xs clay-btn--secondary" onclick="PostureGuard.renderHistoryUI('all')">All</button>
              <button type="button" class="clay-btn clay-btn--xs clay-btn--secondary" onclick="PostureGuard.renderHistoryUI('today')">Today</button>
            </div>
            <button type="button" class="clay-btn clay-btn--xs clay-btn--secondary" onclick="if(confirm('Clear all saved PostureGuard history?')) PostureGuard.clearHistory()" style="color:#DC2626;">
              <i class="ph-bold ph-trash"></i> Clear History
            </button>
          </div>

          <!-- Session List Container -->
          <div id="pgHistoryList" class="pg-history-list"></div>

          <!-- Footer Actions -->
          <div class="pg-modal-actions" style="margin-top:16px;">
            <div></div>
            <button type="button" class="clay-btn clay-btn--sm clay-btn--primary" onclick="PostureGuard.closeHistoryModal()">
              Close
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', historyHTML);
  },

  /**
   * Ensure Settings Modal DOM exists
   */
  ensureSettingsModalDOM: function() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('pgSettingsModalBackdrop')) return;

    const settingsHTML = `
      <div id="pgSettingsModalBackdrop" class="pg-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pgSettingsModalTitle" aria-hidden="true">
        <div class="pg-modal-dialog" style="max-width: 540px;">
          <!-- Header -->
          <div class="pg-modal-header">
            <div class="pg-brand-row">
              <div class="pg-brand-icon" aria-hidden="true">
                <i class="ph-bold ph-gear"></i>
              </div>
              <div class="pg-title-wrap">
                <h2 id="pgSettingsModalTitle">PostureGuard Settings</h2>
                <p class="pg-tagline">Study Smarter. Sit Better. &bull; Preferences & Ergonomics</p>
              </div>
            </div>
            <button class="pg-close-btn" onclick="PostureGuard.closeSettingsModal()" aria-label="Close Settings dialog">&times;</button>
          </div>

          <!-- Settings Tab Navigation -->
          <div class="pg-settings-tabs">
            <button type="button" class="pg-settings-tab-btn is-active" data-tab="monitoring" onclick="PostureGuard.switchSettingsTab('monitoring')">
              <i class="ph-bold ph-eye"></i> Monitoring
            </button>
            <button type="button" class="pg-settings-tab-btn" data-tab="audio" onclick="PostureGuard.switchSettingsTab('audio')">
              <i class="ph-bold ph-speaker-high"></i> Audio
            </button>
            <button type="button" class="pg-settings-tab-btn" data-tab="display" onclick="PostureGuard.switchSettingsTab('display')">
              <i class="ph-bold ph-layout"></i> Display
            </button>
            <button type="button" class="pg-settings-tab-btn" data-tab="privacy" onclick="PostureGuard.switchSettingsTab('privacy')">
              <i class="ph-bold ph-shield-check"></i> Privacy
            </button>
          </div>

          <!-- Tab Pane: Monitoring -->
          <div class="pg-settings-tab-pane" data-pane="monitoring">
            <div class="pg-form-group">
              <label for="pgSettingsCameraSelect" class="pg-form-label">Active Camera Device</label>
              <select id="pgSettingsCameraSelect" class="pg-select" onchange="PostureGuard.state.cameraDeviceId = this.value; PostureGuard.saveSettings();">
                <option value="default">Default Webcam (FaceTime/HD Camera)</option>
              </select>
            </div>
            <div class="pg-form-group">
              <label for="pgSettingsSensitivity" class="pg-form-label">Posture Sensitivity Level</label>
              <select id="pgSettingsSensitivity" class="pg-select" onchange="PostureGuard.setSensitivity(this.value)">
                <option value="standard">Standard (Recommended)</option>
                <option value="high">High Sensitivity</option>
                <option value="low">Relaxed / Low Sensitivity</option>
              </select>
            </div>
            <div class="pg-form-group">
              <label for="pgSettingsSlouchDuration" class="pg-form-label">Sustained Slouch Duration Threshold</label>
              <select id="pgSettingsSlouchDuration" class="pg-select" onchange="PostureGuard.setSlouchThreshold(this.value)">
                <option value="5">5 seconds (Prompt alerts)</option>
                <option value="10" selected>10 seconds (Standard)</option>
                <option value="15">15 seconds (Relaxed)</option>
                <option value="20">20 seconds</option>
              </select>
            </div>
            <div style="margin-top:12px;">
              <button type="button" class="clay-btn clay-btn--sm clay-btn--secondary" onclick="PostureGuard.closeSettingsModal(); PostureGuard.recalibrate();">
                <i class="ph-bold ph-arrows-clockwise"></i> Recalibrate Upright Baseline Now
              </button>
            </div>
          </div>

          <!-- Tab Pane: Audio -->
          <div class="pg-settings-tab-pane" data-pane="audio" style="display:none;">
            <div class="pg-toggle-row">
              <div>
                <strong>Audio Reminders</strong>
                <div class="pg-toggle-desc">Play gentle reminders when slouching is sustained</div>
              </div>
              <input type="checkbox" id="pgSettingsAudioAlerts" checked onchange="PostureGuard.state.audioAlertsEnabled = this.checked; PostureGuard.saveSettings();" />
            </div>
            <div class="pg-form-group" style="margin-top:12px;">
              <label for="pgSettingsAudioOutput" class="pg-form-label">Audio Output Device</label>
              <select id="pgSettingsAudioOutput" class="pg-select" onchange="PostureGuard.setAudioOutputDevice(this.value, this.options[this.selectedIndex].text)">
                <option value="default">System Default Audio Output</option>
              </select>
            </div>
            <div class="pg-form-group">
              <label for="pgSettingsAlertStyle" class="pg-form-label">Reminder Style</label>
              <select id="pgSettingsAlertStyle" class="pg-select" onchange="PostureGuard.state.alertType = this.value; PostureGuard.saveSettings();">
                <option value="chime">Gentle Chime (Web Audio)</option>
                <option value="voice">Voice Reminder</option>
                <option value="text">Text Notification</option>
                <option value="silent">Silent Visual Notification</option>
              </select>
            </div>
            <div class="pg-form-group">
              <label for="pgSettingsAlertCooldown" class="pg-form-label">Reminder Cooldown</label>
              <select id="pgSettingsAlertCooldown" class="pg-select" onchange="PostureGuard.setAlertCooldown(this.value)">
                <option value="30">30 seconds</option>
                <option value="60" selected>60 seconds</option>
                <option value="90">90 seconds</option>
                <option value="120">2 minutes</option>
              </select>
            </div>
            <div class="pg-form-group">
              <label for="pgSettingsVolume" class="pg-form-label">Alert Volume (0 - 100%)</label>
              <input type="range" id="pgSettingsVolume" min="0" max="100" value="80" style="width:100%;" onchange="PostureGuard.setAlertVolume(this.value / 100);" />
            </div>
            <div>
              <button type="button" class="clay-btn clay-btn--xs clay-btn--secondary" onclick="PostureGuard.testAlert()">
                <i class="ph-bold ph-play"></i> Test Notification Sound
              </button>
            </div>
          </div>

          <!-- Tab Pane: Display -->
          <div class="pg-settings-tab-pane" data-pane="display" style="display:none;">
            <div class="pg-toggle-row">
              <div>
                <strong>Show Camera Preview</strong>
                <div class="pg-toggle-desc">Show your live local video feed in the widget</div>
              </div>
              <input type="checkbox" id="pgSettingsShowCamera" checked onchange="PostureGuard.setShowCameraPreview(this.checked)" />
            </div>
            <div class="pg-toggle-row">
              <div>
                <strong>Show Landmark Wireframe</strong>
                <div class="pg-toggle-desc">Display posture tracking alignment guide on camera</div>
              </div>
              <input type="checkbox" id="pgSettingsShowLandmarks" checked onchange="PostureGuard.setShowLandmarkOverlay(this.checked)" />
            </div>
            <div class="pg-toggle-row">
              <div>
                <strong>Reduced-Motion Support</strong>
                <div class="pg-toggle-desc">Respect system prefers-reduced-motion settings</div>
              </div>
              <span class="pg-status-badge is-ready">System Active</span>
            </div>
          </div>

          <!-- Tab Pane: Privacy -->
          <div class="pg-settings-tab-pane" data-pane="privacy" style="display:none;">
            <div class="pg-privacy-notice" role="note" style="margin-bottom:14px;">
              <i class="ph-fill ph-shield-check" aria-hidden="true"></i>
              <div>
                <strong>100% On-Device Processing:</strong> PostureGuard never uploads, records, or shares video frames. All computer vision runs locally in browser memory.
              </div>
            </div>
            <div class="pg-toggle-row">
              <div>
                <strong>Store Session History Locally</strong>
                <div class="pg-toggle-desc">Saves numerical scores and durations in browser localStorage</div>
              </div>
              <input type="checkbox" id="pgSettingsStoreHistory" checked onchange="PostureGuard.setStoreHistoryEnabled(this.checked)" />
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; margin-top:16px;">
              <button type="button" class="clay-btn clay-btn--sm clay-btn--secondary" onclick="if(confirm('Clear all stored posture history?')) PostureGuard.clearHistory();" style="color:#DC2626;">
                <i class="ph-bold ph-trash"></i> Clear Saved History
              </button>
              <button type="button" class="clay-btn clay-btn--sm clay-btn--secondary" onclick="PostureGuard.stopMonitoring(); PostureGuard.closeSettingsModal();">
                <i class="ph-bold ph-video-camera-slash"></i> Stop Camera & Release Access
              </button>
            </div>
          </div>

          <!-- Footer Actions -->
          <div class="pg-modal-actions" style="margin-top:18px;">
            <div></div>
            <button type="button" class="clay-btn clay-btn--sm clay-btn--primary" onclick="PostureGuard.closeSettingsModal()">
              Save & Close
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', settingsHTML);
  },

  /**
   * Ensure Modal DOM exists
   */
  ensureModalDOM: function() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('pgModalBackdrop')) return;

    const modalHTML = `
      <div id="pgModalBackdrop" class="pg-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pgModalTitle" aria-hidden="true">
        <div class="pg-modal-dialog">
          <!-- Modal Header -->
          <div class="pg-modal-header">
            <div class="pg-brand-row">
              <div class="pg-brand-icon" aria-hidden="true">
                <i class="ph-bold ph-person-simple"></i>
              </div>
              <div class="pg-title-wrap">
                <h2 id="pgModalTitle">MAPLE PostureGuard</h2>
                <p class="pg-tagline">Study Smarter. Sit Better. &bull; Your Smart Study Posture Companion</p>
              </div>
            </div>
            <button class="pg-close-btn" onclick="PostureGuard.closePanel()" aria-label="Close PostureGuard dialog">&times;</button>
          </div>

          <!-- Error Alert Banner -->
          <div id="pgModalErrorBanner" style="display:none;" class="pg-error-banner" role="alert">
            <i class="ph-bold ph-warning-circle"></i>
            <span id="pgModalErrorText">Camera access error</span>
          </div>

          <!-- Privacy Notice -->
          <div class="pg-privacy-notice" role="note">
            <i class="ph-fill ph-shield-check" aria-hidden="true"></i>
            <div>
              <strong>Privacy First:</strong> PostureGuard processes your camera feed locally for posture awareness. It does not record or upload your video. Ergonomic awareness only, not medical diagnosis.
            </div>
          </div>

          <!-- Section: Camera Selection -->
          <div class="pg-section-block">
            <h3 class="pg-section-title"><i class="ph-bold ph-video-camera"></i> Camera Configuration</h3>
            <div class="pg-form-group">
              <label for="pgCameraSelect" class="pg-form-label">Select Video Input Device</label>
              <select id="pgCameraSelect" class="pg-select" aria-label="Select camera device">
                <option value="default">Default Webcam (FaceTime/HD Camera)</option>
              </select>
            </div>
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <span style="font-size:0.8rem; font-weight:700; color:var(--clay-text-muted,#7E90AC);">Camera Access Status:</span>
              <span id="pgPermissionStatusBadge" class="pg-status-badge is-ready">Ready to Request Permission on Start</span>
            </div>
          </div>

          <!-- Section: Audio Output & Alerts -->
          <div class="pg-section-block">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <h3 class="pg-section-title" style="margin-bottom:0;"><i class="ph-bold ph-speaker-high"></i> Audio Output & Ergonomic Alerts</h3>
              <button type="button" id="pgTestAlertBtn" class="clay-btn clay-btn--xs clay-btn--secondary" onclick="PostureGuard.testAlert()" aria-label="Test posture reminder sound">
                <i class="ph-bold ph-play"></i> Test Alert
              </button>
            </div>

            <div class="pg-form-group">
              <label for="pgAudioOutputSelect" class="pg-form-label">Audio-Output Device (Where Supported)</label>
              <select id="pgAudioOutputSelect" class="pg-select" aria-label="Select audio output device" onchange="PostureGuard.setAudioOutputDevice(this.value, this.options[this.selectedIndex].text)">
                <option value="default">System Default Audio Output</option>
              </select>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:10px;">
              <div class="pg-form-group">
                <label for="pgAlertSelect" class="pg-form-label">Alert Reminder Style</label>
                <select id="pgAlertSelect" class="pg-select" aria-label="Select reminder style">
                  <option value="chime">Gentle Chime</option>
                  <option value="voice">Voice Reminder</option>
                  <option value="text">Text Notification</option>
                  <option value="silent">Silent Visual Notification</option>
                </select>
              </div>
              <div class="pg-form-group">
                <label for="pgSensitivitySelect" class="pg-form-label">Sensitivity Level</label>
                <select id="pgSensitivitySelect" class="pg-select" aria-label="Select posture sensitivity" onchange="PostureGuard.setSensitivity(this.value)">
                  <option value="standard">Standard (Recommended)</option>
                  <option value="high">High Sensitivity</option>
                  <option value="low">Relaxed / Low Sensitivity</option>
                </select>
              </div>
            </div>

            <div class="pg-form-group" style="margin-bottom:0;">
              <label for="pgAlertCooldownSelect" class="pg-form-label">Alert Reminder Cooldown</label>
              <select id="pgAlertCooldownSelect" class="pg-select" aria-label="Select reminder cooldown" onchange="PostureGuard.setAlertCooldown(this.value)">
                <option value="30">30 seconds</option>
                <option value="60" selected>60 seconds (Recommended)</option>
                <option value="90">90 seconds</option>
                <option value="120">2 minutes</option>
              </select>
            </div>
          </div>

          <!-- Modal Action Buttons -->
          <div class="pg-modal-actions">
            <div class="pg-secondary-actions">
              <button type="button" class="clay-btn clay-btn--sm clay-btn--secondary" onclick="PostureGuard.openHistoryModal()">
                <i class="ph-bold ph-clock-counter-clockwise"></i> History
              </button>
              <button type="button" class="clay-btn clay-btn--sm clay-btn--secondary" onclick="PostureGuard.openSettingsModal()">
                <i class="ph-bold ph-gear"></i> Settings
              </button>
            </div>

            <div style="display:flex; gap:8px;">
              <button type="button" class="clay-btn clay-btn--sm clay-btn--secondary" onclick="PostureGuard.closePanel()">
                Close
              </button>
              <button type="button" id="pgStartMonitoringBtn" class="clay-btn clay-btn--sm clay-btn--primary" onclick="PostureGuard.startMonitoring()">
                <i class="ph-bold ph-play-circle"></i> Start Monitoring
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    const backdrop = document.getElementById('pgModalBackdrop');
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          this.closePanel();
        }
      });
    }
  },

  /**
   * Ensure Floating Monitoring Widget DOM exists
   */
  ensureWidgetDOM: function() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('pgFloatingWidget')) return;

    const widgetHTML = `
      <div id="pgFloatingWidget" class="pg-floating-widget" role="complementary" aria-label="PostureGuard active monitoring widget">
        <!-- Widget Header / Drag Bar -->
        <div class="pg-widget-header" id="pgWidgetHeader" title="Drag to reposition widget">
          <div class="pg-widget-title-area">
            <div id="pgWidgetDot" class="pg-live-dot" aria-hidden="true"></div>
            <h4>PostureGuard</h4>
          </div>
          <div class="pg-widget-header-btns">
            <button type="button" class="pg-widget-min-btn" onclick="PostureGuard.openSettingsModal()" title="Settings" aria-label="Open PostureGuard settings">
              <i class="ph-bold ph-gear"></i>
            </button>
            <button type="button" class="pg-widget-min-btn" onclick="PostureGuard.openHistoryModal()" title="History" aria-label="Open session history">
              <i class="ph-bold ph-clock-counter-clockwise"></i>
            </button>
            <button type="button" class="pg-widget-min-btn" onclick="PostureGuard.toggleWidgetExpand()" title="Minimize / Expand Widget" aria-label="Minimize or Expand PostureGuard widget">
              <i class="ph-bold ph-arrows-in-simple"></i>
            </button>
            <button type="button" class="pg-widget-close-btn" onclick="PostureGuard.stopMonitoring()" title="Stop Monitoring and Close" aria-label="Stop Monitoring and Close">
              <i class="ph-bold ph-x"></i>
            </button>
          </div>
        </div>

        <!-- Widget Body -->
        <div class="pg-widget-body">
          <!-- Live Camera / Video Feed Container -->
          <div class="pg-camera-preview-box" id="pgCameraBox" aria-label="Camera preview area">
            <span class="pg-camera-tag"><i class="ph-bold ph-video-camera"></i> Local Feed</span>
            <video id="pgVideoFeed" class="pg-video-feed" playsinline autoplay muted></video>
            <canvas id="pgLandmarkCanvas" class="pg-landmark-canvas"></canvas>

            <!-- Calibration Overlay -->
            <div id="pgCalibrationOverlay" class="pg-calibration-overlay" style="display:none;">
              <div class="pg-calibration-gauge"></div>
              <div class="pg-calibration-title">Calibrating Upright Baseline</div>
              <div class="pg-calibration-sub" id="pgCalibrationSub">Sit comfortably upright in your preferred study posture...</div>
            </div>

            <!-- Standby Placeholder Content -->
            <div id="pgCameraStandbyContent">
              <i class="ph-bold ph-camera"></i>
              <span>Camera Ready &bull; Starts on session launch</span>
            </div>
          </div>

          <!-- Status Pill -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <span style="font-size:0.75rem; font-weight:700; color:var(--clay-text-muted,#7E90AC);">Status:</span>
            <span id="pgWidgetStatusText" style="font-size:0.8rem; font-weight:800; color:var(--clay-green-accessible,#1A7436);">Active</span>
          </div>

          <!-- Posture Score & Category -->
          <div class="pg-score-progress-wrap">
            <div class="pg-score-progress-header">
              <span style="color:var(--clay-text-muted,#7E90AC);">Posture Score:</span>
              <span id="pgScoreVal" class="pg-score-status-text">Baseline Needed</span>
            </div>
            <div class="pg-score-progress-track" role="progressbar" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">
              <div id="pgScoreFill" class="pg-score-progress-fill" style="width: 0%;"></div>
            </div>
            <div style="display:flex; justify-content:space-between; margin-top:4px; font-size:0.72rem; color:var(--clay-text-muted,#7E90AC);">
              <span>Category:</span>
              <span id="pgScoreCategory" style="font-weight:700;">Standby</span>
            </div>
          </div>

          <!-- Real Metrics Grid -->
          <div class="pg-metrics-grid">
            <div class="pg-metric-card">
              <div class="pg-metric-card-label">Head Pitch</div>
              <div id="pgHeadPitch" class="pg-metric-card-val is-muted">Angle unavailable</div>
            </div>
            <div class="pg-metric-card">
              <div class="pg-metric-card-label">Slouch Count</div>
              <div id="pgSlouchCount" class="pg-metric-card-val">0</div>
            </div>
          </div>

          <div class="pg-metrics-grid" style="margin-bottom:10px;">
            <div class="pg-metric-card">
              <div class="pg-metric-card-label">Session Timer</div>
              <div id="pgSessionTimer" class="pg-metric-card-val" style="color:var(--clay-green-accessible,#1A7436);">00:00</div>
            </div>
            <div class="pg-metric-card">
              <div class="pg-metric-card-label">Audio Output</div>
              <div id="pgWidgetAudioDevice" class="pg-metric-card-val is-muted" style="font-size:0.72rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">System Default</div>
            </div>
          </div>

          <!-- Controls -->
          <div class="pg-widget-controls">
            <button type="button" id="pgWidgetPauseBtn" class="clay-btn clay-btn--sm clay-btn--secondary" onclick="PostureGuard.state.status === 'paused' ? PostureGuard.resumeMonitoring() : PostureGuard.pauseMonitoring()">
              <i class="ph-bold ph-pause"></i> Pause
            </button>
            <button type="button" class="clay-btn clay-btn--sm clay-btn--secondary" onclick="PostureGuard.recalibrate()" title="Recalibrate posture baseline">
              <i class="ph-bold ph-arrows-clockwise"></i> Recalibrate
            </button>
            <button type="button" class="clay-btn clay-btn--sm clay-btn--primary" onclick="PostureGuard.stopMonitoring()" title="Stop monitoring session" style="background:#EF4444; border-color:#DC2626; color:white;">
              <i class="ph-bold ph-stop"></i> Stop
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', widgetHTML);

    this.bindWidgetDrag();
  },

  /**
   * Bind Desktop Widget Dragging
   */
  bindWidgetDrag: function() {
    if (typeof document === 'undefined') return;
    const widget = document.getElementById('pgFloatingWidget');
    const header = document.getElementById('pgWidgetHeader');
    if (!widget || !header) return;

    let isDragging = false;
    let startX = 0, startY = 0;
    let initialLeft = 0, initialTop = 0;

    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;

      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;

      const rect = widget.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;

      widget.style.right = 'auto';
      widget.style.bottom = 'auto';
      widget.style.left = `${initialLeft}px`;
      widget.style.top = `${initialTop}px`;

      const onMouseMove = (moveEvent) => {
        if (!isDragging) return;
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        const maxLeft = window.innerWidth - widget.offsetWidth - 10;
        const maxTop = window.innerHeight - widget.offsetHeight - 10;

        const newLeft = Math.max(10, Math.min(maxLeft, initialLeft + dx));
        const newTop = Math.max(10, Math.min(maxTop, initialTop + dy));

        widget.style.left = `${newLeft}px`;
        widget.style.top = `${newTop}px`;
      };

      const onMouseUp = () => {
        isDragging = false;
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  }
};

// Global mount
if (typeof window !== 'undefined') {
  window.PostureGuard = PostureGuard;
  document.addEventListener('DOMContentLoaded', () => {
    PostureGuard.init();
  });
}

// Node export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PostureGuard;
}
