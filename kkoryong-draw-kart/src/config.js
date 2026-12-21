(() => {
  "use strict";

  /**
   * ✏️🏎️ 꼬룡이 그림레이스 (Kkoryong Draw Kart) — V2 마스터 Config
   * - 재활용 출처 (원본 수정 0건):
   *   1) 배경/환경(하노이 호안끼엠 · 건물 · 호수 · 랜드마크 · OSM 출처): kkoryong_kart
   *   2) 아이템 데이터 풀 · 순환 트랙 · AI: kkoryong_kart
   *   3) 그림 그리기 · 모양 분류: kkoryong_draw_race
   *   4) 꼬룡이 4형제 오리지널 캐릭터: kkoryong_survival
   * - ★ 모든 수치(배경/이탈 감속/넘어짐 조건/래그돌/복귀/코믹 반응/사운드/카메라/스케일)를 Config로 노출!
   */
  window.DRAW_KART_CONFIG = {
    version: "2.0.0-hanoi-comedy",
    storageKey: "kkoryong_draw_kart_v2",

    // ===== 0. ★ 배경 / 환경 설정 (kkoryong_kart 하노이 호안끼엠 3D 환경 재활용 · 벽 없는 포용적 코스 유지!) =====
    environment: {
      preset: "hanoi_hoan_kiem",    // "hanoi_hoan_kiem" (하노이 호안끼엠 · 기본) | "meadow_rainbow" (초원 공원)
      osmAttribution: "Road layout inspired by © OpenStreetMap contributors (ODbL)",
      showOsmBadge: true,           // OSM 출처 표기 배지 표시 ON/OFF
      landmarksEnabled: true,       // 거북탑·응옥선 사당·붉은 다리·붓탑·분수·정자 3D 랜드마크
      buildingsEnabled: true,       // 하노이 구시가지 콜로니얼 건물 + 스카이라인 타워 (코스 밖 여유 배치)
      lakeEnabled: true,            // 호안끼엠 에메랄드 호수 + 백조 보트 + 연꽃
      treesEnabled: true,           // 호숫가 수양버들 & 가로수
      buildingOffsetFromRoad: 23.0, // 건물 이격 거리 (벽 없는 포용 코스: 이탈해도 건물과 부딪히지 않게 넉넉히!)
    },

    // ===== 0-B. ★ 캐릭터 탑승 자세 · 탈것 스케일 · 폰 시인성 =====
    vehicle: {
      overallScale: 1.08,           // 탈것 + 캐릭터 전체 스케일 (폰 화면에서 또렷하게!)
      drawnPartScale: 1.24,         // 그린 바퀴/다리/스프링 3D 크기
      seatOffsetX: 0.0,
      seatOffsetY: 1.48,            // 쿠션 안장 속에 착! 앉은 자연스러운 높이 (어정쩡한 붕뜸 제거)
      seatOffsetZ: -0.08,
      driverScale: 3.15,            // 탑승 꼬룡이 크기 (폰에서도 표정·모습 또렷!)
      driverOutlineEnabled: true,   // 배경(하늘/건물)과 분리되는 고대비 다크 외곽선 ON/OFF
      driverOutlineScale: 1.09,
      handlebarsEnabled: true,      // 앞쪽 조향 핸들바 + 등받이 쿠션 표시 (제대로 올라탄 느낌!)
      leanEnabled: true,            // 코너/뒤뚱 시 꼬룡이 몸 기울임
      maxLeanDeg: 22.0,
    },

    // ===== 0-C. ★ 코믹 실패 (넘어짐 · 래그돌 떨어짐 · 자동 기어올라 복귀 · 뱅글별 · 웃긴 사운드) =====
    // ★ Forgiving 원칙: 떨어져도 게임오버 ❌, 잠깐 웃긴 순간 후 금방 자동 복귀 ✅!
    comedy: {
      enabled: true,
      flipAngleThresholdDeg: 44.0,  // 탈것 기울기가 이 각도 이상 뒤집히면 래그돌로 데굴 떨어짐!
      bigCollisionThreshold: 1.0,   // 아이템 적중·강한 충돌 시 래그돌 떨어짐 발동 민감도
      ragdollStrength: 1.0,         // 래그돌 날아가는 세기 배율 (0.6 = 살살 / 1.0 = 기본 / 1.4 = 과장!)
      ragdollThrowSpeed: 7.5,       // 옆/앞으로 톡! 튕겨 데굴 구르는 수평 속도
      ragdollUpVel: 8.8,            // 포물선 뿅! 튀어오르는 초기 수직 속도
      ragdollGravity: 24.0,         // 중력 (바닥에 통통 튕기며 데굴!)
      ragdollBounce: 0.44,          // 바닥 튕김 탄성
      fallDurationSec: 0.78,        // 데굴 떨어져 굴러가는 코믹 시간 (초)
      climbBackDurationSec: 0.54,   // 스스로 기어올라 다시 안장에 뿅! 올라타는 시간 (초)
      keepSpeedRatio: 0.54,         // 떨어져도 탈것이 54% 속도 유지 (작은 시간 손실만, 멈춤/게임오버 금지!)
      cooldownSec: 5.2,             // 연속 떨어짐 방지 쿨다운 (짜증 방지)
      dizzyStarsEnabled: true,      // 뱅글뱅글 3D 황금 별 연출 ON/OFF
      dizzyDurationSec: 1.6,        // 다시 탄 뒤 잠시 어지러움 별 유지 시간
      panicWobbleEnabled: true,     // 크게 기우뚱할 때 "어어어~" 당황 땀방울 + 흔들림 ON/OFF
      panicAngleRatio: 0.68,        // 뒤집힘 임계각의 68% 도달 시 "어어어~" 반응
      soundsEnabled: true,          // 우당탕 / 에구 / 어어어 / 뿅 웃긴 사운드 ON/OFF
      fallCallouts: ["어어어~ 우당탕! 💫", "에구구~ 데굴데굴! 😵", "앗! 꽈당~ 🤪", "아이쿠야! 뱅글뱅글! ⭐"],
      panicCallouts: ["어어어~ 기우뚱! 💦", "위태위태~ 😝", "어어~ 잡아야 해! 🌀"],
      recoverCallouts: ["영차! 다시 탑승! 뿅! ✨", "벌떡! 계속 달려! 💪", "후다닥 올라탔다! 뿅! 🎈"],
    },

    // ===== 1. ★ 모양 → 이동 성격 매핑 (draw_race 모양분류 재활용 · 속도/안정/뒤뚱/통통/넘어짐!) =====
    shapes: {
      wheel: {
        id: "wheel",
        icon: "🛞",
        name: "동그라미 바퀴",
        shortName: "바퀴",
        color: "#0ea5e9",
        badge: "빠르고 안정!",
        desc: "매끄럽게 쌩쌩 구르는 정석 스피드 탈것!",
        speedMult: 1.07,
        stability: 0.94,
        wobbleAmp: 0.16,
        wobbleFreq: 4.5,
        lateralWiggle: 0.08,
        strideAmp: 0.0,
        hopHeight: 0.0,
        hopFreq: 0.0,
        spinStyle: "roll",
        offroadResist: 0.06,
        tumbleChancePerSec: 0.015,
        chaosSurgeChance: 0.0,
        statBars: { speed: 95, stability: 95, funny: 32 },
      },
      legs: {
        id: "legs",
        icon: "🦵",
        name: "뒤뚱 긴다리",
        shortName: "다리",
        color: "#10b981",
        badge: "뒤뚱뒤뚱 걸음!",
        desc: "양쪽 다리가 번갈아 성큼성큼 뒤뚱뒤뚱 달려요! 보도·잔디에서도 강함!",
        speedMult: 1.00,
        stability: 0.72,
        wobbleAmp: 0.62,
        wobbleFreq: 6.2,
        lateralWiggle: 0.34,
        strideAmp: 0.54,
        hopHeight: 0.24,
        hopFreq: 3.1,
        spinStyle: "stride",
        offroadResist: 0.16,
        tumbleChancePerSec: 0.048,
        chaosSurgeChance: 0.04,
        statBars: { speed: 78, stability: 70, funny: 86 },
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
        wobbleAmp: 0.40,
        wobbleFreq: 9.0,
        lateralWiggle: 0.22,
        strideAmp: 0.36,
        hopHeight: 0.16,
        hopFreq: 4.5,
        spinStyle: "stride",
        offroadResist: 0.20,
        tumbleChancePerSec: 0.028,
        chaosSurgeChance: 0.03,
        statBars: { speed: 84, stability: 82, funny: 74 },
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
        wobbleAmp: 0.52,
        wobbleFreq: 5.0,
        lateralWiggle: 0.28,
        strideAmp: 0.16,
        hopHeight: 1.48,
        hopFreq: 2.6,
        spinStyle: "bounce",
        offroadResist: 0.14,
        tumbleChancePerSec: 0.052,
        chaosSurgeChance: 0.06,
        statBars: { speed: 82, stability: 65, funny: 92 },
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
        wobbleAmp: 0.36,
        wobbleFreq: 6.8,
        lateralWiggle: 0.20,
        strideAmp: 0.18,
        hopHeight: 0.22,
        hopFreq: 3.6,
        spinStyle: "clunk",
        offroadResist: 0.15,
        tumbleChancePerSec: 0.032,
        chaosSurgeChance: 0.04,
        statBars: { speed: 86, stability: 80, funny: 66 },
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
        wobbleAmp: 0.48,
        wobbleFreq: 5.4,
        lateralWiggle: 0.24,
        strideAmp: 0.30,
        hopHeight: 0.34,
        hopFreq: 3.4,
        spinStyle: "clunk",
        offroadResist: 0.14,
        tumbleChancePerSec: 0.036,
        chaosSurgeChance: 0.06,
        statBars: { speed: 74, stability: 82, funny: 80 },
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
        wobbleAmp: 0.72,
        wobbleFreq: 5.8,
        lateralWiggle: 0.40,
        strideAmp: 0.38,
        hopHeight: 0.44,
        hopFreq: 3.2,
        spinStyle: "clunk",
        offroadResist: 0.10,
        tumbleChancePerSec: 0.062,
        chaosSurgeChance: 0.10,
        statBars: { speed: 70, stability: 58, funny: 94 },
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
        wobbleAmp: 0.92,
        wobbleFreq: 7.4,
        lateralWiggle: 0.52,
        strideAmp: 0.46,
        hopHeight: 0.54,
        hopFreq: 3.8,
        spinStyle: "chaos",
        offroadResist: 0.10,
        tumbleChancePerSec: 0.080,
        chaosSurgeChance: 0.18,
        statBars: { speed: 68, stability: 48, funny: 100 },
      },
    },

    drawingQuality: {
      enabled: true,
      maxSpeedBonus: 0.06,
      maxStabilityBonus: 0.08,
      minStrokeLengthPx: 38,
    },

    // ===== 2. 뒤뚱 물리 전역 배율 =====
    wobble: {
      globalScale: 1.0,
      chaosSurgeAddSpeed: 15.0,
      chaosSurgeDurSec: 1.2,
      chaosSurgeCooldownSec: 6.0,
    },

    // ===== 3. ★ 자동전진 · 조향 · 드리프트(선택) · 벽 없는 포용적 코스 이탈 감속 =====
    driving: {
      autoForward: true,
      baseSpeed: 42.0,              // 하노이 호안끼엠 서킷에 맞춘 경쾌한 자동전진 속도
      accelRate: 23.0,
      speedDisplayMult: 3.0,

      steerInterpSpeed: 4.8,
      steerReturnSpeed: 6.8,
      maxTurnRate: 1.58,
      lowSpeedSteerFactor: 1.12,
      highSpeedSteerFactor: 0.76,
      gentleRoadAlign: 0.26,

      // ★ 벽 없는 포용적 코스 (하드 충돌·정지 0% — 코스 이탈 시 부드러운 감속 + 자연 복귀!)
      offroad: {
        hardWallsEnabled: false,       // ★ 벽 충돌 전면 OFF!
        grassSpeedMult: 0.72,          // 코스 밖 보도/잔디: 부드럽게 72% 속도
        farGrassSpeedMult: 0.60,       // 멀리 이탈 시: 60% 속도 (멈춤·크래시 절대 금지!)
        maxRoamOffset: 22.0,           // 도로 중심 기준 부드러운 허용 폭 (건물/호수 직전 소프트 안내!)
        softReturnStartOffset: 13.0,   // 이 거리 이상 벗어나면 길 쪽으로 아주 부드럽게 곡선 안내
        softReturnTurnRate: 1.50,      // 자연 복귀 조향력 (급격한 튕김 ❌)
        offroadWobbleMult: 1.38,       // 이탈 시 살짝 더 뒤뚱거리는 코믹 연출
      },

      drift: {
        enabled: true,
        minSpeedRatio: 0.42,
        turnRateMult: 1.55,
        slipAngleDeg: 28.0,
        speedKeep: 0.93,
        hopVel: 5.2,
        gravity: 25.0,
        chargeRate: 0.72,
        steerBonusCharge: 0.38,
        boostLevels: [
          { level: 1, minGauge: 0.30, addSpeed: 12.0, durationSec: 0.95, color: "#38bdf8", name: "미니 부스트!" },
          { level: 2, minGauge: 0.65, addSpeed: 18.0, durationSec: 1.40, color: "#fb923c", name: "슈퍼 부스트!!" },
          { level: 3, minGauge: 0.95, addSpeed: 24.0, durationSec: 1.90, color: "#f472b6", name: "무지개 부스트!!!" },
        ],
      },

      boostPadAddSpeed: 18.5,
      boostPadDurationSec: 1.20,
      hitInvulnSec: 2.3,
      spinKeepSpeedRatio: 0.50,
      racerBumpRadius: 2.05,
    },

    // ===== 4. ★ 몰입형 체이스 카메라 (눈앞에서 크게 + 앞 커브·아이템 박스 시원하게!) =====
    camera: {
      followDistance: 7.4,          // 기존 8.6 → 7.4 (폰에서 탈것·꼬룡이 또렷하고 크게!)
      height: 3.72,                 // 기존 4.35 → 3.72 (지상에 붙은 몰입감 + 하노이 건물·호수 한눈에!)
      lookAheadDist: 15.0,          // 앞 도로·커브·아이템 박스 충분히 보임
      lookHeight: 2.15,
      fov: 67,                      // 시원한 속도감
      boostDistAdd: 1.25,
      boostFovAdd: 8.5,
      followSmooth: 11.0,
      lookSmooth: 13.5,
      fovSmooth: 7.5,
    },

    // ===== 5. 레이스 · AI · 아이템 박스 =====
    race: {
      laps: 3,
      aiCount: 3,
      countdownSec: 3,
      aiDifficulty: "normal",
      aiDifficulties: {
        easy:   { label: "🐣 쉬움",   speedMult: 0.86, itemUseChance: 0.45, rubberBehind: 0.06, rubberAhead: 0.12, offroadMistake: 0.18 },
        normal: { label: "🐥 보통",   speedMult: 0.95, itemUseChance: 0.72, rubberBehind: 0.09, rubberAhead: 0.09, offroadMistake: 0.10 },
        hard:   { label: "🦖 어려움", speedMult: 1.03, itemUseChance: 0.88, rubberBehind: 0.12, rubberAhead: 0.05, offroadMistake: 0.04 },
      },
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
        pickupRadius: 3.8,
        rollDurationSec: 0.48,
        boxScale: 2.65,             // 폰 화면에서 또렷하게 빛나는 아이템 박스 크기!
      },
    },

    // ===== 6. ★ 하노이 호안끼엠 호수 서킷 (kkoryong_kart OSM 데이터 재활용 · 벽 없는 포용적 코스!) =====
    // 출처: Road layout inspired by © OpenStreetMap contributors (ODbL)
    track: {
      id: "hanoi_hoan_kiem",
      name: "하노이 호안끼엠 호수 서킷",
      subtitle: "벽 없는 포용적 하노이 코스 (3바퀴 · 코스 이탈 시 부드러운 감속)",
      originLat: 21.02855,
      originLon: 105.85235,
      worldScale: 0.56,
      roadWidth: 21.0,              // 넓고 쾌적한 아케이드 도로 폭
      shoulderWidth: 4.2,           // 넓은 하노이 화강암 산책 보도 (벽 없음!)
      samples: 360,
      waypoints: [
        { lat: 21.02735, lon: 105.85405, zone: "딩띠엔황 출발 직선" },
        { lat: 21.02885, lon: 105.85395, zone: "딩띠엔황 호숫가" },
        { lat: 21.03055, lon: 105.85385, zone: "테훅 붉은 다리 앞" },
        { lat: 21.03150, lon: 105.85330, zone: "호안끼엠 북동 코너" },
        { lat: 21.03185, lon: 105.85215, zone: "호수 북쪽 코너" },
        { lat: 21.03165, lon: 105.85105, zone: "동킨응이아툭 분수 광장" },
        { lat: 21.03065, lon: 105.85050, zone: "레타이또 진입" },
        { lat: 21.02930, lon: 105.85082, zone: "레타이또 S자 커브" },
        { lat: 21.02785, lon: 105.85038, zone: "거북탑 전망 직선" },
        { lat: 21.02645, lon: 105.85060, zone: "남서 코너 진입" },
        { lat: 21.02548, lon: 105.85118, zone: "항카이 남서 커브" },
        { lat: 21.02528, lon: 105.85245, zone: "항카이 남쪽 직선" },
        { lat: 21.02555, lon: 105.85368, zone: "남동 최종 코너" },
        { lat: 21.02635, lon: 105.85410, zone: "피니시 직선 스퍼트!" },
      ],
      lakePolygon: [
        { lat: 21.03110, lon: 105.85215 },
        { lat: 21.03090, lon: 105.85320 },
        { lat: 21.02980, lon: 105.85340 },
        { lat: 21.02820, lon: 105.85345 },
        { lat: 21.02640, lon: 105.85330 },
        { lat: 21.02590, lon: 105.85220 },
        { lat: 21.02635, lon: 105.85115 },
        { lat: 21.02820, lon: 105.85110 },
        { lat: 21.03010, lon: 105.85120 },
      ],
      landmarks: [
        { id: "thap_rua",   type: "turtle_tower", name: "Tháp Rùa (거북탑)",          lat: 21.02780, lon: 105.85225 },
        { id: "ngoc_son",   type: "ngoc_son",     name: "Đền Ngọc Sơn & Cầu Thê Húc", lat: 21.03055, lon: 105.85280 },
        { id: "thap_but",   type: "pen_tower",    name: "Tháp Bút (붓탑)",             lat: 21.03060, lon: 105.85345 },
        { id: "fountain",   type: "fountain",     name: "Đông Kinh Nghĩa Thục 분수",   lat: 21.03225, lon: 105.85045 },
        { id: "ly_thai_to", type: "monument",     name: "리타이또 공원 정자",            lat: 21.02855, lon: 105.85510 },
      ],
      boostPads: [
        { t: 0.08, lateral: 0.0 },
        { t: 0.27, lateral: -0.20 },
        { t: 0.48, lateral: 0.16 },
        { t: 0.69, lateral: 0.0 },
        { t: 0.87, lateral: -0.14 },
      ],
      itemBoxRowsT: [0.13, 0.30, 0.45, 0.61, 0.77, 0.92],
    },

    // ===== 7. ★ 꼬룡이 4형제 캐릭터 (kkoryong_survival 에셋 복사 재활용!) =====
    racers: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        title: "장난꾸러기 불꼬룡",
        icon: "💚",
        chassisColor: "#22c55e",
        trimColor: "#f97316",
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
        trimColor: "#38bdf8",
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
        trimColor: "#84cc16",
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
        trimColor: "#facc15",
        strokeColor: "#db2777",
        imagePath: "assets/kkoryong/ttungryong.png",
        backImagePath: "assets/kkoryong/ttungryong_back.png",
        sideImagePath: "assets/kkoryong/ttungryong_side.png",
      },
    ],

    // ===== 8. ★ 아이템(핵) 데이터 풀 (kkoryong_kart 재활용) =====
    items: [
      {
        id: "rocket_boost", name: "로켓 부스트", icon: "🚀", category: "boost", targetRole: "self",
        effectType: "speed_boost", effectValue: 20.0, durationSec: 2.0, weight: 20, enabled: true,
        color: "#f97316", desc: "로켓 불꽃으로 순간 폭발 가속!", params: { flameColor: "#fb923c" },
      },
      {
        id: "bubble_shield", name: "비눗방울 쉴드", icon: "🫧", category: "defense", targetRole: "self",
        effectType: "shield", effectValue: 1, durationSec: 8.0, weight: 16, enabled: true,
        color: "#38bdf8", desc: "방해·공격 1회를 완벽 방어!", params: { bubbleColor: "#7dd3fc" },
      },
      {
        id: "fruit_bomb", name: "과일 폭탄", icon: "🍉", category: "attack", targetRole: "front",
        effectType: "projectile_straight", effectValue: 1.05, durationSec: 4.2, weight: 15, enabled: true,
        color: "#22c55e", desc: "앞으로 직선 발사! 맞으면 우당탕!", params: { speed: 78, radius: 2.5, color: "#16a34a" },
      },
      {
        id: "homing_ember", name: "유도 불씨", icon: "🔥", category: "attack", targetRole: "front",
        effectType: "projectile_homing", effectValue: 1.10, durationSec: 6.0, weight: 15, enabled: true,
        color: "#ef4444", desc: "앞 라이벌을 추적해 톡! 명중!", params: { speed: 70, turnRate: 6.2, radius: 2.5, color: "#f97316" },
      },
      {
        id: "coconut_sniper", name: "코코넛 저격(1등)", icon: "🥥", category: "attack", targetRole: "front",
        effectType: "projectile_homing", effectValue: 1.25, durationSec: 8.0, weight: 10, enabled: true,
        color: "#a16207", desc: "현재 1등 라이벌만 쫓아가 저격!", params: { speed: 84, turnRate: 8.0, radius: 2.7, targetRank: 1, color: "#92400e" },
      },
      {
        id: "storm_lightning", name: "먹구름 번개", icon: "⛈️", category: "attack", targetRole: "front",
        effectType: "global_slow", effectValue: 0.66, durationSec: 2.3, weight: 10, enabled: true,
        color: "#6366f1", desc: "앞쪽 라이벌들 머리 위에 찌릿 감속!", params: { aheadOnly: true, stunSec: 0.55 },
      },
      {
        id: "sticky_mud", name: "끈끈이 진흙", icon: "🟤", category: "disrupt", targetRole: "front",
        effectType: "throw_slow_zone", effectValue: 0.60, durationSec: 16.0, weight: 13, enabled: true,
        color: "#92400e", desc: "앞차 쪽으로 진흙 투척! 밟으면 느려짐!", params: { throwSpeed: 72, throwRangeSec: 0.40, radius: 4.6, slowDurationSec: 2.1, color: "#78350f" },
      },
      {
        id: "durian_trap", name: "두리안 함정", icon: "🌵", category: "disrupt", targetRole: "rear",
        effectType: "drop_hazard", effectValue: 1.10, durationSec: 20.0, weight: 14, enabled: true,
        color: "#84cc16", desc: "뒤에 가시 두리안 투하! 밟으면 우당탕!", params: { radius: 2.4, color: "#a3e635" },
      },
      {
        id: "scooter_swarm", name: "스쿠터 떼", icon: "🛵", category: "disrupt", targetRole: "rear",
        effectType: "drop_hazard_row", effectValue: 1.0, durationSec: 15.0, weight: 11, enabled: true,
        color: "#f59e0b", desc: "뒤에 미니 스쿠터 3대 편대 배치!", params: { count: 3, spread: 4.8, radius: 2.1, color: "#f59e0b" },
      },
    ],
  };
})();
