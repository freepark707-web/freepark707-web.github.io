# 🏁 꼬룡이 그림레이스! (`kkoryong_draw_kart`) — 인수인계 문서 (`HANDOFF.md`)

> 작업 경로: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart`
> 상태: **V2 완료 (하노이 배경 재활용 + 제대로 탑승 + 래그돌 떨어짐/자동 복귀 + 코믹 반응/사운드 + 전체 보정 · 미커밋)**
> 사전 백업: `_backups\pre_hanoi_comedy_polish_20261221`

---

## 0. V2 주요 업그레이드 내역 (`2026-12-21`)
- **A. 하노이 호안끼엠 배경 재활용 (벽 없는 포용 코스 유지)**:
  - `kkoryong_kart`의 3D 하노이 환경(오후 하늘·태양·구름, 호안끼엠 에메랄드 호수·화강암 제방·연꽃·백조 보트, 거북탑 `Tháp Rùa`, 응옥선 사당 & 붉은 테훅 다리, 붓탑, 분수, 리타이또 정자, 구시가지 콜로니얼 건물·스카이라인 타워·수양버들) 전체 이식.
  - 가드레일/벽 0% + 건물 `23u` 이격 배치로 벽 없는 포용적 코스(이탈 시 부드러운 감속 + 자연 복귀) 100% 보존.
  - 로비/인게임 하단에 `Road layout inspired by © OpenStreetMap contributors (ODbL)` 출처 표기 + 로비에서 `🏙️ 하노이` / `🌈 초원` 즉시 전환 지원.
- **B. 꼬룡이 제대로 탑승 + 래그돌 떨어짐 & 자동 복귀 + 코믹 반응/사운드**:
  - 쿠션 안장 + 등받이 + 조향 연동 핸들바 + 고대비 다크 외곽선으로 꼬룡이가 탈것에 착! 앉아 타는 자세 보정.
  - 탈것이 임계각(`44°`) 이상 뒤집히거나 아이템/강한 충돌 시 → 꼬룡이가 3D 포물선 **래그돌(`falling`, `0.78s`)**로 데굴 떨어졌다가 → **스스로 기어올라 재탑승(`climbing`, `0.54s`)** 후 계속 주행(**게임오버 없음**, 속도 `54%` 유지).
  - 코믹 반응: 머리 위 3D **뱅글뱅글 황금 별(`dizzyGroup`)** + 당황 땀방울(`panicGroup`, `"어어어~ 기우뚱!"`) + HUD 상태 뱃지 + WebAudio 웃긴 사운드(`uhOh`, `crashTumble`, `aigu`, `pyongMount`, `dizzyStars`).
- **C. 전체 보정 & 폰 시인성**:
  - 따뜻한 하노이 오후 톤으로 조명·UI·캐릭터·아이템 박스(`boxScale: 2.65` + 바닥 황금 링) 일관성 정비.
  - 몰입형 카메라(`followDistance: 7.4`, `height: 3.72`, `fov: 67`)로 폰(`844×390`)에서 캐릭터·탈것·전방 코너·아이템 박스가 모두 또렷하게 보이도록 튜닝.

---

## 1. 핵심 재미 루프 구현 현황
1. **레이스 전 1회 그리기 스튜디오 (`#draw-lobby`)**:
   - 꼬룡이 4형제(`꼬룡이 / 귀룡이 / 나룡이 / 뚱룡이`) 선택 + AI 난이도(`쉬움 / 보통 / 어려움`) 선택.
   - 자유 그리기 캔버스(`#draw-pad`, 마우스/터치 다중 스트로크 지원) + 1탭 프리셋 6종(`🛞 바퀴`, `🦵 다리`, `🌀 스프링`, `⭐ 별`, `🔲 네모`, `💥 낙서`).
   - 실시간 모양 분류 + 속도/안정/뒤뚱 스탯 바 + 완성도 보너스 표시.
