# 📜 꼬룡이 서바이벌! (Kkoryong Survival) — 개발 규칙 (`RULES.md`)

> 작업 경로: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_survival`
> 마지막 갱신: 2026-12-21 (화면 명확화 완료 · 적 가독성/외곽선/타입 실루엣 + 팝업 정리/1회 힌트 + 저체력/피격 방향 표시)

---

## 1. 절대 원칙 (Non-Negotiable Rules)
1. **작업 범위 격리**: 오직 `kkoryong_survival` 폴더 내부만 수정한다. `Orca-Lab` 내 타 프로젝트는 절대 수정 금지.
2. **핵심 루프 무손실 보존**: 기존 동작 중인 핵심 루프(**이동 + 자동공격 + 적 쓸어담기 + 3D/2D 뷰 + 기존 세이브/이어하기/백업**)는 절대 깨뜨리지 않고 그 위에 확장만 수행한다.
3. **작업 전 백업 필수**: 주요 Phase 착수 전 `_backups/` 하위에 스냅샷 복사본을 보존한다.
4. **Config-Driven 원칙 (하드코딩 금지)**: 모든 능력 풀(이름·아이콘·설명·레벨별 수치·등장 가중치), 카드 개수, 진화 조합 및 효과 수치는 `src/config.js`에서 데이터로 관리한다.
5. **기존 저장 호환성 100% 유지**: `localStorage` 키(`kkoryong_survival_v3`)와 기존 `saveState` / `activeRun` 스키마 하위 호환을 깨지 않는다.
6. **커밋·푸시 금지**: Git 커밋 및 푸시는 형님(사용자)이 직접 수행한다.
7. **선검수 후보고 (Headless QA)**: 모든 변경은 로컬 헤드리스 브라우저(Playwright `headless=True`)로 실제 플레이 시나리오 검증 + 콘솔 에러 `0`건 확인 + 스크린샷 육안 검수 완료 후에만 보고한다.
8. **오리지널 4형제 캐릭터 보존**: 꼬룡이·귀룡이·나룡이·뚱룡이 오리지널 마스터 자산(`assets/kkoryong/*`)과 공식 성격을 100% 보존한다.

---

## 2. Config 데이터 구조 (`src/config.js`)
- `SURV_CONFIG.levelUp`:
  - `cardCount` (기본 `3`): 레벨업 시 제시되는 카드 수
  - `evolutionPriority` (`true`): 진화 조건 달성 시 최우선 제시 여부
  - `maxEvolutionCardsPerRoll` (`1`): 1회 레벨업당 최대 진화 카드 수
  - `categoryWeights`: `{ weapon, passive }` 등장 가중치
  - `ownedBonusWeight`: 이미 보유한 능력 레벨업 유도 가중치
  - `fallbackHealPct`, `fallbackGoldBonus`: 전 능력 MAX 시 대체 보상
- `SURV_CONFIG.skills` (16종: 무기/공격 8 + 패시브 8, 모두 `Lv.1~5`):
  - 공통 필드: `id`, `category ("weapon" | "passive")`, `icon`, `name`, `desc`, `maxLv`, `weight`, `valuesByLv`, `valueLabels`
  - 무기별 추가 필드: `cdByLv`, `pelletsByLv`, `targetsByLv`, `radiusByLv`, `chillSecByLv`, `countByLv`, `rotSpeedByLv`, `splashByLv`
- `SURV_CONFIG.evolutions` (5종 슈퍼 무기 진화):
  - `id`, `icon`, `name`, `weaponId`, `weaponLv`, `passiveId`, `passiveLv`, `weight`, `flashColor`, `desc`, `bannerText`, `effect`
- `SURV_CONFIG.runArc` (Phase B 런 기승전결 설정):
  - `durationSec`, `difficultyStepSec`, `hpScalePerStep`, `dmgScalePerStep`, `spdScalePerStep`, `spawnRateScalePerStep`, `maxAlivePerStep`, `maxAliveCap`
  - `miniBossScheduleSec` (`[50, 105]`), `finalBossTimeSec` (`165`), `miniBossHpMult`, `miniBossDmgMult`, `miniBossRewardGold`, `acts` (기/승/전/결 4막)
- `SURV_CONFIG.stages[]` (총 8개 스테이지: `goldmark` Lv.1~10 → `hotungmau` Lv.11~20 → `sapa` Lv.21~30 → `dalat` Lv.31~40 → `nhatrang` Lv.41~50 → `hochiminh` Lv.51~60 → `phuquoc` Lv.61~70 → `snow` Lv.71~80+): 각 명소별 `arenaImg`, `mobImg`, `bossImg`, `mobName`, `bossName`, `miniBosses`, `mobTrait`, `theme3d`
- `SURV_CONFIG.worldMapGoalLv` (`80`) & `SURV_CONFIG.heroTiers[]` (5단계 영웅 외형 진화: `Lv.1` / `Lv.10` / `Lv.25` / `Lv.45` / `Lv.70+` — 오리지널 4형제 스프라이트 원형 100% 보존 + 동적 크기·오라·날개·왕관·오브·초신성 후광)
- `SURV_CONFIG.i18n` (`ko` / `vi` / `en`): 한국어 · Tiếng Việt · English 3개 국어 다국어 사전
- `SURV_CONFIG.levelScaling`: 꼬룡이 인게임 레벨 상승 연동 동적 적 강화 (`hpPerHeroLv`, `dmgPerHeroLv`, `spdPerHeroLv`, `maxSpdBonus`, `expPerHeroLv`, `goldPerHeroLv`, `specialChancePerLv`, `milestones`)
- `SURV_CONFIG.viewport`: 모바일 가로화면 시야/전체화면 반응형 설정 (`compactLandscapeMaxHeight`, `vamp3dLandscapeFov`, `vamp3dLandscapeDistMult`, `vamp3dLandscapeHeightMult`, `tps3dLandscapeFov`, `topViewLandscapeScale`, `autoFullscreenOnStart`, `bannerTopCompact`, `streakTopCompact`, `waypointRadiusCompact`)
- `SURV_CONFIG.juice` (Phase 1 핵심 타격 임팩트 — 100% Config 제어, 과하면 즉시 조절/OFF 가능):
  - 전역 제어: `enabled`, `lowSpecMode` (저사양 시 풀 상한 45% + 흔들림 50% 자동 축소)
  - `hitFlash`: `{ enabled, durationSec (0.10), color ("#ffffff") }`
  - `hitStop`: `{ enabled, hitSec (0.018), critSec (0.04), bossKillSec (0.085), cooldownSec (0.095) }`
  - `knockback`: `{ enabled, strength (1.15), minPushPx (9.5), decayRate (13.5), bossResistance (0.22) }`
  - `deathPop`: `{ enabled, durationSec (0.13), squashX (1.40), squashY (0.64), burstParticles (11), bossBurstParticles (34), ringEnabled (true) }`
  - `gemPop`: `{ enabled, popSpeedMin, popSpeedMax, popUpVel, gravity, popDurationSec (0.34), bonusCoinCount (2), magnetAccel (18.5) }`
  - `damageNumbers`: `{ enabled, scale (1.0), normalSizePx (14), critSizePx (21), normalColor, critColor, critStroke, popBounceScale (1.62), upVel, gravity }`
  - `sfx`: `{ enabled, volume (1.0), pitchJitter (0.12), minIntervalMs (36), files: { hit, crit, kill } }` — ElevenLabs MP3/WAV 파일 경로 지정 시 WebAudio 기본음 자동 교체
  - `screenShake`: `{ enabled, intensity (0.55) }`
  - `pool`: `{ maxParticles (110), maxSparks (56), maxRings (24), maxDeathPops (24), maxFloatTexts (32) }` — 오브젝트 풀링 상한 (GC 부하 제로, 60마리 난전 프레임 유지)
- `SURV_CONFIG.camera` (부드러운 추적 · 회전 기본 OFF · 높은 3/4 각도 · A/B 비교용 롤백 프리셋):
  - `preset`: `"smooth_3q"` (신규) | `"legacy"` (기존 카메라로 즉시 롤백 비교)
  - `damping` (`5.2`): 프레임 독립 지수 감쇠 부드러움 (낮을수록 느긋한 지연 추적)
  - `tiltDeg` (`60`): 위에서 내려다보는 높은 3/4 기울임 각도 (`90` = 수직 탑다운)
  - `height` (`31.5`), `heightLandscape` (`29.0`), `heightPortrait` (`35.5`), `fov`, `fovLandscape`, `fovPortrait`, `zoom` (`1.0`)
  - `allowRotation` (`false` 기본 OFF — 방향 고정), `fixedYawDeg` (`0`)
  - `minVisibleRadiusPx` (`255`): 사방(상·하·좌·우) 최소 가시 반경 자동 보장 (뒤쪽 적이 가려지지 않음)
- `SURV_CONFIG.landmarks` (전 8스테이지 공공 로우폴리 랜드마크 — 배경 장식 전용, 충돌 0%, 저작권 안전):
  - `enabled` (`true`), `byStage[stageId]`: `[{ id, type, label, x, y, scale, rotY, enabled }]` — 모든 위치·크기 100% Config 제어

## 10. 코인 픽업 반경 + 차분한 화면 흔들림 튜닝 (`2026-12-20`)
- **사전 백업 경로**: `_backups\pre_coin_shake_tuning_20261220`
- **픽업 반경 (`SURV_CONFIG.world.pickupRadius`)**: `118` → **`295`** (2.5배 확대; 코인은 `1.28x` 보너스로 `~378px`)
- **화면 흔들림 (`SURV_CONFIG.juice.screenShake`)**:
  - `enabled` (`true`), `shakeIntensity` (`0.24`), `shakeDuration` (`0.42`), `maxDurationSec` (`0.22`), `maxShake` (`0.34`), `cooldownSec` (`0.14`), `decayRate` (`14.0`), `dangerShakeEnabled` (`false` — 위험시 지속 흔들림 OFF, 순간 이벤트에만 발동)

## 11. 회전 무기(Orbit Weapon — 회전 수호성) 명확화 + 기능화 (`2026-12-20`)
- **사전 백업 경로**: `_backups\pre_orbit_weapon_20261220`
- **무기능 장식 구체 제거**: `heroTiers[*].orbs`를 `0`으로 정리하여 공격 안 하는 장식 구슬 혼동 완전 차단.
- **Config 구조 (`SURV_CONFIG.orbitWeapon`)**:
  - `enabled`, `startLv` (`1`), `shape` (`"star_blade"` | `"guardian_orb"` | `"mini_dragon"`), `showTrack` (`true`), `trackOpacity` (`0.30`), `firstAppearLabel`, `firstAppearDurationSec`, `countByLv`, `rotSpeedByLv`, `radiusByLv`, `sizeByLv`, `damageByLv`, `hitCooldownSec`, `colorByHero`
- **시각 차별화**: XP 보석(파랑/초록 다이아)·코인(노랑 동전)과 구분되는 영웅별 속성 색 4날 자전 별빛 수리검 + 은은한 공전 궤도 + 잔상 꼬리 + 첫 등장 툴팁 라벨.

## 12. 맵 이동 가능 영역 & 녹지(정원) 충돌 Config (`2026-12-20`)
- **사전 백업 경로**: `_backups\pre_map_walkable_20261220`
- **기본값 ("열기" A안)**: `SURV_CONFIG.mapCollision.defaultGreenZoneCollision = false` 및 전 8스테이지 `byStage[stageId].greenZoneCollision = false` → 녹지/정원 구역(총 30개 `*pine*` 영역) 충돌 제거, 잔디·나무 사이 자유 이동.
- **보이는 것 = 막히는 것 1:1 정합 (`shrinkRatio`)**:
  - `building`: `0.84 × 0.84` (실제 건물 외벽)
  - `fence`: `0.86 × 0.48` (화단/울타리 실제 두께 슬림화 — 갇힘 방지)
  - `prop`: `0.50 × 0.46` (분수대/파라솔/상자 실제 바닥 크기)
  - `green`: `0.72 × 0.72` (B안 토글 `greenZoneCollision: true` 시에만 적용 + 3D 목재·덤불 울타리 경계 자동 표시)

## 13. 6단계+ 후반 난이도 완화 & 미니멀 알림 HUD (`2026-12-20`)
- **사전 백업 경로**: `_backups\pre_stage6_clean_hud_20261220`
- **난이도 완화**: 6단계(호치민) 적 체력 `3.95×1.12 → 2.24×1.04`(약 47% 완화), 공격력 `2.24 → 1.44`(36% 완화), 이속 `1.16 → 1.05`, 돌진/저격 확률 절반 완화. 2~8단계·`runArc`·`levelScaling` 전반을 아이도 신나게 깰 수 있는 완만한 곡선으로 조정.
- **미니멀 알림 (`SURV_CONFIG.hudNotices`)**: `minimalMode: true`, `maxBannerDurationSec: 1.65`, `showStartBanner: false`, `showAutoSaveBanner: false`, `showRoutineEvents: false`, `showOrbitTooltip: false`, `showMissionWorldLabels: false`, `showRearWarningBadge: false`, `showArcBarInGame: false` — 핵심 순간(보스/미니보스/포탈/해금/진화)만 1.65초 이내 짧은 1줄 표시.

## 14. 동물 친구 펫(동료) 시스템 — 돼지·박쥐·벌 3종 (`2026-12-21`)
- **사전 백업 경로**: `_backups\pre_pet_3animals_20261221` (직전 2종 백업: `_backups\pre_pet_system_20261221`)
- **펫 3종 (꼬룡이와 구분되는 귀여운 동물 친구, 6세+ 동글동글 비주얼)**:
  1. `pet_pig` (🐷 **꿀꿀 돼지 · 수집 펫**, 기본 해금): 플레이어를 따라다니며 코인·EXP 보석·음식을 넓은 범위에서 자동 수집 + 미니 자석 흡입 + 레벨별 골드 보너스.
  2. `pet_bat` (🦇 **반짝 박쥐 · 흡혈 펫**, `120G` 해금): 가까운 적 자동 공격 + 명중 시 플레이어 체력 소량 회복(라이프스틸).
  3. `pet_bee` (🐝 **윙윙 꿀벌 · 연사 펫**, `160G` 해금): 가까운 적에게 침을 빠르게 연사(낮은 데미지·고속 공속)해 보조 DPS 제공.
- **장착/성장/수집 & 밸런스 안전장치 (`SURV_CONFIG.pets`)**:
  - 슬롯: `defaultEquipSlots: 1` → 골드 확장(`slotExpandCost: 220`) 시 `maxEquipSlots: 2`.
  - 성장: 골드 강화 `Lv.1~5` (`upgradeCosts`, 펫별 `collectRadiusByLv`, `collectSpeedByLv`, `magnetPullByLv`, `goldBonusByLv`, `damageByLv`, `healOnHitByLv`, `attackIntervalByLv`, `attackRangeByLv`, `bulletSpeed`, `bulletColor`, `unlockCost`).
  - 보조 밸런스 상한: `dpsCapRatio` (`0.28` — 영웅 DPS의 최대 28% 보조 상한), `maxHealPerSecRatio` (`0.025` — 초당 최대 체력의 2.5% 회복 상한)로 펫 단독 자동 클리어 원천 방지.
- **저장 구조 (`saveState.pets`)**: `{ unlocked, levels, equipped, equipSlots }` 영구 저장 (`localStorage` 호환 + 기존 2종 ID `pet_collector→pet_pig`, `pet_combat→pet_bee` 자동 마이그레이션).

## 15. 카이팅 몰이 보존 + 초반 완만·후반 대군단 리젠 커브 · 이벤트 카드 · 스킬 변화 UI (`2026-12-21`, V28)
- **사전 백업 경로**: `_backups\pre_v28_kiting_curve_20261221` (직전 V27: `_backups\pre_spawn_aggro_event_skill_20261221`)
- **다 몰림 유지 (카이팅 핵심 보존)**: `SURV_CONFIG.enemyAggro.enabled = false` 기본값 (모든 적이 플레이어로 몰려와 카이팅 + "떼로 쓸어담기" 쾌감 100% 유지, `zoneSpreadChance = 0.0`).
- **초반 완만 → 후반 대군단 커브 + 상한 (`SURV_CONFIG.waves` / `runArc` / `spawnControl`)**:
  - Wave 1 `1.25s / maxAlive 20` → Wave 2 `0.92s / 32` → Wave 3 `0.80s / 40` → Wave 4 `0.66s / 48` → Wave 5 `0.68s / 54`.
  - `minSpawnIntervalSec: 0.50` (폭주 방지 하한), `maxAliveCap: 54` (후반 떼로 쓸기 쾌감 보존), `initialPlayerSafeRadiusPx: 320` (시작 8마리 안전거리 바깥).
- **돌발 이벤트 연출 (`SURV_CONFIG.fieldEvents`)**:
  - 3종(`supply` 황금 공중 보급 / `gold_rush` 황금 오리 행진 / `star_fever` 12초 별빛 피버 골드·EXP 2배 + 공속 +25%) + 전용 `#event-card-hud` 카드(카운트다운 바·거리/목표·보상 표시) + 화면 플래시·충격파 링.
- **스킬 상세 설명 & 변화 확인**:
  - 레벨업 카드마다 발동 방식(`🤖 자동 공격` / `👆 버튼 발사` / `🪐 상시 회전` / `✨ 상시 패시브`) + `Before → After (+Δ)` 변화 표 + 상단 내 현재 스탯 칩.
  - HUD 우상단 `📋` 버튼 → 일시정지 `#build-modal`(내 8종 스탯 + 보유 스킬 현재/다음 레벨 변화 + 유물/펫 전체 확인).

## 16. 난이도 선택 시스템 — 🐣🐣 아기 모드 / 🐥🐥 보통 / 🦖🦖 용사 모드 (`2026-12-21`)
- **사전 백업 경로**: `_backups\pre_difficulty_kids_v2_20261221` (1차 백업: `_backups\pre_difficulty_system_20261221`)
- **원칙 (숫자 4종만 스케일, 맵·무기·플레이어·보상·구조는 100% 동일)**:
  - 오직 `spawnSpeedMult`(스폰속도), `maxEnemiesMult`(동시적수상한), `enemyHpMult`(적체력), `enemyDmgMult`(적데미지) 4가지만 난이도별 배율로 스케일한다.
- **Config 중심 설계 (`SURV_CONFIG.difficulties`)**: `defaultId: "easy"` (처음 켜면 쉬운 쪽 기본값), `list` 3단계 배수 테이블 일괄 관리:
  1. `easy` (🐣🐣 **아기 모드 · 쉬움** · ⭐ · 초록): `spawnSpeedMult: 0.70`, `maxEnemiesMult: 0.65`, `enemyHpMult: 0.65`, `enemyDmgMult: 0.60`.
  2. `normal` (🐥🐥 **보통 · 중간** · ⭐⭐ · 노랑): 전 항목 `1.00` (V28 카이팅 몰이 + 초반 완만 → 후반 54마리 대군단 표준 커브).
  3. `hard` (🦖🦖 **용사 모드 · 어려움** · ⭐⭐⭐ · 빨강): `spawnSpeedMult: 1.28`, `maxEnemiesMult: 1.25`, `enemyHpMult: 1.40`, `enemyDmgMult: 1.35`.
- **키즈 직관 UX (6세+ 글 못 읽어도 선택 가능)**:
  - 로비(`#diff-grid`) + 스테이지 시작 직전 화면(`#intro-diff-grid`) 양쪽에 큰 아이콘(`🐣🐣`/`🐥🐥`/`🦖🦖`) + 신호등 색(초록/노랑/빨강) + 별 개수(`⭐`/`⭐⭐`/`⭐⭐⭐`) 3버튼 배치 및 실시간 동기화.
- **저장 & 이어하기 호환 (`src/storage.js`)**: `saveState.difficultyId` 영구 저장, `saveState.stageBestDiff[stageId]` 최고 클리어 난이도 기록, `activeRun.difficultyId` 중간 저장·이어하기 보존 (기존 세이브 100% 하위 호환).

## 17. 첫 플레이 점진적 5단계 가이드/튜토리얼 — 6세+ 키즈 직관 (`2026-12-21`)
- **사전 백업 경로**: `_backups\pre_tutorial_progressive_v2_20261221` (1차 백업: `_backups\pre_tutorial_guide_20261221`)
- **핵심 원칙**: 레벨 5까지(`maxGuideLevel: 5`) **"한 번에 하나씩"**, 해당 상황이 실제로 발생할 때만 등장하며 완료 시 즉시 숨김 (한꺼번에 쏟아붓지 않음).
- **Config 중심 설계 (`SURV_CONFIG.tutorial`)**: 전체 `enabled`, `maxGuideLevel`, `showBilingualSub`(한·베 병기), `guideCharacter`(🐷 꿀꿀 가이드), `damageMultDuringTutorial`, `firstCompleteBonusGold` 및 5개 단계별 `enabled` / `trigger` / `minLevel` / `maxLevel` / `delaySec` / `ko·vi·en` 텍스트 전부 Config 노출:
  1. `move` (`trigger: "start"`): 조이스틱으로 이동 (`👇 여기를 움직여!` 화살표 + `#joystick-zone` 하이라이트)
  2. `kite` (`trigger: "enemies_near"`): "가만히 있지 말고 움직여서 피해!" (카이팅 + `#btn-dash` 화살표/하이라이트)
  3. `gems` (`trigger: "gems_dropped"`): 보석 주우면 레벨업 (연습 보석 자동 생성 + `#hud-exp-txt` 화살표/하이라이트)
  4. `levelup_pick` (`trigger: "levelup_modal"`): 레벨업 모달 내부 전용 말풍선(`#lvup-tut-guide`) + `👇 👇 👇` 3택1 카드 안내
  5. `pet_ult` (`trigger: "pet_or_ult"`): 🐷 펫 & 🐉 필살기(`#btn-ult` 에너지 100% 충전 + `👇 필살기 꾹!` 화살표) → 완료 시 `+50G` 선물
- **저장 & 스킵/다시보기 (`src/storage.js`)**: `saveState.tutorialDone` / `tutorialRewardClaimed` 영구 저장 (완료·스킵 시 재방문 미표시, 기존 유저 세이브는 자동 `tutorialDone: true` 마이그레이션, 로비 `📖 가이드` 버튼으로 언제든 다시보기 가능).

## 18. 화면 명확화 — 적 가독성 + 팝업 정리 + 위험 가독성 (`2026-12-21`)
- **사전 백업 경로**: `_backups\pre_clarity_cleanup_20261221`
- **A. 폰 기준 가독성 & 자연 비율 (`SURV_CONFIG.camera` + `SURV_CONFIG.clarity.outline` / `enemyTypes` / `bossIntro`)**:
  - 적만 부풀리지 않고 **카메라 줌 당김**(`heightLandscape: 22.8`, `heightPortrait: 28.0`, `height: 27.0`, `zoom: 0.92`, `minVisibleRadiusPx: 195`) + **균일 다크 외곽선·바닥 대비 링**으로 폰에서도 캐릭터·적이 또렷이 pop (사방 적 가시 반경 유지).
  - 자연 비율 유지: 일반 적(`0.76x`)·빠른놈(`0.74x`)·원거리(`0.78x`)·황금(`0.84x`)은 영웅보다 작게 유지, 정예(`1.08x`)·미니보스(`1.30x`)·보스(`1.92x`)만 크게 구분.
  - 적 타입별 3D/2D 실루엣·색 차별화: `dash`(주황 쐐기+가로 날렵), `sniper`(하늘 토끼귀·조준링+세로 늘씬), `missionElite`(보라 방패 다이아), `gold`(황금 별), `boss`(대형 체격 + 황금·진홍 이중 펄스 링 + 3D 왕관·뿔 + **`⚠️ BOSS [이름]`** 전용 등장 배너).
- **B. 팝업/텍스트 정리 (`SURV_CONFIG.clarity.popups` + `juice.damageNumbers` + `fieldEvents`)**:
  - 데미지 숫자 은은하게(`scale: 0.78`, `normalOpacity: 0.68`, `normalShowChance: 0.45`, `normalMinIntervalMs: 115`), 동시 텍스트 상한(`maxConcurrentFloatTexts: 10`), 킬스트릭 대형 배너 제거(`suppressKillStreaks: true`, 에너지 보상은 유지).
  - 힌트·설명 최초 1회만(`oneTimeHintsOnly: true` + `saveState.seenHints` 영구 저장).
  - 돌발 이벤트 빈도 감소(`firstEventSec: 38`, `intervalMinSec: 54~68`) + 초슬림 1줄 컴팩트 카드(`eventCardCompact: true`, 높이 `~35px`), 일반 배너 크기 축소(`bannerScale: 0.82`) 및 재표시 쿨다운(`bannerCooldownSec: 6.0`).
- **C. 위험 가독성 (`SURV_CONFIG.clarity.danger`)**:
  - HP 위험(`lowHpThreshold: 0.30`) 시 화면 가장자리 붉은 심장박동 비네트 + 붉은 테두리 + HUD 아바타 펄스 + 경고음(`lowHpSoundIntervalSec: 1.35`).
  - 피격 시 공격자 방향을 가리키는 붉은-황금 **피격 방향 화살표**(`hitIndicatorEnabled: true`, `hitIndicatorDurationSec: 1.05`, 최대 `4`개 동시 표시).
