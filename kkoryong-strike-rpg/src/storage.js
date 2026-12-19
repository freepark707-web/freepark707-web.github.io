(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;

  function createDefaultState() {
    const heroes = {};
    CFG.heroes.forEach((h) => {
      heroes[h.id] = { level: 1, evo: 0 };
    });
    return {
      version: 2,
      unlockedStage: 1,
      clearedStages: {},
      coins: 100,   // 시작 선물 코인 (바로 레벨업 체험!)
      stars: 2,     // 시작 선물 별 (바로 첫 진화 체험!)
      totalClears: 0,
      heroes,
    };
  }

  function sanitize(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== "object") return def;
    const m = {
      ...def,
      ...raw,
      clearedStages: { ...(raw.clearedStages || {}) },
      heroes: {},
    };
    CFG.heroes.forEach((h) => {
      const sh = raw.heroes && raw.heroes[h.id] ? raw.heroes[h.id] : {};
      m.heroes[h.id] = {
        level: Math.max(1, Math.min(CFG.levelUp.maxLevel, Number(sh.level) || 1)),
        evo: Math.max(0, Math.min(CFG.evolutions.length - 1, Number(sh.evo) || 0)),
      };
    });
    m.unlockedStage = Math.max(1, Math.min(CFG.stages.length, Number(m.unlockedStage) || 1));
    m.coins = Math.max(0, Number(m.coins) || 0);
    m.stars = Math.max(0, Number(m.stars) || 0);
    return m;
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

  function getHeroStats(state, heroId) {
    const hCfg = CFG.heroes.find((h) => h.id === heroId) || CFG.heroes[0];
    const hs = (state.heroes && state.heroes[hCfg.id]) || { level: 1, evo: 0 };
    const evoCfg = CFG.evolutions[hs.evo] || CFG.evolutions[0];
    const lvlAtk = 1 + (hs.level - 1) * CFG.levelUp.atkBonusPerLevel;
    const lvlHp = 1 + (hs.level - 1) * CFG.levelUp.hpBonusPerLevel;

    return {
      heroId: hCfg.id,
      level: hs.level,
      evo: hs.evo,
      evoCfg,
      atk: Math.round(hCfg.baseAtk * evoCfg.atkMult * lvlAtk),
      hp: Math.round(hCfg.baseHp * evoCfg.hpMult * lvlHp),
      comboMult: 1 + (hs.evo >= 1 ? 0.3 : 0) + (hs.level - 1) * 0.06,
      isSuperEvo: hs.evo >= 2,
      isLegend: hs.evo >= 3,
      bossBonusMult: hs.evo >= 3 ? 1.25 : 1.0,
      auraHex: hs.evo >= 3 ? 0xfacc15 : hs.evo >= 2 ? 0xc084fc : hs.level >= 5 ? 0x38bdf8 : null,
    };
  }

  function getTotalPartyHp(state) {
    return CFG.heroes.reduce((s, h) => s + getHeroStats(state, h.id).hp, 0);
  }

  function getElementMultiplier(atkEl, defEl) {
    const e = CFG.elements[atkEl];
    if (!e || !defEl) return { mult: 1.0, tag: "" };
    if (e.strongAgainst === defEl) return { mult: CFG.elementAdvantageMult, tag: "최고!" };
    if (e.weakAgainst === defEl) return { mult: CFG.elementDisadvantageMult, tag: "" };
    return { mult: 1.0, tag: "" };
  }

  function getLevelUpCost(state, heroId) {
    const hs = state.heroes[heroId];
    if (!hs || hs.level >= CFG.levelUp.maxLevel) return null;
    return CFG.levelUp.baseCoins + (hs.level - 1) * CFG.levelUp.coinStep;
  }

  function levelUpHero(state, heroId) {
    const cost = getLevelUpCost(state, heroId);
    if (cost === null) return { ok: false, reason: "최고 레벨 달성!" };
    if (state.coins < cost) return { ok: false, reason: `코인이 ${cost - state.coins}개 더 필요해요!` };
    state.coins -= cost;
    state.heroes[heroId].level += 1;
    save(state);
    return { ok: true, newLevel: state.heroes[heroId].level };
  }

  function evolveHero(state, heroId) {
    const hs = state.heroes[heroId];
    if (!hs) return { ok: false, reason: "오류" };
    const next = CFG.evolutions[hs.evo + 1];
    if (!next) return { ok: false, reason: "전설 왕관 진화 완료!" };
    if (state.stars < next.starsNeeded) return { ok: false, reason: `별이 ${next.starsNeeded - state.stars}개 더 필요해요!` };
    state.stars -= next.starsNeeded;
    hs.evo += 1;
    save(state);
    return { ok: true, newEvo: hs.evo, evoCfg: next };
  }

  window.STRIKE_STORAGE = {
    load,
    save,
    reset,
    getHeroStats,
    getTotalPartyHp,
    getElementMultiplier,
    getLevelUpCost,
    levelUpHero,
    evolveHero,
  };
})();
