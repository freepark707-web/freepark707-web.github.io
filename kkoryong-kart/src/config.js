(() => {
  "use strict";

  /**
   * 🏎️ 꼬룡이 카트 (Kkoryong Kart) — 레이싱 MVP 마스터 Config
   * - 모든 주행 물리·드리프트·부스트·AI·트랙·캐릭터 이미지·패시브·아이템 데이터 풀을 여기에 노출.
   * - ★ 확장 원칙: items / characterPassives / racers에 새 데이터 객체만 추가하면
   *   엔진·UI 코드 수정 없이 자동으로 게임에 반영됩니다.
   */
  window.KART_CONFIG = {
    version: "1.0.0-mvp",
    storageKey: "kkoryong_kart_mvp_v1",

    // ===== 0. ★ 조작 배치 · 액셀 · 자동가속 토글 (Config 노출!) =====
    controls: {
      autoAccel: true,             // ★ 자동가속 토글 (기본 true = 자동 전진·쉬움 / false = 수동 액셀 버튼 꾹!)
      accelRate: 22.0,             // 액셀 기준 가속도 (acceleration.baseAccel과 연동)
      coastDecel: 16.0,            // 수동 모드에서 액셀을 뗐을 때 부드러운 자연 감속률
      layout: {
        leftSide: "steer",         // 왼쪽 = 조향 (◀▶)
        rightSide: ["accel", "drift", "item"], // 오른쪽 = 액셀 + 드리프트 + 아이템
        steerBtnSizePx: 86,        // 좌/우 조향 버튼 크기 (px, 아이들 손가락용 크게!)
        accelBtnSizePx: 92,        // 액셀 버튼 크기 (px)
        driftBtnSizePx: 84,        // 드리프트 버튼 크기 (px)
        itemBtnSizePx: 80,         // 아이템 버튼 크기 (px)
        buttonGapPx: 12,           // 버튼 간격 (px, 겹침 방지)
        bottomOffsetPx: 16,        // 하단 여백 (px)
        sideOffsetPx: 16,          // 좌/우 측면 여백 (px)
      },
    },

    // ===== 0-B. ★ 조향 반응성 & 드리프트 급커브 Config (평상=부드럽고 또렷 / 드리프트=타이트 급커브!) =====
    steering: {
      interpSpeed: 4.0,            // 입력 보간 속도 (/s — 스냅 없이 또렷하게 반응하는 중간 지점!)
      returnSpeed: 6.4,            // 중앙 복귀 속도 (/s — 떼면 깔끔하게 직진 복귀)
      steerExponent: 1.30,         // 비선형 조향 곡선 (살짝 누르면 부드럽고 또렷한 보정, 꾹 누르면 곡선 선회)
      maxTurnRate: 1.18,           // 평상 주행 최대 회전 각속도 상한 (rad/s ≈ 67°/s — 완만한 코너 자연 주행)
      driftMaxTurnRate: 2.15,      // ★ 드리프트 급커브 최대 회전 각속도 (rad/s ≈ 123°/s — 일반 고속 대비 ~2.8배 타이트!)
      turnRateSmoothing: 7.0,      // 각속도 댐핑 스무딩 (/s — 뭉개짐 없이 부드러운 곡선)
      lowSpeedSteerFactor: 1.12,   // 저속 조향 민첩도 계수
      highSpeedSteerFactor: 0.64,  // 고속 조향 안정도 계수 (고속 직선 안정 + 완만한 코너 또렷)
      straightAssist: 0.10,        // 직진 시 도로 정렬 미세 보조 (0 = 끄기)
    },

    // ===== 0-C. ★ 가속 커브 Config (정지→최고속 약 2.5~3.0초 서서히 증가!) =====
    acceleration: {
      baseAccel: 22.0,             // 기준 가속도(힘, units/s^2)
      maxSpeed: 50.0,              // 최고속도 상한 (units/s → 150 km/h)
      targetZeroToMaxSec: 2.7,     // ★ 정지(0) → 최고속 도달 목표 시간 (약 2.5~3.0초)
      earlyCurveFactor: 0.56,      // 초반(0~30% 속도) 가속 계수 — 부드럽고 묵직하게 출발!
      midCurveFactor: 1.32,        // 중반(30~78% 속도) 가속 계수 — 중반부터 쭉! 탄력 붙음!
      topEndTaper: 0.50,           // 후반(78~100% 속도) 안착 계수 — 최고속 매끄럽게 도달!
      boostInstantKickRatio: 0.65, // 드리프트/로켓 부스트 시 별도 순간 가속 비율
    },

    // ===== 0-D. ★ 운전석 캐릭터 표시 & 코너 기울기(Lean) Config =====
    driver: {
      seatOffsetX: 0.0,            // 운전석 좌우 오프셋
      seatOffsetY: 2.02,           // 운전석 높이 오프셋 (카트/리어윙/도로와 안 겹치게!)
      seatOffsetZ: -0.06,          // 운전석 앞뒤 오프셋
      scale: 2.75,                 // 운전석 꼬룡이 크기
      leanEnabled: true,           // ★ 코너/드리프트 시 꼬룡이 기울기(Lean) ON/OFF
      maxLeanDeg: 18.0,            // 최대 기울기 각도 (도)
      leanSmoothSpeed: 9.0,        // 기울기 전환 부드러움 (/s)
      bobAmp: 0.07,                // 주행 바운스 진폭
    },

    // ===== 0-E. ★ 체이스 카메라 (몰입감 · 질주감 · 전방 커브 시야 균형 Config!) =====
    camera: {
      followDistance: 7.6,         // 카트 뒤 카메라 거리 (기존 11.8 → 7.6: 카트가 눈앞에서 크고 생생하게!)
      height: 3.65,                // 카메라 높이 (기존 5.4 → 3.65: 지상에 붙은 질주감·속도감!)
      lookAheadDist: 15.5,         // 카트 앞 주시 거리 (다가오는 코너·아이템·앞차가 시원하게 보임!)
      lookHeight: 2.25,            // 전방 시선 높이
      pitchOffsetDeg: 0.0,         // 카메라 피치 미세 각도 보정 (+ 위로 / - 아래로, 도)
      fov: 68,                     // 기본 시야각 (기존 61 → 68: 양옆이 쌩쌩 지나가는 스피드감!)
      // 드리프트 / 부스트 시 다이나믹 속도감 보너스
      driftDistAdd: 0.75,          // 드리프트 시 카메라가 살짝 뒤로 물러남 (+units)
      driftFovAdd: 4.0,            // 드리프트 시 FOV 추가 (+deg)
      driftShake: 0.05,            // 드리프트 중 노면 미세 진동 (0 = 끄기)
      boostDistAdd: 1.45,          // 부스트 시 카메라가 확 뒤로 당겨짐 (+units)
      boostFovAdd: 10.0,           // 부스트 시 FOV 추가 (+deg → 78° 폭발 질주감!)
      boostShake: 0.09,            // 부스트 중 로켓 미세 떨림 (0 = 끄기)
      followSmooth: 11.5,          // 카메라 위치 추적 부드러움
      lookSmooth: 14.0,            // 시선 추적 부드러움
      fovSmooth: 8.0,              // FOV 전환 부드러움
    },

    // ===== 0-F. ★ 캐주얼 접근성 운전 보조 Config (쉬움[기본] / 일반 / 고수 — 직접 미세조정!) =====
    assist: {
      defaultMode: "easy",         // 기본값 = "easy" (와이프·애들·비게이머용!) | "normal" | "pro"
      modes: {
        easy: {
          id: "easy",
          label: "🛡️ 쉬움",
          fullLabel: "🛡️ 쉬움 (보조 ON)",
          shortLabel: "🛡️쉬움",
          desc: "조향 보조 + 급커브 오토 드리프트 + 부드러운 벽 복귀 (와이프·애들 추천!)",
          steeringAssistStrength: 0.72,  // 코너/벽 근처 도로 방향·중앙 자동 보정 강도 (0.0 ~ 1.0)
          wallEdgeTriggerRatio: 0.58,    // 도로 폭의 58% 바깥부터 벽 충돌 방지 부드러운 보정 시작
          cornerLookAhead: 24.0,         // 코너 예측 전방 거리 (units)
          autoDrift: true,               // ★ 급커브 자동 드리프트 ON!
          autoDriftCurvature: 0.095,     // 자동 드리프트 발동 곡률 임계값
          wallSpeedKeep: 0.88,           // 벽 닿아도 속도 88% 유지 (즉시 정지/강한 반동 금지!)
          wallPushInForce: 11.0,         // 벽 접촉 시 도로 쪽으로 부드럽게 밀어주는 복귀 힘
          wallAlignRate: 0.62,           // 벽 접촉 시 도로 진행방향으로 부드럽게 정렬
        },
        normal: {
          id: "normal",
          label: "⚡ 일반",
          fullLabel: "⚡ 일반 (약한 보조)",
          shortLabel: "⚡일반",
          desc: "약한 조향 보조 + 부드러운 벽 슬라이드 (수동 드리프트 중심)",
          steeringAssistStrength: 0.30,
          wallEdgeTriggerRatio: 0.76,
          cornerLookAhead: 20.0,
          autoDrift: false,
          autoDriftCurvature: 0.14,
          wallSpeedKeep: 0.82,
          wallPushInForce: 7.2,
          wallAlignRate: 0.45,
        },
        pro: {
          id: "pro",
          label: "🔥 고수",
          fullLabel: "🔥 고수 (보조 OFF)",
          shortLabel: "🔥고수",
          desc: "운전 보조 OFF! 100% 수동 조향 & 수동 드리프트",
          steeringAssistStrength: 0.0,
          wallEdgeTriggerRatio: 1.0,
          cornerLookAhead: 18.0,
          autoDrift: false,
          autoDriftCurvature: 9.9,
          wallSpeedKeep: 0.74,
          wallPushInForce: 3.8,
          wallAlignRate: 0.35,
        },
      },
    },

    // ===== 1. 주행 · 드리프트 · 부스트 물리 (손맛 튜닝 핵심!) =====
    physics: {
      autoAccelerate: true,        // controls.autoAccel 미지정 시 하위 호환 기본값
      accel: 22.0,                 // acceleration.baseAccel 미지정 시 하위 호환 기본값
      brakeDecel: 42.0,            // 감속/역가속
      maxSpeed: 50.0,              // acceleration.maxSpeed 미지정 시 하위 호환 기본값
      speedDisplayMult: 3.0,       // 내부 속도 → km/h 표시 환산 배율
      steerSpeed: 1.18,            // steering.maxTurnRate와 연동
      steerResponse: 4.0,          // steering.interpSpeed와 연동
      lateralGrip: 9.0,            // 일반 주행 횡그립
      hitInvulnSec: 2.2,           // ★ 피격 후 연속 피격 방지 무적 시간 (맞아도 복구 가능!)
      spinKeepSpeedRatio: 0.42,    // ★ 스핀아웃 시 유지되는 최소 속도 비율 (완전 정지 방지)

      // ★ 드리프트 = 급커브 도구 핵심 파라미터 (카트라이더/마리오카트 방식!)
      driftMinSpeedRatio: 0.38,    // 드리프트 진입 최소 속도 비율 (저·중속 급코너에서도 바로 진입!)
      driftSteerMult: 1.18,        // ★ 드리프트 회전 반경(급커브 정도 — 높을수록 코너 안쪽으로 확! 감아돎)
      driftOuterSteerMult: 0.22,   // 드리프트 중 바깥쪽 카운터스티어 보정 비율 (각도 미세 조절)
      driftSlipAngleDeg: 32.0,     // 드리프트 시 차체 시각 미끄럼 각도 (도)
      driftLateralSlide: 0.34,     // 드리프트 미끄럼(바깥쪽 슬라이드) 정도
      driftSpeedKeep: 0.92,        // 드리프트 중 속도 유지율 (급커브 시 회전 반경 더욱 타이트하게!)
      driftHopVel: 5.8,            // 드리프트 시작 시 톡! 점프 초기속도
      driftGravity: 26.0,          // 점프 착지 중력
      driftChargeRate: 0.68,       // 기본 드리프트 부스트 게이지 충전 속도 (/sec)
      driftSteerBonusCharge: 0.42, // 코너 안쪽으로 깊게 꺾을 때 추가 충전 속도

      // 드리프트 게이지 단계별 미니 터보 (떼는 순간 폭발 가속!)
      driftBoostLevels: [
        { level: 1, minGauge: 0.32, addSpeed: 13.0, durationSec: 0.95, color: "#38bdf8", name: "미니 부스트!" },
        { level: 2, minGauge: 0.66, addSpeed: 19.5, durationSec: 1.45, color: "#fb923c", name: "슈퍼 부스트!!" },
        { level: 3, minGauge: 0.96, addSpeed: 26.0, durationSec: 2.05, color: "#f472b6", name: "울트라 레인보우!!!" },
      ],

      // 트랙 부스트 패드
      boostPadAddSpeed: 21.0,
      boostPadDurationSec: 1.25,

      // 도로 이탈(오프로드) & 벽 반사
      offroadSpeedMult: 0.68,
      wallRestitution: 0.35,
      kartCollisionRadius: 1.75,
    },

    // ===== 2. 레이스 · AI · 아이템 박스 배치 =====
    race: {
      laps: 3,                     // 총 랩 수
      aiCount: 3,                  // AI 레이서 수 (플레이어 1 + AI 3 = 꼬룡이 4형제 전원 출전!)
      countdownSec: 3,             // 출발 카운트다운 (3-2-1-GO!)
      aiDifficulty: "normal",      // "easy" | "normal" | "hard"
      aiDifficulties: {
        easy:   { label: "🐣 쉬움", speedMult: 0.84, driftSkill: 0.40, itemUseChance: 0.50, rubberBehind: 0.08, rubberAhead: 0.14 },
        normal: { label: "🐥 보통", speedMult: 0.94, driftSkill: 0.72, itemUseChance: 0.76, rubberBehind: 0.10, rubberAhead: 0.10 },
        hard:   { label: "🦖 어려움", speedMult: 1.03, driftSkill: 0.95, itemUseChance: 0.90, rubberBehind: 0.13, rubberAhead: 0.06 },
      },
      // ★ AI 아이템 사용 빈도 Config (접전의 재미 유지 + 과도한 연속 방해 방지)
      aiItemUse: {
        enabled: true,             // AI도 아이템 박스 획득 후 사용
        minIntervalSec: 1.8,       // 아이템 획득 후 최소 대기 시간 (초)
        maxIntervalSec: 3.6,       // 아이템 획득 후 최대 대기 시간 (초)
        globalCooldownSec: 2.5,    // AI 전체가 동시에 방해 아이템 폭격하지 않도록 쿨다운
      },
      // 아이템 박스 배치 규칙
      itemBoxes: {
        rowCount: 6,               // 트랙 1바퀴당 아이템 박스 열 개수
        boxesPerRow: 3,            // 한 열당 가로 배치 박스 수
        respawnSec: 4.5,           // 먹은 뒤 재생성 시간 (초)
        pickupRadius: 3.4,         // 획득 판정 반경 (고속 부스트 중에도 쾌적한 아케이드 판정!)
        rollDurationSec: 0.55,     // 룰렛 연출 시간 (초)
      },
    },

    // ===== 3. ★ 실제 베트남 도로 트랙 (OpenStreetMap 기반 · 하노이 호안끼엠 호수 순환도로) =====
    // 출처: © OpenStreetMap contributors (ODbL 1.0) — 구글맵 타일/데이터 일체 미사용
    // 실제 하노이 호안끼엠 일방통행(반시계) 방향: Đinh Tiên Hoàng(북상) → Đông Kinh Nghĩa Thục → Lê Thái Tổ(남하) → Hàng Khay(동진)
    track: {
      id: "hanoi_hoan_kiem",
      name: "하노이 호안끼엠 호수 서킷",
      viName: "Đường Đua Hồ Hoàn Kiếm — Hà Nội",
      subtitle: "실제 하노이 호안끼엠 순환도로 (반시계 3바퀴)",
      osmAttribution: "Road layout inspired by © OpenStreetMap contributors (ODbL)",
      originLat: 21.02855,
      originLon: 105.85235,
      worldScale: 0.58,            // 실제 미터 → 아케이드 게임 유닛 스케일 (~1,080u/lap, 약 21초/랩)
      roadWidth: 20.0,             // 넓은 아케이드 도로 폭 (드리프트 & 추월 최적화)
      shoulderWidth: 3.4,          // 연석/보도 폭
      samples: 360,                // 스플라인 샘플 해상도

      // ★ 3D 가드레일 & 코너 쉐브론 표지판 설정 (Config 노출!)
      guardrails: {
        enabled: true,             // 3D 가드레일 전체 ON/OFF
        innerLakesideRail: true,   // 호숫가(안쪽) 하노이 클래식 철제 난간 + 가로등
        outerCornerRail: true,     // 바깥쪽 커브 구간 철제 이중 가드레일
        chevronSigns: true,        // 커브 방향 빨강/하양 화살표(>>>) 표지판
        cornerCurvatureThreshold: 0.065, // 바깥쪽 가드레일 배치 곡률 임계값
        railOffsetFromEdge: 1.35,  // 도로 끝에서 가드레일까지 거리 (물리 벽과 일치!)
      },

      // 실제 OSM WGS-84 (lat, lon) 기반 호안끼엠 순환도로 웨이포인트 + 실제 도로명 구간
      waypoints: [
        { lat: 21.02735, lon: 105.85405, street: "Phố Đinh Tiên Hoàng (딩띠엔황 거리)",    ko: "딩띠엔황 직선 (리타이또 광장)" },
        { lat: 21.02885, lon: 105.85395, street: "Phố Đinh Tiên Hoàng (딩띠엔황 거리)",    ko: "딩띠엔황 호숫가 직선" },
        { lat: 21.03055, lon: 105.85385, street: "Phố Đinh Tiên Hoàng · Cầu Thê Húc",     ko: "테훅 붉은 다리 · 붓탑 앞" },
        { lat: 21.03150, lon: 105.85330, street: "Ngã Ba Đinh Tiên Hoàng (북동 코너)",     ko: "호안끼엠 북동 드리프트 코너" },
        { lat: 21.03185, lon: 105.85215, street: "Bờ Bắc Hồ Hoàn Kiếm (북쪽 호숫가)",      ko: "호수 북쪽 고속 코너" },
        { lat: 21.03165, lon: 105.85105, street: "Quảng Trường Đông Kinh Nghĩa Thục",     ko: "동킨응이아툭 분수 광장 코너" },
        { lat: 21.03065, lon: 105.85050, street: "Phố Lê Thái Tổ (레타이또 거리)",          ko: "레타이또 진입 코너" },
        { lat: 21.02930, lon: 105.85082, street: "Phố Lê Thái Tổ (레타이또 S자 커브)",      ko: "레타이또 호숫가 S자 커브" },
        { lat: 21.02785, lon: 105.85038, street: "Phố Lê Thái Tổ · View Tháp Rùa",        ko: "거북탑 전망 직선" },
        { lat: 21.02645, lon: 105.85060, street: "Phố Lê Thái Tổ (남서쪽 구간)",            ko: "남서 코너 진입" },
        { lat: 21.02548, lon: 105.85118, street: "Ngã Tư Lê Thái Tổ × Hàng Khay",          ko: "항카이 남서 헤어핀 코너" },
        { lat: 21.02528, lon: 105.85245, street: "Phố Hàng Khay (항카이 거리)",             ko: "항카이 남쪽 직선" },
        { lat: 21.02555, lon: 105.85368, street: "Ngã Tư Hàng Khay × Đinh Tiên Hoàng",    ko: "남동 최종 드리프트 코너" },
        { lat: 21.02635, lon: 105.85410, street: "Phố Đinh Tiên Hoàng (피니시 직선)",       ko: "피니시 라인 스퍼트!" },
      ],

      // 호수 중심 윤곽 (실제 OSM 호안끼엠 호수 형상 · 도로 호숫가 난간 바로 옆까지 생생하게 확장!)
      lakePolygon: [
        { lat: 21.03125, lon: 105.85215 },
        { lat: 21.03105, lon: 105.85335 },
        { lat: 21.02985, lon: 105.85355 },
        { lat: 21.02820, lon: 105.85360 },
        { lat: 21.02630, lon: 105.85345 },
        { lat: 21.02575, lon: 105.85220 },
        { lat: 21.02625, lon: 105.85100 },
        { lat: 21.02820, lon: 105.85095 },
        { lat: 21.03015, lon: 105.85105 },
      ],

      // 공공 랜드마크 (실제 좌표 배치 · 상업 브랜드 로고/간판 0%)
      landmarks: [
        { id: "thap_rua",    type: "turtle_tower",  name: "Tháp Rùa (거북탑)",          lat: 21.02780, lon: 105.85225 },
        { id: "ngoc_son",    type: "ngoc_son",      name: "Đền Ngọc Sơn & Cầu Thê Húc", lat: 21.03055, lon: 105.85285 },
        { id: "thap_but",    type: "pen_tower",     name: "Tháp Bút (붓탑)",             lat: 21.03060, lon: 105.85350 },
        { id: "fountain",    type: "fountain",      name: "Đông Kinh Nghĩa Thục 분수",   lat: 21.03210, lon: 105.85055 },
        { id: "ly_thai_to",  type: "monument",      name: "리타이또 공원 정자",            lat: 21.02855, lon: 105.85485 },
      ],

      // 트랙 위 부스트 패드 배치 (트랙 진행률 t: 0.0 ~ 1.0, lateral: -0.5 ~ 0.5)
      boostPads: [
        { t: 0.08, lateral: 0.0 },
        { t: 0.27, lateral: -0.22 },
        { t: 0.48, lateral: 0.18 },
        { t: 0.69, lateral: 0.0 },
        { t: 0.87, lateral: -0.15 },
      ],

      // 아이템 박스 열 위치 (트랙 진행률 t: 0.0 ~ 1.0)
      itemBoxRowsT: [0.13, 0.31, 0.45, 0.61, 0.77, 0.92],
    },

    // ===== 4. ★ 꼬룡이 레이서 (서바이벌 4형제 에셋 그대로 재활용 · 경로 Config 노출!) =====
    racers: [
      {
        id: "kkoryong",
        name: "불꼬룡 (꼬룡이)",
        shortName: "불꼬룡",
        viName: "Kkoryong Lửa",
        element: "fire",
        icon: "🔥",
        kartColor: "#22c55e",
        trimColor: "#f97316",
        passiveId: "fire_accel",
        imagePath: "assets/kkoryong/kkoryong.png",
        backImagePath: "assets/kkoryong/kkoryong_back.png",
        sideImagePath: "assets/kkoryong/kkoryong_side.png",
        tagline: "폭발적인 초반 가속! 직선 도로 최강!",
      },
      {
        id: "gwiryeong",
        name: "물꼬룡 (귀룡이)",
        shortName: "물꼬룡",
        viName: "Gwiryeong Nước",
        element: "water",
        icon: "💧",
        kartColor: "#0ea5e9",
        trimColor: "#38bdf8",
        passiveId: "water_drift",
        imagePath: "assets/kkoryong/gwiryeong.png",
        backImagePath: "assets/kkoryong/gwiryeong_back.png",
        sideImagePath: "assets/kkoryong/gwiryeong_side.png",
        tagline: "칼같은 코너 드리프트 제어력!",
      },
      {
        id: "naryong",
        name: "풀꼬룡 (나룡이)",
        shortName: "풀꼬룡",
        viName: "Naryong Cỏ",
        element: "grass",
        icon: "🌿",
        kartColor: "#eab308",
        trimColor: "#84cc16",
        passiveId: "grass_boost",
        imagePath: "assets/kkoryong/naryong.png",
        backImagePath: "assets/kkoryong/naryong_back.png",
        sideImagePath: "assets/kkoryong/naryong_side.png",
        tagline: "느긋해 보여도 부스트 게이지 초고속 충전!",
      },
      {
        id: "ttungryong",
        name: "별꼬룡 (뚱룡이)",
        shortName: "별꼬룡",
        viName: "Ttungryong Sao",
        element: "star",
        icon: "⭐",
        kartColor: "#ec4899",
        trimColor: "#facc15",
        passiveId: "star_slots",
        imagePath: "assets/kkoryong/ttungryong.png",
        backImagePath: "assets/kkoryong/ttungryong_back.png",
        sideImagePath: "assets/kkoryong/ttungryong_side.png",
        tagline: "아이템 2개 보유로 전략적 역전!",
      },
    ],

    // ===== 5. ★ 캐릭터 패시브 데이터 풀 (MVP: 불/물 2종 활성, 풀/별 데이터 대기 — enabled:true로 즉시 오픈!) =====
    characterPassives: {
      fire_accel: {
        id: "fire_accel",
        name: "화염 가속 (가속 ↑)",
        icon: "🔥",
        stat: "accelMult",
        value: 1.24,
        enabled: true,
        desc: "가속력 +24% — 출발과 코너 탈출이 번개처럼 빠름!",
      },
      water_drift: {
        id: "water_drift",
        name: "물결 드리프트 (제어 ↑)",
        icon: "💧",
        stat: "driftControlMult",
        value: 1.28,
        enabled: true,
        desc: "드리프트 제어 +28% & 미끄럼 안정화 — 코너를 착! 감아돎!",
      },
      grass_boost: {
        id: "grass_boost",
        name: "새싹 차징 (부스트 게이지 ↑)",
        icon: "🌿",
        stat: "boostChargeMult",
        value: 1.35,
        enabled: false, // 데이터 대기 (true로 켜면 코드 수정 없이 즉시 작동!)
        desc: "드리프트 부스트 게이지 충전 +35% (확장 대기)",
      },
      star_slots: {
        id: "star_slots",
        name: "별주머니 (아이템 2개 보유)",
        icon: "⭐",
        stat: "maxItemSlots",
        value: 2,
        enabled: false, // 데이터 대기 (true로 켜면 코드 수정 없이 즉시 작동!)
        desc: "아이템을 최대 2개까지 동시 보유 (확장 대기)",
      },
    },

    // ===== 6. ★ 아이템/스킬 확장형 데이터 풀 (10종 활성[방해 8종 + 부스트/쉴드] + 10종 데이터 대기 = 총 20종!) =====
    // 스키마: { id, name, viName, icon, category, targetRole, effectType, effectValue, durationSec, weight, enabled, color, desc, params }
    // ★ 새 아이템 추가 = 이 배열에 데이터 1줄 추가 (엔진/UI 코드 수정 0줄!)
    items: [
      // --- [활성 10종: 부스트/방어 2종 + 앞차 방해 6종 + 뒤차 방해 2종] ---
      {
        id: "rocket_boost",
        name: "로켓 부스트",
        viName: "Tên Lửa Tăng Tốc",
        icon: "🚀",
        category: "boost",          // 공격(attack) / 방어(defense) / 부스트(boost) / 방해(disrupt)
        targetRole: "self",
        effectType: "speed_boost",
        effectValue: 22.0,          // 추가 속도 (+units/s)
        durationSec: 2.1,
        weight: 18,                 // 등장 확률 가중치
        enabled: true,
        color: "#f97316",
        desc: "강력한 로켓 추진으로 순간 폭발 가속!",
        params: { flameColor: "#fb923c" },
      },
      {
        id: "fruit_bomb",
        name: "과일 폭탄",
        viName: "Bom Trái Cây",
        icon: "🍉",
        category: "attack",
        targetRole: "front",        // 앞차 방해 (직선)
        effectType: "projectile_straight",
        effectValue: 1.10,          // 적중 시 스핀아웃 시간 (초 · 복구 가능 밸런스)
        durationSec: 4.5,           // 투사체 최대 수명 (초)
        weight: 16,
        enabled: true,
        color: "#22c55e",
        desc: "앞으로 직선 발사! 맞은 앞차를 빙글빙글 날려버림!",
        params: { speed: 84, radius: 2.4, color: "#16a34a" },
      },
      {
        id: "durian_trap",
        name: "두리안 함정",
        viName: "Bẫy Sầu Riêng",
        icon: "🌵",
        category: "disrupt",
        targetRole: "rear",         // 뒤차 방해 (뒤 투하)
        effectType: "drop_hazard",
        effectValue: 1.15,          // 밟으면 미끄럼 스핀아웃 시간 (초)
        durationSec: 22.0,          // 도로 위 유지 시간 (초)
        weight: 15,
        enabled: true,
        color: "#84cc16",
        desc: "카트 뒤에 가시 두리안 투하! 뒤차가 밟으면 미끄덩 스핀!",
        params: { radius: 2.35, color: "#a3e635" },
      },
      {
        id: "bubble_shield",
        name: "비눗방울 쉴드",
        viName: "Khiên Bong Bóng",
        icon: "🫧",
        category: "defense",
        targetRole: "self",
        effectType: "shield",
        effectValue: 1,             // 방어 횟수 (1회 피격 완벽 무효화)
        durationSec: 8.0,
        weight: 16,
        enabled: true,
        color: "#38bdf8",
        desc: "반짝이는 비눗방울로 방해·공격 1회를 완벽 방어!",
        params: { bubbleColor: "#7dd3fc" },
      },
      {
        id: "sticky_mud",
        name: "끈끈이 진흙",
        viName: "Bùn Dính",
        icon: "🟤",
        category: "disrupt",
        targetRole: "front",        // ★ 앞차 방해 (앞으로 던져 앞차 감속!)
        effectType: "throw_slow_zone",
        effectValue: 0.58,          // 감속 배율 (속도 58% — 답답하지 않게 복구 가능!)
        durationSec: 18.0,          // 착지 후 바닥 진흙 유지 시간 (초)
        weight: 14,
        enabled: true,
        color: "#92400e",
        desc: "앞차 쪽으로 끈끈이 진흙 투척! 맞거나 밟으면 한동안 굼벵이!",
        params: { throwSpeed: 76, throwRangeSec: 0.42, radius: 4.5, slowDurationSec: 2.3, color: "#78350f" },
      },
      {
        id: "homing_ember",
        name: "유도 불씨",
        viName: "Lửa Dẫn Đường",
        icon: "🔥",
        category: "attack",
        targetRole: "front",        // 앞차 방해 (앞 순위 추적)
        effectType: "projectile_homing",
        effectValue: 1.15,          // 적중 시 스핀아웃 시간 (초)
        durationSec: 6.5,           // 투사체 최대 수명 (초)
        weight: 15,
        enabled: true,
        color: "#ef4444",
        desc: "앞 순위 라이벌을 끝까지 추적해 명중하는 유도 불꽃!",
        params: { speed: 74, turnRate: 6.4, radius: 2.4, color: "#f97316" },
      },
      {
        id: "storm_lightning",
        name: "먹구름 번개",
        viName: "Sấm Sét Mây Đen",
        icon: "⛈️",
        category: "attack",
        targetRole: "front",        // ★ 앞차 방해 (앞쪽 라이벌 여럿!)
        effectType: "global_slow",
        effectValue: 0.64,          // 일시 감속 배율 (64% 속도)
        durationSec: 2.5,           // 감속 지속 시간 (초)
        weight: 10,
        enabled: true,
        color: "#6366f1",
        desc: "앞쪽 라이벌들 머리 위에 먹구름 번개 찌릿! 일시 감속!",
        params: { aheadOnly: true, stunSec: 0.55, cloudSec: 2.5 },
      },
      {
        id: "coconut_sniper",
        name: "코코넛 저격 (1등)",
        viName: "Dừa Bắn Tỉa Top 1",
        icon: "🥥",
        category: "attack",
        targetRole: "front",        // ★ 앞차 방해 (1등만 집중 저격!)
        effectType: "projectile_homing",
        effectValue: 1.35,          // 1등 적중 시 스핀아웃 시간 (초)
        durationSec: 8.5,
        weight: 11,
        enabled: true,
        color: "#a16207",
        desc: "현재 1등 라이벌만 끝까지 쫓아가 톡! 저격하는 왕코코넛!",
        params: { speed: 90, turnRate: 8.2, radius: 2.6, targetRank: 1, color: "#92400e", style: "coconut" },
      },
      {
        id: "scooter_swarm",
        name: "스쿠터 떼",
        viName: "Đoàn Xe Máy Hà Nội",
        icon: "🛵",
        category: "disrupt",
        targetRole: "rear",         // ★ 뒤차 방해 (뒤에 스쿠터 편대 장애물!)
        effectType: "drop_hazard_row",
        effectValue: 1.05,          // 부딪히면 스핀아웃 시간 (초)
        durationSec: 17.0,
        weight: 12,
        enabled: true,
        color: "#f59e0b",
        desc: "카트 뒤에 하노이 미니 스쿠터 3대 편대 배치! 뒤차 진로 차단!",
        params: { count: 3, spread: 4.8, radius: 2.1, color: "#f59e0b", style: "scooter" },
      },
      {
        id: "mirror_reflect",
        name: "거울 반사",
        viName: "Gương Phản Chiếu",
        icon: "🪞",
        category: "defense",
        effectType: "shield",
        effectValue: 1,
        durationSec: 6.5,
        weight: 12,
        enabled: false,
        color: "#e2e8f0",
        desc: "날아오는 공격을 튕겨내어 반사!",
        params: { reflect: true, bubbleColor: "#e2e8f0" },
      },
      {
        id: "lotus_barrier",
        name: "연꽃 보호막",
        viName: "Lá Chắn Hoa Sen",
        icon: "🪷",
        category: "defense",
        effectType: "shield",
        effectValue: 2,
        durationSec: 10.0,
        weight: 10,
        enabled: false,
        color: "#f472b6",
        desc: "베트남 연꽃 방어막으로 공격 2회 연속 방어!",
        params: { bubbleColor: "#f472b6" },
      },
      {
        id: "cleanse_dew",
        name: "정화 이슬",
        viName: "Sương Thanh Tẩy",
        icon: "✨",
        category: "defense",
        effectType: "cleanse",
        effectValue: 10.0,
        durationSec: 1.2,
        weight: 12,
        enabled: false,
        color: "#2dd4bf",
        desc: "감속·혼란 등 모든 디버프를 즉시 해제하고 살짝 가속!",
        params: {},
      },
      {
        id: "spicy_chili_x3",
        name: "매운고추 x3",
        viName: "Ớt Cay x3",
        icon: "🌶️",
        category: "boost",
        effectType: "speed_boost",
        effectValue: 26.0,
        durationSec: 2.8,
        weight: 11,
        enabled: false,
        color: "#dc2626",
        desc: "화끈한 베트남 고추 3연타 초고속 부스트!",
        params: { charges: 3, flameColor: "#ef4444" },
      },
      {
        id: "rainbow_aura",
        name: "무지개 오라 (무적)",
        viName: "Hào Quang Cầu Vồng",
        icon: "🌈",
        category: "boost",
        effectType: "invincible_boost",
        effectValue: 20.0,
        durationSec: 5.5,
        weight: 7,
        enabled: false,
        color: "#a855f7",
        desc: "5.5초간 완전 무적 + 고속 질주 + 부딪힌 적 튕겨냄!",
        params: {},
      },
      {
        id: "turbo_engine",
        name: "터보 과급기",
        viName: "Động Cơ Turbo",
        icon: "⚡",
        category: "boost",
        effectType: "speed_boost",
        effectValue: 18.0,
        durationSec: 3.4,
        weight: 14,
        enabled: false,
        color: "#eab308",
        desc: "지속시간이 긴 안정형 전기 터보 가속!",
        params: { flameColor: "#facc15" },
      },
      {
        id: "whirlwind",
        name: "회오리 바람",
        viName: "Lốc Xoáy",
        icon: "🌪️",
        category: "attack",
        effectType: "projectile_straight",
        effectValue: 1.6,
        durationSec: 5.0,
        weight: 12,
        enabled: false,
        color: "#06b6d4",
        desc: "커다란 회오리를 날려 경로 위 적들을 모두 공중 회전!",
        params: { speed: 70, radius: 3.4, color: "#22d3ee" },
      },
      {
        id: "shrink_potion",
        name: "작아지는 물약",
        viName: "Thuốc Thu Nhỏ",
        icon: "🧪",
        category: "disrupt",
        effectType: "global_slow",
        effectValue: 0.65,
        durationSec: 4.5,
        weight: 9,
        enabled: false,
        color: "#a855f7",
        desc: "라이벌들을 콩알만하게 줄여 속도 감소!",
        params: { shrink: true },
      },
      {
        id: "dizzy_reverse",
        name: "어지러움 (조작반전)",
        viName: "Chóng Mặt Đảo Lái",
        icon: "😵",
        category: "disrupt",
        effectType: "reverse_steer",
        effectValue: 1,
        durationSec: 3.5,
        weight: 10,
        enabled: false,
        color: "#ec4899",
        desc: "앞 라이벌의 좌/우 조향을 잠시 반대로 뒤집음!",
        params: {},
      },
      {
        id: "ink_fog",
        name: "먹물 안개",
        viName: "Sương Mù Mực",
        icon: "🦑",
        category: "disrupt",
        targetRole: "front",        // ★ 앞차 방해 (앞쪽 라이벌 시야 가림!)
        effectType: "screen_fog",
        effectValue: 0.84,          // AI 대상일 때 부드러운 감속 배율 (플레이어는 시야 얼룩)
        durationSec: 3.0,           // 시야 가림 지속 시간 (초 · 복구 가능)
        weight: 12,
        enabled: true,
        color: "#334155",
        desc: "앞 라이벌 시야에 귀여운 오징어 먹물 팡! 잠시 앞이 흐려짐!",
        params: { aheadOnly: true, aiSlowSec: 2.2 },
      },
      {
        id: "pho_puddle",
        name: "쌀국수 웅덩이",
        viName: "Vũng Phở Trơn Trượt",
        icon: "🍜",
        category: "disrupt",
        effectType: "drop_slow_zone",
        effectValue: 0.52,
        durationSec: 20.0,
        weight: 14,
        enabled: false,
        color: "#fbbf24",
        desc: "따끈한 하노이 쌀국수 국물 웅덩이로 미끌미끌 감속!",
        params: { radius: 4.6, slowDurationSec: 2.4, color: "#f59e0b" },
      },
    ],
  };
})();
