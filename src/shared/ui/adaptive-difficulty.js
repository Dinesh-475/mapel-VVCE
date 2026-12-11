'use strict';

/* Shared, stateful guidance for practice engines. It never changes an answer or
 * timer on its own; consumers choose how to present the recommended level. */
const AdaptiveDifficulty = (() => {
  function create(level = 2) { return { level: Math.min(5, Math.max(1, Number(level) || 2)), successStreak: 0, struggleStreak: 0 }; }
  function update(state, correct) {
    if (!state || typeof state !== 'object') throw new TypeError('A difficulty state is required.');
    let direction = 'stay';
    if (correct) {
      state.successStreak = (state.successStreak || 0) + 1;
      state.struggleStreak = 0;
      if (state.successStreak >= 4 && state.level < 5) { state.level++; state.successStreak = 0; direction = 'up'; }
    } else {
      state.struggleStreak = (state.struggleStreak || 0) + 1;
      state.successStreak = 0;
      if (state.struggleStreak >= 2 && state.level > 1) { state.level--; state.struggleStreak = 0; direction = 'down'; }
    }
    return { level: state.level, direction };
  }
  return { create, update };
})();
if (typeof window !== 'undefined') window.AdaptiveDifficulty = AdaptiveDifficulty;
if (typeof module !== 'undefined' && module.exports) module.exports = AdaptiveDifficulty;
