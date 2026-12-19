(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;

  function createDefaultState() {
    const heroes = {};
    CFG.heroes.forEach((h) => {
      heroes[h.id] = { enchant: 0, blessing: 0, rank: 0 };
    });
    return {
      version: 1,
      unlockedStage: 1,
      clearedStages: {},
      collectedBosses: [],
      level: 1,
      exp: 0,
      statPoints: 0,
      stats: { str: 0, dex: 0, int: 0 },
      gold: 180,
      scrolls: 3,
      souls: 2,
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
      stats: { ...def.stats, ...(raw.stats || {}) },
      clearedStages: { ...(raw.clearedStages || {}) },
      collectedBosses: Array.isArray(raw.collectedBosses) ? Array.from(new Set(raw.collectedBosses)) : [],
      heroes: {},
    };
    CFG.heroes.forEach((h) => {
      const sh = raw.heroes && raw.heroes[h.id] ? raw.heroes[h.id] : {};
      m.heroes[h.id] = {
        enchant: Math.max(0, Math.min(CFG.enchant.maxLevel, Number(sh.enchant) || 0)),
        blessing: Math.max(0, Math.min(100, Number(sh.blessing) || 0)),
        rank: Math.max(0, Math.min(CFG.ranks.length - 1, Number(sh.rank) || 0)),
      };
    });
    m.unlockedStage = Math.max(1, Math.min(CFG.stages.length, Number(m.unlockedStage) || 1));
    m.level = Math.max(1, Number(m.level) || 1);
    m.exp = Math.max(0, Number(m.exp) || 0);
    m.statPoints = Math.max(0, Number(m.statPoints) || 0);
    m.gold = Math.max(0, Number(m.gold) || 0);
    m.scrolls = Math.max(0, Number(m.scrolls) || 0);
    m.souls = Math.max(0, Number(m.souls) || 0);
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
    try {
      localStorage.setItem(CFG.storageKey, JSON.stringify(state));
    } catch (_e) {}
  }

  function reset() {
    const fresh = createDefaultState();
    save(fresh);
    return fresh;
  }

  function getExpNeeded(level) {
    return Math.round(CFG.progression.expBase * Math.pow(CFG.progression.expGrowth, Math.max(0, level - 1)));
  }

  function getCollectionBonuses(state) {
    const out = { atkPct: 0, critRate: 0, goldPct: 0, comboPct: 0 };
    const owned = new Set(state.collectedBosses || []);
    CFG.stages.forEach((st) => {
      if (st.collectionBoss && owned.has(st.collectionBoss.id)) {
        const { stat, value } = st.collectionBoss;
        if (stat in out) out[stat] += value;
      }
    });
    return out;
  }

  function getAuraTier(level) {
    for (const tier of CFG.enchant.auraTiers) {
      if (level >= tier.minLevel) return tier;
    }
    return null;
  }

  function getHeroStats(state, heroId) {
    const hCfg = CFG.heroes.find((h) => h.id === heroId) || CFG.heroes[0];
    const hs = (state.heroes && state.heroes[hCfg.id]) || { enchant: 0, blessing: 0, rank: 0 };
    const rCfg = CFG.ranks[hs.rank] || CFG.ranks[0];
    const col = getCollectionBonuses(state);
    const p = CFG.progression;

    const enchAtk = 1 + hs.enchant * CFG.enchant.atkBonusPerLevel;
    const enchHp = 1 + hs.enchant * CFG.enchant.hpBonusPerLevel;
    const strMult = 1 + (state.stats.str || 0) * p.strAtkPerPoint;
    const lvlMult = 1 + (state.level - 1) * 0.08;

    const atk = Math.round(hCfg.baseAtk * rCfg.atkMult * enchAtk * strMult * lvlMult * (1 + col.atkPct));
    const hp = Math.round(hCfg.baseHp * rCfg.hpMult * enchHp * lvlMult);
    const critRate = Math.min(0.75, p.baseCritRate + (state.stats.dex || 0) * p.dexCritRatePerPoint + col.critRate);
    const critMult = p.baseCritMult + (state.stats.dex || 0) * p.dexCritDmgPerPoint;
    const comboMult = 1 + (state.stats.int || 0) * p.intComboPerPoint + col.comboPct + (hs.rank >= 1 ? 0.25 : 0);

    return {
      heroId: hCfg.id,
      enchant: hs.enchant,
      blessing: hs.blessing,
      rank: hs.rank,
      rankCfg: rCfg,
      aura: getAuraTier(hs.enchant),
      atk,
      hp,
      critRate,
      critMult,
      comboMult,
      isHeroEvo: hs.rank >= 2,
      bossBonusMult: hs.rank >= 3 ? 1.3 : 1.0,
    };
  }

  function getTotalPartyHp(state) {
    return CFG.heroes.reduce((s, h) => s + getHeroStats(state, h.id).hp, 0);
  }

  function getTotalPartyPower(state) {
    return Math.round(CFG.heroes.reduce((s, h) => {
      const st = getHeroStats(state, h.id);
      return s + st.atk * (1 + st.critRate * (st.critMult - 1)) * 0.72;
    }, 0));
  }

  function getElementMultiplier(atkEl, defEl) {
    const e = CFG.elements[atkEl];
    if (!e || !defEl) return { mult: 1.0, tag: "" };
    if (e.strongAgainst === defEl) return { mult: CFG.elementAdvantageMult, tag: "약점 1.5x!" };
    if (e.weakAgainst === defEl) return { mult: CFG.elementDisadvantageMult, tag: "저항" };
    return { mult: 1.0, tag: "" };
  }

  function attemptEnchant(state, heroId, forceRoll = null) {
    const hs = state.heroes[heroId];
    if (!hs) return { ok: false, reason: "영웅 오류" };
    if (hs.enchant >= CFG.enchant.maxLevel) return { ok: false, reason: "최대 강화(+10) 달성!" };
    const next = CFG.enchant.table[hs.enchant];
    if (state.gold < next.gold) return { ok: false, reason: `골드 부족 (필요: ${next.gold}G)` };
    if (state.scrolls < next.scrolls) return { ok: false, reason: `강화 주문서 부족 (필요: ${next.scrolls}장)` };

    state.gold -= next.gold;
    state.scrolls -= next.scrolls;
    const guaranteed = hs.blessing >= 100;
    const rate = guaranteed ? 1.0 : next.rate;
    const roll = forceRoll !== null ? forceRoll : Math.random();
    if (roll <= rate) {
      hs.enchant += 1;
      hs.blessing = 0;
      save(state);
      return { ok: true, success: true, newLevel: hs.enchant, aura: getAuraTier(hs.enchant) };
    }
    hs.blessing = Math.min(100, hs.blessing + CFG.enchant.blessingPerFail);
    save(state);
    return { ok: true, success: false, newLevel: hs.enchant, blessing: hs.blessing };
  }

  function attemptPromote(state, heroId) {
    const hs = state.heroes[heroId];
    if (!hs) return { ok: false, reason: "영웅 오류" };
    const next = CFG.ranks[hs.rank + 1];
    if (!next) return { ok: false, reason: "최고 전설 각성 완료!" };
    if (state.souls < next.souls) return { ok: false, reason: `영혼석 부족 (필요: ${next.souls}개)` };
    if (state.gold < next.gold) return { ok: false, reason: `골드 부족 (필요: ${next.gold}G)` };
    state.souls -= next.souls;
    state.gold -= next.gold;
    hs.rank += 1;
    save(state);
    return { ok: true, newRank: hs.rank, rankCfg: next };
  }

  function addExp(state, amount) {
    state.exp += Math.max(0, Math.round(amount));
    let leveledUp = 0;
    while (state.exp >= getExpNeeded(state.level)) {
      state.exp -= getExpNeeded(state.level);
      state.level += 1;
      state.statPoints += CFG.progression.statPointsPerLevel;
      leveledUp += 1;
    }
    save(state);
    return { leveledUp, level: state.level, statPoints: state.statPoints };
  }

  function allocateStat(state, key) {
    if (!["str", "dex", "int"].includes(key) || state.statPoints <= 0) return false;
    state.statPoints -= 1;
    state.stats[key] = (state.stats[key] || 0) + 1;
    save(state);
    return true;
  }

  function rollLootTier() {
    const total = CFG.lootTiers.reduce((s, t) => s + t.weight, 0);
    let r = Math.random() * total;
    for (const tier of CFG.lootTiers) {
      r -= tier.weight;
      if (r <= 0) return tier;
    }
    return CFG.lootTiers[CFG.lootTiers.length - 1];
  }

  window.STRIKE_STORAGE = {
    load,
    save,
    reset,
    getExpNeeded,
    getCollectionBonuses,
    getAuraTier,
    getHeroStats,
    getTotalPartyHp,
    getTotalPartyPower,
    getElementMultiplier,
    attemptEnchant,
    attemptPromote,
    addExp,
    allocateStat,
    rollLootTier,
  };
})();
