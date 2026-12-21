(() => {
  "use strict";

  /**
   * ✏️🏎️ 꼬룡이 그림레이스 (Kkoryong Draw Kart) — 마스터 Config
   * - 재활용 출처:
   *   1) 모양 분류/뒤뚱 성격: kkoryong_draw_race
   *   2) 아이템 데이터 풀/트랙/AI: kkoryong_kart
   *   3) 꼬룡이 4형제 오리지널 캐릭터: kkoryong_survival
   * - ★ 형님이 뒤뚱 정도 · 속도 · 코스 이탈 감속 · 조향 · 드리프트 · 아이템 · AI 난이도 · 랩 수를
   *   여기서 직접 미세조정할 수 있도록 100% Config 노출!
   */
  window.DRAW_KART_CONFIG = {
    version: "1.0.0-mvp",
    storageKey: "kkoryong_draw_kart_mvp_v1",

    // ===== 1. ★ 모양 → 이동 성격 매핑 (draw_race 모양분류 재활용 · 속도/안정/뒤뚱/통통/꽈당 전부 Config!) =====
    shapes: {
      wheel: {
        id: "wheel",
        icon: "🛞",
        name: "동그라미 바퀴",
        shortName: "바퀴",
        color: "#0ea5e9",
        badge: "빠르고 안정!",
        desc: "매끄럽게 쌩쌩 구르는 정석 스피드 탈것!",
        speedMult: 1.07,          // 기본 자동전진 속도 배율
        stability: 0.94,          // 안정성 (0~1, 높을수록 덜 흔들림)
        wobbleAmp: 0.14,          // 뒤뚱 기울임 진폭 (라디안 스케일)
        wobbleFreq: 4.5,          // 뒤뚱 진동 속도 (Hz)
        lateralWiggle: 0.08,      // 코믹 좌우 흔들림 정도
        strideAmp: 0.0,           // 다리 걸음 들썩임 (0 = 부드러운 회전)
        hopHeight: 0.0,           // 스프링 통통 점프 높이
        hopFreq: 0.0,
        spinStyle: "roll",        // "roll" | "stride" | "bounce" | "clunk" | "chaos"
        offroadResist: 0.05,      // 코스 이탈 감속 저항 (0~0.3)
        tumbleChancePerSec: 0.012,// 1초당 웃긴 꽈당 확률 (바퀴는 거의 안 넘어짐)
        chaosSurgeChance: 0.0,    // 랜덤 엉뚱 부스트 확률
        statBars: { speed: 95, stability: 95, funny: 30 },
      },
      legs: {
        id: "legs",
        icon: "🦵",
        name: "뒤뚱 긴다리",
        shortName: "다리",
        color: "#10b981",
        badge: "뒤뚱뒤뚱 걸음!",
        desc: "양쪽 다리가 번갈아 성큼성큼 뒤뚱뒤뚱 달려요! 잔디에서도 강함!",
        speedMult: 1.00,
        stability: 0.72,
        wobbleAmp: 0.56,
        wobbleFreq: 6.2,
        lateralWiggle: 0.34,
        strideAmp: 0.52,
        hopHeight: 0.24,
        hopFreq: 3.1,
        spinStyle: "stride",
        offroadResist: 0.16,      // 다리는 잔디 밟아도 덜 느려짐!
        tumbleChancePerSec: 0.042,
        chaosSurgeChance: 0.04,
        statBars: { speed: 78, stability: 70, funny: 84 },
      },
      spider: {
        id: "spider",
        icon: "🕷️",
        name: "타다닥 다발다리",
        shortName: "6발",
        color: "#14b8a6",
        badge: "타다닥 안정 보행!",
        desc: "여러 발이 타다닥 빠르게 움직여 코스 이탈에도 튼튼해요!",
        speedMult: 1.03,
        stability: 0.84,
        wobbleAmp: 0.38,
        wobbleFreq: 9.0,
        lateralWiggle: 0.22,
        strideAmp: 0.34,
        hopHeight: 0.16,
        hopFreq: 4.5,
        spinStyle: "stride",
        offroadResist: 0.20,
        tumbleChancePerSec: 0.025,
        chaosSurgeChance: 0.03,
        statBars: { speed: 84, stability: 82, funny: 72 },
      },
      spring: {
        id: "spring",
        icon: "🌀",
        name: "통통 스프링",
        shortName: "스프링",
        color: "#a855f7",
        badge: "통통 점프 질주!",
        desc: "통! 통! 리듬감 있게 튀어오르며 달리는 신나는 점프 탈것!",
        speedMult: 1.02,
        stability: 0.68,
        wobbleAmp: 0.46,
        wobbleFreq: 5.0,
        lateralWiggle: 0.28,
        strideAmp: 0.15,
        hopHeight: 1.45,          // 시원하게 통통 튐!
        hopFreq: 2.6,
        spinStyle: "bounce",
        offroadResist: 0.14,
        tumbleChancePerSec: 0.048,
        chaosSurgeChance: 0.06,
        statBars: { speed: 82, stability: 65, funny: 90 },
      },
      star: {
        id: "star",
        icon: "⭐",
        name: "톱니 별바퀴",
        shortName: "별바퀴",
        color: "#eab308",
        badge: "코너 착! 그립!",
        desc: "뾰족한 별모양이 도로와 잔디를 콱콱 잡으며 달콤하게 질주!",
        speedMult: 1.04,
        stability: 0.80,
        wobbleAmp: 0.34,
        wobbleFreq: 6.8,
        lateralWiggle: 0.20,
        strideAmp: 0.18,
        hopHeight: 0.22,
        hopFreq: 3.6,
        spinStyle: "clunk",
        offroadResist: 0.15,
        tumbleChancePerSec: 0.030,
        chaosSurgeChance: 0.04,
        statBars: { speed: 86, stability: 80, funny: 64 },
      },
      square: {
        id: "square",
        icon: "🔲",
        name: "네모 탱크바퀴",
        shortName: "네모",
        color: "#ec4899",
        badge: "덜컹덜컹 묵직!",
        desc: "네모 바퀴가 덜컹덜컹 4박자로 구르는 엉뚱 귀여운 탱크!",
        speedMult: 0.97,
        stability: 0.82,
        wobbleAmp: 0.44,
        wobbleFreq: 5.4,
        lateralWiggle: 0.24,
        strideAmp: 0.28,
        hopHeight: 0.32,
        hopFreq: 3.4,
        spinStyle: "clunk",
        offroadResist: 0.14,
        tumbleChancePerSec: 0.032,
        chaosSurgeChance: 0.06,
        statBars: { speed: 74, stability: 82, funny: 78 },
      },
      triangle: {
        id: "triangle",
        icon: "△",
        name: "세모 쿵쿵바퀴",
        shortName: "세모",
        color: "#f59e0b",
        badge: "쿵! 쿵! 3박자!",
        desc: "삼각 바퀴가 쿵-짝-쿵 뒤뚱거리며 웃음 터지는 코믹 탈것!",
        speedMult: 0.95,
        stability: 0.62,
        wobbleAmp: 0.66,
        wobbleFreq: 5.8,
        lateralWiggle: 0.40,
        strideAmp: 0.36,
        hopHeight: 0.42,
        hopFreq: 3.2,
        spinStyle: "clunk",
        offroadResist: 0.10,
        tumbleChancePerSec: 0.055,
        chaosSurgeChance: 0.10,
        statBars: { speed: 70, stability: 58, funny: 92 },
      },
      chaos: {
        id: "chaos",
        icon: "💥",
        name: "엉뚱 카오스 탈것",
        shortName: "카오스",
        color: "#f97316",
        badge: "대폭소 뒤뚱 + 럭키 터보!",
        desc: "제멋대로 뒤뚱덜덜 거리다 가끔 엉뚱 터보가 터지는 대반전 탈것!",
        speedMult: 0.94,
        stability: 0.52,
        wobbleAmp: 0.86,
        wobbleFreq: 7.4,
        lateralWiggle: 0.52,
        strideAmp: 0.44,
        hopHeight: 0.52,
        hopFreq: 3.8,
        spinStyle: "chaos",
        offroadResist: 0.10,
        tumbleChancePerSec: 0.070,
        chaosSurgeChance: 0.18,   // 가끔 "엉뚱 터보!" 발동 → 낙서도 역전 가능!
        statBars: { speed: 68, stability: 48, funny: 100 },
      },
    },

    // 그림 품질 보너스 (성실하게 큼직·대칭으로 그리면 소폭 보너스!)
    drawingQuality: {
      enabled: true,
      maxSpeedBonus: 0.06,        // 최대 +6% 속도 보너스
      maxStabilityBonus: 0.08,    // 최대 +8% 안정성 보너스
      minStrokeLengthPx: 38,      // 너무 짧은 점 하나는 품질 낮음
    },

    // ===== 2. ★ 웃긴 뒤뚱 & 꽈당 복귀 물리 (짜증 ❌ → 깔깔 웃음 ✅!) =====
    wobble: {
      globalScale: 1.0,           // 전체 뒤뚱 강도 배율 (0.5 = 얌전 / 1.0 = 기본 / 1.5 = 대폭소!)
      tumbleEnabled: true,        // 가끔 귀엽게 꽈당! 넘어짐 ON/OFF
      tumbleDurationSec: 0.72,    // 넘어졌다 금방 벌떡 일어나는 시간 (짧고 귀엽게!)
      tumbleKeepSpeedRatio: 0.56, // 넘어져도 완전 정지 ❌ → 56% 속도 유지!
      tumbleCooldownSec: 5.5,     // 연속 꽈당 방지 쿨다운 (짜증 방지!)
      tumbleRecoveryHop: 3.2,     // 벌떡 일어날 때 통! 점프
      chaosSurgeAddSpeed: 14.0,   // 카오스 탈것 엉뚱 터보 추가 속도
      chaosSurgeDurSec: 1.15,     // 엉뚱 터보 지속 시간
      chaosSurgeCooldownSec: 6.0,
      funnyCallouts: ["앗! 꽈당~ 🤪", "우당탕! 💫", "어이쿠~ 😂", "뒤뚱뒤뚱! 🎈", "벌떡! 영차! ✨"],
    },

    // ===== 3. ★ 자동전진 · 조향 · 드리프트(선택) · 벽 없는 코스 이탈 감속 =====
    driving: {
      autoForward: true,          // ★ 항상 자동 전진 (액셀 없음, 단순!)
      baseSpeed: 40.0,            // 자동전진 기준 최고속도 (units/s → 약 120 km/h)
      accelRate: 22.0,            // 부드러운 가속도 (출발 0→최고속 약 2초)
      speedDisplayMult: 3.0,      // km/h 표시 환산 배율

      // 조향 (부드럽고 직관적인 좌/우 조향)
      steerInterpSpeed: 4.8,      // 조향 입력 보간 속도 (/s)
      steerReturnSpeed: 6.8,      // 중앙 복귀 속도 (/s)
      maxTurnRate: 1.55,          // 평상 주행 최대 회전 각속도 (rad/s)
      lowSpeedSteerFactor: 1.12,
      highSpeedSteerFactor: 0.76,
      gentleRoadAlign: 0.24,      // 코스 방향 부드러운 보조 (캐주얼 친화!)

      // ★ 벽 없는 포용적 코스 (하드 벽/크래시 0% — 코스 이탈 시 부드러운 감속 + 자연 복귀!)
      offroad: {
        hardWallsEnabled: false,       // ★ 벽 충돌 전면 OFF!
        grassSpeedMult: 0.72,          // 코스 바로 밖 잔디: 부드럽게 72% 속도로 감속
        farGrassSpeedMult: 0.60,       // 멀리 이탈 시: 60% 속도 (멈춤/크래시 절대 금지!)
        maxRoamOffset: 30.0,           // 도로 중심 기준 최대 이탈 허용 폭 (넓은 초원!)
        softReturnStartOffset: 16.0,   // 이 거리 이상 멀어지면 길 쪽으로 아주 부드럽게 안내
        softReturnTurnRate: 1.35,      // 길로 자연 복귀하는 부드러운 조향력 (급격한 튕김 ❌)
        offroadWobbleMult: 1.35,       // 잔디 밟으면 살짝 더 뒤뚱거림 (재미 연출!)
      },

      // 🔸 드리프트 (선택 — 몰라도 완주/우승 가능, 누르면 부스트 보너스!)
      drift: {
        enabled: true,
        minSpeedRatio: 0.42,
        turnRateMult: 1.55,            // 드리프트 시 코너 더 타이트하게
        slipAngleDeg: 28.0,
        speedKeep: 0.93,
        hopVel: 5.2,
        gravity: 25.0,
        chargeRate: 0.72,
        steerBonusCharge: 0.38,
        boostLevels: [
          { level: 1, minGauge: 0.30, addSpeed: 11.5, durationSec: 0.90, color: "#38bdf8", name: "미니 부스트!" },
          { level: 2, minGauge: 0.65, addSpeed: 17.5, durationSec: 1.35, color: "#fb923c", name: "슈퍼 부스트!!" },
          { level: 3, minGauge: 0.95, addSpeed: 23.0, durationSec: 1.85, color: "#f472b6", name: "무지개 부스트!!!" },
        ],
      },

      boostPadAddSpeed: 17.5,
      boostPadDurationSec: 1.15,
      hitInvulnSec: 2.2,
      spinKeepSpeedRatio: 0.48,
      racerBumpRadius: 2.0,
    },

    // ===== 4. 체이스 카메라 (내 그린 탈것 + 꼬룡이 뒤뚱거림이 한눈에 크게 보이는 각도!) =====
    camera: {
      followDistance: 8.6,
      height: 4.35,
      lookAheadDist: 14.0,
      lookHeight: 2.0,
      fov: 64,
      boostDistAdd: 1.35,
      boostFovAdd: 8.5,
      followSmooth: 10.5,
      lookSmooth: 13.0,
      fovSmooth: 7.5,
    },

    // ===== 5. 레이스 · AI · 아이템 박스 =====
    race: {
      laps: 3,                    // 총 랩 수 (Config 조절 가능)
      aiCount: 3,                 // 플레이어 1 + AI 3 = 꼬룡이 4형제 출전!
      countdownSec: 3,
      aiDifficulty: "normal",     // "easy" | "normal" | "hard"
      aiDifficulties: {
        easy:   { label: "🐣 쉬움",   speedMult: 0.86, itemUseChance: 0.45, rubberBehind: 0.06, rubberAhead: 0.12, offroadMistake: 0.18 },
        normal: { label: "🐥 보통",   speedMult: 0.95, itemUseChance: 0.72, rubberBehind: 0.09, rubberAhead: 0.09, offroadMistake: 0.10 },
        hard:   { label: "🦖 어려움", speedMult: 1.03, itemUseChance: 0.88, rubberBehind: 0.12, rubberAhead: 0.05, offroadMistake: 0.04 },
      },
      // AI 3마리가 탈 탈것 모양 풀 (다양한 뒤뚱 탈것이 함께 달려 보는 재미 극대화!)
      aiShapePool: ["wheel", "legs", "spring", "star", "square", "triangle", "chaos"],
      aiItemUse: {
        enabled: true,
        minIntervalSec: 2.0,
        maxIntervalSec: 4.0,
        globalCooldownSec: 2.6,
      },
      itemBoxes: {
        rowCount: 6,
        boxesPerRow: 3,
        respawnSec: 4.2,
        pickupRadius: 3.6,
        rollDurationSec: 0.48,
      },
    },

    // ===== 6. 벽 없는 포용적 공원 서킷 (넓은 무지개/호수 공원 순환 트랙) =====
    track: {
      id: "meadow_rainbow_loop",
      name: "꼬룡이 무지개 호수 서킷",
      subtitle: "벽 없는 포용적 공원 트랙 (3바퀴 · 잔디 이탈 시 부드러운 감속)",
      roadWidth: 22.0,            // 넉넉하고 쾌적한 아케이드 도로 폭
      shoulderWidth: 3.2,         // 알록달록 연석 (충돌 없음!)
      samples: 320,
      // 부드러운 순환 레이스 웨이포인트 (직선 + 완만한 S자 + 넓은 헤어핀, 1바퀴 ~880u ≈ 21초)
      waypoints: [
        { x: 118, z: 62,   zone: "무지개 출발 직선" },
        { x: 122, z: -38,  zone: "연꽃 호숫가 직선" },
        { x: 102, z: -125, zone: "북동 둥근 코너" },
        { x: 24,  z: -162, zone: "풍선 언덕 고속 커브" },
        { x: -64, z: -146, zone: "구름 다리 코너" },
        { x: -118, z: -84, zone: "도넛 숲 S자 진입" },
        { x: -96, z: -8,   zone: "도넛 숲 S자 커브" },
        { x: -122, z: 72,  zone: "초원 남서 넓은 코너" },
        { x: -64, z: 136,  zone: "꽃밭 헤어핀 커브" },
        { x: 28,  z: 144,  zone: "해바라기 남쪽 직선" },
        { x: 96,  z: 118,  zone: "피니시 스퍼트 코너" },
      ],
      boostPads: [
        { t: 0.08, lateral: 0.0 },
        { t: 0.28, lateral: -0.18 },
        { t: 0.50, lateral: 0.16 },
        { t: 0.72, lateral: 0.0 },
        { t: 0.90, lateral: -0.10 },
      ],
      itemBoxRowsT: [0.14, 0.30, 0.46, 0.62, 0.78, 0.93],
    },

    // ===== 7. ★ 꼬룡이 4형제 캐릭터 (kkoryong_survival 에셋 복사 재활용!) =====
    racers: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        title: "장난꾸러기 불꼬룡",
        icon: "💚",
        chassisColor: "#22c55e",
        strokeColor: "#16a34a",
        imagePath: "assets/kkoryong/kkoryong.png",
        backImagePath: "assets/kkoryong/kkoryong_back.png",
        sideImagePath: "assets/kkoryong/kkoryong_side.png",
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        title: "멋쟁이 물꼬룡",
        icon: "💙",
        chassisColor: "#0ea5e9",
        strokeColor: "#0284c7",
        imagePath: "assets/kkoryong/gwiryeong.png",
        backImagePath: "assets/kkoryong/gwiryeong_back.png",
        sideImagePath: "assets/kkoryong/gwiryeong_side.png",
      },
      {
        id: "naryong",
        name: "나룡이",
        title: "느긋한 풀꼬룡",
        icon: "💛",
        chassisColor: "#eab308",
        strokeColor: "#ca8a04",
        imagePath: "assets/kkoryong/naryong.png",
        backImagePath: "assets/kkoryong/naryong_back.png",
        sideImagePath: "assets/kkoryong/naryong_side.png",
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        title: "먹보 별꼬룡",
        icon: "🩷",
        chassisColor: "#ec4899",
        strokeColor: "#db2777",
        imagePath: "assets/kkoryong/ttungryong.png",
        backImagePath: "assets/kkoryong/ttungryong_back.png",
        sideImagePath: "assets/kkoryong/ttungryong_side.png",
      },
    ],

    // ===== 8. ★ 아이템(핵) 데이터 풀 (kkoryong_kart 재활용 · 데이터만 추가하면 코드 수정 없이 확장!) =====
    items: [
      {
        id: "rocket_boost",
        name: "로켓 부스트",
        icon: "🚀",
        category: "boost",
        targetRole: "self",
        effectType: "speed_boost",
        effectValue: 20.0,
        durationSec: 2.0,
        weight: 20,
        enabled: true,
        color: "#f97316",
        desc: "로켓 불꽃으로 순간 폭발 가속!",
        params: { flameColor: "#fb923c" },
      },
      {
        id: "bubble_shield",
        name: "비눗방울 쉴드",
        icon: "🫧",
        category: "defense",
        targetRole: "self",
        effectType: "shield",
        effectValue: 1,
        durationSec: 8.0,
        weight: 16,
        enabled: true,
        color: "#38bdf8",
        desc: "방해·공격 1회를 완벽 방어!",
        params: { bubbleColor: "#7dd3fc" },
      },
      {
        id: "fruit_bomb",
        name: "과일 폭탄",
        icon: "🍉",
        category: "attack",
        targetRole: "front",
        effectType: "projectile_straight",
        effectValue: 1.05,
        durationSec: 4.2,
        weight: 15,
        enabled: true,
        color: "#22c55e",
        desc: "앞으로 직선 발사! 맞으면 빙글빙글!",
        params: { speed: 78, radius: 2.5, color: "#16a34a" },
      },
      {
        id: "homing_ember",
        name: "유도 불씨",
        icon: "🔥",
        category: "attack",
        targetRole: "front",
        effectType: "projectile_homing",
        effectValue: 1.10,
        durationSec: 6.0,
        weight: 15,
        enabled: true,
        color: "#ef4444",
        desc: "앞 라이벌을 추적해 톡! 명중!",
        params: { speed: 70, turnRate: 6.2, radius: 2.5, color: "#f97316" },
      },
      {
        id: "coconut_sniper",
        name: "코코넛 저격(1등)",
        icon: "🥥",
        category: "attack",
        targetRole: "front",
        effectType: "projectile_homing",
        effectValue: 1.25,
        durationSec: 8.0,
        weight: 10,
        enabled: true,
        color: "#a16207",
        desc: "현재 1등 라이벌만 쫓아가 저격!",
        params: { speed: 84, turnRate: 8.0, radius: 2.7, targetRank: 1, color: "#92400e" },
      },
      {
        id: "storm_lightning",
        name: "먹구름 번개",
        icon: "⛈️",
        category: "attack",
        targetRole: "front",
        effectType: "global_slow",
        effectValue: 0.66,
        durationSec: 2.3,
        weight: 10,
        enabled: true,
        color: "#6366f1",
        desc: "앞쪽 라이벌들 머리 위에 찌릿 감속!",
        params: { aheadOnly: true, stunSec: 0.5 },
      },
      {
        id: "sticky_mud",
        name: "끈끈이 진흙",
        icon: "🟤",
        category: "disrupt",
        targetRole: "front",
        effectType: "throw_slow_zone",
        effectValue: 0.60,
        durationSec: 16.0,
        weight: 13,
        enabled: true,
        color: "#92400e",
        desc: "앞차 쪽으로 진흙 투척! 밟으면 느려짐!",
        params: { throwSpeed: 72, throwRangeSec: 0.40, radius: 4.6, slowDurationSec: 2.1, color: "#78350f" },
      },
      {
        id: "durian_trap",
        name: "두리안 함정",
        icon: "🌵",
        category: "disrupt",
        targetRole: "rear",
        effectType: "drop_hazard",
        effectValue: 1.10,
        durationSec: 20.0,
        weight: 14,
        enabled: true,
        color: "#84cc16",
        desc: "뒤에 가시 두리안 투하! 밟으면 꽈당!",
        params: { radius: 2.4, color: "#a3e635" },
      },
      {
        id: "scooter_swarm",
        name: "스쿠터 떼",
        icon: "🛵",
        category: "disrupt",
        targetRole: "rear",
        effectType: "drop_hazard_row",
        effectValue: 1.0,
        durationSec: 15.0,
        weight: 11,
        enabled: true,
        color: "#f59e0b",
        desc: "뒤에 미니 스쿠터 3대 편대 배치!",
        params: { count: 3, spread: 4.8, radius: 2.1, color: "#f59e0b" },
      },
    ],
  };
})();
