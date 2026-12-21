# 🤝 꼬룡이 서바이벌! — 인계 문서 (`HANDOFF.md`)

> 최종 갱신: 2026-12-21 11:09 (UTC+7)
> 현재 상태: **첫 플레이 점진적 5단계 키즈 가이드/튜토리얼 (🐷 꿀꿀 가이드 · 한·베 병기 · 화살표 포인터 · Lv.5까지 상황별 1개씩) + 헤드리스 QA & 5장 스크린샷 검수 완료 (로컬 반영 · 미커밋)**

---

## 1. 안전 백업 위치
- **Pre-Phase A 백업**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival\_backups\pre_phaseA_20261220`
- **Pre-Phase B 백업**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival\_backups\pre_phaseB_20261220`
- **Pre-Mobile Landscape 백업**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival\_backups\pre_mobile_landscape_20261220`
- **Pre-Vietnam World Tour 백업**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival\_backups\pre_vietnam_worldtour_20261220`
- **Pre-Lv80/i18n/HeroEvo 백업**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival\_backups\pre_lv80_i18n_hero_evo_20261220`
- **Pre-V21 Zalo/Edu/Bosses 백업**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival\_backups\pre_v21_zalo_edu_bosses_20261220`
- **Pre-Juice Phase 1 백업**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival\_backups\pre_juice_phase1_20261220`
- **Pre-Landmarks & Camera 백업**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival\_backups\pre_landmarks_camera_20261220`
  - 포함 파일: `index.html`, `styles.css`, `manifest.json`, `RULES.md`, `HANDOFF.md`, `src/*`

---

## 2. Phase A 완료 내역 (레벨업 능력 선택 & 슈퍼 진화)

### 2-1. 레벨업 플로우 & UX
- EXP 바가 차면 자동 일시정지 (`mode = "levelup"`) → `CFG.levelUp.cardCount`(기본 3장) 가중치 랜덤 카드 제시 → 카드 선택 즉시 효과 누적 반영 → 게임 재개.
- **UX 강화**: 모달 팝인 줌(`lvupPopIn`) + 카드 순차 등장(`cardSlideIn`) + 슈퍼 진화 황금 펄스(`evoGlowPulse`) + 큰 아이콘(`34px`) + 큰 터치 영역(`min-height: 78px`) + 쉬운 한글 1줄 설명 + 수치 변화 뱃지(`+18% → +36%`) + 진화 짝꿍 힌트(`🔗 진화 짝꿍: ...`).

### 2-2. Config 기반 확장 능력 풀 16종 (`src/config.js` → `SURV_CONFIG.skills`)
- **패시브 8종 (Lv.1~5)**:
  - `atk_power` (`⚔️ 공격력 강화`), `atk_speed` (`⏩ 공격속도 강화`), `haste` (`💨 이동속도 강화`), `heal` (`❤️ 최대체력 강화`), `regen` (`💚 체력 자동재생`), `magnet_up` (`🧲 자석 범위 강화`), `crit_up` (`💥 크리티컬 확률↑`), `proj_size` (`🔍 투사체 크기↑`)
- **무기/공격 8종 (Lv.1~5)**:
  - `main_up` (`🔥 주무기 화력`), `extra_proj` (`➕ 투사체 +1개`), `pierce_up` (`🎯 관통 탄환`), `scatter` (`🔫 불꽃 산탄포`), `nova` (`⚡ 번개 폭풍`), `ice_ring` (`❄️ 얼음 결정 폭풍`), `orbit` (`🌪️ 회오리 날개`), `missile` (`🚀 범위 폭발 로켓`)

### 2-3. 슈퍼 무기 진화 5종 (`src/config.js` → `SURV_CONFIG.evolutions`)
| 진화 ID | 슈퍼 무기 이름 | 조합 조건 (무기 MAX + 패시브 MAX) | 진화 효과 |
| :--- | :--- | :--- | :--- |
| `evo_inferno_gun` | 🔥 슈퍼 폭풍 미니건 | `scatter` Lv.5 + `atk_speed` Lv.5 | 8발 초고속 4관통 미니건 (`0.28s`, `2.1x`) |
| `evo_thunder_vortex` | 🌪️ 슈퍼 썬더 회오리 | `orbit` Lv.5 + `haste` Lv.5 | 8개 초고속 번개 회오리 + 접촉 시 연쇄 벼락 |
| `evo_blizzard_nova` | ❄️ 슈퍼 절대영도 눈보라 | `ice_ring` Lv.5 + `proj_size` Lv.5 | `1.55x` 거대 빙결 파동 + 3.2초 슬로우 |
| `evo_zeus_judgment` | ⚡ 슈퍼 제우스 천둥심판 | `nova` Lv.5 + `crit_up` Lv.5 | 12타겟 100% 치명타 천둥 폭격 |
| `evo_cluster_nuke` | ☢️ 슈퍼 메가 핵로켓 | `missile` Lv.5 + `atk_power` Lv.5 | `1.45x` 거대 폭발 + 6발 2차 분열 폭탄 |

- 진화 선택 시 화면 연출: 전체 화면 컬러 플래시(`evoFlashTimer`) + 카메라 쉐이크 + 60개 별빛 파티클 폭발 + 대형 진화 배너 + 전용 팡파르(`SFX.synergyEvo()`).

