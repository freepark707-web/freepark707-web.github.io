# 🏎️ 꼬룡이 카트 (Kkoryong Kart) — HANDOFF.md

## 1. 프로젝트 개요
- **목표**: 꼬룡이 4형제 카트로 실제 하노이 호안끼엠 순환도로를 달리고, 드리프트 부스트 + 확장형 아이템 시스템으로 AI 라이벌 3대를 이기는 3D 싱글 아케이드 레이싱 MVP.
- **스택**: Vanilla JS + Three.js (`vendor/three.min.js`, `kkoryong_survival`과 동일 스택) + 커스텀 아케이드 물리 + WebAudio SFX + 가로 터치/키보드 UI.
- **파일 구조**:
  - `index.html` — 로비(캐릭터/난이도 선택), 레이싱 HUD(순위/랩/실제 도로명/미니맵/터치 조작), 피니시 모달
  - `styles.css` — 가로형 + 모바일 가로 컴팩트 반응형 레이싱 스타일
  - `src/config.js` — `window.KART_CONFIG` (물리·트랙·캐릭터·패시브·20종 아이템 데이터 풀 전체 노출)
  - `src/track.js` — WGS-84 `(lat, lon)` → 3D 로컬 미터 변환, 닫힌 Catmull-Rom 스플라인, 투영/랩/부스트패드/아이템박스 생성
  - `src/sfx.js` — WebAudio 아케이드 엔진음·드리프트·부스트·아이템·카운트다운·피니시 효과음
  - `src/engine.js` — 아케이드 주행·드리프트 상태머신, `EFFECT_HANDLERS` 기반 확장형 아이템 엔진, AI 웨이포인트+러버밴딩, 순위/피니시
  - `src/renderer3d.js` — 호안끼엠 호수·거북탑·테훅 붉은 다리·붓탑·분수대·하노이 일반 주택, 로우폴리 카트+꼬룡이 4형제 스프라이트, 다이나믹 체이스 카메라
  - `src/ui.js` — 로비/HUD/2D 미니맵/피니시 모달/멀티터치+키보드 입력 및 `window.KKORYONG_KART` API

## 2. 실제 도로 데이터 & OpenStreetMap 출처 표기
- **코스**: **하노이 호안끼엠 호수 순환도로 (`hanoi_hoan_kiem`)**
  - 실제 하노이 일방통행(반시계) 방향 재현:
    1. `Phố Đinh Tiên Hoàng` (북상 직선 · 리타이또 광장 · 테훅 다리 · 붓탑)
    2. `Bờ Bắc Hồ Hoàn Kiếm` → `Quảng Trường Đông Kinh Nghĩa Thục` (북서 분수 광장 드리프트 코너)
    3. `Phố Lê Thái Tổ` (남하 호숫가 S자 커브 · 거북탑 전망)
    4. `Phố Hàng Khay` (남쪽 직선 · 남동 최종 코너 → 피니시 직선)
- **출처 표기 (필수 유지)**:
  > `Road layout inspired by © OpenStreetMap contributors (ODbL)`
- **규정 준수**: 구글맵 타일/위성/데이터 일체 미사용, 주변 건물은 공공 랜드마크 + 일반 저폴리 주택만 배치(상업 브랜드 로고/간판 0건).