2. **그린 모양 → 실제 3D 탈것 & 뒤뚱 물리**:
   - 플레이어가 그린 스트로크 좌표를 실제 3D 튜브 바퀴/다리/스프링 메시(`buildDrawnPartMesh`)로 생성해 좌·우 차축에 장착하고, 꼬룡이가 그 위에 올라탄 모습으로 주행.
   - 8종 모양별 고유 구동: `wheel`(빠르고 안정 구름), `legs`/`spider`(180° 교대 뒤뚱 걸음 + 잔디 저항), `spring`(스쿼시-스트레치 통통 점프), `star`/`square`/`triangle`(덜컹/쿵쿵 회전), `chaos`(대폭소 뒤뚱 + 가끔 엉뚱 터보 발동!).
   - 귀여운 꽈당 연출: 가끔 옆으로 떼굴 넘어지다(`"앗! 꽈당~ 🤪"`) `0.72s` 만에 벌떡 회복 점프(속도 56% 유지 — 짜증 0%).
3. **벽 없는 포용적 코스 (`src/track.js` + `src/engine.js`)**:
   - 하드 벽/가드레일 0%. 도로 밖 잔디로 이탈 시 `grassSpeedMult: 0.72` / `farGrassSpeedMult: 0.60`로 부드럽게 감속만 되며, 멀리 벗어나면 길 쪽으로 부드럽게 자동 복귀 안내.
4. **아이템(핵) + AI 레이스 + 피니시/순위**:
   - `kkoryong_kart` 9종 활성 아이템 데이터 풀(로켓 부스트, 비눗방울 쉴드, 과일 폭탄, 유도 불씨, 코코넛 저격 1등, 먹구름 번개, 끈끈이 진흙, 두리안 함정, 스쿠터 떼)을 플레이어·AI 모두 사용.
   - 3바퀴 완주 후 순위표(`#finish-modal`)에서 같은 탈것 재경기 또는 새 탈것 그리기 선택 가능.

---

## 2. Config 구조 (`src/config.js` → `window.DRAW_KART_CONFIG`)
- `shapes.{wheel, legs, spider, spring, star, square, triangle, chaos}`: `speedMult`, `stability`, `wobbleAmp`, `wobbleFreq`, `lateralWiggle`, `strideAmp`, `hopHeight`, `hopFreq`, `spinStyle`, `offroadResist`, `tumbleChancePerSec`, `chaosSurgeChance`.
- `drawingQuality`: `enabled`, `maxSpeedBonus` (`0.06`), `maxStabilityBonus` (`0.08`).
- `wobble`: `globalScale` (`1.0`), `tumbleEnabled`, `tumbleDurationSec` (`0.72`), `tumbleKeepSpeedRatio` (`0.56`), `tumbleCooldownSec` (`5.5`), `chaosSurgeAddSpeed`, `funnyCallouts`.
- `driving`: `autoForward` (`true`), `baseSpeed` (`40.0`), `accelRate`, `maxTurnRate`, `gentleRoadAlign`, `offroad.{hardWallsEnabled: false, grassSpeedMult: 0.72, farGrassSpeedMult: 0.60, softReturnStartOffset, softReturnTurnRate}`, `drift.{enabled, turnRateMult, boostLevels[]}`.
- `race`: `laps` (`3`), `aiCount` (`3`), `aiDifficulty`, `aiDifficulties.{easy, normal, hard}`, `aiShapePool`, `aiItemUse`, `itemBoxes`.
- `track`: `roadWidth` (`22.0`), `waypoints[]`, `boostPads[]`, `itemBoxRowsT[]`.
- `racers[]`: 꼬룡이 4형제 자산 경로(`assets/kkoryong/*.png`).
- `items[]`: 데이터 추가만으로 확장 가능한 아이템 풀 9종.

---

## 3. 파일 구성
- `index.html`, `styles.css`
- `src/config.js` — 전체 파라미터·모양·아이템·트랙 Config
- `src/draw_classifier.js` — 그림 분류기 + 정규화 + 프리셋
- `src/sfx.js` — WebAudio 뒤뚱/통통/꽈당/부스트/아이템 효과음
- `src/track.js` — 벽 없는 순환 스플라인 트랙
- `src/renderer3d.js` — Three.js 3D 그린 탈것 + 꼬룡이 라이더 + 공원 코스
- `src/engine.js` — 자동전진 + 뒤뚱/꽈당 + 벽 없는 이탈 감속 + 아이템 + AI + 순위 엔진
- `src/ui.js` — 1회 그리기 스튜디오 + 레이스 HUD + 결과 화면
- `vendor/three.min.js`, `assets/kkoryong/*.png`
