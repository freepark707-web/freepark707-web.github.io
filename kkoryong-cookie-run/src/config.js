(() => {
  "use strict";

  // ===== 꼬룡이 4형제 쿠키런! (Kkoryong Cookie Run — 정통 횡스크롤 러닝 액션) =====
  window.RUN_CONFIG = {
    storageKey: "kkoryong_cookie_run_v1",

    // 논리 해상도 (16:9 가로 기준, 세로 화면에서도 깔끔히 스케일링 + 좌우 패드 유지)
    world: {
      width: 960,
      height: 540,
      groundY: 432,
      playerX: 196,
      gravity: 0.78,
      jumpVel: -14.8,
      doubleJumpVel: -13.6,
      fastFallVel: 18.5,
      baseSpeed: 7.4,
      maxSpeed: 11.4,
      blastSpeedMult: 1.95,
      bonusTimeSec: 9.5,
    },

    // ===== 꼬룡이 4형제 (Rule 16 공식 성격 + Rule 17 오리지널 마스터 PNG 100% 원형 보존!) =====
    runners: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        icon: "🔥",
        imagePath: "assets/kkoryong.png",
        color: "#38bdf8",
        accent: "#f97316",
        baseHp: 100,
        drainRate: 4.3,
        skillCooldown: 11,
        skillName: "🔥 불꽃 장난 질주!",
        desc: "장난꾸러기 활짝 웃음! 주기적으로 앞 장애물을 불태우며 보너스 젤리 생성!",
        cheerLine: "하하하! 신나게 달려보자!! 🔥",
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        icon: "💖",
        imagePath: "assets/gwiryeong.png",
        color: "#f472b6",
        accent: "#ec4899",
        baseHp: 100,
        drainRate: 4.3,
        skillCooldown: 10,
        skillName: "✨ 거울 윙크 곰젤리 파티!",
        desc: "거울 보고 윙크~😉 주변 젤리를 핑크 왕곰젤리로 바꾸고 쫙 끌어당겨요!",
        cheerLine: "예쁘게 윙크~ 곰젤리 다 내 거야! 💖",
      },
      {
        id: "naryong",
        name: "나룡이",
        icon: "💤",
        imagePath: "assets/naryong.png",
        color: "#facc15",
        accent: "#22c55e",
        baseHp: 115,
        drainRate: 3.35, // 느릿느릿 성실파: 체력이 천천히 줄어듦!
        skillCooldown: 12,
        skillName: "☁️ 꾸벅 구름 보호막!",
        desc: "느릿느릿 꾸벅 성실파! 체력이 천천히 줄고 장애물 1회 방어 구름막 생성!",
        cheerLine: "으음... 느릿느릿 끝까지 갈래... 💤",
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        icon: "🍩",
        imagePath: "assets/ttungryong.png",
        color: "#fb7185",
        accent: "#f59e0b",
        baseHp: 110,
        drainRate: 4.2,
        skillCooldown: 11,
        skillName: "🍩 먹보 도넛 간식 타임!",
        desc: "우물우물 먹보! 모든 젤리 점수 +30% & 주기적으로 도넛 먹어 체력 회복!",
        cheerLine: "우물우물~ 맛있는 젤리 다 먹어치우자! 🍩",
      },
    ],

    // ===== 4개 디저트 스테이지 (거리에 따라 자연스럽게 변신!) =====
    biomes: [
      {
        id: 1,
        name: "🍓 딸기 크림 초원",
        minDist: 0,
        skyTop: "#38bdf8",
        skyBot: "#fef3c7",
        hillFar: "#f9a8d4",
        hillNear: "#f472b6",
        groundTop: "#fbcfe8",
        groundFill: "#d97706",
        groundStripe: "#b45309",
      },
      {
        id: 2,
        name: "🍩 도넛 오븐 거리",
        minDist: 450,
        skyTop: "#fb923c",
        skyBot: "#fde68a",
        hillFar: "#fdba74",
        hillNear: "#ea580c",
        groundTop: "#fef08a",
        groundFill: "#92400e",
        groundStripe: "#78350f",
      },
      {
        id: 3,
        name: "🍦 민트 아이스 설원",
        minDist: 950,
        skyTop: "#0ea5e9",
        skyBot: "#cffafe",
        hillFar: "#99f6e4",
        hillNear: "#2dd4bf",
        groundTop: "#e0f2fe",
        groundFill: "#0284c7",
        groundStripe: "#0369a1",
      },
      {
        id: 4,
        name: "🌈 무지개 구름 궁전",
        minDist: 1500,
        skyTop: "#7c3aed",
        skyBot: "#fbcfe8",
        hillFar: "#c4b5fd",
        hillNear: "#a855f7",
        groundTop: "#fef08a",
        groundFill: "#7e22ce",
        groundStripe: "#6b21a8",
      },
    ],

    bonusWord: ["B", "O", "N", "U", "S"],

    // ===== 심플 3종 코인 성장 (쿠키런 정통 체력·젤리·보너스 업그레이드) =====
    upgrades: [
      { id: "hp", name: "❤️ 체력 강화", desc: "최대 체력 +14", baseCost: 60, stepCost: 55, maxLv: 10 },
      { id: "jelly", name: "🧸 젤리 점수", desc: "젤리 점수 +18%", baseCost: 70, stepCost: 65, maxLv: 10 },
      { id: "item", name: "⚡ 아이템 시간", desc: "질주·자석·거대화 +0.6초", baseCost: 80, stepCost: 70, maxLv: 10 },
    ],
  };
})();
