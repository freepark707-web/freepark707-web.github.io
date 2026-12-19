(() => {
  "use strict";

  // ===== 월드 1: 5스테이지 포켓몬 스타일 모험 루트 설정 =====
  // mapPos: 월드맵 캔버스 내 스테이지 노드 좌표 (x%, y%)
  // bgTheme: 배틀 배경 테마 ('meadow' | 'stream' | 'sunset' | 'forest' | 'volcano')
  const STAGES = [
    {
      id: 1,
      worldName: "월드 1 · 꼬룡이 모험 섬",
      name: "1. 낮잠 초원",
      shortName: "낮잠 초원",
      enemyId: "naryong",
      enemyLevel: 1,
      expReward: 35,
      bgTheme: "meadow",
      mapPos: { x: 24, y: 80 },
      hint: "불 > 풀 상성! 활짝 불꽃숨결(1.5배)로 나룡이를 잡아보자.",
    },
    {
      id: 2,
      worldName: "월드 1 · 꼬룡이 모험 섬",
      name: "2. 거울 시냇가",
      shortName: "거울 시냇가",
      enemyId: "gwiryeong",
      enemyLevel: 3,
      expReward: 50,
      bgTheme: "stream",
      mapPos: { x: 72, y: 66 },
      hint: "귀룡이(물)에겐 방금 잡은 나룡이(풀)로 교체하면 1.5배 유리!",
    },
    {
      id: 3,
      worldName: "월드 1 · 꼬룡이 모험 섬",
      name: "3. 도넛 캠프 언덕",
      shortName: "도넛 언덕",
      enemyId: "ttungryong",
      enemyLevel: 5,
      expReward: 75,
      bgTheme: "sunset",
      mapPos: { x: 28, y: 49 },
      hint: "먹보 뚱룡이(불) 등장! 귀룡이(물)의 윙크 물대포가 1.5배!",
    },
    {
      id: 4,
      worldName: "월드 1 · 꼬룡이 모험 섬",
      name: "4. 신비 숲 수호지",
      shortName: "신비 숲",
      enemyId: "naryong",
      enemyLevel: 7,
      expReward: 110,
      bgTheme: "forest",
      mapPos: { x: 73, y: 33 },
      hint: "강력한 야생 나룡이! 꼬룡이 Lv.7 각성 진화를 노려보자.",
    },
    {
      id: 5,
      worldName: "월드 1 · 꼬룡이 모험 섬",
      name: "5. BOSS 황금 화산 제단",
      shortName: "BOSS 제단",
      enemyId: "kkoryong_king",
      enemyLevel: 9,
      expReward: 160,
      isBoss: true,
      bgTheme: "volcano",
      mapPos: { x: 48, y: 15 },
      hint: "월드 1 최종 보스! 귀룡이(물)나 각성 황금꼬룡이로 정면 승부!",
    },
  ];

  window.STAGES = {
    worldTitle: "월드 1 · 꼬룡이 모험 섬",
    list: STAGES,
    get: (id) => STAGES.find((s) => s.id === id) || null,
  };
})();
