(() => {
  "use strict";

  // ===== 꼬룡이 구출대 V6 — 창의적 기하학 블록 5종 + 과일별 고유 파괴 메커니즘 통합 Config =====
  window.RESCUE_CONFIG = {
    viewport: {
      width: 960,
      height: 540,
      groundY: 472,
      groundHeight: 90,
    },

    // 물리 엔진 & 슬링샷 전역 파라미터 (느긋하고 집중 잘되는 체공 시간 ~1.5초!)
    physics: {
      gravityY: 0.16,
      launchPowerScale: 0.108,
      maxPullRadius: 96,
      minPullToFire: 18,
      slingshotX: 156,
      slingshotY: 378,
      groundFriction: 0.56,
      groundRestitution: 0.25,
      damageSpeedThreshold: 0.85,
      damageMultiplier: 13.5,
      settleSpeedThreshold: 0.16,
      settleWaitMs: 950,
      maxFlightMs: 8200,
      trajectoryDots: 20,
      trajectoryStepTicks: 6,
      flightTrailSpacing: 26,
    },

    // 손맛(Juice) 연출 파라미터
    juice: {
      slowMoScale: 0.30,
      slowMoMs: 75,
      slowMoMinImpact: 16,
      shakeDurationMs: 145,
      shakeIntensity: 0.0085,
      debrisCount: 12,
      confettiCount: 72,
    },

    assets: {
      useDragonImages: true,
      useFruitImages: false,
      fruits: {
        apple: "assets/fruits/apple.png",
        donut: "assets/fruits/donut.png",
        grape: "assets/fruits/grape.png",
      },
    },

    // ===== 과일·도넛 3종: 각각 완전히 다른 고유 파괴 메커니즘! =====
    fruits: {
      apple: {
        id: "apple",
        name: "사과",
        icon: "🍎",
        radius: 21,
        density: 0.0056,
        restitution: 0.20,
        friction: 0.32,
        frictionAir: 0.0032,
        damageMult: 1.50,
        stoneBonus: 1.55,          // 🪨 돌·사다리꼴 특화 분쇄!
        pierceWoodIce: true,       // 🪵나무/🧊얼음을 부수면 속도 80% 유지하며 관통 돌파!
        pierceKeepRatio: 0.80,
        shockwaveRadius: 118,      // 🪨돌/목표 타격 시 충격파 반경(px)
        shockwaveDamage: 20,       // 충격파 광역 데미지
        color: "#ef4444",
        highlight: "#fca5a5",
        abilityText: "💥 관통 & 충격파! 나무를 뚫고 돌에 맞으면 폭발 충격파!",
      },
      donut: {
        id: "donut",
        name: "도넛",
        icon: "🍩",
        radius: 19,
        density: 0.0025,
        restitution: 0.94,         // 초고탄성 핀볼 튕김!
        friction: 0.01,            // 바닥·경사면 초저마찰 굴림!
        frictionAir: 0.0020,
        damageMult: 1.05,
        woodShredBonus: 2.35,      // 🪵나무 블록을 톱니처럼 갈아버림!
        pinballBoost: 1.16,        // 튕길 때마다 가속하는 핀볼 뱅크샷!
        maxPinballBoosts: 4,
        rollBoostX: 1.24,          // 낮게 쏠 때 바닥 굴림 가속!
        color: "#f472b6",
        highlight: "#fde68a",
        abilityText: "⚡ 핀볼 뱅크샷 & 나무 분쇄! 튕길수록 세지며 나무를 갈아버림!",
      },
      grape: {
        id: "grape",
        name: "포도",
        icon: "🍇",
        radius: 18,
        density: 0.0030,
        restitution: 0.45,
        friction: 0.22,
        frictionAir: 0.0036,
        damageMult: 1.0,
        iceBonus: 1.85,            // 🧊얼음 특화!
        iceChainRadius: 128,       // 🧊얼음 파괴 시 주변 얼음까지 연쇄 와장창!
        iceChainDamage: 32,
        splitCount: 3,             // 공중 탭 -> 3발 산탄 분열!
        splitSpreadAngle: 0.25,
        splitSpeedBoost: 1.14,
        splitRadius: 13,
        color: "#8b5cf6",
        highlight: "#ddd6fe",
        abilityText: "❄️ 공중 탭 3분열 + 얼음 연쇄 폭발! 빙결 블록을 한꺼번에 와장창!",
      },
    },

    // ===== 블록 재질 3종 (내구도·질량·탄성 config 노출) =====
    // 지원 도형(shape): "rect" | "triangle" | "hex" | "circle" | "trapezoid"
    blocks: {
      wood: {
        id: "wood",
        name: "나무",
        icon: "🪵",
        hp: 26,
        density: 0.0018,
        restitution: 0.16,
        friction: 0.58,
        color: "#c2783a",
        stroke: "#7c3f14",
        debrisColor: "#f59e0b",
      },
      ice: {
        id: "ice",
        name: "얼음",
        icon: "🧊",
        hp: 36,
        density: 0.0021,
        restitution: 0.22,
        friction: 0.14,
        color: "#7dd3fc",
        stroke: "#0284c7",
        debrisColor: "#bae6fd",
      },
      stone: {
        id: "stone",
        name: "돌",
        icon: "🪨",
        hp: 72,
        density: 0.0048,
        restitution: 0.10,
        friction: 0.72,
        color: "#64748b",
        stroke: "#334155",
        debrisColor: "#cbd5e1",
      },
    },

    // ===== 구출 꼬룡이 5종 도감 =====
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

    // ===== 월드 1: 5개 창의적 기하학 물리 퍼즐 스테이지 (groundY = 472) =====
    worldTitle: "월드 1 · 기하학 요새 구출작전",
    stages: [
      {
        id: 1,
        name: "1. 삼각 벌집 오두막",
        dragonId: "kkoryong",
        dragonPos: { x: 690, y: 438 },
        ammo: ["apple", "donut", "apple"],
        stars: { threeMaxShots: 1, twoMaxShots: 2 },
        hint: "🍎 사과는 나무를 관통+충격파! 황금 ⬡육각 자물쇠와 △삼각 지붕을 한 방에 날려보세요!",
        bgTheme: "meadow",
        blocks: [
          // ⏢ 사다리꼴 주춧돌 좌우 + ⬡ 육각 🔒 목표 + △ 삼각 지붕!
          { shape: "trapezoid", type: "wood", x: 632, y: 442, w: 46, h: 60 },
          { shape: "trapezoid", type: "wood", x: 748, y: 442, w: 46, h: 60 },
          { shape: "rect", type: "wood", x: 690, y: 400, w: 146, h: 20 },
          { shape: "hex", type: "wood", x: 690, y: 364, r: 28, isTarget: true },
          { shape: "triangle", type: "wood", x: 634, y: 368, w: 46, h: 44 },
          { shape: "triangle", type: "wood", x: 746, y: 368, w: 46, h: 44 },
        ],
      },
      {
        id: 2,
        name: "2. 핀볼 경사 도넛 창고",
        dragonId: "naryong",
        dragonPos: { x: 730, y: 438 },
        ammo: ["donut", "donut", "apple", "apple"],
        stars: { threeMaxShots: 2, twoMaxShots: 3 },
        hint: "🍩 도넛은 나무를 갈아버리고 튕길수록 강해져요! 바닥으로 굴려 🪵🔒 2개를 핀볼 공략!",
        bgTheme: "stream",
        blocks: [
          // 앞쪽 🪨 삼각 경사 점프대 + 뒤쪽 🪵🔒 기둥 2개 + 위 ⚪ 굴림 통나무 공!
          { shape: "triangle", type: "stone", x: 560, y: 452, w: 62, h: 40 },
          { shape: "rect", type: "wood", x: 666, y: 434, w: 26, h: 76, isTarget: true },
          { shape: "rect", type: "wood", x: 794, y: 434, w: 26, h: 76, isTarget: true },
          { shape: "trapezoid", type: "stone", x: 730, y: 382, w: 162, h: 26 },
          { shape: "circle", type: "wood", x: 702, y: 346, r: 22 },
          { shape: "circle", type: "wood", x: 758, y: 346, r: 22 },
        ],
      },
      {
        id: 3,
        name: "3. 육각 빙하 크리스탈 성",
        dragonId: "gwiryeong",
        dragonPos: { x: 715, y: 438 },
        ammo: ["grape", "grape", "apple", "donut"],
        stars: { threeMaxShots: 2, twoMaxShots: 3 },
        hint: "🍇 포도 공중 탭 3분열! 🧊얼음 하나만 깨도 주변 ⬡얼음 크리스탈이 연쇄 와장창!!",
        bgTheme: "glacier",
        blocks: [
          // ⬡ 육각 얼음 기둥 + △ 얼음 피라미드 + ⬡🔒 2개 -> 포도 빙결 연쇄 특화!
          { shape: "hex", type: "ice", x: 642, y: 444, r: 28 },
          { shape: "hex", type: "ice", x: 788, y: 444, r: 28 },
          { shape: "rect", type: "ice", x: 715, y: 406, w: 190, h: 20 },
          { shape: "hex", type: "ice", x: 656, y: 368, r: 28, isTarget: true },
          { shape: "hex", type: "ice", x: 774, y: 368, r: 28, isTarget: true },
          { shape: "triangle", type: "ice", x: 715, y: 362, w: 58, h: 64 },
        ],
      },
      {
        id: 4,
        name: "4. 바위 공 도미노 요새",
        dragonId: "ttungryong",
        dragonPos: { x: 752, y: 438 },
        ammo: ["apple", "donut", "grape", "apple", "donut"],
        stars: { threeMaxShots: 2, twoMaxShots: 4 },
        hint: "⚪ 위에 얹힌 거대 바위 공을 떨어뜨려 보세요! 🍎사과 충격파나 🍩도넛으로 받침대 공략!",
        bgTheme: "sunset",
        blocks: [
          // 앞쪽 높은 🪵 받침대 위 ⚪ 거대 돌 바위 공(받침대를 치면 오른쪽 🔒 요새로 도미노 굴림!)
          { shape: "rect", type: "wood", x: 616, y: 422, w: 32, h: 100 },
          { shape: "circle", type: "stone", x: 616, y: 344, r: 28 },
          // 오른쪽 요새 안 ⏢🔒 + ⬡🔒 (좌우 높이 72px 정밀 수평 정렬!)
          { shape: "trapezoid", type: "wood", x: 690, y: 436, w: 48, h: 72, isTarget: true },
          { shape: "rect", type: "stone", x: 814, y: 436, w: 26, h: 72 },
          { shape: "rect", type: "wood", x: 752, y: 390, w: 156, h: 20 },
          { shape: "hex", type: "ice", x: 752, y: 352, r: 28, isTarget: true },
          { shape: "triangle", type: "wood", x: 752, y: 302, w: 72, h: 44 },
        ],
      },
      {
        id: 5,
        name: "5. BOSS 기하학 황금 성채",
        dragonId: "kkoryong_king",
        dragonPos: { x: 735, y: 438 },
        ammo: ["apple", "grape", "donut", "apple", "grape", "donut"],
        stars: { threeMaxShots: 3, twoMaxShots: 5 },
        hint: "👑 사과(돌 충격파) · 도넛(나무 분쇄 핀볼) · 포도(얼음 연쇄 3분열) 총동원!",
        bgTheme: "volcano",
        blocks: [
          // 1층: ⏢ 돌 성벽 + 🪵🔒 기둥 + 🪨 돌 기둥
          { shape: "trapezoid", type: "stone", x: 594, y: 434, w: 54, h: 76 },
          { shape: "rect", type: "wood", x: 662, y: 434, w: 26, h: 76, isTarget: true },
          { shape: "trapezoid", type: "stone", x: 814, y: 434, w: 54, h: 76 },
          { shape: "rect", type: "wood", x: 735, y: 384, w: 204, h: 20 },
          // 2층: ⬡ 얼음 크리스탈 🔒 + ⚪ 굴림 바위 + △ 황금 첨탑 🔒
          { shape: "hex", type: "ice", x: 668, y: 346, r: 28, isTarget: true },
          { shape: "circle", type: "stone", x: 735, y: 348, r: 24 },
          { shape: "hex", type: "ice", x: 802, y: 346, r: 28 },
          { shape: "rect", type: "ice", x: 735, y: 306, w: 162, h: 18 },
          { shape: "triangle", type: "ice", x: 735, y: 268, w: 70, h: 58, isTarget: true },
        ],
      },
    ],

    storageKey: "kkoryong_rescue_save_v1",
  };
})();
