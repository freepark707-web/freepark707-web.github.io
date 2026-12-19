(() => {
  "use strict";

  // ===== 꼬룡이 구출 대작전! — 3대 명작 벤치마킹 마스터판 (V6) =====
  // 🐦 앵그리버드(감옥 구출 + 구조물 파괴 + 공중 탭 스킬)
  // ⭐ 브롤스타즈(슈퍼 링 궁극기 + 콤보 히트스톱 + 3탭 별 상자)
  // 🍪 쿠키런 킹덤/로얄매치(구출할수록 완성되는 꼬룡이 4형제 아지트 파티룸!)
  window.STRIKE_CONFIG = {
    storageKey: "kkoryong_rescue_master_v6",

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
      maxPullRadius: 145,
      minPullToFire: 16,
      launchSpeedScale: 0.155,
      maxLaunchSpeed: 21.8,
      dampingPerFrame: 0.986,
      stopSpeedThreshold: 0.46,
      maxTurnMs: 4400,
      maxEnemyTurnMs: 1450,
      tntRadius: 170,
      bumperBoost: 1.54,
      superMax: 100,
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

    // ===== 꼬룡이 4형제 (Rule 16 공식 4원소 성격 + Rule 17 오리지널 마스터 PNG 100% 보존!) =====
    heroes: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        icon: "🔥",
        imagePath: "assets/kkoryong/kkoryong.png",
        ringHex: 0xf97316,
        radius: 28,
        cageDmg: 2,
        enemyDmg: 2,
        airSkillName: "🔥 화염 로켓 돌진!",
        trait: "날아갈 때 탭 👉 🔥화염 초고속 관통!",
        rescueLine: "하하하! 나만 믿어! 동생들 다 구해줄게!",
        agitLine: "하하하! 아지트 진짜 신난다! 😆",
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
        airSkillName: "💧 3갈래 물방울 분신!",
        trait: "날아갈 때 탭 👉 💧물방울 3발 발사!",
        rescueLine: "고마워 꼬룡아! 내 머리 빗고 같이 싸울게~ 😉",
        agitLine: "어때, 거울 보니까 나 오늘도 예쁘지? 윙크~ 😉",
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
        airSkillName: "🌿 꾸벅 중력 충격파!",
        trait: "날아갈 때 탭 👉 🌿그 자리 쿵! 광역 폭발!",
        rescueLine: "으음... 느릿느릿... 구해줘서 고마워... 💤",
        agitLine: "꾸벅... 책 한 쪽만 더 읽고 잘래... 💤",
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
        airSkillName: "🍩 자이언트 도넛 팡!",
        trait: "날아갈 때 탭 👉 🍩거대화 + 4방향 도넛 폭발!",
        rescueLine: "우물우물~ 배고팠어!! 도넛이랑 형들 다 지키자! 🍩",
        agitLine: "우물우물~ 초콜릿이랑 도넛 최고야!! 🍩",
      },
    ],

    // ===== 🏠 쿠키런 킹덤/로얄매치식 꼬룡이 4형제 아지트 꾸미기 아이템 =====
    agitDecorations: [
      { id: "mirror_vanity", stageId: 1, icon: "🪞", name: "반짝 거울 화장대", owner: "귀룡이", desc: "귀룡이가 매일 머리 빗으며 윙크하는 예쁜 화장대!" },
      { id: "cloud_hammock", stageId: 2, icon: "📚", name: "구름 해먹 & 동화책장", owner: "나룡이", desc: "나룡이가 꾸벅꾸벅 졸며 성실히 독서하는 푹신한 해먹!" },
      { id: "donut_fountain", stageId: 3, icon: "🍩", name: "초대형 도넛 분수", owner: "뚱룡이", desc: "달콤한 초코 도넛과 사탕이 끝없이 나오는 먹보 분수!" },
      { id: "rainbow_cake", stageId: 4, icon: "🎂", name: "무지개 파티 케이크 무대", owner: "4형제", desc: "4형제가 신나게 춤추며 노래하는 128BPM 파티 무대!" },
      { id: "golden_crown", stageId: 5, icon: "👑", name: "황금 왕관 트로피 & 불꽃놀이", owner: "완전체", desc: "도넛킹과 케이크 대왕을 무찌른 전설의 황금 왕관!" },
    ],

    // ===== ⭐ 브롤스타즈식 3탭 별 상자 등급 =====
    chestTiers: [
      { id: "rare", name: "희귀 상자", color: "#38bdf8", bonusStars: 1 },
      { id: "epic", name: "영웅 상자", color: "#a855f7", bonusStars: 2 },
      { id: "legend", name: "전설 상자!!", color: "#f59e0b", bonusStars: 3 },
    ],

    launchSpot: { x: 480, y: 396 },

    // ===== 5스테이지 구출 대작전 (1탄부터 구조물 퍼즐 + 범퍼 + TNT + 공중 탭 스킬 손맛!) =====
    stages: [
      {
        id: 1,
        name: "1탄 · 귀룡이를 구출하라!",
        arenaKey: "meadow",
        teamIds: ["kkoryong"],
        rescueId: "gwiryeong",
        decorId: "mirror_vanity",
        rescueTitle: "💙 귀룡이 구출 성공!!",
        rescueSub: "귀룡이가 팀에 합류! 아지트에 🪞반짝 거울 화장대가 생겼어요!",
        shots: 6,
        star3Remain: 2,
        cages: [
          { id: "cage_1", targetType: "hero", targetId: "gwiryeong", label: "살려줘~!", hp: 5, x: 480, y: 152, radius: 42 },
        ],
        gimmicks: [
          // 정면 쿠키 방어벽 2개 + 측면 TNT + 무지개 범퍼 -> 벽 반사나 화염 돌진으로 뚫는 짜릿한 맛!
          { type: "cookie_block", x: 444, y: 236, hp: 2 },
          { type: "cookie_block", x: 516, y: 236, hp: 2 },
          { type: "candy_tnt", x: 604, y: 214 },
          { type: "bumper", x: 348, y: 268 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "말랑 젤리", hp: 2, cd: 2, startCd: 2, action: "heal_cage", x: 280, y: 184, radius: 27 },
          { type: "mob", art: "jelly", name: "장난 젤리", hp: 2, cd: 2, startCd: 1, action: "steal_shot", x: 690, y: 184, radius: 27 },
        ],
      },
      {
        id: 2,
        name: "2탄 · 쿠키 성벽 속 나룡이!",
        arenaKey: "meadow",
        teamIds: ["kkoryong", "gwiryeong"],
        rescueId: "naryong",
        decorId: "cloud_hammock",
        rescueTitle: "💛 나룡이 구출 성공!!",
        rescueSub: "나룡이가 팀에 합류! 아지트에 📚구름 해먹 & 동화책장이 생겼어요!",
        shots: 7,
        star3Remain: 2,
        cages: [
          { id: "cage_2", targetType: "hero", targetId: "naryong", label: "졸려... 꺼내줘!", hp: 5, x: 480, y: 150, radius: 43 },
        ],
        gimmicks: [
          { type: "cookie_block", x: 396, y: 234, hp: 2 },
          { type: "cookie_block", x: 480, y: 234, hp: 2 },
          { type: "cookie_block", x: 564, y: 234, hp: 2 },
          { type: "candy_tnt", x: 314, y: 244 },
          { type: "bumper", x: 650, y: 278 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "수비 젤리", hp: 3, cd: 2, startCd: 1, action: "heal_cage", x: 244, y: 170, radius: 28 },
          { type: "mob", art: "jelly", name: "방해 젤리", hp: 3, cd: 2, startCd: 2, action: "steal_shot", x: 716, y: 170, radius: 28 },
        ],
      },
      {
        id: 3,
        name: "3탄 · 구름 성에 갇힌 뚱룡이!",
        arenaKey: "cloud",
        teamIds: ["kkoryong", "gwiryeong", "naryong"],
        rescueId: "ttungryong",
        decorId: "donut_fountain",
        rescueTitle: "🩷 뚱룡이 구출! 4형제 완전체!!",
        rescueSub: "4형제가 모두 모였어요! 아지트에 🍩초대형 도넛 분수가 생겼어요!",
        shots: 8,
        star3Remain: 2,
        cages: [
          { id: "cage_3", targetType: "hero", targetId: "ttungryong", label: "도넛 먹고파~!", hp: 6, x: 480, y: 148, radius: 44 },
        ],
        gimmicks: [
          { type: "bumper", x: 342, y: 292 },
          { type: "bumper", x: 618, y: 292 },
          { type: "cookie_block", x: 432, y: 224, hp: 2 },
          { type: "cookie_block", x: 528, y: 224, hp: 2 },
          { type: "candy_tnt", x: 480, y: 286 },
        ],
        enemies: [
          { type: "mob", art: "jelly", name: "구름 젤리", hp: 3, cd: 2, startCd: 1, action: "heal_cage", x: 256, y: 172, radius: 28 },
          { type: "mob", art: "jelly", name: "구름 젤리", hp: 3, cd: 2, startCd: 2, action: "steal_shot", x: 704, y: 172, radius: 28 },
        ],
      },
      {
        id: 4,
        name: "4탄 · 도넛킹과 황금알 2개!",
        arenaKey: "cloud",
        teamIds: ["kkoryong", "gwiryeong", "naryong", "ttungryong"],
        rescueId: "golden_eggs",
        decorId: "rainbow_cake",
        rescueTitle: "🥚 황금 꼬룡알 구출 성공!!",
        rescueSub: "도넛킹 격파! 아지트에 🎂무지개 파티 케이크 무대가 생겼어요!",
        shots: 9,
        star3Remain: 2,
        cages: [
          { id: "cage_4a", targetType: "egg", label: "황금알!", hp: 4, x: 300, y: 152, radius: 38 },
          { id: "cage_4b", targetType: "egg", label: "황금알!", hp: 4, x: 660, y: 152, radius: 38 },
        ],
        gimmicks: [
          { type: "candy_tnt", x: 300, y: 244 },
          { type: "candy_tnt", x: 660, y: 244 },
          { type: "bumper", x: 480, y: 294 },
        ],
        enemies: [
          { type: "boss", art: "donut_king", name: "도넛킹", hp: 7, cd: 2, startCd: 1, action: "heal_cage", x: 480, y: 172, radius: 42, hasWeakpoint: true },
        ],
      },
      {
        id: 5,
        name: "5탄 · 최종전! 왕관 황금알 구출!",
        arenaKey: "cloud",
        teamIds: ["kkoryong", "gwiryeong", "naryong", "ttungryong"],
        rescueId: "crown_egg",
        decorId: "golden_crown",
        rescueTitle: "👑 왕관 황금알 구출! 전설의 영웅!!",
        rescueSub: "4형제 아지트가 100% 완성됐어요! 🏠아지트에서 파티를 열어보세요!",
        shots: 10,
        star3Remain: 2,
        cages: [
          { id: "cage_5", targetType: "crown_egg", label: "왕관알!", hp: 7, x: 480, y: 136, radius: 45 },
        ],
        gimmicks: [
          { type: "cookie_block", x: 398, y: 214, hp: 2 },
          { type: "cookie_block", x: 562, y: 214, hp: 2 },
          { type: "candy_tnt", x: 266, y: 234 },
          { type: "candy_tnt", x: 694, y: 234 },
          { type: "bumper", x: 354, y: 314 },
          { type: "bumper", x: 606, y: 314 },
        ],
        enemies: [
          { type: "boss", art: "cake_toy", name: "장난감 케이크 대왕", hp: 9, cd: 2, startCd: 1, action: "steal_shot", x: 480, y: 238, radius: 44, hasWeakpoint: true },
          { type: "mob", art: "jelly", name: "수리 젤리", hp: 3, cd: 2, startCd: 2, action: "heal_cage", x: 224, y: 152, radius: 26 },
          { type: "mob", art: "jelly", name: "수리 젤리", hp: 3, cd: 2, startCd: 2, action: "heal_cage", x: 736, y: 152, radius: 26 },
        ],
      },
    ],
  };
})();
