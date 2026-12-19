(() => {
  "use strict";

  // ===== 꼬룡이 스트라이크 RPG (Top-Down Pinball Slingshot × Friendship Combo × Lineage Meta) =====
  window.STRIKE_CONFIG = {
    storageKey: "kkoryong_strike_rpg_v1",

    viewport: {
      width: 960,
      height: 540,
      // 실제 일러스트 성벽 안쪽 경계와 100% 일치하는 핀볼 물리 벽!
      arena: {
        left: 122,
        right: 838,
        top: 90,
        bottom: 446,
      },
    },

    physics: {
      maxPullRadius: 135,
      minPullToFire: 18,
      launchSpeedScale: 0.168,
      maxLaunchSpeed: 23.5,
      frictionAir: 0.0175,       // 당구공처럼 부드럽게 5~7번 튕기고 멈춤!
      heroRestitution: 0.94,
      wallRestitution: 0.96,
      stopSpeedThreshold: 0.42,
      maxTurnMs: 5600,
      weakpointMult: 1.8,        // 보스 약점 🎯 직격 시 1.8배!
      comboDmgStep: 0.06,        // 콤보 1히트당 추가 데미지 +6%
    },

    assets: {
      arenas: {
        forest: "assets/art/arena_forest_bg.jpg",
        volcano: "assets/art/arena_volcano_bg.jpg",
      },
      monsters: {
        forest_golem: "assets/art/boss_forest_golem.jpg",
        lava_dragon: "assets/art/boss_lava_dragon.jpg",
        goblin_imp: "assets/art/mob_goblin_imp.jpg",
      },
    },

    // ===== 속성 상성 (🔥 불 > 🌿 풀 > 💧 물 > 🔥 불) =====
    elements: {
      fire: { id: "fire", name: "불", icon: "🔥", color: "#f97316", hex: 0xf97316, strongAgainst: "grass", weakAgainst: "water" },
      water: { id: "water", name: "물", icon: "💧", color: "#38bdf8", hex: 0x38bdf8, strongAgainst: "fire", weakAgainst: "grass" },
      grass: { id: "grass", name: "풀", icon: "🌿", color: "#22c55e", hex: 0x22c55e, strongAgainst: "water", weakAgainst: "fire" },
      neutral: { id: "neutral", name: "먹보", icon: "⭐", color: "#f472b6", hex: 0xf472b6, strongAgainst: null, weakAgainst: null },
    },
    elementAdvantageMult: 1.5,
    elementDisadvantageMult: 0.72,

    // ===== 리니지 무기/오라 강화 테이블 (+0 ~ +10, 안전강화 +6 + 축복 천장) =====
    enchant: {
      maxLevel: 10,
      safeLevel: 6,
      blessingPerFail: 25,
      atkBonusPerLevel: 0.18,
      hpBonusPerLevel: 0.12,
      table: [
        { level: 1, gold: 40, scrolls: 1, rate: 1.0 },
        { level: 2, gold: 70, scrolls: 1, rate: 1.0 },
        { level: 3, gold: 110, scrolls: 1, rate: 1.0 },
        { level: 4, gold: 160, scrolls: 1, rate: 1.0 },
        { level: 5, gold: 220, scrolls: 2, rate: 1.0 },
        { level: 6, gold: 300, scrolls: 2, rate: 1.0 },
        { level: 7, gold: 420, scrolls: 2, rate: 0.60 },
        { level: 8, gold: 580, scrolls: 3, rate: 0.45 },
        { level: 9, gold: 780, scrolls: 3, rate: 0.30 },
        { level: 10, gold: 1100, scrolls: 4, rate: 0.20 },
      ],
      auraTiers: [
        { minLevel: 9, name: "전설 번개 오라", color: "#c084fc", glowHex: 0xc084fc },
        { minLevel: 7, name: "황금 영웅 오라", color: "#facc15", glowHex: 0xfacc15 },
        { minLevel: 4, name: "에메랄드 빛 오라", color: "#34d399", glowHex: 0x34d399 },
        { minLevel: 1, name: "초급 기운", color: "#93c5fd", glowHex: 0x93c5fd },
      ],
    },

    // ===== 변신 / 각성 등급 (일반 → 희귀 → 영웅 → 전설) =====
    ranks: [
      { id: 0, key: "common", name: "일반", color: "#4ade80", atkMult: 1.0, hpMult: 1.0, souls: 0, gold: 0, note: "기본 합동기" },
      { id: 1, key: "rare", name: "희귀", color: "#38bdf8", atkMult: 1.32, hpMult: 1.25, souls: 3, gold: 180, note: "우정 합동기 위력 +25%" },
      { id: 2, key: "hero", name: "영웅", color: "#c084fc", atkMult: 1.8, hpMult: 1.6, souls: 7, gold: 440, note: "합동기 각성! (8방향 레이저 / 8유도탄 / 초대형 지진 / 12도넛)" },
      { id: 3, key: "legend", name: "전설", color: "#facc15", atkMult: 2.5, hpMult: 2.1, souls: 14, gold: 920, note: "전설 왕관! 보스 추가 피해 +30%" },
    ],

    // ===== 계정 레벨 & 스탯 분배 (STR / DEX / INT) =====
    progression: {
      expBase: 100,
      expGrowth: 1.36,
      statPointsPerLevel: 3,
      strAtkPerPoint: 0.06,
      dexCritRatePerPoint: 0.025,
      dexCritDmgPerPoint: 0.08,
      intComboPerPoint: 0.08,
      baseCritRate: 0.14,
      baseCritMult: 1.7,
    },

    // ===== 4형제 파티 영웅 (아레나 동시 출격 + 우정 합동기 + 스트라이크 샷!) =====
    heroes: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        element: "fire",
        imagePath: "assets/kkoryong/kkoryong.png",
        color: "#22c55e",
        ringHex: 0xf97316,
        radius: 26,
        baseAtk: 78,
        baseHp: 260,
        spawnPos: { x: 240, y: 365 },
        comboId: "cross_laser",
        comboName: "🔥 십자 화염 레이저",
        comboDesc: "부딪히면 화면 전체를 가르는 화염 십자 레이저 폭발!",
        ssName: "🔥 드래곤 메테오 스트라이크!",
        ssCost: 100,
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        element: "water",
        imagePath: "assets/kkoryong/gwiryeong.png",
        color: "#38bdf8",
        ringHex: 0x38bdf8,
        radius: 25,
        baseAtk: 72,
        baseHp: 240,
        spawnPos: { x: 385, y: 392 },
        comboId: "homing_orbs",
        comboName: "💧 거울 5유도탄",
        comboDesc: "부딪히면 적을 추적하는 반짝 물 구슬 5발 (영웅 시 8발) 발사!",
        ssName: "💧 미러 스톰 연쇄 폭격!",
        ssCost: 100,
      },
      {
        id: "naryong",
        name: "나룡이",
        element: "grass",
        imagePath: "assets/kkoryong/naryong.png",
        color: "#eab308",
        ringHex: 0x22c55e,
        radius: 26,
        baseAtk: 82,
        baseHp: 300,
        spawnPos: { x: 545, y: 392 },
        comboId: "quake_ring",
        comboName: "🌿 꾸벅 대지진 링",
        comboDesc: "부딪히면 주변 넓은 범위를 뒤흔드는 초대형 충격파 폭발!",
        ssName: "🌿 세계수 대지진 폭발!",
        ssCost: 100,
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        element: "neutral",
        imagePath: "assets/kkoryong/ttungryong.png",
        color: "#f472b6",
        ringHex: 0xf472b6,
        radius: 27,
        baseAtk: 76,
        baseHp: 290,
        spawnPos: { x: 695, y: 365 },
        comboId: "donut_burst",
        comboName: "🍩 8방향 도넛 폭격",
        comboDesc: "부딪히면 사방으로 8개 (영웅 시 12개) 폭탄 도넛 탄막 발사!",
        ssName: "🍩 하이퍼 킹도넛 핀볼!",
        ssCost: 100,
      },
    ],

    // ===== 리니지 드랍 빛기둥 등급 =====
    lootTiers: [
      { id: "legend", name: "전설 황금 빛기둥!!", color: "#facc15", hex: 0xfacc15, weight: 10, goldMult: 2.2, bonusScrolls: 3, bonusSouls: 3 },
      { id: "hero", name: "영웅 보라 빛기둥!", color: "#c084fc", hex: 0xc084fc, weight: 24, goldMult: 1.55, bonusScrolls: 2, bonusSouls: 2 },
      { id: "rare", name: "희귀 푸른 빛기둥!", color: "#38bdf8", hex: 0x38bdf8, weight: 38, goldMult: 1.25, bonusScrolls: 1, bonusSouls: 1 },
      { id: "common", name: "초록 보급 상자", color: "#4ade80", hex: 0x4ade80, weight: 28, goldMult: 1.0, bonusScrolls: 0, bonusSouls: 0 },
    ],

    // ===== 5대 아레나 스테이지 (몬스터 무리 + 약점 보스 + 영구 컬렉션 버프!) =====
    stages: [
      {
        id: 1,
        name: "1. 에메랄드 신전 입구",
        arenaKey: "forest",
        recommendedPower: 220,
        hint: "🎯 당겨서 발사! 아군 꼬룡이에 부딪히면 화면을 가르는 [우정 합동기]가 폭발합니다!",
        rewards: { gold: 150, scrolls: 2, souls: 2, exp: 80 },
        collectionBoss: { id: "boss_golem_1", name: "이끼 수호 골렘", buffLabel: "전체 공격력 +8%", stat: "atkPct", value: 0.08 },
        enemies: [
          { type: "mob", art: "goblin_imp", name: "숲 임프", element: "grass", hp: 165, atk: 55, cd: 2, x: 270, y: 185, radius: 26 },
          { type: "mob", art: "goblin_imp", name: "숲 임프", element: "grass", hp: 165, atk: 55, cd: 3, x: 690, y: 185, radius: 26 },
          { type: "boss", art: "forest_golem", name: "이끼 수호 골렘", element: "grass", hp: 520, atk: 95, cd: 3, x: 480, y: 186, radius: 44 },
        ],
      },
      {
        id: 2,
        name: "2. 고대 룬 석실 아레나",
        arenaKey: "forest",
        recommendedPower: 360,
        hint: "💡 벽에 튕겨 보스의 황금 약점(🎯)을 노리세요! 약점 직격 1.8배 + 합동기 연쇄!",
        rewards: { gold: 240, scrolls: 3, souls: 3, exp: 130 },
        collectionBoss: { id: "boss_golem_2", name: "고대 바위 대장", buffLabel: "치명타 확률 +6%", stat: "critRate", value: 0.06 },
        enemies: [
          { type: "mob", art: "goblin_imp", name: "바위 임프", element: "water", hp: 230, atk: 68, cd: 2, x: 230, y: 165, radius: 26 },
          { type: "mob", art: "goblin_imp", name: "바위 임프", element: "grass", hp: 230, atk: 68, cd: 2, x: 730, y: 165, radius: 26 },
          { type: "mob", art: "goblin_imp", name: "척후 임프", element: "fire", hp: 220, atk: 70, cd: 3, x: 480, y: 265, radius: 25 },
          { type: "boss", art: "forest_golem", name: "고대 바위 대장", element: "water", hp: 820, atk: 120, cd: 3, x: 480, y: 148, radius: 46 },
        ],
      },
      {
        id: 3,
        name: "3. 용암 문지기 성채",
        arenaKey: "volcano",
        recommendedPower: 520,
        hint: "💧 귀룡이(물)로 화염 적에게 1.5배 약점! 게이지 100% 시 [🔥 스트라이크 샷] 발동!",
        rewards: { gold: 360, scrolls: 4, souls: 4, exp: 195 },
        collectionBoss: { id: "boss_lava_1", name: "용암 뿔 군주", buffLabel: "골드 획득 +20%", stat: "goldPct", value: 0.20 },
        enemies: [
          { type: "mob", art: "goblin_imp", name: "화염 임프", element: "fire", hp: 310, atk: 85, cd: 2, x: 245, y: 210, radius: 27 },
          { type: "mob", art: "goblin_imp", name: "화염 임프", element: "fire", hp: 310, atk: 85, cd: 3, x: 715, y: 210, radius: 27 },
          { type: "mob", art: "goblin_imp", name: "용암 수비병", element: "grass", hp: 340, atk: 88, cd: 2, x: 350, y: 138, radius: 26 },
          { type: "mob", art: "goblin_imp", name: "용암 수비병", element: "grass", hp: 340, atk: 88, cd: 3, x: 610, y: 138, radius: 26 },
          { type: "boss", art: "lava_dragon", name: "용암 뿔 군주", element: "fire", hp: 1250, atk: 155, cd: 3, x: 480, y: 175, radius: 48 },
        ],
      },
      {
        id: 4,
        name: "4. 심연의 쌍둥이 보스전",
        arenaKey: "volcano",
        recommendedPower: 740,
        hint: "⚔️ 대장간에서 +6~+7 황금 오라 강화 후 도전! 쌍둥이 보스 사이를 핀볼처럼 튕기세요!",
        rewards: { gold: 520, scrolls: 5, souls: 6, exp: 280 },
        collectionBoss: { id: "boss_twin_1", name: "심연의 쌍두 지배자", buffLabel: "우정 합동기 위력 +18%", stat: "comboPct", value: 0.18 },
        enemies: [
          { type: "mob", art: "goblin_imp", name: "심연 임프", element: "water", hp: 390, atk: 95, cd: 2, x: 480, y: 255, radius: 27 },
          { type: "boss", art: "forest_golem", name: "철갑 숲 거인", element: "grass", hp: 1050, atk: 145, cd: 3, x: 300, y: 168, radius: 45 },
          { type: "boss", art: "lava_dragon", name: "흑염 마룡", element: "fire", hp: 1180, atk: 165, cd: 3, x: 660, y: 168, radius: 46 },
        ],
      },
      {
        id: 5,
        name: "5. BOSS 흑요석 드래곤 로드",
        arenaKey: "volcano",
        recommendedPower: 1050,
        hint: "👑 최종 보스! +7 황금 오라 · 영웅 각성 · 4형제 우정 콤보 & 스트라이크 샷 총동원!",
        rewards: { gold: 880, scrolls: 8, souls: 10, exp: 480 },
        collectionBoss: { id: "boss_obsidian_final", name: "흑요석 드래곤 로드", buffLabel: "전설의 축복 (공격력 +20%)", stat: "atkPct", value: 0.20 },
        enemies: [
          { type: "mob", art: "goblin_imp", name: "근위 임프", element: "fire", hp: 460, atk: 105, cd: 2, x: 215, y: 185, radius: 27 },
          { type: "mob", art: "goblin_imp", name: "근위 임프", element: "water", hp: 460, atk: 105, cd: 2, x: 745, y: 185, radius: 27 },
          { type: "mob", art: "goblin_imp", name: "돌격 임프", element: "grass", hp: 490, atk: 110, cd: 3, x: 350, y: 255, radius: 26 },
          { type: "mob", art: "goblin_imp", name: "돌격 임프", element: "fire", hp: 490, atk: 110, cd: 3, x: 610, y: 255, radius: 26 },
          { type: "boss", art: "lava_dragon", name: "흑요석 드래곤 로드", element: "fire", hp: 2450, atk: 210, cd: 3, x: 480, y: 186, radius: 52 },
        ],
      },
    ],
  };
})();
