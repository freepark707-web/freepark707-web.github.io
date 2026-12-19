(() => {
  "use strict";

  // ===== 꼬룡이 서바이벌! V3 — 상용 디테일 마스터판 =====
  // 실물 건물 엄폐 + 4종 적 군단(돌진/원거리/황금오리) + 보스 패턴 + 무기 각성 진화 + 4형제 합동 궁극기 + 영구 골드 성장!
  window.SURV_CONFIG = {
    storageKey: "kkoryong_survival_v3",

    world: {
      playerSpeed: 4.6,
      dashSpeed: 13.8,
      dashDuration: 0.24,
      dashCost: 35,
      ultCost: 100,
      energyRegen: 16,
      pickupRadius: 118,
    },

    // ===== 🗺️ 지역 스테이지 (하노이 골드마크시티 겨울 야경 기본! + 눈밭 마을 선택!) =====
    stages: [
      {
        id: "goldmark",
        name: "하노이 골드마크시티",
        shortName: "🏙️ 하노이 골드마크",
        icon: "🏙️",
        arenaImg: "assets/art/goldmark_hanoi_arena.jpg",
        hasSnow: false,
        startBanner: "🏙️ 하노이 골드마크시티 출격! 사파이어·루비 광장을 사수하라!",
        desc: "눈 없는 서늘한 하노이 겨울밤! 40층 루비·사파이어 아파트 단지와 사파이어 모자이크 광장!",
      },
      {
        id: "snow",
        name: "눈밭 마을",
        shortName: "❄️ 눈밭 마을",
        icon: "❄️",
        arenaImg: "assets/art/snow_village_arena.jpg",
        hasSnow: true,
        startBanner: "❄️ 눈밭 마을 출격! 통나무 오두막을 엄폐물 삼아 생존하라!",
        desc: "함박눈이 쏟아지는 보름달 겨울 눈밭 마을과 통나무 오두막!",
      },
    ],

    // ===== 꼬룡이 4형제 (Rule 16 공식 4원소 성격 + Rule 17 오리지널 마스터 PNG 100% 보존!) =====
    heroes: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        icon: "🔥",
        weaponName: "네온 화염방사기",
        evolvedName: "🔥 인페르노 쌍방향 플라즈마",
        imagePath: "assets/kkoryong/kkoryong.png",
        backImagePath: "assets/kkoryong/kkoryong_back.png",
        sideImagePath: "assets/kkoryong/kkoryong_side.png",
        color: "#4ade80",
        maxHp: 4800,
        speed: 4.6,
        weaponType: "flamethrower",
        desc: "장난꾸러기 활짝 웃음! 전방 네온 화염방사로 오리 군단을 녹여요! (Lv.5 각성: 전·후방 쌍방향 인페르노!)",
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        icon: "💧",
        weaponName: "크리스탈 5연발 샷건",
        evolvedName: "💎 360° 크리스탈 노바 샷건",
        imagePath: "assets/kkoryong/gwiryeong.png",
        backImagePath: "assets/kkoryong/gwiryeong_back.png",
        sideImagePath: "assets/kkoryong/gwiryeong_side.png",
        color: "#38bdf8",
        maxHp: 4400,
        speed: 5.0,
        weaponType: "shotgun",
        desc: "예쁜 척 윙크~😉 5갈래 크리스탈 샷건으로 적을 얼려 느리게! (Lv.5 각성: 사방 관통 아이스 노바!)",
      },
      {
        id: "naryong",
        name: "나룡이",
        icon: "🌿",
        weaponName: "꾸벅 번개 파동포",
        evolvedName: "⚡ 천둥 구름 뇌격 폭풍",
        imagePath: "assets/kkoryong/naryong.png",
        backImagePath: "assets/kkoryong/naryong_back.png",
        sideImagePath: "assets/kkoryong/naryong_side.png",
        color: "#facc15",
        maxHp: 5600,
        speed: 4.2,
        weaponType: "lightning",
        desc: "느릿느릿 성실파! 높은 체력 + 자동 연쇄 벼락! (Lv.5 각성: 화면 전체 초강력 뇌격 폭풍!)",
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        icon: "🍩",
        weaponName: "자이언트 도넛 바주카",
        evolvedName: "🍩 메가 초코 핵도넛 포",
        imagePath: "assets/kkoryong/ttungryong.png",
        backImagePath: "assets/kkoryong/ttungryong_back.png",
        sideImagePath: "assets/kkoryong/ttungryong_side.png",
        color: "#f472b6",
        maxHp: 5400,
        speed: 4.3,
        weaponType: "bazooka",
        desc: "우물우물 먹보! 착탄 광역 폭발 도넛 로켓! (Lv.5 각성: 초대형 쌍발 핵도넛 바주카!)",
      },
    ],

    // ===== 영구 골드 성장 (로비 & 결과창 아모리!) =====
    permUpgrades: [
      { id: "atk", icon: "⚔️", name: "공격력", desc: "모든 피해 +12%", baseCost: 80, stepCost: 70, maxLv: 10 },
      { id: "hp", icon: "❤️", name: "최대 체력", desc: "시작 체력 +500", baseCost: 70, stepCost: 65, maxLv: 10 },
      { id: "crit", icon: "💥", name: "치명타", desc: "치명타 확률 +4%", baseCost: 90, stepCost: 75, maxLv: 8 },
      { id: "magnet", icon: "🧲", name: "자석 범위", desc: "보석 흡입 +25px", baseCost: 75, stepCost: 65, maxLv: 8 },
    ],

    // ===== 전투 중 레벨업 3택1 로그라이크 스킬 =====
    skills: [
      { id: "main_up", icon: "🔥", name: "주무기 화력 강화", desc: "공격력 +35% & 범위↑ (Lv.5 초월 각성!!)", maxLv: 5 },
      { id: "scatter", icon: "🔫", name: "자동 3갈래 산탄", desc: "가장 가까운 적에게 3발 산탄 자동 연사!", maxLv: 5 },
      { id: "orbit", icon: "🛡️", name: "회전 플라즈마 오브", desc: "꼬룡이 주위를 고속 회전하며 적을 분쇄!", maxLv: 5 },
      { id: "nova", icon: "⚡", name: "연쇄 벼락 폭풍", desc: "주기적으로 주변 적 무리에 벼락 연쇄 타격!", maxLv: 5 },
      { id: "missile", icon: "🚀", name: "유도 도넛 미사일", desc: "적 무리를 추적해 광역 폭발하는 유도탄!", maxLv: 5 },
      { id: "heal", icon: "➕", name: "긴급 회복 & 체력↑", desc: "즉시 체력 40% 회복 + 최대 체력 +700!", maxLv: 6 },
      { id: "haste", icon: "💨", name: "질주 부츠", desc: "이동속도 +12% & 에너지 충전 +25%!", maxLv: 5 },
    ],

    // ===== 5단계 서바이벌 웨이브 (돌진 오리 / 저격 오리 / 황금 오리 / 프로스트 예티 보스!) =====
    waves: [
      { wave: 1, startSec: 0, title: "WAVE 1 · 좀비 오리 떼 습격!", spawnInterval: 0.72, hpMult: 1.0, spdMult: 1.0, maxAlive: 26, dashChance: 0.08, sniperChance: 0.05 },
      { wave: 2, startSec: 32, title: "WAVE 2 · 돌진 오리 & 눈덩이 저격수 출현!", spawnInterval: 0.54, hpMult: 1.4, spdMult: 1.1, maxAlive: 34, dashChance: 0.22, sniperChance: 0.18 },
      { wave: 3, startSec: 68, title: "⚠️ BOSS WAVE · 프로스트 예티 킹 출격!!", spawnInterval: 0.62, hpMult: 1.8, spdMult: 1.16, maxAlive: 38, dashChance: 0.25, sniperChance: 0.2, spawnBoss: true, bossName: "👑 프로스트 예티 킹" },
      { wave: 4, startSec: 112, title: "WAVE 4 · 끝없는 겨울 대군단!", spawnInterval: 0.42, hpMult: 2.35, spdMult: 1.24, maxAlive: 48, dashChance: 0.3, sniperChance: 0.24 },
      { wave: 5, startSec: 155, title: "👑 FINAL BOSS · 아이스 엠퍼러 총공격!!", spawnInterval: 0.46, hpMult: 2.95, spdMult: 1.3, maxAlive: 52, dashChance: 0.32, sniperChance: 0.26, spawnBoss: true, bossName: "👑 아이스 엠퍼러 예티" },
    ],
  };
})();