## 3. `KART_CONFIG` 구조 (`src/config.js`)
| 섹션 | 주요 파라미터 |
|---|---|
| `controls` | `autoAccel` (기본 `true`), `accelRate` (`22.0`), `coastDecel` (`16.0`), `layout{steerBtnSizePx, accelBtnSizePx, driftBtnSizePx, itemBtnSizePx, buttonGapPx, bottomOffsetPx, sideOffsetPx}` |
| `steering` | `interpSpeed` (`5.2`), `returnSpeed` (`7.4`), `maxTurnRate` (`1.55`), `driftMaxTurnRate` (`1.95`), `turnRateSmoothing` (`8.5`), `lowSpeedSteerFactor` (`1.18`), `highSpeedSteerFactor` (`0.72`) |
| `acceleration` | `baseAccel` (`22.0`), `maxSpeed` (`50.0`), `targetZeroToMaxSec` (`2.7`), `earlyCurveFactor` (`0.56`), `midCurveFactor` (`1.32`), `topEndTaper` (`0.50`), `boostInstantKickRatio` (`0.65`) |
| `driver` | `seatOffsetX/Y/Z` (`0, 2.02, -0.06`), `scale` (`2.75`), `leanEnabled` (`true`), `maxLeanDeg` (`18.0`), `leanSmoothSpeed` (`9.0`), `bobAmp` (`0.07`) |
| `camera` | `followDistance` (`7.6`), `height` (`3.65`), `lookAheadDist` (`15.5`), `lookHeight` (`2.25`), `pitchOffsetDeg` (`0`), `fov` (`68`), `driftDistAdd/FovAdd/Shake`, `boostDistAdd/FovAdd/Shake` |
| `assist` | `defaultMode` (`"easy"`), `modes{easy, normal, pro}` — `steeringAssistStrength`, `wallEdgeTriggerRatio`, `cornerLookAhead`, `autoDrift`, `autoDriftCurvature`, `wallSpeedKeep`, `wallPushInForce`, `wallAlignRate` |
| `physics` | `accel`, `maxSpeed`, `steerSpeed`, `driftSteerMult`, `driftSlipAngleDeg`, `driftLateralSlide`, `driftChargeRate`, `driftBoostLevels[1..3]`, `hitInvulnSec` (`2.2`), `spinKeepSpeedRatio` (`0.42`), `boostPadAddSpeed`, `offroadSpeedMult`, `wallRestitution` |
| `race` | `laps` (3), `aiCount` (3), `countdownSec` (3), `aiDifficulty` (`easy`/`normal`/`hard`), `aiDifficulties{...}`, `aiItemUse{enabled, minIntervalSec, maxIntervalSec, globalCooldownSec}`, `itemBoxes{rowCount, boxesPerRow, respawnSec, pickupRadius, rollDurationSec}` |
| `track` | `originLat`, `originLon`, `worldScale`, `roadWidth`, `waypoints[{lat, lon, street, ko}]`, `lakePolygon[]`, `landmarks[]`, `boostPads[]`, `itemBoxRowsT[]` |
| `racers` | 4형제 (`kkoryong`/`gwiryeong`/`naryong`/`ttungryong`) — `imagePath`, `backImagePath`, `sideImagePath`, `kartColor`, `trimColor`, `passiveId` |
| `characterPassives` | 4종 패시브 데이터 풀 (활성 2종: `fire_accel`, `water_drift` / 대기 2종: `grass_boost`, `star_slots`) |
| `items` | 총 20종 아이템 데이터 풀 (활성 10종: 부스트/쉴드 2종 + 앞차 방해 6종 + 뒤차 방해 2종 / 대기 10종) |

## 4. 확장형 `items` & `characterPassives` 데이터 스키마

### 4-1. `items[]` 스키마 (코드 수정 없이 아이템 추가!)
```js
{
  id: "custom_item_id",          // 고유 ID
  name: "아이템 이름",            // 한국어 표시명
  viName: "Tên tiếng Việt",      // 베트남어명
  icon: "⚡",                    // HUD/토스트 아이콘
  category: "boost",             // "attack" | "defense" | "boost" | "disrupt"
  targetRole: "front",           // "self" | "front" | "rear"
  effectType: "speed_boost",     // EFFECT_HANDLERS 키 (아래 목록 참조)
  effectValue: 22.0,             // 주 효과 수치 (속도 증가 / 스턴 초 / 감속 배율 / 방어 횟수)
  durationSec: 2.1,              // 지속 시간 또는 투사체/함정 수명 (초)
  weight: 18,                    // 아이템 박스 등장 확률 가중치
  enabled: true,                 // true = 즉시 활성 / false = 데이터 대기
  color: "#f97316",              // 파티클·HUD 포인트 색
  desc: "설명 텍스트",
  params: { ... },               // effectType별 선택 파라미터 (speed, radius, turnRate, targetRank, aheadOnly, count, spread, slowDurationSec 등)
}
```
- **내장 `effectType` 핸들러 레지스트리 (`src/engine.js`)**:
  - `speed_boost`, `projectile_straight`, `projectile_homing`, `drop_hazard`, `drop_hazard_row`, `drop_slow_zone`, `throw_slow_zone`, `shield`, `global_slow`, `screen_fog`, `invincible_boost`, `cleanse`, `reverse_steer`
