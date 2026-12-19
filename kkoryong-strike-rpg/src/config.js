(() => {
  "use strict";

  // ===== 꼬룡이 스트라이크 V2 — 밝고 귀여운 온가족 대중용 핀볼 슬링샷 게임 Config =====
  window.STRIKE_CONFIG = {
    storageKey: "kkoryong_strike_kids_v2",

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

    // 순수 결정론적 60fps 당구 탄성 물리 (멈춤 버그 0%!)
    physics: {
      maxPullRadius: 135,
      minPullToFire: 16,
      launchSpeedScale: 0.145,
      maxLaunchSpeed: 19.5,
      dampingPerFrame: 0.985,   // 부드럽고 탱글탱글하게 4~6번 튕기고 깔끔하게 정지!
      stopSpeedThreshold: 0.45,
      maxTurnMs: 4200,          // 안전 타임아웃: 어떤 경우에도 4.2초 내 무조건 다음 턴!
      weakpointMult: 1.7,       // 반짝 ⭐별 약점 직격 1.7배!
      comboDmgStep: 0.06,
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

    // ===== 꼬룡이 4형제 (오리지널 마스터 PNG 100% 보존!) =====
    heroes: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        element: "fire",
        imagePath: "assets/kkoryong/kkoryong.png",
        ringHex: 0xf97316,
        radius: 27,
        baseAtk: 82,
        baseHp: 280,
        spawnPos: { x: 245, y: 368 },
        comboId: "cross_laser",
        comboName: "🔥 십자 불꽃 빔!",
        comboDesc: "부딪히면 반짝 십자 불꽃 빔이 슝~!",
        ssName: "🔥 슈퍼 불꽃 대쉬!",
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        element: "water",
        imagePath: "assets/kkoryong/gwiryeong.png",
        ringHex: 0x38bdf8,
        radius: 26,
        baseAtk: 76,
        baseHp: 260,
        spawnPos: { x: 392, y: 394 },
        comboId: "homing_orbs",
        comboName: "💧 톡톡 물방울 5발!",
        comboDesc: "부딪히면 젤리를 따라가는 물방울 5발!",
        ssName: "💧 반짝 거울 물폭탄!",
      },
      {
        id: "naryong",
        name: "나룡이",
        element: "grass",
        imagePath: "assets/kkoryong/naryong.png",
        ringHex: 0x22c55e,
        radius: 27,
        baseAtk: 86,
        baseHp: 320,
        spawnPos: { x: 548, y: 394 },
        comboId: "quake_ring",
        comboName: "🌿 꾸벅 쿵쿵파!",
        comboDesc: "부딪히면 주변 악당들을 통통 튕기는 충격파!",
        ssName: "🌿 왕꿈틀 대지진 팡!",
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        element: "neutral",
        imagePath: "assets/kkoryong/ttungryong.png",
        ringHex: 0xf472b6,
        radius: 28,
        baseAtk: 80,
        baseHp: 300,
        spawnPos: { x: 695, y: 368 },
        comboId: "donut_burst",
        comboName: "🍩 8방향 도넛 팡팡!",
        comboDesc: "부딪히면 사방으로 달콤 도넛 8발 발사!",
        ssName: "🍩 왕도넛 떼굴떼굴!",
      },
    ],

    comicPops: ["뾱!", "아이쿠!", "아야!", "통통!", "반짝!"],

    // ===== 온가족 즐거운 5스테이지 (귀여운 장난꾸러기 젤리 & 간식 대왕!) =====
    stages: [
      {
        id: 1,
        name: "1. 젤리 도둑 소동!",
        arenaKey: "meadow",
        hint: "🎯 화면 아무 곳이나 당겼다 놓아보세요! 친구 꼬룡이에 부딪히면 반짝 합동기 팡!",
        rewards: { coins: 110, stars: 2 },
        enemies: [
          { type: "mob", art: "jelly", name: "말랑 젤리", element: "grass", hp: 145, atk: 38, cd: 2, x: 285, y: 192, radius: 27 },
          { type: "mob", art: "jelly", name: "말랑 젤리", element: "grass", hp: 145, atk: 38, cd: 3, x: 675, y: 192, radius: 27 },
          { type: "boss", art: "donut_king", name: "푸딩 도넛 대왕", element: "grass", hp: 410, atk: 65, cd: 3, x: 480, y: 190, radius: 44 },
        ],
      },
      {
        id: 2,
        name: "2. 클로버 간식 놀이터",
        arenaKey: "meadow",
        hint: "⭐ 보스 옆 반짝 별(⭐)을 맞히면 1.7배 대박! 코인으로 ⭐파워업도 눌러보세요!",
        rewards: { coins: 170, stars: 3 },
        enemies: [
          { type: "mob", art: "jelly", name: "베리 젤리", element: "water", hp: 195, atk: 48, cd: 2, x: 240, y: 178, radius: 27 },
          { type: "mob", art: "jelly", name: "베리 젤리", element: "grass", hp: 195, atk: 48, cd: 2, x: 720, y: 178, radius: 27 },
          { type: "mob", art: "jelly", name: "장난 젤리", element: "fire", hp: 190, atk: 48, cd: 3, x: 480, y: 272, radius: 26 },
          { type: "boss", art: "donut_king", name: "먹보 푸딩 대왕", element: "water", hp: 620, atk: 82, cd: 3, x: 480, y: 184, radius: 45 },
        ],
      },
      {
        id: 3,
        name: "3. 무지개 구름 성 입구",
        arenaKey: "cloud",
        hint: "☁️ 구름 성 도착! 게이지가 100% 차면 우측 하단 [🔥 필살기!]를 켜고 쏴보세요!",
        rewards: { coins: 240, stars: 3 },
        enemies: [
          { type: "mob", art: "jelly", name: "구름 젤리", element: "fire", hp: 250, atk: 60, cd: 2, x: 255, y: 215, radius: 27 },
          { type: "mob", art: "jelly", name: "구름 젤리", element: "fire", hp: 250, atk: 60, cd: 3, x: 705, y: 215, radius: 27 },
          { type: "mob", art: "jelly", name: "별빛 젤리", element: "grass", hp: 260, atk: 62, cd: 2, x: 350, y: 152, radius: 26 },
          { type: "mob", art: "jelly", name: "별빛 젤리", element: "grass", hp: 260, atk: 62, cd: 3, x: 610, y: 152, radius: 26 },
          { type: "boss", art: "cake_toy", name: "딸기 케이크 로봇", element: "fire", hp: 920, atk: 105, cd: 3, x: 480, y: 192, radius: 48 },
        ],
      },
      {
        id: 4,
        name: "4. 쌍둥이 간식 대소동!",
        arenaKey: "cloud",
        hint: "👑 ⭐파워업에서 꼬룡이를 [슈퍼 용]으로 진화시키면 합동기가 화면을 뒤덮어요!",
        rewards: { coins: 340, stars: 4 },
        enemies: [
          { type: "mob", art: "jelly", name: "말랑 수비대", element: "water", hp: 310, atk: 68, cd: 2, x: 480, y: 268, radius: 27 },
          { type: "boss", art: "donut_king", name: "푸딩 도넛 대왕", element: "grass", hp: 780, atk: 98, cd: 3, x: 300, y: 186, radius: 44 },
          { type: "boss", art: "cake_toy", name: "딸기 케이크 로봇", element: "fire", hp: 860, atk: 108, cd: 3, x: 660, y: 186, radius: 46 },
        ],
      },
      {
        id: 5,
        name: "5. BOSS 무지개 케이크 성!",
        arenaKey: "cloud",
        hint: "🎂 최종 스테이지! 꼬룡이 4형제 합동기와 필살기로 거대 케이크 대왕을 혼내주자!",
        rewards: { coins: 550, stars: 6 },
        enemies: [
          { type: "mob", art: "jelly", name: "크림 젤리", element: "fire", hp: 340, atk: 75, cd: 2, x: 225, y: 195, radius: 27 },
          { type: "mob", art: "jelly", name: "크림 젤리", element: "water", hp: 340, atk: 75, cd: 2, x: 735, y: 195, radius: 27 },
          { type: "mob", art: "jelly", name: "별사탕 젤리", element: "grass", hp: 350, atk: 78, cd: 3, x: 355, y: 266, radius: 26 },
          { type: "mob", art: "jelly", name: "별사탕 젤리", element: "fire", hp: 350, atk: 78, cd: 3, x: 605, y: 266, radius: 26 },
          { type: "boss", art: "cake_toy", name: "왕크림 케이크 대왕", element: "fire", hp: 1680, atk: 135, cd: 3, x: 480, y: 188, radius: 52 },
        ],
      },
    ],
  };
})();
