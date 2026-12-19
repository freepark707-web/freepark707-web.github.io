(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;

  function createDefaultState() {
    return {
      version: 5,
      unlockedStage: 1,
      stageStars: {}, // { [stageId]: 1|2|3 }
      rescued: { kkoryong: true },
    };
  }

  function sanitize(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== "object") return def;
    return {
      version: 5,
      unlockedStage: Math.max(1, Math.min(CFG.stages.length, Number(raw.unlockedStage) || 1)),
      stageStars: { ...(raw.stageStars || {}) },
      rescued: { kkoryong: true, ...(raw.rescued || {}) },
    };
  }

  function load() {
    try {
      const txt = localStorage.getItem(CFG.storageKey);
      if (!txt) return { state: createDefaultState(), resumed: false };
      return { state: sanitize(JSON.parse(txt)), resumed: true };
    } catch (_e) {
      return { state: createDefaultState(), resumed: false };
    }
  }

  function save(state) {
    try { localStorage.setItem(CFG.storageKey, JSON.stringify(state)); } catch (_e) {}
  }

  function reset() {
    const fresh = createDefaultState();
    save(fresh);
    return fresh;
  }

  function recordRescue(state, stageId, rescueId, stars) {
    if (!state.rescued) state.rescued = { kkoryong: true };
    if (rescueId) state.rescued[rescueId] = true;
    const prev = (state.stageStars && state.stageStars[stageId]) || 0;
    if (stars > prev) {
      if (!state.stageStars) state.stageStars = {};
      state.stageStars[stageId] = stars;
    }
    if (stageId >= state.unlockedStage && stageId < CFG.stages.length) {
      state.unlockedStage = stageId + 1;
    }
    save(state);
    return state;
  }

  window.STRIKE_STORAGE = {
    load,
    save,
    reset,
    recordRescue,
  };
})();
