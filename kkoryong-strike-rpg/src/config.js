(() => {
  "use strict";

  // ===== 꼬룡이 스트라이크 V3.1 — 닌텐도·브롤스타즈식 "1스테이지 = 1기믹" 깔끔 정돈판! =====
  window.STRIKE_CONFIG = {
    storageKey: "kkoryong_strike_kids_v3",

    viewport: {
      width: 960,
      height: 540,
      arena: {
        left: 118,
        right: 842,
        top: 88,
        bottom: 446,
      },
    },

    // 순수 결정론적 60fps 4-서브스텝 당구 탄성 물리 (멈춤 버그 0%!)
    physics: {
      maxPullRadius: 135,
      minPullToFire: 16,
      launchSpeedScale: 0.148,
      maxLaunchSpeed: 20.5,
      dampingPerFrame: 0.985,
      stopSpeedThreshold: 0.48,
      maxTurnMs: 4200,
      maxEnemyTurnMs: 1650,
      weakpointMult: 1.75,
      feverThreshold: 6,
      feverMult: 1.35,
      comboDmgStep: 0.05,
      tntRadius: 165,
      bumperBoost: 1.5,
    },

    assets: {
      arenas: {
        meadow: "assets/art/arena_candy_meadow.jpg",
        cloud: "assets/art/arena_cloud_castle.jpg",
      },
      villains: {
        jelly: "assets/art/mob_jelly_slime.jpg",
        donut_king: "assets/art/boss_donut_king.jpg",
        cake_toy: "assets/art/boss_cake_toy.jpg",
      },
    },

    elements: {
      fire: { id: "fire", name: "불꽃", icon: "🔥", color: "#f97316", hex: 0xf97316, strongAgainst: "grass", weakAgainst: "water" },
      water: { id: "water", name: "물방울", icon: "💧", color: "#38bdf8", hex: 0x38bdf8, strongAgainst: "fire", weakAgainst: "grass" },
      grass: { id: "grass", name: "나뭇잎", icon: "🌿", color: "#22c55e", hex: 0x22c55e, strongAgainst: "water", weakAgainst: "fire" },
      neutral: { id: "neutral", name: "도넛", icon: "🍩", color: "#f472b6", hex: 0xf472b6, strongAgainst: null, weakAgainst: null },
    },
    elementAdvantageMult: 1.3,
    elementDisadvantageMult: 0.9,

    // ===== 훔쳐간 뚱룡이 전설의 간식 5보물 =====
    treasures: [
      { id: "golden_donut", stageId: 1, icon: "🍩", name: "황금 도넛", buffKey: "atk", buffVal: 0.12, buffDesc: "4형제 파워 +12% 영구 UP!" },
      { id: "berry_jam", stageId: 2, icon: "🍓", name: "딸기 잼 병", buffKey: "hp", buffVal: 0.18, buffDesc: "파티 하트 +18% 영구 UP!" },
      { id: "rainbow_candy", stageId: 3, icon: "🍬", name: "무지개 사탕", buffKey: "sp", buffVal: 0.25, buffDesc: "필살기 충전 +25% 영구 UP!" },
      { id: "caramel_crown", stageId: 4, icon: "🍮", name: "카라멜 왕관", buffKey: "coins", buffVal: 0.30, buffDesc: "코인 획득 +30% 영구 UP!" },
      { id: "party_cake", stageId: 5, icon: "🎂", name: "전설의 파티 케이크", buffKey: "fever", buffVal: 0.30, buffDesc: "콤보 파워 +30% + 대잔치 완성!" },
    ],

    levelUp: {
      maxLevel: 15,
      baseCoins: 35,
      coinStep: 25,
      atkBonusPerLevel: 0.16,
      hpBonusPerLevel: 0.12,
    },

    evolutions: [
      { stage: 0, name: "아기 용", color: "#4ade80", atkMult: 1.0, hpMult: 1.0, starsNeeded: 0, note: "기본 우정 합동기!" },
      { stage: 1, name: "용감한 용", color: "#38bdf8", atkMult: 1.35, hpMult: 1.25, starsNeeded: 2, note: "합동기 파워 +30%!" },
      { stage: 2, name: "슈퍼 용", color: "#c084fc", atkMult: 1.85, hpMult: 1.6, starsNeeded: 5, note: "합동기 대진화! (8방향 불꽃 / 8물방울 / 초대형 점프파 / 12도넛!)" },
      { stage: 3, name: "전설 왕관 용", color: "#facc15", atkMult: 2.5, hpMult: 2.1, starsNeeded: 9, note: "👑 황금 왕관 오라 + 보스 추가 팡팡!" },
    ],

    capsuleTiers: [
      { id: "normal", name: "⭐ 반짝 캡슐", color: "#38bdf8", bonusCoins: 35, bonusStars: 0 },
      { id: "rare", name: "💙 희귀 캡슐!", color: "#60a5fa", bonusCoins: 75, bonusStars: 1 },
      { id: "epic", name: "💜 초희귀 캡슐!!", color: "#c084fc", bonusCoins: 130, bonusStars: 2 },
      { id: "legend", name: "👑 전설 무지개 캡슐!!!", color: "#facc15", bonusCoins: 240, bonusStars: 3 },
    ],

    // ===== 꼬룡이 4형제 (오리지널 마스터 PNG 100% 원형 보존!) =====
    heroes: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        element: "fire",
        imagePath: "assets/kkoryong/kkoryong.png",
        ringHex: 0xf97316,
        radius: 27,
        baseAtk: 84,
        baseHp: 290,
        spawnPos: { x: 245, y: 374 },
        comboId: "cross_laser",
        comboName: "🔥 십자 불꽃 빔!",
        comboDesc: "부딪히면 십자 불꽃 빔 발사!",
        ssName: "🔥 슈퍼 불꽃 회오리!",
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        element: "water",
        imagePath: "assets/kkoryong/gwiryeong.png",
        ringHex: 0x38bdf8,
        radius: 26,
        baseAtk: 78,
        baseHp: 270,
        spawnPos: { x: 392, y: 398 },
        comboId: "homing_orbs",
        comboName: "💧 톡톡 물방울!",
        comboDesc: "부딪히면 유도 물방울 발사!",
        ssName: "💧 반짝 거울 물폭탄!",
      },
      {
        id: "naryong",
        name: "나룡이",
        element: "grass",
        imagePath: "assets/kkoryong/naryong.png",
        ringHex: 0x22c55e,
        radius: 27,
        baseAtk: 88,
        baseHp: 330,
        spawnPos: { x: 548, y: 398 },
        comboId: "quake_ring",
        comboName: "🌿 꾸벅 쿵쿵파!",
        comboDesc: "부딪히면 주변 충격파 폭발!",
        ssName: "🌿 졸음 별똥별 쿵!",
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        element: "neutral",
        imagePath: "assets/kkoryong/ttungryong.png",
        ringHex: 0xf472b6,
        radius: 28,
        baseAtk: 82,
        baseHp: 310,
        spawnPos: { x: 695, y: 374 },
        comboId: "donut_burst",
        comboName: "🍩 도넛 팡팡!",
        comboDesc: "부딪히면 사방으로 도넛 발사!",
        ssName: "🍩 왕도넛 돌진!",
      },
    ],

    // ===== 1스테이지 = 새 기믹 딱 1개씩! (눈 편한 점진적 온보딩) =====
    stages: [
      {
        id: 1,
        name: "1. 황금 도넛을 되찾아라!",
        arenaKey: "meadow",
        treasureId: "golden_donut",
        starTurnLimit: 6,
        gimmickTag: "💣 폭탄 1개",
        story: {
          speaker: "🩷 뚱룡이",
          line: "푸딩 대왕이 내 [🍩 황금 도넛]을 훔쳐갔어! 가운데 💣폭탄을 맞혀 되찾아줘!",
          villainLine: "🍮 푸딩 대왕: 빨간 [!] 뜬 젤리가 곧 반격한다! 메롱~ 😜",
        },
        rewards: { coins: 120, stars: 2 },
        // 1탄: 딱 💣 TNT 1개만! 시선 깔끔!
        gimmicks: [
          { type: "candy_tnt", x: 480, y: 268 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "말랑 젤리", element: "grass", hp: 185, atk: 58, cd: 2, startCd: 1, attackKind: "spit", x: 265, y: 186, radius: 27 },
          { type: "mob", art: "jelly", name: "장난 젤리", element: "grass", hp: 185, atk: 58, cd: 2, startCd: 2, attackKind: "spit", x: 695, y: 186, radius: 27 },
          { type: "boss", art: "donut_king", name: "푸딩 도넛 대왕", element: "grass", hp: 560, atk: 90, cd: 2, startCd: 2, attackKind: "slam", x: 480, y: 174, radius: 44 },
        ],
      },
      {
        id: 2,
        name: "2. 쿠키 성벽 돌파! 딸기 잼 구출",
        arenaKey: "meadow",
        treasureId: "berry_jam",
        starTurnLimit: 7,
        gimmickTag: "NEW 🍪 쿠키 벽돌!",
        story: {
          speaker: "💚 꼬룡이",
          line: "새 장애물 [🍪 쿠키 벽돌] 등장! 2번 부딪혀 와장창 깨고 [🍓 딸기 잼]을 되찾자!",
          villainLine: "🍮 먹보 푸딩 대왕: 쿠키 벽 뒤에 숨었지롱~!",
        },
        rewards: { coins: 180, stars: 3 },
        // 2탄: 🍪 쿠키 벽돌 첫 등장 + TNT 1개!
        gimmicks: [
          { type: "cookie_block", x: 382, y: 262, hp: 2 },
          { type: "cookie_block", x: 578, y: 262, hp: 2 },
          { type: "candy_tnt", x: 480, y: 262 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "베리 젤리", element: "water", hp: 210, atk: 65, cd: 2, startCd: 1, attackKind: "spit", x: 245, y: 174, radius: 27 },
          { type: "mob", art: "jelly", name: "베리 젤리", element: "grass", hp: 210, atk: 65, cd: 2, startCd: 2, attackKind: "spit", x: 715, y: 174, radius: 27 },
          { type: "boss", art: "donut_king", name: "먹보 푸딩 대왕", element: "water", hp: 690, atk: 102, cd: 3, startCd: 2, attackKind: "slam", x: 480, y: 168, radius: 45 },
        ],
      },
      {
        id: 3,
        name: "3. 구름 성의 무지개 사탕!",
        arenaKey: "cloud",
        treasureId: "rainbow_candy",
        starTurnLimit: 8,
        gimmickTag: "NEW 🌈 무지개 범퍼!",
        story: {
          speaker: "💙 귀룡이",
          line: "반짝 [🌈 무지개 범퍼] 등장! 부딪히면 2배 초가속! [🍬 무지개 사탕]을 되찾자!",
          villainLine: "🤖 딸기 케이크 로봇: 삐빅! 크림 빔 반격 준비!",
        },
        rewards: { coins: 260, stars: 3 },
        // 3탄: 🌈 무지개 범퍼 첫 등장 + TNT 1개!
        gimmicks: [
          { type: "bumper", x: 250, y: 280 },
          { type: "bumper", x: 710, y: 280 },
          { type: "candy_tnt", x: 480, y: 272 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "구름 젤리", element: "fire", hp: 260, atk: 78, cd: 2, startCd: 1, attackKind: "spit", x: 255, y: 185, radius: 27 },
          { type: "mob", art: "jelly", name: "구름 젤리", element: "fire", hp: 260, atk: 78, cd: 2, startCd: 2, attackKind: "spit", x: 705, y: 185, radius: 27 },
          { type: "boss", art: "cake_toy", name: "딸기 케이크 로봇", element: "fire", hp: 980, atk: 120, cd: 3, startCd: 2, attackKind: "beam", x: 480, y: 180, radius: 48 },
        ],
      },
      {
        id: 4,
        name: "4. 쌍둥이 대왕과 카라멜 왕관!",
        arenaKey: "cloud",
        treasureId: "caramel_crown",
        starTurnLimit: 8,
        gimmickTag: "👑 쌍둥이 보스!",
        story: {
          speaker: "💛 나룡이",
          line: "대왕이 둘이나 [🍮 카라멜 왕관]을 지키고 있어! 가운데 폭탄 2개를 연쇄 폭발시키자~",
          villainLine: "🍮🤖 쌍둥이 대왕: 점프 쿵 + 크림 빔 합동 반격이다!!",
        },
        rewards: { coins: 360, stars: 4 },
        gimmicks: [
          { type: "candy_tnt", x: 430, y: 252 },
          { type: "candy_tnt", x: 530, y: 252 },
          { type: "cookie_block", x: 295, y: 278, hp: 2 },
          { type: "cookie_block", x: 665, y: 278, hp: 2 },
        ],
        enemies: [
          { type: "boss", art: "donut_king", name: "푸딩 도넛 대왕", element: "grass", hp: 820, atk: 108, cd: 2, startCd: 1, attackKind: "slam", x: 295, y: 182, radius: 44 },
          { type: "boss", art: "cake_toy", name: "딸기 케이크 로봇", element: "fire", hp: 900, atk: 118, cd: 3, startCd: 2, attackKind: "beam", x: 665, y: 182, radius: 46 },
        ],
      },
      {
        id: 5,
        name: "5. FINAL 전설의 파티 케이크!",
        arenaKey: "cloud",
        treasureId: "party_cake",
        starTurnLimit: 9,
        gimmickTag: "🎂 총출동 결전!",
        story: {
          speaker: "🩷 뚱룡이",
          line: "드디어 마지막! [🎂 전설의 파티 케이크]를 되찾으면 우리 4형제 황금 도넛 파티야!!",
          villainLine: "🎂 왕크림 케이크 대왕: 케이크는 절대 못 줘!!",
        },
        rewards: { coins: 600, stars: 6 },
        gimmicks: [
          { type: "candy_tnt", x: 330, y: 252 },
          { type: "candy_tnt", x: 630, y: 252 },
          { type: "cookie_block", x: 480, y: 266, hp: 2 },
          { type: "bumper", x: 205, y: 278 },
          { type: "bumper", x: 755, y: 278 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "크림 젤리", element: "fire", hp: 340, atk: 90, cd: 2, startCd: 1, attackKind: "spit", x: 255, y: 180, radius: 27 },
          { type: "mob", art: "jelly", name: "별사탕 젤리", element: "water", hp: 340, atk: 90, cd: 2, startCd: 2, attackKind: "spit", x: 705, y: 180, radius: 27 },
          { type: "boss", art: "cake_toy", name: "왕크림 케이크 대왕", element: "fire", hp: 1750, atk: 142, cd: 3, startCd: 2, attackKind: "beam", x: 480, y: 180, radius: 52 },
        ],
      },
    ],
  };
})();
