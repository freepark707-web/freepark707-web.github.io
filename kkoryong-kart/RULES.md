# 🏎️ 꼬룡이 카트 (Kkoryong Kart) — 개발 규칙 (RULES.md)

## 1. 작업 범위 & 에셋 보존 원칙
- 작업 경로: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_kart`
- **캐릭터 에셋 재활용**: `kkoryong_survival/assets/kkoryong/*.png` 12장(4형제 정면/뒷모습/옆모습)을 이 프로젝트의 `assets/kkoryong/`으로 **복사(Copy)**하여 사용한다. 원본 프로젝트(`kkoryong_survival`)는 절대 수정하지 않는다.
- 모든 꼬룡이 이미지 경로는 `src/config.js`의 `KART_CONFIG.racers[].{imagePath, backImagePath, sideImagePath}`로 노출하여 교체·추가가 쉬워야 한다.

## 2. 실제 도로 & 저작권·상표 준수 (OSM ODbL)
- **OpenStreetMap 오픈데이터 기반**: 트랙 코스(하노이 호안끼엠 호수 순환도로: `Đinh Tiên Hoàng → Đông Kinh Nghĩa Thục → Lê Thái Tổ → Hàng Khay`)는 OpenStreetMap 공개 좌표(WGS-84 lat/lon)를 아케이드 스케일로 변환해 구축한다.
- **출처 표기 의무**: 로비, 레이싱 HUD, `HANDOFF.md`에 `© OpenStreetMap contributors (ODbL)` 출처를 항상 표시한다.
- **구글맵 금지**: 구글맵 타일·위성 이미지·데이터 복사를 100% 금지한다.
- **상업 브랜드 금지**: 주변 환경은 공공 랜드마크(거북탑, 테훅 붉은 다리, 붓탑, 분수대, 공원 정자)와 일반/가상 건물(하노이 노란 식민지풍 주택·가로수)로만 구성하며 실제 상업 브랜드 로고·간판을 절대 넣지 않는다.

## 3. 아케이드 물리 · 조작 배치 · 자동가속 토글
- 무거운 외부 물리 엔진을 쓰지 않고 `src/engine.js`의 커스텀 아케이드 물리로 **조향(왼쪽 ◀▶) + 액셀/드리프트/아이템(오른쪽 겹침 없는 L-클러스터)** 손맛에 집중한다.
- **`controls.autoAccel` 토글**: 기본값 `true`(어린 아이용 쉬움 자동 전진), `false` 시 수동 액셀 버튼(`W`/`↑`/터치) 누르는 동안 가속, 떼면 부드럽게 감속. 버튼 크기/간격/여백 및 가속도를 `KART_CONFIG.controls`에 노출한다.
- **방해 아이템 밸런스**: 맞은 카트는 귀여운 스핀아웃/감속/먹구름/먹물 연출 후 `hitInvulnSec`(2.2초) 연속 피격 보호와 최소 속도 유지(`spinKeepSpeedRatio: 0.42`)로 역전 재미와 복구 가능성을 동시에 보장한다.

## 4. 데이터 주도 확장형 아이템 & 패시브 아키텍처
- **아이템 추가 = 데이터 추가 (코드 수정 0줄)**: `src/config.js`의 `KART_CONFIG.items[]`에 스키마 규격 객체 1개를 추가(또는 `enabled: true` 전환)하면 `src/engine.js`의 `EFFECT_HANDLERS[item.effectType]` 레지스트리와 `src/ui.js`가 자동 인식해 룰렛·HUD·3D 효과까지 즉시 동작해야 한다.
- **패시브 확장**: `KART_CONFIG.characterPassives`에서 `enabled: true/false`로 개별 패시브를 즉시 켜고 끌 수 있다.

## 5. 품질 & 검증 규칙
- 커밋/푸시는 형님의 명시적 지시 전까지 수행하지 않는다.
- 헤드리스 Playwright로 **주행 → 드리프트 → 부스트 → 아이템박스 획득 → 아이템 6종 발동 → 코드 수정 없는 신규 아이템 데이터 주입 테스트 → AI 레이스 → 순위/피니시 → 콘솔/페이지/네트워크 에러 0**을 검증하고 스크린샷을 육안 검수한 뒤 보고한다.
