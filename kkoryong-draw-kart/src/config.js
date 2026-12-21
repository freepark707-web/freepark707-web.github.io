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
    version: "6.0.0-postfx-premium-visuals",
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

    // ===== 0-A. ★ V6 프리미엄 그래픽 · 후처리(Post-FX) · 조명 · 안개 · 통일 팔레트 · 저사양 토글 Config =====
    graphics: {
      detailLevel: "high",          // "high" (풀 Post-FX + 그림자) | "medium" (Bloom+ACES+FXAA, 그림자 512) | "low" (저사양)
      lowSpecMode: false,           // 저사양 폰 토글 (true 시 Post-FX 바이패스 · 그림자 OFF · 프롭 경량화 · DPR 1.25 제한)
      lightingPreset: "hanoi_golden", // "hanoi_golden" (따뜻한 하노이 오후 햇살) | "hanoi_sunset" (황금 노을) | "sunny_bright" (상쾌한 아침)

      // 1) ★ 후처리(Post-FX) 파이프라인 파라미터 (전부 on/off 및 강도 직접 조절!)
      postfx: {
        enabled: true,              // 후처리 파이프라인 전체 ON/OFF (저사양 모드 시 자동 바이패스)
        bloomEnabled: true,         // Bloom (따뜻한 햇살·아이템박스·등불 은은한 빛번짐)
        bloomStrength: 0.28,        // Bloom 강도 (0.0 ~ 1.0)
        bloomThreshold: 0.84,       // 빛번짐 시작 밝기 임계값 (하이라이트·등불·물결만 선별 발광!)
        bloomRadius: 1.35,          // 블룸 확산 반경
        ssaoEnabled: true,          // Depth 기반 SSAO (오브젝트 틈새·바닥 접촉 입체 음영)
        ssaoIntensity: 0.56,        // SSAO 음영 강도 (0.0 ~ 1.0)
        ssaoRadius: 1.85,           // SSAO 샘플 반경
        ssaoBias: 0.18,             // 셀프 오클루전 방지 바이어스
        ssaoMaxDist: 125.0,         // 원경 페이드 거리
        ssaoBlurEnabled: true,      // 에지 보존 블러 (부드러운 틈새 음영)
        toneMappingEnabled: true,   // ACES Filmic 톤매핑 ON/OFF
        toneMappingExposure: 1.03,  // 노출 밝기 (풍부한 색감과 하이라이트 디테일 균형!)
        aaEnabled: true,            // 안티에일리어싱 ON/OFF
        aaMode: "fxaa",             // "fxaa" | "none"
        aaSpanMax: 8.0,             // FXAA 에지 탐색 범위
      },

      // 2) ★ 통일된 따뜻한 색 팔레트 보정 (채도·명도·하이라이트 온기·그림자 쿨톤 조화)
      palette: {
        tone: "warm_sunlit",        // "warm_sunlit" (기본) | "golden_cinema" | "vibrant_arcade" | "soft_pastel"
        // 아래 개별 수치를 숫자로 지정하면 프리셋보다 우선 적용 (null이면 프리셋 값 사용)
        warmth: null,
        saturation: null,
        contrast: null,
        brightness: null,
        vignetteStrength: null,
        shadowTint: null,
        highlightTint: null,
        presets: {
          warm_sunlit: {
            label: "☀️ 따뜻한 햇살 (기본)",
            warmth: 0.20,
            saturation: 1.14,
            contrast: 1.10,
            brightness: 0.99,
            vignetteStrength: 0.18,
            shadowTint: "#1e3a60",
            highlightTint: "#ffedc4",
          },
          golden_cinema: {
            label: "🌅 골든 시네마",
            warmth: 0.28,
            saturation: 1.14,
            contrast: 1.09,
            brightness: 1.00,
            vignetteStrength: 0.22,
            shadowTint: "#2e365c",
            highlightTint: "#ffe4b5",
          },
          vibrant_arcade: {
            label: "🎮 선명 아케이드",
            warmth: 0.08,
            saturation: 1.20,
            contrast: 1.08,
            brightness: 1.03,
            vignetteStrength: 0.10,
            shadowTint: "#1e3a5f",
            highlightTint: "#fff8dc",
          },
          soft_pastel: {
            label: "☁️ 부드러운 파스텔",
            warmth: 0.10,
            saturation: 0.96,
            contrast: 1.00,
            brightness: 1.05,
            vignetteStrength: 0.08,
            shadowTint: "#3b5270",
            highlightTint: "#fff7e6",
          },
        },
      },

      // 3) ★ 대기 거리 안개 (Exp2 부드러운 원경 깊이감 + 농도/색 직접 조절)
      fog: {
        enabled: true,
        mode: "exp2",               // "exp2" (자연스러운 지수 원경 안개) | "linear"
        density: 0.0021,            // exp2 안개 농도 (0.0010 ~ 0.0040)
        color: null,                // null이면 lightingPreset.fogColor 사용 (예: "#d9e9f7")
        near: null,                 // linear 모드 시작 거리
        far: null,                  // linear 모드 종료 거리
      },

      // 4) ★ 조명 프리셋 (방향광 태양 + 앰비언트 + 헤미스피어 + 림라이트)
      lightingPresets: {
        hanoi_golden: {
          label: "☀️ 하노이 오후 햇살",
          toneMappingExposure: 1.12,
          ambientColor: "#fff4e0",
          ambientIntensity: 0.26,
          sunColor: "#ffe8bf",
          sunIntensity: 1.44,
          sunOffset: { x: 48, y: 74, z: 34 },
          hemiSkyColor: "#d6eeff",
          hemiGroundColor: "#5c6e4b",
          hemiIntensity: 0.68,
          rimColor: "#7dd3fc",
          rimIntensity: 0.42,
          fogColor: "#d6eaf8",
          fogDensity: 0.0021,
          fogNear: 140,
          fogFar: 490,
          skyTop: "#1d6fb8",
          skyMid: "#5bb5e8",
          skyHorizon: "#fcecc9",
          skyGlow: "#fde68a",
          sunDiscColor: "#fef08a",
        },
        hanoi_sunset: {
          label: "🌅 호안끼엠 황금 노을",
          toneMappingExposure: 1.10,
          ambientColor: "#ffe4c4",
          ambientIntensity: 0.24,
          sunColor: "#fdba74",
          sunIntensity: 1.48,
          sunOffset: { x: 64, y: 44, z: -28 },
          hemiSkyColor: "#fed7aa",
          hemiGroundColor: "#4c3f57",
          hemiIntensity: 0.64,
          rimColor: "#c084fc",
          rimIntensity: 0.46,
          fogColor: "#f7dec0",
          fogDensity: 0.0023,
          fogNear: 130,
          fogFar: 460,
          skyTop: "#274c9c",
          skyMid: "#ea8a54",
          skyHorizon: "#fde4a8",
          skyGlow: "#fef08a",
          sunDiscColor: "#fed7aa",
        },
        sunny_bright: {
          label: "🌤️ 상쾌한 아침",
          toneMappingExposure: 1.10,
          ambientColor: "#f5faff",
          ambientIntensity: 0.28,
          sunColor: "#fff8eb",
          sunIntensity: 1.32,
          sunOffset: { x: 38, y: 84, z: 42 },
          hemiSkyColor: "#e0f2fe",
          hemiGroundColor: "#548258",
          hemiIntensity: 0.74,
          rimColor: "#bae6fd",
          rimIntensity: 0.36,
          fogColor: "#dceefa",
          fogDensity: 0.0018,
          fogNear: 160,
          fogFar: 530,
          skyTop: "#0f75bc",
          skyMid: "#4db8ee",
          skyHorizon: "#eef6ff",
          skyGlow: "#fef9c3",
          sunDiscColor: "#fef9c3",
        },
      },
      // 조명 직접 오버라이드 (null이면 현재 lightingPreset 값 사용)
      lightingOverrides: {
        sunColor: null,
        sunIntensity: null,
        ambientColor: null,
        ambientIntensity: null,
        hemiSkyColor: null,
        hemiGroundColor: null,
        hemiIntensity: null,
      },
      shadowsEnabled: true,         // 실시간 소프트 그림자 ON/OFF (저사양 모드 시 자동 OFF)
      shadowMapSize: 1024,          // 그림자 맵 해상도 (512 / 1024 / 2048, medium은 512)
      shadowFrustumHalf: 58,        // 플레이어 추적 그림자 반경
      shadowNormalBias: 0.04,       // 베벨 표면 그림자 여드름 방지
      contactShadowsEnabled: true,  // 바닥에 딱 붙는 부드러운 접촉 그림자(카트·건물·나무·가로등·파라솔)
      bevelEnabled: true,           // 주요 3D 모델(카트·사이드포드·스포일러·아이템박스) 부드러운 베벨 모서리
      roadsidePropsEnabled: true,   // 빈티지 가로등·벤치·카페 파라솔·꽃화단·울타리·코너 안내 표지
      lanternGarlandsEnabled: true, // 주요 광장·출발선 위 베트남 축제 등불 줄
      flamboyantTreesEnabled: true, // 하노이 호숫가 붉은 화염수(Phượng Vĩ) & 황금 꽃나무
      shopSignsEnabled: true,       // 구시가지 베트남 문화 간판 (PHỞ · CÀ PHÊ · BÁNH MÌ · TRÀ CHANH)
      skylineRingEnabled: true,     // 원경 산맥 & 하노이 스카이라인 실루엣 (빈 지평선 제거!)
      floatingBalloonsEnabled: true,// 출발/광장 상공 축제 열기구·풍선
      animatedClouds: true,         // 하늘 입체 구름 천천히 이동
      dustParticlesEnabled: true,   // 낙상 바운스·드리프트 먼지 파티클 풀
      maxDprHigh: 1.75,             // 폰 고화질 DPR 상한 (Post-FX + 60fps 밸런스)
      maxDprLow: 1.25,              // 저사양 DPR 상한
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
      driverOutlineEnabled: true,   // 배경과 깔끔히 분리되는 은은한 외곽선 ON/OFF
      driverOutlineScale: 1.045,
      driverOutlineOpacity: 0.54,
      signatureBackParts: true,     // ★ 앞 보고 운전하는 뒷모습에서 4형제 식별 3D 파츠 (꼬룡이 황금 등가시 / 귀룡이 리본 / 나룡이 수면모자 방울 / 뚱룡이 도넛 백팩!)
      handlebarsEnabled: true,      // 앞쪽 레이싱 스티어링 휠 + 대시보드 표시
      leanEnabled: true,            // 코너/뒤뚱 시 꼬룡이 몸 기울임
      maxLeanDeg: 22.0,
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
        wobbleAmp: 0.18,
        wobbleFreq: 4.2,
        lateralWiggle: 0.06,
        strideAmp: 0.0,
        hopHeight: 0.0,
        hopFreq: 0.0,
        spinStyle: "roll",
        offroadResist: 0.06,
        tumbleChancePerSec: 0.014,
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
        wobbleAmp: 0.64,
        wobbleFreq: 5.6,
        lateralWiggle: 0.28,
        strideAmp: 0.56,
        hopHeight: 0.28,
        hopFreq: 2.9,
        spinStyle: "stride",
        offroadResist: 0.16,
        tumbleChancePerSec: 0.044,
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
        wobbleAmp: 0.42,
        wobbleFreq: 8.2,
        lateralWiggle: 0.18,
        strideAmp: 0.38,
        hopHeight: 0.18,
        hopFreq: 4.2,
        spinStyle: "stride",
        offroadResist: 0.20,
        tumbleChancePerSec: 0.026,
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
        wobbleAmp: 0.54,
        wobbleFreq: 4.6,
        lateralWiggle: 0.22,
        strideAmp: 0.16,
        hopHeight: 1.55,
        hopFreq: 2.4,
        spinStyle: "bounce",
        offroadResist: 0.14,
        tumbleChancePerSec: 0.048,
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
        wobbleFreq: 6.2,
        lateralWiggle: 0.16,
        strideAmp: 0.18,
        hopHeight: 0.24,
        hopFreq: 3.3,
        spinStyle: "clunk",
        offroadResist: 0.15,
        tumbleChancePerSec: 0.030,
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
        wobbleAmp: 0.50,
        wobbleFreq: 5.0,
        lateralWiggle: 0.20,
        strideAmp: 0.32,
        hopHeight: 0.36,
        hopFreq: 3.1,
        spinStyle: "clunk",
        offroadResist: 0.14,
        tumbleChancePerSec: 0.034,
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
        wobbleFreq: 5.4,
        lateralWiggle: 0.32,
        strideAmp: 0.38,
        hopHeight: 0.46,
        hopFreq: 3.0,
        spinStyle: "clunk",
        offroadResist: 0.10,
        tumbleChancePerSec: 0.056,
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
        wobbleAmp: 0.90,
        wobbleFreq: 6.8,
        lateralWiggle: 0.40,
        strideAmp: 0.46,
        hopHeight: 0.56,
        hopFreq: 3.4,
        spinStyle: "chaos",
        offroadResist: 0.10,
        tumbleChancePerSec: 0.072,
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

    // ===== 5. 레이스 · AI · 난이도별 속도(쉬움 모드 더 느리게!) · 아이템 박스 =====
    race: {
      laps: 3,
      aiCount: 3,
      countdownSec: 3,
      aiDifficulty: "easy",         // 기본: 🐣 쉬움 (6세+ 아이들도 바로 즐겁게 조종!)
      aiDifficulties: {
        easy:   { label: "🐣 쉬움",   playerSpeedMult: 0.84, speedMult: 0.88, itemUseChance: 0.42, rubberBehind: 0.06, rubberAhead: 0.12, offroadMistake: 0.18 },
        normal: { label: "🐥 보통",   playerSpeedMult: 1.00, speedMult: 0.96, itemUseChance: 0.72, rubberBehind: 0.09, rubberAhead: 0.09, offroadMistake: 0.10 },
        hard:   { label: "🦖 어려움", playerSpeedMult: 1.12, speedMult: 1.04, itemUseChance: 0.88, rubberBehind: 0.12, rubberAhead: 0.05, offroadMistake: 0.04 },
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
  };
})();
