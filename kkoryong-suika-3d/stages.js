(() => {
  "use strict";

  // 10 Thematic Worlds x 10 Stages = 100 Progressive Adventure Stages (Sawtooth Difficulty Curve!)
  const WORLDS = [
    {
      id: 1, icon: "🍒",
      name: { ko: "체리 정원", vi: "Vườn Anh Đào" },
      theme: { bg: "linear-gradient(180deg, #38bdf8 0%, #bae6fd 34%, #fef3c7 68%, #fb923c 100%)", floor: 0xb45309, table: 0xe6a562, glass: 0xe0f2fe, rim: 0xf59e0b },
    },
    {
      id: 2, icon: "🔵",
      name: { ko: "핀볼 숲", vi: "Rừng Pinball" },
      theme: { bg: "linear-gradient(180deg, #34d399 0%, #a7f3d0 38%, #fef9c3 72%, #84cc16 100%)", floor: 0x15803d, table: 0x65a30d, glass: 0xd1fae5, rim: 0x10b981 },
    },
    {
      id: 3, icon: "🧊",
      name: { ko: "빙하 계곡", vi: "Thung Lũng Băng" },
      theme: { bg: "linear-gradient(180deg, #0284c7 0%, #7dd3fc 38%, #e0f2fe 74%, #93c5fd 100%)", floor: 0x0369a1, table: 0x38bdf8, glass: 0xbae6fd, rim: 0x0ea5e9 },
    },
    {
      id: 4, icon: "📐",
      name: { ko: "도넛 슬로프", vi: "Dốc Bánh Donut" },
      theme: { bg: "linear-gradient(180deg, #f472b6 0%, #fbcfe8 38%, #fef3c7 74%, #f59e0b 100%)", floor: 0xbe185d, table: 0xf9a8d4, glass: 0xfce7f3, rim: 0xec4899 },
    },
    {
      id: 5, icon: "🟩",
      name: { ko: "트램펄린 서커스", vi: "Rạp Xiếc Bạt Nhún" },
      theme: { bg: "linear-gradient(180deg, #a855f7 0%, #e9d5ff 36%, #fef08a 72%, #fb923c 100%)", floor: 0x7e22ce, table: 0xc084fc, glass: 0xf3e8ff, rim: 0xa855f7 },
    },
    {
      id: 6, icon: "💣",
      name: { ko: "시한폭탄 광산", vi: "Mỏ Bom Hẹn Giờ" },
      theme: { bg: "linear-gradient(180deg, #ea580c 0%, #fdba74 38%, #fef3c7 74%, #b45309 100%)", floor: 0x9a3412, table: 0xd97706, glass: 0xffedd5, rim: 0xf97316 },
    },
    {
      id: 7, icon: "🌊",
      name: { ko: "해적선 파도", vi: "Tàu Hải Tặc" },
      theme: { bg: "linear-gradient(180deg, #0ea5e9 0%, #67e8f9 40%, #cffafe 74%, #0284c7 100%)", floor: 0x0f766e, table: 0x14b8a6, glass: 0xcffafe, rim: 0x06b6d4 },
    },
    {
      id: 8, icon: "❄️",
      name: { ko: "얼음·범퍼 성채", vi: "Thành Băng & Bumper" },
      theme: { bg: "linear-gradient(180deg, #6366f1 0%, #a5b4fc 38%, #e0e7ff 74%, #818cf8 100%)", floor: 0x4338ca, table: 0x6366f1, glass: 0xe0e7ff, rim: 0x818cf8 },
    },
    {
      id: 9, icon: "💚",
      name: { ko: "4형제 각성 성전", vi: "Đền 4 Anh Em Rồng" },
      theme: { bg: "linear-gradient(180deg, #10b981 0%, #6ee7b7 36%, #fef9c3 72%, #059669 100%)", floor: 0x047857, table: 0x34d399, glass: 0xd1fae5, rim: 0xfacc15 },
    },
    {
      id: 10, icon: "👑",
      name: { ko: "황금 수박 왕궁", vi: "Cung Điện Dưa Hấu" },
      theme: { bg: "linear-gradient(180deg, #f59e0b 0%, #fde047 36%, #fef3c7 70%, #ea580c 100%)", floor: 0x92400e, table: 0xf59e0b, glass: 0xfef9c3, rim: 0xfde047 },
    },
  ];

  const TIER_SHORT = {
    4: { e: "🍊", ko: "한라봉", vi: "Quýt" },
    5: { e: "🍩", ko: "도넛", vi: "Donut" },
    6: { e: "🍎", ko: "사과", vi: "Táo" },
    7: { e: "💛", ko: "나룡이", vi: "Naryong" },
    8: { e: "🩷", ko: "뚱룡이", vi: "Ttungryong" },
    9: { e: "💙", ko: "귀룡이", vi: "Gwiryeong" },
    10: { e: "💚", ko: "꼬룡이", vi: "Kkoryong" },
    11: { e: "🍉👑", ko: "수박왕관", vi: "Vua Dưa Hấu" },
  };

  function describeGoals(goals, lang) {
    return goals.map((g) => {
      if (g.type === "thaw") return lang === "vi" ? `Phá ${g.count} 🧊 băng` : `🧊 얼음 ${g.count}개 해동`;
      if (g.type === "combo") return lang === "vi" ? `Combo ${g.count} lần` : `🔥 연쇄 콤보 ${g.count}회`;
      if (g.type === "fever") return lang === "vi" ? `FEVER ${g.count} lần` : `⚡ FEVER ${g.count}회 발동`;
      const t = TIER_SHORT[g.level] || { e: "⭐", ko: `Lv.${g.level}`, vi: `Lv.${g.level}` };
      return lang === "vi" ? `${g.count} ${t.e} ${t.vi}` : `${t.e} ${t.ko} ${g.count}개`;
    }).join(" + ");
  }

  function buildStage(id) {
    const worldIdx = Math.floor((id - 1) / 10); // 0..9
    const sub = ((id - 1) % 10) + 1;          // 1..10 (1 = gentle intro, 10 = BOSS!)
    const w = WORLDS[worldIdx];
    const isBoss = sub === 10;

    // Sawtooth difficulty index (0..1 within each world, slowly rising across worlds)
    const diff = worldIdx * 0.1 + (sub - 1) * 0.012;

    const gimmicks = [];
    const bumpers = [];
    const slopes = [];
    const trampolines = [];
    const preSpawn = [];
    let bombEveryDrops = 0;
    let bombTurns = 0;
    let waveStrength = 0;

    // 1) Decide target evolution level & goals smoothly from S1 (Lv.5 Donut) -> S100 (Lv.11 Watermelon Crown!)
    let targetLv = 5;
    let targetCnt = 1;
    if (id <= 3) { targetLv = 5; targetCnt = id === 1 ? 1 : 2; }
    else if (id <= 9) { targetLv = 6; targetCnt = sub >= 7 ? 2 : 1; }
    else if (id === 10) { targetLv = 7; targetCnt = 1; }
    else if (id <= 24) { targetLv = 7; targetCnt = isBoss || sub >= 8 ? 2 : 1; }
    else if (id <= 45) { targetLv = sub >= 7 || isBoss ? 8 : 7; targetCnt = targetLv === 7 ? 2 : 1; }
    else if (id <= 70) { targetLv = sub >= 8 || isBoss ? 9 : 8; targetCnt = targetLv === 8 && sub >= 5 ? 2 : 1; }
    else if (id <= 90) { targetLv = isBoss ? 10 : (sub >= 6 ? 9 : 8); targetCnt = targetLv === 8 ? 2 : 1; }
    else if (id < 100) { targetLv = sub >= 6 ? 10 : 9; targetCnt = targetLv === 9 ? 2 : 1; }
    else { targetLv = 11; targetCnt = 1; } // S100 GRAND BOSS!

    const goals = [{ type: "make", level: targetLv, count: targetCnt }];

    // 2) World-specific progressive 3D gimmicks!
    // W2 (11..20): Pinball Bumpers
    if (worldIdx === 1) {
      gimmicks.push("bumper");
      if (sub <= 4) {
        bumpers.push({ x: 210, y: 345, r: 21, color: "#10b981" });
      } else {
        const spread = sub >= 8 ? 82 : 95;
        bumpers.push({ x: 210 - spread, y: 325, r: 19, color: "#10b981" });
        bumpers.push({ x: 210 + spread, y: 325, r: 19, color: "#f59e0b" });
      }
    }

    // W3 (21..30): 3D Frozen Ice Cages
    if (worldIdx === 2) {
      gimmicks.push("ice");
      const iceCount = sub <= 3 ? 2 : (sub <= 7 ? 3 : 4);
      goals.unshift({ type: "thaw", count: iceCount });
      const iceLv = Math.min(6, Math.max(4, targetLv - 2));
      const xs = iceCount === 2 ? [140, 280] : iceCount === 3 ? [105, 210, 315] : [88, 170, 250, 332];
      xs.forEach((ix) => preSpawn.push({ level: iceLv, x: ix, y: 495, frozen: true }));
    }

    // W4 (31..40): V-Slopes & Asymmetric Ramps
    if (worldIdx === 3) {
      gimmicks.push("slopes");
      if (sub % 2 === 1) {
        slopes.push({ x: 54, y: 470, w: 132, h: 16, angle: 0.36 });
        slopes.push({ x: 366, y: 470, w: 132, h: 16, angle: -0.36 });
      } else {
        slopes.push({ x: 64, y: 390, w: 120, h: 15, angle: 0.34 });
        slopes.push({ x: 356, y: 460, w: 128, h: 15, angle: -0.34 });
      }
    }

    // W5 (41..50): Emerald Trampoline + Combo / Fever Missions!
    if (worldIdx === 4) {
      gimmicks.push("trampoline");
      trampolines.push({ x: 210, y: 548, w: sub >= 6 ? 150 : 120, h: 16 });
      if (sub % 2 === 0 && !isBoss) {
        goals.push({ type: "combo", count: sub >= 8 ? 3 : 2 });
      } else if (isBoss) {
        goals.push({ type: "fever", count: 1 });
      }
    }

    // W6 (51..60): Time-Bomb Mine (generous 8 turns -> tense 5 turns)
    if (worldIdx === 5) {
      gimmicks.push("bomb");
      bombEveryDrops = sub <= 4 ? 8 : (sub <= 7 ? 7 : 6);
      bombTurns = sub <= 3 ? 7 : (sub <= 7 ? 6 : 5);
      preSpawn.push({ level: 3, x: 210, y: 465, bombTurns });
    }

    // W7 (61..70): Pirate Ship Gravity Wave
    if (worldIdx === 6) {
      gimmicks.push("wave");
      waveStrength = 0.28 + sub * 0.045;
      if (sub >= 6) {
        gimmicks.push("bumper");
        bumpers.push({ x: 210, y: 350, r: 20, color: "#06b6d4" });
      }
    }

    // W8 (71..80): Ice + Bumper / Bomb Fortress
    if (worldIdx === 7) {
      gimmicks.push("ice", "bumper");
      const iceCount = sub <= 5 ? 3 : 4;
      goals.unshift({ type: "thaw", count: iceCount });
      const xs = iceCount === 3 ? [110, 210, 310] : [90, 170, 250, 330];
      xs.forEach((ix) => preSpawn.push({ level: 6, x: ix, y: 495, frozen: true }));
      bumpers.push({ x: 135, y: 315, r: 19, color: "#818cf8" });
      bumpers.push({ x: 285, y: 315, r: 19, color: "#ec4899" });
      if (sub >= 7) {
        gimmicks.push("bomb");
        bombEveryDrops = 7;
        bombTurns = 5;
      }
    }

    // W9 (81..90): 4 Dragon Brothers Awakening Sanctuary
    if (worldIdx === 8) {
      gimmicks.push("trampoline");
      trampolines.push({ x: 210, y: 548, w: 135, h: 16 });
      if (sub % 2 === 1) {
        gimmicks.push("slopes");
        slopes.push({ x: 52, y: 440, w: 120, h: 15, angle: 0.36 });
        slopes.push({ x: 368, y: 440, w: 120, h: 15, angle: -0.36 });
      } else {
        gimmicks.push("wave");
        waveStrength = 0.45 + (sub - 2) * 0.03;
      }
      if (sub >= 5) {
        gimmicks.push("ice");
        goals.unshift({ type: "thaw", count: 2 });
        preSpawn.push({ level: 7, x: 125, y: 475, frozen: true });
        preSpawn.push({ level: 7, x: 295, y: 475, frozen: true });
      }
    }

    // W10 (91..100): Golden Watermelon Royal Palace (S100 GRAND BOSS!)
    if (worldIdx === 9) {
      gimmicks.push("trampoline", "wave", "bomb");
      trampolines.push({ x: 210, y: 548, w: 130, h: 16 });
      waveStrength = 0.42 + sub * 0.03;
      bombEveryDrops = sub >= 8 ? 6 : 7;
      bombTurns = 5;
      if (sub >= 4 && !isBoss) {
        gimmicks.push("ice");
        goals.unshift({ type: "thaw", count: 2 });
        preSpawn.push({ level: 8, x: 120, y: 470, frozen: true });
        preSpawn.push({ level: 8, x: 300, y: 470, frozen: true });
      }
      if (isBoss) {
        // S100 GRAND BOSS! Helpful high-tier 4-Dragon starting lineup so Watermelon Crown is thrilling & winnable!
        preSpawn.push({ level: 9, x: 122, y: 465 });
        preSpawn.push({ level: 9, x: 298, y: 465 });
        preSpawn.push({ level: 8, x: 210, y: 350 });
        preSpawn.push({ level: 7, x: 135, y: 270 });
      }
    }

    // Helpful starter fruits so every stage starts briskly with immediate combo potential!
    if (preSpawn.length === 0) {
      const seedLv = Math.max(3, Math.min(8, targetLv - 2));
      preSpawn.push({ level: seedLv, x: 145, y: 495 });
      preSpawn.push({ level: seedLv, x: 275, y: 495 });
      if (targetLv >= 7) {
        preSpawn.push({ level: Math.max(3, seedLv - 1), x: 210, y: 430 });
      }
    } else if (preSpawn.length < 3 && targetLv >= 8 && !isBoss) {
      preSpawn.push({ level: targetLv - 2, x: 210, y: 390 });
    }

    // 3) Limit Type (mostly Drops; every 4th & 8th stage + W10 BOSS is exhilarating Time-Attack!)
    const isTimeAttack = (sub === 4 || sub === 8 || (id === 100));
    let limitType = isTimeAttack ? "time" : "drops";
    let limitVal;
    if (limitType === "drops") {
      // Generous early stages -> gradually tighter at higher worlds
      const baseDrops = 22 + targetLv * 3 + (targetCnt - 1) * 7 + (gimmicks.includes("ice") ? 4 : 0);
      limitVal = Math.max(18, Math.round(baseDrops - worldIdx * 0.6 + (sub === 1 ? 5 : 0)));
    } else {
      limitVal = id === 100 ? 120 : Math.max(65, Math.round(70 + targetLv * 5 - worldIdx * 1.2));
    }

    const star3Left = Math.max(4, Math.round(limitVal * 0.34));
    const star2Left = Math.max(2, Math.round(limitVal * 0.14));

    // Generous boosters scaled with world difficulty
    const boosters = {
      shake: Math.min(5, 2 + Math.floor(worldIdx / 3) + (isBoss ? 1 : 0)),
      hammer: Math.min(4, 1 + Math.floor((worldIdx + 1) / 3) + (gimmicks.includes("bomb") || gimmicks.includes("ice") ? 1 : 0)),
      swap: Math.min(5, 3 + Math.floor(worldIdx / 4)),
    };

    const titlePrefix = isBoss ? (id === 100 ? "👑 GRAND BOSS" : "🔥 BOSS") : `${id}.`;
    return {
      id,
      worldId: w.id,
      worldIcon: w.icon,
      icon: isBoss ? (id === 100 ? "👑" : "🔥") : w.icon,
      isBoss,
      theme: w.theme,
      name: {
        ko: `${titlePrefix} ${w.name.ko}`,
        vi: `${titlePrefix} ${w.name.vi}`,
      },
      desc: {
        ko: `${describeGoals(goals, "ko")} 완성!`,
        vi: `Hoàn thành ${describeGoals(goals, "vi")}!`,
      },
      limitType,
      limitVal,
      star3Left,
      star2Left,
      goals,
      boosters,
      gimmicks,
      bumpers,
      slopes,
      trampolines,
      bombEveryDrops,
      bombTurns,
      waveStrength,
      preSpawn,
      diffScore: Number(diff.toFixed(3)),
    };
  }

  const STAGES = Array.from({ length: 100 }, (_, i) => buildStage(i + 1));

  window.SUIKA_WORLDS = WORLDS;
  window.SUIKA_STAGES = STAGES;
})();