- **활성 10종 (`enabled: true`)**:
  - **앞차 방해 6종**: `homing_ember`(🔥 유도 불씨), `fruit_bomb`(🍉 과일 폭탄), `storm_lightning`(⛈️ 먹구름 번개 — 앞쪽 여럿), `coconut_sniper`(🥥 코코넛 저격 — 1등만), `ink_fog`(🦑 먹물 안개 — 앞 시야 가림), `sticky_mud`(🟤 끈끈이 진흙 — 앞으로 투척 감속)
  - **뒤차 방해 2종**: `durian_trap`(🌵 두리안 함정), `scooter_swarm`(🛵 스쿠터 떼 — 뒤 3대 편대 장애물)
  - **자신/방어 2종**: `rocket_boost`(🚀 로켓 부스트), `bubble_shield`(🫧 비눗방울 쉴드)
- **대기 10종 (`enabled: false`)**: `mirror_reflect`, `lotus_barrier`, `cleanse_dew`, `spicy_chili_x3`, `rainbow_aura`, `turbo_engine`, `whirlwind`, `shrink_potion`, `dizzy_reverse`, `pho_puddle`

### 4-2. `characterPassives` 스키마
```js
{
  id: "fire_accel",
  name: "화염 가속 (가속 ↑)",
  icon: "🔥",
  stat: "accelMult",             // "accelMult" | "driftControlMult" | "boostChargeMult" | "maxItemSlots"
  value: 1.24,
  enabled: true,                 // false → true 전환 시 코드 수정 없이 즉시 작동
  desc: "..."
}
```

## 5. QA 검증 결과 (2026-12-21)
- **문법 검사**: `src/*.js` 6개 모듈 `node --check` 전원 통과.
- **헤드리스 Playwright E2E (`ALL_KKORYONG_KART_MVP_QA_PASSED`)**:
  - 로비 꼬룡이 4형제 원본 에셋(12장 복사) 전원 로드, OSM 출처 표기, 활성 패시브 2종(`fire_accel` 1.24x / `water_drift` 1.28x) + 대기 2종, 활성 아이템 6종 + 대기 14종 확인.
  - 자동 전진 주행 → 호안끼엠 북동 코너 드리프트(`isDrifting: true`, `gauge: 0.85`, `Lv.2`, `slipDeg: 26°`) → 떼면 미니 터보 폭발(`68.5 u/s ≈ 206 km/h`, `boostTimer: 2.05s`) 확인.
  - 트랙 아이템 박스 고속 획득(스웹트 안티-터널링 판정) + 6종 아이템(`rocket_boost`, `fruit_bomb`, `durian_trap`, `bubble_shield`, `sticky_mud`, `homing_ember`) 전원 실제 발동·효과 검증.
  - **코드 수정 없는 데이터 확장 검증**: 런타임에 `KART_CONFIG.items.push(custom_mango_nitro)` & `star_slots.enabled = true` 전환만으로 즉시 아이템 발동 및 2슬롯 적용 통과.
  - AI 3대 웨이포인트 주행 + 3랩 완주 + 1~4위 피니시 포디움 모달 확인.
