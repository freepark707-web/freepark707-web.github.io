(() => {
  "use strict";

  // ===== 오리지널 꼬룡이 4형제 + 각성 진화체 (총 5종 마스터 데이터) =====
  // 공식 원본 PNG 자산 100% 보존: assets/kkoryong/{kkoryong,naryong,gwiryeong,ttungryong}.png
  const KKORYONG_LIST = [
    {
      id: "kkoryong",
      dexNo: 1,
      name: "꼬룡이",
      type: "fire",
      baseHp: 66,
      baseAtk: 16,
      skills: [
        { id: "prank_tackle", name: "장난 박치기", type: "normal", power: 1.0, cooldown: 0, desc: "활짝 웃으며 달려드는 일반 공격" },
        { id: "happy_flame", name: "활짝 불꽃숨결", type: "fire", power: 1.38, cooldown: 1, desc: "풀 속성에 1.5배! 뜨거운 불꽃 공격" },
      ],
      evolveTo: "kkoryong_king",
      evolveLevel: 7,
      isAwakened: false,
      imagePath: "assets/kkoryong/kkoryong.png",
      placeholderColor: "#22c55e",
      desc: "장난꾸러기이며 항상 입을 크게 벌려 밝게 활짝 웃으며 장난치는 첫 파트너!",
    },
    {
      id: "naryong",
      dexNo: 2,
      name: "나룡이",
      type: "grass",
      baseHp: 58,
      baseAtk: 13,
      skills: [
        { id: "sloth_bonk", name: "느릿느릿 박치기", type: "normal", power: 1.0, cooldown: 0, desc: "나무늘보처럼 느리지만 묵직한 한 방" },
        { id: "sleepy_leaf", name: "꾸벅꾸벅 숲바람", type: "grass", power: 1.38, cooldown: 1, desc: "물 속성에 1.5배! 졸면서도 끝까지 날리는 풀바람" },
      ],
      evolveTo: null,
      evolveLevel: null,
      isAwakened: false,
      imagePath: "assets/kkoryong/naryong.png",
      placeholderColor: "#eab308",
      desc: "수면모자를 쓰고 나무늘보처럼 느릿느릿~! 졸면서도 할 일은 성실히 해낸다.",
    },
    {
      id: "gwiryeong",
      dexNo: 3,
      name: "귀룡이",
      type: "water",
      baseHp: 68,
      baseAtk: 15,
      skills: [
        { id: "mirror_flash", name: "손거울 반사", type: "normal", power: 1.0, cooldown: 0, desc: "거울빛을 반사해 눈부시게 공격" },
        { id: "wink_hydro", name: "윙크 물대포", type: "water", power: 1.38, cooldown: 1, desc: "불 속성에 1.5배! 예쁜 척 윙크하며 쏘는 물대포" },
      ],
      evolveTo: null,
      evolveLevel: null,
      isAwakened: false,
      imagePath: "assets/kkoryong/gwiryeong.png",
      placeholderColor: "#38bdf8",
      desc: "외모에 신경을 엄청 쓰고 손거울을 보며 예쁜 척 윙크하는 매력쟁이!",
    },
    {
      id: "ttungryong",
      dexNo: 4,
      name: "뚱룡이",
      type: "fire",
      baseHp: 78,
      baseAtk: 17,
      skills: [
        { id: "donut_roll", name: "도넛 냠냠 돌진", type: "normal", power: 1.05, cooldown: 0, desc: "도넛을 우물거리며 통통 구르는 돌진" },
        { id: "snack_blaze", name: "우물우물 불꽃빵", type: "fire", power: 1.40, cooldown: 1, desc: "풀 속성에 1.5배! 갓 구운 뜨거운 불꽃 도넛" },
      ],
      evolveTo: null,
      evolveLevel: null,
      isAwakened: false,
      imagePath: "assets/kkoryong/ttungryong.png",
      placeholderColor: "#f472b6",
      desc: "놀든 쉬든 끊임없이 도넛·초콜릿·사탕을 입에 가득 넣고 우물우물 먹는 먹보!",
    },
    {
      id: "kkoryong_king",
      dexNo: 5,
      name: "각성 황금꼬룡이",
      type: "fire",
      baseHp: 102,
      baseAtk: 25,
      skills: [
        { id: "royal_claw", name: "황금 용의 발톱", type: "normal", power: 1.10, cooldown: 0, desc: "왕관의 기운을 담은 날카로운 강타" },
        { id: "dragon_nova", name: "황금 불꽃 폭풍", type: "fire", power: 1.50, cooldown: 1, desc: "Lv.7 각성 필살기! 풀 속성에 1.5배 초강력 화염" },
      ],
      evolveTo: null,
      evolveLevel: null,
      isAwakened: true,
      imagePath: "assets/kkoryong/kkoryong.png",
      placeholderColor: "#f59e0b",
      desc: "꼬룡이가 레벨 7에 황금 왕관의 힘으로 각성한 전설의 진화 형태!",
    },
  ];

  const byId = {};
  KKORYONG_LIST.forEach((k) => {
    byId[k.id] = k;
  });

  window.KKORYONGS = {
    list: KKORYONG_LIST,
    byId,
    get: (id) => byId[id] || KKORYONG_LIST[0],
  };
})();
