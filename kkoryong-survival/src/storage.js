(() => {
  "use strict";

  const CFG = window.SURV_CONFIG;
  const CODE_PREFIX = "KKORYONG_V11:";

  function createDefaultStats() {
    return {
      totalKills: 0,
      totalFevers: 0,
      totalJustDodges: 0,
      totalSupplyDrops: 0,
      totalMissions: 0,
      totalSynergies: 0,
      totalBossKills: 0,
    };
  }

  function createDefaultPets() {
    const petsRoot = (CFG && CFG.pets) || {};
    const list = Array.isArray(petsRoot.list) ? petsRoot.list : [];
    const defSlots = Math.max(1, Math.floor(Number(petsRoot.defaultEquipSlots) || 1));
    const maxSlots = Math.max(defSlots, Math.floor(Number(petsRoot.maxEquipSlots) || 2));
    const unlocked = [];
    const levels = {};
    const equipped = [];
    for (const p of list) {
      if ((Number(p.unlockCost) || 0) <= 0 || p.unlockMethod === "free") {
        unlocked.push(p.id);
        levels[p.id] = 1;
        if (equipped.length < defSlots) equipped.push(p.id);
      }
    }
    return { unlocked, levels, equipped, equipSlots: Math.min(maxSlots, defSlots) };
  }

  function sanitizePets(rawPets) {
    const petsRoot = (CFG && CFG.pets) || {};
    const list = Array.isArray(petsRoot.list) ? petsRoot.list : [];
    const defSlots = Math.max(1, Math.floor(Number(petsRoot.defaultEquipSlots) || 1));
    const maxSlots = Math.max(defSlots, Math.floor(Number(petsRoot.maxEquipSlots) || 2));
    const validMap = {};
    for (const p of list) validMap[p.id] = p;
    const legacyMap = { pet_collector: "pet_pig", pet_combat: "pet_bee" };
    const mapId = (id) => (validMap[id] ? id : (legacyMap[id] && validMap[legacyMap[id]] ? legacyMap[id] : null));
    const def = createDefaultPets();
    if (!rawPets || typeof rawPets !== "object") return def;

    const equipSlots = Math.max(defSlots, Math.min(maxSlots, Math.floor(Number(rawPets.equipSlots) || defSlots)));
    const unlockedSet = new Set(def.unlocked);
    if (Array.isArray(rawPets.unlocked)) {
      for (const rawId of rawPets.unlocked) {
        const id = mapId(rawId);
        if (id) unlockedSet.add(id);
      }
    }
    const unlocked = [...unlockedSet];
    const levels = {};
    for (const id of unlocked) {
      const cfg = validMap[id];
      const maxLv = Math.max(1, Number(cfg && cfg.maxLv) || 5);
      let rawLv = rawPets.levels && rawPets.levels[id];
      if (!rawLv && rawPets.levels) {
        if (id === "pet_pig") rawLv = rawPets.levels.pet_collector;
        else if (id === "pet_bee") rawLv = rawPets.levels.pet_combat;
      }
      levels[id] = Math.max(1, Math.min(maxLv, Math.floor(Number(rawLv) || 1)));
    }
    const equipped = [];
    if (Array.isArray(rawPets.equipped)) {
      for (const rawId of rawPets.equipped) {
        const id = mapId(rawId);
        if (id && unlockedSet.has(id) && !equipped.includes(id) && equipped.length < equipSlots) {
          equipped.push(id);
        }
      }
    } else if (def.equipped.length) {
      equipped.push(...def.equipped.slice(0, equipSlots));
    }
    return { unlocked, levels, equipped, equipSlots };
  }

  function sanitizeDifficultyId(rawId) {
    const diffRoot = (CFG && CFG.difficulties) || {};
    const list = Array.isArray(diffRoot.list) ? diffRoot.list : [];
    if (list.some((d) => d.id === rawId)) return rawId;
    return diffRoot.defaultId || "easy";
  }

  function getDifficultyCfg(diffId) {
    const diffRoot = (CFG && CFG.difficulties) || {};
    const list = Array.isArray(diffRoot.list) ? diffRoot.list : [];
    return list.find((d) => d.id === diffId)
      || list.find((d) => d.id === (diffRoot.defaultId || "easy"))
      || list[0]
      || { id: "normal", icon: "🐥🐥", name: "보통", shortName: "🐥🐥보통", subLabel: "중간", stars: "⭐⭐", color: "#facc15", spawnSpeedMult: 1, maxEnemiesMult: 1, enemyHpMult: 1, enemyDmgMult: 1 };
  }

  function createDefault() {
    return {
      version: 13,
      savedAt: 0,
      playerLevel: 1,
      playerExp: 0,
      bestKills: 0,
      bestTimeSec: 0,
      bestLevel: 1,
      gold: 0,
      heroId: "kkoryong",
      stageId: "goldmark",
      difficultyId: sanitizeDifficultyId(null),
      cameraMode: "vamp3d",
      lang: "ko",
      clearedStages: {},
      stageBestDiff: {},
      unlockedStages: { goldmark: true },
      permUpgrades: { atk: 0, hp: 0, crit: 0, magnet: 0, fever: 0, greed: 0 },
      pets: createDefaultPets(),
      stats: createDefaultStats(),
      claimedQuests: {},
      seenHints: {},
      tutorialDone: false,
      tutorialRewardClaimed: false,
      activeRun: null,
    };
  }

  function getAccountExpNeed(lv) {
    const l = Math.max(1, Math.floor(Number(lv) || 1));
    return Math.round(100 + (l - 1) * 42);
  }

  function getHeroTier(lv) {
    const tiers = (CFG && Array.isArray(CFG.heroTiers) && CFG.heroTiers.length)
      ? CFG.heroTiers
      : [{ tier: 1, minLv: 1, scale: 1.0, crown: 0, wings: 0, orbs: 0, halo: false, color: "#38bdf8", name: { ko: "🌱 수습 탐험가", vi: "🌱 Thám Hiểm Nhí", en: "🌱 Novice Explorer" } }];
    const n = Math.max(1, Math.floor(Number(lv) || 1));
    let best = tiers[0];
    for (const t of tiers) {
      if (n >= (t.minLv || 1)) best = t;
    }
    return best;
  }

  function getEffectiveLevel(st) {
    if (!st) return 1;
    return Math.max(1, Math.floor(Number(st.playerLevel) || 1), Math.floor(Number(st.bestLevel) || 1));
  }

  function isStageUnlocked(st, stageOrId) {
    const stages = CFG.stages || [];
    const cfg = typeof stageOrId === "string"
      ? stages.find((s) => s.id === stageOrId)
      : stageOrId;
    if (!cfg) return true;
    const req = Math.max(1, Number(cfg.unlockLv) || 1);
    if (req <= 1) return true;
    if (st && st.unlockedStages && st.unlockedStages[cfg.id]) return true;
    if (st && st.clearedStages && st.clearedStages[cfg.id]) return true;
    return getEffectiveLevel(st) >= req;
  }

  function getNextLockedStage(st) {
    const stages = CFG.stages || [];
    return stages.find((s) => !isStageUnlocked(st, s)) || null;
  }

  function sanitizeRun(raw) {
    if (!raw || typeof raw !== "object") return null;
    const validHero = CFG.heroes.some((h) => h.id === raw.heroId) ? raw.heroId : "kkoryong";
    const validStage = (CFG.stages && CFG.stages.some((s) => s.id === raw.stageId)) ? raw.stageId : "goldmark";
    const validCam = (raw.cameraMode === "top" || raw.cameraMode === "tps3d" || raw.cameraMode === "vamp3d")
      ? raw.cameraMode
      : "vamp3d";
    const validPhase = ["explore", "levelwait", "boss", "portal", "endless"].includes(raw.stagePhase) ? raw.stagePhase : "explore";
    const hp = Math.max(1, Math.round(Number(raw.hp) || 1));
    const maxHp = Math.max(hp, Math.round(Number(raw.maxHp) || hp));

    const skillLevels = { main_up: 1 };
    if (raw.skillLevels && typeof raw.skillLevels === "object") {
      Object.keys(raw.skillLevels).forEach((k) => {
        const cfg = CFG.skills.find((s) => s.id === k);
        if (cfg) {
          skillLevels[k] = Math.max(1, Math.min(cfg.maxLv, Math.floor(Number(raw.skillLevels[k]) || 1)));
        }
      });
    }

    const activeSlots = Array.isArray(raw.activeSlots)
      ? raw.activeSlots.filter((id) => CFG.skills.some((s) => s.id === id)).slice(0, 6)
      : ["main_up"];
    if (!activeSlots.length) activeSlots.push("main_up");

    const missions = Array.isArray(raw.missions)
      ? raw.missions.slice(0, 8).map((m) => ({
          id: String(m.id || ""),
          x: Number(m.x) || 0,
          y: Number(m.y) || 0,
          progress: Math.max(0, Number(m.progress) || 0),
          done: !!m.done,
          eliteHp: Number(m.eliteHp) || 0,
          eliteMaxHp: Number(m.eliteMaxHp) || 0,
        }))
      : [];

    const boss = (raw.boss && typeof raw.boss === "object" && Number(raw.boss.hp) > 0)
      ? {
          x: Number(raw.boss.x) || 0,
          y: Number(raw.boss.y) || 0,
          hp: Math.max(1, Math.round(Number(raw.boss.hp) || 1)),
          maxHp: Math.max(1, Math.round(Number(raw.boss.maxHp) || Number(raw.boss.hp) || 1)),
          bossTitle: String(raw.boss.bossTitle || "👑 지역 수호 보스"),
        }
      : null;

    const ep = raw.exitPortal && typeof raw.exitPortal === "object"
      ? {
          open: !!raw.exitPortal.open,
          x: Number(raw.exitPortal.x) || 0,
          y: Number(raw.exitPortal.y) || 0,
          radius: Math.max(60, Number(raw.exitPortal.radius) || 94),
          holdSec: Math.max(0, Math.min(1.2, Number(raw.exitPortal.holdSec) || 0)),
        }
      : { open: false, x: 0, y: 0, radius: 94, holdSec: 0 };

    return {
      savedAt: Math.max(0, Number(raw.savedAt) || Date.now()),
      heroId: validHero,
      stageId: validStage,
      difficultyId: sanitizeDifficultyId(raw.difficultyId),
      cameraMode: validCam,
      cameraYaw: Number(raw.cameraYaw) || 0,
      camZoom: Math.max(0.75, Math.min(1.42, Number(raw.camZoom) || 1.0)),
      px: Number(raw.px) || 1140,
      py: Number(raw.py) || 675,
      facingAngle: Number(raw.facingAngle) || -Math.PI * 0.5,
      hp,
      maxHp,
      energy: Math.max(0, Math.min(100, Number(raw.energy) || 0)),
      level: Math.max(1, Math.floor(Number(raw.level) || 1)),
      stageStartLv: Math.max(1, Math.floor(Number(raw.stageStartLv) || 1)),
      exp: Math.max(0, Math.floor(Number(raw.exp) || 0)),
      expNeed: Math.max(50, Math.floor(Number(raw.expNeed) || 85)),
      kills: Math.max(0, Math.floor(Number(raw.kills) || 0)),
      runGold: Math.max(0, Math.floor(Number(raw.runGold) || 0)),
      elapsed: Math.max(0, Number(raw.elapsed) || 0),
      waveIdx: Math.max(0, Math.min((CFG.waves ? CFG.waves.length : 1) - 1, Math.floor(Number(raw.waveIdx) || 0))),
      skillLevels,
      activeSlots,
      weaponEvolved: !!raw.weaponEvolved,
      synergies: Array.isArray(raw.synergies)
        ? raw.synergies.filter((id) => (
          (CFG.evolutions || []).some((e) => e.id === id)
          || (CFG.synergies || []).some((s) => s.id === id)
        ))
        : [],
      relics: Array.isArray(raw.relics) ? raw.relics.filter((id) => (CFG.relics || []).some((r) => r.id === id)) : [],
      fever: Math.max(0, Math.min(100, Number(raw.fever) || 0)),
      feverTimer: Math.max(0, Math.min(15, Number(raw.feverTimer) || 0)),
      justDodgeCount: Math.max(0, Math.floor(Number(raw.justDodgeCount) || 0)),
      stagePhase: validPhase,
      stageBossSpawned: !!raw.stageBossSpawned,
      stageClearedThisRun: !!raw.stageClearedThisRun,
      spawnedMiniBosses: Array.isArray(raw.spawnedMiniBosses) ? raw.spawnedMiniBosses.map((n) => Math.floor(Number(n) || 0)) : [],
      miniBossKills: Math.max(0, Math.floor(Number(raw.miniBossKills) || 0)),
      bossSpawnedWave: (raw.bossSpawnedWave && typeof raw.bossSpawnedWave === "object") ? { ...raw.bossSpawnedWave } : {},
      missions,
      boss,
      exitPortal: ep,
    };
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== "object") return createDefault();
    const validHero = CFG.heroes.some((h) => h.id === raw.heroId) ? raw.heroId : "kkoryong";
    const validStage = (CFG.stages && CFG.stages.some((s) => s.id === raw.stageId)) ? raw.stageId : "goldmark";
    const validCam = (raw.cameraMode === "top" || raw.cameraMode === "tps3d" || raw.cameraMode === "vamp3d")
      ? raw.cameraMode
      : "vamp3d";
    const validLang = (raw.lang === "vi" || raw.lang === "en") ? raw.lang : "ko";
    const pu = raw.permUpgrades || {};
    const cs = {};
    if (raw.clearedStages && typeof raw.clearedStages === "object") {
      Object.keys(raw.clearedStages).forEach((k) => {
        const cnt = Math.max(0, Math.floor(Number(raw.clearedStages[k]) || 0));
        if (cnt > 0) cs[k] = cnt;
      });
    }
    const us = { goldmark: true };
    if (raw.unlockedStages && typeof raw.unlockedStages === "object") {
      Object.keys(raw.unlockedStages).forEach((k) => {
        if (raw.unlockedStages[k]) us[k] = true;
      });
    }
    // 기존에 클리어한 스테이지가 있으면 다음 명소 자동 해금 + 스테이지 대역에 맞게 탐험가 레벨 최소 보장!
    let stageMinLv = 1;
    (CFG.stages || []).forEach((s) => {
      if (cs[s.id]) {
        if (s.nextStageId) {
          us[s.nextStageId] = true;
          const nxt = (CFG.stages || []).find((x) => x.id === s.nextStageId);
          if (nxt && nxt.unlockLv) stageMinLv = Math.max(stageMinLv, nxt.unlockLv);
        } else {
          stageMinLv = Math.max(stageMinLv, CFG.worldMapGoalLv || 80);
        }
      }
    });
    const bestLv = Math.max(1, Math.floor(Number(raw.bestLevel) || 1));
    const pLv = Math.max(bestLv, stageMinLv, Math.floor(Number(raw.playerLevel) || 1));
    const rawStats = (raw.stats && typeof raw.stats === "object") ? raw.stats : {};
    const stats = createDefaultStats();
    Object.keys(stats).forEach((k) => {
      stats[k] = Math.max(0, Math.floor(Number(rawStats[k]) || 0));
    });
    const cq = {};
    if (raw.claimedQuests && typeof raw.claimedQuests === "object") {
      Object.keys(raw.claimedQuests).forEach((k) => {
        if (raw.claimedQuests[k]) cq[k] = true;
      });
    }
    const sbd = {};
    if (raw.stageBestDiff && typeof raw.stageBestDiff === "object") {
      Object.keys(raw.stageBestDiff).forEach((k) => {
        sbd[k] = sanitizeDifficultyId(raw.stageBestDiff[k]);
      });
    }
    const st = {
      version: 13,
      savedAt: Math.max(0, Number(raw.savedAt) || 0),
      playerLevel: pLv,
      playerExp: Math.max(0, Math.floor(Number(raw.playerExp) || 0)),
      bestKills: Math.max(0, Math.floor(Number(raw.bestKills) || 0)),
      bestTimeSec: Math.max(0, Math.floor(Number(raw.bestTimeSec) || 0)),
      bestLevel: bestLv,
      gold: Math.max(0, Math.floor(Number(raw.gold) || 0)),
      heroId: validHero,
      stageId: validStage,
      difficultyId: sanitizeDifficultyId(raw.difficultyId),
      cameraMode: validCam,
      lang: validLang,
      clearedStages: cs,
      stageBestDiff: sbd,
      unlockedStages: us,
      permUpgrades: {
        atk: Math.max(0, Math.min(10, Math.floor(Number(pu.atk) || 0))),
        hp: Math.max(0, Math.min(10, Math.floor(Number(pu.hp) || 0))),
        crit: Math.max(0, Math.min(8, Math.floor(Number(pu.crit) || 0))),
        magnet: Math.max(0, Math.min(8, Math.floor(Number(pu.magnet) || 0))),
        fever: Math.max(0, Math.min(8, Math.floor(Number(pu.fever) || 0))),
        greed: Math.max(0, Math.min(8, Math.floor(Number(pu.greed) || 0))),
      },
      pets: sanitizePets(raw.pets),
      stats,
      claimedQuests: cq,
      seenHints: (() => {
        const sh = {};
        if (raw.seenHints && typeof raw.seenHints === "object") {
          Object.keys(raw.seenHints).slice(0, 64).forEach((k) => {
            if (raw.seenHints[k]) sh[String(k)] = true;
          });
        }
        return sh;
      })(),
      tutorialDone: typeof raw.tutorialDone === "boolean"
        ? raw.tutorialDone
        : ((Math.floor(Number(raw.bestKills) || 0) > 0) || (Math.floor(Number(raw.bestTimeSec) || 0) > 0)),
      tutorialRewardClaimed: !!raw.tutorialRewardClaimed,
      activeRun: sanitizeRun(raw.activeRun),
    };
    if (!isStageUnlocked(st, st.stageId)) {
      st.stageId = "goldmark";
    }
    return st;
  }

  function load() {
    try {
      const txt = localStorage.getItem(CFG.storageKey);
      if (!txt) return createDefault();
      return sanitizeState(JSON.parse(txt));
    } catch (_e) {
      return createDefault();
    }
  }

  function save(st) {
    try {
      st.version = 13;
      st.savedAt = Date.now();
      localStorage.setItem(CFG.storageKey, JSON.stringify(st));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function addStat(st, key, delta = 1) {
    if (!st) return 0;
    if (!st.stats || typeof st.stats !== "object") st.stats = createDefaultStats();
    st.stats[key] = Math.max(0, (Number(st.stats[key]) || 0) + Math.max(0, Math.floor(delta || 0)));
    return st.stats[key];
  }

  function getClaimableQuestCount(st) {
    const qs = CFG.quests || [];
    const stats = (st && st.stats) || {};
    const claimed = (st && st.claimedQuests) || {};
    return qs.filter((q) => !claimed[q.id] && (Number(stats[q.stat]) || 0) >= q.target).length;
  }

  function claimQuest(st, questId) {
    const q = (CFG.quests || []).find((x) => x.id === questId);
    if (!q || !st) return { ok: false };
    if (!st.claimedQuests) st.claimedQuests = {};
    if (st.claimedQuests[q.id]) return { ok: false };
    const cur = (st.stats && Number(st.stats[q.stat])) || 0;
    if (cur < q.target) return { ok: false };
    st.claimedQuests[q.id] = true;
    st.gold += Math.max(0, Math.floor(q.rewardGold || 0));
    const prog = grantAccountExp(st, q.rewardExp || 0, 1);
    return { ok: true, quest: q, ...prog };
  }

  function saveActiveRun(st, runSnapshot) {
    st.activeRun = sanitizeRun(runSnapshot);
    return save(st);
  }

  function clearActiveRun(st) {
    st.activeRun = null;
    return save(st);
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

  function grantAccountExp(st, expGain = 0, runLevel = 1) {
    const oldEff = getEffectiveLevel(st);
    const prevUnlocked = new Set((CFG.stages || []).filter((s) => isStageUnlocked(st, s)).map((s) => s.id));
    st.playerLevel = Math.max(1, Math.floor(Number(st.playerLevel) || 1));
    st.playerExp = Math.max(0, Math.floor(Number(st.playerExp) || 0)) + Math.max(0, Math.floor(expGain || 0));
    if (runLevel > (st.bestLevel || 1)) st.bestLevel = Math.floor(runLevel);
    if (st.bestLevel > st.playerLevel) st.playerLevel = st.bestLevel;
    while (st.playerExp >= getAccountExpNeed(st.playerLevel)) {
      st.playerExp -= getAccountExpNeed(st.playerLevel);
      st.playerLevel += 1;
    }
    const newEff = getEffectiveLevel(st);
    const unlockedStages = (CFG.stages || []).filter((s) => !prevUnlocked.has(s.id) && isStageUnlocked(st, s));
    save(st);
    return {
      leveledUp: newEff > oldEff,
      oldLevel: oldEff,
      newLevel: newEff,
      unlockedStages,
    };
  }

  function recordResult(st, kills, timeSec, level, earnedGold, accountExpGain = 0) {
    const isNewBest = kills > st.bestKills;
    if (kills > st.bestKills) st.bestKills = kills;
    if (timeSec > st.bestTimeSec) st.bestTimeSec = timeSec;
    if (level > st.bestLevel) st.bestLevel = level;
    st.gold += Math.max(0, Math.floor(earnedGold || 0));
    const prog = grantAccountExp(st, accountExpGain, level);
    return { state: st, isNewBest, ...prog };
  }

  function recordStageClear(st, stageId, bonusGold = 0, bonusAccountExp = 0, runLevel = 1, diffId = null) {
    if (!st.clearedStages || typeof st.clearedStages !== "object") st.clearedStages = {};
    if (!st.stageBestDiff || typeof st.stageBestDiff !== "object") st.stageBestDiff = {};
    if (!st.unlockedStages || typeof st.unlockedStages !== "object") st.unlockedStages = { goldmark: true };
    const prevUnlocked = new Set((CFG.stages || []).filter((s) => isStageUnlocked(st, s)).map((s) => s.id));
    const firstClear = !st.clearedStages[stageId];
    st.clearedStages[stageId] = (st.clearedStages[stageId] || 0) + 1;
    const rankOrder = { easy: 1, normal: 2, hard: 3 };
    const curDiff = sanitizeDifficultyId(diffId || st.difficultyId);
    const prevBest = st.stageBestDiff[stageId];
    if (!prevBest || (rankOrder[curDiff] || 0) >= (rankOrder[prevBest] || 0)) {
      st.stageBestDiff[stageId] = curDiff;
    }
    // 🔓 Phase B: 스테이지 클리어 시 다음 명소 즉시 해금 + 다음 스테이지 권장 레벨 최소 보장!
    const stCfg = (CFG.stages || []).find((s) => s.id === stageId);
    let minNextLv = 1;
    if (stCfg && stCfg.nextStageId) {
      st.unlockedStages[stCfg.nextStageId] = true;
      const nxtCfg = (CFG.stages || []).find((x) => x.id === stCfg.nextStageId);
      if (nxtCfg && nxtCfg.unlockLv) minNextLv = nxtCfg.unlockLv;
    } else if (stCfg) {
      minNextLv = CFG.worldMapGoalLv || 80;
    }
    if ((st.playerLevel || 1) < minNextLv) st.playerLevel = minNextLv;
    st.gold += Math.max(0, Math.floor(bonusGold || 0));
    const prog = grantAccountExp(st, bonusAccountExp, Math.max(runLevel, minNextLv));
    const newlyUnlocked = (CFG.stages || []).filter((s) => !prevUnlocked.has(s.id) && isStageUnlocked(st, s));
    return { state: st, firstClear, ...prog, unlockedStages: newlyUnlocked };
  }

  function calcChecksum(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 65536).toString(16).padStart(4, "0");
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function encodeSaveCode(st) {
    const clean = sanitizeState(st);
    clean.savedAt = clean.savedAt || Date.now();
    const payload = utf8ToBase64(JSON.stringify(clean));
    const sig = calcChecksum(payload);
    return `${CODE_PREFIX}${payload}.${sig}`;
  }

  function decodeSaveCode(rawInput) {
    const text = String(rawInput || "").trim();
    if (!text) throw new Error("세이브 코드가 비어 있습니다.");

    // JSON 직접 붙여넣기도 친절하게 지원!
    if (text.startsWith("{")) {
      const parsed = JSON.parse(text);
      return sanitizeState(parsed);
    }

    if (!text.startsWith(CODE_PREFIX)) {
      throw new Error("올바른 꼬룡이 세이브 코드(KKORYONG_V11:...)가 아닙니다.");
    }
    const body = text.slice(CODE_PREFIX.length);
    const dotIdx = body.lastIndexOf(".");
    if (dotIdx <= 0) throw new Error("세이브 코드 형식이 손상되었습니다.");
    const payload = body.slice(0, dotIdx);
    const sig = body.slice(dotIdx + 1).toLowerCase();
    if (calcChecksum(payload) !== sig) {
      throw new Error("세이브 코드 일부가 잘렸거나 변경되었습니다. 전체를 다시 복사해 주세요.");
    }
    const jsonStr = base64ToUtf8(payload);
    const parsed = JSON.parse(jsonStr);
    return sanitizeState(parsed);
  }

  function exportJsonString(st) {
    const clean = sanitizeState(st);
    clean.savedAt = clean.savedAt || Date.now();
    return JSON.stringify(clean, null, 2);
  }

  function importJsonString(txt) {
    const parsed = JSON.parse(String(txt || ""));
    if (!parsed || typeof parsed !== "object") {
      throw new Error("유효한 백업 JSON 파일이 아닙니다.");
    }
    return sanitizeState(parsed);
  }

  function formatSavedAt(ts) {
    if (!ts || ts <= 0) return "아직 저장 기록 없음";
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function getPetCfg(petId) {
    const list = (CFG && CFG.pets && Array.isArray(CFG.pets.list)) ? CFG.pets.list : [];
    return list.find((p) => p.id === petId) || null;
  }

  function getPetUpgradeCost(petOrId, curLv = 1) {
    const p = typeof petOrId === "string" ? getPetCfg(petOrId) : petOrId;
    if (!p) return 99999;
    const lv = Math.max(1, Math.floor(Number(curLv) || 1));
    if (Array.isArray(p.upgradeCosts) && p.upgradeCosts.length > 0) {
      const idx = Math.min(p.upgradeCosts.length - 1, lv - 1);
      return Math.max(10, Math.round(Number(p.upgradeCosts[idx]) || 100));
    }
    return Math.round((Number(p.upgradeBaseCost) || 90) + (lv - 1) * (Number(p.upgradeStepCost) || 75));
  }

  function expandPetSlot(st) {
    if (!st) return { ok: false, reason: "invalid" };
    const petsRoot = (CFG && CFG.pets) || {};
    const maxSlots = Math.max(1, Math.floor(Number(petsRoot.maxEquipSlots) || 2));
    const cost = Math.max(0, Math.floor(Number(petsRoot.slotExpandCost) || 220));
    st.pets = sanitizePets(st.pets);
    if (st.pets.equipSlots >= maxSlots) return { ok: false, reason: "max" };
    if (st.gold < cost) return { ok: false, reason: "gold", cost };
    st.gold -= cost;
    st.pets.equipSlots += 1;
    save(st);
    return { ok: true, equipSlots: st.pets.equipSlots, cost };
  }

  function unlockPet(st, petId) {
    if (!st) return { ok: false, reason: "invalid" };
    const p = getPetCfg(petId);
    if (!p) return { ok: false, reason: "not_found" };
    st.pets = sanitizePets(st.pets);
    if (st.pets.unlocked.includes(petId)) return { ok: false, reason: "already" };
    const cost = Math.max(0, Math.floor(Number(p.unlockCost) || 0));
    if (st.gold < cost) return { ok: false, reason: "gold", cost };
    st.gold -= cost;
    st.pets.unlocked.push(petId);
    st.pets.levels[petId] = 1;
    const curCap = Math.max(1, Number(st.pets.equipSlots) || 1);
    if (st.pets.equipped.length < curCap && !st.pets.equipped.includes(petId)) {
      st.pets.equipped.push(petId);
    }
    save(st);
    return { ok: true, pet: p, cost, lv: 1 };
  }

  function upgradePet(st, petId) {
    if (!st) return { ok: false, reason: "invalid" };
    const p = getPetCfg(petId);
    if (!p) return { ok: false, reason: "not_found" };
    st.pets = sanitizePets(st.pets);
    if (!st.pets.unlocked.includes(petId)) return { ok: false, reason: "locked" };
    const curLv = Math.max(1, Math.floor(Number(st.pets.levels[petId]) || 1));
    const maxLv = Math.max(1, Number(p.maxLv) || 5);
    if (curLv >= maxLv) return { ok: false, reason: "max" };
    const cost = getPetUpgradeCost(p, curLv);
    if (st.gold < cost) return { ok: false, reason: "gold", cost };
    st.gold -= cost;
    st.pets.levels[petId] = curLv + 1;
    save(st);
    return { ok: true, pet: p, cost, lv: curLv + 1 };
  }

  function toggleEquipPet(st, petId) {
    if (!st) return { ok: false, reason: "invalid" };
    const p = getPetCfg(petId);
    if (!p) return { ok: false, reason: "not_found" };
    st.pets = sanitizePets(st.pets);
    if (!st.pets.unlocked.includes(petId)) return { ok: false, reason: "locked" };
    const idx = st.pets.equipped.indexOf(petId);
    let equipped = false;
    if (idx >= 0) {
      st.pets.equipped.splice(idx, 1);
      equipped = false;
    } else {
      const curCap = Math.max(1, Number(st.pets.equipSlots) || 1);
      if (st.pets.equipped.length >= curCap) {
        st.pets.equipped.shift();
      }
      st.pets.equipped.push(petId);
      equipped = true;
    }
    save(st);
    return { ok: true, pet: p, equipped, equippedList: [...st.pets.equipped] };
  }

  function hasSeenHint(st, hintId) {
    if (!st || !hintId) return false;
    return !!(st.seenHints && st.seenHints[String(hintId)]);
  }

  function markHintSeen(st, hintId) {
    if (!st || !hintId) return false;
    if (!st.seenHints || typeof st.seenHints !== "object") st.seenHints = {};
    const key = String(hintId);
    if (st.seenHints[key]) return false;
    st.seenHints[key] = true;
    save(st);
    return true;
  }

  function completeTutorial(st, rewardGold = 0) {
    if (!st) return { rewarded: false, bonusGold: 0 };
    st.tutorialDone = true;
    let rewarded = false;
    let bonusGold = 0;
    const g = Math.max(0, Math.floor(Number(rewardGold) || 0));
    if (g > 0 && !st.tutorialRewardClaimed) {
      st.tutorialRewardClaimed = true;
      st.gold = (st.gold || 0) + g;
      rewarded = true;
      bonusGold = g;
    }
    save(st);
    return { rewarded, bonusGold };
  }

  window.SURV_STORAGE = {
    load,
    save,
    saveActiveRun,
    clearActiveRun,
    reset,
    sanitizeState,
    getAccountExpNeed,
    getEffectiveLevel,
    getHeroTier,
    isStageUnlocked,
    getNextLockedStage,
    grantAccountExp,
    addStat,
    getClaimableQuestCount,
    claimQuest,
    getUpgradeCost,
    buyPermUpgrade,
    getPetCfg,
    getPetUpgradeCost,
    getDifficultyCfg,
    sanitizeDifficultyId,
    hasSeenHint,
    markHintSeen,
    completeTutorial,
    expandPetSlot,
    unlockPet,
    upgradePet,
    toggleEquipPet,
    recordResult,
    recordStageClear,
    encodeSaveCode,
    decodeSaveCode,
    exportJsonString,
    importJsonString,
    formatSavedAt,
  };
})();