- **액셀 + 조작 배치 + 방해 아이템 8종 확장 QA (`ALL_ACCEL_AND_DISRUPT_QA_PASSED`)**:
  - 기본 `autoAccel: true` 확인 + 로비 토글(`false` 전환) → 새로고침 영구 저장 확인.
  - 수동 액셀 모드: 미입력 시 `0` 정지 → 액셀 입력 시 `50 u/s` 가속 → 떼면 부드럽게 감속(`34 u/s`) → 레이스 중 자동가속 전환 시 자동 가속 복귀 검증.
  - 데스크톱(1280×720) 및 모바일 가로(844×390) 전체 컨트롤(조향 ◀▶, 액셀, 드리프트, 아이템, 속도계, 미니맵) 바운딩박스 **겹침 0건(`OVERLAPS: []`)** 검증.
  - 방해 아이템 8종 전원 실제 발동/타겟팅 확인: 앞차 6종(`storm_lightning` 앞 2대 먹구름, `coconut_sniper` 1등 정조준, `homing_ember`, `fruit_bomb`, `sticky_mud` 앞 투척 착지 웅덩이, `ink_fog` 앞차 시야가림) + 뒤차 2종(`durian_trap`, `scooter_swarm` 3대 편대).
  - 밸런스(피격 후 2.2s 무적 `hit2Blocked: true`, 속도 `20.2` 유지) & AI 아이템 실제 사용(`aiItemsUsed >= 2`, AI 먹물 공격 시 플레이어 먹물 오버레이 발동) 검증 + 콘솔/페이지/네트워크 에러 0.
- **운전 손맛(조향·가속·운전석 캐릭터) 정비 QA (`ALL_DRIVING_FEEL_QA_PASSED`)**:
  - **조향 스무딩**: 1프레임 입력 `steerSmoothed: -0.083, turnRate: 0.012 rad/s`(순간 꺾임 0) → 0.6초 유지 시 부드럽게 `-0.96` 도달(`peakTurn 1.013 <= maxTurnRate 1.55`) → 떼면 중앙 복귀(`-0.006`), 저속(`1.459 rad/s`) > 고속(`1.055 rad/s`) 속도별 민감도 확인.
  - **가속 커브**: 정지 `0` → `0.25s: 3.16` → `0.5s: 6.81`(초반 기울기 `13.62`) → `1.5s: 32.19`(중반 기울기 `25.38`) → `2.3s: 95% maxSpeed` → `2.5s: 49.89`(약 2.5초 부드러운 도달) + 로켓/드리프트 부스트 별도 순간 가속 확인.
- **V2 체감 피드백 반영 (차분한 조향 + 3D 가드레일 + 호안끼엠 3D 디테일 업그레이드, `ALL_V2_3D_GUARDRAIL_STEERING_QA_PASSED`)**:
  - 비선형 조향 곡선(`steerExponent: 1.65`), 보간 완화(`interpSpeed: 2.8`), 고속 민감도 축소(`highSpeedSteerFactor: 0.52`, `maxTurnRate: 0.92`, 실측 `tapTurnRate: 0.024 rad/s`, `highSpdHoldTurn: 0.378 rad/s`), 직진 미세 보조(`straightAssist: 0.14`)로 좌우 휙휙 흔들림 완전 해결.
  - 3D 가드레일 219세그먼트(호숫가 하노이 클래식 녹색 철제 난간+가로등 + 바깥쪽 커브 이중 철제 가드레일) + 코너 `<<<` 쉐브론 표지판 22개 + 물리 경계(`maxWallOffset: 11.35`) 100% 일치.
  - 그라데이션 스카이돔·3점 조명·물결 애니메이션 호안끼엠 호수·석축 제방·연꽃/오리배·아치 창문 3층 거북탑·등불 붉은 테훅 다리·2층 응옥선 사당·하노이 올드쿼터 식민지풍 파사드 텍스처 건물(2열 스카이라인 포함) 적용. 콘솔/페이지/HTTP 에러 0.
- **V5 캐주얼 코너/벽 접근성 보조 QA (`ALL_V5_CASUAL_ASSIST_QA_PASSED`)**:
  - 기본 `assistMode: "easy"` + `easy / normal / pro` 3단계 로비/HUD 토글 및 새로고침 영구 저장 검증.
  - 정면 55° 벽 충돌 테스트: 정지 없이 `minSpeed: 34 u/s` 유지 + 중앙(`endLat: 6.44`)으로 부드럽게 복귀하며 `123.8m` 전진.
  - 손 떼고 북동 급커브 통과 비교: `easy` 모드 = 오토 드리프트 자동 진입 + 벽 충돌 **0회**(`maxAbsLat: 4.69`) + 코너 탈출 자동 부스트 **2회**(`198 km/h`) vs `pro` 모드(보조 OFF) = 오토 드리프트 미발동 + 벽 충돌 5회. 콘솔/페이지/HTTP 에러 0.
