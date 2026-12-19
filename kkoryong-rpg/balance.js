(() => {
  "use strict";

  // ===== 꼬룡이 수집 RPG — 밸런스 통합 설정 (모든 숫자는 여기서 조절!) =====
  window.BALANCE = {
    // 게임 시작 시 기본 지급 꼬룡이
    starter: {
      speciesId: "fire_baby",
      level: 1,
    },

    // 최대 레벨 및 레벨업 필요 경험치 테이블 (인덱스 = 현재 레벨 -> 다음 레벨 필요 EXP)
    // 초반 Lv.1->2는 빠르게 맛보고, 진화(Lv.7~8)까지는 차근차근 성장 호흡을 길게!
    maxLevel: 20,
    expTable: {
      1: 30,   // Lv.1 -> Lv.2 (스테이지 1 첫 승리로 레벨업 맛보기!)
      2: 55,   // Lv.2 -> Lv.3
      3: 85,   // Lv.3 -> Lv.4
      4: 125,  // Lv.4 -> Lv.5
      5: 175,  // Lv.5 -> Lv.6
      6: 240,  // Lv.6 -> Lv.7 (꼬마불룡 첫 진화 구간!)
      7: 320,  // Lv.7 -> Lv.8 (새싹꼬룡 진화 구간!)
      8: 420,  // Lv.8 -> Lv.9
      9: 540,  // Lv.9 -> Lv.10
      10: 680,
    },
    // expTable에 없는 고레벨 fallback 계산식
    expFallbackBase: 100,
    expFallbackStep: 90,

    // 레벨당 스탯 성장량 (Lv.1 기준 baseHp/baseAtk에 가산)
    statGrowth: {
      hpPerLevel: 14,
      atkPerLevel: 4,
    },

    // 진화 시 추가 보너스 스탯 (진화체 baseHp/baseAtk 전환 + 보너스 연출)
    evolutionBonus: {
      fullHealOnEvolve: true,
    },

    // 속성 상성 데미지 배율 (불 > 풀 > 물 > 불)
    typeMultiplier: {
      advantage: 1.5,     // 유리할 때
      neutral: 1.0,       // 보통일 때 (및 일반공격)
      disadvantage: 0.5,  // 불리할 때
    },

    // 전투 데미지 계산 설정
    combat: {
      minDamage: 2,
      varianceMin: 0.94,       // 데미지 랜덤 분산 최소
      varianceMax: 1.06,       // 데미지 랜덤 분산 최대
      enemySkillChance: 0.45,  // 상대 AI가 속성스킬을 사용할 확률 (쿨타임 가능 시)
      enemyTurnDelayMs: 520,   // 내 공격 후 상대 턴 시작까지 연출 대기(ms)
      resultDelayMs: 420,      // HP 0 후 승패 모달 표시 대기(ms)
    },

    // 포획(잡기) 및 경험치 규칙
    capture: {
      autoUnlockNextStage: true,
      allowDuplicateCatch: true, // 이미 보유한 종도 잡기 시 파티에 추가 가능 여부 (false면 도감 등록 + 보너스 EXP)
      duplicateBonusExp: 15,     // 중복 포획 대신 보너스 경험치 사용 시 지급량
      maxRosterSize: 20,         // 최대 보유 꼬룡이 수
    },

    // 에셋 로드 모드 (현재 MVP는 placeholder, 추후 AI 이미지 배치 후 true로 전환하면 1줄로 일괄 교체!)
    assets: {
      useImageFiles: false,
    },

    // 저장 키
    storageKey: "kkoryong_rpg_save_v1",
  };
})();
