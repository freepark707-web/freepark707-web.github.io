(() => {
  "use strict";

  // ===== localStorage 자동 저장 & 이어하기 모듈 =====
  function getKey() {
    return (window.RESCUE_CONFIG && window.RESCUE_CONFIG.storageKey) || "kkoryong_rescue_save_v1";
  }

  function createDefaultSave() {
    return {
      version: 1,
      unlockedStage: 1,
      stars: {},        // { [stageId]: 1|2|3 }
      rescuedDex: [],   // 구출한 dragonId 목록
      totalShots: 0,
      updatedAt: Date.now(),
    };
  }

  function sanitize(raw) {
    if (!raw || typeof raw !== "object") return createDefaultSave();
    const cfg = window.RESCUE_CONFIG;
    const maxStage = (cfg && cfg.stages.length) || 5;
    const validDragons = new Set((cfg && cfg.dragons || []).map((d) => d.id));

    const stars = {};
    if (raw.stars && typeof raw.stars === "object") {
      Object.keys(raw.stars).forEach((k) => {
        const id = Number(k);
        const v = Number(raw.stars[k]);
        if (id >= 1 && id <= maxStage && v >= 1 && v <= 3) {
          stars[id] = Math.floor(v);
        }
      });
    }

    const rescuedDex = Array.from(
      new Set((Array.isArray(raw.rescuedDex) ? raw.rescuedDex : []).filter((id) => validDragons.has(id)))
    );

    const unlockedStage = Math.max(1, Math.min(maxStage, Math.floor(Number(raw.unlockedStage) || 1)));
    return {
      version: 1,
      unlockedStage,
      stars,
      rescuedDex,
      totalShots: Math.max(0, Math.floor(Number(raw.totalShots) || 0)),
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
      return { state: sanitize(JSON.parse(txt)), resumed: true };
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

  window.RESCUE_STORAGE = { load, save, reset, createDefaultSave };
})();
