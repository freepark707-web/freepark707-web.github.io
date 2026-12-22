# 🏁 꼬룡이 그림레이스! (`kkoryong_draw_kart`) — 인수인계 문서 (`HANDOFF.md`)

> 작업 경로: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart`
> 상태: **V13 완료 (호안끼엠 호수 풍덩·어푸어푸 수영 탈출 페널티 + V12 공정 AI 밸런스 + V11 동그라미 무진동 + V10 차 바꿔타기 + V9 모양별 움직임 + 아이폰 가로모드 · 로컬 미커밋)**
> 사전 백업: `_backups\pre_v13_lake_swim_penalty_20261221` (V12 백업)

---

## 0-F. V11~V13 최신 고도화 내역 (`2026-12-21`)
1. **V11 동그라미 바퀴 0.0000 완전 무진동 (`src/renderer3d.js`, `src/draw_classifier.js`, `src/config.js`)**:
   - 회전 시 `Box3` 사각 팽창(`√2`)으로 동그라미가 4박자 퉁퉁 튀던 버그를 실제 3D 정점 최저 Y 계산(`_getWheelActualMinY`)으로 교체 + `wheel` 프리셋 36각 진원화(`bodyYRange: 0.0000`).
2. **V12 공정 모양·AI 밸런스 (`src/engine.js`, `src/config.js`)**:
   - AI의 느린 모양 강제 동그라미 속도 보정 치트를 제거해 AI도 자기 모양 실제 속도를 따르게 교정 + 양방향 러버밴딩 균형화.
3. **V13 호안끼엠 호수 풍덩 & 어푸어푸 수영 탈출 페널티 (`config.driving.lakeSwim`, `src/track.js`, `src/engine.js`, `src/renderer3d.js`, `src/sfx.js`, `src/ui.js`)**:
   - 호수 폴리곤 정밀 판정(`isPointInLake`) + 호수 쪽 진입 허용(`maxLakeRoamOffset: 62`).
   - 호수 입수 시 풍덩 물보라·효과음(`waterSplash`) + 카트 반잠수 출렁임 + 2중 원형 물결 링 + 꼬룡이 어푸어푸 수영 모션 + 속도 페널티(`swimSpeedMult: 0.44`) + HUD `"🏊 어푸어푸 수영 중!"`.
   - `◀/▶` 조종 및 `autoShoreAssist` + `maxSwimSec` 안전장치로 절대 호수에 갇히지 않고 육지 탈출 시 점프·물털기(`waterExit`)로 복귀!

---

## 0-E. V10 충돌·헤롱 시 "차 바꿔타기" 개그 (`2026-12-21`)
- **동작 (`config.comedy.kartSwap`, `src/engine.js`, `src/renderer3d.js`, `src/sfx.js`, `src/ui.js`)**:
  - 카트 충돌(또는 근접 동시 헤롱/다운) 시 조건(`chance`, `minImpactSpeed`, `maxProximityDist`, `cooldownSec`, `includePlayer`, `preferDifferentShape`)이 맞으면 두 라이더의 차 바꿔타기가 예약되고, 복귀(`falling → climbing`) 순간 서로의 **카트 차체 색상·번호 + 3D 그린 바퀴/발·다리/스프링 + 모양별 움직임 물리**가 통째로 교환됨!
  - 명확한 연출: `"🔄 아이쿠! 차 바꿔탔다!! 🛞→🦵발·다리 😂"` 콜아웃 배너 + 코믹 스위치 효과음(`SFX.kartSwap`) + 황금/하늘 먼지 스파크 + HUD 배지 황금 강조(`.veh-pill.is-swapped` + `"🔄 차 바꿔탐!"`).
  - 각 라이더의 위치·랩·진행률·순위는 건드리지 않아 바꿔타기로 경기가 꼬이거나 못 끝나는 현상 0%!

---

## 0-D. V9 그린 모양별 "움직임 차별화" 핵심 업그레이드 (`2026-12-21`)
- **모양 = 핸들링·흔들림·바운스·장단점 결정 (`config.shapeMotion`, `config.shapes.*`, `src/engine.js`, `src/renderer3d.js`, `src/draw_classifier.js`)**:
  - 🛞 **동그라미 (`wheel`)**: `smooth` — 최고속(`1.08x`), 비단처럼 매끈(`waddleAmp 0.04`, `bounceAmp 0`, `steerJitter 0`), 대신 오프로드 약함(`0.04`).
  - 🔲 **네모 (`square`)**: `square_clunk` — 4박자 각진 덜컹덜컹 상하 바운스(`0.72`), 속도 맥동·둔탁한 코너(`0.86x`), 대신 **충돌 넉백 45% 저항(`bumpResist 0.45`) + 오프로드 강함(`0.22`) + 높은 가속(`1.15x`)**.
  - △ **세모 (`triangle`)**: `triangle_jitter` — 3박자 비대칭 불규칙 톡톡 튐(`0.86`) + 까다로운 핸들링 떨림(`steerJitter 0.42`), 대신 **드리프트 충전 1.48배 + 날카로운 코너(`1.18x`)**.
  - 🦵 **발·다리 (`legs`)**: `waddle_step` — 압도적 좌우 뒤뚱(`waddleAmp 1.38`, `waddleSwayX 0.72`) + 양발 교대 스윙 워킹 3D 모션, 대신 **오프로드 최강(`0.26`) + 민첩 스텝 코너(`1.14x`)**.
  - 🌀 **스프링 (`spring`)**: `spring_boing` — 큰 포물선 하이점프(`bounceAmp 1.65`) + 카툰 스쿼시&스트레치 + **착지 탄성 가속 맥동(`speedPulseAmp 0.16`) + 잔디 점프 돌파**.
  - 애매한 자유 드로잉도 `chaos`에 몰아넣지 않고 가장 가까운 움직임 프로필로 매핑(`src/draw_classifier.js`).
  - 전 모양에서 `THREE.Box3` 바퀴 바닥 접지 클램프(`>= 0.04`), 불투명 라이더, 상호 개그 충돌, 아이폰 330px 가로모드 100% 유지!

---

## 0-C. V7 물리 · 충돌 · AI 4종 수정 (`2026-12-21`)
1. **수정 1 — 바퀴가 바닥 뚫는 버그 근본 해결 (`config.vehicle.suspension`, `src/renderer3d.js`)**:
   - `buildDrawnPartMesh()`에서 그린 바퀴 실제 외경(`maxRadial + tubeR + 0.04`)을 무제한 정확 측정하고, `chassisGroup`을 `liftDelta`만큼 올려 정지 시에도 바퀴가 아스팔트 위에 정확히 접지되게 수정.
   - `render()`에서 3D 기울임 + 바운스 상한(`bounceScale: 0.72`, `maxBounceHeight: 1.15`, `maxRollDeg: 24`, `maxPitchDeg: 10`) 적용 후, 월드 `THREE.Box3`로 좌/우 바퀴 최하단 Y를 측정해 `groundY (0.04)` 미만으로 절대 내려가지 않도록 실시간 접지 클램프.
2. **수정 2 — 라이더(꼬룡이) 반투명 교정 (`config.vehicle`, `src/renderer3d.js`)**:
   - 꼬룡이 스프라이트(`drvMat`: `alphaTest: 0.45`, `toneMapped: false`)와 카트 전 파츠 재질에 `transparent: false, opacity: 1.0, depthWrite: true, depthTest: true` 강제 적용.
   - 반투명 외곽선 오버레이 기본 OFF(`driverOutlineEnabled: false`)로 배경 비침·실루엣 겹침 0% 달성.
3. **수정 3 — 카트끼리 부딪치면 둘 다 넘어짐 개그 (`config.comedy.kartCollision`, `src/engine.js`)**:
   - 카트-카트 충돌 감지(`minImpactSpeed: 4.5`, `bumpRadiusMult: 1.08`, 출발 1.6초 보호 `startGraceSec`) 시 양쪽 카트 모두 반대 방향으로 튕김(`knockbackDist: 2.35`, `knockbackVel: 8.5`) + 기존 래그돌 넘어짐 재사용(`downDurationSec: 0.85s`) → 빠른 "벌떡!" 자동 복귀(`climbDurationSec: 0.62s`) + `pairCooldownSec: 4.2s`로 짜증 방지.
4. **수정 4 — AI 경쟁력 강화 ("항상 1등" 문제 해결 · `config.race`, `src/engine.js`)**:
   - 기본 난이도 `normal(중)` 전환, `aiSpeedGlobalMult`·`rubberBandStrength`·`aiDifficulties.{easy, normal, hard}`(`speedMult: 0.94 / 1.01 / 1.07`, `cornerSkill`, `boostPadSeek`, `offroadMistake`, `rubberBehind`, `rubberAhead`) 노출.
   - AI에 커브 예측 주행·부스트 패드/아이템 박스 추적·코너 드리프트 미니부스트·저속 도형 속도 하한 보정 + 부드러운 양방향 러버밴딩을 적용해 잘하면 이기고 실수하면 지는 진짜 경쟁 구현.

---

## 0-B. V5 대규모 퀄리티 & 레이스 공정성 업그레이드 (`2026-12-21`)
1. **캐릭터가 앞 도로를 보고 운전 (`vehicle.riderViewMode: "forward_driver"`, `signatureBackParts: true`)**:
   - 주행 중 `back_${id}`(`toneMapped: false`)로 **앞 도로를 바라보며 운전** + 캐릭터별 3D 시그니처 등 액세서리 부착(꼬룡이 3D 황금 등돌기·반다나 매듭, 귀룡이 3D 핑크·골드 리본, 나룡이 수면모자 황금 방울, 뚱룡이 3D 핑크 도넛 배낭!).
   - 코너 조향 시 좌/우 측면 표정(`side_l`/`side_r`) 자동 전환, 넘어질 때만 정면 코믹 표정(`front_${id}`) 노출.
2. **이유 있는 낙상만 발동 (`comedy.randomFallEnabled: false`)**:
   - 평지 랜덤 낙상 로직 완전 제거! 오직 **아이템 피격**, **강한 라이벌 충돌(`rivalCrashRelSpeed: 13.5`)**, **불안정 모양(`stab < 0.65`)으로 오프로드 극단 조향 지속(`oversteerFallHoldSec: 1.25s`, 사전 경고 콜아웃 후)** 시에만 납득되는 이유로 넘어짐.
3. **라이벌 출발 시 순간이동/선행 버그 근본 수정 (`src/engine.js`)**:
   - 기존 AI가 출발선 뒤(`t = 0.99/0.98/0.97`)에서 시작해 출발 0.5초 만에 `deltaT < -0.5`로 `LAP 2`로 점프하던 버그를 수정.
   - 플레이어 + 라이벌 3명 전원 출발선 바로 앞 2×2 밀착 그리드(`t = 0.012..0.021`, `lat = ±3.5`)에서 동시 출발하며 `passedHalfLap` 통과 후에만 랩이 증가하도록 안전화.
4. **마리오카트급 다층 3D 레이싱 카트 + 풍성한 하노이 그랑프리 배경 (`src/renderer3d.js`, `src/config.js`)**:
   - **카트 퀄리티**: 레이싱 스트라이프·번호판 텍스처(`makeKartBodyTexture`), 하부 플로어팬, 유선형 노즈콘, 사이드 크래시 포드·러버 가드, 트윈 위시본 서스펜션 암, 리어 엔진 블록·디퓨저, 드리프트/부스트 연동 발광 LED 브레이크등, 트윈 크롬 배기관, 엔드플레이트 포함 멀티피스 리어 스포일러, 회전 스티어링 휠 + 계기판 대시보드, 트레드 무늬·메탈 허브캡 그린 바퀴!
   - **배경 풍성화**: 원경 하노이 구릉·도시 파노라마 링(`skylineRingEnabled`), 밀집 2열 구시가지 콜로니얼 상가(`step = 5`) + 베트남 로컬 문화 간판(`PHỞ HÀ NỘI`·`CÀ PHÊ SỮA`·`BÁNH MÌ`·`TRÀ CHANH` 등, 상업 로고 0%), 4층 수관 봉황꽃(`Phượng Vĩ`)·황금꽃·수양버들 가로수(`flamboyantTreesEnabled`), 호숫가 공원 생울타리·꽃밭·나무 벤치, 더블-글로브 가로등, 카페 파라솔·하노이 플라스틱 의자, 하늘 위 떠다니는 축제 열기구 4기(`floatingBalloonsEnabled`). 벽 없는 포용 코스·OSM 출처·저사양 토글 100% 유지!

---

## 0-A. V4 카메라 + 꼬룡이 라이더 + 둥근 3D 탈것 업그레이드 (`2026-12-21`)
1. **앞 도로·커브가 시원하게 보이는 카메라 (`config.camera`)**:
   - `followDistance: 7.4 → 9.4`, `height: 3.68 → 5.55`, `lookAheadDist: 15.5 → 22.0`, `lookHeight: 2.18 → 1.40`, `pitchOffsetDeg: -2.0`, `fov: 64`.
   - 꼬룡이 머리가 앞 도로를 가리지 않고 카트가 화면 하단 1/3에 안착하며 다가오는 코너·아이템 박스·라이벌이 한눈에 보임.
2. **라이더 꼬룡이 선명화 (흰 블롭 현상 해결 · `config.vehicle`)**:
   - `kkoryong_survival/assets/kkoryong/*.png` 12종 최신 복사 + `drvMat`/`drvOutMat`에 `toneMapped: false` 적용해 ACES 톤매핑 물빠짐 제거.
   - `riderViewMode: "cute_face"` 기본 적용(활짝 웃는 꼬룡이 정면 + 코너 조향 시 좌/우 측면 표정 자동 전환) + 슬림 외곽선(`1.045`, `0.56`) + 낮고 둥근 등받이.
3. **둥글고 귀여운 3D 탈것 & 그린 곡선 정돈 (`config.vehicle.finish`)**:
   - 캡슐형 둥근 토이 카트 섀시 + 둥근 앞범퍼·동글 헤드라이트·낮은 둥근 스포일러·트윈 크롬 배기관·글로시 허브캡.
   - 플레이어가 그린 스트로크에 Chaikin 곡선 다듬기(`strokeSmoothingPasses: 2`) + `CatmullRomCurve3` + `TubeGeometry` 적용해 그린 형태를 살리면서도 둥글고 깔끔하게 정돈.

---

## 0. V3 주요 업그레이드 내역 (`2026-12-21`)
### [A. 조작 튜닝 — 6세+ 조종 가능 + 웃긴 순간 또렷하게]
1. **넘어짐/복귀 느리게 & 과장된 코미디 가독성 (`config.comedy`)**:
   - `fallDurationSec`: `0.78s → 1.65s` (카툰 저중력 `15.2`, 바운스 탄성 `0.56`, 바운스마다 먼지 파티클, 공중 체공·스쿼시&스트레치·오버사이즈 뱅글별).
   - `climbBackDurationSec`: `0.54s → 1.15s` (1단계 "영차!" 몸 일으키기 → 2단계 "벌떡! 뿅!" 높은 점프 포물선 재탑승 + 착지 쿠션 스쿼시).
   - `ragdollExaggeration: 1.45`로 과장 정도 일괄 조절 가능. 낙상 중에도 속도 `42%` 유지(게임오버 ❌).
2. **전체 속도 하향 (`config.driving` + `race.aiDifficulties`)**:
   - `driving.maxSpeed`: `42.0 → 28.0` (`speedDisplayMult: 2.2`, 표시 약 `55~66 km/h`), `accelRate: 23.0 → 14.5`.
   - 난이도별 플레이어 속도 배율 노출: 🐣 쉬움(기본) `0.84x` (`~48~55 km/h`) / 🐥 보통 `1.00x` / 🦖 어려움 `1.12x`.
3. **`kkoryong_kart` 정밀 조향 시스템 이식 (`config.driving.steering` + `src/ui.js`)**:
   - 입력 보간(`interpSpeed: 4.4`), 중앙 복귀(`returnSpeed: 7.2`), 비선형 커브(`steerExponent: 1.28`), 평상 `maxTurnRate: 1.55`, 드리프트 급커브 `driftMaxTurnRate: 2.35`, 각속도 댐핑(`turnRateSmoothing: 7.5`), 속도별 조향(`1.15 → 0.78`), 직진 미세 정렬(`straightAssist: 0.14`).
   - 터치 버튼에 `setPointerCapture` + 독립 `pointerId` 추적을 적용해 모바일 멀티터치·손가락 미세 이탈 시 조향 끊김 해소.

### [B. 프리미엄 그래픽 업그레이드 + 모바일 성능 최적화 (`config.graphics`)]
4. **조명·톤매핑·실시간 그림자**:
   - `ACESFilmicToneMapping` + 3종 조명 프리셋(`hanoi_golden` 기본 / `hanoi_sunset` / `sunny_bright`) + 플레이어 추적 `PCFSoftShadowMap` (`1024×1024`, 텍셀 스냅으로 그림자 떨림 제거).
5. **프리미엄 PBR 재질 & 입체 하노이 구시가지**:
   - `MeshStandardMaterial` 기반 512px 아스팔트(타이어결·이중 점선·연석), 화강암 베벨 보도, 에메랄드 호수 커스틱 물결, 수피 텍스처, 기와지붕 텍스처, 512px 프랑스-베트남 콜로니얼 스터코 파사드.
   - 3D 돌출 줄무늬 카페 어닝, 연철 발코니 난간, 석조 기단, 거북탑·테훅 붉은다리·응옥선 사당·애니메이션 분수·백조 보트·스카이라인 타워.
6. **길가 생활 디테일 & 모바일 최적화**:
   - 빈티지 가로등, 베트남 축제 등불 가랜드, 카페 파라솔, 부겐빌레아 꽃화분, 코너 방향 화살표 표지판(충돌 0%), 흐르는 입체 구름, 풀링된 먼지 파티클 36개.
   - 로비 상단 `✨ 고화질 / ⚡ 저사양` 토글(`graphics.lowSpecMode`, `detailLevel`) + 로컬 저장(`localStorage[storageKey]`)으로 선호 캐릭터·난이도·배경·그래픽 품질·최고기록 영구 유지.

---

## 1. Config 구조 (`src/config.js` → `window.DRAW_KART_CONFIG`)
- `environment`: `preset` (`hanoi_hoan_kiem` | `meadow_rainbow`), `showOsmBadge`, `osmAttribution`, `landmarksEnabled`, `buildingsEnabled`, `lakeEnabled`, `treesEnabled`, `buildingOffsetFromRoad`.
- `graphics`: `detailLevel` (`high` | `medium` | `low`), `lowSpecMode`, `lightingPreset` (`hanoi_golden` | `hanoi_sunset` | `sunny_bright`), `lightingPresets{}`, `shadowsEnabled`, `shadowMapSize`, `shadowFrustumHalf`, `roadsidePropsEnabled`, `lanternGarlandsEnabled`, `animatedClouds`, `dustParticlesEnabled`, `maxDprHigh`, `maxDprLow`.
- `vehicle`: `overallScale`, `drawnPartScale`, `seatOffset{X,Y,Z}`, `driverScale`, `driverOutlineEnabled`, `driverOutlineScale`, `handlebarsEnabled`, `leanEnabled`, `maxLeanDeg`.
- `comedy`: `enabled`, `flipAngleThresholdDeg`, `bigCollisionThreshold`, `ragdollExaggeration`, `ragdollStrength`, `ragdollThrowSpeed`, `ragdollUpVel`, `ragdollGravity`, `ragdollBounce`, `fallDurationSec`, `climbBackDurationSec`, `keepSpeedRatio`, `climbSpeedRatio`, `cooldownSec`, `dizzyStarsEnabled`, `panicWobbleEnabled`, `soundsEnabled`.
- `driving`: `autoForward`, `maxSpeed`, `accelRate`, `speedDisplayMult`, `steering.{interpSpeed, returnSpeed, steerExponent, maxTurnRate, driftMaxTurnRate, turnRateSmoothing, lowSpeedSteerFactor, highSpeedSteerFactor, straightAssist}`, `offroad.{hardWallsEnabled: false, grassSpeedMult, farGrassSpeedMult, maxRoamOffset, softReturnStartOffset, softReturnTurnRate}`, `drift.{enabled, turnRateMult, driftSteerMult, slipAngleDeg, lateralSlide, boostLevels[]}`.
- `camera`: `followDistance`, `height`, `lookAheadDist`, `lookHeight`, `fov`, `driftDistAdd`, `driftFovAdd`, `boostDistAdd`, `boostFovAdd`, `followSmooth`, `lookSmooth`, `fovSmooth`.
- `race`: `laps`, `aiCount`, `aiDifficulty`, `aiDifficulties.{easy, normal, hard}` (`playerSpeedMult` 포함), `aiShapePool`, `aiItemUse`, `itemBoxes`.
- `shapes{}`, `track{}`, `racers[]`, `items[]`.
- `crowd` (V14~V15): `enabled`, `density`, `lowSpecDensityMult`, `baseClusters`, `perClusterMin/Max`, `baseSize`, `bossRatio`, `bossSizeMult`, `animateRange`, `bubbleRange`, `maxBubblesHigh/Low`, `bubbleMinSpacing`, `bubbleRefreshSec`, `moodFlipGraceSec`, `moodFlipBoostSec`, `sfxEnabled`, `sfxVolume`, `sfxCooldownSec`, `sprites[]` (서바이벌 악당 8종), `bossSprites[]` (대형 보스 8종), `messages.{cheer, meh, boo}`, `moodStyles.{cheer, meh, boo}`.
- `audio` (V16 신규): `enabled`, `masterVolume`, `muted`, `maxActiveVoices (32)`, `limiterEnabled`, `categories.{crowd, items, crash, lake, drive, race, ui}` (`enabled`/`volume`), `bgm.{enabled: false, volume, tempoBpm}`.

### V16 추가 내역 (효과음 전체 패스 — 커밋 전 로컬 완료)
- **사전 백업**: `_backups/pre_v16_sfx_full_pass_20261222`
- **저작권 100% 클린 & 0KB 용량**: 외부 음원 0%, 100% WebAudio 오리지널 프로시저럴 코믹 신스.
- **오디오 버스 & 중첩 방지**: `MasterGain` → `DynamicsCompressorNode` 소프트 리미터 → `destination` + 키별 쿨다운/동시성 + 우선순위 전역 보이스 풀링(`maxActiveVoices: 32`, 주행/BGM은 65% 상한으로 핵심 SFX 보호).
- **7대 코믹 SFX 완비**: ① 관객 환호/야유, ② 아이템별 차별화 발동음(과일폭탄 퐁/펑·터보 슈웅·실드 반짝·번개·진흙 등), ③ 충돌 쿵+와장창+코믹 "삑!" & 차 바꿔타기 스왑음, ④ 호수 풍덩+허우적+탈출, ⑤ 모양별 바퀴 구르는 소리(동글 매끈 vs 네모 덜컹 vs 세모 톡탁 vs 발다리 뽀짝 vs 스프링 띠용) + 부스트 슈웅, ⑥ 출발 신호·추월·1위 등극 팡파레·랩·결승선, ⑦ 그리기 획/완료/버튼 UI 클릭 + 선택 BGM 토글(기본 off) + 스피커(`#btn-mute`) 음소거 `localStorage` 영구 저장.

### V14 추가 내역 (관객 + 순위별 변덕 반응 + 환호/야유 효과음 — 커밋 전 로컬 완료)
- **사전 백업**: `_backups/pre_v14_crowd_mood_sfx_20261221`
- **관객 에셋 복사 (원본 미수정)**: `assets/crowd/{fan_duck,fan_dalat,fan_hanoi}.png` + 기존 `assets/kkoryong/*.png` 4종 = 총 7종 귀여운 캐릭터 혼합 배치.
- **성능 최적화**: 단일 공유 `PlaneGeometry(1,1)` + 불투명 공유 `MeshBasicMaterial` 팔레트(`alphaTest:0.45, transparent:false`) + `animateRange(74m)` 반경 컬링 + `maxBubbles(고4/저2)` 스프라이트 풀 + `CanvasTexture` 캐싱 + 저사양 토글(`setLowSpecMode(true)`) 시 관객 수 `107→40`·말풍선 `4→2` 자동 절감.
- **순위별 변덕 반응 & 효과음**: 1등(`cheer`: 팔짝 환호 점프 + 노랑/핑크 말풍선 + `SFX.crowdCheer`) ↔ 중위권(`meh`: 심드렁 까딱) ↔ 꼴등(`boo`: 찌그러진 삐짐·절레절레 포즈 + 파랑 야유 말풍선 + `SFX.crowdBoo`). 순위 변경 순간 말풍선·포즈·효과음 즉시 뒤집힘.

---

## 2. 파일 구성
- `index.html`, `styles.css` — 1회 그리기 스튜디오 + 고화질/저사양·환경·난이도 토글 + 레이스 HUD + 결과 모달
- `src/config.js` — 전체 조작·코미디·그래픽·조명·모양·아이템·트랙 Config
- `src/draw_classifier.js` — 그림 분류기 + 정규화 + 프리셋
- `src/sfx.js` — WebAudio 우당탕/에구/어어어/뿅/뱅글별/부스트/아이템 효과음
- `src/track.js` — 벽 없는 순환 스플라인 트랙 (하노이 호안끼엠 OSM)
- `src/renderer3d.js` — 프리미엄 Three.js 3D 환경(PBR·그림자·길가 디테일) + 그린 탈것 + 느리고 과장된 래그돌 연출
- `src/engine.js` — 6세+ 속도 + `kkoryong_kart` 정밀 조향 + 래그돌 상태머신 + 벽 없는 이탈 감속 + 아이템 + AI + 로컬 저장
- `src/ui.js` — 그리기 패드 + 멀티터치 캡처 조향 바인딩 + 그래픽/난이도 토글 + QA API
- `vendor/three.min.js`, `assets/kkoryong/*.png`
