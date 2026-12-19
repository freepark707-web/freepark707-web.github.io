(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;

  function createDefaultState() {
    return {
      version: 6,
      unlockedStage: 1,
      stageStars: {},      // { [stageId]: 1|2|3 }
      rescued: { kkoryong: true },
      decorations: {},     // { [decorId]: true }
      bonusStars: 0,       // 별 상자(Starr Drop) 누적 보너스 별!
    };
  }

  function sanitize(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== "object") return def;
    return {
      version: 6,
      unlockedStage: Math.max(1, Math.min(CFG.stages.length, Number(raw.unlockedStage) || 1)),
      stageStars: { ...(raw.stageStars || {}) },
      rescued: { kkoryong: true, ...(raw.rescued || {}) },
      decorations: { ...(raw.decorations || {}) },
      bonusStars: Math.max(0, Number(raw.bonusStars) || 0),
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

  function recordRescue(state, stageId, rescueId, decorId, stars) {
    if (!state.rescued) state.rescued = { kkoryong: true };
    if (rescueId) state.rescued[rescueId] = true;
    if (!state.decorations) state.decorations = {};
    let isNewDecor = false;
    if (decorId && !state.decorations[decorId]) {
      state.decorations[decorId] = true;
      isNewDecor = true;
    }
    const prev = (state.stageStars && state.stageStars[stageId]) || 0;
    if (stars > prev) {
      if (!state.stageStars) state.stageStars = {};
      state.stageStars[stageId] = stars;
    }
    if (stageId >= state.unlockedStage && stageId < CFG.stages.length) {
      state.unlockedStage = stageId + 1;
    }
    save(state);
    return { state, isNewDecor };
  }

  function addBonusStars(state, amount) {
    state.bonusStars = (state.bonusStars || 0) + Math.max(0, Number(amount) || 0);
    save(state);
    return state;
  }

  function getTotalStars(state) {
    const stSum = Object.values(state.stageStars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    return stSum + (Number(state.bonusStars) || 0);
  }

  window.STRIKE_STORAGE = {
    load,
    save,
    reset,
    recordRescue,
    addBonusStars,
    getTotalStars,
  };
})();
