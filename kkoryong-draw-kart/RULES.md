# 📜 꼬룡이 그림레이스! (`kkoryong_draw_kart`) — 개발 규칙 (`RULES.md`)

> 작업 경로: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart`
> 마지막 갱신: 2026-12-22 (V17 — 카트라이더 벤치마킹 스튜디오급 오디오 전면 교체: Google Lyria 2 로비/레이스 듀얼 BGM + ElevenLabs SFX v2 19종 MP3 총 21개 자체 생성(1.0MB, 저작권 100% 클린) + 속도 연동 엔진 루프 + 드리프트 스키드 루프 + 파이널랩 1.06x 가속 + SFX 덕킹/리미터/보이스풀링)

---

## 1. 절대 원칙
1. **작업 범위 격리**: 오직 `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart` 폴더 내부만 수정한다. `Orca-Lab` 내 타 프로젝트(`kkoryong_draw_race`, `kkoryong_kart`, `kkoryong_survival`)는 원본 수정 금지(읽기·복사 전용).
2. **커밋·푸시 금지**: Git 커밋/푸시는 형님(사용자)이 명시적으로 지시할 때만 수행한다.
3. **1회 그리기 → 끝까지 레이스**: 레이스 시작 전 1회만 탈것을 그리며, 주행 중에는 다시 그리지 않는다.
4. **벽 없는 포용적 코스 (Wall-Free Forgiving Course)**: 프리미엄 하노이 환경·길가 소품을 적용하되 **가드레일·벽 충돌·즉시 정지·크래시를 전면 금지**한다. 건물(`buildingOffsetFromRoad: 24.5`)과 소품은 코스 밖으로 여유 배치하고, 코스 이탈 시 부드럽게 감속(`grassSpeedMult: 0.74` / `farGrassSpeedMult: 0.62`)하며 길 쪽으로 자동 복귀 안내한다.
5. **코믹 실패 Forgiving & 이유 있는 낙상 원칙**: 랜덤 평지 낙상은 전면 금지(`comedy.randomFallEnabled: false`)하며, 오직 **명확한 이유**(아이템 피격 / 강한 라이벌 충돌 / 불안정 모양으로 오프로드 극단 꺾기 지속)일 때만 꼬룡이가 느리고 과장된 래그돌(`fallDurationSec: 1.65s`, 정면 당황 표정 + 뱅글별)로 데굴 떨어졌다가 2단계("영차!→벌떡!", `climbBackDurationSec: 1.15s`)로 자동 복귀한다(**게임오버 금지**).
6. **전방 주시 라이더 & 동시 2×2 출발 그리드**: 주행 중 꼬룡이 4형제는 반드시 **앞 도로를 바라보며 운전**(`vehicle.riderViewMode: "forward_driver"`, `back_${id}` + 캐릭터별 3D 시그니처 등 액세서리 + 코너 좌/우 측면 전환 + 넘어질 때만 정면 표정). 4명 전원 출발선 직후 2×2 대형(`t = 0.012..0.021`, `passedHalfLap` 검증)에서 동시 출발한다.
6. **6세+ 친화 속도 & 정밀 조향**: `driving.maxSpeed: 28.0` (`~55~66km/h`, 쉬움 모드 `0.84x` 약 `48~55km/h`) + `kkoryong_kart` 정밀 조향(`interpSpeed`, `returnSpeed`, `steerExponent`, `maxTurnRate`, `driftMaxTurnRate`, `turnRateSmoothing`, 속도별 조향)으로 아이들도 쉽게 조종 가능.
7. **100% Config 노출 + 모바일 성능 보호**: 조작(속도·가속·조향·서스펜션 접지·카트 충돌·넘어짐/복귀·AI 난이도/배율/러버밴딩)과 그래픽(환경·조명 프리셋·그림자·디테일·저사양 토글) 전부를 [`src/config.js`](src/config.js) (`window.DRAW_KART_CONFIG`)로 노출하고, 저사양 폰 토글(`✨ 고화질 / ⚡ 저사양`)과 지오메트리·파티클 풀링을 제공한다.
8. **바퀴 접지 · 100% 불투명 라이더 · V5 깔끔한 조명 유지**: 바퀴 최하단은 `vehicle.suspension.groundY (0.04)` 이상으로 월드 `Box3` 클램프해 바닥 관통 0%를 보장하고, 캐릭터(`drvMat`)·카트 전 재질은 `transparent=false, opacity=1.0, depthWrite=true, depthTest=true`로 고정한다. V5의 깔끔한 조명/색감(과도한 블룸/허연 화면 금지)을 유지한다.
9. **카트-카트 상호 개그 충돌 & 경쟁력 있는 AI**: 카트끼리 `comedy.kartCollision.minImpactSpeed` 이상 충돌 시 양쪽 모두 튕기며 짧게(`0.85s`) 넘어졌다가 "벌떡!"(`0.62s`) 자동 복귀한다. AI는 약/중/강 난이도·커브 주행 실력·부스트 패드 탐색·양방향 러버밴딩(`race.aiSpeedGlobalMult`, `race.rubberBandStrength`)으로 잘하면 이기고 실수하면 지는 진짜 경기를 만든다.
10. **OSM 출처 표기**: 하노이 호안끼엠 OSM 기반 도로 레이아웃 사용 시 `Road layout inspired by © OpenStreetMap contributors (ODbL)`를 UI에 표시한다.
11. **선검수 후보고**: Playwright(`headless=True`) 실플레이 검증 + 콘솔 에러 `0` + 스크린샷 육안 검수 후에만 보고한다.

---

## 2. 재활용 출처 (원본 수정 0건)
- **정밀 조향 시스템 & 하노이 호안끼엠 OSM 코스·아이템 풀**: `kkoryong_kart/src/engine.js` 조향 수식(보간·비선형 커브·`maxTurnRate`·`driftMaxTurnRate`·각속도 댐핑) 및 `kkoryong_kart/src/config.js` 9종 활성 아이템·하노이 호안끼엠 OSM 좌표 재활용.
- **그림 그리기 · 모양 분류기**: `kkoryong_draw_race/game.js` (`classifyDrawing`, `classifyStrokes`) 로직을 경량 모듈 [`src/draw_classifier.js`](src/draw_classifier.js)로 이식.
- **꼬룡이 4형제 오리지널 캐릭터 & 서바이벌 악당·보스 관객 에셋**: `kkoryong_survival/assets/kkoryong/*.png` 12종(레이서 전용) + `kkoryong_survival/assets/art/*.png` 악당 8종·보스 8종(총 16종)을 `assets/crowd/`로 복사 사용 (원본 절대 수정 금지).

---

## 3. 조작 설명
- **자동 전진**: 액셀 버튼 없음! 출발 후 그린 탈것의 아기자기한 속도(`~50~66km/h`)로 자동 전진.
- **좌/우 조향 (필수)**: 화면 좌하단 `◀` / `▶` 버튼(`setPointerCapture` 멀티터치 안정화) 또는 키보드 `←`/`→`, `A`/`D`.
- **아이템 사용**: 화면 우하단 `🎁 아이템` 버튼 또는 키보드 `Space`/`E`.
- **드리프트 (선택 — 몰라도 완주·우승 가능)**: 화면 우하단 `🔥 드리프트(선택)` 버튼 또는 키보드 `Shift`를 코너에서 누르고 떼면 급커브 선회 + 미니 부스트 발동.
