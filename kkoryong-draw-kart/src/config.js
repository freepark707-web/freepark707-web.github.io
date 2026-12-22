(() => {
  "use strict";

  /**
   * ✏️🏎️ 꼬룡이 그림레이스 (Kkoryong Draw Kart) — V3 마스터 Config (조작 튜닝 + 프리미엄 그래픽)
   * - 재활용 출처 (원본 수정 0건):
   *   1) 조향 시스템(입력 보간·비선형 커브·maxTurnRate·드리프트 급커브) & 하노이 호안끼엠 OSM 코스: kkoryong_kart
   *   2) 아이템 데이터 풀 · AI 레이스 로직: kkoryong_kart
   *   3) 그림 그리기 · 모양 분류: kkoryong_draw_race
   *   4) 꼬룡이 4형제 오리지널 캐릭터 & 조명 톤 참고: kkoryong_survival
   * - ★ 모든 조작·속도·넘어짐/복귀·조향·그래픽·조명·그림자·저사양 토글 수치를 Config로 노출!
   */
  window.DRAW_KART_CONFIG = {
    version: "3.0.0-premium-tuning",
    storageKey: "kkoryong_draw_kart_v2",

    // ===== 0. ★ 배경 / 환경 설정 (하노이 호안끼엠 프리미엄 3D 환경 · 벽 없는 포용적 코스 100% 유지!) =====
    environment: {
      preset: "hanoi_hoan_kiem",    // "hanoi_hoan_kiem" (하노이 호안끼엠 · 기본) | "meadow_rainbow" (초원 공원)
      osmAttribution: "Road layout inspired by © OpenStreetMap contributors (ODbL)",
      showOsmBadge: true,           // OSM 출처 표기 배지 표시 ON/OFF
      landmarksEnabled: true,       // 거북탑·응옥선 사당·테훅 붉은 다리·붓탑·분수·리타이또 정자
      buildingsEnabled: true,       // 하노이 구시가지 콜로니얼 3D 건물 + 스카이라인 타워 (코스 밖 여유 배치)
      lakeEnabled: true,            // 호안끼엠 에메랄드 호수 + 화강암 제방 + 백조 보트 + 연꽃
      treesEnabled: true,           // 호숫가 수양버들 & 가로수
      buildingOffsetFromRoad: 24.5, // 건물 이격 거리 (벽 없는 포용 코스: 이탈해도 건물과 부딪히지 않게 넉넉히!)
    },

    // ===== 0-A. ★ 프리미엄 그래픽 · 조명 · 그림자 · 저사양 토글 Config =====
    graphics: {
      detailLevel: "high",          // "high" (프리미엄 기본) | "medium" | "low" (저사양)
      lowSpecMode: false,           // 저사양 폰 토글 (true 시 그림자 OFF · 프롭 경량화 · DPR 1.25 제한)
      lightingPreset: "hanoi_golden", // "hanoi_golden" (따뜻한 오후 햇살) | "hanoi_sunset" (노을빛) | "sunny_bright" (상쾌한 아침)
      lightingPresets: {
        hanoi_golden: {
          label: "☀️ 하노이 오후 햇살",
          toneMappingExposure: 1.08,
          sunColor: "#fff1d6",
          sunIntensity: 1.32,
          sunOffset: { x: 46, y: 78, z: 36 },
          hemiSkyColor: "#d8f0ff",
          hemiGroundColor: "#4f6d4a",
          hemiIntensity: 0.78,
          rimColor: "#7dd3fc",
          rimIntensity: 0.36,
          fogColor: "#cfe8ff",
          fogNear: 155,
          fogFar: 510,
          skyTop: "#0284c7",
          skyMid: "#38bdf8",
          skyHorizon: "#fef3c7",
          skyGlow: "#fde68a",
          sunDiscColor: "#fef08a",
        },
        hanoi_sunset: {
          label: "🌅 호안끼엠 황금 노을",
          toneMappingExposure: 1.06,
          sunColor: "#fdba74",
          sunIntensity: 1.38,
          sunOffset: { x: 64, y: 46, z: -28 },
          hemiSkyColor: "#fed7aa",
          hemiGroundColor: "#4c3f57",
          hemiIntensity: 0.72,
          rimColor: "#c084fc",
          rimIntensity: 0.42,
          fogColor: "#fde6c4",
          fogNear: 145,
          fogFar: 480,
          skyTop: "#1d4ed8",
          skyMid: "#f97316",
          skyHorizon: "#fde68a",
          skyGlow: "#fef08a",
          sunDiscColor: "#fed7aa",
        },
        sunny_bright: {
          label: "🌤️ 상쾌한 아침",
          toneMappingExposure: 1.06,
          sunColor: "#ffffff",
          sunIntensity: 1.22,
          sunOffset: { x: 38, y: 86, z: 42 },
          hemiSkyColor: "#e0f2fe",
          hemiGroundColor: "#4ade80",
          hemiIntensity: 0.85,
          rimColor: "#bae6fd",
          rimIntensity: 0.32,
          fogColor: "#dbeafe",
          fogNear: 170,
          fogFar: 540,
          skyTop: "#0369a1",
          skyMid: "#38bdf8",
          skyHorizon: "#e0f2fe",
          skyGlow: "#fef9c3",
          sunDiscColor: "#fef9c3",
        },
      },
      shadowsEnabled: true,         // 실시간 소프트 그림자 ON/OFF (저사양 모드 시 자동 OFF)
      shadowMapSize: 1024,          // 그림자 맵 해상도 (512 / 1024 / 2048)
      shadowFrustumHalf: 54,        // 플레이어 추적 그림자 반경
      roadsidePropsEnabled: true,   // 빈티지 가로등·벤치·카페 파라솔·꽃화단·울타리·코너 안내 표지
      lanternGarlandsEnabled: true, // 주요 광장·출발선 위 베트남 축제 등불 줄
      flamboyantTreesEnabled: true, // 하노이 호숫가 붉은 화염수(Phượng Vĩ) & 황금 꽃나무
      shopSignsEnabled: true,       // 구시가지 베트남 문화 간판 (PHỞ · CÀ PHÊ · BÁNH MÌ · TRÀ CHANH)
      skylineRingEnabled: true,     // 원경 산맥 & 하노이 스카이라인 실루엣 (빈 지평선 제거!)
      floatingBalloonsEnabled: true,// 출발/광장 상공 축제 열기구·풍선
      animatedClouds: true,         // 하늘 입체 구름 천천히 이동
      dustParticlesEnabled: true,   // 낙상 바운스·드리프트 먼지 파티클 풀
      maxDprHigh: 2.0,
      maxDprLow: 1.25,
    },

    // ===== 0-B. ★ 꼬룡이 라이더(앞을 보고 운전!) · 고퀄리티 3D 레이싱 카트 마감 Config =====
    vehicle: {
      defaultRacerId: "kkoryong",   // 기본 선택 캐릭터 ("kkoryong" | "gwiryeong" | "naryong" | "ttungryong")
      riderViewMode: "forward_driver", // "forward_driver" (앞 보고 운전하는 뒷모습 + 3D 시그니처 파츠 + 코너 측면 전환!) | "cute_face" | "back"
      overallScale: 1.08,           // 탈것 + 캐릭터 전체 스케일
      drawnPartScale: 1.26,         // 그린 바퀴/다리/스프링 3D 크기
      wheelTrackWidth: 1.54,        // 좌/우 차축 폭
      seatOffsetX: 0.0,
      seatOffsetY: 1.46,            // 레이싱 버킷 시트 속에 착! 앉은 자연스러운 높이
      seatOffsetZ: -0.02,
      driverScale: 2.92,            // 탑승 꼬룡이 크기 (전방 도로를 가리지 않으면서 4형제 개성 또렷!)
      driverOutlineEnabled: false,  // 100% 불투명 원본 캐릭터 단독 렌더 (검은 겹침·반투명 비침 0%!)
      driverOutlineScale: 1.04,
      driverOutlineOpacity: 1.0,
      signatureBackParts: true,     // ★ 앞 보고 운전하는 뒷모습에서 4형제 식별 3D 파츠
      handlebarsEnabled: true,      // 앞쪽 레이싱 스티어링 휠 + 대시보드 표시
      leanEnabled: true,            // 코너/뒤뚱 시 꼬룡이 몸 기울임
      maxLeanDeg: 22.0,
      // ★ [수정 1] 바퀴 접지 & 바운스 상한 Config (바퀴가 절대 도로 바닥을 뚫지 못하게!)
      suspension: {
        groundY: 0.04,              // 도로 위 바퀴 접지 최소 높이
        bounceScale: 0.92,          // 바운스/통통 세기 배율 (스프링/네모/세모 차이를 또렷하게!)
        maxBounceHeight: 1.85,      // 바운스·점프 높이 상한 (스프링 하이점프 허용 + 바닥 뚫림 0%!)
        maxRollDeg: 32.0,           // 주행 중 차체 좌우 뒤뚱(롤) 최대 각도 (발·다리 뒤뚱 또렷!)
        maxPitchDeg: 14.0,          // 주행 중 차체 앞뒤 끄덕(피치) 최대 각도
      },
      // ★ 카트 재질·마감 정돈 (마리오카트급 입체 토이 레이싱 카트 + 둥글고 부드러운 3D 튜브 바퀴!)
      finish: {
        chassisRoughness: 0.24,     // 광택감 있는 프리미엄 레이싱 도장
        chassisMetalness: 0.14,
        partRoughness: 0.22,        // 그린 3D 튜브 바퀴/다리 부드러운 광택
        partMetalness: 0.14,
        partTubeRadius: 0.20,       // 3D 튜브 굵기
        strokeSmoothingPasses: 2,   // Chaikin 곡선 다듬기 횟수
        glossyHubcaps: true,        // 중앙 메탈릭 허브캡 + 스포크 링
        headlightsEnabled: true,    // 앞범퍼 동글 헤드라이트 + 후면 LED 브레이크등
        spoilerEnabled: true,       // 다층 레이싱 리어 윙 + 엔드플레이트
      },
    },

    // ===== 0-C. ★ 이유 있는 코믹 낙상 (랜덤 낙상 0% · 아이템 피격 / 강충돌 / 무리한 급커브 시에만!) =====
    // ★ Forgiving 원칙: 떨어져도 게임오버 ❌, 웃긴 순간을 천천히 즐긴 뒤 스스로 기어올라 계속 레이스 ✅!
    comedy: {
      enabled: true,
      randomFallEnabled: false,     // ★ 이유 없는 평지 랜덤 낙상 전면 OFF! (반드시 명확한 원인이 있을 때만!)
      oversteerFallHoldSec: 1.25,   // 불안정 탈것(stability<0.65)으로 이탈+풀조향 지속 시 낙상 임계시간
      flipAngleThresholdDeg: 48.0,  // 실제 극한 뒤집힘 각도
      bigCollisionThreshold: 1.0,   // 아이템 적중·고속 라이벌 강충돌 시 낙상 발동 민감도
      rivalCrashRelSpeed: 13.5,     // 라이벌과 이 속도차 이상으로 세게 박으면 쿵! 데굴
      ragdollExaggeration: 1.45,    // ★ 래그돌 과장 정도 (포물선 높이·회전·스쿼시·별 크기·탈것 기울임 배율!)
      ragdollStrength: 1.16,
      ragdollThrowSpeed: 6.2,
      ragdollUpVel: 10.6,
      ragdollGravity: 15.2,
      ragdollBounce: 0.56,
      fallDurationSec: 1.65,        // ★ 넘어짐·데굴 지속시간 (눈에 또렷이 읽힘!)
      climbBackDurationSec: 1.15,   // ★ 기어올라 "벌떡!" 복귀 지속시간
      keepSpeedRatio: 0.44,
      climbSpeedRatio: 0.74,
      cooldownSec: 5.5,
      dizzyStarsEnabled: true,
      dizzyDurationSec: 2.1,
      panicWobbleEnabled: true,
      panicAngleRatio: 0.68,
      soundsEnabled: true,
      fallCallouts: ["어어어~ 우당탕! 💫", "에구구~ 데굴데굴! 😵", "앗! 꽈당~ 통통! 🤪"],
      panicCallouts: ["어어어~ 너무 꺾었다! 기우뚱! 💦", "위태위태~ 중심 잡아! 🌀"],
      recoverCallouts: ["영차! 벌떡! 다시 탑승! 뿅! ✨", "벌떡! 계속 달려! 💪", "으쌰으쌰 올라탔다! 뿅! 🎈"],
      // ★ [수정 3] 카트끼리 부딪치면 둘 다 넘어졌다 벌떡! (짧고 웃긴 개그 충돌 Config)
      kartCollision: {
        enabled: true,
        minImpactSpeed: 4.5,        // 충돌 넘어짐 판정 세기 (이 속도 이상 부딪치면 둘 다 우당탕!)
        bumpRadiusMult: 1.08,       // 카트 충돌 감지 반경 배율
        knockbackDist: 2.35,        // 부딪칠 때 양쪽 튕김(넉백) 거리
        knockbackVel: 8.5,          // 튕겨나가는 넉백 초기 속도
        knockbackSpeedMult: 0.62,   // 충돌 직후 감속 비율
        downDurationSec: 0.85,      // 카트 충돌 전용 짧고 웃긴 다운 시간
        climbDurationSec: 0.62,     // 충돌 후 빠른 "벌떡!" 자동 복귀 시간
        pairCooldownSec: 4.2,       // 같은 카트끼리 연속 넘어짐 방지 쿨타임
        startGraceSec: 1.6,         // 출발 직후 2x2 밀착 그리드 보호 시간
        callouts: ["💥 꽈당! 둘 다 우당탕! 🤪", "💥 아이쿠! 박치기 데굴! 💫", "💥 부딪쳤다! 같이 벌떡! 😂"],
      },
      // ★ [V10] 충돌·헤롱 복귀 시 가까운 두 라이더 "차 바꿔타기" 개그 Config!
      kartSwap: {
        enabled: true,              // 충돌 시 차 바꿔타기 개그 ON/OFF
        chance: 0.45,               // 발동 확률 (0.0~1.0 — 매번은 아니고 짜릿하게!)
        minImpactSpeed: 8.5,        // 발동 조건: 충돌 세기 임계값 (두 카트 중 최고속도 기준)
        maxProximityDist: 14.0,     // 헤롱(다운) 상태 두 라이더가 서로 가까워야 하는 최대 거리
        cooldownSec: 12.0,          // 연속 발동 방지 쿨다운 (바꾸자마자 또 바꾸기 방지!)
        bannerDurationSec: 2.1,     // "🔄 차 바꿔탐!" 연출 콜아웃 지속 시간
        swapFxDurationSec: 1.6,     // 바꿔탄 직후 카트 반짝임 + HUD 배지 강조 시간
        includePlayer: true,        // 플레이어 포함 여부 (true: 나도 갑자기 뒤뚱차로 바뀔 수 있음!)
        preferDifferentShape: true, // 서로 다른 모양일 때 발동 (핸들링 대반전 체감 극대화!)
        callouts: [
          "🔄 아이쿠! 차 바꿔탔다!! {oldIcon}→{newIcon} 😂",
          "🔄 어?! 내 차가 아닌데?! {oldIcon}→{newIcon} 🤪",
          "🔄 앗! 헷갈려서 차 바꿔탐!! {oldIcon}→{newIcon} 💫",
        ],
      },
    },

    // ===== 1. ★ 모양별 움직임 프로필 (속도 · 좌우뒤뚱 · 상하바운스 · 안정성/핸들링 100% Config 노출!) =====
    // - 각 모양이 체감되게 확연히 다르고, 저마다 장단점(스피드 vs 충돌저항 vs 드리프트 vs 오프로드 vs 점프가속) 보유!
    shapeMotion: {
      globalSpeedScale: 1.0,        // 모양별 속도 차이 전역 배율
      globalWaddleScale: 1.0,       // 모양별 좌우 뒤뚱(롤+횡이동) 전역 배율
      globalBounceScale: 1.0,       // 모양별 상하 바운스 전역 배율
      globalJitterScale: 1.0,       // 모양별 핸들링 떨림/까다로움 전역 배율
    },
    shapes: {
      wheel: {
        id: "wheel",
        icon: "🛞",
        name: "동그라미 바퀴",
        shortName: "동그라미",
        color: "#0ea5e9",
        badge: "매끈·최고속 정석!",
        perkLabel: "⚡ 최고속 + 비단 주행 (단점: 잔디 약함)",
        desc: "흔들림 없이 비단처럼 매끄럽게 쌩쌩 구르는 정석 스피드 바퀴!",
        bouncePattern: "smooth",
        speedMult: 1.10,
        accelMult: 1.08,
        speedPulseAmp: 0.00,
        stability: 0.99,
        turnRateMult: 1.02,
        steerJitter: 0.00,
        driftChargeMult: 1.00,
        bumpResist: 0.00,
        wobbleAmp: 0.00,
        waddleAmp: 0.00,
        wobbleFreq: 3.6,
        waddleFreq: 3.6,
        waddleSwayX: 0.00,
        lateralWiggle: 0.00,
        strideAmp: 0.00,
        bounceAmp: 0.00,
        bounceFreq: 0.0,
        hopHeight: 0.00,
        hopFreq: 0.0,
        chassisSquashAmp: 0.00,
        spinStyle: "roll",
        offroadResist: 0.08,
        tumbleChancePerSec: 0.008,
        chaosSurgeChance: 0.00,
        statBars: { speed: 100, stability: 100, funny: 8, bounce: 0 },
      },
      square: {
        id: "square",
        icon: "🔲",
        name: "네모 탱크바퀴",
        shortName: "네모",
        color: "#ec4899",
        badge: "덜컹덜컹 묵직 탱크!",
        perkLabel: "🛡️ 충돌 넉백 45% 저항 + 잔디 강함",
        desc: "각진 모서리가 덜컹! 덜컹! 4박자로 튀며 둔탁하지만 충돌에 강한 탱크!",
        bouncePattern: "square_clunk",
        speedMult: 0.96,
        accelMult: 1.15,
        speedPulseAmp: 0.14,
        stability: 0.80,
        turnRateMult: 0.86,
        steerJitter: 0.12,
        driftChargeMult: 1.10,
        bumpResist: 0.45,
        wobbleAmp: 0.48,
        waddleAmp: 0.46,
        wobbleFreq: 5.8,
        waddleFreq: 5.8,
        waddleSwayX: 0.14,
        lateralWiggle: 0.16,
        strideAmp: 0.62,
        bounceAmp: 0.72,
        bounceFreq: 4.4,
        hopHeight: 0.72,
        hopFreq: 4.4,
        chassisSquashAmp: 0.16,
        spinStyle: "square_clunk",
        offroadResist: 0.22,
        tumbleChancePerSec: 0.028,
        chaosSurgeChance: 0.05,
        statBars: { speed: 70, stability: 78, funny: 74, bounce: 76 },
      },
      triangle: {
        id: "triangle",
        icon: "△",
        name: "세모 톡톡바퀴",
        shortName: "세모",
        color: "#f59e0b",
        badge: "불규칙 톡톡 + 급커브!",
        perkLabel: "🔥 드리프트 1.48배 + 날카로운 코너",
        desc: "삼각 모서리가 불규칙하게 톡! 쿵-탁! 튀어 핸들링은 까다롭지만 드리프트 최강!",
        bouncePattern: "triangle_jitter",
        speedMult: 0.97,
        accelMult: 1.06,
        speedPulseAmp: 0.18,
        stability: 0.56,
        turnRateMult: 1.18,
        steerJitter: 0.42,
        driftChargeMult: 1.48,
        bumpResist: 0.10,
        wobbleAmp: 0.88,
        waddleAmp: 0.86,
        wobbleFreq: 6.4,
        waddleFreq: 6.4,
        waddleSwayX: 0.30,
        lateralWiggle: 0.46,
        strideAmp: 0.74,
        bounceAmp: 0.86,
        bounceFreq: 3.7,
        hopHeight: 0.86,
        hopFreq: 3.7,
        chassisSquashAmp: 0.18,
        spinStyle: "triangle_clunk",
        offroadResist: 0.12,
        tumbleChancePerSec: 0.048,
        chaosSurgeChance: 0.09,
        statBars: { speed: 74, stability: 46, funny: 90, bounce: 84 },
      },
      legs: {
        id: "legs",
        icon: "🦵",
        name: "뒤뚱 발·다리",
        shortName: "발·다리",
        color: "#10b981",
        badge: "좌우 뒤뚱폭소 워킹!",
        perkLabel: "🌿 오프로드 최강 + 민첩 스텝 코너",
        desc: "양쪽 발이 번갈아 성큼성큼! 좌우로 엄청 뒤뚱뒤뚱 걸어가는 제일 웃긴 탈것!",
        bouncePattern: "waddle_step",
        speedMult: 1.02,
        accelMult: 1.10,
        speedPulseAmp: 0.09,
        stability: 0.68,
        turnRateMult: 1.14,
        steerJitter: 0.24,
        driftChargeMult: 1.15,
        bumpResist: 0.12,
        wobbleAmp: 1.38,
        waddleAmp: 1.38,
        wobbleFreq: 6.0,
        waddleFreq: 6.0,
        waddleSwayX: 0.72,
        lateralWiggle: 0.48,
        strideAmp: 0.96,
        bounceAmp: 0.44,
        bounceFreq: 6.0,
        hopHeight: 0.44,
        hopFreq: 6.0,
        chassisSquashAmp: 0.10,
        spinStyle: "stride",
        offroadResist: 0.26,
        tumbleChancePerSec: 0.036,
        chaosSurgeChance: 0.05,
        statBars: { speed: 82, stability: 64, funny: 100, bounce: 52 },
      },
      spring: {
        id: "spring",
        icon: "🌀",
        name: "통통 스프링",
        shortName: "스프링",
        color: "#a855f7",
        badge: "통! 통! 하이점프!",
        perkLabel: "🚀 착지 탄성 가속 + 잔디 점프 돌파",
        desc: "통! 통! 위아래로 높게 튀어오르며 착지할 때마다 뿅! 치고 나가는 점프 탈것!",
        bouncePattern: "spring_boing",
        speedMult: 1.03,
        accelMult: 1.08,
        speedPulseAmp: 0.16,
        stability: 0.66,
        turnRateMult: 1.04,
        steerJitter: 0.18,
        driftChargeMult: 1.24,
        bumpResist: 0.18,
        wobbleAmp: 0.44,
        waddleAmp: 0.42,
        wobbleFreq: 4.5,
        waddleFreq: 4.5,
        waddleSwayX: 0.16,
        lateralWiggle: 0.20,
        strideAmp: 0.42,
        bounceAmp: 1.65,
        bounceFreq: 2.35,
        hopHeight: 1.65,
        hopFreq: 2.35,
        chassisSquashAmp: 0.30,
        spinStyle: "bounce",
        offroadResist: 0.20,
        tumbleChancePerSec: 0.040,
        chaosSurgeChance: 0.07,
        statBars: { speed: 85, stability: 62, funny: 92, bounce: 100 },
      },
      spider: {
        id: "spider",
        icon: "🕷️",
        name: "타다닥 다발다리",
        shortName: "6발",
        color: "#14b8a6",
        badge: "타다닥 고속 보행!",
        perkLabel: "🌿 오프로드 최강 + 빠른 안정 스텝",
        desc: "여러 발이 타다닥 빠르게 좌우로 뒤뚱이며 코스 이탈에도 흔들림 없이 질주!",
        bouncePattern: "waddle_step",
        speedMult: 1.03,
        accelMult: 1.12,
        speedPulseAmp: 0.05,
        stability: 0.84,
        turnRateMult: 1.12,
        steerJitter: 0.10,
        driftChargeMult: 1.12,
        bumpResist: 0.20,
        wobbleAmp: 0.84,
        waddleAmp: 0.84,
        wobbleFreq: 9.6,
        waddleFreq: 9.6,
        waddleSwayX: 0.38,
        lateralWiggle: 0.24,
        strideAmp: 0.64,
        bounceAmp: 0.28,
        bounceFreq: 9.6,
        hopHeight: 0.28,
        hopFreq: 9.6,
        chassisSquashAmp: 0.08,
        spinStyle: "stride",
        offroadResist: 0.26,
        tumbleChancePerSec: 0.022,
        chaosSurgeChance: 0.03,
        statBars: { speed: 84, stability: 82, funny: 84, bounce: 36 },
      },
      star: {
        id: "star",
        icon: "⭐",
        name: "톱니 별바퀴",
        shortName: "별바퀴",
        color: "#eab308",
        badge: "코너 착! 톱니 그립!",
        perkLabel: "🏁 최고 코너링 + 드리프트 1.30배",
        desc: "5개 별 톱니가 도로를 착착 잡으며 경쾌하게 톡톡 튀는 코너 마스터!",
        bouncePattern: "star_grip",
        speedMult: 1.04,
        accelMult: 1.08,
        speedPulseAmp: 0.06,
        stability: 0.82,
        turnRateMult: 1.22,
        steerJitter: 0.14,
        driftChargeMult: 1.30,
        bumpResist: 0.16,
        wobbleAmp: 0.38,
        waddleAmp: 0.36,
        wobbleFreq: 7.2,
        waddleFreq: 7.2,
        waddleSwayX: 0.12,
        lateralWiggle: 0.16,
        strideAmp: 0.28,
        bounceAmp: 0.36,
        bounceFreq: 5.5,
        hopHeight: 0.36,
        hopFreq: 5.5,
        chassisSquashAmp: 0.10,
        spinStyle: "square_clunk",
        offroadResist: 0.18,
        tumbleChancePerSec: 0.026,
        chaosSurgeChance: 0.04,
        statBars: { speed: 88, stability: 82, funny: 64, bounce: 46 },
      },
      chaos: {
        id: "chaos",
        icon: "💥",
        name: "엉뚱 카오스 탈것",
        shortName: "카오스",
        color: "#f97316",
        badge: "대폭소 뒤뚱 + 럭키 터보!",
        perkLabel: "⚡ 럭키 터보 빈발 + 드리프트 1.40배",
        desc: "제멋대로 뒤뚱덜덜 톡톡 튀다 럭키 터보가 펑펑 터지는 대반전 코믹 탈것!",
        bouncePattern: "chaos_wild",
        speedMult: 0.95,
        accelMult: 1.04,
        speedPulseAmp: 0.20,
        stability: 0.50,
        turnRateMult: 1.15,
        steerJitter: 0.50,
        driftChargeMult: 1.40,
        bumpResist: 0.08,
        wobbleAmp: 1.26,
        waddleAmp: 1.26,
        wobbleFreq: 7.4,
        waddleFreq: 7.4,
        waddleSwayX: 0.52,
        lateralWiggle: 0.56,
        strideAmp: 0.72,
        bounceAmp: 0.94,
        bounceFreq: 4.1,
        hopHeight: 0.94,
        hopFreq: 4.1,
        chassisSquashAmp: 0.22,
        spinStyle: "chaos",
        offroadResist: 0.14,
        tumbleChancePerSec: 0.060,
        chaosSurgeChance: 0.20,
        statBars: { speed: 70, stability: 42, funny: 100, bounce: 88 },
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
      chaosSurgeAddSpeed: 10.0,
      chaosSurgeDurSec: 1.35,
      chaosSurgeCooldownSec: 6.0,
    },

    // ===== 3. ★ 6세+ 친화 속도 · kkoryong_kart 정밀 조향 · 선택 드리프트 · 벽 없는 포용 코스 =====
    driving: {
      autoForward: true,
      maxSpeed: 28.0,               // ★ 최고속도 (기존 42 → 28: 표시 ~56~66km/h, 6세+ 조종 가능 + 뒤뚱 잘 보임!)
      baseSpeed: 28.0,              // 하위 호환 alias
      accelRate: 14.5,              // ★ 가속도 (기존 23 → 14.5: 부드럽고 아기자기한 출발 가속!)
      speedDisplayMult: 2.2,        // 내부 속도 → km/h 환산 배율 (28 * 2.2 ≈ 62 km/h)

      // ★ kkoryong_kart에서 다듬은 정밀 조향 시스템 (입력 보간 + 비선형 곡선 + maxTurnRate + 중앙복귀 + 속도별 계수)
      steering: {
        interpSpeed: 4.4,           // 입력 보간 속도 (/s — 순간이동 스냅 없이 또렷하게 반응!)
        returnSpeed: 7.2,           // 중앙 복귀 속도 (/s — 떼면 깔끔하게 직진 복귀)
        steerExponent: 1.28,        // 비선형 조향 곡선 (살짝=미세 차선 보정, 꾹=부드러운 커브)
        maxTurnRate: 1.55,          // 평상 주행 최대 회전 각속도 (rad/s — 저속 28u/s에서 모든 코너 여유 선회!)
        driftMaxTurnRate: 2.35,     // 선택 드리프트 시 급커브 최대 각속도 (rad/s)
        turnRateSmoothing: 7.5,     // 각속도 댐핑 스무딩 (/s — 뚝뚝 끊김 없는 부드러운 곡선)
        lowSpeedSteerFactor: 1.15,  // 저속 조향 계수
        highSpeedSteerFactor: 0.78, // 고속 조향 계수
        straightAssist: 0.14,       // 직진 시 도로 정렬 미세 보조 (조향 입력 중엔 미개입!)
      },

      // 하위 호환 alias
      steerInterpSpeed: 4.4,
      steerReturnSpeed: 7.2,
      maxTurnRate: 1.55,
      lowSpeedSteerFactor: 1.15,
      highSpeedSteerFactor: 0.78,
      gentleRoadAlign: 0.14,

      // ★ 벽 없는 포용적 코스 (하드 충돌·정지 0% — 코스 이탈 시 부드러운 감속 + 자연 복귀!)
      offroad: {
        hardWallsEnabled: false,       // ★ 벽 충돌 전면 OFF!
        grassSpeedMult: 0.74,          // 코스 밖 보도/잔디: 부드럽게 74% 속도
        farGrassSpeedMult: 0.62,       // 멀리 이탈 시: 62% 속도 (멈춤·크래시 절대 금지!)
        maxRoamOffset: 22.5,           // 도로 중심 기준 부드러운 허용 폭 (건물/호수 직전 소프트 안내!)
        softReturnStartOffset: 14.0,   // 이 거리 이상 벗어나면 길 쪽으로 아주 부드럽게 곡선 안내
        softReturnTurnRate: 1.35,      // 자연 복귀 조향력 (급격한 튕김 ❌)
        offroadWobbleMult: 1.35,       // 이탈 시 살짝 더 뒤뚱거리는 코믹 연출
      },

      // ★ [V13] 호안끼엠 호수 풍덩 & 어푸어푸 수영 탈출 페널티 (100% Config 노출!)
      lakeSwim: {
        enabled: true,                 // 호수 빠짐 & 수영 탈출 ON/OFF
        swimSpeedMult: 0.44,           // 물속 수영 속도 배율 (확실한 시간 손해 페널티!)
        swimTurnMult: 1.28,            // 물속 방향 전환 민첩도 (육지로 쉽게 방향 전환!)
        maxLakeRoamOffset: 62.0,       // 호수 쪽 진입 허용 폭 (호수 안으로 실제로 풍덩!)
        autoShoreAssist: 0.58,         // 조향 안 해도 서서히 육지/도로 방향으로 유도 (갇힘 0%)
        maxSwimSec: 5.5,               // 최대 수영 안전시간 (초과 시 자동 해안 추진으로 절대 안 갇힘!)
        waterSinkY: -0.72,             // 카트가 호수 물속에 반쯤 잠기는 깊이
        reenterGraceSec: 1.4,          // 육지 탈출 직후 재입수 방지 보호 시간
        paddleIntervalSec: 0.52,       // 물장구 효과음 & 물보라 주기
        splashCallouts: [
          "💦 풍덩!! 호수에 빠졌다! 어푸어푸 수영해서 나오자! 🏊",
          "🌊 첨벙!! 꼬룡이 수영 타임! 육지로 헤엄쳐! 🏊‍♂️",
          "💦 아이쿠! 호안끼엠 호수 입수! 어푸어푸! 🐢",
        ],
        exitCallouts: [
          "🌊 푸하! 육지 탈출! 물 털고 다시 달려!! 💪",
          "✨ 어푸어푸 탈출 성공! 도로로 복귀!! 🚀",
        ],
      },

      drift: {
        enabled: true,
        minSpeedRatio: 0.38,
        turnRateMult: 1.52,
        driftSteerMult: 1.18,
        slipAngleDeg: 30.0,
        lateralSlide: 0.28,
        speedKeep: 0.92,
        hopVel: 4.8,
        gravity: 22.0,
        chargeRate: 0.72,
        steerBonusCharge: 0.40,
        boostLevels: [
          { level: 1, minGauge: 0.30, addSpeed: 8.5,  durationSec: 1.05, color: "#38bdf8", name: "미니 부스트!" },
          { level: 2, minGauge: 0.65, addSpeed: 12.5, durationSec: 1.50, color: "#fb923c", name: "슈퍼 부스트!!" },
          { level: 3, minGauge: 0.95, addSpeed: 16.5, durationSec: 2.00, color: "#f472b6", name: "무지개 부스트!!!" },
        ],
      },

      boostPadAddSpeed: 12.5,
      boostPadDurationSec: 1.25,
      hitInvulnSec: 2.6,
      spinKeepSpeedRatio: 0.50,
      racerBumpRadius: 2.05,
    },

    // ===== 4. ★ 전방 도로·커브·라이벌 시야 최우선 체이스 카메라 (거리/높이/각도/FOV Config 노출!) =====
    camera: {
      followDistance: 9.2,          // 카트 뒤 거리 (라이벌·앞 도로·커브 한눈에!)
      height: 5.25,                 // 카메라 높이 (꼬룡이 머리 위로 전방 코스가 쭉 펼쳐짐!)
      lookAheadDist: 23.0,          // 전방 주시 거리 (다가오는 커브·아이템 박스·라이벌 미리 파악!)
      lookHeight: 1.55,             // 주시 높이 (마리오카트 황금 구도)
      pitchOffsetDeg: -1.5,         // 카메라 각도(피치) 미세 보정
      fov: 65,                      // 시원한 레이싱 시야각
      driftDistAdd: 0.70,
      driftFovAdd: 3.5,
      boostDistAdd: 1.30,
      boostFovAdd: 7.0,
      followSmooth: 10.5,
      lookSmooth: 13.0,
      fovSmooth: 7.5,
    },

    // ===== 5. 레이스 · 경쟁력 있는 AI (약/중/강 · 최고속도 배율 · 양방향 러버밴딩 Config 노출!) =====
    race: {
      laps: 3,
      aiCount: 3,
      countdownSec: 3,
      aiDifficulty: "normal",       // 기본: 🐥 보통(중) — 잘하면 이기고 실수하면 지는 진짜 레이스!
      aiSpeedGlobalMult: 1.00,      // AI 최고속도 전역 배율 (직접 조절!)
      rubberBandStrength: 1.00,     // 양방향 러버밴딩 전역 강도 (0.0=OFF, 1.0=기본, 1.5=강함)
      aiDifficulties: {
        easy:   { label: "🐣 쉬움(약)", playerSpeedMult: 0.90, speedMult: 0.90, itemUseChance: 0.55, rubberBehind: 0.06, rubberAhead: 0.14, cornerSkill: 0.72, boostPadSeek: 0.35, offroadMistake: 0.07 },
        normal: { label: "🐥 보통(중)", playerSpeedMult: 0.98, speedMult: 1.00, itemUseChance: 0.72, rubberBehind: 0.11, rubberAhead: 0.11, cornerSkill: 0.85, boostPadSeek: 0.58, offroadMistake: 0.025 },
        hard:   { label: "🦖 어려움(강)", playerSpeedMult: 1.05, speedMult: 1.07, itemUseChance: 0.88, rubberBehind: 0.14, rubberAhead: 0.05, cornerSkill: 0.96, boostPadSeek: 0.84, offroadMistake: 0.00 },
      },
      aiShapePool: ["wheel", "legs", "spring", "star", "square", "triangle", "chaos"],
      aiItemUse: {
        enabled: true,
        minIntervalSec: 2.2,
        maxIntervalSec: 4.4,
        globalCooldownSec: 2.8,
      },
      itemBoxes: {
        rowCount: 6,
        boxesPerRow: 3,
        respawnSec: 4.2,
        pickupRadius: 3.9,
        rollDurationSec: 0.48,
        boxScale: 2.65,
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
      roadWidth: 21.0,
      shoulderWidth: 4.4,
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
        effectType: "speed_boost", effectValue: 13.5, durationSec: 2.1, weight: 20, enabled: true,
        color: "#f97316", desc: "로켓 불꽃으로 순간 폭발 가속!", params: { flameColor: "#fb923c" },
      },
      {
        id: "bubble_shield", name: "비눗방울 쉴드", icon: "🫧", category: "defense", targetRole: "self",
        effectType: "shield", effectValue: 1, durationSec: 8.5, weight: 16, enabled: true,
        color: "#38bdf8", desc: "방해·공격 1회를 완벽 방어!", params: { bubbleColor: "#7dd3fc" },
      },
      {
        id: "fruit_bomb", name: "과일 폭탄", icon: "🍉", category: "attack", targetRole: "front",
        effectType: "projectile_straight", effectValue: 1.05, durationSec: 4.5, weight: 15, enabled: true,
        color: "#22c55e", desc: "앞으로 직선 발사! 맞으면 우당탕!", params: { speed: 58, radius: 2.5, color: "#16a34a" },
      },
      {
        id: "homing_ember", name: "유도 불씨", icon: "🔥", category: "attack", targetRole: "front",
        effectType: "projectile_homing", effectValue: 1.10, durationSec: 6.2, weight: 15, enabled: true,
        color: "#ef4444", desc: "앞 라이벌을 추적해 톡! 명중!", params: { speed: 52, turnRate: 6.0, radius: 2.5, color: "#f97316" },
      },
      {
        id: "coconut_sniper", name: "코코넛 저격(1등)", icon: "🥥", category: "attack", targetRole: "front",
        effectType: "projectile_homing", effectValue: 1.25, durationSec: 8.5, weight: 10, enabled: true,
        color: "#a16207", desc: "현재 1등 라이벌만 쫓아가 저격!", params: { speed: 62, turnRate: 7.5, radius: 2.7, targetRank: 1, color: "#92400e" },
      },
      {
        id: "storm_lightning", name: "먹구름 번개", icon: "⛈️", category: "attack", targetRole: "front",
        effectType: "global_slow", effectValue: 0.66, durationSec: 2.3, weight: 10, enabled: true,
        color: "#6366f1", desc: "앞쪽 라이벌들 머리 위에 찌릿 감속!", params: { aheadOnly: true, stunSec: 0.55 },
      },
      {
        id: "sticky_mud", name: "끈끈이 진흙", icon: "🟤", category: "disrupt", targetRole: "front",
        effectType: "throw_slow_zone", effectValue: 0.60, durationSec: 16.0, weight: 13, enabled: true,
        color: "#92400e", desc: "앞차 쪽으로 진흙 투척! 밟으면 느려짐!", params: { throwSpeed: 54, throwRangeSec: 0.42, radius: 4.6, slowDurationSec: 2.1, color: "#78350f" },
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

    // ===== 9. ★ [V15] 트랙 양옆 서바이벌 악당·보스 관객(군중) + 순위별 변덕 반응 + 환호/야유 효과음 =====
    crowd: {
      enabled: true,
      density: 1.0,              // 관객 밀집도 배율 (0.3 ~ 1.8 조절 가능)
      lowSpecDensityMult: 0.42,  // ⚡ 저사양 모드 시 관객 수·효과 자동 절감 배율
      baseClusters: 48,          // 트랙 둘레 관중 무리 수 (양옆 보도 풍성 배치!)
      perClusterMin: 3,          // 무리당 최소 관객 수
      perClusterMax: 4,          // 무리당 최대 관객 수
      baseSize: 2.55,            // 악당 졸개 기본 높이(월드 단위)
      bossRatio: 0.24,           // 관중 중 대형 보스 비율 (무리마다 듬직한 보스 등장!)
      bossSizeMult: 1.58,        // 보스 관객 크기 배율 (졸개보다 우뚝 솟은 존재감!)
      animateRange: 74.0,        // 카메라/플레이어 반경(m) 내 관객만 애니메이션 (모바일 60fps 최적화!)
      bubbleRange: 50.0,         // 말풍선 표시 반경(m)
      maxBubblesHigh: 4,         // ✨ 고화질 동시 말풍선 상한 (풀 재사용)
      maxBubblesLow: 2,          // ⚡ 저사양 동시 말풍선 상한
      bubbleMinSpacing: 7.5,     // 말풍선끼리 겹침 방지 최소 간격(m)
      bubbleRefreshSec: 3.4,     // 같은 순위 유지 시 대사 자연 순환 주기(초)
      moodFlipGraceSec: 1.5,     // 출발 직후 효과음 유예(초)
      moodFlipBoostSec: 1.65,    // 순위 변덕 뒤집힘 순간 과장 연출 시간(초)

      // 🔊 환호 / 야유 효과음 (WebAudio 첫 터치 후 재생 패턴 준수)
      sfxEnabled: true,
      sfxVolume: 0.85,           // 0.0 ~ 1.5
      sfxCooldownSec: 2.8,       // 효과음 연속 스팸 방지 쿨다운(초)

      // 😈 서바이벌 악당 졸개 8종 (꼬룡이 4형제는 레이서라 관객에서 100% 제외!)
      sprites: [
        "assets/crowd/enemy_snow_duck.png",
        "assets/crowd/enemy_sapa_mob.png",
        "assets/crowd/enemy_dalat_mob.png",
        "assets/crowd/enemy_goldmark_mob.png",
        "assets/crowd/enemy_hotungmau_mob.png",
        "assets/crowd/enemy_nhatrang_mob.png",
        "assets/crowd/enemy_hochiminh_mob.png",
        "assets/crowd/enemy_phuquoc_mob.png",
      ],
      // 👑 서바이벌 대형 보스 8종 (관객석 뒷줄에 우뚝 서서 환호/야유 주도!)
      bossSprites: [
        "assets/crowd/boss_dalat.png",
        "assets/crowd/boss_goldmark.png",
        "assets/crowd/boss_hochiminh.png",
        "assets/crowd/boss_hotungmau.png",
        "assets/crowd/boss_nhatrang.png",
        "assets/crowd/boss_phuquoc.png",
        "assets/crowd/boss_sapa.png",
        "assets/crowd/enemy_frost_boss.png",
      ],
      // 원본 픽사 3D 색감 100% 보존
      colorTints: ["#ffffff"],

      // 💬 순위별 변덕 반응 문자열 테이블 (나중 다국어 번역 쉽게 분리! 아이들도 웃는 귀여운 놀림 톤)
      messages: {
        cheer: [
          "너밖에 없어!",
          "역시 최고!",
          "사랑해❤️",
          "우와 멋져!!",
          "1등 가즈아!",
          "최고야!!👏",
        ],
        meh: [
          "음...",
          "그냥 그래",
          "조금만 더~",
          "쏘쏘하네",
          "힘내봐~",
        ],
        boo: [
          "뭐하냐~",
          "집에 가라~",
          "아이고~",
          "거북이냐~🐢",
          "빨리 가라~ㅋㅋ",
        ],
      },
      // 말풍선 테마 색상 (순위 뒤집힘을 한눈에 체감!)
      moodStyles: {
        cheer: { bg: "#fef08a", border: "#ec4899", text: "#831843" },
        meh:   { bg: "#f1f5f9", border: "#64748b", text: "#334155" },
        boo:   { bg: "#e0f2fe", border: "#0284c7", text: "#0c4a6e" },
      },
    },

    // ===== 10. ★ [V17] 카트라이더 벤치마킹 스튜디오급 SFX & BGM 마스터 설정 (Lyria 2 + ElevenLabs SFX v2 100% 자체 생성, 저작권 클린!) =====
    audio: {
      enabled: true,
      masterVolume: 0.90,         // 전체 마스터 볼륨 (0.0 ~ 1.5)
      muted: false,               // 초기 음소거 상태 (스피커 아이콘과 연동)
      maxActiveVoices: 32,        // 전역 동시 재생 보이스 풀 상한 (겹쳐도 절대 안 터짐!)
      limiterEnabled: true,       // WebAudio 소프트 리미터(DynamicsCompressorNode) 활성화
      duckingEnabled: true,       // 팡파레·환호·충돌 시 BGM 자동 덕킹(-4.5dB)으로 SFX 또렷하게!
      categories: {
        crowd: { enabled: true, volume: 0.92 }, // 1) 진짜 관중석 환호("와~") / 코믹 야유
        items: { enabled: true, volume: 0.95 }, // 2) 아이템 획득 + 아이템별 발동음(폭탄·부스터·실드 등)
        crash: { enabled: true, volume: 0.95 }, // 3) 카툰 충돌 쿵+삑! + 차 바꿔타기 스왑음
        lake:  { enabled: true, volume: 0.95 }, // 4) 호수 풍덩 + 어푸어푸 물장구 + 탈출
        drive: {
          enabled: true,
          volume: 0.68,
          engineLoopVolume: 0.34,  // 카트라이더풍 속도 연동 연속 엔진음 볼륨
          driftLoopVolume: 0.42,   // 카트라이더풍 타이어 드리프트 스키드 + 게이지 피치 상승 볼륨
          tickIntervalSec: 0.24,   // 뒤뚱/네모/세모/스프링 개성 리듬음 간격
        },
        race:  { enabled: true, volume: 0.95, overtakeCooldownSec: 1.8, takeFirstCooldownSec: 5.5 }, // 6) 출발·추월·1위 팡파레·결승
        ui:    { enabled: true, volume: 0.78 }, // 7) 아케이드 버튼 톡! · 그리기 완료 띠리링
      },
      // 🎵 카트라이더 스타일 BGM (로비 118 BPM + 레이스 134 BPM + 파이널랩 1.06x 가속! config 토글 on/off)
      bgm: {
        enabled: true,
        volume: 0.38,
        lobbyVolume: 0.32,
        finalLapRate: 1.06,
      },
      // 🎧 자체 생성 스튜디오급 오디오 샘플 매핑 (assets/audio/*.mp3)
      samples: {
        bgm_race: "assets/audio/bgm_race.mp3?v=19",
        bgm_lobby: "assets/audio/bgm_lobby.mp3?v=18",
        engine_kart_loop: "assets/audio/engine_kart_loop.mp3",
        drift_screech_loop: "assets/audio/drift_screech_loop.mp3",
        boost_nitro: "assets/audio/boost_nitro.mp3",
        countdown_beep: "assets/audio/countdown_beep.mp3",
        countdown_go: "assets/audio/countdown_go.mp3",
        overtake_whoosh: "assets/audio/overtake_whoosh.mp3?v=19",
        first_fanfare: "assets/audio/first_fanfare.mp3",
        finish_win: "assets/audio/finish_win.mp3",
        crowd_cheer: "assets/audio/crowd_cheer.mp3",
        crowd_boo: "assets/audio/crowd_boo.mp3?v=19",
        crash_comic: "assets/audio/crash_comic.mp3?v=19",
        kart_swap: "assets/audio/kart_swap.mp3?v=19",
        lake_splash: "assets/audio/lake_splash.mp3",
        lake_swim: "assets/audio/lake_swim.mp3",
        item_box: "assets/audio/item_box.mp3",
        item_bomb: "assets/audio/item_bomb.mp3",
        item_shield: "assets/audio/item_shield.mp3",
        ui_click: "assets/audio/ui_click.mp3",
        draw_done: "assets/audio/draw_done.mp3",
      },
    },
  };
})();