---

## 3. Phase B 완료 내역 (런 기승전결 Arc & 명소 해금)

### 3-1. 시간 경과 난이도 곡선 (`SURV_CONFIG.runArc`)
- 20초마다 난이도 티어 +1 상승 (`hpScalePerStep +16%`, `dmgScalePerStep +9%`, `spdScalePerStep +4%`, `spawnRateScalePerStep +8%`, `maxAlivePerStep +3` / 상한 `60`).
- `src/engine.js` `getArcDifficulty()`가 적 생성(`spawnEnemyAt`)과 웨이브 스폰 간격/동시 수량에 실시간 반영.

### 3-2. 기 → 승 → 전 → 결 타임라인 HUD (`#arc-hud`)
- **🌱 기 · 탐색 (0초)** → **⚔️ 승 · 미니보스 (50초)** → **🔥 전 · 대위기 (105초)** → **👑 결 · 끝판보스 (165초)**.
- 상단 타임라인 바에 현재 막 배지, 난이도 티어(`⚡난이도 N`), 미니보스/끝판보스 마커(`🛡️`, `👑`), 다음 보스 카운트다운 표시.

### 3-3. 주기적 미니보스 & 끝판 보스 → 클리어 → 다음 명소 해금
- **미니보스 (50초 / 105초)**: 명소별 고유 미니보스 출현(5방향 보라 탄막 + 경고 링 패턴 + 상단 전용 HP 바). 격파 시 황금 보물상자(골드 + 에너지 MAX + 전술 유물 3택1) 드롭.
- **끝판 보스 (165초 도달 또는 3미션+목표레벨 조기 완료 시)**: 끝판 보스 강림 → 격파 시 3D 탈출 게이트 오픈 → 게이트 진입 시 클리어 모달 + `unlockedStages[nextStageId] = true` 영구 저장으로 **다음 명소 즉시 해금** (`1-1 골드마크` → `1-2 호뚱머우·메트로` → `SP 눈밭 마을`).

---

## 4. 모바일 가로화면 "시원한 와이드 뷰 & 전체화면" 개선 내역
- **실제 가시 뷰포트 동기화 (`100dvh` + `visualViewport`)**: `--app-w`/`--app-h` 실시간 동기화로 모바일 브라우저 주소창·하단바가 있어도 하단 EXP 바·조이스틱·액션 버튼 잘림 `0%`.
- **전체화면 & 카톡 인앱 브라우저 탈출**:
  - `manifest.json`(`display: fullscreen`), HUD 우상단 `⛶` 전체화면 버튼(`#btn-fullscreen`), 로비 `⛶ 전체화면` 버튼(`#btn-lobby-fullscreen`), 터치 기기 출격 시 자동 전체화면 시도(`CFG.viewport.autoFullscreenOnStart`).
  - 카톡 인앱 브라우저(`KAKAOTALK` UA) 자동 감지 시 로비 최상단에 **🚀 주소창·하단바 없이 시원한 전체화면으로 열기 (크롬/기본브라우저)** 원탭 탈출 버튼 표시(`kakaotalk://web/openExternal`).
- **모바일 가로화면 전용 초슬림 HUD & 광각 카메라 (`SURV_CONFIG.viewport`)**:
  - 우상단 레이더(`58×58px`) 옆으로 버튼 5개를 가로 배치해 우측 세로 점유율 50% 절감.
  - 조이스틱(`84px`)·액션 버튼(`58px/40px/42px`)을 화면 가장자리(`bottom: 10px`, `safe-area-inset` 적용)에 밀착, 하단 EXP 바 초슬림화.
  - 3D 뱀서뷰 광각 FOV(`45° → 54°`) + 카메라 거리/높이 확장(`1.18x / 1.20x`), 2D 탑뷰 줌아웃(`0.82x`)으로 전장 가시성 대폭 확장.
  - 레벨업·유물 3택1 카드: 가로화면에서 3열 나란히 표시(스크롤 `0%`).

---

## 5. 베트남 7대 명소 + 스페셜 설원 (총 8맵 · Lv.1→80+ 월드맵 졸업) · 다국어 · 리셋 · 영웅 5단계 외형 진화
- **총 8개 스테이지 (`SURV_CONFIG.stages` — 각 10레벨 단위, 완주 시 Lv.80+ 월드맵 진출!)**:
  1. `1-1 🏙️ 하노이 골드마크` (`Lv.1~10`): ☕ 쓰어다 커피 슬라임 / 👑 황금 사자탈 킹
  2. `1-2 🛵 하노이 호뚱머우·메트로` (`Lv.11~20`): 🛵 폭주 스쿠터 멧돼지 / 👑 메트로 3호선 철갑 기관차 킹
  3. `1-3 ⛰️ 사파 판시판` (`Lv.21~30`): 🐃 계단논 물소 전사(탱커) / 👑 판시판 구름산신 원숭이 킹
  4. `1-4 🌸 달랏 꽃의 고원` (`Lv.31~40`): 🐻 수국 꽃잎 요정 곰(탄막) / 👑 달랏 거대 꽃골렘 킹
  5. `1-5 🏖️ 냐짱 산호 해변` (`Lv.41~50`): 🦀 산호 집게 게 전사(고속) / 👑 냐짱 심해 크라켄 킹
  6. `1-6 🌆 호치민 사이공` (`Lv.51~60`): 🐱 벤탄 네온 드론 냥이(돌진+탄막) / 👑 사이공 사이버 골든 드래곤 킹
  7. `1-7 🏝️ 푸꾸옥 진주섬` (`Lv.61~70`): 🦪 진주 해적 불가사리(기동+탄막) / 👑 푸꾸옥 선셋 진주해적왕
  8. `SP ❄️ 겨울 눈밭 마을` (`Lv.71~80+`): 🦆 설원 눈오리 / 👑 아이스 엠퍼러 예티
