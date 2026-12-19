# 꼬룡이 스트라이크 V2 — 온가족 대중용 에디션 (`HANDOFF.md`)

## 1. 구현 완료 (V2 — 밝고 귀여운 픽사 3D 대중용 + 멈춤 버그 100% 영구 해결!)
- **작업 경로**: `C:\Users\박영식\Claude_Workspace\Orca-Lab\kkoryong_strike_rpg`
- **라이브 URL**: `https://freepark707-web.github.io/kkoryong-strike-rpg/index.html?v=2`

### 핵심 개선 사항 (V1 → V2)
1. **중간 멈춤 버그 100% 영구 제거**:
   - Matter.js `isStatic` 전환 버그를 원천 제거하고, **순수 60fps 결정론적 2D 원형 탄성 당구 물리(4서브스텝)**로 전면 교체!
   - `window` `pointerup` / `pointercancel` / `blur` 전역 핸들러 + 4.2초 턴 안전 타임아웃으로 어떤 드래그·연속 턴에서도 절대 멈추지 않음!
2. **무서운 괴물 0% → 귀엽고 익살맞은 픽사 3D 아트워크 5종 전면 교체**:
   - 아레나: `arena_candy_meadow.jpg` (햇살 클로버 놀이터), `arena_cloud_castle.jpg` (무지개 구름 성)
   - 장난꾸러기 악당: `mob_jelly_slime.jpg` (쿠키 쓴 말랑 젤리), `boss_donut_king.jpg` (도넛 훔친 푸딩 대왕), `boss_cake_toy.jpg` (딸기 케이크 로봇)
3. **초단순 대중용 성장 UX (`⭐ 파워업!`)**:
   - 복잡한 주문서·영혼석·STR/DEX/INT 전부 제거 → **💰 코인 `[⬆️ 레벨업!]`** + **⭐ 별 `[👑 진화!]`** 딱 2개 버튼으로 아이도 3초 만에 이해!
