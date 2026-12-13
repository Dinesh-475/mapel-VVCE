(function (global) {
  "use strict";

  const audioRoot = global.AudioContext || global.webkitAudioContext;
  let context = null;
  let masterGain = null;
  let trackNodes = [];
  let enabled = false;
  let volume = 0.22;

  function getContext() {
    if (!audioRoot) return null;
    if (!context) {
      context = new audioRoot();
      masterGain = context.createGain();
      masterGain.gain.value = enabled ? volume : 0;
      masterGain.connect(context.destination);
    }
    return context;
  }

  function createTone(frequency, duration, waveform, gainValue, endFrequency) {
    const ctx = getContext();
    if (!ctx) return false;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = waveform || "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, endFrequency),
        now + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
    return true;
  }

  const ClayAudio = {
    play(sound) {
      if (sound === "success") {
        return [523.25, 659.25, 783.99].map((frequency, index) => {
          const ctx = getContext();
          if (!ctx) return false;
          window.setTimeout(
            () => createTone(frequency, 0.23, "sine", 0.11),
            index * 85,
          );
          return true;
        }).some(Boolean);
      }
      if (sound === "complete") {
        [587.33, 739.99, 880].forEach((frequency, index) => {
          window.setTimeout(
            () => createTone(frequency, 0.36, "sine", 0.13),
            index * 110,
          );
        });
        return Boolean(getContext());
      }
      if (sound === "pop") return createTone(680, 0.11, "triangle", 0.08, 260);
      if (sound === "tap") return createTone(440, 0.07, "sine", 0.045, 330);
      return false;
    },
    isSupported: () => Boolean(audioRoot),
  };

  function noiseBuffer(color, duration = 3) {
    const ctx = getContext();
    if (!ctx) return null;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    let brown = 0;
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1;
      if (color === "brown") {
        brown = (brown + 0.018 * white) / 1.018;
        samples[index] = brown * 3.4;
      } else if (color === "pink") {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        samples[index] = (b0 + b1 + b2 + white * 0.5362) * 0.12;
      } else {
        samples[index] = white * 0.2;
      }
    }
    return buffer;
  }

  function addNoiseTrack(type, trackGain) {
    const ctx = getContext();
    if (!ctx) return false;
    const color = type === "brown" ? "brown" : type === "pink" ? "pink" : "white";
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(color);
    source.loop = true;
    let lastNode = source;

    if (type === "rain" || type === "forest" || type === "cafe") {
      const filter = ctx.createBiquadFilter();
      filter.type = type === "cafe" ? "bandpass" : "lowpass";
      filter.frequency.value = type === "cafe" ? 650 : type === "forest" ? 1250 : 3400;
      filter.Q.value = type === "cafe" ? 0.65 : 0.25;
      source.connect(filter);
      lastNode = filter;
    }
    lastNode.connect(trackGain);
    source.start();
    trackNodes.push(source, ...(lastNode === source ? [] : [lastNode]));
    return true;
  }

  function stopSoundscape() {
    trackNodes.forEach((node) => {
      try {
        if (typeof node.stop === "function") node.stop();
        node.disconnect();
      } catch (_) {}
    });
    trackNodes = [];
  }

  function playSoundscape(type) {
    const ctx = getContext();
    if (!ctx) return false;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    stopSoundscape();
    const trackGain = ctx.createGain();
    trackGain.gain.value = type === "40hz" ? 0.11 : type === "cafe" ? 0.17 : 0.28;
    trackGain.connect(masterGain);
    trackNodes.push(trackGain);

    if (type === "40hz") {
      const oscillator = ctx.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.value = 40;
      oscillator.connect(trackGain);
      oscillator.start();
      trackNodes.push(oscillator);
    } else if (!addNoiseTrack(type, trackGain)) {
      stopSoundscape();
      return false;
    }
    enabled = true;
    masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.08);
    return true;
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    const ctx = getContext();
    if (!ctx) return enabled;
    if (ctx.state === "suspended" && enabled) ctx.resume().catch(() => {});
    masterGain.gain.setTargetAtTime(enabled ? volume : 0, ctx.currentTime, 0.05);
    if (!enabled) stopSoundscape();
    return enabled;
  }

  function setVolume(nextVolume) {
    volume = Math.max(0, Math.min(1, Number(nextVolume) || 0));
    const ctx = getContext();
    if (ctx) masterGain.gain.setTargetAtTime(enabled ? volume : 0, ctx.currentTime, 0.04);
    return volume;
  }

  const ClayTactile = {
    tap() {
      try {
        if (navigator.vibrate) navigator.vibrate(10);
      } catch (_) {}
      ClayAudio.play("tap");
    },
  };

  const ClayConfetti = {
    celebrate() {
      if (
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.dataset.themeMode === "calm"
      ) return;
      const layer = document.createElement("div");
      layer.className = "clay-confetti";
      layer.setAttribute("aria-hidden", "true");
      const colors = ["green", "blue", "purple", "yellow", "pink"];
      for (let index = 0; index < 18; index += 1) {
        const star = document.createElement("span");
        star.className = `clay-confetti__piece clay-confetti__piece--${colors[index % colors.length]}`;
        star.style.setProperty("--piece-x", `${Math.round(Math.random() * 100)}vw`);
        star.style.setProperty("--piece-delay", `${Math.random() * 220}ms`);
        star.textContent = index % 3 ? "✦" : "★";
        layer.appendChild(star);
      }
      document.body.appendChild(layer);
      window.setTimeout(() => layer.remove(), 1250);
    },
  };

  global.ClayAudio = ClayAudio;
  global.ClayConfetti = ClayConfetti;
  global.ClayTactile = ClayTactile;
  global.ClaySoundToggle = {
    play: ClayAudio.play,
    playSoundscape,
    stopSoundscape,
    setEnabled,
    setVolume,
    isEnabled: () => enabled,
    isSupported: () => Boolean(audioRoot),
  };
})(window);