- **3개 국어 선택 (`#lang-bar`)**: `🇰🇷 한국어` / `🇻🇳 Tiếng Việt` / `🇺🇸 EN` 즉시 전환 및 `localStorage` 영구 저장.
- **로비 처음부터 리셋 (`#btn-lobby-reset`)**: 2회 안전 확인(5초 자동 해제) 후 `Lv.1 / 0G / 0/8` 완전 초기화(선택한 언어는 유지).
- **영웅 5단계 외형 진화 (`SURV_CONFIG.heroTiers`, 3D+2D 동시 지원)**:
  - Tier 1 (`Lv.1+`, `1.00x`): 🌱 수습 탐험가
  - Tier 2 (`Lv.10+`, `1.08x`): ⚡ 전사 각성 (에너지 룬 링 + 2개 공전 원소 오브)
  - Tier 3 (`Lv.25+`, `1.16x`): 🔥 기사단장 진화 (황금 왕관 + 빛나는 에너지 날개)
  - Tier 4 (`Lv.45+`, `1.24x`): 👑 영웅 군주 진화 (다이아몬드 왕관 + 대형 날개 + 4개 공전 오브)
  - Tier 5 (`Lv.70+`, `1.32x`): 🌟 신화 드래곤 로드 (초신성 황금 후광 + 5개 공전 오브 + 최대 위엄 스케일)
- **꼬룡이 레벨 연동 동적 적 강화 (`SURV_CONFIG.levelScaling`)**:
  - 꼬룡이 인게임 레벨 +1마다 적 HP `+12%`, 공격력 `+5.5%`, 이속 `+1.5%`(상한 `+38%`), 변종 확률 `+1.2%` 상승 + EXP `+8%` · 골드 `+7%` 보상 동시 상승.
  - `Lv.5 / 10 / 15 / 20 / 25 / 30` 달성 시 적 군단 진화 알림 배너 출력.

---

## 6. 기존 시스템 호환성 확인
- 기존 저장 키(`kkoryong_survival_v3`), 자동저장·이어하기(`activeRun`: `skillLevels`, `evolutions`, `spawnedMiniBosses`, `miniBossKills` 포함), 세이브 코드/JSON 백업, 탐험가 레벨, 영구 아모리, 퀘스트, Phase A 16종 능력·5종 슈퍼 진화, 3D/2D 시점 전환 모두 100% 호환 유지.

---

## 7. V20 + V21 완료 내역 (모바일 플레이감 · 아이폰 Zalo 가로모드 · 한·베 교육 레이어 · 보스 8종 고유 패턴 · 깜찍 보스)

### 7-1. V20 (가로화면 가시성 · 스킬 팝업 템포 · 모달 멈춤 완전 해결)
- **가로화면 영웅 가시성 극대화**: `vamp3dLandscapeFov: 44`, `DistMult: 0.88`, `HeightMult: 0.86`, `landscapeHeroScale: 1.48`(3D) / `1.24`(2D), 청록 스포트라이트 링 + 녹색 `▼` 머리 마커, 일반 몹 위 빨간 `!` 정리.
- **강화 스킬 팝업 템포 조절**: 초기 EXP `165`, 증가율 `1.35x + 65`, 모달 최소 간격 `15.0초` (`minModalIntervalSec`), 전투 흐름 중단 방지.
- **중간 멈춤·패널 미클릭 방지**: 모달 오픈 시 `releaseAllInputs()` + `body.is-modal-open`으로 `#hud-layer` 터치 차단 + `pointerup`/`click` 이중 바인딩(`bindModalTap`) + `pendingRelic` 모달 큐 + 즉시 자동선택 백업 버튼.

### 7-2. V21 (아이폰 Zalo 90° 가로모드 · 한·베 이중언어 여행 도감 · 8종 고유 보스 패턴 · 깜찍 보스)
- **아이폰 Zalo 인앱 90° 소프트웨어 가로화면**: `#app-stage` CSS 90° 회전 + 뷰포트 스왑(`vw/vh`) + 90° 회전 보정 조이스틱(`dx = sdy, dy = -sdx`) & 카메라 스와이프 + Zalo/iOS 자동 감지 배너(`#zalo-rotate-banner`) 및 로비/HUD 토글 버튼.
- **한·베 이중언어 명소 교육 레이어 (`#stage-intro-modal`)**: 전 8스테이지 출격 시 명소 카드(한국어·베트남어 설명, 오늘의 베트남어 단어·발음·뜻, `vi-VN` 음성 듣기 `🔊`, 이번 지역 보스 특기 미리보기) 표시.
- **보스 8종 진짜 다른 고유 공격 패턴 (`bossArchetype`)**:
  - 골드마크 `lion_leap`(3연속 점프 스매시 + 폭죽), 호뚱머우 `metro_rush`(초고속 직선 질주 + 궤도 탄막), 사파 `buffalo_charge`(물소 3연속 돌진 + 바위 낙하), 달랏 `petal_spiral`(이중 나선 꽃잎 회오리), 냐짱 `kraken_whip`(좌우 촉수 휩쓸기 + 거품 소용돌이), 호치민 `dragon_breath`(부채꼴 황금 별빛 브레스 + 네온 별탄막), 푸꾸옥 `pearl_barrage`(진주 대포알 포격 + 선셋 링), 눈밭 `yeti_avalanche`(거대 눈덩이 굴리기 + 캔디 고드름 폭격).
