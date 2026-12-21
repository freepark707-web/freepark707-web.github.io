# 📜 꼬룡이 그림레이스! (`kkoryong_draw_kart`) — 개발 규칙 (`RULES.md`)

> 작업 경로: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart`
> 마지막 갱신: 2026-12-21 (V2 — 하노이 호안끼엠 배경 재활용 + 제대로 탑승 + 래그돌 떨어짐·자동 복귀 + 코믹 반응/사운드 + 전체 보정)

---

## 1. 절대 원칙
1. **작업 범위 격리**: 오직 `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_draw_kart` 폴더 내부만 수정한다. `Orca-Lab` 내 타 프로젝트(`kkoryong_draw_race`, `kkoryong_kart`, `kkoryong_survival`)는 원본 수정 금지(읽기·복사 전용).
2. **커밋·푸시 금지**: Git 커밋/푸시는 형님(사용자)이 명시적으로 지시할 때만 수행한다.
3. **1회 그리기 → 끝까지 레이스**: 레이스 시작 전 1회만 탈것을 그리며, 주행 중에는 다시 그리지 않는다.
4. **벽 없는 포용적 코스 (Wall-Free Forgiving Course)**: 하노이 배경을 적용하되 **가드레일·벽 충돌·즉시 정지·크래시를 전면 금지**한다. 건물은 코스 밖(`buildingOffsetFromRoad: 23.0`)으로 여유 배치하고, 코스 이탈 시 부드럽게 감속(`grassSpeedMult` / `farGrassSpeedMult`)하며 길 쪽으로 자동 복귀 안내한다.
5. **코믹 실패 Forgiving 원칙**: 탈것이 뒤집히거나 크게 부딪히면 꼬룡이가 래그돌로 귀엽게 데굴 떨어졌다가 스스로 기어올라 자동 복귀한다(**게임오버 금지**, 작은 시간 손실 + 웃긴 연출만).
6. **100% Config 노출**: 배경 선택, 이탈 감속, 탑승 오프셋/스케일, 넘어짐 조건/래그돌 강도/복귀 시간/코믹 반응/사운드, 카메라 거리/높이/FOV 전부를 [`src/config.js`](src/config.js) (`window.DRAW_KART_CONFIG`)로 노출한다.
7. **OSM 출처 표기**: 하노이 호안끼엠 OSM 기반 도로 레이아웃 사용 시 `Road layout inspired by © OpenStreetMap contributors (ODbL)`를 UI에 표시한다.
8. **선검수 후보고**: Playwright(`headless=True`) 실플레이 검증 + 콘솔 에러 `0` + 스크린샷 육안 검수 후에만 보고한다.

---

## 2. 재활용 출처 (원본 수정 0건)
- **배경/환경 · 하노이 호안끼엠 3D 랜드마크/건물/호수/OSM 좌표**: `kkoryong_kart/src/renderer3d.js`, `src/config.js`, `src/track.js`에서 이식·복사 (벽/가드레일 제외, 포용적 코스 적용).
- **그림 그리기 · 모양 분류기**: `kkoryong_draw_race/game.js` (`classifyDrawing`, `classifyStrokes`) 로직을 경량 모듈 [`src/draw_classifier.js`](src/draw_classifier.js)로 이식.
- **아이템 데이터 풀 · 순환 스플라인 · AI 레이스**: `kkoryong_kart` 9종 활성 아이템 풀 및 `vendor/three.min.js` 재활용.
- **꼬룡이 4형제 오리지널 캐릭터**: `kkoryong_survival/assets/kkoryong/*.png` 12종 복사 사용.

---

## 3. 조작 설명
- **자동 전진**: 액셀 버튼 없음! 출발 후 그린 탈것의 속도로 자동 전진.
- **좌/우 조향 (필수)**: 화면 좌하단 `◀` / `▶` 버튼 또는 키보드 `←`/`→`, `A`/`D`.
- **아이템 사용**: 화면 우하단 `🎁 아이템` 버튼 또는 키보드 `Space`/`E`.
- **드리프트 (선택 — 몰라도 완주·우승 가능)**: 화면 우하단 `🔥 드리프트(선택)` 버튼 또는 키보드 `Shift`를 코너에서 누르고 떼면 미니 부스트 발동.
