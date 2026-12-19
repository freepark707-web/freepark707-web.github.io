(() => {
  "use strict";

  // ===== 월드 1: 5스테이지 순차 진행 설정 (모든 스테이지 수치는 여기서 조절!) =====
  const STAGES = [
    {
      id: 1,
      worldName: "월드 1 · 시작의 초원",
      name: "1. 새싹 들판",
      enemyId: "grass_baby",
      enemyLevel: 1,
      expReward: 35,
      hint: "불 > 풀 상성! 속성스킬로 첫 승리와 레벨업을 노려보자.",
    },
    {
      id: 2,
      worldName: "월드 1 · 시작의 초원",
      name: "2. 맑은 시냇가",
      enemyId: "water_baby",
      enemyLevel: 3,
      expReward: 50,
      hint: "불은 물에 약해요! 잡은 새싹꼬룡으로 출전 교체하면 유리!",
    },
    {
      id: 3,
      worldName: "월드 1 · 시작의 초원",
      name: "3. 모닥불 언덕",
      enemyId: "fire_baby",
      enemyLevel: 5,
      expReward: 75,
      hint: "물방울꼬룡이 있다면 불 속성에 1.5배 우세!",
    },
    {
      id: 4,
      worldName: "월드 1 · 시작의 초원",
      name: "4. 고대 숲 입구",
      enemyId: "grass_king",
      enemyLevel: 7,
      expReward: 110,
      hint: "강력한 진화체 등장! Lv.7 진화 화염꼬룡을 목표로 키워보자.",
    },
    {
      id: 5,
      worldName: "월드 1 · 시작의 초원",
      name: "5. BOSS 용암 제단",
      enemyId: "fire_king",
      enemyLevel: 9,
      expReward: 160,
      isBoss: true,
      hint: "월드 1 최종 보스! 충분히 레벨업·진화한 파티로 도전하자.",
    },
  ];

  window.STAGES = {
    worldTitle: "월드 1 · 시작의 초원",
    list: STAGES,
    get: (id) => STAGES.find((s) => s.id === id) || null,
  };
})();