- **깜찍 보스 디자인 통일 (`🥹`)**: `assets/art/boss_hochiminh.png`를 무서운 사이버 드래곤에서 픽사 스타일 깜찍한 파스텔 황금 아기 드래곤 왕자로 교체 완료.

---

## 8. Game Juice Phase 1 완료 내역 (핵심 타격 임팩트 7종 + Object Pooling + Config 제어)
- **백업 위치**: `_backups\pre_juice_phase1_20261220`
- **100% Config 노출 (`src/config.js` → `SURV_CONFIG.juice`)**:
  - `enabled` / `lowSpecMode` (저사양 토글: 풀 상한 45%, 흔들림 50%)
  - `hitFlash`: 순백 0.10초 번쩍 (`durationSec`, `color`, `enabled`)
  - `hitStop`: 크리 0.04초 / 처치 0.018초 / 보스 0.085초 + 0.095초 쿨다운 보호 (`hitSec`, `critSec`, `bossKillSec`, `cooldownSec`, `enabled`)
  - `knockback`: 공격 방향 물리 속도 넉백 + 부드러운 감쇠 (`strength`, `minPushPx`, `decayRate`, `bossResistance`, `enabled`)
  - `deathPop`: 처치 시 0.13초 찌그러졌다(`1.40x / 0.64x`) 팽창하며 "팟!" 파편 + 충격파 링 폭발 (`durationSec`, `squashX`, `squashY`, `burstParticles`, `bossBurstParticles`, `ringEnabled`, `enabled`)
  - `gemPop`: 처치 시 EXP 보석 + 황금 코인 알갱이가 포물선(`vx, vy, vz, z`)으로 톡 튀어나와 바운스 후 가속 자석 흡입 (`popSpeedMin/Max`, `popUpVel`, `gravity`, `popDurationSec`, `bonusCoinCount`, `magnetAccel`, `enabled`)
  - `damageNumbers`: 포물선 바운스 + 초기 `1.62x` 팝인, 일반(`14px` 흰색) vs 크리티컬(`21px` 황금+진홍 외곽선) 명확 구분 (`scale`, `normalSizePx`, `critSizePx`, `enabled`)
  - `sfx`: WebAudio 첫 터치 후 재생, `hitEnemy()` / `crit()` / `killPop()` 구분 + ±12% 랜덤 피치 + `files.{hit, crit, kill}` 경로로 ElevenLabs 오디오 파일 즉시 교체 가능!
  - `pool`: 파티클(`110`) · 스파크(`56`) · 충격파링(`24`) · 처치팝(`24`) · 데미지숫자(`32`) 전면 오브젝트 풀링(`acquirePooled`/`releasePooled`)으로 많은 적(60마리+) 난전에서도 GC 스파이크 0 & 프레임 유지!

---

## 9. 랜드마크 배치 + 부드러운 고정각 3/4 카메라 완료 내역
- **백업 위치**: `_backups\pre_landmarks_camera_20261220`
- **Part 1 — 전 8스테이지 공공 로우폴리 랜드마크 15종 (`SURV_CONFIG.landmarks.byStage`)**:
  - `1-1 goldmark`: 만다라 분수광장(기존) + 북쪽 만다라 연꽃 빛 정자
  - `1-2 hotungmau`: 호안끼엠 거북탑(`turtle_tower`) + 서호 붉은 다리 정자(`west_lake_bridge`)
  - `1-3 sapa`: 5단 계단식 논(`rice_terraces`) + 판시판 정상 봉우리 & 회전 구름(`fansipan_peak`)
  - `1-4 dalat`: 크레이지하우스풍 동화 나무집(`fairy_house`) + 무지개 수국 꽃밭(`flower_garden`)
  - `1-5 nhatrang`: 회전 해변 대관람차(`ferris_wheel`) + 산호 해변 등대(`beach_lighthouse`)
  - `1-6 hochiminh`: 벤탄시장 시계탑(`benthan_clock`) + 노트르담 성당풍 쌍둥이 첨탑(`twin_cathedral`)
  - `1-7 phuquoc`: 해상 케이블카 & 왕복 곤돌라(`cable_car`) + 거대 진주 조개(`giant_pearl`)
  - `SP snow`: 눈사람 이글루(`snow_igloo`) + 반짝이는 겨울 트리(`winter_tree`)
  - 모두 순수 배경 장식(충돌 `0%`, 플레이 공간 방해 `0%`, 상업 브랜드 로고 `0%`), 위치/크기/회전/표시 여부 100% `SURV_CONFIG.landmarks` 제어.
