(() => {
  "use strict";

  // ===== 꼬룡이 서바이벌! V3 — 상용 디테일 마스터판 =====
  // 실물 건물 엄폐 + 4종 적 군단(돌진/원거리/황금오리) + 보스 패턴 + 무기 각성 진화 + 4형제 합동 궁극기 + 영구 골드 성장!
  window.SURV_CONFIG = {
    storageKey: "kkoryong_survival_v3",

    world: {
      playerSpeed: 4.6,
      dashSpeed: 13.8,
      dashDuration: 0.24,
      dashCost: 35,
      ultCost: 100,
      energyRegen: 16,
      pickupRadius: 295,            // 코인/보석 자석 픽업 반경 (기존 118 → 2.5배 확대! 적 근처만 가도 넉넉히 흡입)
    },

    // ===== ⏳ 에셋 선로딩 & 첫 프레임 무결성 게이트 (검정 바닥·빈 캐릭터 방지) =====
    preloader: {
      enabled: true,
      minDisplayMs: 140,            // 스플래시 최소 표시 시간 (깜빡임 방지)
      timeoutMs: 9000,              // 네트워크 지연 시 무한 대기 방지 상한 (ms)
      lazyBackgroundPrefetch: true, // 현재 스테이지·영웅 우선 로드 후 나머지 지역은 백그라운드 천천히 프리페치
      fallbackGroundEnabled: true,  // 바닥 텍스처 로딩 전·실패 시에도 검정 대신 밝은 프로시저럴 타일 표시
    },

    // ===== 💥 Game Juice (Phase 1 핵심 타격 임팩트) — 모든 강도·on/off·저사양·사운드 경로 100% Config 노출! =====
    juice: {
      enabled: true,
      lowSpecMode: false,           // 저사양 토글: true 시 파티클/스파크/링 상한 45% 축소 + 흔들림 50% 축소

      // 1) 히트 플래시 — 적이 맞으면 순백색으로 0.1초 번쩍
      hitFlash: {
        enabled: true,
        durationSec: 0.10,
        color: "#ffffff",
      },

      // 2) 히트스톱 — 타격 순간 짧은 정지 (★ "묵직함"의 핵심! 기본 0.04초)
      hitStop: {
        enabled: true,
        hitSec: 0.018,              // 일반 강타/처치 시 미세 히트스톱
        critSec: 0.04,              // 크리티컬·핵심 타격 기본 0.04초
        bossKillSec: 0.085,         // 보스 처치 시 묵직한 정지
        cooldownSec: 0.095,         // 다단히트 연쇄 끊김 방지 최소 쿨다운
      },

      // 3) 넉백 — 맞은 적이 공격 방향으로 밀림
      knockback: {
        enabled: true,
        strength: 1.15,             // 세기 배율 (0 = 끄기, 1.0 = 기본, 1.5 = 강함)
        minPushPx: 9.5,             // 공격 방향 최소 밀림 (px)
        decayRate: 13.5,            // 부드러운 감속률
        bossResistance: 0.22,       // 보스 넉백 저항
      },

      // 4) 적 처치 연출 — 찌그러졌다 "팟!" 터짐 + 풀링 파편
      deathPop: {
        enabled: true,
        durationSec: 0.13,          // 스쿼시 → 팽창 → 팝 지속시간
        squashX: 1.40,              // 납작 찌그러짐 가로 배율
        squashY: 0.64,              // 납작 찌그러짐 세로 배율
        burstParticles: 11,         // 일반 적 처치 파편 수
        bossBurstParticles: 34,     // 보스 처치 파편 수
        ringEnabled: true,          // 처치 시 충격파 링 표시
      },

      // 5) 보석/코인 분출 — 처치 시 톡 튀어나와 → 자석으로 빨려옴
      gemPop: {
        enabled: true,
        popSpeedMin: 2.6,           // 수평 분출 최소 속도
        popSpeedMax: 5.8,           // 수평 분출 최대 속도
        popUpVel: 6.4,              // 수직 톡! 튀어오름 초기 속도
        gravity: 22.0,              // 바운스 중력
        popDurationSec: 0.34,       // 분출 연출 시간 (이후 자석으로 쫙 흡입!)
        bonusCoinCount: 2,          // 처치 시 함께 분출되는 코인 알갱이 수 (보스 8개)
        magnetAccel: 22.0,          // 자석 흡입 가속도 (넓어진 반경에서도 시원하게 쫙 빨려옴)
      },

      // 6) 데미지 숫자 팝업 — 은은하게 + 크리티컬만 또렷 (화면 범벅 방지! config로 크기·빈도·투명도 조절)
      damageNumbers: {
        enabled: true,
        scale: 0.78,                // 전체 크기 배율 (은은하고 깔끔하게! 0.6 ~ 1.5 조절 가능)
        normalSizePx: 11,           // 일반 데미지 크기 (작고 은은하게)
        critSizePx: 17,             // 크리티컬 데미지 크기 (핵심 타격만 강조)
        normalOpacity: 0.68,        // 일반 데미지 투명도 (은은함)
        critOpacity: 0.94,          // 크리티컬 데미지 투명도
        normalShowChance: 0.45,     // 일반 타격 숫자 표시 확률 (0.45 = 절반 이하만 표시해 화면 깔끔!)
        normalMinIntervalMs: 115,   // 일반 데미지 숫자 최소 출력 간격 (ms)
        normalColor: "#ffffff",     // 일반 색
        critColor: "#fde047",       // 크리티컬 색 (선명한 황금)
        critStroke: "#991b1b",      // 크리티컬 외곽선 (진홍)
        popBounceScale: 1.38,       // 초기 팝인 배율 (과도한 튀어오름 완화)
        upVel: 2.6,                 // 튀어오름 초기 속도
        gravity: 7.2,               // 포물선 중력
      },

      // 7) 타격음 (WebAudio + 랜덤 피치 + ElevenLabs 오디오 파일 교체 경로!)
      sfx: {
        enabled: true,
        volume: 1.0,                // 타격·처치·크리 볼륨 (0.0 ~ 1.5)
        pitchJitter: 0.12,          // ±12% 랜덤 피치 (반복 지루함 방지)
        minIntervalMs: 36,          // 다단히트 오디오 겹침 방지 최소 간격
        // ★ ElevenLabs로 생성한 MP3/WAV 파일 경로를 넣으면 자동 교체 재생! (null = WebAudio 기본)
        files: {
          hit: null,                // 예: "assets/sfx/hit_punch.mp3"
          crit: null,               // 예: "assets/sfx/crit_impact.mp3"
          kill: null,               // 예: "assets/sfx/kill_pop.mp3"
        },
      },

      // 8) 화면 흔들림 (차분한 순간 이벤트 전용 · 강도/지속시간 절반 이하 · 겹침 상한 & 빠른 감쇠 · 위험시 지속 흔들림 OFF!)
      screenShake: {
        enabled: true,
        shakeIntensity: 0.24,       // 흔들림 세기 (기존 0.55 → 절반 이하로 차분하게! 0.0 ~ 2.0)
        shakeDuration: 0.42,        // 흔들림 지속시간 배율 (기존의 절반 이하! 0.1 ~ 2.0)
        maxDurationSec: 0.22,       // 흔들림 지속시간 상한 (초) — 여러 이벤트 겹쳐도 길어지지 않음
        maxShake: 0.34,             // 흔들림 진폭 상한 (3D 유닛; 2D는 maxShake * 12px 상한)
        cooldownSec: 0.14,          // 연속 흔들림 겹침 방지 쿨다운 (초)
        decayRate: 14.0,            // 지수 감쇠 속도 (툭! 후 즉시 차분히 정지)
        dangerShakeEnabled: false,  // 위험시 지속 흔들림 ON/OFF (기본 false: 흔들림은 순간 이벤트에만!)
      },

      // 9) 오브젝트 풀링 상한 (많은 적에서도 60fps 프레임 유지 + 텍스트 겹침 방지!)
      pool: {
        maxParticles: 110,
        maxSparks: 56,
        maxRings: 24,
        maxDeathPops: 24,
        maxFloatTexts: 12,
      },
    },

    // ===== 🎥 카메라 설정 (폰 기준 적정 줌 당김 · 회전 OFF · 높은 3/4 각도 · 사방 적 가시 반경 유지!) =====
    camera: {
      preset: "smooth_3q",          // "smooth_3q" (신규 부드러운 3/4 고정각) | "legacy" (기존 카메라로 즉시 롤백 비교)
      damping: 5.2,                 // 따라가기 부드러움 (낮을수록 느긋하게 지연 추적, 권장 3.5 ~ 8.0)
      tiltDeg: 60,                  // 내려다보는 기울임 각도 (90 = 수직 탑다운, 58~64 = 높은 3/4 각도)
      height: 27.0,                 // 데스크톱 카메라 높이 (더 또렷하게 당김; 높을수록 넓게)
      heightLandscape: 22.8,        // 모바일 가로화면 카메라 높이 (기존 29.0 → 22.8 당겨 캐릭터·적 또렷!)
      heightPortrait: 28.0,         // 모바일 세로화면 카메라 높이 (기존 35.5 → 28.0 당겨 또렷!)
      fov: 46,                      // 기본 시야각
      fovLandscape: 49,             // 모바일 가로 시야각
      fovPortrait: 50,              // 모바일 세로 시야각
      zoom: 0.92,                   // 추가 줌 배율 (>1 넓게, <1 가깝게 — 폰 가독성 최적화!)
      allowRotation: false,         // 카메라 회전 on/off (기본 false: 방향 고정, 진행방향으로 돌지 않음!)
      fixedYawDeg: 0,               // 고정 바라보는 방향 (0 = 북쪽 정면 고정)
      minVisibleRadiusPx: 195,      // ★ 사방 최소 가시 반경 보장 (줌 당기되 상/하/좌/우 적 가시 유지!)
      crowdPullMax: 1.07,           // 적 밀집 시 자동 살짝 줌아웃 상한
      bossPull: 1.12,               // 보스전 자동 살짝 줌아웃
    },

    // ===== 👁️ 화면 명확화 (적 가독성 + 외곽선/대비 + 타입 차별화 + 팝업 정리 + 위험 가독성) — 전부 Config 직접 튜닝! =====
    clarity: {
      enabled: true,
      // A-1) 외곽선 & 배경 대비 (적만 키우지 않고 플레이어:적 자연 비율 유지 + 또렷하게 pop!)
      outline: {
        enabled: true,
        heroOutlineColor: "#090d16",       // 영웅 실루엣 외곽선 색
        heroOutlineScale: 1.08,            // 영웅 외곽선 두께 배율 (균일하게 감싸는 선명한 실루엣)
        heroOutlineOpacity: 0.80,          // 영웅 외곽선 진하기
        heroScaleBoost: 1.08,              // 영웅 가시 비율 (항상 일반 적보다 크고 또렷하게!)
        enemyOutlineColor: "#090d16",      // 적 실루엣 외곽선 색 (작은 폰에서도 배경과 분리!)
        enemyOutlineScale: 1.09,           // 적 외곽선 두께 배율
        enemyOutlineOpacity: 0.80,         // 적 외곽선 진하기
        enemyRingOpacity: 0.84,            // 적 바닥 대비 링 불투명도
        normalRingEnabled: true,           // 일반 적도 얇은 바닥 대비 링 표시 (배경과 즉시 구분!)
        contrastBoost: 1.06,               // 적 스프라이트 명도·대비 보정
      },
      // A-2) 적 타입별 실루엣·색상·비율 차별화 (★ 일반 적은 영웅 대비 0.78배 이하로 자연 비율 유지!)
      enemyTypes: {
        normal:       { label: "일반",   sizeRatio: 0.76, tint: "#ffffff", ringColor: "#f87171", badgeShape: "none",    silhouetteW: 0.90, silhouetteH: 1.00 },
        dash:         { label: "빠른놈", sizeRatio: 0.74, tint: "#ff9b73", ringColor: "#ff5722", badgeShape: "chevron", silhouetteW: 1.08, silhouetteH: 0.84 },
        sniper:       { label: "원거리", sizeRatio: 0.78, tint: "#7dd3fc", ringColor: "#0ea5e9", badgeShape: "reticle", silhouetteW: 0.78, silhouetteH: 1.14 },
        missionElite: { label: "센놈",   sizeRatio: 1.08, tint: "#f0abfc", ringColor: "#c026d3", badgeShape: "shield",  silhouetteW: 1.12, silhouetteH: 1.04 },
        gold:         { label: "황금",   sizeRatio: 0.84, tint: "#fef08a", ringColor: "#facc15", badgeShape: "star",    silhouetteW: 0.95, silhouetteH: 1.00 },
        miniboss:     { label: "정예",   sizeRatio: 1.30, tint: "#fed7aa", ringColor: "#f59e0b", badgeShape: "crown",   silhouetteW: 1.06, silhouetteH: 1.06 },
        boss:         { label: "보스",   sizeRatio: 1.92, tint: "#ffffff", ringColor: "#ef4444", badgeShape: "boss",    silhouetteW: 1.06, silhouetteH: 1.08 },
      },
      // A-3) 보스 등장 연출 ("⚠️ BOSS [이름]" + 크고 독특한 외형)
      bossIntro: {
        enabled: true,
        prefix: "⚠️ BOSS",
        durationSec: 2.6,
        showOuterRing: true,
        showCrown: true,
      },
      // B) 팝업·텍스트 정리 (화면 범벅 차단!)
      popups: {
        maxConcurrentFloatTexts: 10,       // 동시 플로팅/데미지 텍스트 상한 (겹쳐 쌓임 금지!)
        maxConcurrentPopups: 1,            // 동시 상단 배너/알림 수 상한
        suppressKillStreaks: true,         // 중복/불필요 킬스트릭 대형 배너 제거 (보상/효과는 유지)
        suppressRoutineFloatSpam: true,    // 이벤트·난이도·불필요 중복 플로팅 텍스트 제거
        oneTimeHintsOnly: true,            // 힌트·설명은 최초 1회만 표시 (저장 후 반복 금지!)
        bannerScale: 0.82,                 // 상단 이벤트 배너 크기 축소 배율
        bannerCooldownSec: 6.0,            // 일반 배너 재표시 최소 간격 (빈도 감소)
        eventCardCompact: true,            // 돌발 이벤트 카드 초슬림 1줄 모드 (화면 가림 최소화!)
      },
      // C) 위험 가독성 (HP 위험 경고 + 피격 방향 표시!)
      danger: {
        lowHpThreshold: 0.30,              // HP 30% 이하 시 위험 경고 발동
        lowHpVignetteEnabled: true,        // 화면 가장자리 붉은 심장박동 경고 ON
        lowHpVignetteMaxAlpha: 0.54,       // 붉은 가장자리 최대 투명도
        lowHpSoundEnabled: true,           // HP 위험 경고음 ON
        lowHpSoundIntervalSec: 1.35,       // 경고음 반복 간격 (초)
        hitIndicatorEnabled: true,         // 피격 방향 화살표 표시 ON ("누가 어느 쪽에서 때렸는지!")
        hitIndicatorDurationSec: 1.05,     // 피격 방향 화살표 유지 시간 (초)
        hitIndicatorMaxCount: 4,           // 동시 피격 방향 화살표 상한
      },
    },

    // ===== 🏛️ 스테이지별 공공 랜드마크 배치 (귀여운 로우폴리 배경 장식 · 충돌 0% · 상단 HUD 가림 0% · 위치/크기 100% Config 제어!) =====
    landmarks: {
      enabled: true,
      byStage: {
        // 1-1 하노이 골드마크: 만다라 분수광장(기존) + 광장 좌측 연꽃 빛 정자
        goldmark: [
          { id: "gm_lotus_pavilion", type: "lotus_pavilion", label: "만다라 연꽃 빛 정자", x: 825, y: 535, scale: 1.05, rotY: 0.25, enabled: true },
        ],
        // 1-2 하노이: 호안끼엠 거북탑 + 서호 연꽃 정자·붉은 다리
        hotungmau: [
          { id: "hn_turtle_tower", type: "turtle_tower", label: "호안끼엠 거북탑", x: 800, y: 545, scale: 1.08, rotY: 0.28, enabled: true },
          { id: "hn_west_lake", type: "west_lake_bridge", label: "서호·붉은 다리 정자", x: 1495, y: 550, scale: 1.04, rotY: -0.28, enabled: true },
        ],
        // 1-3 사파: 계단식 논 언덕 + 판시판 정상 봉우리
        sapa: [
          { id: "sp_terraces", type: "rice_terraces", label: "사파 계단식 논", x: 795, y: 545, scale: 1.10, rotY: 0.28, enabled: true },
          { id: "sp_fansipan", type: "fansipan_peak", label: "판시판 정상 봉우리", x: 1495, y: 545, scale: 1.12, rotY: -0.22, enabled: true },
        ],
        // 1-4 달랏: 크레이지하우스풍 동화 나무집 + 수국 꽃밭 정원
        dalat: [
          { id: "dl_fairy_house", type: "fairy_house", label: "달랏 동화 나무집", x: 805, y: 545, scale: 1.10, rotY: 0.25, enabled: true },
          { id: "dl_flower_garden", type: "flower_garden", label: "달랏 수국 꽃밭", x: 1485, y: 555, scale: 1.08, rotY: -0.22, enabled: true },
        ],
        // 1-5 냐짱: 회전 해변 대관람차 + 산호 해변 등대
        nhatrang: [
          { id: "nt_ferris", type: "ferris_wheel", label: "냐짱 해변 대관람차", x: 795, y: 550, scale: 1.12, rotY: 0.30, enabled: true },
          { id: "nt_beach_lighthouse", type: "beach_lighthouse", label: "냐짱 산호 해변 등대", x: 1495, y: 550, scale: 1.08, rotY: -0.25, enabled: true },
        ],
        // 1-6 호치민: 벤탄시장 시계탑 + 노트르담 성당풍 쌍둥이 첨탑
        hochiminh: [
          { id: "hcm_benthan", type: "benthan_clock", label: "벤탄시장 시계탑", x: 800, y: 550, scale: 1.08, rotY: 0.25, enabled: true },
          { id: "hcm_cathedral", type: "twin_cathedral", label: "붉은 벽돌 쌍둥이 첨탑 성당", x: 1495, y: 550, scale: 1.08, rotY: -0.25, enabled: true },
        ],
        // 1-7 푸꾸옥: 해상 케이블카 + 거대 진주 조개
        phuquoc: [
          { id: "pq_cable_car", type: "cable_car", label: "푸꾸옥 해상 케이블카", x: 795, y: 550, scale: 1.08, rotY: 0.22, enabled: true },
          { id: "pq_giant_pearl", type: "giant_pearl", label: "푸꾸옥 거대 진주 조개", x: 1495, y: 555, scale: 1.10, rotY: -0.26, enabled: true },
        ],
        // SP 겨울 눈밭 마을: 눈사람 이글루 마을 + 반짝이는 겨울 트리
        snow: [
          { id: "sn_igloo", type: "snow_igloo", label: "겨울 눈마을 이글루", x: 805, y: 555, scale: 1.12, rotY: 0.30, enabled: true },
          { id: "sn_winter_tree", type: "winter_tree", label: "반짝이는 겨울 트리", x: 1485, y: 545, scale: 1.12, rotY: -0.20, enabled: true },
        ],
      },
    },

    // ===== 🗺️ 맵 이동 가능 영역 & 스테이지별 녹지(정원) 충돌 Config (A안: 열기 기본 / B안: 울타리+막힘 즉시 비교!) =====
    mapCollision: {
      defaultGreenZoneCollision: false, // 기본 "열기": 잔디/정원/녹지 위 자유 이동! (시각 잔디·조경 나무는 유지)
      byStage: {
        goldmark:  { greenZoneCollision: false }, // 1-1 하노이 골드마크 (정원/녹지 자유 이동!)
        hotungmau: { greenZoneCollision: false }, // 1-2 하노이 호뚱머우
        sapa:      { greenZoneCollision: false }, // 1-3 사파
        dalat:     { greenZoneCollision: false }, // 1-4 달랏
        nhatrang:  { greenZoneCollision: false }, // 1-5 냐짱
        hochiminh: { greenZoneCollision: false }, // 1-6 호치민
        phuquoc:   { greenZoneCollision: false }, // 1-7 푸꾸옥
        snow:      { greenZoneCollision: false }, // SP 눈밭 마을
      },
      // 보이는 3D 구조물과 실제 물리 충돌 박스 1:1 정합 (보이지 않는 투명 여백 벽 0%!)
      shrinkRatio: {
        building: { w: 0.84, h: 0.84 }, // 빌딩/건물 실제 외벽 정합
        fence:    { w: 0.86, h: 0.48 }, // 화단/울타리 실제 두께 정합 (슬림화 — 갇힘 방지)
        prop:     { w: 0.50, h: 0.46 }, // 분수대/파라솔/상자 실제 바닥 크기 정합
        green:    { w: 0.72, h: 0.72 }, // (B안: greenZoneCollision=true일 때 적용되는 울타리 영역)
      },
      showGreenBoundaryWhenSolid: true, // B안(녹지 충돌 ON) 시 3D/2D 울타리 경계 자동 표시 (보이는 것 = 막힌 것 일치!)
    },

    // ===== 🔕 인게임 설명/알림 미니멀 모드 (화면 가리는 긴 설명 배너·말풍선 도배 차단! 전부 Config 조절 가능!) =====
    hudNotices: {
      minimalMode: true,             // true = 핵심 순간만 아주 짧게 표시 (설명 도배 전면 차단!)
      maxBannerDurationSec: 1.65,    // 배너 최대 유지 시간 상한 (초)
      showStartBanner: false,        // 출격 직후 긴 시작 설명 배너 OFF
      showAutoSaveBanner: false,     // 자동저장 완료 배너 OFF
      showRoutineEvents: false,      // 웨이브/Act/레벨마일스톤/황금오리/피버/무기설명/유물긴설명/미션긴설명 배너 OFF
      showOrbitTooltip: false,       // 영웅 머리 위 회전무기 긴 알약 툴팁 OFF
      showMissionWorldLabels: false, // 3D 전투장 한가운데 큰 미션 설명 말풍선 OFF (바닥 링·기둥·상단 1줄만 유지!)
      showRearWarningBadge: false,   // 하단 "⚠️ 뒤에서 접근!" 텍스트 배지 OFF (엣지 글로우만 유지)
      showArcBarInGame: false,       // 상단 2층 "기·탐색/난이도/미니보스" 바 숨김 → 시야 넓게 개방!
    },

    // ===== 🐾 펫(동료) 시스템 — 🐷 돼지(수집) · 🦇 박쥐(흡혈) · 🐝 벌(연사) 3종 (전부 Config 노출 · Lv.1~5 성장 · 기본 1슬롯→확장 2슬롯!) =====
    pets: {
      enabled: true,
      defaultEquipSlots: 1,           // 기본 장착 슬롯 수 (1마리)
      maxEquipSlots: 2,               // 확장 시 최대 동시 장착 슬롯 수 (2마리 — 선택 전략!)
      slotExpandCost: 220,            // 2번째 펫 슬롯 확장 비용 (골드)
      followRadiusPx: 64,             // 플레이어 주위 기본 추종 거리 (px)
      followSpeed: 6.6,               // 기본 추종 이동 속도
      dpsCapRatio: 0.28,              // ★ 밸런스 안전장치: 전투 펫 보조 DPS가 플레이어 기본 화력의 28%를 넘지 않게 제한!
      maxHealPerSecRatio: 0.025,      // ★ 밸런스 안전장치: 박쥐 흡혈 회복 상한 (초당 최대 HP의 2.5% 이내)
      list: [
        {
          id: "pet_pig",
          species: "pig",             // 3D/2D 귀여운 통통 핑크 아기 돼지 모델
          role: "collector",          // 수집 펫
          name: "꿀꿀 돼지",
          title: "🐷 코인·보석 수집 펫",
          desc: "통통 따라다니며 코인과 경험치 보석을 넓은 범위에서 자동 수집해요!",
          icon: "🐷",
          auraColor: "#f472b6",
          unlockMethod: "free",       // "free" (기본 지급) | "gold" (골드 영입)
          unlockCost: 0,
          maxLv: 5,
          upgradeCosts: [90, 150, 230, 340],         // Lv.1→2, 2→3, 3→4, 4→5 강화 비용 (골드)
          collectRadiusByLv: [350, 410, 470, 540, 620], // Lv.1~5 자동 수집 탐색 반경 (px)
          collectSpeedByLv:  [8.4, 9.2, 10.0, 11.0, 12.2], // Lv.1~5 회수 이동 속도
          magnetPullByLv:    [160, 185, 210, 240, 275], // Lv.1~5 펫 미니 자석 반경 (px)
          goldBonusByLv:     [0.0, 0.04, 0.08, 0.12, 0.18], // Lv.1~5 수집 코인 보너스
        },
        {
          id: "pet_bat",
          species: "bat",             // 3D/2D 동글동글 귀여운 보라 아기 박쥐 모델 (안 무섭게!)
          role: "vampire",            // 흡혈 펫 (자동 공격 + 명중 시 플레이어 체력 소량 회복!)
          name: "반짝 박쥐",
          title: "🦇 흡혈·회복 펫",
          desc: "가까운 적을 자동 공격하고, 명중 시 꼬룡이 체력을 소량 회복시켜요!",
          icon: "🦇",
          auraColor: "#c084fc",
          unlockMethod: "gold",
          unlockCost: 120,            // 120G로 도감 영입
          maxLv: 5,
          upgradeCosts: [110, 175, 260, 380],
          damageByLv:         [26, 35, 46, 58, 72],       // Lv.1~5 흡혈탄 데미지 (보조 화력)
          healOnHitByLv:      [18, 25, 34, 44, 56],       // Lv.1~5 명중당 플레이어 체력 회복량 (라이프스틸!)
          attackIntervalByLv: [1.15, 1.05, 0.95, 0.86, 0.78], // Lv.1~5 공격 간격 (초)
          attackRangeByLv:    [310, 335, 360, 385, 415],  // Lv.1~5 자동 조준 사거리 (px)
          bulletSpeed: 9.6,
          bulletColor: "#c084fc",
        },
        {
          id: "pet_bee",
          species: "bee",             // 3D/2D 통통 노랑-검정 아기 꿀벌 모델
          role: "rapid",              // 연사 펫 (낮은 데미지 · 빠른 연사 DPS 보조!)
          name: "윙윙 꿀벌",
          title: "🐝 고속 연사 펫",
          desc: "가까운 적에게 작은 침을 빠르게 연사해 전투 DPS를 보조해요!",
          icon: "🐝",
          auraColor: "#facc15",
          unlockMethod: "gold",
          unlockCost: 160,            // 160G로 도감 영입
          maxLv: 5,
          upgradeCosts: [120, 190, 280, 400],
          damageByLv:         [14, 19, 25, 32, 40],       // Lv.1~5 낮은 단발 데미지
          attackIntervalByLv: [0.46, 0.40, 0.35, 0.30, 0.26], // Lv.1~5 빠른 연사 간격 (초!)
          attackRangeByLv:    [330, 355, 380, 405, 435],  // Lv.1~5 사거리 (px)
          bulletSpeed: 12.6,
          bulletColor: "#fde047",
        },
      ],
    },

    // ===== 📱 모바일 가로화면 시야/전체화면 & 영웅 가시성 설정 (100% Config 주도!) =====
    viewport: {
      compactLandscapeMaxHeight: 520,   // 모바일 가로화면 판정 최대 세로 픽셀
      vamp3dLandscapeFov: 48,           // 모바일 가로 3D 뱀서뷰: 균형 잡힌 시야 + 또렷한 캐릭터!
      vamp3dLandscapeDistMult: 0.95,    // 모바일 가로 3D 뱀서뷰 카메라 거리 배율
      vamp3dLandscapeHeightMult: 0.94,  // 모바일 가로 3D 뱀서뷰 카메라 높이 배율
      tps3dLandscapeFov: 52,            // 모바일 가로 3D 백뷰 화각
      tps3dLandscapeDistMult: 0.94,
      tps3dLandscapeHeightMult: 0.95,
      landscapeHeroScale: 0.74,         // 모바일 가로 3D 우리 캐릭터 아담·귀여운 적정 비율 (V21의 정확히 절반!)
      landscapeHero2dScale: 0.64,       // 모바일 가로 2D 우리 캐릭터 적정 비율 (V21의 절반!)
      topViewLandscapeScale: 0.96,      // 모바일 가로 2D 탑뷰 배율
      autoFullscreenOnStart: true,      // 터치 기기 출격 시 전체화면 자동 시도
      bannerTopCompact: 52,             // 모바일 가로 배너 Y 위치 (중앙 캐릭터 가림 방지)
      streakTopCompact: 80,             // 모바일 가로 킬스트릭 Y 위치
      waypointRadiusCompact: 14,        // 모바일 가로 방향표시 크기
    },

    // ===== 🎬 Phase B: 런 기승전결(Arc) & 초반 완만 → 후반 대군단 "떼로 쓸기" 리젠 커브 + 상한 =====
    runArc: {
      durationSec: 180,                  // 표준 런 길이 (초)
      difficultyStepSec: 25,             // 25초마다 난이도 티어 +1 상승 (완만한 커브)
      hpScalePerStep: 0.09,              // 티어당 적 체력 +9%
      dmgScalePerStep: 0.05,             // 티어당 적 공격력 +5%
      spdScalePerStep: 0.02,             // 티어당 이동속도 +2%
      spawnRateScalePerStep: 0.04,       // 티어당 스폰 속도 부드러운 가속 커브
      minSpawnIntervalSec: 0.50,         // ★ 리젠 간격 하한 (초) — 폭주 방지 + 후반 떼로 쓸기 쾌감 유지!
      maxAlivePerStep: 2,                // 티어당 동시 최대 적 +2마리 (커브로 점진 증가!)
      maxAliveCap: 54,                   // ★ 동시 최대 적 상한 — 후반 대군단 떼로 쓸기 쾌감 100% 보존 + 폭주 상한!
      miniBossScheduleSec: [55, 115],    // 1차·2차 미니보스 출격 시각 (초)
      finalBossTimeSec: 170,             // 끝판 보스 강림 시각 (초) — 3미션+목표레벨 달성 시 조기 소환도 가능!
      miniBossHpMult: 7.5,               // 일반 적 대비 미니보스 체력 배수
      miniBossDmgMult: 1.20,             // 일반 적 대비 미니보스 공격력 배수
      miniBossRewardGold: 130,           // 미니보스 격파 기본 골드
      acts: [
        { id: "act1", startSec: 0,   badge: "🌱 기 · 탐색",     title: "카이팅하며 능력을 모아보세요!", color: "#38bdf8" },
        { id: "act2", startSec: 55,  badge: "⚔️ 승 · 미니보스", title: "1차 미니보스 출현! 격파하고 보물상자를 챙기세요!", color: "#f59e0b" },
        { id: "act3", startSec: 115, badge: "🔥 전 · 대군단",   title: "대군단 돌입 & 2차 미니보스 강림! 떼로 쓸어담으세요!", color: "#f97316" },
        { id: "act4", startSec: 170, badge: "👑 결 · 끝판보스", title: "끝판 보스를 격파해 명소를 해방하세요!!", color: "#ef4444" },
      ],
    },

    // ===== 🎚️ 난이도 선택 시스템 (🐣🐣 아기 모드 · 🐥🐥 보통 · 🦖🦖 용사 모드) =====
    // ※ 바뀌는 건 오직 4가지 배율(스폰속도, 동시적수상한, 적체력, 적데미지)만! 맵·무기·구조는 100% 동일!
    difficulties: {
      defaultId: "easy",              // 기본값: 처음 켜면 쉬운 쪽 (🐣🐣 아기 모드) — "easy" | "normal" | "hard"
      list: [
        {
          id: "easy",
          icon: "🐣🐣",
          name: "아기 모드",
          shortName: "🐣🐣아기",
          subLabel: "쉬움",
          stars: "⭐",
          color: "#4ade80",
          desc: "적이 천천히 적게 나오고 약해요! 6세+ 어린이·입문자 추천!",
          spawnSpeedMult: 0.70,       // 스폰속도 배율 (0.70 = 30% 느리게 리젠)
          maxEnemiesMult: 0.65,       // 동시적수상한 배율 (0.65 = 화면 동시 적 수 적게)
          enemyHpMult: 0.65,          // 적체력 배율 (0.65 = 적 HP 65%)
          enemyDmgMult: 0.60,         // 적데미지 배율 (0.60 = 적 공격력 60%)
        },
        {
          id: "normal",
          icon: "🐥🐥",
          name: "보통",
          shortName: "🐥🐥보통",
          subLabel: "중간",
          stars: "⭐⭐",
          color: "#facc15",
          desc: "적당한 속도와 수로 신나게 카이팅하는 표준 밸런스!",
          spawnSpeedMult: 1.00,       // 스폰속도 배율 (표준 1.0배)
          maxEnemiesMult: 1.00,       // 동시적수상한 배율 (표준 1.0배)
          enemyHpMult: 1.00,          // 적체력 배율 (표준 1.0배)
          enemyDmgMult: 1.00,         // 적데미지 배율 (표준 1.0배)
        },
        {
          id: "hard",
          icon: "🦖🦖",
          name: "용사 모드",
          shortName: "🦖🦖용사",
          subLabel: "어려움",
          stars: "⭐⭐⭐",
          color: "#f87171",
          desc: "강한 적들이 빠르게 대군단으로 몰려와요! 짜릿한 도전!",
          spawnSpeedMult: 1.28,       // 스폰속도 배율 (1.28 = 28% 빠르게 리젠)
          maxEnemiesMult: 1.25,       // 동시적수상한 배율 (1.25 = 동시 적 수 +25%)
          enemyHpMult: 1.40,          // 적체력 배율 (1.40 = 적 HP 140%)
          enemyDmgMult: 1.35,         // 적데미지 배율 (1.35 = 적 공격력 135%)
        },
      ],
    },

    // ===== 📖 첫 플레이 점진적 가이드 / 튜토리얼 (레벨 5까지 "한 번에 하나씩" · 6세+ 키즈 직관 · 100% Config 제어!) =====
    tutorial: {
      enabled: true,
      autoStartFirstPlay: true,         // 최초 플레이(tutorialDone === false) 시 자동 시작!
      maxGuideLevel: 5,                 // 레벨 5까지 점진적 안내 (Lv.6+ 되면 자동 종료)
      showBilingualSub: true,           // 한·베 이중언어 짧은 자막 동시 표시 ON/OFF
      damageMultDuringTutorial: 0.35,   // 가이드 진행 중 적 데미지 완화 (어린이 보호)
      minHpRatioDuringTutorial: 0.35,   // 가이드 진행 중 체력 35% 미만 보호
      firstCompleteBonusGold: 50,       // 최초 가이드 완료 선물 (+50G)
      guideCharacter: {
        id: "pig_guide",
        icon: "🐷",
        name: { ko: "꿀꿀 가이드", vi: "Heo Hướng Dẫn", en: "Piggy Guide" },
      },
      // ★ 각 단계별 on/off(enabled), 표시 시점(trigger / minLevel / maxLevel / delaySec), 한·베·영 텍스트 전부 Config 노출!
      steps: [
        {
          id: "move",
          enabled: true,
          trigger: "start",             // 시점: 게임 시작 직후
          minLevel: 1,
          maxLevel: 5,
          delaySec: 0.25,
          icon: "🕹️",
          arrowLabel: { ko: "👇 여기를 움직여!", vi: "👇 Di chuyển ở đây!", en: "👇 Move here!" },
          title: { ko: "조이스틱으로 움직여!", vi: "Di chuyển bằng cần gạt!", en: "Move with the joystick!" },
          text: { ko: "여기를 움직이면 공격은 자동으로 나가요!", vi: "Đẩy nút này để đi, rồng sẽ tự động đánh!", en: "Move here — attacks fire automatically!" },
          goalType: "move",
          goalTarget: 85,
          highlightIds: ["joystick-zone"],
          pointerTargetId: "joystick-zone",
        },
        {
          id: "kite",
          enabled: true,
          trigger: "enemies_near",      // 시점: 적이 몰려올 때 (카이팅 유도!)
          minLevel: 1,
          maxLevel: 5,
          delaySec: 2.0,
          nearEnemyCount: 2,
          nearEnemyDistPx: 320,
          fallbackAfterSec: 6.0,
          icon: "🏃",
          arrowLabel: { ko: "👇 움직여서 피해!", vi: "👇 Chạy né & Lướt!", en: "👇 Kite & Dash!" },
          title: { ko: "가만히 있지 말고 움직여서 피해!", vi: "Đừng đứng yên! Hãy chạy né quái!", en: "Keep moving — kite the horde!" },
          text: { ko: "적이 몰리면 빙글빙글 유인하고, 위험할 땐 🏃 대시!", vi: "Quái đông thì chạy vòng dụ quái, bấm 🏃 để né!", en: "Lead enemies in circles & tap 🏃 Dash if cornered!" },
          goalType: "kite",
          goalTarget: 115,
          highlightIds: ["joystick-zone", "btn-dash"],
          pointerTargetId: "btn-dash",
        },
        {
          id: "gems",
          enabled: true,
          trigger: "gems_dropped",      // 시점: 보석 드롭 시 (없으면 근처에 연습 보석 생성)
          minLevel: 1,
          maxLevel: 5,
          delaySec: 2.0,
          gemSpawnCount: 4,
          gemSpawnRadiusPx: 125,
          fallbackAfterSec: 5.0,
          icon: "💎",
          arrowLabel: { ko: "👇 보석 → 레벨업!", vi: "👇 Ngọc → Lên cấp!", en: "👇 Gems → Lv UP!" },
          title: { ko: "보석 주우면 레벨업!", vi: "Nhặt ngọc để lên cấp!", en: "Grab gems to level up!" },
          text: { ko: "반짝 보석을 주우면 아래 EXP 바가 차서 레벨업해요!", vi: "Nhặt ngọc lấp lánh để đầy thanh EXP và lên cấp!", en: "Collect glowing gems to fill the EXP bar!" },
          goalType: "gems",
          goalTarget: 2,
          highlightIds: ["hud-exp-txt"],
          pointerTargetId: "hud-exp-txt",
        },
        {
          id: "levelup_pick",
          enabled: true,
          trigger: "levelup_modal",     // 시점: 레벨업 모달이 실제로 열렸을 때!
          minLevel: 2,
          maxLevel: 5,
          icon: "⭐",
          arrowLabel: { ko: "👇 3장 중 1장 꾹!", vi: "👇 Chọn 1 trong 3 thẻ!", en: "👇 Tap 1 of 3 cards!" },
          title: { ko: "레벨업! 능력 3개 중 1개 선택!", vi: "Lên cấp! Chọn 1 trong 3 kỹ năng!", en: "Level Up! Pick 1 of 3 powers!" },
          text: { ko: "아래 카드 3장 중 마음에 드는 걸 꾹 눌러 강해져요!", vi: "Chạm 1 trong 3 thẻ bên dưới để mạnh hơn nhé!", en: "Tap one of the 3 cards below to grow stronger!" },
          goalType: "levelup_pick",
          goalTarget: 1,
          highlightIds: ["lvup-choices"],
          pointerTargetId: null,        // 레벨업 모달 내부 전용 말풍선(#lvup-tut-guide) 사용!
        },
        {
          id: "pet_ult",
          enabled: true,
          trigger: "pet_or_ult",        // 시점: 레벨 2~5 + 레벨업 이후 필살기/펫 소개 (에너지 100% 충전 선물!)
          minLevel: 2,
          maxLevel: 5,
          delaySec: 2.2,
          grantFullUltEnergy: true,
          fallbackAfterSec: 4.5,
          icon: "🐉",
          arrowLabel: { ko: "👇 필살기 꾹!", vi: "👇 Bấm tuyệt chiêu!", en: "👇 Tap ULT!" },
          title: { ko: "🐷 펫 친구 & 🐉 필살기 쓰기!", vi: "🐷 Thú cưng & 🐉 Tuyệt chiêu ULT!", en: "🐷 Pet Buddy & 🐉 Ultimate!" },
          text: { ko: "🐷 돼지 펫이 보석을 같이 줍고, 🐉 ULT 버튼을 누르면 4형제 필살기!", vi: "🐷 Heo giúp nhặt ngọc! Bấm 🐉 ULT để tung chiêu 4 anh em!", en: "🐷 Piggy collects gems! Tap 🐉 ULT for 4-Dragon Super!" },
          goalType: "ult",
          goalTarget: 1,
          highlightIds: ["btn-ult"],
          pointerTargetId: "btn-ult",
        },
      ],
    },

    // ===== 🗺️ 적 추적 / 구역 어그로 Config (기본값: 다 몰림 유지 = 뱀서 카이팅 핵심!) =====
    enemyAggro: {
      enabled: false,                    // ★ 기본 OFF: 전방위 추적 유지 → 카이팅 + 떼로 쓸어담기 쾌감 보존! (필요시 true로 실험 가능)
      aggroRadiusPx: 390,
      deaggroRadiusPx: 640,
      patrolRadiusPx: 115,
      patrolSpeedMult: 0.42,
      returnSpeedMult: 0.72,
      aggroOnDamage: true,
      allyAlertRadiusPx: 135,
      bossAggroRadiusPx: 760,
    },
    spawnControl: {
      initialEnemyCount: 8,              // 시작 시 화면 외곽(320~440px)에 8마리 — 초반 완만하게 카이팅 시작!
      initialPlayerSafeRadiusPx: 320,    // 시작 시 플레이어 반경 320px 이내 안전 지대 보장!
      initialZoneGroups: 0,              // (enemyAggro=true 실험 시에만 구역 분산 사용)
      initialGroupSize: 2,
      zoneSpreadChance: 0.0,             // ★ 기본 0%: 시야 바깥 원형 링에서 사방 합류 → 카이팅 떼 형성!
      waveMinDistPx: 390,                // 주기 리젠 최소 거리 (코앞 갑툭튀 금지!)
      captureSurgeIntervalSec: 1.85,     // 미션 점령 중 추가 스폰 간격
      captureSurgeMaxAlive: 42,          // 미션 점령 중 추가 스폰 상한
    },

    // ===== 🎉 돌발 현장 이벤트 시스템 (컴팩트 카드 + 빈도 절제 + 명확한 보상!) =====
    fieldEvents: {
      enabled: true,
      firstEventSec: 38,                 // 첫 이벤트 등장 시각 (초 — 초반 화면 깔끔!)
      intervalMinSec: 54,                // 이벤트 간 최소 간격 (초 — 배너 빈도 감소!)
      intervalMaxSec: 68,                // 이벤트 간 최대 간격 (초)
      supplyDurationSec: 25,             // 공중 보급상자 유지 시간 (초)
      supplyGoldBase: 100,               // 공중 보급 기본 골드
      supplyHealPct: 0.30,               // 공중 보급 HP 회복 비율
      goldRushCount: 3,                  // 황금 오리 행진 마릿수
      goldRushDurationSec: 22,           // 황금 오리 행진 이벤트 카드 표시 시간
      starFeverDurationSec: 12,          // 별빛 피버 타임 지속 시간 (골드·EXP 2배 + 공속 +25%!)
      starFeverBonusMobs: 5,             // 별빛 피버 보너스 보석 적 마릿수 (적당한 5마리!)
    },

    // ===== 🪐 회전 무기 (Orbit Weapon — 회전 수호성! 진짜 공격·Lv.1~5 업그레이드·궤도 표시·XP보석과 100% 시각 차별화!) =====
    orbitWeapon: {
      enabled: true,
      startLv: 1,                     // 출격 시 시작 레벨 (1 = 시작부터 회전 수호성 Lv.1 장착, 0 = 레벨업 획득 시 첫 등장)
      shape: "star_blade",            // "star_blade" (4날 빛나는 회전 수리검) | "guardian_orb" (글로우 에너지 링 구체) | "mini_dragon" (미니 수호 친구)
      showTrack: true,                // 공전 궤도(도는 길) 은은히 표시 ON/OFF
      trackOpacity: 0.30,             // 공전 궤도 투명도
      firstAppearLabel: "🪐 회전 수호성! 닿는 적 자동 공격!",
      firstAppearDurationSec: 3.0,    // 첫 등장 라벨/툴팁 표시 시간 (초)
      countByLv: [2, 3, 4, 5, 6],     // Lv.1~5 회전체 개수 (+1씩 증가)
      rotSpeedByLv: [3.2, 3.7, 4.3, 4.9, 5.6], // Lv.1~5 회전 속도 (rad/s)
      radiusByLv: [96, 104, 112, 120, 128],    // Lv.1~5 공전 반경 (px)
      sizeByLv: [1.0, 1.12, 1.25, 1.38, 1.52], // Lv.1~5 회전체 크기 배율
      damageByLv: [78, 115, 160, 215, 285],    // Lv.1~5 접촉 데미지
      hitCooldownSec: 0.24,           // 적별 접촉 피격 쿨다운 (초)
      // ★ XP 보석(파랑/초록 다이아)·황금코인(노랑 동전)과 색·모양을 완전히 구분한 영웅별 속성 무기 팔레트!
      colorByHero: {
        kkoryong:   { core: "#ff6b2b", glow: "#fde047", rim: "#ffffff", track: "#fb923c" }, // 파이어 오렌지 수호별
        gwiryeong:  { core: "#06b6d4", glow: "#e0f2fe", rim: "#ffffff", track: "#22d3ee" }, // 크리스탈 아이스 블레이드
        naryong:    { core: "#a855f7", glow: "#f5d0fe", rim: "#ffffff", track: "#c084fc" }, // 성운 바이올렛 수호성
        ttungryong: { core: "#f43f5e", glow: "#ffe4e6", rim: "#ffffff", track: "#fb7185" }, // 로즈 마그마 수호별
      },
    },

    // ===== 🌍 월드맵 진출 목표 레벨 & 🐉 영웅 레벨 외형 진화 5단계 (무기능 장식 구체 제거 → 진짜 공격하는 orbitWeapon으로 일원화!) =====
    worldMapGoalLv: 80,
    heroTiers: [
      { tier: 1, minLv: 1,  scale: 1.00, crown: 0, wings: 0, orbs: 0, halo: false, color: "#38bdf8", name: { ko: "🌱 수습 탐험가", vi: "🌱 Thám Hiểm Nhí", en: "🌱 Novice Explorer" } },
      { tier: 2, minLv: 10, scale: 1.08, crown: 0, wings: 0, orbs: 0, halo: false, color: "#4ade80", name: { ko: "⚡ 전사 각성",   vi: "⚡ Chiến Binh Thức Tỉnh", en: "⚡ Awakened Warrior" } },
      { tier: 3, minLv: 25, scale: 1.16, crown: 1, wings: 1, orbs: 0, halo: false, color: "#f59e0b", name: { ko: "🔥 기사단장 진화", vi: "🔥 Đội Trưởng Rồng", en: "🔥 Dragon Captain" } },
      { tier: 4, minLv: 45, scale: 1.24, crown: 2, wings: 2, orbs: 0, halo: false, color: "#c084fc", name: { ko: "👑 영웅 군주 진화", vi: "👑 Vua Rồng Anh Hùng", en: "👑 Heroic Sovereign" } },
      { tier: 5, minLv: 70, scale: 1.32, crown: 2, wings: 2, orbs: 0, halo: true,  color: "#facc15", name: { ko: "🌟 신화 드래곤 로드", vi: "🌟 Thần Rồng Tối Thượng", en: "🌟 Mythic Dragon Lord" } },
    ],

    // ===== 🌐 3개 국어 다국어 사전 (한국어 / Tiếng Việt / English) =====
    i18n: {
      ko: {
        lobbyTag: "✈️ 꼬룡이 베트남 대장정 (Lv.1→80+) · 3D 서바이벌",
        lobbyTitle: "꼬룡이 서바이벌!",
        recRank: "탐험", recKills: "최다", recTime: "최장",
        worldMasterDone: "🌍 Lv.80+ 월드맵 진출 마스터 달성!!",
        worldMasterNext: "🌍 월드맵 진출 목표: Lv.80 (현재 Lv.{lv})",
        nextStageLbl: "🔒 다음 명소: {name} (Lv.{lv})",
        camVamp: "⚔️ 3D 뱀서뷰 (58°)", camTps: "🚶 3D 백뷰 (28°)", camTop: "🗺️ 탑뷰 (90°)",
        armoryTitle: "🛠️ 영구 강화 아모리 (골드로 영웅을 영구 강화!)",
        btnStart: "🔥 서바이벌 출격!!",
        btnResume: "▶️ 저장된 탐험 이어하기!",
        btnReset: "🔄 처음부터",
        btnResetConfirm: "⚠️ 정말 초기화? 한번 더!",
        btnResetDone: "🔄 처음(Lv.1)부터 다시 시작 준비 완료!",
        btnFs: "⛶ 전체화면", btnFsOn: "🗗 전체화면 ON",
        btnRotate: "🔄 가로회전", btnRotateOn: "📱 세로복귀",
        zaloRotateTip: "📱 아이폰 Zalo/카톡은 자동 가로회전이 막혀있어요! [🔄 90° 가로화면 켜기]를 누르면 바로 가로로 즐길 수 있어요!",
        eduTag: "📚 꼬룡이 베트남 여행 도감 · 한·베 이중언어",
        eduWordLbl: "🗣️ 오늘의 베트남어",
        eduBossLbl: "👑 이번 지역 보스 특기",
        eduStartBtn: "🚀 신나게 탐험 출발!!",
        btnQuests: "🎯 퀘스트", btnBackup: "💾 백업",
        kakaoOpen: "🚀 주소창·하단바 없이 시원한 전체화면으로 열기 (크롬/기본브라우저)",
        saveAuto: "💾 자동저장 ON",
        lvupTitle: "⭐ Lv.{lv} 달성! 마음에 드는 능력을 고르세요!",
        goTitle: "❄️ 전투 결과",
        btnRetry: "🔄 바로 다시 출격!", btnChangeHero: "🐉 영웅 변경",
        btnNextStage: "🚀 다음 명소 출격!", btnEndless: "🔥 계속 남아서 무한 파밍하기", btnLobby: "🏠 로비 / 영구 강화",
        lockedWarn: "🔒 이전 명소를 클리어하거나 탐험가 Lv.{lv} 달성 시 [{name}] 명소가 해금됩니다! (현재 Lv.{cur})",
        bossReq: "보스 Lv.{lv}",
        stamped: "🛂 스탬프 획득!",
        tierLbl: "외형 진화",
        armoryNames: { atk: "공격력", hp: "최대 체력", crit: "치명타", magnet: "자석 범위", fever: "피버 가속", greed: "골드·EXP" },
        stageShort: {
          goldmark: "1-1 🏙️ 골드마크", hotungmau: "1-2 🛵 호뚱머우", sapa: "1-3 ⛰️ 사파", dalat: "1-4 🌸 달랏",
          nhatrang: "1-5 🏖️ 냐짱", hochiminh: "1-6 🌆 호치민", phuquoc: "1-7 🏝️ 푸꾸옥", snow: "SP ❄️ 눈밭 마을",
        },
        heroNames: { kkoryong: "꼬룡이", gwiryeong: "귀룡이", naryong: "나룡이", ttungryong: "뚱룡이" },
      },
      vi: {
        lobbyTag: "✈️ Hành Trình Xuyên Việt (Lv.1→80+) · Sinh Tồn 3D",
        lobbyTitle: "Rồng Nhí Sinh Tồn!",
        recRank: "Cấp", recKills: "Kỷ lục", recTime: "Lâu nhất",
        worldMasterDone: "🌍 Đạt Lv.80+ Mở Khóa Bản Đồ Thế Giới!!",
        worldMasterNext: "🌍 Mục tiêu Bản Đồ Thế Giới: Lv.80 (Hiện Lv.{lv})",
        nextStageLbl: "🔒 Tiếp theo: {name} (Lv.{lv})",
        camVamp: "⚔️ Góc 3D Cao (58°)", camTps: "🚶 Góc 3D Sau (28°)", camTop: "🗺️ Nhìn Từ Trên (90°)",
        armoryTitle: "🛠️ Nâng Cấp Vĩnh Viễn (Dùng vàng tăng sức mạnh!)",
        btnStart: "🔥 Xuất Kích Sinh Tồn!!",
        btnResume: "▶️ Tiếp Tục Hành Trình Đã Lưu!",
        btnReset: "🔄 Chơi Lại Từ Đầu",
        btnResetConfirm: "⚠️ Xác nhận xóa? Bấm lại!",
        btnResetDone: "🔄 Đã đặt lại từ đầu (Lv.1)! Sẵn sàng xuất kích!",
        btnFs: "⛶ Toàn Màn Hình", btnFsOn: "🗗 Toàn Màn Hình BẬT",
        btnRotate: "🔄 Xoay Ngang", btnRotateOn: "📱 Về Dọc",
        zaloRotateTip: "📱 Zalo trên iPhone khóa xoay ngang! Bấm [🔄 Bật Màn Hình Ngang 90°] để chơi ngang ngay!",
        eduTag: "📚 Sổ Tay Du Lịch Việt Nam · Song Ngữ Hàn - Việt",
        eduWordLbl: "🗣️ Từ Vựng Hôm Nay",
        eduBossLbl: "👑 Tuyệt Chiêu Boss Khu Vực",
        eduStartBtn: "🚀 Bắt Đầu Thám Hiểm!!",
        btnQuests: "🎯 Nhiệm Vụ", btnBackup: "💾 Sao Lưu",
        kakaoOpen: "🚀 Mở toàn màn hình không thanh địa chỉ (Chrome/Trình duyệt)",
        saveAuto: "💾 Tự động lưu BẬT",
        lvupTitle: "⭐ Đạt Lv.{lv}! Chọn 1 kỹ năng bạn thích!",
        goTitle: "❄️ Kết Quả Trận Đấu",
        btnRetry: "🔄 Chiến Lại Ngay!", btnChangeHero: "🐉 Đổi Rồng Nhí",
        btnNextStage: "🚀 Đến Địa Danh Tiếp Theo!", btnEndless: "🔥 Ở Lại Farm Vô Tận", btnLobby: "🏠 Sảnh / Nâng Cấp",
        lockedWarn: "🔒 Hoàn thành địa danh trước hoặc đạt Lv.{lv} để mở [{name}]! (Hiện Lv.{cur})",
        bossReq: "Boss Lv.{lv}",
        stamped: "🛂 Đã Đóng Dấu!",
        tierLbl: "Tiến Hóa Ngoại Hình",
        armoryNames: { atk: "Tấn Công", hp: "Máu Tối Đa", crit: "Chí Mạng", magnet: "Nam Châm", fever: "Tốc Độ Fever", greed: "Vàng·EXP" },
        stageShort: {
          goldmark: "1-1 🏙️ Goldmark HN", hotungmau: "1-2 🛵 Hồ Tùng Mậu", sapa: "1-3 ⛰️ Sa Pa", dalat: "1-4 🌸 Đà Lạt",
          nhatrang: "1-5 🏖️ Nha Trang", hochiminh: "1-6 🌆 TP.HCM", phuquoc: "1-7 🏝️ Phú Quốc", snow: "SP ❄️ Làng Tuyết",
        },
        heroNames: { kkoryong: "Kkoryong", gwiryeong: "Gwiryeong", naryong: "Naryong", ttungryong: "Ttungryong" },
      },
      en: {
        lobbyTag: "✈️ Vietnam Grand Tour (Lv.1→80+) · 3D Survival",
        lobbyTitle: "Kkoryong Survival!",
        recRank: "Rank", recKills: "Best", recTime: "Time",
        worldMasterDone: "🌍 Lv.80+ World Map Master Unlocked!!",
        worldMasterNext: "🌍 World Map Goal: Lv.80 (Current Lv.{lv})",
        nextStageLbl: "🔒 Next: {name} (Lv.{lv})",
        camVamp: "⚔️ 3D High (58°)", camTps: "🚶 3D Back (28°)", camTop: "🗺️ Top View (90°)",
        armoryTitle: "🛠️ Permanent Armory (Spend Gold to Power Up!)",
        btnStart: "🔥 Start Survival!!",
        btnResume: "▶️ Resume Saved Run!",
        btnReset: "🔄 Reset All",
        btnResetConfirm: "⚠️ Confirm Reset? Tap Again!",
        btnResetDone: "🔄 Reset to Lv.1 complete! Ready for a fresh run!",
        btnFs: "⛶ Fullscreen", btnFsOn: "🗗 Fullscreen ON",
        btnRotate: "🔄 Rotate 90°", btnRotateOn: "📱 Portrait",
        zaloRotateTip: "📱 iPhone Zalo locks landscape! Tap [🔄 Force 90° Landscape] to play wide right here!",
        eduTag: "📚 Vietnam Travel Guide · Korean & Vietnamese",
        eduWordLbl: "🗣️ Vietnamese Word of the Day",
        eduBossLbl: "👑 Boss Signature Move",
        eduStartBtn: "🚀 Let's Explore!!",
        btnQuests: "🎯 Quests", btnBackup: "💾 Save/Backup",
        kakaoOpen: "🚀 Open in Fullscreen Browser without Address Bar (Chrome)",
        saveAuto: "💾 Auto-Save ON",
        lvupTitle: "⭐ Reached Lv.{lv}! Pick an Ability!",
        goTitle: "❄️ Battle Summary",
        btnRetry: "🔄 Play Again!", btnChangeHero: "🐉 Change Dragon",
        btnNextStage: "🚀 Launch Next Landmark!", btnEndless: "🔥 Stay for Endless Farming", btnLobby: "🏠 Lobby / Upgrades",
        lockedWarn: "🔒 Clear the previous landmark or reach Explorer Lv.{lv} to unlock [{name}]! (Now Lv.{cur})",
        bossReq: "Boss Lv.{lv}",
        stamped: "🛂 Stamped!",
        tierLbl: "Visual Tier",
        armoryNames: { atk: "Attack", hp: "Max HP", crit: "Crit Rate", magnet: "Magnet", fever: "Fever Boost", greed: "Gold & EXP" },
        stageShort: {
          goldmark: "1-1 🏙️ Goldmark", hotungmau: "1-2 🛵 Ho Tung Mau", sapa: "1-3 ⛰️ Sa Pa", dalat: "1-4 🌸 Da Lat",
          nhatrang: "1-5 🏖️ Nha Trang", hochiminh: "1-6 🌆 Ho Chi Minh", phuquoc: "1-7 🏝️ Phu Quoc", snow: "SP ❄️ Snow Village",
        },
        heroNames: { kkoryong: "Kkoryong", gwiryeong: "Gwiryeong", naryong: "Naryong", ttungryong: "Ttungryong" },
      },
    },

    // ===== 📈 우리 꼬룡이 레벨 연동 동적 적 강화 (고레벨에서도 긴장감 & 보상 상승!) =====
    levelScaling: {
      hpPerHeroLv: 0.075,        // 꼬룡이 Lv +1당 적 체력 +7.5% (기존 12% -> 완만화)
      dmgPerHeroLv: 0.035,       // 꼬룡이 Lv +1당 적 공격력 +3.5% (기존 5.5% -> 완만화)
      spdPerHeroLv: 0.010,       // 꼬룡이 Lv +1당 적 이속 +1.0%
      maxSpdBonus: 0.25,         // 이속 보너스 상한 (+25%)
      expPerHeroLv: 0.045,       // 꼬룡이 Lv +1당 적 EXP 드롭 +4.5%
      goldPerHeroLv: 0.08,       // 꼬룡이 Lv +1당 적 골드 드롭 +8%
      specialChancePerLv: 0.008, // 꼬룡이 Lv +1당 돌진/저격 변종 확률 +0.8%
      milestones: [5, 10, 15, 20, 25, 30],
    },

    // ===== 🗺️ 베트남 그랜드 월드투어 6대 명소 + 스페셜 설원 (명소별 전용 적/보스 + 레벨 연동 강화!) =====
    stages: [
      {
        id: "goldmark",
        stageNum: 1,
        code: "1-1",
        unlockLv: 1,
        levelBand: "Lv.1~10",
        bossReqLv: 4,
        enemyHpMult: 1.0,
        enemyDmgMult: 1.0,
        clearExpBonus: 650,
        country: "🇻🇳 베트남 북부 · 하노이",
        name: "하노이 골드마크시티",
        shortName: "1-1 🏙️ 골드마크",
        icon: "🏙️",
        stampLabel: "HANOI · GOLDMARK",
        nextStageId: "hotungmau",
        rewardMult: 1.0,
        clearBonusGold: 180,
        arenaImg: "assets/art/goldmark_hanoi_arena.jpg",
        mobImg: "assets/art/enemy_goldmark_mob.png",
        bossImg: "assets/art/boss_goldmark.png",
        mobName: "쓰어다 커피 슬라임",
        mobTrait: { hpBonus: 1.0, spdMult: 1.0, dashBonus: 0.0, sniperBonus: 0.0 },
        hasSnow: false,
        foodDrops: [
          { icon: "🍜", name: "하노이 쌀국수" },
          { icon: "🥖", name: "바삭 반미" },
        ],
        bossName: "👑 골드마크 깜찍 사자탈 왕자",
        bossArchetype: "lion_leap",
        bossPatternHint: "🦁 사자춤 3연속 점프 스매시 + 폭죽 탄막!",
        eduIntro: {
          titleKo: "하노이 골드마크시티 (Hà Nội · Goldmark)",
          titleVi: "Hà Nội — Thủ Đô Ngàn Năm Văn Hiến",
          ko: "하노이는 베트남의 1,000년 수도예요! 골드마크시티엔 기네스북에 오른 반짝이는 모자이크 광장이 있어요.",
          vi: "Hà Nội là thủ đô ngàn năm của Việt Nam! Quảng trường ánh sáng Goldmark có bức tranh ghép gốm siêu đẹp.",
          en: "Hanoi is Vietnam's 1,000-year-old capital! Goldmark City is famous for its sparkling mosaic plaza.",
          viWord: "Xin chào",
          viPron: "씬 짜오",
          koMeaning: "안녕하세요!",
        },
        miniBosses: ["🛡️ 루비광장 커피 대장", "🛡️ 사파이어 사자 수호병"],
        portalLabel: "🚪 호뚱머우 대로행 정문 게이트",
        startBanner: "🏙️ 1-1 하노이 골드마크! ☕ 커피 슬라임 군단을 돌파하라!",
        desc: "40층 루비·사파이어 단지와 모자이크 광장! 전용 적: ☕ 쓰어다 커피 슬라임 · 보스: 🦁 황금 사자탈 킹",
        postcard: "베트남 하노이 박뜨리엠구의 대표 대단지! 초대형 사파이어·루비 모자이크 광장과 활기찬 1층 카페거리가 유명해요.",
        missions: [
          {
            id: "gm_sapphire",
            type: "capture",
            icon: "💎",
            title: "사파이어 분수 전력 복구",
            hint: "빛나는 파란 원 안에서 3초간 버티세요!",
            fact: "💎 사파이어 광장 복구! 베트남 기네스 등재 5,200㎡ 모자이크 광장!",
            rx: 0.34,
            ry: 0.42,
          },
          {
            id: "gm_ruby_elite",
            type: "elite",
            icon: "☕",
            title: "루비 카페 수호 커피대장 격파",
            hint: "보라빛 왕관 엘리트를 찾아 처치하세요!",
            fact: "☕ 루비 상가 해방! 1층 카페거리엔 반미와 쓰어다 커피 맛집이 가득!",
            rx: 0.66,
            ry: 0.30,
          },
          {
            id: "gm_tower",
            type: "capture",
            icon: "🗼",
            title: "중앙 광장 신호탑 가동",
            hint: "남쪽 광장 신호탑 원 안에서 3초간 버티세요!",
            fact: "🏙️ 골드마크시티 완전 복구! 이제 정문 호뚱머우 대로로 나갈 수 있어요!",
            rx: 0.50,
            ry: 0.68,
          },
        ],
      },
      {
        id: "hotungmau",
        stageNum: 2,
        code: "1-2",
        unlockLv: 11,
        levelBand: "Lv.11~20",
        bossReqLv: 14,
        enemyHpMult: 1.24,
        enemyDmgMult: 1.10,
        clearExpBonus: 1400,
        country: "🇻🇳 베트남 북부 · 하노이",
        name: "호뚱머우 대로 & 메트로 3호선",
        shortName: "1-2 🛵 호뚱머우",
        icon: "🚇",
        stampLabel: "HANOI · METRO LINE 3",
        nextStageId: "sapa",
        rewardMult: 1.4,
        clearBonusGold: 260,
        arenaImg: "assets/art/hotungmau_road_arena.jpg",
        mobImg: "assets/art/enemy_hotungmau_mob.png",
        bossImg: "assets/art/boss_hotungmau.png",
        mobName: "폭주 스쿠터 멧돼지",
        mobTrait: { hpBonus: 1.0, spdMult: 1.12, dashBonus: 0.14, sniperBonus: 0.0 },
        hasSnow: false,
        foodDrops: [
          { icon: "🥖", name: "길거리 반미" },
          { icon: "☕", name: "쓰어다 커피" },
        ],
        bossName: "👑 메트로 3호선 꼬마 기관차 킹",
        bossArchetype: "metro_rush",
        bossPatternHint: "🚆 철로 경고선 따라 초고속 메트로 직선 돌진!",
        eduIntro: {
          titleKo: "호뚱머우 대로 & 하노이 메트로 3호선",
          titleVi: "Đường Hồ Tùng Mậu & Tàu Điện Metro Số 3",
          ko: "하노이 서부 호뚱머우 대로 위로는 알록달록한 고가 지상철 메트로 3호선이 씽씽 달려요!",
          vi: "Trên đường Hồ Tùng Mậu có tuyến tàu điện trên cao Metro số 3 hiện đại chạy qua rất vui mắt!",
          en: "Above Ho Tung Mau Boulevard runs Hanoi's modern elevated Metro Line 3 train!",
          viWord: "Tàu điện",
          viPron: "따우 디엔",
          koMeaning: "전철 / 지하철",
        },
        miniBosses: ["🛡️ 횡단보도 폭주 멧돼지 대장", "🛡️ 메트로 3호선 차장 멧돼지"],
        portalLabel: "🚪 사파 산악열차 이동 게이트",
        startBanner: "🚇 1-2 호뚱머우 대로! 🛵 폭주 스쿠터 멧돼지 군단 출격!",
        desc: "6차선 호뚱머우 대로와 메트로 3호선 고가철도! 전용 적: 🛵 폭주 스쿠터 멧돼지 · 보스: 🚆 철갑 기관차 킹",
        postcard: "골드마크시티 앞을 지나는 하노이 32번 국도! 위로 달리는 메트로 3호선 지상철과 오토바이 행렬이 활기찬 거리예요.",
        missions: [
          {
            id: "htm_metro",
            type: "capture",
            icon: "🚇",
            title: "메트로 3호선 교각 점등",
            hint: "고가철도 아래 빛나는 원에서 3초간 버티세요!",
            fact: "🚇 하노이 메트로 3호선! 뇬(Nhổn)에서 도심까지 이어지는 서부 핵심 지상철!",
            rx: 0.48,
            ry: 0.28,
          },
          {
            id: "htm_elite",
            type: "elite",
            icon: "🛵",
            title: "대로 폭주 멧돼지 대장 격파",
            hint: "횡단보도를 점령한 엘리트를 격파하세요!",
            fact: "🛵 호뚱머우 대로 돌파! 이제 북부 고산 명소 사파(Sa Pa)로 출발!",
            rx: 0.67,
            ry: 0.56,
          },
          {
            id: "htm_cafe",
            type: "capture",
            icon: "☕",
            title: "겨울밤 길거리 카페 복구",
            hint: "인도 카페 앞 빛나는 원에서 3초간 버티세요!",
            fact: "🥖 하노이 겨울밤엔 노천 의자에서 마시는 따뜻한 커피와 반미가 최고!",
            rx: 0.32,
            ry: 0.66,
          },
        ],
      },
      {
        id: "sapa",
        stageNum: 3,
        code: "1-3",
        unlockLv: 21,
        levelBand: "Lv.21~30",
        bossReqLv: 24,
        enemyHpMult: 1.48,
        enemyDmgMult: 1.20,
        clearExpBonus: 2600,
        country: "🇻🇳 베트남 북부 고산 · 사파",
        name: "사파 판시판 & 구름 계단논",
        shortName: "1-3 ⛰️ 사파",
        icon: "⛰️",
        stampLabel: "VIETNAM · SA PA",
        nextStageId: "dalat",
        rewardMult: 1.7,
        clearBonusGold: 320,
        arenaImg: "assets/art/arena_sapa.jpg",
        mobImg: "assets/art/enemy_sapa_mob.png",
        bossImg: "assets/art/boss_sapa.png",
        mobName: "계단논 물소 전사",
        mobTrait: { hpBonus: 1.15, spdMult: 0.98, dashBonus: 0.08, sniperBonus: 0.04 },
        theme3d: { clearHex: 0x1e3a4c, fogHex: 0x3b6375, fogDensity: 0.0046, groundTint: 0xdff5e8, rimHex: 0x264638, hemiSky: 0xd1fae5, hemiGround: 0x2d4a3e, dirHex: 0xfef3c7, particleHex: 0xe0f2fe, propStyle: "sapa" },
        hasSnow: false,
        foodDrops: [
          { icon: "🍢", name: "사파 숯불 꼬치" },
          { icon: "🍲", name: "연어 샤브샤브" },
        ],
        bossName: "👑 사파 구름 물소·원숭이 산신",
        bossArchetype: "buffalo_charge",
        bossPatternHint: "🐃 산악 3연속 초고속 돌진 + 계단논 바위 낙하!",
        eduIntro: {
          titleKo: "사파 판시판 & 구름 계단식 논 (Sa Pa)",
          titleVi: "Sa Pa — Ruộng Bậc Thang & Đỉnh Fansipan",
          ko: "사파엔 구름 위로 초록빛 계단식 논이 펼쳐져 있고, 베트남에서 가장 높은 판시판 산(3,143m)이 있어요!",
          vi: "Sa Pa nổi tiếng với ruộng bậc thang xanh mướt và đỉnh Fansipan cao nhất Việt Nam (3.143m)!",
          en: "Sa Pa is famous for its lush green terraced rice fields and Fansipan, Vietnam's highest peak!",
          viWord: "Ruộng bậc thang",
          viPron: "루옹 박 탕",
          koMeaning: "계단식 논",
        },
        miniBosses: ["🛡️ 계단논 뿔대장 물소", "🛡️ 판시판 안개 문지기 물소"],
        portalLabel: "🚪 달랏 꽃의 고원행 게이트",
        startBanner: "⛰️ 1-3 안개의 고산 사파(Sa Pa)! 🐃 계단논 물소 전사들이 몰려온다!",
        desc: "구름 위 계단식 논과 인도차이나 지붕 판시판! 전용 적: 🐃 계단논 물소 전사(단단한 탱커) · 보스: 🐒 구름산신 킹",
        postcard: "베트남 북부 해발 1,600m 구름 마을 사파(Sa Pa)! 에메랄드빛 계단식 논과 3,143m 판시판 케이블카가 장관이에요.",
        missions: [
          {
            id: "sp_terrace",
            type: "capture",
            icon: "🌾",
            title: "구름 계단논 수로 복구",
            hint: "빛나는 파란 원 안에서 3초간 버티세요!",
            fact: "🌾 사파 계단식 논 수복! 수백 년간 산비탈을 깎아 만든 황금빛 장관!",
            rx: 0.34,
            ry: 0.40,
          },
          {
            id: "sp_elite",
            type: "elite",
            icon: "🐃",
            title: "몽족 마을 뿔대장 물소 격파",
            hint: "보라빛 왕관 엘리트 물소를 처치하세요!",
            fact: "🧣 깟깟(Cat Cat) 몽족 마을 해방! 알록달록 전통 자수 공예가 아름다워요!",
            rx: 0.66,
            ry: 0.34,
          },
          {
            id: "sp_cable",
            type: "capture",
            icon: "🚡",
            title: "판시판 케이블카 정상 점등",
            hint: "남쪽 케이블카 타워 원에서 3초간 버티세요!",
            fact: "⛰️ 인도차이나 최고봉 판시판(3,143m) 정복! 이제 꽃의 도시 달랏으로!",
            rx: 0.50,
            ry: 0.66,
          },
        ],
      },
      {
        id: "dalat",
        stageNum: 4,
        code: "1-4",
        unlockLv: 31,
        levelBand: "Lv.31~40",
        bossReqLv: 34,
        enemyHpMult: 1.72,
        enemyDmgMult: 1.28,
        clearExpBonus: 4200,
        country: "🇻🇳 베트남 중부 고원 · 달랏",
        name: "달랏 꽃의 정원 & 안개 소나무",
        shortName: "1-4 🌸 달랏",
        icon: "🌸",
        stampLabel: "VIETNAM · DA LAT",
        nextStageId: "nhatrang",
        rewardMult: 2.0,
        clearBonusGold: 380,
        arenaImg: "assets/art/arena_dalat.jpg",
        mobImg: "assets/art/enemy_dalat_mob.png",
        bossImg: "assets/art/boss_dalat.png",
        mobName: "수국 꽃잎 요정 곰",
        mobTrait: { hpBonus: 1.05, spdMult: 1.05, dashBonus: 0.04, sniperBonus: 0.18 },
        theme3d: { clearHex: 0x261844, fogHex: 0x422a66, fogDensity: 0.0044, groundTint: 0xf5e9ff, rimHex: 0x2b4536, hemiSky: 0xfce7f3, hemiGround: 0x3b2c59, dirHex: 0xfde68a, particleHex: 0xf9a8d4, propStyle: "dalat" },
        hasSnow: false,
        foodDrops: [
          { icon: "🍕", name: "달랏 반짱느엉" },
          { icon: "🍓", name: "고원 꿀딸기" },
        ],
        bossName: "👑 달랏 몽실몽실 꽃골렘 왕자",
        bossArchetype: "petal_spiral",
        bossPatternHint: "🌸 핑크·보라 꽃잎 이중 회오리 탄막 + 수국 꽃가루 폭발!",
        eduIntro: {
          titleKo: "달랏 천송이 꽃의 고원 (Đà Lạt)",
          titleVi: "Đà Lạt — Thành Phố Ngàn Hoa",
          ko: "달랏은 일 년 내내 봄처럼 시원한 '꽃의 도시'예요! 파란 수국과 달콤한 고원 딸기가 유명해요.",
          vi: "Đà Lạt là thành phố ngàn hoa mát mẻ quanh năm với hoa cẩm tú cầu và dâu tây ngọt lịm!",
          en: "Da Lat is Vietnam's 'City of Eternal Spring', famous for hydrangea gardens and sweet strawberries!",
          viWord: "Hoa",
          viPron: "호아",
          koMeaning: "꽃",
        },
        miniBosses: ["🛡️ 수국 정원 곰대장", "🛡️ 해바라기 고원 요정장군"],
        portalLabel: "🚪 냐짱 산호 해변행 게이트",
        startBanner: "🌸 1-4 천송이 꽃의 도시 달랏(Da Lat)! 🐻 수국 요정 곰의 꽃가루 탄막을 피하라!",
        desc: "일 년 내내 봄날인 수국·해바라기 고원 도시! 전용 적: 🌸 수국 꽃잎 요정 곰(원거리 탄막 특화) · 보스: 🌻 거대 꽃골렘 킹",
        postcard: "베트남의 작은 유럽, 봄의 도시 달랏(Da Lat)! 끝없이 펼쳐진 수국 정원과 소나무 숲, 야시장 반짱느엉이 유명해요.",
        missions: [
          {
            id: "dl_hydrangea",
            type: "capture",
            icon: "💐",
            title: "수국 꽃밭 분수 가동",
            hint: "빛나는 파란 원 안에서 3초간 버티세요!",
            fact: "💐 달랏 수국 정원 개화! 보랏빛·하늘빛 수국이 고원을 가득 채워요!",
            rx: 0.35,
            ry: 0.38,
          },
          {
            id: "dl_elite",
            type: "elite",
            icon: "🐻",
            title: "크레이지하우스 곰대장 격파",
            hint: "보라빛 왕관 엘리트 요정 곰을 격파하세요!",
            fact: "🏰 동화 속 미로 같은 달랏 크레이지하우스 해방 완료!",
            rx: 0.65,
            ry: 0.36,
          },
          {
            id: "dl_lake",
            type: "capture",
            icon: "🦢",
            title: "쑤언흐엉 호수 등대 점등",
            hint: "남쪽 호수 원 안에서 3초간 버티세요!",
            fact: "🌸 달랏 야시장과 쑤언흐엉 호수 수복! 이제 에메랄드 바다 냐짱으로!",
            rx: 0.48,
            ry: 0.67,
          },
        ],
      },
      {
        id: "nhatrang",
        stageNum: 5,
        code: "1-5",
        unlockLv: 41,
        levelBand: "Lv.41~50",
        bossReqLv: 44,
        enemyHpMult: 1.98,
        enemyDmgMult: 1.36,
        clearExpBonus: 6400,
        country: "🇻🇳 베트남 중남부 해변 · 냐짱",
        name: "냐짱 에메랄드 산호 해변",
        shortName: "1-5 🏖️ 냐짱",
        icon: "🏖️",
        stampLabel: "VIETNAM · NHA TRANG",
        nextStageId: "hochiminh",
        rewardMult: 2.35,
        clearBonusGold: 450,
        arenaImg: "assets/art/arena_nhatrang.jpg",
        mobImg: "assets/art/enemy_nhatrang_mob.png",
        bossImg: "assets/art/boss_nhatrang.png",
        mobName: "산호 집게 게 전사",
        mobTrait: { hpBonus: 1.1, spdMult: 1.1, dashBonus: 0.12, sniperBonus: 0.08 },
        theme3d: { clearHex: 0x0b3954, fogHex: 0x0f5878, fogDensity: 0.0040, groundTint: 0xe0f8fa, rimHex: 0x0e7490, hemiSky: 0xbae6fd, hemiGround: 0x155e75, dirHex: 0xfffbeb, particleHex: 0x67e8f9, propStyle: "nhatrang" },
        hasSnow: false,
        foodDrops: [
          { icon: "🦞", name: "냐짱 랍스터 구이" },
          { icon: "🥥", name: "시원 코코넛 주스" },
        ],
        bossName: "👑 냐짱 베이비 크라켄 왕자",
        bossArchetype: "kraken_whip",
        bossPatternHint: "🐙 120° 촉수 휘두르기 채찍 + 통통 튀는 산호 거품 소용돌이!",
        eduIntro: {
          titleKo: "냐짱 에메랄드 산호 해변 (Nha Trang)",
          titleVi: "Nha Trang — Bãi Biển San Hô Xanh Ngọc",
          ko: "냐짱은 에메랄드빛 투명한 바다와 알록달록한 산호초, 해상 케이블카로 유명한 해변 도시예요!",
          vi: "Nha Trang có bãi biển xanh ngọc bích, rặng san hô rực rỡ và cáp treo vượt biển tuyệt đẹp!",
          en: "Nha Trang boasts crystal emerald waters, colorful coral reefs, and a scenic sea cable car!",
          viWord: "Biển",
          viPron: "비엔",
          koMeaning: "바다",
        },
        miniBosses: ["🛡️ 빈원더스 대왕 게장군", "🛡️ 산호초 파도 수호게"],
        portalLabel: "🚪 호치민 사이공행 게이트",
        startBanner: "🏖️ 1-5 눈부신 바다 냐짱(Nha Trang)! 🦀 산호 집게 게 전사 군단 돌격!",
        desc: "에메랄드빛 산호 해변과 해상 케이블카 빈원더스! 전용 적: 🦀 산호 집게 게(빠른 기동·단단한 껍질) · 보스: 🐙 심해 크라켄 킹",
        postcard: "베트남 최고의 휴양 해변 냐짱(Nha Trang)! 투명한 에메랄드 바다와 야자수 산책로, 빈원더스 섬이 빛나요.",
        missions: [
          {
            id: "nt_coral",
            type: "capture",
            icon: "🪸",
            title: "산호초 등대 전력 복구",
            hint: "빛나는 파란 원 안에서 3초간 버티세요!",
            fact: "🪸 냐짱 에메랄드 산호초 정화 완료! 형형색색 열대어가 돌아왔어요!",
            rx: 0.34,
            ry: 0.42,
          },
          {
            id: "nt_elite",
            type: "elite",
            icon: "🦀",
            title: "해변 대왕 집게 게 격파",
            hint: "보라빛 왕관 엘리트 게 전사를 처치하세요!",
            fact: "🏖️ 냐짱 쩐푸 해변 산책로 해방! 코코넛 향기가 솔솔~",
            rx: 0.66,
            ry: 0.35,
          },
          {
            id: "nt_vin",
            type: "capture",
            icon: "🎡",
            title: "빈원더스 대관람차 점등",
            hint: "남쪽 해변 전망대 원에서 3초간 버티세요!",
            fact: "🎡 빈원더스 아일랜드 점등 성공! 이제 대도시 호치민으로 출격!",
            rx: 0.50,
            ry: 0.66,
          },
        ],
      },
      {
        id: "hochiminh",
        stageNum: 6,
        code: "1-6",
        unlockLv: 51,
        levelBand: "Lv.51~60",
        bossReqLv: 54,
        enemyHpMult: 2.24,
        enemyDmgMult: 1.44,
        clearExpBonus: 9200,
        country: "🇻🇳 베트남 남부 · 호치민",
        name: "호치민 랜드마크81 & 벤탄 야시장",
        shortName: "1-6 🌆 호치민",
        icon: "🌆",
        stampLabel: "VIETNAM · HO CHI MINH",
        nextStageId: "phuquoc",
        rewardMult: 2.75,
        clearBonusGold: 550,
        arenaImg: "assets/art/arena_hochiminh.jpg",
        mobImg: "assets/art/enemy_hochiminh_mob.png",
        bossImg: "assets/art/boss_hochiminh.png",
        mobName: "벤탄 네온 드론 냥이",
        mobTrait: { hpBonus: 1.04, spdMult: 1.05, dashBonus: 0.07, sniperBonus: 0.07 },
        theme3d: { clearHex: 0x130b29, fogHex: 0x26154a, fogDensity: 0.0042, groundTint: 0xe9e2f8, rimHex: 0x1e1b4b, hemiSky: 0xc4b5fd, hemiGround: 0x2e1065, dirHex: 0xfef08a, particleHex: 0x38bdf8, propStyle: "hochiminh" },
        hasSnow: false,
        foodDrops: [
          { icon: "🍚", name: "사이공 껌땀" },
          { icon: "🧋", name: "네온 망고 스무디" },
        ],
        bossName: "👑 사이공 꼬마 황금 드래곤 왕자",
        bossArchetype: "dragon_breath",
        bossPatternHint: "🐉 황금·민트 별빛 브레스 좌우 스위핑 + 네온 별탄막!",
        eduIntro: {
          titleKo: "호치민(사이공) 랜드마크81 & 벤탄시장",
          titleVi: "TP. Hồ Chí Minh (Sài Gòn) — Thành Phố Rực Rỡ",
          ko: "호치민(사이공)은 베트남에서 가장 활기찬 남부 대도시예요! 461m 랜드마크81과 벤탄시장이 유명해요.",
          vi: "TP. Hồ Chí Minh là thành phố sôi động nhất miền Nam với tháp Landmark 81 và chợ Bến Thành!",
          en: "Ho Chi Minh City (Saigon) is Vietnam's vibrant southern metropolis with Landmark 81 and Ben Thanh Market!",
          viWord: "Cảm ơn",
          viPron: "깜 언",
          koMeaning: "고맙습니다!",
        },
        miniBosses: ["🛡️ 벤탄 야시장 네온 대장냥", "🛡️ 랜드마크81 사이버 경비냥"],
        portalLabel: "🚪 푸꾸옥 진주섬행 게이트",
        startBanner: "🌆 1-6 빛나는 사이공 호치민! 🐱 벤탄 네온 드론 냥이 대군단 강림!!",
        desc: "베트남 최고층 랜드마크81과 화려한 벤탄 야시장! 전용 적: 🐱 네온 드론 냥이(초고속+탄막) · 보스: 🐉 사이버 골든 드래곤 킹",
        postcard: "베트남 경제의 심장 호치민(사이공)! 461m 랜드마크81 야경과 벤탄 야시장, 부이비엔의 화려한 네온이 끝없이 빛나요.",
        missions: [
          {
            id: "hcm_benthanh",
            type: "capture",
            icon: "🏮",
            title: "벤탄 시장 시계탑 복구",
            hint: "빛나는 파란 원 안에서 3초간 버티세요!",
            fact: "🏮 벤탄 야시장 해방! 사이공의 맛있는 껌땀과 열대과일 천국!",
            rx: 0.34,
            ry: 0.40,
          },
          {
            id: "hcm_elite",
            type: "elite",
            icon: "🐱",
            title: "부이비엔 네온 대장냥 격파",
            hint: "보라빛 왕관 엘리트 네온 냥이를 처치하세요!",
            fact: "⚡ 사이공 네온 거리 평정 완료! 이제 랜드마크81 최정상으로!",
            rx: 0.66,
            ry: 0.34,
          },
          {
            id: "hcm_lm81",
            type: "capture",
            icon: "🏙️",
            title: "랜드마크81 스카이비콘 점화",
            hint: "남쪽 타워 광장 원에서 3초간 버티세요!",
            fact: "🌆 호치민 해방 완료!! 이제 베트남 최남단 진주섬 푸꾸옥(Phú Quốc)으로!",
            rx: 0.50,
            ry: 0.66,
          },
        ],
      },
      {
        id: "phuquoc",
        stageNum: 7,
        code: "1-7",
        unlockLv: 61,
        levelBand: "Lv.61~70",
        bossReqLv: 64,
        enemyHpMult: 2.52,
        enemyDmgMult: 1.54,
        clearExpBonus: 13000,
        country: "🇻🇳 베트남 최남단 진주섬 · 푸꾸옥",
        name: "푸꾸옥 선셋타운 & 키스브릿지",
        shortName: "1-7 🏝️ 푸꾸옥",
        icon: "🏝️",
        stampLabel: "VIETNAM · PHU QUOC",
        nextStageId: "snow",
        rewardMult: 3.1,
        clearBonusGold: 660,
        arenaImg: "assets/art/arena_phuquoc.jpg",
        mobImg: "assets/art/enemy_phuquoc_mob.png",
        bossImg: "assets/art/boss_phuquoc.png",
        mobName: "진주 해적 불가사리",
        mobTrait: { hpBonus: 1.05, spdMult: 1.06, dashBonus: 0.08, sniperBonus: 0.08 },
        theme3d: { clearHex: 0x3b1734, fogHex: 0x6b2847, fogDensity: 0.0040, groundTint: 0xffe8d6, rimHex: 0x0e7490, hemiSky: 0xfde68a, hemiGround: 0x4c1d4b, dirHex: 0xffb380, particleHex: 0xfef08a, propStyle: "phuquoc" },
        hasSnow: false,
        foodDrops: [
          { icon: "🦐", name: "푸꾸옥 성게 구이" },
          { icon: "🥭", name: "선셋 망고 빙수" },
        ],
        bossName: "👑 푸꾸옥 깜찍 진주해적 왕자",
        bossArchetype: "pearl_barrage",
        bossPatternHint: "🦪 황금 진주 대포알 바운스 포격 + 선셋 파도 링!",
        eduIntro: {
          titleKo: "푸꾸옥 진주섬 & 선셋타운 (Phú Quốc)",
          titleVi: "Phú Quốc — Đảo Ngọc Hoàng Hôn",
          ko: "푸꾸옥은 반짝이는 천연 진주와 황금빛 노을, 세계 최장 해상 케이블카로 유명한 '진주섬'이에요!",
          vi: "Phú Quốc được mệnh danh là Đảo Ngọc với ngọc trai lấp lánh và hoàng hôn đẹp nhất Việt Nam!",
          en: "Phu Quoc is Vietnam's 'Pearl Island', famous for natural pearls, golden sunsets, and the world's longest sea cable car!",
          viWord: "Ngọc trai",
          viPron: "응옥 짜이",
          koMeaning: "진주",
        },
        miniBosses: ["🛡️ 키스브릿지 진주 해적대장", "🛡️ 혼똔 케이블카 불가사리 장군"],
        portalLabel: "🚪 스페셜 설원 마스터 게이트",
        startBanner: "🏝️ 1-7 황금 노을 진주섬 푸꾸옥(Phú Quốc)! 🦪 진주 해적 불가사리 군단 출격!",
        desc: "황금빛 노을의 선셋타운·키스브릿지와 혼똔 해상케이블카! 전용 적: 🦪 진주 해적 불가사리 · 보스: 👑 선셋 진주해적왕",
        postcard: "베트남 최남단 에메랄드빛 진주섬 푸꾸옥(Phú Quốc)! 붉은 노을의 선셋타운, 키스브릿지, 세계 최장 혼똔 해상 케이블카가 환상적이에요.",
        missions: [
          {
            id: "pq_kissbridge",
            type: "capture",
            icon: "🌅",
            title: "선셋타운 키스브릿지 점등",
            hint: "빛나는 파란 원 안에서 3초간 버티세요!",
            fact: "🌅 푸꾸옥 키스브릿지 점등! 황금 노을과 불꽃놀이가 바다를 수놓아요!",
            rx: 0.34,
            ry: 0.42,
          },
          {
            id: "pq_elite",
            type: "elite",
            icon: "🦪",
            title: "진주 야시장 불가사리 대장 격파",
            hint: "보라빛 왕관 엘리트 불가사리를 처치하세요!",
            fact: "🦪 즈엉동 야시장 해방! 반짝이는 천연 진주와 싱싱한 해산물이 가득!",
            rx: 0.66,
            ry: 0.34,
          },
          {
            id: "pq_cablecar",
            type: "capture",
            icon: "🚠",
            title: "혼똔 해상케이블카 가동",
            hint: "남쪽 케이블카 타워 원에서 3초간 버티세요!",
            fact: "🏝️ 세계 최장 7.9km 혼똔 해상케이블카 개통!! 진주상어 킹이 깨어납니다!",
            rx: 0.50,
            ry: 0.66,
          },
        ],
      },
      {
        id: "snow",
        stageNum: 8,
        code: "SP",
        unlockLv: 71,
        levelBand: "Lv.71~80+",
        bossReqLv: 74,
        enemyHpMult: 2.85,
        enemyDmgMult: 1.66,
        clearExpBonus: 18000,
        country: "❄️ 스페셜 설원",
        name: "겨울 눈밭 마을",
        shortName: "SP ❄️ 눈밭 마을",
        icon: "❄️",
        stampLabel: "WINTER · SNOW VILLAGE",
        nextStageId: "goldmark",
        rewardMult: 3.5,
        clearBonusGold: 780,
        arenaImg: "assets/art/snow_village_arena.jpg",
        mobImg: "assets/art/enemy_snow_duck.png",
        bossImg: "assets/art/enemy_frost_boss.png",
        mobName: "설원 눈오리",
        mobTrait: { hpBonus: 1.0, spdMult: 1.06, dashBonus: 0.1, sniperBonus: 0.1 },
        hasSnow: true,
        foodDrops: [
          { icon: "🍲", name: "따끈 어묵탕" },
          { icon: "🍠", name: "군고구마" },
        ],
        bossName: "👑 솜사탕 캔디 예티 왕자",
        bossArchetype: "yeti_avalanche",
        bossPatternHint: "❄️ 거대 눈덩이 3방향 굴리기 + 캔디 고드름 4연속 낙하!",
        eduIntro: {
          titleKo: "겨울 눈밭 마을 (스페셜 설원)",
          titleVi: "Làng Tuyết Mùa Đông — Màn Đặc Biệt",
          ko: "겨울엔 베트남 북부 사파 산꼭대기에도 하얀 눈이 내릴 때가 있어요! 따뜻한 눈밭 마을을 탐험해요!",
          vi: "Vào mùa đông, đỉnh núi cao Sa Pa ở Việt Nam đôi khi cũng có tuyết trắng rơi tuyệt đẹp!",
          en: "In winter, snow even falls atop Sa Pa's high mountains in northern Vietnam! Let's explore the Snow Village!",
          viWord: "Tuyết",
          viPron: "뚜옛",
          koMeaning: "눈 (하얀 눈)",
        },
        miniBosses: ["🛡️ 설원 통나무 수호 오리", "🛡️ 눈보라 장군 오리"],
        portalLabel: "🚪 하노이 귀환 포탈",
        startBanner: "❄️ 스페셜 눈밭 마을! 🦆 최강 설원 눈오리 군단과 아이스 엠퍼러 예티에 도전하라!",
        desc: "함박눈이 쏟아지는 스페셜 설원 최종 스테이지! 전용 적: 🦆 설원 눈오리 · 보스: 👑 아이스 엠퍼러 예티",
        postcard: "베트남 종단 마스터를 위한 환상의 겨울 설원 마을! 통나무 오두막을 엄폐물 삼아 최강 눈오리 군단을 돌파하세요.",
        missions: [
          {
            id: "sn_beacon1",
            type: "capture",
            icon: "🔥",
            title: "북쪽 오두막 모닥불 점화",
            hint: "빛나는 원 안에서 3초간 버티세요!",
            fact: "🔥 오두막 모닥불 점화! 추운 설원에서도 꼬룡이 화염은 식지 않아요!",
            rx: 0.35,
            ry: 0.34,
          },
          {
            id: "sn_elite",
            type: "elite",
            icon: "🦆",
            title: "설원 수호 대장 오리 격파",
            hint: "눈밭을 순찰하는 엘리트 오리를 처치하세요!",
            fact: "❄️ 설원 수호대 격파! 이제 마지막 신호등만 켜면 보스가 등장해요!",
            rx: 0.66,
            ry: 0.44,
          },
          {
            id: "sn_beacon2",
            type: "capture",
            icon: "⭐",
            title: "남쪽 소나무숲 신호등 복구",
            hint: "남쪽 빛나는 원 안에서 3초간 버티세요!",
            fact: "🌟 설원 신호등 점등 완료! 아이스 엠퍼러 보스가 깨어납니다!",
            rx: 0.48,
            ry: 0.68,
          },
        ],
      },
    ],

    // ===== 꼬룡이 4형제 (Rule 16 공식 4원소 성격 + Rule 17 오리지널 마스터 PNG 100% 보존!) =====
    heroes: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        icon: "🔥",
        weaponName: "네온 화염방사기",
        evolvedName: "🔥 인페르노 쌍방향 플라즈마",
        imagePath: "assets/kkoryong/kkoryong.png",
        backImagePath: "assets/kkoryong/kkoryong_back.png",
        sideImagePath: "assets/kkoryong/kkoryong_side.png",
        color: "#4ade80",
        maxHp: 4800,
        speed: 4.6,
        weaponType: "flamethrower",
        desc: "장난꾸러기 활짝 웃음! 전방 네온 화염방사로 오리 군단을 녹여요! (Lv.5 각성: 전·후방 쌍방향 인페르노!)",
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        icon: "💧",
        weaponName: "크리스탈 5연발 샷건",
        evolvedName: "💎 360° 크리스탈 노바 샷건",
        imagePath: "assets/kkoryong/gwiryeong.png",
        backImagePath: "assets/kkoryong/gwiryeong_back.png",
        sideImagePath: "assets/kkoryong/gwiryeong_side.png",
        color: "#38bdf8",
        maxHp: 4400,
        speed: 5.0,
        weaponType: "shotgun",
        desc: "예쁜 척 윙크~😉 5갈래 크리스탈 샷건으로 적을 얼려 느리게! (Lv.5 각성: 사방 관통 아이스 노바!)",
      },
      {
        id: "naryong",
        name: "나룡이",
        icon: "🌿",
        weaponName: "꾸벅 번개 파동포",
        evolvedName: "⚡ 천둥 구름 뇌격 폭풍",
        imagePath: "assets/kkoryong/naryong.png",
        backImagePath: "assets/kkoryong/naryong_back.png",
        sideImagePath: "assets/kkoryong/naryong_side.png",
        color: "#facc15",
        maxHp: 5600,
        speed: 4.2,
        weaponType: "lightning",
        desc: "느릿느릿 성실파! 높은 체력 + 자동 연쇄 벼락! (Lv.5 각성: 화면 전체 초강력 뇌격 폭풍!)",
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        icon: "🍩",
        weaponName: "자이언트 도넛 바주카",
        evolvedName: "🍩 메가 초코 핵도넛 포",
        imagePath: "assets/kkoryong/ttungryong.png",
        backImagePath: "assets/kkoryong/ttungryong_back.png",
        sideImagePath: "assets/kkoryong/ttungryong_side.png",
        color: "#f472b6",
        maxHp: 5400,
        speed: 4.3,
        weaponType: "bazooka",
        desc: "우물우물 먹보! 착탄 광역 폭발 도넛 로켓! (Lv.5 각성: 초대형 쌍발 핵도넛 바주카!)",
      },
    ],

    // ===== 영구 골드 성장 (로비 & 결과창 아모리 6종!) =====
    permUpgrades: [
      { id: "atk", icon: "⚔️", name: "공격력", desc: "모든 피해 +12%", baseCost: 80, stepCost: 70, maxLv: 10 },
      { id: "hp", icon: "❤️", name: "최대 체력", desc: "시작 체력 +500", baseCost: 70, stepCost: 65, maxLv: 10 },
      { id: "crit", icon: "💥", name: "치명타", desc: "치명타 확률 +4%", baseCost: 90, stepCost: 75, maxLv: 8 },
      { id: "magnet", icon: "🧲", name: "자석 범위", desc: "보석 흡입 +25px", baseCost: 75, stepCost: 65, maxLv: 8 },
      { id: "fever", icon: "🔥", name: "피버 가속", desc: "피버 충전 +18% & 지속 +0.8초", baseCost: 95, stepCost: 80, maxLv: 8 },
      { id: "greed", icon: "💰", name: "황금 탐욕", desc: "획득 골드 +15% & 탐험EXP↑", baseCost: 100, stepCost: 85, maxLv: 8 },
    ],

    // ===== ⚡ Phase A: 레벨업 능력 선택 시스템 설정 (100% Config 주도 · 하드코딩 금지) =====
    levelUp: {
      cardCount: 3,                     // 레벨업 시 제시되는 능력 카드 수 (기본 3장)
      initialExpNeed: 165,              // 첫 레벨업 필요 EXP (너무 초반부터 잦은 팝업 방지)
      expGrowthMult: 1.35,              // 레벨업당 필요 EXP 증가 배수
      expGrowthFlat: 65,                // 레벨업당 추가 EXP
      baseMobExpNormal: 18,             // 일반 적 EXP 드롭량
      baseMobExpSpecial: 26,            // 특수 적 EXP 드롭량
      minModalIntervalSec: 15.0,        // 강화 스킬 팝업 최소 간격(초) — 전투 흐름 끊김 0%!
      evolutionPriority: true,          // 진화 조건 충족 시 최우선 등장 여부
      maxEvolutionCardsPerRoll: 1,      // 한 번의 레벨업에 등장할 최대 슈퍼 진화 카드 수
      categoryWeights: {                // 무기 vs 패시브 기본 등장치
        weapon: 1.15,
        passive: 1.0,
      },
      ownedBonusWeight: 1.28,           // 이미 가진 능력의 레벨업을 살짝 돕는 가중치 배수
      fallbackHealPct: 0.45,            // 모든 능력 MAX 시 대체 회복 비율
      fallbackGoldBonus: 60,            // 모든 능력 MAX 시 대체 보너스 골드
    },

    // ===== 🌟 Phase A: 슈퍼 무기 진화 조합 5종 (특정 무기 Lv.5 MAX + 특정 패시브 Lv.5 MAX!) =====
    evolutions: [
      {
        id: "evo_inferno_gun",
        icon: "🔥",
        badgeIcon: "🌟",
        name: "슈퍼 폭풍 미니건",
        weaponId: "scatter",
        weaponLv: 5,
        passiveId: "atk_speed",
        passiveLv: 5,
        weight: 100,
        flashColor: "#facc15",
        desc: "불꽃 산탄이 8발 초고속 관통 슈퍼 미니건으로 대진화해요!!",
        bannerText: "🌟 SUPER EVOLUTION!! 🔥 슈퍼 폭풍 미니건 각성!!",
        effect: { cdSec: 0.28, pellets: 8, dmgMult: 2.1, pierce: 4, speed: 16.5, spread: 0.11 },
      },
      {
        id: "evo_thunder_vortex",
        icon: "🌪️",
        badgeIcon: "🌟",
        name: "슈퍼 썬더 회오리",
        weaponId: "orbit",
        weaponLv: 5,
        passiveId: "haste",
        passiveLv: 5,
        weight: 100,
        flashColor: "#38bdf8",
        desc: "초고속 8개 번개 회오리가 닿는 적마다 찌릿 연쇄 벼락을 날려요!!",
        bannerText: "🌟 SUPER EVOLUTION!! 🌪️ 슈퍼 썬더 회오리 각성!!",
        effect: { orbCount: 8, orbRadius: 126, rotSpeed: 6.8, dmgMult: 2.0, hitCd: 0.19, chainDmg: 150, chainRange: 210 },
      },
      {
        id: "evo_blizzard_nova",
        icon: "❄️",
        badgeIcon: "🌟",
        name: "슈퍼 절대영도 눈보라",
        weaponId: "ice_ring",
        weaponLv: 5,
        passiveId: "proj_size",
        passiveLv: 5,
        weight: 100,
        flashColor: "#67e8f9",
        desc: "화면을 뒤덮는 초대형 얼음 파동이 주변 적을 3초간 꽁꽁 얼려요!!",
        bannerText: "🌟 SUPER EVOLUTION!! ❄️ 슈퍼 절대영도 눈보라 각성!!",
        effect: { cdSec: 1.45, radiusMult: 1.55, dmgMult: 2.2, chillSec: 3.2 },
      },
      {
        id: "evo_zeus_judgment",
        icon: "⚡",
        badgeIcon: "🌟",
        name: "슈퍼 제우스 천둥심판",
        weaponId: "nova",
        weaponLv: 5,
        passiveId: "crit_up",
        passiveLv: 5,
        weight: 100,
        flashColor: "#fde047",
        desc: "하늘에서 12갈래 100% 치명타 황금 번개가 동시에 쏟아져요!!",
        bannerText: "🌟 SUPER EVOLUTION!! ⚡ 슈퍼 제우스 천둥심판 각성!!",
        effect: { cdSec: 1.15, targets: 12, range: 520, dmgMult: 2.15, forceCrit: true },
      },
      {
        id: "evo_cluster_nuke",
        icon: "☢️",
        badgeIcon: "🌟",
        name: "슈퍼 메가 핵로켓",
        weaponId: "missile",
        weaponLv: 5,
        passiveId: "atk_power",
        passiveLv: 5,
        weight: 100,
        flashColor: "#f472b6",
        desc: "거대 로켓이 터질 때 6발 분열 폭탄이 사방으로 연쇄 폭발해요!!",
        bannerText: "🌟 SUPER EVOLUTION!! ☢️ 슈퍼 메가 핵로켓 각성!!",
        effect: { cdSec: 0.72, dmgMult: 2.2, splashMult: 1.45, clusterCount: 6, clusterDmgRatio: 0.6, clusterSplash: 92 },
      },
    ],

    // 하위 호환용 alias (기존 코드/세이브 참조 안전 보장)
    synergies: [],

    // ===== 🎲 매 판 빌드를 바꾸는 전술 유물 (보급상자 / 보스 처치 시 3택1!) =====
    relics: [
      { id: "dodge_bolt", icon: "⚡", name: "번개 반격 코어", desc: "아슬아슬 회피 시 주변 적에게 420 광역 벼락 폭격 & 피버 +18%!" },
      { id: "crit_boom", icon: "💥", name: "치명타 연쇄 폭탄", desc: "치명타 적중 시 주변 95px에 125 광역 폭발 피해!" },
      { id: "buddy_assist", icon: "🐉", name: "4형제 상시 지원군", desc: "10초마다 다른 꼬룡이 형제가 4초간 나타나 합동 지원 사격!" },
      { id: "gold_vamp", icon: "🧲", name: "황금 흡혈 반지", desc: "보석·음식·상자 획득 시 HP +95 회복 & 피버 게이지 가속!" },
      { id: "flame_trail", icon: "🔥", name: "불꽃 질주 부츠", desc: "회피 대시(Shift) 시 지나간 자리에 불타는 화염 지뢰 3개 투하!" },
      { id: "lucky_jackpot", icon: "🍀", name: "행운의 잭팟 클로버", desc: "획득 골드 +40% & 모든 공격 치명타 확률 +12%!" },
    ],

    // ===== 🎯 장기 리텐션 도전 퀘스트 (영구 누적 + 골드 & 탐험가 EXP 보상!) =====
    quests: [
      { id: "q_kills_60", icon: "💀", name: "오리 사냥꾼 입문", desc: "누적 몬스터 60마리 처치", stat: "totalKills", target: 60, rewardGold: 120, rewardExp: 90 },
      { id: "q_fever_2", icon: "🔥", name: "도파민 폭주!", desc: "FEVER OVERDRIVE 2회 발동", stat: "totalFevers", target: 2, rewardGold: 150, rewardExp: 110 },
      { id: "q_dodge_3", icon: "⚡", name: "아슬아슬 회피 고수", desc: "저스트 회피(Shift) 3회 성공", stat: "totalJustDodges", target: 3, rewardGold: 160, rewardExp: 110 },
      { id: "q_supply_2", icon: "🪂", name: "공중 보급 회수반", desc: "돌발 공중 보급상자 2회 개봉", stat: "totalSupplyDrops", target: 2, rewardGold: 180, rewardExp: 130 },
      { id: "q_missions_5", icon: "🧭", name: "하노이 명소 해결사", desc: "지역 랜드마크 미션 5회 해결", stat: "totalMissions", target: 5, rewardGold: 200, rewardExp: 150 },
      { id: "q_synergy_1", icon: "✨", name: "슈퍼 무기 진화", desc: "슈퍼 무기 진화 또는 주무기 각성 1회", stat: "totalSynergies", target: 1, rewardGold: 240, rewardExp: 180 },
      { id: "q_boss_2", icon: "👑", name: "보스 슬레이어", desc: "지역 수호 보스 2회 격파", stat: "totalBossKills", target: 2, rewardGold: 300, rewardExp: 220 },
      { id: "q_kills_300", icon: "🏆", name: "전설의 4형제 군단", desc: "누적 몬스터 300마리 처치", stat: "totalKills", target: 300, rewardGold: 420, rewardExp: 320 },
    ],

    // ===== ⚡ Phase A: 확장 능력 풀 16종 (무기/공격 8종 + 패시브 8종, 상세 설명 + 발동방식 + Lv.1~5 수치!) =====
    skills: [
      // --- 🔥 무기 / 공격 8종 ---
      {
        id: "main_up",
        category: "weapon",
        triggerType: "auto",
        icon: "🔥",
        name: "주무기 화력",
        desc: "꼬룡이 기본 공격의 피해량과 탄환 위력이 크게 강해져요. Lv.5 달성 시 초월 무기로 대각성!",
        maxLv: 5,
        weight: 1.25,
        unit: "배",
        valuesByLv: [1.0, 1.35, 1.72, 2.15, 2.75],
        valueLabels: ["기본(100%)", "화력 135%", "화력 172%", "화력 215%", "★초월각성(275%)"],
      },
      {
        id: "extra_proj",
        category: "weapon",
        triggerType: "auto",
        icon: "➕",
        name: "투사체 +1개",
        desc: "기본 공격·산탄포·로켓·번개 등 모든 공격의 동시 발사 수가 +1발씩 늘어나요!",
        maxLv: 5,
        weight: 1.05,
        unit: "발",
        valuesByLv: [1, 2, 3, 4, 5],
        valueLabels: ["+1발", "+2발", "+3발", "+4발", "+5발"],
      },
      {
        id: "pierce_up",
        category: "weapon",
        triggerType: "auto",
        icon: "🎯",
        name: "관통 탄환",
        desc: "탄환이 앞의 적을 뚫고 지나가 뒤에 줄지어 있는 적까지 연속으로 타격해요!",
        maxLv: 5,
        weight: 1.0,
        unit: "회",
        valuesByLv: [1, 2, 3, 4, 5],
        valueLabels: ["1회 관통", "2회 관통", "3회 관통", "4회 관통", "5회 관통"],
      },
      {
        id: "scatter",
        category: "weapon",
        triggerType: "manual",
        icon: "🔫",
        name: "불꽃 산탄포",
        desc: "하단 버튼을 누르면 가까운 적 방향으로 여러 발의 불꽃 산탄을 한꺼번에 퍼부어요!",
        maxLv: 5,
        weight: 1.15,
        valuesByLv: [60, 88, 122, 162, 210],
        cdByLv: [0.98, 0.86, 0.74, 0.62, 0.50],
        pelletsByLv: [3, 3, 4, 4, 5],
        valueLabels: ["3발·피해60", "3발·피해88", "4발·피해122", "4발·피해162", "5발·피해210"],
      },
      {
        id: "nova",
        category: "weapon",
        triggerType: "manual",
        icon: "⚡",
        name: "번개 폭풍",
        desc: "하단 버튼을 누르면 주변 적 머리 위로 강력한 낙뢰를 동시에 여러 발 떨어뜨려요!",
        maxLv: 5,
        weight: 1.15,
        valuesByLv: [130, 185, 250, 330, 430],
        cdByLv: [2.35, 2.05, 1.80, 1.55, 1.32],
        targetsByLv: [3, 4, 5, 6, 8],
        valueLabels: ["3타겟·130", "4타겟·185", "5타겟·250", "6타겟·330", "8타겟·430"],
      },
      {
        id: "ice_ring",
        category: "weapon",
        triggerType: "manual",
        icon: "❄️",
        name: "얼음 결정 폭풍",
        desc: "하단 버튼을 누르면 내 주변 원형으로 얼음 파동을 터뜨려 적을 얼리고 느리게 만들어요!",
        maxLv: 5,
        weight: 1.15,
        valuesByLv: [90, 130, 178, 235, 305],
        cdByLv: [2.65, 2.40, 2.15, 1.92, 1.70],
        radiusByLv: [155, 185, 215, 248, 285],
        chillSecByLv: [1.5, 1.8, 2.1, 2.4, 2.8],
        valueLabels: ["반경155·피해90", "반경185·피해130", "반경215·피해178", "반경248·피해235", "반경285·피해305"],
      },
      {
        id: "orbit",
        category: "weapon",
        triggerType: "orbit",
        icon: "🪐",
        name: "회전 수호성",
        desc: "캐릭터 주위를 상시 회전하며 닿는 적을 자동 베어요! 버튼 탭 시 3초간 광폭 회전!",
        maxLv: 5,
        weight: 1.35,
        valuesByLv: [78, 115, 160, 215, 285],
        countByLv: [2, 3, 4, 5, 6],
        rotSpeedByLv: [3.2, 3.7, 4.3, 4.9, 5.6],
        radiusByLv: [96, 104, 112, 120, 128],
        sizeByLv: [1.0, 1.12, 1.25, 1.38, 1.52],
        valueLabels: ["2개·78", "3개·115", "4개·160", "5개·215", "6개·285"],
      },
      {
        id: "missile",
        category: "weapon",
        triggerType: "manual",
        icon: "🚀",
        name: "범위 폭발 로켓",
        desc: "하단 버튼을 누르면 적에게 명중 시 넓게 폭발하는 고화력 로켓을 발사해요!",
        maxLv: 5,
        weight: 1.15,
        valuesByLv: [150, 210, 280, 365, 470],
        cdByLv: [1.82, 1.58, 1.38, 1.18, 0.98],
        splashByLv: [115, 130, 148, 168, 190],
        valueLabels: ["폭발115·피해150", "폭발130·피해210", "폭발148·피해280", "폭발168·피해365", "폭발190·피해470"],
      },

      // --- ✨ 패시브 8종 ---
      {
        id: "atk_power",
        category: "passive",
        triggerType: "passive",
        icon: "⚔️",
        name: "공격력 강화",
        desc: "기본 공격·보조 무기·회전 수호성 등 내가 주는 모든 피해량이 퍼센트로 상승해요!",
        maxLv: 5,
        weight: 1.1,
        valuesByLv: [0.18, 0.36, 0.55, 0.75, 1.00],
        valueLabels: ["+18%", "+36%", "+55%", "+75%", "+100%"],
      },
      {
        id: "atk_speed",
        category: "passive",
        triggerType: "passive",
        icon: "⏩",
        name: "공격속도 강화",
        desc: "기본 무기 연사 속도가 빨라지고, 모든 보조 무기 쿨타임도 함께 짧아져요!",
        maxLv: 5,
        weight: 1.1,
        valuesByLv: [0.15, 0.30, 0.48, 0.68, 0.90],
        valueLabels: ["+15%", "+30%", "+48%", "+68%", "+90%"],
      },
      {
        id: "haste",
        category: "passive",
        triggerType: "passive",
        icon: "💨",
        name: "이동속도 강화",
        desc: "달리기 속도가 빨라져 적 공격을 쉽게 피하고, 대시 에너지 회복 속도도 빨라져요!",
        maxLv: 5,
        weight: 1.05,
        valuesByLv: [0.10, 0.20, 0.30, 0.42, 0.55],
        energyMultByLv: [0.20, 0.40, 0.65, 0.90, 1.20],
        valueLabels: ["이속+10%", "이속+20%", "이속+30%", "이속+42%", "이속+55%"],
      },
      {
        id: "heal",
        category: "passive",
        triggerType: "passive",
        icon: "❤️",
        name: "최대체력 강화",
        desc: "최대 체력이 영구적으로 늘어나고, 선택 즉시 전체 체력의 35%를 회복해요!",
        maxLv: 5,
        weight: 1.0,
        valuesByLv: [600, 1200, 1900, 2700, 3600],
        healRatio: 0.35,
        valueLabels: ["+600 HP", "+1200 HP", "+1900 HP", "+2700 HP", "+3600 HP"],
      },
      {
        id: "regen",
        category: "passive",
        triggerType: "passive",
        icon: "💚",
        name: "체력 자동재생",
        desc: "싸우는 동안 매초 체력이 자동으로 회복되어 오래 버틸 수 있어요!",
        maxLv: 5,
        weight: 0.95,
        valuesByLv: [35, 75, 120, 175, 240],
        valueLabels: ["초당 +35", "초당 +75", "초당 +120", "초당 +175", "초당 +240"],
      },
      {
        id: "magnet_up",
        category: "passive",
        triggerType: "passive",
        icon: "🧲",
        name: "자석 범위 강화",
        desc: "경험치 보석과 코인이 캐릭터 쪽으로 빨려오는 자석 범위가 넓어져요!",
        maxLv: 5,
        weight: 0.95,
        valuesByLv: [50, 105, 165, 235, 320],
        valueLabels: ["+50px", "+105px", "+165px", "+235px", "+320px"],
      },
      {
        id: "crit_up",
        category: "passive",
        triggerType: "passive",
        icon: "💥",
        name: "크리티컬 확률↑",
        desc: "1.85배 대박 피해를 주는 황금 치명타가 터질 확률이 높아져요!",
        maxLv: 5,
        weight: 1.05,
        valuesByLv: [0.08, 0.16, 0.25, 0.35, 0.48],
        valueLabels: ["+8%", "+16%", "+25%", "+35%", "+48%"],
      },
      {
        id: "proj_size",
        category: "passive",
        triggerType: "passive",
        icon: "🔍",
        name: "투사체 크기↑",
        desc: "총알·폭발 로켓·얼음 파동·회전 무기의 공격 범위와 크기가 커져 명중률이 높아져요!",
        maxLv: 5,
        weight: 1.0,
        valuesByLv: [0.16, 0.32, 0.50, 0.70, 0.95],
        valueLabels: ["+16%", "+32%", "+50%", "+70%", "+95%"],
      },
    ],

    // ===== 5단계 서바이벌 웨이브 (초반 완만 → 중반 탄력 → 후반 대군단 "떼로 쓸기" 커브 + 상한!) =====
    waves: [
      { wave: 1, startSec: 0,   title: "WAVE 1 · 초반 탐색 & 카이팅 시작!",    spawnInterval: 1.25, hpMult: 1.0,  spdMult: 1.0,  maxAlive: 20, dashChance: 0.06, sniperChance: 0.04 },
      { wave: 2, startSec: 36,  title: "WAVE 2 · 무리 합류 & 돌진·저격 출현!", spawnInterval: 0.92, hpMult: 1.32, spdMult: 1.07, maxAlive: 32, dashChance: 0.16, sniperChance: 0.14 },
      { wave: 3, startSec: 76,  title: "⚠️ BOSS WAVE · 정예 대군단 출격!",     spawnInterval: 0.80, hpMult: 1.65, spdMult: 1.12, maxAlive: 40, dashChance: 0.20, sniperChance: 0.16, spawnBoss: true, bossName: "👑 프로스트 예티 킹" },
      { wave: 4, startSec: 118, title: "WAVE 4 · 대군단 몰이! 떼로 쓸어담기!", spawnInterval: 0.66, hpMult: 2.05, spdMult: 1.18, maxAlive: 48, dashChance: 0.24, sniperChance: 0.18 },
      { wave: 5, startSec: 162, title: "👑 FINAL BOSS · 최후의 대군단 결전!",   spawnInterval: 0.68, hpMult: 2.50, spdMult: 1.22, maxAlive: 54, dashChance: 0.26, sniperChance: 0.20, spawnBoss: true, bossName: "👑 아이스 엠퍼러 예티" },
    ],
  };
})();
