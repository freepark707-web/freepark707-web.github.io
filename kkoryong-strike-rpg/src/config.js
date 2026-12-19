(() => {
  "use strict";

  // ===== 꼬룡이 스트라이크 V3 — 쿠키런 × 앵그리버드 × 브롤스타즈 온가족 대작전! =====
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
      maxEnemyTurnMs: 1700,     // 악당 반격 안전 타임아웃 (절대 멈춤 0%)
      weakpointMult: 1.75,      // 반짝 ⭐별 약점 직격 1.75배!
      feverThreshold: 5,        // 5콤보 이상 시 🔥 피버 타임! (1.4배!)
      feverMult: 1.4,
      comboDmgStep: 0.06,
      tntRadius: 165,           // 💣 캔디 TNT 폭발 반경
      bumperBoost: 1.52,        // 🌈 무지개 범퍼 초가속!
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
    elementAdvantageMult: 1.4,
    elementDisadvantageMult: 0.85,

    // ===== 훔쳐간 뚱룡이 전설의 간식 5보물 (깨야 하는 확실한 동기부여 + 영구 패시브 버프!) =====
    treasures: [
      { id: "golden_donut", stageId: 1, icon: "🍩", name: "황금 도넛", buffKey: "atk", buffVal: 0.12, buffDesc: "4형제 파워 +12% 영구 UP!" },
      { id: "berry_jam", stageId: 2, icon: "🍓", name: "딸기 잼 병", buffKey: "hp", buffVal: 0.18, buffDesc: "파티 하트 +18% 영구 UP!" },
      { id: "rainbow_candy", stageId: 3, icon: "🍬", name: "무지개 사탕", buffKey: "sp", buffVal: 0.25, buffDesc: "필살기 충전 +25% 영구 UP!" },
      { id: "caramel_crown", stageId: 4, icon: "🍮", name: "카라멜 왕관", buffKey: "coins", buffVal: 0.30, buffDesc: "코인 획득 +30% 영구 UP!" },
      { id: "party_cake", stageId: 5, icon: "🎂", name: "전설의 파티 케이크", buffKey: "fever", buffVal: 0.30, buffDesc: "피버·콤보 파워 +30% + 대잔치 완성!" },
    ],

    // ===== 초단순 대중용 성장 2가지: ① 💰 코인 레벨업 (Lv.1~15) + ② ⭐ 별 진화 (4단계!) =====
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

    // ===== 브롤스타즈 스타드롭 감성! 별 캡슐 등급 테이블 =====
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
        comboDesc: "부딪히면 반짝 십자 불꽃 빔이 슝~!",
        ssName: "🔥 슈퍼 불꽃 회오리!",
        shout: "하하하! 내가 간다~!",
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
        comboName: "💧 톡톡 물방울 5발!",
        comboDesc: "부딪히면 젤리를 따라가는 물방울 5발!",
        ssName: "💧 반짝 거울 물폭탄!",
        shout: "윙크~ 반짝 공격!",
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
        comboDesc: "부딪히면 주변 악당들을 통통 튕기는 충격파!",
        ssName: "🌿 졸음 별똥별 쿵!",
        shout: "으음... 졸려도 쿵~!",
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
        comboName: "🍩 8방향 도넛 팡팡!",
        comboDesc: "부딪히면 사방으로 달콤 도넛 8발 발사!",
        ssName: "🍩 와구와구 왕도넛 돌진!",
        shout: "내 도넛 내놔~ 냠냠!",
      },
    ],

    comicPops: ["뾱!", "아이쿠!", "아야!", "통통!", "반짝!", "으악!"],
    hurtPops: ["앗 따가워!", "으악!", "조심해!", "꾸에엑!"],

    // ===== 5스테이지: 명확한 간식 되찾기 스토리 + 부수는 쿠키 벽돌/TNT 폭탄/무지개 범퍼 + 즉각 적 반격! =====
    stages: [
      {
        id: 1,
        name: "1. 황금 도넛을 되찾아라!",
        arenaKey: "meadow",
        treasureId: "golden_donut",
        starTurnLimit: 6,
        story: {
          speaker: "🩷 뚱룡이",
          line: "큰일 났어! 푸딩 대왕이 내 [🍩 황금 도넛]을 훔쳐갔어! 💣폭탄을 터뜨려 되찾아줘!",
          villainLine: "🍮 푸딩 대왕: 메롱~ 빨간 원 뜨면 나도 반격할 거야! 😜",
        },
        hint: "💣 캔디 TNT 폭탄을 맞추면 쾅! 빨간 경고 뜬 악당이 곧 공격하니 먼저 혼내주세요!",
        rewards: { coins: 120, stars: 2 },
        gimmicks: [
          { type: "cookie_block", x: 382, y: 268, hp: 2 },
          { type: "cookie_block", x: 578, y: 268, hp: 2 },
          { type: "candy_tnt", x: 480, y: 268 },
          { type: "bumper", x: 205, y: 282 },
          { type: "bumper", x: 755, y: 282 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "말랑 젤리", element: "grass", hp: 185, atk: 58, cd: 2, startCd: 1, attackKind: "spit", x: 255, y: 182, radius: 27 },
          { type: "mob", art: "jelly", name: "장난 젤리", element: "grass", hp: 185, atk: 58, cd: 2, startCd: 1, attackKind: "spit", x: 705, y: 182, radius: 27 },
          { type: "boss", art: "donut_king", name: "푸딩 도넛 대왕", element: "grass", hp: 580, atk: 92, cd: 2, startCd: 2, attackKind: "slam", x: 480, y: 175, radius: 44 },
        ],
      },
      {
        id: 2,
        name: "2. 쿠키 성벽 돌파! 딸기 잼 구출",
        arenaKey: "meadow",
        treasureId: "berry_jam",
        starTurnLimit: 7,
        story: {
          speaker: "💚 꼬룡이",
          line: "쿠키 벽돌 뒤에 [🍓 딸기 잼 병]을 숨겼어! 벽돌을 와장창 부수고 돌진하자!",
          villainLine: "🍮 먹보 푸딩 대왕: 내 젤리 탄환을 피해 볼 테면 피해 봐!",
        },
        hint: "🍪 쿠키 벽돌을 2번 부딪혀 와장창 부수고 💰보너스 코인도 챙기세요!",
        rewards: { coins: 180, stars: 3 },
        gimmicks: [
          { type: "cookie_block", x: 350, y: 256, hp: 2 },
          { type: "cookie_block", x: 480, y: 256, hp: 2 },
          { type: "cookie_block", x: 610, y: 256, hp: 2 },
          { type: "candy_tnt", x: 250, y: 245 },
          { type: "candy_tnt", x: 710, y: 245 },
          { type: "bumper", x: 480, y: 318 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "베리 젤리", element: "water", hp: 215, atk: 68, cd: 2, startCd: 1, attackKind: "spit", x: 240, y: 168, radius: 27 },
          { type: "mob", art: "jelly", name: "베리 젤리", element: "grass", hp: 215, atk: 68, cd: 2, startCd: 2, attackKind: "spit", x: 720, y: 168, radius: 27 },
          { type: "mob", art: "jelly", name: "불꽃 젤리", element: "fire", hp: 205, atk: 64, cd: 2, startCd: 1, attackKind: "spit", x: 480, y: 316 - 110, radius: 25 },
          { type: "boss", art: "donut_king", name: "먹보 푸딩 대왕", element: "water", hp: 690, atk: 105, cd: 3, startCd: 2, attackKind: "slam", x: 480, y: 168, radius: 45 },
        ],
      },
      {
        id: 3,
        name: "3. 구름 성의 무지개 사탕!",
        arenaKey: "cloud",
        treasureId: "rainbow_candy",
        starTurnLimit: 8,
        story: {
          speaker: "💙 귀룡이",
          line: "우와~ 하늘 성에 케이크 로봇이 [🍬 무지개 사탕]을 쥐고 있어! 🌈범퍼로 2배 가속하자!",
          villainLine: "🤖 딸기 케이크 로봇: 삐빅! 휘핑크림 레이저 발사 준비!",
        },
        hint: "🌈 무지개 범퍼를 맞히면 초고속 반사! 5콤보 이상 달성 시 🔥피버 타임(1.4배) 발동!",
        rewards: { coins: 260, stars: 3 },
        gimmicks: [
          { type: "bumper", x: 270, y: 292 },
          { type: "bumper", x: 690, y: 292 },
          { type: "candy_tnt", x: 380, y: 230 },
          { type: "candy_tnt", x: 580, y: 230 },
          { type: "cookie_block", x: 480, y: 275, hp: 2 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "구름 젤리", element: "fire", hp: 270, atk: 80, cd: 2, startCd: 1, attackKind: "spit", x: 225, y: 195, radius: 27 },
          { type: "mob", art: "jelly", name: "구름 젤리", element: "fire", hp: 270, atk: 80, cd: 2, startCd: 2, attackKind: "spit", x: 735, y: 195, radius: 27 },
          { type: "mob", art: "jelly", name: "별빛 젤리", element: "grass", hp: 265, atk: 78, cd: 2, startCd: 1, attackKind: "spit", x: 350, y: 145, radius: 25 },
          { type: "mob", art: "jelly", name: "별빛 젤리", element: "grass", hp: 265, atk: 78, cd: 3, startCd: 2, attackKind: "spit", x: 610, y: 145, radius: 25 },
          { type: "boss", art: "cake_toy", name: "딸기 케이크 로봇", element: "fire", hp: 980, atk: 122, cd: 3, startCd: 2, attackKind: "beam", x: 480, y: 185, radius: 48 },
        ],
      },
      {
        id: 4,
        name: "4. 쌍둥이 대왕과 카라멜 왕관!",
        arenaKey: "cloud",
        treasureId: "caramel_crown",
        starTurnLimit: 8,
        story: {
          speaker: "💛 나룡이",
          line: "으음... 졸리지만 대왕이 둘이나 [🍮 카라멜 왕관]을 지키고 있어! TNT 연쇄 폭발 가자~",
          villainLine: "🍮🤖 쌍둥이 대왕: 점프 쿵쿵 + 크림 빔 합동 반격이다!!",
        },
        hint: "💣 중앙 TNT 두 개를 연쇄 폭발시키면 쌍둥이 보스가 동시에 큰 피해를 입어요!",
        rewards: { coins: 360, stars: 4 },
        gimmicks: [
          { type: "candy_tnt", x: 425, y: 245 },
          { type: "candy_tnt", x: 535, y: 245 },
          { type: "cookie_block", x: 300, y: 278, hp: 2 },
          { type: "cookie_block", x: 660, y: 278, hp: 2 },
          { type: "bumper", x: 195, y: 230 },
          { type: "bumper", x: 765, y: 230 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "말랑 수비대", element: "water", hp: 320, atk: 88, cd: 2, startCd: 1, attackKind: "spit", x: 480, y: 148, radius: 26 },
          { type: "boss", art: "donut_king", name: "푸딩 도넛 대왕", element: "grass", hp: 820, atk: 112, cd: 2, startCd: 1, attackKind: "slam", x: 295, y: 185, radius: 44 },
          { type: "boss", art: "cake_toy", name: "딸기 케이크 로봇", element: "fire", hp: 900, atk: 120, cd: 3, startCd: 2, attackKind: "beam", x: 665, y: 185, radius: 46 },
        ],
      },
      {
        id: 5,
        name: "5. FINAL 전설의 파티 케이크!",
        arenaKey: "cloud",
        treasureId: "party_cake",
        starTurnLimit: 9,
        story: {
          speaker: "🩷 뚱룡이",
          line: "드디어 마지막! [🎂 전설의 파티 케이크]를 되찾으면 우리 4형제 황금 도넛 파티야!!",
          villainLine: "🎂 왕크림 케이크 대왕: 케이크는 절대 못 줘! 전군 반격 개시!!",
        },
        hint: "🎂 최종 결전! 빨간 경고 악당을 끊고 4형제 우정 합동기 + 필살기로 대왕을 꺾으세요!",
        rewards: { coins: 600, stars: 6 },
        gimmicks: [
          { type: "candy_tnt", x: 315, y: 248 },
          { type: "candy_tnt", x: 645, y: 248 },
          { type: "cookie_block", x: 415, y: 278, hp: 2 },
          { type: "cookie_block", x: 545, y: 278, hp: 2 },
          { type: "bumper", x: 480, y: 318 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "크림 젤리", element: "fire", hp: 355, atk: 95, cd: 2, startCd: 1, attackKind: "spit", x: 215, y: 185, radius: 27 },
          { type: "mob", art: "jelly", name: "크림 젤리", element: "water", hp: 355, atk: 95, cd: 2, startCd: 2, attackKind: "spit", x: 745, y: 185, radius: 27 },
          { type: "mob", art: "jelly", name: "별사탕 젤리", element: "grass", hp: 350, atk: 92, cd: 2, startCd: 1, attackKind: "spit", x: 345, y: 145, radius: 25 },
          { type: "mob", art: "jelly", name: "별사탕 젤리", element: "fire", hp: 350, atk: 92, cd: 3, startCd: 2, attackKind: "spit", x: 615, y: 145, radius: 25 },
          { type: "boss", art: "cake_toy", name: "왕크림 케이크 대왕", element: "fire", hp: 1750, atk: 145, cd: 3, startCd: 2, attackKind: "beam", x: 480, y: 186, radius: 52 },
        ],
      },
    ],
  };
})();
