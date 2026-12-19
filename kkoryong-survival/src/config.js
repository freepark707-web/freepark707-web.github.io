(() => {
  "use strict";

  // ===== 꼬룡이 서바이벌! (Duck Survival SEA × 브롤스타즈 × 탕탕특공대 스타일 3D 세로 서바이벌 슈터!) =====
  window.SURV_CONFIG = {
    storageKey: "kkoryong_survival_v1",

    world: {
      size: 2000,
      playerSpeed: 4.5,
      dashSpeed: 13.5,
      dashDuration: 0.24,
      dashCost: 38,
      energyRegen: 22,
      pickupRadius: 115,
    },

    // ===== 꼬룡이 4형제 (Rule 16 공식 4원소 성격 + Rule 17 오리지널 마스터 PNG 100% 보존!) =====
    heroes: [
      {
        id: "kkoryong",
        name: "꼬룡이",
        icon: "🔥",
        weaponName: "네온 화염방사기",
        imagePath: "assets/kkoryong/kkoryong.png",
        color: "#4ade80",
        beamColor: "#86efac",
        beamCore: "#fef08a",
        maxHp: 4800,
        speed: 4.6,
        weaponType: "flamethrower",
        desc: "장난꾸러기 활짝 웃음! 전방 부채꼴 네온 화염방사로 몰려오는 좀비 오리 떼를 통째로 녹여버려요!",
      },
      {
        id: "gwiryeong",
        name: "귀룡이",
        icon: "💧",
        weaponName: "크리스탈 5연발 샷건",
        imagePath: "assets/kkoryong/gwiryeong.png",
        color: "#38bdf8",
        beamColor: "#7dd3fc",
        beamCore: "#ffffff",
        maxHp: 4400,
        speed: 5.0,
        weaponType: "shotgun",
        desc: "예쁜 척 윙크~😉 반짝이는 5갈래 크리스탈 샷건으로 적을 얼려 느리게 만들며 일망타진!",
      },
      {
        id: "naryong",
        name: "나룡이",
        icon: "🌿",
        weaponName: "꾸벅 번개 파동포",
        imagePath: "assets/kkoryong/naryong.png",
        color: "#facc15",
        beamColor: "#fde047",
        beamCore: "#bbf7d0",
        maxHp: 5600,
        speed: 4.1,
        weaponType: "lightning",
        desc: "느릿느릿 성실파! 압도적 체력 + 자동으로 주변 적에게 벼락이 떨어지는 전방위 학살!",
      },
      {
        id: "ttungryong",
        name: "뚱룡이",
        icon: "🍩",
        weaponName: "자이언트 도넛 바주카",
        imagePath: "assets/kkoryong/ttungryong.png",
        color: "#f472b6",
        beamColor: "#fbcfe8",
        beamCore: "#fde047",
        maxHp: 5400,
        speed: 4.3,
        weaponType: "bazooka",
        desc: "우물우물 먹보! 초대형 도넛 로켓을 쏴서 착탄 지점 적 무리를 한 방에 광역 폭파!",
      },
    ],

    // ===== 로그라이크 레벨업 3택1 스킬 풀 =====
    skills: [
      { id: "main_up", icon: "🔥", name: "주무기 화력 강화", desc: "주무기 데미지 +35% & 사거리·폭 확대!", maxLv: 6 },
      { id: "scatter", icon: "🔫", name: "자동 3갈래 산탄", desc: "가장 가까운 적에게 3발 산탄 자동 발사!", maxLv: 5 },
      { id: "orbit", icon: "🛡️", name: "회전 플라즈마 오브", desc: "꼬룡이 주변을 돌며 닿는 적을 갈아버려요!", maxLv: 5 },
      { id: "nova", icon: "⚡", name: "연쇄 벼락 폭풍", desc: "주기적으로 주변 적 무리에 번개 연쇄 타격!", maxLv: 5 },
      { id: "missile", icon: "🚀", name: "유도 도넛 미사일", desc: "적 무리를 추적해 광역 폭발하는 유도탄!", maxLv: 5 },
      { id: "heal", icon: "➕", name: "긴급 회복 & 체력↑", desc: "즉시 체력 40% 회복 + 최대 체력 +600!", maxLv: 6 },
      { id: "haste", icon: "💨", name: "질주 부츠", desc: "이동속도 +12% & 대시 에너지 충전 +25%!", maxLv: 5 },
    ],

    // ===== 웨이브 구성 (3분 서바이벌 + 60초·120초·180초 거대 보스 출격!) =====
    waves: [
      { wave: 1, startSec: 0, title: "WAVE 1 · 좀비 오리 떼 습격!", spawnInterval: 0.72, hpMult: 1.0, spdMult: 1.0, maxAlive: 26 },
      { wave: 2, startSec: 35, title: "WAVE 2 · 눈보라 돌진 군단!", spawnInterval: 0.52, hpMult: 1.45, spdMult: 1.12, maxAlive: 36 },
      { wave: 3, startSec: 70, title: "⚠️ BOSS WAVE · 프로스트 예티 등장!!", spawnInterval: 0.58, hpMult: 1.85, spdMult: 1.18, maxAlive: 40, spawnBoss: true },
      { wave: 4, startSec: 115, title: "WAVE 4 · 끝없는 겨울 군단!", spawnInterval: 0.4, hpMult: 2.4, spdMult: 1.25, maxAlive: 50 },
      { wave: 5, startSec: 155, title: "👑 FINAL BOSS · 아이스 킹 총공격!!", spawnInterval: 0.44, hpMult: 3.0, spdMult: 1.3, maxAlive: 55, spawnBoss: true },
    ],
  };
})();