- **Part 2 — 부드러운 고정각 높은 3/4 카메라 (`SURV_CONFIG.camera`)**:
  - 프레임 독립 지수 감쇠 댐핑(`damping: 5.2`)으로 캐릭터를 휙 붙지 않고 실크처럼 부드럽게 추적 (3D·2D 동시 적용).
  - 회전 기본 OFF (`allowRotation: false`, `fixedYawDeg: 0`): 이동이나 드래그에도 카메라 각도 고정.
  - 높은 3/4 기울임 각도(`tiltDeg: 60°`) + 사방 최소 가시 반경(`minVisibleRadiusPx: 255`) 자동 보장 → 랜드마크 입체감을 살리면서 뒤쪽(하단)·좌우·전방 모든 적이 닿기 전에 100% 화면 내 가시성 유지.
  - **A/B 비교용 즉시 롤백**: `SURV_CONFIG.camera.preset = "legacy"` 변경만으로 기존 카메라와 즉시 비교/복구 가능.

## 9.6 코인 반경 + 차분한 화면 흔들림 튜닝 (`2026-12-20`, 로컬 반영 · 미커밋)
- **사전 백업**: `_backups\pre_coin_shake_tuning_20261220`
- **코인/보석 픽업 반경**: `SURV_CONFIG.world.pickupRadius`를 `118` → **`295`**(2.5배, 코인 `~378px`)로 확대하고 `gemPop.magnetAccel`을 `22.0`으로 상향.
- **차분한 순간 전용 화면 흔들림**:
  - 모든 `shakeTimer` 직접 대입 10군데를 단일 `triggerShake()`로 통합해 겹침/누적을 원천 차단.
  - `SURV_CONFIG.juice.screenShake`: `shakeIntensity: 0.24`(기존 절반 이하), `shakeDuration: 0.42`(지속시간 절반 이하), `maxDurationSec: 0.22`, `maxShake: 0.34`, `cooldownSec: 0.14`, `decayRate: 14.0`(지수 감쇠), `dangerShakeEnabled: false`(위험시 지속 흔들림 OFF).

## 9.7 회전 무기(Orbit Weapon — 회전 수호성) 명확화 + 기능화 (`2026-12-20`, 로컬 반영 · 미커밋)
- **사전 백업**: `_backups\pre_orbit_weapon_20261220`
- **원인 해결**: Lv.10+ 외형 진화 장식용 무기능 공전 구슬(`heroTiers[*].orbs`)을 `0`으로 제거하고, 캐릭터 주위를 도는 물체를 진짜 공격하는 **회전 수호성(`orbitWeapon`)**으로 일원화.
- **공격 & 업그레이드**: `engine.getOrbitState()` 단일 소스로 충돌·2D·3D 100% 동기화. 접촉 시 히트 플래시 + 데미지 숫자 + 속성 스파크. 레벨업 선택지에 `🪐 회전 수호성` (Lv.1~5: 개수 `2→6`, 속도 `3.2→5.6`, 반경 `96→128`, 크기 `1.0→1.52`, 데미지 `78→285`) 등장.
- **명확성 & Config**: `SURV_CONFIG.orbitWeapon`에 개수/속도/반경/크기/데미지/색/모양(`star_blade`·`guardian_orb`·`mini_dragon`)/궤도/첫 등장 라벨 전부 노출. 3D/2D 전용 4날 자전 별빛 수리검 + 은은한 궤도 링 + 잔상 꼬리 + 첫 등장 알약 툴팁(`🪐 회전 수호성! 닿는 적 자동 공격!`).

## 9.8 맵 이동 가능 영역 & 녹지 충돌 개방 (`2026-12-20`, 로컬 반영 · 미커밋)
- **사전 백업**: `_backups\pre_map_walkable_20261220`
- **원인 해결**: 기존 타일당 5개(총 30개)의 거대한 `*pine*` 녹지 직사각형 콜라이더가 잔디·정원 위를 투명 벽으로 막고, `fence`·`crate` 콜라이더도 3D 메시보다 2배 가까이 커서 갇힘을 유발하던 문제 해결.
- **Config 노출 (`SURV_CONFIG.mapCollision`)**: 스테이지별 `byStage[stageId].greenZoneCollision` 토글(기본 `false` = A안 열림, `true` = B안 충돌+3D 울타리 경계 자동 표시) 및 `shrinkRatio`(`building`/`fence`/`prop`/`green`)로 보이는 3D 구조물과 물리 충돌 1:1 정합 + 미니맵 동기화.
- **검증**: 30/30 녹지 통과 가능, 40px 격자 BFS 전체 연결성 검사 고립 사각지대 `0`칸(이동 가능 면적 `81.6%`), 콘솔 에러 `0`.

## 9.9 6단계+ 난이도 완화 & 인게임 설명 배너 최소화 (`2026-12-20`, 로컬 반영 · 미커밋)
- **사전 백업**: `_backups\pre_stage6_clean_hud_20261220`
- **6단계(호치민) 및 후반 난이도 완화**: `hochiminh` `enemyHpMult: 3.95 → 2.24`, `enemyDmgMult: 2.24 → 1.44`, `mobTrait.hpBonus: 1.12 → 1.04`, `spdMult: 1.16 → 1.05`, `dash/sniper: 0.14 → 0.07` (일반 몹 HP `280`, 공격력 `238`로 대폭 완화). 2~8단계·`runArc`·`levelScaling` 전체 곡선 완만화.
- **인게임 설명 도배 차단 (`SURV_CONFIG.hudNotices`)**: 시작/자동저장/웨이브/Act/레벨마일스톤/황금오리/피버/무기설명/유물긴설명/미션긴설명 배너 + 3D 미션 말풍선 + 영웅 머리 위 긴 툴팁 + 하단 경고 텍스트 배지 + 상단 2층 `arc-hud` 바 기본 OFF. 오직 보스/미니보스/포탈/해금/진화 핵심 5종만 1.65초 이내 짧게 표시.

