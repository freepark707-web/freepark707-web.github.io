(() => {
  "use strict";

  // ===== localStorage 자동 저장 & 이어하기 모듈 (머지게임 저장 패턴 재활용) =====
  function getKey() {
    return (window.BALANCE && window.BALANCE.storageKey) || "kkoryong_rpg_save_v1";
  }

  function createDefaultSave() {
    const starter = (window.BALANCE && window.BALANCE.starter) || { speciesId: "fire_baby", level: 1 };
    const starterUid = "k_1";
    return {
      version: 1,
      nextUid: 2,
      unlockedStage: 1,
      clearedStages: [],
      activeUid: starterUid,
      roster: [
        {
          uid: starterUid,
          speciesId: starter.speciesId,
          level: starter.level,
          exp: 0,
        },
      ],
      dex: [starter.speciesId],
      totalWins: 0,
      totalCaught: 1,
      updatedAt: Date.now(),
    };
  }

  function sanitizeSave(raw) {
    if (!raw || typeof raw !== "object") return createDefaultSave();
    const def = createDefaultSave();
    const validIds = new Set((window.KKORYONGS && window.KKORYONGS.list || []).map((k) => k.id));
    const maxStage = (window.STAGES && window.STAGES.list.length) || 5;
    const maxLv = (window.BALANCE && window.BALANCE.maxLevel) || 10;

    const roster = Array.isArray(raw.roster)
      ? raw.roster
          .filter((r) => r && validIds.has(r.speciesId))
          .map((r, idx) => ({
            uid: typeof r.uid === "string" && r.uid ? r.uid : `k_${idx + 1}`,
            speciesId: r.speciesId,
            level: Math.max(1, Math.min(maxLv, Math.floor(Number(r.level) || 1))),
            exp: Math.max(0, Math.floor(Number(r.exp) || 0)),
          }))
      : [];

    if (roster.length === 0) return def;

    const dexSet = new Set(
      (Array.isArray(raw.dex) ? raw.dex : []).filter((id) => validIds.has(id))
    );
    roster.forEach((r) => dexSet.add(r.speciesId));

    const activeUid = roster.some((r) => r.uid === raw.activeUid) ? raw.activeUid : roster[0].uid;
    const unlockedStage = Math.max(1, Math.min(maxStage, Math.floor(Number(raw.unlockedStage) || 1)));
    const clearedStages = Array.isArray(raw.clearedStages)
      ? Array.from(new Set(raw.clearedStages.map(Number).filter((n) => n >= 1 && n <= maxStage)))
      : [];

    return {
      version: 1,
      nextUid: Math.max(roster.length + 1, Math.floor(Number(raw.nextUid) || roster.length + 1)),
      unlockedStage,
      clearedStages,
      activeUid,
      roster,
      dex: Array.from(dexSet),
      totalWins: Math.max(0, Math.floor(Number(raw.totalWins) || 0)),
      totalCaught: Math.max(roster.length, Math.floor(Number(raw.totalCaught) || roster.length)),
      updatedAt: Number(raw.updatedAt) || Date.now(),
    };
  }

  function load() {
    try {
      const txt = localStorage.getItem(getKey());
      if (!txt) {
        const fresh = createDefaultSave();
        save(fresh);
        return { state: fresh, resumed: false };
      }
      const parsed = JSON.parse(txt);
      return { state: sanitizeSave(parsed), resumed: true };
    } catch (_) {
      return { state: createDefaultSave(), resumed: false };
    }
  }

  function save(state) {
    try {
      state.updatedAt = Date.now();
      localStorage.setItem(getKey(), JSON.stringify(state));
      return true;
    } catch (_) {
      return false;
    }
  }

  function reset() {
    const fresh = createDefaultSave();
    save(fresh);
    return fresh;
  }

  window.RPG_STORAGE = {
    load,
    save,
    reset,
    createDefaultSave,
  };
})();
