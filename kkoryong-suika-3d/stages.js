(() => {
  "use strict";

  // 10 Thematic Worlds x 10 Stages = 100 Progressive Adventure Stages
  // W1~W7: Exactly 1 signature gimmick per World (clean mastery!)
  // W8~W10: Multi-gimmick combinations (2 -> 3 -> 4 combined gimmicks!)
  const WORLDS = [
    {
      id: 1, icon: "🌟", gimmickTag: "🌟 럭키별",
      name: { ko: "체리 정원", vi: "Vườn Anh Đào" },
      theme: {
        bg: "linear-gradient(180deg, #1d75c8 0%, #7dd3fc 36%, #fde68a 74%, #f9a8d4 100%)",
        pageBg: "radial-gradient(circle at 18% 0%, #fff1f2 0%, #fde8d8 42%, #fbcfe8 100%)",
        frameGlow: "rgba(244, 114, 182, 0.32)",
        skyTop: "#1e6ec7", skyMid: "#7dd3fc", skyHorizon: "#fef3c7", skyGlow: "#fff7ed",
        hillFar: "#7dd3fc", hillNear: "#4ade80", accent: "#f472b6", particleColor: "#fbcfe8",
        floor: 0x7c2d12, table: 0xb8763e, padColor: 0xfff8eb, glass: 0xe0f2fe, rim: 0xf59e0b,
        hemiSky: 0xfffbeb, hemiGround: 0xfde68a, rimLight: 0xfbcfe8,
      },
    },
    {
      id: 2, icon: "🔵", gimmickTag: "🔵 핀볼 범퍼",
      name: { ko: "핀볼 숲", vi: "Rừng Pinball" },
      theme: {
        bg: "linear-gradient(180deg, #065f46 0%, #10b981 36%, #a7f3d0 72%, #d9f99d 100%)",
        pageBg: "radial-gradient(circle at 80% 0%, #ecfdf5 0%, #d1fae5 46%, #a7f3d0 100%)",
        frameGlow: "rgba(16, 185, 129, 0.34)",
        skyTop: "#065f46", skyMid: "#10b981", skyHorizon: "#d9f99d", skyGlow: "#fef08a",
        hillFar: "#059669", hillNear: "#15803d", accent: "#34d399", particleColor: "#bef264",
        floor: 0x14532d, table: 0x3f6212, padColor: 0xf0fdf4, glass: 0xd1fae5, rim: 0x10b981,
        hemiSky: 0xecfdf5, hemiGround: 0x86efac, rimLight: 0x6ee7b7,
      },
    },
    {
      id: 3, icon: "🧊", gimmickTag: "🧊 얼음 감옥",
      name: { ko: "빙하 계곡", vi: "Thung Lũng Băng" },
      theme: {
        bg: "linear-gradient(180deg, #0f172a 0%, #0369a1 38%, #7dd3fc 74%, #e0f2fe 100%)",
        pageBg: "radial-gradient(circle at 50% 0%, #e0f2fe 0%, #bae6fd 45%, #93c5fd 100%)",
        frameGlow: "rgba(14, 165, 233, 0.36)",
        skyTop: "#0c2d57", skyMid: "#0284c7", skyHorizon: "#bae6fd", skyGlow: "#67e8f9",
        hillFar: "#38bdf8", hillNear: "#0369a1", accent: "#a5f3fc", particleColor: "#ffffff",
        floor: 0x0c4a6e, table: 0x1e6091, padColor: 0xf0f9ff, glass: 0xbae6fd, rim: 0x38bdf8,
        hemiSky: 0xe0f2fe, hemiGround: 0x7dd3fc, rimLight: 0x67e8f9,
      },
    },
    {
      id: 4, icon: "📐", gimmickTag: "📐 경사 슬로프",
      name: { ko: "도넛 슬로프", vi: "Dốc Bánh Donut" },
      theme: {
        bg: "linear-gradient(180deg, #be185d 0%, #f472b6 36%, #fbcfe8 72%, #fde68a 100%)",
        pageBg: "radial-gradient(circle at 20% 0%, #fdf2f8 0%, #fce7f3 48%, #fbcfe8 100%)",
        frameGlow: "rgba(236, 72, 153, 0.34)",
        skyTop: "#9d174d", skyMid: "#f472b6", skyHorizon: "#fef3c7", skyGlow: "#fff1f2",
        hillFar: "#f9a8d4", hillNear: "#ec4899", accent: "#fde047", particleColor: "#fef08a",
        floor: 0x9d174d, table: 0xdb7093, padColor: 0xfff1f2, glass: 0xfce7f3, rim: 0xec4899,
        hemiSky: 0xfff1f2, hemiGround: 0xfbcfe8, rimLight: 0xfde68a,
      },
    },
    {
      id: 5, icon: "🟩", gimmickTag: "🟩 트램펄린",
      name: { ko: "트램펄린 서커스", vi: "Rạp Xiếc Bạt Nhún" },
      theme: {
        bg: "linear-gradient(180deg, #4c1d95 0%, #8b5cf6 36%, #f0abfc 70%, #fde68a 100%)",
        pageBg: "radial-gradient(circle at 50% 0%, #f5f3ff 0%, #ede9fe 45%, #ddd6fe 100%)",
        frameGlow: "rgba(139, 92, 246, 0.38)",
        skyTop: "#3b0764", skyMid: "#7c3aed", skyHorizon: "#f5d0fe", skyGlow: "#fef08a",
        hillFar: "#a855f7", hillNear: "#6d28d9", accent: "#facc15", particleColor: "#fde047",
        floor: 0x581c87, table: 0x7e22ce, padColor: 0xfaf5ff, glass: 0xf3e8ff, rim: 0xa855f7,
        hemiSky: 0xf5f3ff, hemiGround: 0xd8b4fe, rimLight: 0xfef08a,
      },
    },
    {
      id: 6, icon: "💣", gimmickTag: "💣 시한폭탄",
      name: { ko: "시한폭탄 광산", vi: "Mỏ Bom Hẹn Giờ" },
      theme: {
        bg: "linear-gradient(180deg, #431407 0%, #c2410c 38%, #fb923c 72%, #fde68a 100%)",
        pageBg: "radial-gradient(circle at 50% 0%, #fff7ed 0%, #ffedd5 45%, #fed7aa 100%)",
        frameGlow: "rgba(234, 88, 12, 0.38)",
        skyTop: "#2c0e06", skyMid: "#9a3412", skyHorizon: "#fb923c", skyGlow: "#fef08a",
        hillFar: "#7c2d12", hillNear: "#431407", accent: "#f97316", particleColor: "#fde047",
        floor: 0x7c2d12, table: 0xb45309, padColor: 0xfff7ed, glass: 0xffedd5, rim: 0xf97316,
        hemiSky: 0xffedd5, hemiGround: 0xfdba74, rimLight: 0xfb923c,
      },
    },
    {
      id: 7, icon: "🌊", gimmickTag: "🌊 중력 파도",
      name: { ko: "해적선 파도", vi: "Tàu Hải Tặc" },
      theme: {
        bg: "linear-gradient(180deg, #0c4a6e 0%, #0284c7 38%, #38bdf8 72%, #99f6e4 100%)",
        pageBg: "radial-gradient(circle at 50% 0%, #ecfeff 0%, #cffafe 45%, #a5f3fc 100%)",
        frameGlow: "rgba(6, 182, 212, 0.36)",
        skyTop: "#0b3b5b", skyMid: "#0284c7", skyHorizon: "#a5f3fc", skyGlow: "#fef08a",
        hillFar: "#0891b2", hillNear: "#0f766e", accent: "#22d3ee", particleColor: "#e0f2fe",
        floor: 0x115e59, table: 0x0f766e, padColor: 0xf0fdfa, glass: 0xcffafe, rim: 0x06b6d4,
        hemiSky: 0xe0f2fe, hemiGround: 0x5eead4, rimLight: 0xfef08a,
      },
    },
    {
      id: 8, icon: "❄️", gimmickTag: "⚡ 2중 복합",
      name: { ko: "복합 기믹 성채", vi: "Thành Hỗn Hợp" },
      theme: {
        bg: "linear-gradient(180deg, #1e1b4b 0%, #4338ca 38%, #818cf8 74%, #c7d2fe 100%)",
        pageBg: "radial-gradient(circle at 50% 0%, #eef2ff 0%, #e0e7ff 45%, #c7d2fe 100%)",
        frameGlow: "rgba(99, 102, 241, 0.38)",
        skyTop: "#14113a", skyMid: "#3730a3", skyHorizon: "#a5b4fc", skyGlow: "#e0e7ff",
        hillFar: "#4f46e5", hillNear: "#312e81", accent: "#c084fc", particleColor: "#e0e7ff",
        floor: 0x312e81, table: 0x4338ca, padColor: 0xeef2ff, glass: 0xe0e7ff, rim: 0x818cf8,
        hemiSky: 0xe0e7ff, hemiGround: 0xa5b4fc, rimLight: 0xc084fc,
      },
    },
    {
      id: 9, icon: "💚", gimmickTag: "⚡ 2~3중 복합",
      name: { ko: "4형제 각성 성전", vi: "Đền 4 Anh Em Rồng" },
      theme: {
        bg: "linear-gradient(180deg, #064e3b 0%, #059669 36%, #6ee7b7 72%, #fef08a 100%)",
        pageBg: "radial-gradient(circle at 50% 0%, #ecfdf5 0%, #d1fae5 45%, #fef3c7 100%)",
        frameGlow: "rgba(16, 185, 129, 0.38)",
        skyTop: "#053b2e", skyMid: "#047857", skyHorizon: "#bbf7d0", skyGlow: "#fef08a",
        hillFar: "#059669", hillNear: "#065f46", accent: "#facc15", particleColor: "#fef08a",
        floor: 0x065f46, table: 0x047857, padColor: 0xf0fdf4, glass: 0xd1fae5, rim: 0xfacc15,
        hemiSky: 0xecfdf5, hemiGround: 0x6ee7b7, rimLight: 0xfde047,
      },
    },
    {
      id: 10, icon: "👑", gimmickTag: "🔥 3~4중 최종",
      name: { ko: "황금 수박 왕궁", vi: "Cung Điện Dưa Hấu" },
      theme: {
        bg: "linear-gradient(180deg, #78350f 0%, #d97706 34%, #fde047 72%, #fffbeb 100%)",
        pageBg: "radial-gradient(circle at 50% 0%, #fffbeb 0%, #fef3c7 45%, #fde68a 100%)",
        frameGlow: "rgba(245, 158, 11, 0.44)",
        skyTop: "#5c270a", skyMid: "#d97706", skyHorizon: "#fef08a", skyGlow: "#ffffff",
        hillFar: "#b45309", hillNear: "#78350f", accent: "#fde047", particleColor: "#fef9c3",
        floor: 0x78350f, table: 0xb45309, padColor: 0xfffbeb, glass: 0xfef9c3, rim: 0xfde047,
        hemiSky: 0xfffbeb, hemiGround: 0xfde047, rimLight: 0xfef08a,
      },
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
    const sub = ((id - 1) % 10) + 1;          // 1..10
    const w = WORLDS[worldIdx];
    const isBoss = sub === 10;
    const diff = worldIdx * 0.1 + (sub - 1) * 0.012;

    const gimmicks = [];
    const bumpers = [];
    const slopes = [];
    const trampolines = [];
    const preSpawn = [];
    let luckyEveryDrops = 0;
    let bombEveryDrops = 0;
    let bombTurns = 0;
    let waveStrength = 0;

    // 1) Target evolution level & goals smoothly from S1 -> S100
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
    else { targetLv = 11; targetCnt = 1; }

    const goals = [{ type: "make", level: targetLv, count: targetCnt }];

    // ===== W1 ~ W7: EXACTLY 1 SIGNATURE GIMMICK PER WORLD! =====
    if (worldIdx === 0) {
      // W1: 🌟 Lucky Star Orb (2x Score + FEVER +35%!)
      gimmicks.push("lucky");
      luckyEveryDrops = sub <= 5 ? 4 : 5;
      const seedLv = Math.max(3, targetLv - 2);
      preSpawn.push({ level: seedLv, x: 145, y: 495, lucky: true });
      preSpawn.push({ level: seedLv, x: 275, y: 495 });
      if (isBoss) goals.push({ type: "fever", count: 1 });
    } else if (worldIdx === 1) {
      // W2: 🔵 Pinball Bumpers ONLY
      gimmicks.push("bumper");
      if (sub <= 4) {
        bumpers.push({ x: 210, y: 345, r: 21, color: "#10b981" });
      } else {
        const spread = sub >= 8 ? 82 : 95;
        bumpers.push({ x: 210 - spread, y: 325, r: 19, color: "#10b981" });
        bumpers.push({ x: 210 + spread, y: 325, r: 19, color: "#f59e0b" });
      }
    } else if (worldIdx === 2) {
      // W3: 🧊 3D Frozen Ice Cages ONLY
      gimmicks.push("ice");
      const iceCount = sub <= 3 ? 2 : (sub <= 7 ? 3 : 4);
      goals.unshift({ type: "thaw", count: iceCount });
      const iceLv = Math.min(6, Math.max(4, targetLv - 2));
      const xs = iceCount === 2 ? [140, 280] : iceCount === 3 ? [105, 210, 315] : [88, 170, 250, 332];
      xs.forEach((ix) => preSpawn.push({ level: iceLv, x: ix, y: 495, frozen: true }));
    } else if (worldIdx === 3) {
      // W4: 📐 V-Slopes & Ramps ONLY
      gimmicks.push("slopes");
      if (sub % 2 === 1) {
        slopes.push({ x: 54, y: 470, w: 132, h: 16, angle: 0.36 });
        slopes.push({ x: 366, y: 470, w: 132, h: 16, angle: -0.36 });
      } else {
        slopes.push({ x: 64, y: 390, w: 120, h: 15, angle: 0.34 });
        slopes.push({ x: 356, y: 460, w: 128, h: 15, angle: -0.34 });
      }
    } else if (worldIdx === 4) {
      // W5: 🟩 Emerald Trampoline ONLY
      gimmicks.push("trampoline");
      trampolines.push({ x: 210, y: 548, w: sub >= 6 ? 150 : 120, h: 16 });
      if (sub % 2 === 0 && !isBoss) {
        goals.push({ type: "combo", count: sub >= 8 ? 3 : 2 });
      } else if (isBoss) {
        goals.push({ type: "fever", count: 1 });
      }
    } else if (worldIdx === 5) {
      // W6: 💣 Time-Bomb Mine ONLY
      gimmicks.push("bomb");
      bombEveryDrops = sub <= 4 ? 8 : (sub <= 7 ? 7 : 6);
      bombTurns = sub <= 3 ? 7 : (sub <= 7 ? 6 : 5);
      preSpawn.push({ level: 3, x: 210, y: 465, bombTurns });
    } else if (worldIdx === 6) {
      // W7: 🌊 Pirate Ship Gravity Wave ONLY (pure single gimmick!)
      gimmicks.push("wave");
      waveStrength = 0.30 + sub * 0.048;
    }

    // ===== W8 ~ W10: LATE-GAME MULTI-GIMMICK COMBINATIONS! =====
    else if (worldIdx === 7) {
      // W8 (71~80): 2-Gimmick Combinations!
      if (sub <= 3) {
        // S71~73: 🧊 Ice + 🔵 Bumper
        gimmicks.push("ice", "bumper");
        goals.unshift({ type: "thaw", count: 3 });
        [110, 210, 310].forEach((ix) => preSpawn.push({ level: 6, x: ix, y: 495, frozen: true }));
        bumpers.push({ x: 135, y: 315, r: 19, color: "#818cf8" });
        bumpers.push({ x: 285, y: 315, r: 19, color: "#ec4899" });
      } else if (sub <= 6) {
        // S74~76: 📐 Slopes + 💣 Time Bomb
        gimmicks.push("slopes", "bomb");
        slopes.push({ x: 54, y: 465, w: 126, h: 15, angle: 0.36 });
        slopes.push({ x: 366, y: 465, w: 126, h: 15, angle: -0.36 });
        bombEveryDrops = 7;
        bombTurns = 6;
        preSpawn.push({ level: 4, x: 210, y: 430, bombTurns });
      } else {
        // S77~80 (W8 BOSS): 🧊 Ice + 💣 Time Bomb
        gimmicks.push("ice", "bomb");
        const iceCnt = isBoss ? 4 : 3;
        goals.unshift({ type: "thaw", count: iceCnt });
        (iceCnt === 4 ? [90, 170, 250, 330] : [110, 210, 310]).forEach((ix) =>
          preSpawn.push({ level: 6, x: ix, y: 495, frozen: true })
        );
        bombEveryDrops = 6;
        bombTurns = 5;
        preSpawn.push({ level: 4, x: 210, y: 390, bombTurns });
      }
    } else if (worldIdx === 8) {
      // W9 (81~90): 2~3-Gimmick Combinations!
      if (sub <= 3) {
        // S81~83: 🟩 Trampoline + 🌊 Wave
        gimmicks.push("trampoline", "wave");
        trampolines.push({ x: 210, y: 548, w: 140, h: 16 });
        waveStrength = 0.45 + sub * 0.04;
      } else if (sub <= 6) {
        // S84~86: 🟩 Trampoline + 🧊 Ice + 🌟 Lucky
        gimmicks.push("trampoline", "ice", "lucky");
        trampolines.push({ x: 210, y: 548, w: 135, h: 16 });
        goals.unshift({ type: "thaw", count: 2 });
        preSpawn.push({ level: 7, x: 118, y: 475, frozen: true });
        preSpawn.push({ level: 7, x: 302, y: 475, frozen: true });
        preSpawn.push({ level: 6, x: 210, y: 385, lucky: true });
        luckyEveryDrops = 5;
      } else {
        // S87~90 (W9 BOSS): 🔵 Bumper + 🌊 Wave + 💣 Bomb
        gimmicks.push("bumper", "wave", "bomb");
        bumpers.push({ x: 130, y: 320, r: 19, color: "#10b981" });
        bumpers.push({ x: 290, y: 320, r: 19, color: "#facc15" });
        waveStrength = 0.52;
        bombEveryDrops = 7;
        bombTurns = 5;
        preSpawn.push({ level: 5, x: 210, y: 440, bombTurns });
      }
    } else if (worldIdx === 9) {
      // W10 (91~100): 3~4-Gimmick Royal Palace Climax!
      if (sub <= 4) {
        // S91~94: 🟩 Trampoline + 🌊 Wave + 💣 Bomb
        gimmicks.push("trampoline", "wave", "bomb");
        trampolines.push({ x: 210, y: 548, w: 130, h: 16 });
        waveStrength = 0.46 + sub * 0.03;
        bombEveryDrops = 7;
        bombTurns = 5;
      } else if (sub <= 9) {
        // S95~99: 🧊 Ice + 🔵 Bumper + 🌊 Wave + 💣 Bomb (4-Gimmick Gauntlet!)
        gimmicks.push("ice", "bumper", "wave", "bomb");
        goals.unshift({ type: "thaw", count: 2 });
        preSpawn.push({ level: 8, x: 120, y: 470, frozen: true });
        preSpawn.push({ level: 8, x: 300, y: 470, frozen: true });
        bumpers.push({ x: 210, y: 325, r: 20, color: "#facc15" });
        waveStrength = 0.52;
        bombEveryDrops = 6;
        bombTurns = 5;
      } else {
        // S100 GRAND BOSS: 🌟 Lucky + 🟩 Trampoline + 🌊 Wave + 💣 Bomb + 4-Dragon Lineup!
        gimmicks.push("lucky", "trampoline", "wave", "bomb");
        luckyEveryDrops = 5;
        trampolines.push({ x: 210, y: 548, w: 130, h: 16 });
        waveStrength = 0.52;
        bombEveryDrops = 7;
        bombTurns = 5;
        preSpawn.push({ level: 9, x: 122, y: 465 });
        preSpawn.push({ level: 9, x: 298, y: 465 });
        preSpawn.push({ level: 8, x: 210, y: 350, lucky: true });
        preSpawn.push({ level: 7, x: 135, y: 270 });
      }
    }

    // Starter fruits so every stage launches briskly into action
    if (preSpawn.length === 0) {
      const seedLv = Math.max(3, Math.min(8, targetLv - 2));
      preSpawn.push({ level: seedLv, x: 145, y: 495 });
      preSpawn.push({ level: seedLv, x: 275, y: 495 });
      if (targetLv >= 7) preSpawn.push({ level: Math.max(3, seedLv - 1), x: 210, y: 430 });
    } else if (preSpawn.length < 3 && targetLv >= 8 && !isBoss) {
      preSpawn.push({ level: targetLv - 2, x: 210, y: 390 });
    }

    // Limits
    const isTimeAttack = (sub === 4 || sub === 8 || id === 100);
    const limitType = isTimeAttack ? "time" : "drops";
    let limitVal;
    if (limitType === "drops") {
      const baseDrops = 22 + targetLv * 3 + (targetCnt - 1) * 7 + (gimmicks.includes("ice") ? 4 : 0);
      limitVal = Math.max(18, Math.round(baseDrops - worldIdx * 0.6 + (sub === 1 ? 5 : 0)));
    } else {
      limitVal = id === 100 ? 120 : Math.max(65, Math.round(70 + targetLv * 5 - worldIdx * 1.2));
    }

    const star3Left = Math.max(4, Math.round(limitVal * 0.34));
    const star2Left = Math.max(2, Math.round(limitVal * 0.14));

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
      luckyEveryDrops,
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