## 9.10 동물 친구 펫(동료) 시스템 — 돼지·박쥐·벌 3종 (`2026-12-21`, 로컬 반영 · 미커밋)
- **사전 백업**: `_backups\pre_pet_3animals_20261221` (직전 2종 스냅샷: `_backups\pre_pet_system_20261221`)
- **구현 3종 (6세+ 통통·동글동글 귀여운 3D/2D/SVG 동물 친구)**:
  1. 🐷 **꿀꿀 돼지 (`pet_pig`, 수집 펫 · 기본 지급)**: `350~620px` 범위의 코인·경험치 보석·음식을 자동 비행 수집 + 자석 보조 + 골드 보너스 (`+0%~16%`).
  2. 🦇 **반짝 박쥐 (`pet_bat`, 흡혈 펫 · `120G` 영입)**: 가까운 적 자동 공격(`26~72 DMG`, `1.15~0.78s`) + 명중 시 플레이어 체력 소량 회복(`+18~56 HP` 라이프스틸).
  3. 🐝 **윙윙 꿀벌 (`pet_bee`, 연사 펫 · `160G` 영입)**: 가까운 적에게 작은 침 고속 연사(`0.46~0.26s`, `14~40 DMG`)로 보조 DPS 제공.
- **장착/성장/수집 & Config 노출 (`SURV_CONFIG.pets`)**:
  - 장착 슬롯: 기본 `defaultEquipSlots: 1` → 골드(`slotExpandCost: 220`)로 `maxEquipSlots: 2` 확장 가능 (`SURV_STORAGE.expandPetSlot`).
  - 성장: 펫별 `Lv.1~5` 골드 강화(`upgradeCosts` 및 레벨별 배열 전부 `src/config.js` 노출).
  - 밸런스 상한: `dpsCapRatio: 0.28`, `maxHealPerSecRatio: 0.025`로 펫 단독 자동 클리어 방지(생존·회피·빌드는 플레이어 몫 유지).
  - 도감 UI: `#pet-modal`에 3종 인라인 SVG 동물 초상화, 슬롯 확장 버튼, 역할별 스탯 표시, 영입/강화/교체 장착 완비.
- **헤드리스 QA 검증 완료**:
  - 🐷 돼지: 원거리(`320~380px`) 코인·보석 6/6 전량 자동 회수 (`gold 0→60`, `exp 0→45`, `gemsRemaining: 0`).
  - 🦇 박쥐: 적 공격(`5000→4460`, `4발`) + 플레이어 HP 회복(`2160→2260`, `totalHealed: 100`, `mobStillAlive: true`).
  - 🐝 벌: 2.2초 내 7연사 고속 사격 + 보조 DPS (`mobStillAlive: true`).
  - 저장/리로드: 슬롯 `1→2` 확장, 3종 해금, Lv.1~5 강화 & MAX 상한 체크 후 새로고침 100% 보존.
  - 성능 & 무결성: 51마리 실제 웨이브 적 + 3D 펫 2마리 동시 난전 평균 **`5.91 ms/frame` (~169 FPS)**, 콘솔/페이지/네트워크 에러 **`0`건**, 모달 및 3D 전장 스크린샷 육안 검수 완료.

## 9.11 V28 카이팅 몰이 보존 + 초반 완만·후반 대군단 리젠 커브 · 이벤트 카드 · 스킬 변화 확인 (`2026-12-21`)
- **사전 백업**: `_backups\pre_v28_kiting_curve_20261221` (직전 V27: `_backups\pre_spawn_aggro_event_skill_20261221`)
- **다 몰림 유지 (카이팅 핵심)**: `enemyAggro.enabled = false` 기본값, `zoneSpreadChance = 0` → 전방위 몰이 + 카이팅 "떼로 쓸기" 쾌감 100% 보존.
- **초반 완만 → 후반 대군단 커브 + 상한 (`waves` / `runArc`)**: Wave 1 `1.25s (max 20)` → Wave 2 `0.92s (32)` → Wave 3 `0.80s (40)` → Wave 4 `0.66s (48)` → Wave 5 `0.68s (54)`, 최소 스폰 하한 `0.50s`, 총 상한 `54`마리.
- **성의 있는 이벤트 카드 (`fieldEvents` + `#event-card-hud`)**: 황금 공중 보급 / 황금 오리 행진 / 12초 별빛 피버 타임(골드·EXP 2배 + 공속 +25% + 보너스 적 5마리).
- **스킬 설명 + 변화 확인 (`#levelup-modal` + `#build-modal`)**: 발동 방식 태그 + `Before → After (+Δ)` 변화 박스 + 상단 내 현재 스탯 칩 + HUD `📋` 버튼으로 전투 중 언제든 내 8종 스탯·보유 스킬·다음 레벨 변화 확인.

