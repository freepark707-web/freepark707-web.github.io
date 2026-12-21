# 📜 꼬룡이 그림레이스! (`kkoryong_draw_kart`) — 개발 규칙 (`RULES.md`)

> 작업 경로: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart`
> 최초 작성: 2026-12-21 (MVP — "그려서 뒤뚱 달리는" 레이싱)

---

## 1. 절대 원칙
1. **작업 범위 격리**: 오직 `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart` 폴더 내부만 수정한다. `Orca-Lab` 내 타 프로젝트(`kkoryong_draw_race`, `kkoryong_kart`, `kkoryong_survival`)는 원본 수정 금지(읽기·복사 전용).
2. **커밋·푸시 금지**: Git 커밋/푸시는 형님(사용자)이 명시적으로 지시할 때만 수행한다.
3. **1회 그리기 → 끝까지 레이스**: 레이스 시작 전 1회만 탈것을 그리며, 주행 중에는 다시 그리지 않는다.
4. **벽 없는 포용적 코스 (Wall-Free Forgiving Course)**: 하드 벽 충돌/즉시 정지/크래시를 전면 금지한다. 코스 이탈 시 부드럽게 감속(`grassSpeedMult` / `farGrassSpeedMult`)하며, 너무 멀어지면 길 쪽으로 부드럽게 자동 복귀 안내한다.
5. **100% Config 노출**: 모양별 속도/안정/뒤뚱/꽈당, 자동전진 속도, 조향, 드리프트, 코스 이탈 감속, 아이템 파라미터, AI 난이도, 랩 수 전부를 [`src/config.js`](src/config.js) (`window.DRAW_KART_CONFIG`)로 노출한다.
6. **선검수 후보고**: Playwright(`headless=True`) 실플레이 검증 + 콘솔 에러 `0` + 스크린샷 육안 검수 후에만 보고한다.

---

## 2. 재활용 출처 (원본 수정 0건)
- **그림 그리기 · 모양 분류기**: `kkoryong_draw_race/game.js` (`classifyDrawing`, `classifyStrokes`) 로직을 경량 모듈 [`src/draw_classifier.js`](src/draw_classifier.js)로 이식·적응.
- **아이템 데이터 풀 · 순환 스플라인 · AI 레이스**: `kkoryong_kart/src/config.js`, `track.js`, `engine.js` 및 `vendor/three.min.js` 구조를 벽 없는 포용적 코스 + 뒤뚱 물리 기반으로 이식·복사.
- **꼬룡이 4형제 오리지널 캐릭터**: `kkoryong_survival/assets/kkoryong/*.png` 12종을 `assets/kkoryong/`로 복사 사용.

---

## 3. 조작 설명
- **자동 전진**: 액셀 버튼 없음! 출발 후 그린 탈것의 속도로 자동 전진.
- **좌/우 조향 (필수)**: 화면 좌하단 `◀` / `▶` 버튼 또는 키보드 `←`/`→`, `A`/`D`.
- **아이템 사용**: 화면 우하단 `🎁 아이템` 버튼 또는 키보드 `Space`/`E`.
- **드리프트 (선택 — 몰라도 완주·우승 가능)**: 화면 우하단 `🔥 드리프트(선택)` 버튼 또는 키보드 `Shift`를 코너에서 누르고 떼면 미니 부스트 발동.
