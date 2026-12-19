# 꼬룡이 구출대 — 인수인계 문서 (`HANDOFF.md`)

## 1. 구현 현황 (V6 완료 — 가로 풀스크린 + 5종 기하학 블록 + 과일별 오리지널 파괴 기믹)
Phaser 3.80.1 + Matter.js 기반 100% 풀블리드 가로 와이드 슬링샷 물리 퍼즐 게임입니다.
- **라이브 외부 접속 URL**: `https://freepark707-web.github.io/kkoryong-rescue/index.html?v=6`

### 파일 구성 (`C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_rescue\`)
| 파일 | 역할 |
|---|---|
| `index.html` | 가로 풀스크린 플로팅 HUD + Phaser 3 CDN + 스테이지 맵/도감/결과 모달 (`?v=6`) |
| `styles.css` | 오리지널 에메랄드-골드 게임 UI 스타일 (모바일 가로 `915×412`·PC 와이드 무여백 최적화) |
| `src/config.js` | 물리(`gravityY: 0.16`, `launchPowerScale: 0.108`)·과일 3종 오리지널 파괴 기믹·블록 3재질×5도형·꼬룡이 5종·5스테이지 통합 config |
| `src/storage.js` | `localStorage`(`kkoryong_rescue_save_v1`) 자동저장 / 이어하기 / 초기화 |
| `src/sfx.js` | Zero-File Web Audio 물리 손맛 효과음 (당김·발사·포도분열·나무퍽·얼음와장창·돌쿵·구출팡파레) |
| `src/scene.js` | Phaser 3 + Matter.js 물리 씬 (5종 기하학 콜라이더/렌더링·과일별 고유 파괴 기믹·팝업 텍스트·파편·슬로우모션·색종이) |
| `src/ui.js` | HUD(비행 중 과일별 실시간 팁)·맵(순차 해금)·도감·클리어/실패 모달·QA 핸들(`window.KKORYONG_RESCUE`) |
| `assets/kkoryong/*.png` | `kkoryong_rpg`에서 복사한 오리지널 꼬룡이 4형제 마스터 PNG |
| `RULES.md` | 프로젝트 불변 규칙 |

---

## 2. V6 창의적 블록 도형 5종 & 과일별 고유 파괴 기믹
- **기하학 블록 5종 (실제 Matter.js 다각형·원형 물리 충돌체)**:
  - `rect` (직사각 보/기둥) / `triangle` (이등변 삼각 지붕·경사 점프대) / `hex` (6각 벌집·빙하 크리스탈) / `circle` (구르는 통나무·거대 돌 바위 공) / `trapezoid` (사다리꼴 주춧돌·요새 성벽)
- **과일별 오리지널 파괴 메커니즘 (단순 데미지 배율 X)**:
  - 🍎 **사과 — 관통 & 크러시 충격파**: 나무/얼음 파괴 시 속도 80% 유지하며 **관통(`pierceWoodIce`)**, 돌/중량 충돌 시 반경 `118px` **폭발 충격파(`shockwaveRadius`)** 발생!
  - 🍩 **도넛 — 핀볼 뱅크샷 & 나무 분쇄**: 나무 블록에 `2.35배` 분쇄 특화(`woodShredBonus`), 튕길 때마다 가속(`1.16배`, 최대 4회 `"🍩 뽀잉! xN"`)하며 핀볼처럼 연쇄 타격!
  - 🍇 **포도 — 공중 3분열 & 얼음 연쇄 폭발**: 공중 탭 시 **3발 산탄 분열**, 얼음 블록 1개 파괴 시 반경 `128px` 주변 얼음 크리스탈이 **빙결 연쇄 폭발(`iceChainRadius`)**!
- **월드 1 (5개 창의적 기하학 퍼즐 스테이지)**:
  1. `1. 삼각 벌집 오두막` → **꼬룡이** 구출 (사다리꼴 주춧돌 + 삼각 지붕 + 황금 6각 자물쇠)
  2. `2. 핀볼 경사 도넛 창고` → **나룡이** 구출 (돌 삼각 점프대 + 구르는 통나무 공 + 도넛 핀볼)
  3. `3. 육각 빙하 크리스탈 성` → **귀룡이** 구출 (6각 얼음 크리스탈 + 삼각 첨탑 → 포도 연쇄 1샷 클리어!)
  4. `4. 바위 공 도미노 요새` → **뚱룡이** 구출 (높은 나무 받침대 위 거대 돌 바위 공 도미노 퍼즐)
  5. `5. BOSS 기하학 황금 성채` → **황금왕관 꼬룡이** 구출 (5종 도형 + 3종 과일 총동원 보스 요새)

---

## 3. 커스터마이징 가이드
- **물리/기믹 밸런스 조절**: `src/config.js`의 `physics`, `fruits`, `blocks`, `stages` 수치만 수정하면 즉시 반영됩니다.
- **과일 PNG 교체**: `assets/fruits/{apple,donut,grape}.png` 배치 후 `src/config.js`의 `assets.useFruitImages = true`로 변경.