## 9.12 난이도 선택 시스템 — 🐣🐣 아기 모드 / 🐥🐥 보통 / 🦖🦖 용사 모드 (`2026-12-21`, 로컬 반영 · 미커밋)
- **사전 백업**: `_backups\pre_difficulty_kids_v2_20261221` (1차 백업: `_backups\pre_difficulty_system_20261221`)
- **원칙**: 바뀌는 건 오직 **스폰속도(`spawnSpeedMult`) · 동시적수상한(`maxEnemiesMult`) · 적체력(`enemyHpMult`) · 적데미지(`enemyDmgMult`)** 4가지 배율만! 맵·무기·플레이어 체력·회복·보상·게임 구조 100% 동일.
- **Config (`src/config.js` → `SURV_CONFIG.difficulties`)**: `defaultId: "easy"` (처음 켜면 쉬운 쪽 기본값)
  - `easy` (🐣🐣 **아기 모드 · 쉬움**, ⭐, 초록): `spawnSpeedMult: 0.70`, `maxEnemiesMult: 0.65`, `enemyHpMult: 0.65`, `enemyDmgMult: 0.60`.
  - `normal` (🐥🐥 **보통 · 중간**, ⭐⭐, 노랑): 전 항목 `1.00` (V28 카이팅 + 54마리 커브 기준).
  - `hard` (🦖🦖 **용사 모드 · 어려움**, ⭐⭐⭐, 빨강): `spawnSpeedMult: 1.28`, `maxEnemiesMult: 1.25`, `enemyHpMult: 1.40`, `enemyDmgMult: 1.35`.
- **키즈 직관 UX & 저장 연동**:
  - `index.html` / `styles.css` / `src/ui.js`: 로비(`#diff-grid`) + 스테이지 시작 직전 인트로 화면(`#intro-diff-grid`) 양쪽에 큰 아이콘·초록/노랑/빨강 색·별 개수(`⭐`/`⭐⭐`/`⭐⭐⭐`) 3버튼 배치(글 못 읽는 6세+ 어린이도 즉시 선택, 모바일 가로 844×390 무클리핑), 전투 HUD `#hud-wave` 뱃지(`ST.1 · W1 · 🐣🐣아기`).
  - `src/storage.js` / `src/engine.js`: `saveState.difficultyId`, `saveState.stageBestDiff`, `activeRun.difficultyId` 영구 저장(기존 세이브 100% 호환), 일반·엘리트·미니보스·보스 HP/데미지 및 초기 적 수·스폰 간격·동시 적 상한 4종만 스케일.
- **헤드리스 QA 검증 (`ALL_KIDS_DIFFICULTY_QA_PASSED`)**:
  - 기본값 `easy` (`🐣🐣 아기 모드`), 스테이지 시작 화면에서 `hard` 선택 후 리로드 시 `hard` 영구 복원 통과.
  - 실측 비교 (플레이어 `maxHp` 전원 `4800` 동일, 처치 루프 정상):
    - `easy`: 초기 적 `5` / 15초 스폰 `9` / W2 동시 상한 `21` / 적 HP `78` / 적 공 `99`
    - `normal`: 초기 적 `8` / 15초 스폰 `12` / W2 동시 상한 `33` / 적 HP `120` / 적 공 `165`
    - `hard`: 초기 적 `10` / 15초 스폰 `15` / W2 동시 상한 `41` / 적 HP `168` / 적 공 `223`
  - 콘솔/페이지/네트워크 에러 **`0`건**, 데스크톱 로비·스테이지 시작 화면·전투 HUD·모바일 가로(844×390) 4장 스크린샷 육안 검수 완료.

## 9.13 첫 플레이 점진적 5단계 가이드/튜토리얼 — 6세+ 키즈 직관 (`2026-12-21`, 로컬 반영 · 미커밋)
- **사전 백업**: `_backups\pre_tutorial_progressive_v2_20261221` (1차: `_backups\pre_tutorial_guide_20261221`)
- **점진적 5단계 구성 (`SURV_CONFIG.tutorial.steps`, Lv.5까지 한 번에 하나씩 상황별 등장)**:
  1. `move` (`start`): 조이스틱 이동 + 자동공격 (`👇 여기를 움직여!` 포인터)
  2. `kite` (`enemies_near`): 적 몰릴 때 카이팅/회피 (`👇 움직여서 피해!` 포인터)
  3. `gems` (`gems_dropped`): 보석 수집 → EXP 레벨업 (`👇 보석 → 레벨업!` 포인터 + 연습 보석 자동 배치)
  4. `levelup_pick` (`levelup_modal`): 레벨업 시 모달 내부 `#lvup-tut-guide` 말풍선 + `👇 👇 👇` 3장 중 1장 선택 안내
  5. `pet_ult` (`pet_or_ult`): 🐷 펫 + 🐉 ULT 필살기 (에너지 100% 충전 + `👇 필살기 꾹!` 포인터) → 완료 시 `+50G` 선물
- **키즈 직관 UX & Config 노출**:
  - 귀여운 🐷 꿀꿀 가이드 인라인 SVG 캐릭터 + 말풍선(한·베 이중언어 병기) + 타깃 버튼 위 통통 튀는 화살표 포인터(`#tut-pointer`) + 황금 펄스 하이라이트(`.tut-highlight`).
  - 각 단계별 `enabled`, `trigger`, `minLevel`/`maxLevel`/`delaySec`, 한·베·영 텍스트 100% `src/config.js` 노출.
  - `saveState.tutorialDone` 영구 저장(완료·스킵 시 재방문 미표시), 로비 `📖 가이드` 버튼으로 언제든 다시보기 가능, 가이드 중 데미지 완화 & 체력 35% 보호.
