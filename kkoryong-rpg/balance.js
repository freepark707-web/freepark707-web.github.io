(() => {
  "use strict";

  // ===== 꼬룡이 수집 RPG — 밸런스 통합 설정 (모든 숫자는 여기서 조절!) =====
  window.BALANCE = {
    // 게임 시작 시 기본 지급 꼬룡이 (오리지널 꼬룡이!)
    starter: {
      speciesId: "kkoryong",
      level: 1,
    },

    // 최대 레벨 및 레벨업 필요 경험치 테이블 (인덱스 = 현재 레벨 -> 다음 레벨 필요 EXP)
    maxLevel: 20,
    expTable: {
      1: 30,   // Lv.1 -> Lv.2 (스테이지 1 첫 승리로 레벨업 맛보기!)
      2: 55,   // Lv.2 -> Lv.3
      3: 85,   // Lv.3 -> Lv.4
      4: 125,  // Lv.4 -> Lv.5
      5: 175,  // Lv.5 -> Lv.6
      6: 240,  // Lv.6 -> Lv.7 (꼬룡이 각성 진화 구간!)
      7: 320,  // Lv.7 -> Lv.8
      8: 420,  // Lv.8 -> Lv.9
      9: 540,  // Lv.9 -> Lv.10
      10: 680,
    },
    expFallbackBase: 100,
    expFallbackStep: 90,

    // 레벨당 스탯 성장량
    statGrowth: {
      hpPerLevel: 14,
      atkPerLevel: 4,
    },

    evolutionBonus: {
      fullHealOnEvolve: true,
    },

    // 속성 상성 데미지 배율 (불 > 풀 > 물 > 불)
    typeMultiplier: {
      advantage: 1.5,
      neutral: 1.0,
      disadvantage: 0.5,
    },

    // 전투 데미지 & 연출 타이밍
    combat: {
      minDamage: 2,
      varianceMin: 0.94,
      varianceMax: 1.06,
      enemySkillChance: 0.45,
      enemyTurnDelayMs: 620,
      resultDelayMs: 520,
      catchAnimMs: 920,
    },

    // 포획(잡기) 및 경험치 규칙
    capture: {
      autoUnlockNextStage: true,
      allowDuplicateCatch: true,
      duplicateBonusExp: 15,
      maxRosterSize: 20,
    },

    // 오리지널 꼬룡이 4형제 마스터 PNG 이미지 사용!
    assets: {
      useImageFiles: true,
    },

    // 저장 키 (v2: 오리지널 꼬룡이 4형제 마스터 버전)
    storageKey: "kkoryong_rpg_save_v2",
  };
})();
