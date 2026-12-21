# 🏁 꼬룡이 그림레이스! (`kkoryong_draw_kart`) — 인수인계 문서 (`HANDOFF.md`)

> 작업 경로: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart`
> 상태: **MVP 완료 (로컬 검증 완료 · 미커밋)**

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
