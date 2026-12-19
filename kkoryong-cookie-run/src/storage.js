(() => {
  "use strict";

  const CFG = window.RUN_CONFIG;

  function createDefaultState() {
    return {
      version: 1,
      bestScore: 0,
      bestDist: 0,
      coins: 0,
      runsPlayed: 0,
      starterId: "kkoryong",
      upgrades: { hp: 0, jelly: 0, item: 0 },
    };
  }

  function sanitize(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== "object") return def;
    const validStarter = CFG.runners.some((r) => r.id === raw.starterId) ? raw.starterId : "kkoryong";
    return {
      version: 1,
      bestScore: Math.max(0, Number(raw.bestScore) || 0),
      bestDist: Math.max(0, Number(raw.bestDist) || 0),
      coins: Math.max(0, Math.floor(Number(raw.coins) || 0)),
      runsPlayed: Math.max(0, Math.floor(Number(raw.runsPlayed) || 0)),
      starterId: validStarter,
      upgrades: {
        hp: Math.max(0, Math.min(10, Number(raw.upgrades && raw.upgrades.hp) || 0)),
        jelly: Math.max(0, Math.min(10, Number(raw.upgrades && raw.upgrades.jelly) || 0)),
        item: Math.max(0, Math.min(10, Number(raw.upgrades && raw.upgrades.item) || 0)),
      },
    };
  }

  function load() {
    try {
      const txt = localStorage.getItem(CFG.storageKey);
      if (!txt) return createDefaultState();
      return sanitize(JSON.parse(txt));
    } catch (_e) {
      return createDefaultState();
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

  function getUpgradeCost(upgCfg, currentLv) {
    return upgCfg.baseCost + currentLv * upgCfg.stepCost;
  }

  function buyUpgrade(state, upgId) {
    const cfg = CFG.upgrades.find((u) => u.id === upgId);
    if (!cfg) return false;
    const lv = (state.upgrades && state.upgrades[upgId]) || 0;
    if (lv >= cfg.maxLv) return false;
    const cost = getUpgradeCost(cfg, lv);
    if (state.coins < cost) return false;
    state.coins -= cost;
    state.upgrades[upgId] = lv + 1;
    save(state);
    return true;
  }

  function recordRun(state, score, dist, earnedCoins) {
    const isNewBest = score > state.bestScore;
    if (isNewBest) state.bestScore = score;
    if (dist > state.bestDist) state.bestDist = dist;
    state.coins += Math.max(0, Math.floor(earnedCoins || 0));
    state.runsPlayed += 1;
    save(state);
    return { state, isNewBest };
  }

  window.RUN_STORAGE = {
    load,
    save,
    reset,
    getUpgradeCost,
    buyUpgrade,
    recordRun,
  };
})();
