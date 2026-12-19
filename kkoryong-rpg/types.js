(() => {
  "use strict";

  // ===== 속성 및 가위바위보 상성표 (불 > 풀 > 물 > 불) =====
  const TYPE_DEFS = {
    fire: {
      id: "fire",
      name: "불",
      icon: "🔥",
      color: "#ef4444",
      bgColor: "#fee2e2",
      beats: "grass",
      weakTo: "water",
    },
    grass: {
      id: "grass",
      name: "풀",
      icon: "🌿",
      color: "#16a34a",
      bgColor: "#dcfce7",
      beats: "water",
      weakTo: "fire",
    },
    water: {
      id: "water",
      name: "물",
      icon: "💧",
      color: "#2563eb",
      bgColor: "#dbeafe",
      beats: "fire",
      weakTo: "grass",
    },
    normal: {
      id: "normal",
      name: "일반",
      icon: "⭐",
      color: "#64748b",
      bgColor: "#f1f5f9",
      beats: null,
      weakTo: null,
    },
  };

  function getMultiplier(attackType, defendType) {
    const multCfg = (window.BALANCE && window.BALANCE.typeMultiplier) || {
      advantage: 1.5,
      neutral: 1.0,
      disadvantage: 0.5,
    };
    const atk = TYPE_DEFS[attackType];
    if (!atk || !defendType || attackType === "normal") {
      return { mult: multCfg.neutral, relation: "neutral", label: "" };
    }
    if (atk.beats === defendType) {
      return { mult: multCfg.advantage, relation: "advantage", label: "효과 굉장해! (1.5배)" };
    }
    if (atk.weakTo === defendType) {
      return { mult: multCfg.disadvantage, relation: "disadvantage", label: "효과 별로... (0.5배)" };
    }
    return { mult: multCfg.neutral, relation: "neutral", label: "" };
  }

  window.TYPES = {
    list: ["fire", "grass", "water"],
    defs: TYPE_DEFS,
    get: (id) => TYPE_DEFS[id] || TYPE_DEFS.normal,
    getMultiplier,
  };
})();
