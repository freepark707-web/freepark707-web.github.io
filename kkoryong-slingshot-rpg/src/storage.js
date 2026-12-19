(() => {
  "use strict";

  const CFG = window.SRPG_CONFIG;

  function createDefaultState() {
    const ownedDragons = {};
    CFG.dragons.forEach((d) => {
      if (d.starterOwned) ownedDragons[d.id] = { rank: 0 };
    });
    return {
      version: 2,
      unlockedStage: 1,
      stageStars: {},      // { "1": 3, ... }
      coins: 120,          // 시작 환영 코인 (첫 강화/레벨업 바로 체험!)
      starsWallet: 2,      // 강화·진화용 별 재화!
      slingshotEnchant: 0, // +0 ~ +10
      slingshotBlessing: 0,// 실패 시 축복 천장 (0~100%)
      fruits: {
        apple: { level: 1 },
        grape: { level: 1 },
        donut: { level: 1 },
      },
      ownedDragons,        // { kkoryong: { rank: 0 }, ... }
      equippedDragons: ["kkoryong"], // 최대 2마리 장비 장착!
      totalRescues: 0,
    };
  }

  function sanitize(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== "object") return def;
    const merged = {
      ...def,
      ...raw,
      stageStars: { ...(raw.stageStars || {}) },
      fruits: {
        apple: { level: Math.max(1, Math.min(CFG.fruits.apple.maxLevel, Number(raw.fruits?.apple?.level) || 1)) },
        grape: { level: Math.max(1, Math.min(CFG.fruits.grape.maxLevel, Number(raw.fruits?.grape?.level) || 1)) },
        donut: { level: Math.max(1, Math.min(CFG.fruits.donut.maxLevel, Number(raw.fruits?.donut?.level) || 1)) },
      },
      ownedDragons: { ...def.ownedDragons, ...(raw.ownedDragons || {}) },
      equippedDragons: Array.isArray(raw.equippedDragons) ? raw.equippedDragons.slice(0, CFG.maxEquipSlots) : def.equippedDragons,
    };
    merged.unlockedStage = Math.max(1, Math.min(CFG.stages.length, Number(merged.unlockedStage) || 1));
    merged.coins = Math.max(0, Number(merged.coins) || 0);
    merged.starsWallet = Math.max(0, Number(merged.starsWallet) || 0);
    merged.slingshotEnchant = Math.max(0, Math.min(CFG.slingshotEnchant.maxLevel, Number(merged.slingshotEnchant) || 0));
    merged.slingshotBlessing = Math.max(0, Math.min(100, Number(merged.slingshotBlessing) || 0));
    merged.equippedDragons = merged.equippedDragons.filter((id) => Boolean(merged.ownedDragons[id]));
    return merged;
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
    } catch (_e) {
      // ignore quota errors
    }
  }

  function reset() {
    const fresh = createDefaultState();
    save(fresh);
    return fresh;
  }

  function getSlingshotAura(level) {
    for (const tier of CFG.slingshotEnchant.auraTiers) {
      if (level >= tier.minLevel) return tier;
    }
    return null;
  }

  // 장착한 꼬룡이(최대 2마리) 장비 패시브 합산!
  function getEquipBonuses(state) {
    const out = {
      appleDmgPct: 0,
      allDmgPct: 0,
      critRateBonus: 0,
      grapeSplitBonus: 0,
      grapeDmgPct: 0,
      donutPowerPct: 0,
      coinBonusPct: 0,
    };
    (state.equippedDragons || []).forEach((dId) => {
      const dCfg = CFG.dragons.find((d) => d.id === dId);
      const owned = state.ownedDragons && state.ownedDragons[dId];
      if (!dCfg || !owned) return;
      const rCfg = CFG.dragonRanks[owned.rank] || CFG.dragonRanks[0];
      const scaled = dCfg.baseBonus * rCfg.mult;
      if (dCfg.equipStat === "appleDmgPct") {
        out.appleDmgPct += scaled;
      } else if (dCfg.equipStat === "allDmgPct") {
        out.allDmgPct += scaled;
        out.critRateBonus += 0.12;
      } else if (dCfg.equipStat === "grapeSplitBonus") {
        out.grapeSplitBonus += owned.rank >= 2 ? 2 : 1;
        out.grapeDmgPct += 0.25 * rCfg.mult;
      } else if (dCfg.equipStat === "donutAndCoinPct") {
        out.donutPowerPct += scaled;
        out.coinBonusPct += scaled;
      } else if (dCfg.equipStat === "kingAllPct") {
        out.allDmgPct += scaled;
        out.coinBonusPct += 0.30;
      }
    });
    return out;
  }

  // 과일별 최종 물리 전투력/분열수/진화상태 계산! (숫자 쭉쭉↑)
  function getFruitStats(state, fruitId) {
    const fCfg = CFG.fruits[fruitId] || CFG.fruits.apple;
    const fSave = (state.fruits && state.fruits[fruitId]) || { level: 1 };
    const eq = getEquipBonuses(state);
    const slingMult = 1 + state.slingshotEnchant * CFG.slingshotEnchant.dmgBonusPerLevel;
    const isEvolved = fSave.level >= fCfg.evoLevel;

    let fruitBonusMult = 1 + eq.allDmgPct;
    if (fruitId === "apple") fruitBonusMult += eq.appleDmgPct;
    if (fruitId === "grape") fruitBonusMult += eq.grapeDmgPct;
    if (fruitId === "donut") fruitBonusMult += eq.donutPowerPct;
    if (isEvolved) fruitBonusMult *= 1.32;

    const power = Math.round((fCfg.basePower + (fSave.level - 1) * fCfg.powerPerLevel) * slingMult * fruitBonusMult);
    const damageFactor = Number((power / fCfg.basePower).toFixed(2));
    const critRate = Math.min(0.75, CFG.slingshotEnchant.baseCritRate + state.slingshotEnchant * CFG.slingshotEnchant.critRatePerLevel + eq.critRateBonus);

    // 포도 분열 수: 기본 3발 -> Lv.3(4발) -> Lv.6(5발) + 귀룡이 장착(+1~2발!)
    let splitCount = fCfg.baseSplitCount || 3;
    if (fruitId === "grape") {
      if (fSave.level >= 6) splitCount = 5;
      else if (fSave.level >= 3) splitCount = 4;
      splitCount += eq.grapeSplitBonus;
      splitCount = Math.min(7, splitCount);
    }

    return {
      fruitId,
      level: fSave.level,
      isEvolved,
      displayName: isEvolved ? fCfg.evoName : fCfg.name,
      displayIcon: isEvolved ? fCfg.evoIcon : fCfg.icon,
      power,
      damageFactor,
      critRate,
      critMult: CFG.slingshotEnchant.critMult,
      splitCount,
      shockwaveRadius: Math.round((fCfg.shockwaveRadius || 110) * (1 + eq.appleDmgPct * 0.45 + (isEvolved ? 0.25 : 0))),
      iceSlideBoost: (fCfg.iceSlideBoost || 1.48) * (1 + eq.donutPowerPct * 0.25),
      aura: getSlingshotAura(state.slingshotEnchant),
    };
  }

  function getTotalCombatPower(state) {
    const a = getFruitStats(state, "apple").power;
    const g = getFruitStats(state, "grape").power * (getFruitStats(state, "grape").splitCount / 3);
    const d = getFruitStats(state, "donut").power;
    return Math.round(a + g + d);
  }

  function getFruitUpgradeCost(state, fruitId) {
    const fCfg = CFG.fruits[fruitId];
    const lvl = state.fruits[fruitId]?.level || 1;
    if (lvl >= fCfg.maxLevel) return null;
    return {
      nextLevel: lvl + 1,
      coins: fCfg.upgradeBaseCoins + (lvl - 1) * fCfg.upgradeCoinStep,
      stars: lvl + 1 === fCfg.evoLevel ? 2 : 0, // Lv.5 진화 시 ⭐2개!
      isEvolution: lvl + 1 === fCfg.evoLevel,
    };
  }

  function upgradeFruit(state, fruitId) {
    const cost = getFruitUpgradeCost(state, fruitId);
    if (!cost) return { ok: false, reason: "이미 최대 레벨(Lv.10)!" };
    if (state.coins < cost.coins) return { ok: false, reason: `코인 부족 (필요: ${cost.coins}💰)` };
    if (state.starsWallet < cost.stars) return { ok: false, reason: `별 재화 부족 (필요: ${cost.stars}⭐)` };
    state.coins -= cost.coins;
    state.starsWallet -= cost.stars;
    state.fruits[fruitId].level += 1;
    save(state);
    return { ok: true, newLevel: state.fruits[fruitId].level, isEvolution: cost.isEvolution };
  }

  function attemptSlingshotEnchant(state, forceRoll = null) {
    if (state.slingshotEnchant >= CFG.slingshotEnchant.maxLevel) {
      return { ok: false, reason: "이미 최대 강화(+10)!" };
    }
    const next = CFG.slingshotEnchant.table[state.slingshotEnchant];
    if (state.coins < next.coins) return { ok: false, reason: `코인 부족 (필요: ${next.coins}💰)` };
    if (state.starsWallet < next.stars) return { ok: false, reason: `별 부족 (필요: ${next.stars}⭐)` };

    state.coins -= next.coins;
    state.starsWallet -= next.stars;

    const guaranteed = state.slingshotBlessing >= 100;
    const rate = guaranteed ? 1.0 : next.rate;
    const roll = forceRoll !== null ? forceRoll : Math.random();
    if (roll <= rate) {
      state.slingshotEnchant += 1;
      state.slingshotBlessing = 0;
      save(state);
      return { ok: true, success: true, newLevel: state.slingshotEnchant, aura: getSlingshotAura(state.slingshotEnchant) };
    }
    state.slingshotBlessing = Math.min(100, state.slingshotBlessing + CFG.slingshotEnchant.blessingPerFail);
    save(state);
    return { ok: true, success: false, newLevel: state.slingshotEnchant, blessing: state.slingshotBlessing };
  }

  function toggleEquipDragon(state, dragonId) {
    if (!state.ownedDragons[dragonId]) return { ok: false, reason: "아직 구출하지 못한 꼬룡이입니다!" };
    const idx = state.equippedDragons.indexOf(dragonId);
    if (idx >= 0) {
      if (state.equippedDragons.length <= 1) return { ok: false, reason: "최소 1마리는 장착해야 합니다!" };
      state.equippedDragons.splice(idx, 1);
      save(state);
      return { ok: true, equipped: false };
    }
    if (state.equippedDragons.length >= CFG.maxEquipSlots) {
      state.equippedDragons.shift(); // 가장 앞 슬롯 교체
    }
    state.equippedDragons.push(dragonId);
    save(state);
    return { ok: true, equipped: true };
  }

  function evolveDragon(state, dragonId) {
    const owned = state.ownedDragons[dragonId];
    if (!owned) return { ok: false, reason: "미보유 꼬룡이" };
    const nextRank = CFG.dragonRanks[owned.rank + 1];
    if (!nextRank) return { ok: false, reason: "이미 전설 진화 완료!" };
    if (state.coins < nextRank.coins) return { ok: false, reason: `코인 부족 (필요: ${nextRank.coins}💰)` };
    if (state.starsWallet < nextRank.stars) return { ok: false, reason: `별 부족 (필요: ${nextRank.stars}⭐)` };
    state.coins -= nextRank.coins;
    state.starsWallet -= nextRank.stars;
    owned.rank += 1;
    save(state);
    return { ok: true, newRank: owned.rank, rankCfg: nextRank };
  }

  window.SRPG_STORAGE = {
    load,
    save,
    reset,
    getSlingshotAura,
    getEquipBonuses,
    getFruitStats,
    getTotalCombatPower,
    getFruitUpgradeCost,
    upgradeFruit,
    attemptSlingshotEnchant,
    toggleEquipDragon,
    evolveDragon,
  };
})();
