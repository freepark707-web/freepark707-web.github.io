(() => {
  "use strict";

  const CFG = window.SURV_CONFIG;

  function createDefault() {
    return {
      version: 10,
      bestKills: 0,
      bestTimeSec: 0,
      bestLevel: 1,
      gold: 0,
      heroId: "kkoryong",
      stageId: "goldmark",
      cameraMode: "vamp3d",
      clearedStages: {},
      permUpgrades: { atk: 0, hp: 0, crit: 0, magnet: 0 },
    };
  }

  function load() {
    try {
      const txt = localStorage.getItem(CFG.storageKey);
      if (!txt) return createDefault();
      const raw = JSON.parse(txt);
      const validHero = CFG.heroes.some((h) => h.id === raw.heroId) ? raw.heroId : "kkoryong";
      const validStage = (CFG.stages && CFG.stages.some((s) => s.id === raw.stageId)) ? raw.stageId : "goldmark";
      const validCam = (raw.cameraMode === "top" || raw.cameraMode === "tps3d" || raw.cameraMode === "vamp3d")
        ? raw.cameraMode
        : "vamp3d";
      const pu = raw.permUpgrades || {};
      const cs = (raw.clearedStages && typeof raw.clearedStages === "object") ? { ...raw.clearedStages } : {};
      return {
        version: 10,
        bestKills: Math.max(0, Number(raw.bestKills) || 0),
        bestTimeSec: Math.max(0, Number(raw.bestTimeSec) || 0),
        bestLevel: Math.max(1, Number(raw.bestLevel) || 1),
        gold: Math.max(0, Math.floor(Number(raw.gold) || 0)),
        heroId: validHero,
        stageId: validStage,
        cameraMode: validCam,
        clearedStages: cs,
        permUpgrades: {
          atk: Math.max(0, Math.min(10, Number(pu.atk) || 0)),
          hp: Math.max(0, Math.min(10, Number(pu.hp) || 0)),
          crit: Math.max(0, Math.min(8, Number(pu.crit) || 0)),
          magnet: Math.max(0, Math.min(8, Number(pu.magnet) || 0)),
        },
      };
    } catch (_e) {
      return createDefault();
    }
  }

  function save(st) {
    try { localStorage.setItem(CFG.storageKey, JSON.stringify(st)); } catch (_e) {}
  }

  function reset() {
    const fresh = createDefault();
    save(fresh);
    return fresh;
  }

  function getUpgradeCost(cfg, lv) {
    return cfg.baseCost + lv * cfg.stepCost;
  }

  function buyPermUpgrade(st, id) {
    const cfg = CFG.permUpgrades.find((u) => u.id === id);
    if (!cfg) return false;
    const lv = (st.permUpgrades && st.permUpgrades[id]) || 0;
    if (lv >= cfg.maxLv) return false;
    const cost = getUpgradeCost(cfg, lv);
    if (st.gold < cost) return false;
    st.gold -= cost;
    st.permUpgrades[id] = lv + 1;
    save(st);
    return true;
  }

  function recordResult(st, kills, timeSec, level, earnedGold) {
    const isNewBest = kills > st.bestKills;
    if (kills > st.bestKills) st.bestKills = kills;
    if (timeSec > st.bestTimeSec) st.bestTimeSec = timeSec;
    if (level > st.bestLevel) st.bestLevel = level;
    st.gold += Math.max(0, Math.floor(earnedGold || 0));
    save(st);
    return { state: st, isNewBest };
  }

  function recordStageClear(st, stageId, bonusGold = 0) {
    if (!st.clearedStages || typeof st.clearedStages !== "object") st.clearedStages = {};
    const firstClear = !st.clearedStages[stageId];
    st.clearedStages[stageId] = (st.clearedStages[stageId] || 0) + 1;
    st.gold += Math.max(0, Math.floor(bonusGold || 0));
    save(st);
    return { state: st, firstClear };
  }

  window.SURV_STORAGE = { load, save, reset, getUpgradeCost, buyPermUpgrade, recordResult, recordStageClear };
})();
