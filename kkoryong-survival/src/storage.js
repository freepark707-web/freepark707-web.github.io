(() => {
  "use strict";

  const CFG = window.SURV_CONFIG;

  function createDefault() {
    return {
      version: 1,
      bestKills: 0,
      bestTimeSec: 0,
      bestLevel: 1,
      heroId: "kkoryong",
    };
  }

  function load() {
    try {
      const txt = localStorage.getItem(CFG.storageKey);
      if (!txt) return createDefault();
      const raw = JSON.parse(txt);
      const validHero = CFG.heroes.some((h) => h.id === raw.heroId) ? raw.heroId : "kkoryong";
      return {
        version: 1,
        bestKills: Math.max(0, Number(raw.bestKills) || 0),
        bestTimeSec: Math.max(0, Number(raw.bestTimeSec) || 0),
        bestLevel: Math.max(1, Number(raw.bestLevel) || 1),
        heroId: validHero,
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

  function recordResult(st, kills, timeSec, level) {
    const isNewBest = kills > st.bestKills;
    if (kills > st.bestKills) st.bestKills = kills;
    if (timeSec > st.bestTimeSec) st.bestTimeSec = timeSec;
    if (level > st.bestLevel) st.bestLevel = level;
    save(st);
    return { state: st, isNewBest };
  }

  window.SURV_STORAGE = { load, save, reset, recordResult };
})();
