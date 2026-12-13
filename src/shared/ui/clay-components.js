(function (global) {
  "use strict";

  const root = document.documentElement;
  const THEME_KEY = "maple_theme";
  const MODE_KEY = "maple_focus_studio_theme_mode";

  function safeGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (_) {}
  }

  function setThemeMode(mode) {
    const nextMode = mode === "calm" ? "calm" : "playful";
    root.dataset.themeMode = nextMode;
    safeSet(MODE_KEY, nextMode);
    document.dispatchEvent(
      new CustomEvent("clay:theme-mode-change", { detail: { mode: nextMode } }),
    );
    return nextMode;
  }

  function toggleThemeMode() {
    return setThemeMode(
      root.dataset.themeMode === "calm" ? "playful" : "calm",
    );
  }

  function setDarkMode(isDark) {
    const nextTheme = isDark ? "dark" : "light";
    if (isDark) root.dataset.theme = "dark";
    else root.removeAttribute("data-theme");
    safeSet(THEME_KEY, nextTheme);
    safeSet("theme", nextTheme);
    document.dispatchEvent(
      new CustomEvent("clay:dark-mode-change", {
        detail: { isDark: Boolean(isDark) },
      }),
    );
    return Boolean(isDark);
  }

  function toggleDarkMode() {
    return setDarkMode(root.dataset.theme !== "dark");
  }

  function announce(message) {
    const region = document.getElementById("studioAnnouncement");
    if (region) region.textContent = message;
  }

  const storedTheme = safeGet(THEME_KEY) || safeGet("theme");
  if (storedTheme === "dark") root.dataset.theme = "dark";
  const storedMode = safeGet(MODE_KEY);
  setThemeMode(storedMode === "calm" ? "calm" : "playful");

  global.ClayUI = {
    setThemeMode,
    toggleThemeMode,
    setDarkMode,
    toggleDarkMode,
    announce,
    getThemeMode: () => root.dataset.themeMode || "playful",
    isDarkMode: () => root.dataset.theme === "dark",
  };
})(window);