- **헤드리스 QA 검증 (`ALL_PROGRESSIVE_5STEP_TUTORIAL_QA_PASSED`)**:
  - 5단계 순차 트리거·단계 사이 자동 숨김·실제 레벨업 모달 내부 가이드·ULT 발사 완료(`+50G`, `tutorialDone: true`)·새로고침 재방문 미표시·로비 다시보기 & 스킵·모바일 가로(844×390) 전부 통과.
  - 콘솔/페이지/네트워크 에러 **`0`건**, 5장 스크린샷(Step 1·2·4·5·모바일 가로) 육안 검수 통과.

## 9.14 화면 명확화 — 적 가독성 + 팝업 정리 + 위험 가독성 (`2026-12-21`, 로컬 반영 · 미커밋)
- **사전 백업**: `_backups\pre_clarity_cleanup_20261221`
- **A. 가독성 & 자연 비율 (`SURV_CONFIG.camera` + `SURV_CONFIG.clarity.outline` / `enemyTypes` / `bossIntro`)**:
  - 폰 기준 카메라 줌 당김(`heightLandscape: 22.8`, `heightPortrait: 28.0`, `zoom: 0.92`, `minVisibleRadiusPx: 195`) → 가로/세로 모두 사방 적 가시 반경(`up/down/left/right`) 100% 유지하면서 캐릭터·적 선명도 대폭 향상.
  - 영웅·적 모두 균일 다크 실루엣 외곽선(`heroOutlineScale: 1.08`, `enemyOutlineScale: 1.09`) + 바닥 대비 링 추가. 일반 적(`0.76x`)·빠른놈(`0.62~0.74x`)·원거리(`0.78~0.89x`)·황금(`0.84x`)이 영웅보다 작게 유지되며 모양·색·3D 머리 위 마커로 즉시 구분.
  - 보스 등장 시 **`⚠️ BOSS [이름]`** 전용 상단 배너 + 영웅 대비 `~2.0x` 대형 외형 + 황금/붉은 이중 펄스 링 + 3D 왕관·뿔.
- **B. 팝업·텍스트 정리 (`SURV_CONFIG.clarity.popups` + `juice.damageNumbers` + `fieldEvents`)**:
  - 일반 데미지 숫자 크기/투명도/빈도 축소(`scale: 0.78`, `normalOpacity: 0.68`, `normalShowChance: 0.45`, `normalMinIntervalMs: 115`), 동시 텍스트 상한(`maxConcurrentFloatTexts: 10`), 킬스트릭 대형 배너 제거(`suppressKillStreaks: true`), 중복 이벤트 플로팅 텍스트 제거.
  - 힌트·설명 최초 1회 표시(`saveState.seenHints` 영구 저장 — 새로고침 후에도 반복 미표시).
  - 돌발 이벤트 간격 확대(`firstEventSec: 38`, `intervalMinSec: 54~68`) + 초슬림 1줄 컴팩트 카드(`height: 35px`), 일반 배너 축소(`bannerScale: 0.82`) 및 쿨다운(`bannerCooldownSec: 6.0`).
- **C. 위험 가독성 (`SURV_CONFIG.clarity.danger`)**:
  - HP `30%` 이하 시 화면 가장자리 붉은 심장박동 비네트 + 붉은 테두리 + HUD 펄스(`.hud-hero-box.is-low-hp`) + 경고음(`1.35s` 간격).
  - 근접/원거리/보스 피격 시 공격자 방향을 가리키는 붉은-황금 피격 방향 화살표(`hitIndicators`, 최대 `4`개, `1.05s`).
- **헤드리스 QA 검증 (모바일 가로 `844×390` + 세로 `390×844`)**:
  - 자연 비율(`normal 0.76x`, `dash 0.62x`, `sniper 0.89x`, `gold 0.84x`, `boss 2.07x`) + 4방향 적 가시성 100% + 보스 `⚠️ BOSS ...` 배너 + 데미지 스팸 상한(`8 <= 10`) + 1회 힌트 영구 저장(`hint1: true`, `hint2: false`, 리로드 후 `false`) + 컴팩트 이벤트 카드(`35px`) + 저체력 경고 & 피격 방향 화살표 통과.
  - 콘솔/페이지/네트워크 에러 **`0`건**, 모바일 가로/세로 5장 스크린샷 육안 검수 완료.

---

## 10. 다음 단계 로드맵 (지시 후 착수)
- **Game Juice Phase 2**: 화면 흔들림 세밀화 · 크리티컬/필살기(ULT) 줌인+슬로우모션+플래시 · 대량 동시 처치 스펙터클 · 투사체/무기 트레일 & 글로우 VFX
- **Phase C**: Meta 영구 성장 — 골드 영구 업그레이드 심화, 새 꼬룡이/명소 해금, 도감
- **Phase D**: 리듬 이벤트 — 엘리트 등장, 보물상자, 임시 파워업(무적/전체폭발/시간정지), 몹 러시
