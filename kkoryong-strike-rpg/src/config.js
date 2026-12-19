(() => {
  "use strict";

  // ===== 꼬룡이 구출 대작전! (V5 — 앵그리버드 감성 순수 구출 핀볼 어드벤처!) =====
  // 규칙 단 1개: "당겨서 튕겨라 → 감옥을 와장창 깨서 갇힌 동생을 구출하라!"
  window.STRIKE_CONFIG = {
    storageKey: "kkoryong_rescue_strike_v5",

    viewport: {
      width: 960,
      height: 540,
      arena: {
        left: 118,
        right: 842,
        top: 84,
        bottom: 454,
      },
    },

    physics: {
      maxPullRadius: 140,
      minPullToFire: 16,
      launchSpeedScale: 0.155,
      maxLaunchSpeed: 21.5,
      dampingPerFrame: 0.986,
      stopSpeedThreshold: 0.48,
      maxTurnMs: 4200,
      maxEnemyTurnMs: 1450,
      tntRadius: 175,
      bumperBoost: 1.52,
    },

    assets: {
      arenas: {
        meadow: "assets/art/arena_candy_meadow.jpg",
        cloud: "assets/art/arena_cloud_castle.jpg",
      },
      villains: {
        jelly: "assets/art/mob_jelly_slime.jpg",
        donut_king: "assets/art/boss_donut_king.jpg",
        cake_toy: "assets/art/boss_cake_toy.jpg",
      },
    },

    // ===== 꼬룡이 4형제 (오리지널 마스터 PNG 100% 원형 보존!) =====
    // 1탄 시작은 꼬룡이 혼자! 구출할 때마다 동생들이 1명씩 팀에 합류!
    heroes: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        icon: "🔥",
        imagePath: "assets/kkoryong/kkoryong.png",
        ringHex: 0xf97316,
        radius: 28,
        cageDmg: 2,     // 불꽃 돌진: 감옥·벽돌 2배 파괴!
        enemyDmg: 2,
        trait: "불꽃 박치기 (감옥·벽돌 2배 파괴!)",
        rescueLine: "나만 믿어! 동생들 다 구해줄게!",
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        icon: "💧",
        imagePath: "assets/kkoryong/gwiryeong.png",
        ringHex: 0x38bdf8,
        radius: 27,
        cageDmg: 1,
        enemyDmg: 2,
        trait: "반짝 물방울 3발 자동 발사!",
        rescueLine: "고마워 꼬룡아!! 나도 같이 싸울게! 💖",
      },
      {
        id: "naryong",
        name: "나룡이",
        icon: "🌿",
        imagePath: "assets/kkoryong/naryong.png",
        ringHex: 0x22c55e,
        radius: 28,
        cageDmg: 1,
        enemyDmg: 2,
        trait: "멈출 때 주변 쿵! 충격파!",
        rescueLine: "으음... 구해줘서 고마워... 같이 가자! 💤",
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        icon: "🍩",
        imagePath: "assets/kkoryong/ttungryong.png",
        ringHex: 0xf472b6,
        radius: 29,
        cageDmg: 2,
        enemyDmg: 2,
        trait: "묵직한 돌진 + 4방향 도넛 팡!",
        rescueLine: "배고팠어!! 내 도넛이랑 형들 다 지키자! 🍩",
      },
    ],

    // 발사대 위치 (남은 팀원들이 차례로 발사!)
    launchSpot: { x: 480, y: 396 },

    // ===== 5스테이지 구출 대작전 (1초 만에 눈으로 이해되는 감옥 구출 퍼즐 액션!) =====
    stages: [
      {
        id: 1,
        name: "1탄 · 귀룡이를 구출하라!",
        arenaKey: "meadow",
        teamIds: ["kkoryong"],
        rescueId: "gwiryeong",
        rescueTitle: "🩷 귀룡이 구출 성공!!",
        rescueSub: "귀룡이가 팀에 합류했어요! 2탄부터 💧물방울 공격을 함께 써요!",
        shots: 6,
        star3Remain: 3, // 3발 이상 남기고 깨면 ⭐⭐⭐
        cages: [
          { id: "cage_1", targetType: "hero", targetId: "gwiryeong", label: "살려줘~!", hp: 3, x: 480, y: 158, radius: 42 },
        ],
        gimmicks: [
          { type: "candy_tnt", x: 480, y: 248 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "말랑 젤리", hp: 2, cd: 2, startCd: 2, action: "heal_cage", x: 325, y: 215, radius: 28 },
          { type: "mob", art: "jelly", name: "장난 젤리", hp: 2, cd: 2, startCd: 1, action: "steal_shot", x: 635, y: 215, radius: 28 },
        ],
      },
      {
        id: 2,
        name: "2탄 · 쿠키 성벽 속 나룡이!",
        arenaKey: "meadow",
        teamIds: ["kkoryong", "gwiryeong"],
        rescueId: "naryong",
        rescueTitle: "💛 나룡이 구출 성공!!",
        rescueSub: "나룡이가 합류했어요! 3탄부터 멈출 때 🌿쿵쿵 충격파가 터져요!",
        shots: 7,
        star3Remain: 3,
        cages: [
          { id: "cage_2", targetType: "hero", targetId: "naryong", label: "졸려... 꺼내줘!", hp: 4, x: 480, y: 156, radius: 43 },
        ],
        gimmicks: [
          { type: "cookie_block", x: 396, y: 238, hp: 2 },
          { type: "cookie_block", x: 480, y: 238, hp: 2 },
          { type: "cookie_block", x: 564, y: 238, hp: 2 },
          { type: "candy_tnt", x: 310, y: 246 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "수비 젤리", hp: 2, cd: 2, startCd: 1, action: "heal_cage", x: 245, y: 175, radius: 28 },
          { type: "mob", art: "jelly", name: "수비 젤리", hp: 2, cd: 2, startCd: 2, action: "steal_shot", x: 715, y: 175, radius: 28 },
        ],
      },
      {
        id: 3,
        name: "3탄 · 구름 성에 갇힌 뚱룡이!",
        arenaKey: "cloud",
        teamIds: ["kkoryong", "gwiryeong", "naryong"],
        rescueId: "ttungryong",
        rescueTitle: "🍩 뚱룡이 구출 성공!! 4형제 완전체!!",
        rescueSub: "드디어 4형제가 모두 모였어요! 4탄에서 황금 꼬룡알을 되찾자!",
        shots: 8,
        star3Remain: 3,
        cages: [
          { id: "cage_3", targetType: "hero", targetId: "ttungryong", label: "도넛 먹고파~!", hp: 5, x: 480, y: 152, radius: 44 },
        ],
        gimmicks: [
          { type: "bumper", x: 235, y: 278 },
          { type: "bumper", x: 725, y: 278 },
          { type: "cookie_block", x: 412, y: 256, hp: 2 },
          { type: "cookie_block", x: 548, y: 256, hp: 2 },
          { type: "candy_tnt", x: 480, y: 256 },
        ],
        enemies: [
          { type: "boss", art: "donut_king", name: "푸딩 도넛 대왕", hp: 5, cd: 2, startCd: 2, action: "heal_cage", x: 310, y: 185, radius: 42 },
          { type: "mob", art: "jelly", name: "구름 젤리", hp: 2, cd: 2, startCd: 1, action: "steal_shot", x: 675, y: 190, radius: 28 },
        ],
      },
      {
        id: 4,
        name: "4탄 · 쌍둥이 황금알 구출!",
        arenaKey: "cloud",
        teamIds: ["kkoryong", "gwiryeong", "naryong", "ttungryong"],
        rescueId: "golden_eggs",
        rescueTitle: "🥚 쌍둥이 황금알 구출 성공!!",
        rescueSub: "두 개의 감옥을 모두 깨뜨렸어요! 이제 마지막 케이크 대왕만 남았다!",
        shots: 9,
        star3Remain: 3,
        cages: [
          { id: "cage_4a", targetType: "egg", targetId: "egg_a", label: "황금알!", hp: 4, x: 295, y: 162, radius: 40 },
          { id: "cage_4b", targetType: "egg", targetId: "egg_b", label: "황금알!", hp: 4, x: 665, y: 162, radius: 40 },
        ],
        gimmicks: [
          { type: "candy_tnt", x: 420, y: 230 },
          { type: "candy_tnt", x: 540, y: 230 },
          { type: "cookie_block", x: 295, y: 255, hp: 2 },
          { type: "cookie_block", x: 665, y: 255, hp: 2 },
        ],
        enemies: [
          { type: "boss", art: "donut_king", name: "푸딩 도넛 대왕", hp: 5, cd: 2, startCd: 2, action: "heal_cage", x: 480, y: 162, radius: 42 },
          { type: "mob", art: "jelly", name: "별빛 젤리", hp: 2, cd: 2, startCd: 1, action: "steal_shot", x: 480, y: 292, radius: 26 },
        ],
      },
      {
        id: 5,
        name: "5탄 · FINAL 왕관 황금알 구출!",
        arenaKey: "cloud",
        teamIds: ["kkoryong", "gwiryeong", "naryong", "ttungryong"],
        rescueId: "crown_egg",
        rescueTitle: "👑 전설의 왕관 황금알 구출 대성공!!",
        rescueSub: "꼬룡이 4형제가 모든 동생과 황금알을 무사히 구해냈어요!! 🎉",
        shots: 10,
        star3Remain: 3,
        cages: [
          { id: "cage_5", targetType: "crown_egg", targetId: "crown_egg", label: "왕관 황금알!", hp: 7, x: 480, y: 146, radius: 46 },
        ],
        gimmicks: [
          { type: "candy_tnt", x: 345, y: 242 },
          { type: "candy_tnt", x: 615, y: 242 },
          { type: "cookie_block", x: 480, y: 274, hp: 2 },
          { type: "bumper", x: 210, y: 280 },
          { type: "bumper", x: 750, y: 280 },
        ],
        enemies: [
          { type: "boss", art: "cake_toy", name: "케이크 로봇 대왕", hp: 6, cd: 2, startCd: 2, action: "heal_cage", x: 480, y: 215, radius: 44 },
          { type: "mob", art: "jelly", name: "크림 젤리", hp: 2, cd: 2, startCd: 1, action: "steal_shot", x: 265, y: 175, radius: 27 },
          { type: "mob", art: "jelly", name: "크림 젤리", hp: 2, cd: 2, startCd: 2, action: "steal_shot", x: 695, y: 175, radius: 27 },
        ],
      },
    ],
  };
})();
