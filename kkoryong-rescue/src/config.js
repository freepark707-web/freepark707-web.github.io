(() => {
  "use strict";

  // ===== 꼬룡이 구출대 — 통합 밸런스/물리/스테이지/에셋 Config (하드코딩 금지!) =====
  window.RESCUE_CONFIG = {
    // 가상 가로 16:9 와이드 캔버스 (앵그리버드류 슬링샷 최적 비율!)
    viewport: {
      width: 960,
      height: 540,
      groundY: 472,
      groundHeight: 90,
    },

    // 물리 엔진 & 슬링샷 전역 파라미터 (여유롭고 눈으로 쫓기 좋은 앵그리버드 체공 속도!)
    physics: {
      gravityY: 0.32,            // 부드럽고 여유로운 체공 중력 (기존 대비 약 1.7배 잘 보임!)
      launchPowerScale: 0.152,   // 당긴 거리(px) -> 발사 속도 배율 (도달 거리는 유지, 속도만 쾌적하게!)
      maxPullRadius: 96,         // 슬링샷 최대 당김 반경(px)
      minPullToFire: 18,         // 이 거리 미만으로 놓으면 발사 취소
      slingshotX: 156,           // 슬링샷 기준 X
      slingshotY: 378,           // 슬링샷 기준 Y
      groundFriction: 0.60,
      groundRestitution: 0.25,
      damageSpeedThreshold: 1.25,// 저속 튜닝에 맞춰 충돌 민감도 정밀 보정
      damageMultiplier: 9.2,     // 속도를 늦춘 만큼 파괴 타격감은 동일 이상으로 보정!
      settleSpeedThreshold: 0.22,// 과일 정지 판정 속도
      settleWaitMs: 950,         // 정지 후 다음 과일 장전 대기(ms)
      maxFlightMs: 6800,         // 여유로운 체공 시간에 맞춰 최대 비행 대기 확대
      trajectoryDots: 22,        // 조준 점선 가이드 점 개수
      trajectoryStepTicks: 4,    // 점 간격(물리 틱)
      flightTrailSpacing: 22,    // 비행 중 하늘에 남는 궤적 점 간격(px)
    },

    // 손맛(Juice) 연출 파라미터
    juice: {
      slowMoScale: 0.28,         // 명중 순간 슬로우모션 시간 배율
      slowMoMs: 75,              // 슬로우모션 지속(ms)
      slowMoMinImpact: 14,       // 슬로우모션 발동 최소 데미지
      shakeDurationMs: 140,
      shakeIntensity: 0.0085,
      debrisCount: 11,           // 블록 파괴 시 튀는 파편 개수
      confettiCount: 70,         // 구출 성공 시 색종이 개수
    },

    // 에셋 경로 통합 관리 (추후 과일 PNG 추가 시 useFruitImages: true로 1줄 전환!)
    assets: {
      useDragonImages: true,
      useFruitImages: false,
      fruits: {
        apple: "assets/fruits/apple.png",
        donut: "assets/fruits/donut.png",
        grape: "assets/fruits/grape.png",
      },
    },

    // ===== 과일 탄약 3종 (물리 능력치 전부 조절 가능!) =====
    fruits: {
      apple: {
        id: "apple",
        name: "사과",
        icon: "🍎",
        radius: 21,
        density: 0.0052,         // 무거움! 돌직구
        restitution: 0.24,       // 덜 튕기고 묵직하게 돌파
        friction: 0.35,
        frictionAir: 0.0035,
        damageMult: 1.48,        // 강한 충돌 데미지
        stoneBonus: 1.35,        // 돌 블록 추가 데미지 배율
        color: "#ef4444",
        highlight: "#fca5a5",
        abilityText: "무겁고 직진! 돌 블록까지 부수는 돌직구",
      },
      donut: {
        id: "donut",
        name: "도넛",
        icon: "🍩",
        radius: 19,
        density: 0.0024,         // 가볍고 빠름
        restitution: 0.86,       // 잘 튕김!
        friction: 0.015,         // 바닥에서 쌩~ 잘 구름!
        frictionAir: 0.0025,
        damageMult: 1.08,
        rollBoostX: 1.18,        // 낮게 쏠 때 바닥 굴림 가속감
        color: "#f472b6",
        highlight: "#fde68a",
        abilityText: "가볍고 통통! 바닥으로 굴려 아랫기둥 공략",
      },
      grape: {
        id: "grape",
        name: "포도",
        icon: "🍇",
        radius: 18,
        density: 0.0030,
        restitution: 0.42,
        friction: 0.25,
        frictionAir: 0.004,
        damageMult: 1.0,
        splitCount: 3,           // 공중 탭 시 3발 분열!
        splitSpreadAngle: 0.24,  // 분열 각도(라디안)
        splitSpeedBoost: 1.12,   // 분열 시 속도 살짝 증가
        splitRadius: 13,
        color: "#8b5cf6",
        highlight: "#ddd6fe",
        abilityText: "공중에서 화면 탭! 3발로 쪼개지는 산탄",
      },
    },

    // ===== 블록 3종 (내구도·질량·탄성 전부 노출!) =====
    blocks: {
      wood: {
        id: "wood",
        name: "나무",
        icon: "🪵",
        hp: 26,                  // 약함
        density: 0.0018,
        restitution: 0.14,
        friction: 0.62,
        color: "#c2783a",
        stroke: "#7c3f14",
        debrisColor: "#d97706",
      },
      ice: {
        id: "ice",
        name: "얼음",
        icon: "🧊",
        hp: 40,                  // 중간
        density: 0.0022,
        restitution: 0.20,
        friction: 0.18,          // 미끄러움
        color: "#7dd3fc",
        stroke: "#0284c7",
        debrisColor: "#bae6fd",
      },
      stone: {
        id: "stone",
        name: "돌",
        icon: "🪨",
        hp: 74,                  // 강함
        density: 0.0048,
        restitution: 0.08,
        friction: 0.78,
        color: "#64748b",
        stroke: "#334155",
        debrisColor: "#94a3b8",
      },
    },

    // ===== 구출 꼬룡이 5종 도감 마스터 (오리지널 4형제 + 각성 꼬룡이!) =====
    dragons: [
      {
        id: "kkoryong",
        dexNo: 1,
        name: "꼬룡이",
        stageId: 1,
        imagePath: "assets/kkoryong/kkoryong.png",
        color: "#22c55e",
        cheerText: "고마워!! 활짝 웃으며 구출 성공!",
        desc: "장난꾸러기이며 항상 입을 크게 벌려 밝게 활짝 웃으며 장난치는 꼬룡이.",
      },
      {
        id: "naryong",
        dexNo: 2,
        name: "나룡이",
        stageId: 2,
        imagePath: "assets/kkoryong/naryong.png",
        color: "#eab308",
        cheerText: "하암~ 느릿느릿... 구해줘서 고마워요~",
        desc: "수면모자를 쓰고 나무늘보처럼 느릿느릿~! 졸면서도 할 일은 끝까지 해내는 나룡이.",
      },
      {
        id: "gwiryeong",
        dexNo: 3,
        name: "귀룡이",
        stageId: 3,
        imagePath: "assets/kkoryong/gwiryeong.png",
        color: "#38bdf8",
        cheerText: "윙크~✨ 머리 안 망가졌지? 고마워!",
        desc: "외모에 신경을 엄청 쓰고 손거울을 보며 예쁜 척 윙크하는 귀룡이.",
      },
      {
        id: "ttungryong",
        dexNo: 4,
        name: "뚱룡이",
        stageId: 4,
        imagePath: "assets/kkoryong/ttungryong.png",
        color: "#f472b6",
        cheerText: "우물우물~ 도넛 먹으러 가자!!",
        desc: "말을 하든 놀든 끊임없이 도넛·초콜릿·사탕을 맛있게 우물우물 먹는 먹보 뚱룡이.",
      },
      {
        id: "kkoryong_king",
        dexNo: 5,
        name: "황금왕관 꼬룡이",
        stageId: 5,
        isAwakened: true,
        imagePath: "assets/kkoryong/kkoryong.png",
        color: "#f59e0b",
        cheerText: "👑 월드 1 완전 구출!! 4형제 모두 자유다!!",
        desc: "월드 1 최종 감옥에서 구출된 전설의 황금왕관 각성 꼬룡이!",
      },
    ],

    // ===== 월드 1: 5스테이지 (가로 960x540 기준, groundY = 472) =====
    worldTitle: "월드 1 · 나무 요새 구출작전",
    stages: [
      {
        id: 1,
        name: "1. 나무 오두막",
        dragonId: "kkoryong",
        dragonPos: { x: 690, y: 438 },
        ammo: ["apple", "apple", "donut"],
        stars: { threeMaxShots: 1, twoMaxShots: 2 },
        hint: "🍎 사과를 슬링샷으로 길게 당겨 황금 자물쇠(🔒) 블록을 시원하게 날려버리세요!",
        bgTheme: "meadow",
        blocks: [
          { type: "wood", x: 634, y: 434, w: 24, h: 76 },
          { type: "wood", x: 746, y: 434, w: 24, h: 76 },
          { type: "wood", x: 690, y: 385, w: 140, h: 22, isTarget: true },
          { type: "wood", x: 690, y: 356, w: 76, h: 36 },
        ],
      },
      {
        id: 2,
        name: "2. 굴림 도넛 창고",
        dragonId: "naryong",
        dragonPos: { x: 710, y: 438 },
        ammo: ["donut", "donut", "apple", "apple"],
        stars: { threeMaxShots: 2, twoMaxShots: 3 },
        hint: "🍩 도넛을 낮게 쏴서 바닥으로 굴려 아래쪽 🔒 기둥 2개를 무너뜨리세요!",
        bgTheme: "stream",
        blocks: [
          { type: "wood", x: 644, y: 434, w: 26, h: 76, isTarget: true },
          { type: "wood", x: 776, y: 434, w: 26, h: 76, isTarget: true },
          { type: "stone", x: 710, y: 385, w: 164, h: 22 },
          { type: "ice", x: 676, y: 354, w: 40, h: 40 },
          { type: "ice", x: 744, y: 354, w: 40, h: 40 },
        ],
      },
      {
        id: 3,
        name: "3. 빙하 유리탑",
        dragonId: "gwiryeong",
        dragonPos: { x: 715, y: 438 },
        ammo: ["grape", "grape", "apple", "apple"],
        stars: { threeMaxShots: 2, twoMaxShots: 3 },
        hint: "🍇 포도를 높이 쏜 뒤 공중에서 화면을 톡! 3발 산탄으로 양쪽 얼음 🔒 2개를 동시 격파!",
        bgTheme: "glacier",
        blocks: [
          { type: "ice", x: 626, y: 434, w: 26, h: 76 },
          { type: "ice", x: 804, y: 434, w: 26, h: 76 },
          { type: "wood", x: 715, y: 385, w: 208, h: 22 },
          { type: "ice", x: 640, y: 344, w: 42, h: 60, isTarget: true },
          { type: "ice", x: 790, y: 344, w: 42, h: 60, isTarget: true },
          { type: "ice", x: 715, y: 304, w: 184, h: 20 },
        ],
      },
      {
        id: 4,
        name: "4. 돌벽 요새",
        dragonId: "ttungryong",
        dragonPos: { x: 736, y: 438 },
        ammo: ["apple", "grape", "apple", "donut", "apple"],
        stars: { threeMaxShots: 2, twoMaxShots: 4 },
        hint: "🍎 사과 돌직구로 앞 🪨 돌방패를 깨거나 높은 🍇 포도 산탄으로 뒤쪽 🔒 2개를 공략!",
        bgTheme: "sunset",
        blocks: [
          { type: "stone", x: 598, y: 426, w: 28, h: 92 },
          { type: "wood", x: 676, y: 434, w: 26, h: 76, isTarget: true },
          { type: "wood", x: 796, y: 434, w: 26, h: 76 },
          { type: "wood", x: 736, y: 385, w: 152, h: 22 },
          { type: "ice", x: 736, y: 348, w: 52, h: 52, isTarget: true },
          { type: "wood", x: 736, y: 312, w: 108, h: 20 },
        ],
      },
      {
        id: 5,
        name: "5. BOSS 황금 감옥 성채",
        dragonId: "kkoryong_king",
        dragonPos: { x: 735, y: 438 },
        ammo: ["apple", "grape", "donut", "apple", "grape", "apple"],
        stars: { threeMaxShots: 3, twoMaxShots: 5 },
        hint: "🔥 최종 성채! 사과·포도·도넛 능력을 총동원해 🔒 3개를 모두 파괴하세요!",
        bgTheme: "volcano",
        blocks: [
          { type: "stone", x: 596, y: 426, w: 26, h: 92 },
          { type: "wood", x: 660, y: 434, w: 24, h: 76, isTarget: true },
          { type: "stone", x: 810, y: 426, w: 26, h: 92 },
          { type: "wood", x: 735, y: 370, w: 210, h: 20 },
          { type: "ice", x: 666, y: 330, w: 38, h: 60, isTarget: true },
          { type: "ice", x: 804, y: 330, w: 38, h: 60 },
          { type: "wood", x: 735, y: 290, w: 176, h: 20 },
          { type: "ice", x: 735, y: 256, w: 48, h: 48, isTarget: true },
        ],
      },
    ],

    storageKey: "kkoryong_rescue_save_v1",
  };
})();
