(() => {
  "use strict";

  // ===== 꼬룡이 5종 마스터 데이터 (추후 imagePath에 AI 이미지만 넣으면 자동 교체!) =====
  // 필드 규격: { id, name, type, baseHp, baseAtk, skills[2], evolveTo, evolveLevel, imagePath, placeholderColor, desc }
  const KKORYONG_LIST = [
    {
      id: "fire_baby",
      dexNo: 1,
      name: "꼬마불룡",
      type: "fire",
      baseHp: 64,
      baseAtk: 16,
      skills: [
        { id: "tackle", name: "몸통박치기", type: "normal", power: 1.0, cooldown: 0, desc: "안정적인 일반 공격" },
        { id: "ember", name: "불꽃 숨결", type: "fire", power: 1.35, cooldown: 1, desc: "풀 속성에 1.5배 강한 불꽃!" },
      ],
      evolveTo: "fire_king",
      evolveLevel: 7,
      imagePath: "assets/kkoryong/fire_baby.png",
      placeholderColor: "#f97316",
      desc: "작지만 뜨거운 불씨를 품은 모험의 첫 파트너 꼬룡이.",
    },
    {
      id: "grass_baby",
      dexNo: 2,
      name: "새싹꼬룡",
      type: "grass",
      baseHp: 56,
      baseAtk: 13,
      skills: [
        { id: "tail_slap", name: "꼬리치기", type: "normal", power: 1.0, cooldown: 0, desc: "재빠른 일반 공격" },
        { id: "leaf_whip", name: "덩굴 채찍", type: "grass", power: 1.35, cooldown: 1, desc: "물 속성에 1.5배 강한 풀 공격!" },
      ],
      evolveTo: "grass_king",
      evolveLevel: 8,
      imagePath: "assets/kkoryong/grass_baby.png",
      placeholderColor: "#22c55e",
      desc: "머리 위 새싹이 흔들리는 생기발랄한 초원의 꼬룡이.",
    },
    {
      id: "water_baby",
      dexNo: 3,
      name: "물방울꼬룡",
      type: "water",
      baseHp: 68,
      baseAtk: 15,
      skills: [
        { id: "headbutt", name: "박치기", type: "normal", power: 1.0, cooldown: 0, desc: "단단한 일반 공격" },
        { id: "water_jet", name: "물대포 팡!", type: "water", power: 1.35, cooldown: 1, desc: "불 속성에 1.5배 강한 물줄기!" },
      ],
      evolveTo: null,
      evolveLevel: null,
      imagePath: "assets/kkoryong/water_baby.png",
      placeholderColor: "#3b82f6",
      desc: "시원한 물방울을 쏘아 불을 단숨에 잠재우는 영리한 꼬룡이.",
    },
    {
      id: "fire_king",
      dexNo: 4,
      name: "화염꼬룡",
      type: "fire",
      baseHp: 96,
      baseAtk: 24,
      skills: [
        { id: "claw_slash", name: "용의 발톱", type: "normal", power: 1.05, cooldown: 0, desc: "날카로운 일반 강타" },
        { id: "blaze_nova", name: "화염 폭풍", type: "fire", power: 1.45, cooldown: 1, desc: "대지를 태우는 진화 불꽃 스킬!" },
      ],
      evolveTo: null,
      evolveLevel: null,
      imagePath: "assets/kkoryong/fire_king.png",
      placeholderColor: "#dc2626",
      desc: "꼬마불룡이 레벨 7에 각성한 진화형! 압도적인 화력을 자랑한다.",
    },
    {
      id: "grass_king",
      dexNo: 5,
      name: "숲수호꼬룡",
      type: "grass",
      baseHp: 94,
      baseAtk: 22,
      skills: [
        { id: "heavy_slam", name: "대지 울림", type: "normal", power: 1.05, cooldown: 0, desc: "묵직한 일반 강타" },
        { id: "solar_leaf", name: "태양 잎날", type: "grass", power: 1.45, cooldown: 1, desc: "숲의 힘을 모은 강력한 풀 스킬!" },
      ],
      evolveTo: null,
      evolveLevel: null,
      imagePath: "assets/kkoryong/grass_king.png",
      placeholderColor: "#15803d",
      desc: "새싹꼬룡이 레벨 8에 진화한 숲의 수호자. 높은 체력으로 버틴다.",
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
