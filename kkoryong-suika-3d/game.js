(() => {
  "use strict";

  const { Engine, World, Body, Bodies, Events } = Matter;
  const STAGES = window.SUIKA_STAGES || [];
  const WORLDS = window.SUIKA_WORLDS || [];

  // ===== 11-TIER HIGH-DENSITY ALADDIN X RATIO + OFFICIAL KKORYONG 4 DRAGON BROTHERS =====
  const TIERS = [
    null, // 1-indexed (1..11)
    { level: 1,  emoji: "🍒", ko: "루비 체리",       vi: "Anh đào",    radius: 19,  score: 1,   color: "#e11d48", rimColor: "#fda4af", bgColor: "#ffe4e6", charId: null },
    { level: 2,  emoji: "🍓", ko: "탱글 딸기",       vi: "Dâu tây",    radius: 25,  score: 3,   color: "#f43f5e", rimColor: "#fecdd3", bgColor: "#fff1f2", charId: null },
    { level: 3,  emoji: "🍇", ko: "보라 포도",       vi: "Nho tím",    radius: 32,  score: 6,   color: "#7c3aed", rimColor: "#c4b5fd", bgColor: "#ede9fe", charId: null },
    { level: 4,  emoji: "🍊", ko: "한라봉",         vi: "Quýt ngọt",  radius: 39,  score: 10,  color: "#f97316", rimColor: "#fed7aa", bgColor: "#ffedd5", charId: null },
    { level: 5,  emoji: "🍩", ko: "딸기 도넛",       vi: "Bánh donut", radius: 47,  score: 15,  color: "#ec4899", rimColor: "#fbcfe8", bgColor: "#fdf2f8", charId: null },
    { level: 6,  emoji: "🍎", ko: "황금 사과",       vi: "Táo đỏ",     radius: 56,  score: 21,  color: "#dc2626", rimColor: "#fca5a5", bgColor: "#fef2f2", charId: null },
    { level: 7,  emoji: "💛", ko: "나룡이 각성!",     vi: "Naryong",    radius: 66,  score: 28,  color: "#eab308", rimColor: "#fef08a", bgColor: "#fef9c3", charId: "naryong",    badge: "Zzz" },
    { level: 8,  emoji: "🩷", ko: "뚱룡이 각성!",     vi: "Ttungryong", radius: 77,  score: 36,  color: "#f472b6", rimColor: "#fbcfe8", bgColor: "#fce7f3", charId: "ttungryong", badge: "🍩" },
    { level: 9,  emoji: "💙", ko: "귀룡이 각성!",     vi: "Gwiryeong",  radius: 89,  score: 45,  color: "#38bdf8", rimColor: "#bae6fd", bgColor: "#e0f2fe", charId: "gwiryeong",  badge: "✨" },
    { level: 10, emoji: "💚", ko: "꼬룡이 각성!",     vi: "Kkoryong",   radius: 102, score: 55,  color: "#10b981", rimColor: "#a7f3d0", bgColor: "#d1fae5", charId: "kkoryong",   badge: "😆" },
    { level: 11, emoji: "🍉", ko: "수박왕관 레전드!", vi: "Vua Dưa Hấu", radius: 116, score: 66, color: "#16a34a", rimColor: "#fde047", bgColor: "#dcfce7", charId: "kkoryong",   badge: "" },
  ];

  const MAX_LEVEL = 11;
  const DOUBLE_WATERMELON_BONUS = 500;
  const DROP_WEIGHTED_POOL = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5];

  const BOARD_W = 420;
  const BOARD_H = 560;
  const DROP_Y = 48;
  const DANGER_Y = 108;
  const WALL_T = 64;
  const DROP_COOLDOWN_MS = 340;
  const BORN_GRACE_MS = 1250;
  const DANGER_LIMIT_SEC = 2.5;
  const COMBO_WINDOW_SEC = 1.75;
  const FEVER_DURATION_SEC = 6.5;
  const BEST_STORAGE_KEY = "kkoryong_suika_3d_best_prod_v1";
  const PROG_STORAGE_KEY = "kkoryong_suika_3d_save_v1";
  const BOARD_SAVE_KEY = "kkoryong_suika_3d_board_v1";

  // ===== STRICT SEQUENTIAL STAGE PROGRESS & PERSISTENT AUTO-SAVE =====
  let stageProgress = { unlockedStage: 1, lastStageId: 1, stars: {}, stageBest: {}, updatedAt: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(PROG_STORAGE_KEY) || "null");
    if (saved && typeof saved.unlockedStage === "number") {
      stageProgress = {
        unlockedStage: Math.max(1, Math.min(STAGES.length, saved.unlockedStage)),
        lastStageId: typeof saved.lastStageId === "number" ? saved.lastStageId : 1,
        stars: saved.stars || {},
        stageBest: saved.stageBest || {},
        updatedAt: saved.updatedAt || 0,
      };
    }
  } catch (_) {}

  function saveProgress() {
    stageProgress.updatedAt = Date.now();
    try { localStorage.setItem(PROG_STORAGE_KEY, JSON.stringify(stageProgress)); } catch (_) {}
  }

  function clearBoardSnapshot() {
    try { localStorage.removeItem(BOARD_SAVE_KEY); } catch (_) {}
  }

  function encodeSaveBackup() {
    const payload = {
      u: stageProgress.unlockedStage,
      l: stageProgress.lastStageId,
      b: bestScore,
      s: stageProgress.stars,
    };
    return "KK3D-" + btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  }

  function applySaveBackup(codeStr) {
    if (!codeStr || !codeStr.trim().startsWith("KK3D-")) return false;
    try {
      const json = decodeURIComponent(escape(atob(codeStr.trim().slice(5))));
      const d = JSON.parse(json);
      if (typeof d.u !== "number" || d.u < 1 || d.u > STAGES.length) return false;
      stageProgress.unlockedStage = Math.max(stageProgress.unlockedStage, Math.min(STAGES.length, Math.floor(d.u)));
      if (typeof d.l === "number") stageProgress.lastStageId = Math.min(stageProgress.unlockedStage, Math.max(0, Math.floor(d.l)));
      if (d.s && typeof d.s === "object") {
        Object.keys(d.s).forEach((k) => {
          const val = Math.min(3, Math.max(0, Number(d.s[k]) || 0));
          if (val > (stageProgress.stars[k] || 0)) stageProgress.stars[k] = val;
        });
      }
      if (typeof d.b === "number" && d.b > bestScore) {
        bestScore = Math.floor(d.b);
        try { localStorage.setItem(BEST_STORAGE_KEY, String(bestScore)); } catch (_) {}
      }
      saveProgress();
      return true;
    } catch (_) {
      return false;
    }
  }

  // ===== I18N =====
  const LANG_MODES = ["both", "ko", "vi"];
  let langIdx = 0;
  const getLang = () => LANG_MODES[langIdx];

  function tierLabel(t) {
    return getLang() === "vi" ? `${t.emoji} ${t.vi}` : `${t.emoji} ${t.ko}`;
  }

  // ===== DOM ELEMENTS =====
  const stageWrap = document.getElementById("stage-wrap");
  const glCanvas = document.getElementById("gl-canvas");
  const fxCanvas = document.getElementById("fx-canvas");
  const fctx = fxCanvas.getContext("2d");
  const nextCanvas = document.getElementById("next-canvas");
  const nctx = nextCanvas.getContext("2d");

  const scoreCardEl = document.getElementById("score-card");
  const scoreValEl = document.getElementById("score-val");
  const bestValEl = document.getElementById("best-val");
  const feverMeterBox = document.getElementById("fever-meter-box");
  const feverMeterLbl = document.getElementById("fever-meter-lbl");
  const feverMeterPct = document.getElementById("fever-meter-pct");
  const feverBarFill = document.getElementById("fever-bar-fill");

  const btnStageMap = document.getElementById("btn-stage-map");
  const stageChipTxt = document.getElementById("stage-chip-txt");
  const missionGoalsEl = document.getElementById("mission-goals");
  const missionLimitEl = document.getElementById("mission-limit");

  const btnSound = document.getElementById("btn-sound");
  const btnLang = document.getElementById("btn-lang");
  const btnRestart = document.getElementById("btn-restart");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnGoMap = document.getElementById("btn-go-map");
  const btnShake = document.getElementById("btn-shake");
  const btnHammer = document.getElementById("btn-hammer");
  const btnSwap = document.getElementById("btn-swap");
  const cntShakeEl = document.getElementById("cnt-shake");
  const cntHammerEl = document.getElementById("cnt-hammer");
  const cntSwapEl = document.getElementById("cnt-swap");
  const lblShakeEl = document.getElementById("lbl-shake");
  const lblHammerEl = document.getElementById("lbl-hammer");
  const lblSwapEl = document.getElementById("lbl-swap");

  const impactFlashEl = document.getElementById("impact-flash");
  const tensionVignetteEl = document.getElementById("tension-vignette");
  const feverBadge = document.getElementById("fever-badge");
  const shotClockPill = document.getElementById("shot-clock-pill");
  const hammerBanner = document.getElementById("hammer-banner");
  const hammerBannerTxt = document.getElementById("hammer-banner-txt");
  const btnCancelHammer = document.getElementById("btn-cancel-hammer");
  const heroCutin = document.getElementById("hero-cutin");
  const cutinImg = document.getElementById("cutin-img");
  const cutinSub = document.getElementById("cutin-sub");
  const cutinMain = document.getElementById("cutin-main");
  const dangerPill = document.getElementById("danger-pill");
  const startHint = document.getElementById("start-hint");

  // Stage Clear Overlay & Confetti Canvas
  const stageClearOverlay = document.getElementById("stage-clear-overlay");
  const clearFxCanvas = document.getElementById("clear-fx-canvas");
  const cfctx = clearFxCanvas ? clearFxCanvas.getContext("2d") : null;
  const clearStarEls = [
    document.getElementById("c-star-1"),
    document.getElementById("c-star-2"),
    document.getElementById("c-star-3"),
  ];
  const clearBadgeEl = document.getElementById("clear-badge");
  const clearSubEl = document.getElementById("clear-sub");
  const clearScoreEl = document.getElementById("clear-score");
  const clearLeftEl = document.getElementById("clear-left");
  const clearComboEl = document.getElementById("clear-combo");
  const btnNextStage = document.getElementById("btn-next-stage");
  const btnClearRetry = document.getElementById("btn-clear-retry");

  // Game Over Overlay
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const goBadgeEl = document.getElementById("go-badge");
  const goCharImg = document.getElementById("go-char-img");
  const goBestTierEl = document.getElementById("go-best-tier");
  const goScoreEl = document.getElementById("go-score");
  const goBestEl = document.getElementById("go-best");
  const goComboEl = document.getElementById("go-combo");
  const goNewBestEl = document.getElementById("go-new-best");

  // World Map Modal
  const stageMapModal = document.getElementById("stage-map-modal");
  const mapWorldTabsEl = document.getElementById("map-world-tabs");
  const mapTotalStarsEl = document.getElementById("map-total-stars");
  const mapGridEl = document.getElementById("map-grid");
  const btnCloseMap = document.getElementById("btn-close-map");
  const btnModeInfinite = document.getElementById("btn-mode-infinite");
  const btnSaveBackup = document.getElementById("btn-save-backup");
  const saveToastEl = document.getElementById("save-toast");

  const evoStrip = document.getElementById("evo-strip");

  const CHAR_IMGS = {
    kkoryong: document.getElementById("char-kkoryong"),
    ttungryong: document.getElementById("char-ttungryong"),
    gwiryeong: document.getElementById("char-gwiryeong"),
    naryong: document.getElementById("char-naryong"),
  };

  // ===== ZERO-FILE WEB AUDIO STUDIO SFX (Pitch-Rising "Ppong♪" + Hooks!) =====
  const sfxHook = {
    drop: (lv) => window.SUIKA_SFX && window.SUIKA_SFX.drop(lv),
    land: (lv, spd) => window.SUIKA_SFX && window.SUIKA_SFX.land(lv, spd),
    merge: (lv, combo, isLucky) => window.SUIKA_SFX && window.SUIKA_SFX.merge(lv, combo, isLucky),
    awaken: (lv) => window.SUIKA_SFX && window.SUIKA_SFX.awaken(lv),
    feverStart: () => window.SUIKA_SFX && window.SUIKA_SFX.feverStart(),
    doubleWatermelon: () => window.SUIKA_SFX && window.SUIKA_SFX.doubleWatermelon(),
    shake: () => window.SUIKA_SFX && window.SUIKA_SFX.shake(),
    hammer: () => window.SUIKA_SFX && window.SUIKA_SFX.hammer(),
    swap: () => window.SUIKA_SFX && window.SUIKA_SFX.swap(),
    iceCrack: () => window.SUIKA_SFX && window.SUIKA_SFX.iceCrack(),
    bombExplode: () => window.SUIKA_SFX && window.SUIKA_SFX.bombExplode(),
    bombDefuse: () => window.SUIKA_SFX && window.SUIKA_SFX.bombDefuse(),
    bumperHit: () => window.SUIKA_SFX && window.SUIKA_SFX.bumperHit(),
    trampolineBounce: () => window.SUIKA_SFX && window.SUIKA_SFX.trampolineBounce(),
    dangerWarning: (intensity) => window.SUIKA_SFX && window.SUIKA_SFX.dangerWarning(intensity),
    shotTick: (sec) => window.SUIKA_SFX && window.SUIKA_SFX.shotTick(sec),
    firework: () => window.SUIKA_SFX && window.SUIKA_SFX.firework(0),
    stageClear: (stars) => window.SUIKA_SFX && window.SUIKA_SFX.stageClear(stars),
    gameOver: () => window.SUIKA_SFX && window.SUIKA_SFX.gameOver(),
  };

  // ===== GAME STATE =====
  let engine = null;
  let world = null;
  const activeFruits = new Map();
  let pendingMerges = [];

  // Stage Mode State (currentStageId: 1..10 = Adventure Stage, 0 = Infinite Mode)
  let currentStageId = 1;
  let activeStage = STAGES[0] || null;
  let stageCleared = false;
  let stageElapsedSec = 0;
  let dropsLeft = 26;
  let timeLeftSec = 0;
  let outOfDropsGraceSec = 0;
  let waveTilt = 0;
  let goalProgress = []; // parallel array of counts for activeStage.goals
  let lastEarnedStars = 0;
  let selectedMapWorld = 1;

  // Stage Clear 60fps Confetti & Fireworks Pool
  const clearConfetti = [];
  const clearSparks = [];
  let clearFireworkTimer = 0;

  let score = 0;
  let bestScore = 0;
  try { bestScore = Number(localStorage.getItem(BEST_STORAGE_KEY) || "0") || 0; } catch (_) {}

  let dropX = BOARD_W * 0.5;
  let heldLevel = 1;
  let nextLevel = 2;
  let heldIsBomb = false;
  let heldIsLucky = false;
  let canDrop = true;
  let cooldownTimer = 0;
  let dropCount = 0;
  let highestLevelReached = 1;
  let gameOver = false;

  // High-Impact & Tension State
  let hitStopSec = 0;
  let flashAlpha = 0;
  let speedLinesSec = 0;
  let cutinTimer = 0;
  let scoreBumpTimer = 0;
  let dangerSec = 0;
  let tensionLevel = 0;
  let dangerFruitId = null;

  let shotClockMax = 6.5;
  let shotClockRemain = 6.5;

  let comboCount = 0;
  let maxCombo = 0;
  let comboTimer = 0;
  let feverCharge = 0;
  let feverTimer = 0;

  let shakeCharges = 3;
  let hammerCharges = 2;
  let swapCharges = 3;
  let hammerMode = false;
  let shakeCooldown = 0;

  let nearMissPairs = [];
  const popups = [];
  let isPointerDragging = false;
  let dragStartClientX = 0;

  // ===== HELPERS =====
  function getStageById(id) {
    return STAGES.find((s) => s.id === id) || null;
  }

  function pickDropLevel() {
    if (dropCount === 0 && !activeStage) return 1;
    if (dropCount === 1 && !activeStage) return 2;
    return DROP_WEIGHTED_POOL[Math.floor(Math.random() * DROP_WEIGHTED_POOL.length)];
  }

  function clampDropX(x, level) {
    const r = TIERS[level].radius;
    return Math.max(r + 6, Math.min(BOARD_W - r - 6, x));
  }

  function vibrate(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) {}
  }

  function triggerFlash(strength = 0.55) {
    flashAlpha = Math.max(flashAlpha, Math.min(0.95, strength));
  }

  function showCutin(sub, main, charId = null, duration = 1.15) {
    if (!heroCutin) return;
    cutinSub.textContent = sub;
    cutinMain.textContent = main;
    if (charId && CHAR_IMGS[charId]) {
      cutinImg.src = `assets/chars/${charId}.png`;
      cutinImg.hidden = false;
    } else {
      cutinImg.hidden = true;
    }
    heroCutin.hidden = false;
    heroCutin.style.animation = "none";
    void heroCutin.offsetWidth;
    heroCutin.style.animation = "";
    cutinTimer = duration;
  }

  function addPopup(x, y, text, color = "#ea580c", scale = 1.0) {
    popups.push({ x, y, text, color, scale, age: 0, maxAge: 0.95 });
  }

  function computeGhostLandingY(x, radius) {
    let landingY = BOARD_H - radius;
    activeFruits.forEach((meta) => {
      const b = meta.body;
      const dx = Math.abs(b.position.x - x);
      const sumR = radius + meta.tier.radius;
      if (dx < sumR - 1) {
        const dy = Math.sqrt(Math.max(0, sumR * sumR - dx * dx));
        const candidateY = b.position.y - dy;
        if (candidateY < landingY && candidateY > DROP_Y) {
          landingY = candidateY;
        }
      }
    });
    return Math.max(DROP_Y + 24, landingY);
  }

  function currentShotClockDuration() {
    if (activeStage && activeStage.limitType === "time") return 6.0;
    return Math.max(4.5, 6.5 - Math.floor(score / 350) * 0.4);
  }

  // ===== STAGE MISSION & WORLD MAP UI =====
  function renderMissionBar() {
    const l = getLang();
    if (!activeStage) {
      stageChipTxt.textContent = l === "vi" ? "♾️ Vô tận" : "♾️ 무한모드";
      missionGoalsEl.innerHTML = `<span class="goal-pill">🏆 ${l === "vi" ? "Kỷ lục tự do" : "자유 최고점수 도전!"}</span>`;
      missionLimitEl.textContent = "♾️ FREE";
      missionLimitEl.classList.remove("is-urgent");
      return;
    }

    const sName = l === "vi" ? activeStage.name.vi : activeStage.name.ko;
    stageChipTxt.textContent = `${activeStage.icon} ${sName}`;

    missionGoalsEl.innerHTML = "";
    activeStage.goals.forEach((g, idx) => {
      const cur = Math.min(g.count, goalProgress[idx] || 0);
      const done = cur >= g.count;
      const pill = document.createElement("span");
      pill.className = "goal-pill" + (done ? " is-done" : "");
      if (g.type === "thaw") {
        pill.textContent = `🧊 ${cur}/${g.count}${done ? " ✓" : ""}`;
      } else if (g.type === "combo") {
        pill.textContent = `🔥 ${cur}/${g.count}${done ? " ✓" : ""}`;
      } else if (g.type === "fever") {
        pill.textContent = `⚡ ${cur}/${g.count}${done ? " ✓" : ""}`;
      } else {
        const t = TIERS[g.level];
        pill.textContent = `${t ? t.emoji : "⭐"} ${cur}/${g.count}${done ? " ✓" : ""}`;
      }
      missionGoalsEl.appendChild(pill);
    });

    if (activeStage.limitType === "drops") {
      missionLimitEl.textContent = `🎯 ${dropsLeft}회`;
      missionLimitEl.classList.toggle("is-urgent", dropsLeft <= 5);
    } else {
      const sec = Math.max(0, Math.ceil(timeLeftSec));
      missionLimitEl.textContent = `⏱️ ${sec}s`;
      missionLimitEl.classList.toggle("is-urgent", sec <= 15);
    }
  }

  function getTotalEarnedStars() {
    return Object.values(stageProgress.stars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function buildStageMapModal() {
    if (!mapGridEl) return;
    const l = getLang();

    if (mapTotalStarsEl) {
      mapTotalStarsEl.textContent = `⭐ ${getTotalEarnedStars()} / ${STAGES.length * 3}`;
    }

    // World W1..W10 Tabs (locked worlds show 🔒 so players see what awaits without skipping ahead!)
    if (mapWorldTabsEl) {
      mapWorldTabsEl.innerHTML = "";
      WORLDS.forEach((w) => {
        const firstStageOfWorld = (w.id - 1) * 10 + 1;
        const worldLocked = firstStageOfWorld > stageProgress.unlockedStage;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "world-tab-btn"
          + (selectedMapWorld === w.id ? " is-active" : "")
          + (worldLocked ? " is-locked" : "");
        btn.textContent = worldLocked ? `🔒 W${w.id}` : `${w.icon} W${w.id}`;
        btn.title = l === "vi" ? w.name.vi : w.name.ko;
        btn.addEventListener("click", () => {
          selectedMapWorld = w.id;
          buildStageMapModal();
        });
        mapWorldTabsEl.appendChild(btn);
      });
    }

    mapGridEl.innerHTML = "";
    const gimmickBadges = {
      lucky: "🌟 럭키별",
      bumper: "🔵 범퍼",
      ice: "🧊 얼음",
      slopes: "📐 슬로프",
      bomb: "💣 폭탄",
      wave: "🌊 파도",
      trampoline: "🟩 트램펄린",
    };

    const worldStages = STAGES.filter((s) => s.worldId === selectedMapWorld);
    worldStages.forEach((st) => {
      const unlocked = st.id <= stageProgress.unlockedStage;
      const earned = stageProgress.stars[st.id] || 0;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "map-stage-card"
        + (currentStageId === st.id ? " is-current" : "")
        + (earned > 0 ? " is-cleared" : "");
      card.disabled = !unlocked;
      card.dataset.stageId = String(st.id);

      const starsTxt = earned > 0 ? "⭐".repeat(earned) + "☆".repeat(3 - earned) : (unlocked ? "☆☆☆" : "🔒");
      const limitTag = st.limitType === "drops" ? `🎯 ${st.limitVal}회` : `⏱️ ${st.limitVal}s`;
      const gTags = [limitTag].concat((st.gimmicks || []).map((k) => gimmickBadges[k] || k));

      card.innerHTML = `
        <div class="ms-top">
          <span>${st.icon} ${l === "vi" ? st.name.vi : st.name.ko}</span>
          <span class="ms-stars">${starsTxt}</span>
        </div>
        <div class="ms-desc">${l === "vi" ? st.desc.vi : st.desc.ko}</div>
        <div class="ms-tags">${gTags.map((x) => `<span>${x}</span>`).join("")}</div>
      `;
      card.addEventListener("click", () => {
        stageMapModal.hidden = true;
        startStage(st.id);
      });
      mapGridEl.appendChild(card);
    });
  }

  function openStageMap() {
    selectedMapWorld = activeStage ? activeStage.worldId : Math.min(10, Math.ceil(stageProgress.unlockedStage / 10));
    buildStageMapModal();
    stageMapModal.hidden = false;
  }

  // ===== 60FPS STAGE CLEAR CONFETTI & FIREWORKS CELEBRATION ENGINE =====
  const CONFETTI_COLORS = ["#f43f5e", "#f97316", "#facc15", "#22c55e", "#38bdf8", "#a855f7", "#ec4899", "#ffffff"];

  function launchClearConfettiCannon() {
    clearConfetti.length = 0;
    clearSparks.length = 0;
    clearFireworkTimer = 0.25;
    const w = stageWrap.clientWidth || 400;
    const h = stageWrap.clientHeight || 560;

    // 130 festive ribbons + stars blasted from both bottom corners & top shower!
    for (let i = 0; i < 130; i += 1) {
      const fromSide = i < 90;
      const isLeft = i % 2 === 0;
      const x = fromSide ? (isLeft ? w * 0.08 : w * 0.92) : Math.random() * w;
      const y = fromSide ? h * 0.85 : -10 - Math.random() * 80;
      const vx = fromSide
        ? (isLeft ? 1 : -1) * (110 + Math.random() * 240)
        : (Math.random() - 0.5) * 90;
      const vy = fromSide
        ? -(420 + Math.random() * 340)
        : (60 + Math.random() * 140);
      clearConfetti.push({
        x, y, vx, vy,
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        shape: i % 5 === 0 ? "star" : (i % 4 === 0 ? "circle" : "rect"),
        wobble: Math.random() * Math.PI * 2,
      });
    }
    spawnClearFireworkBurst(w * 0.25, h * 0.22);
    spawnClearFireworkBurst(w * 0.75, h * 0.20);
  }

  function spawnClearFireworkBurst(cx, cy) {
    const baseColor = CONFETTI_COLORS[Math.floor(Math.random() * (CONFETTI_COLORS.length - 1))];
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const spd = 70 + Math.random() * 155;
      clearSparks.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 3,
        color: i % 3 === 0 ? "#fef08a" : baseColor,
        age: 0,
        maxAge: 0.65 + Math.random() * 0.4,
      });
    }
  }

  function stepAndRenderClearCelebration(dt) {
    if (!stageCleared || !cfctx || !clearFxCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = stageWrap.clientWidth || 400;
    const h = stageWrap.clientHeight || 560;
    const tw = Math.round(w * dpr);
    const th = Math.round(h * dpr);
    if (clearFxCanvas.width !== tw || clearFxCanvas.height !== th) {
      clearFxCanvas.width = tw;
      clearFxCanvas.height = th;
    }
    cfctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cfctx.clearRect(0, 0, w, h);

    // Periodic celebratory fireworks!
    clearFireworkTimer -= dt;
    if (clearFireworkTimer <= 0) {
      clearFireworkTimer = 0.65 + Math.random() * 0.45;
      spawnClearFireworkBurst(w * (0.15 + Math.random() * 0.7), h * (0.12 + Math.random() * 0.34));
      sfxHook.firework();
    }

    // Update & draw confetti ribbons (loops seamlessly from top so the party never dies!)
    for (const c of clearConfetti) {
      c.vy += 420 * dt;
      c.vx *= Math.pow(0.45, dt);
      c.wobble += dt * 7;
      c.x += (c.vx + Math.sin(c.wobble) * 32) * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;
      if (c.y > h + 24) {
        c.y = -12;
        c.x = Math.random() * w;
        c.vy = 75 + Math.random() * 110;
        c.vx = (Math.random() - 0.5) * 60;
      }

      cfctx.save();
      cfctx.translate(c.x, c.y);
      cfctx.rotate(c.rot);
      cfctx.scale(1, Math.max(0.25, Math.abs(Math.cos(c.wobble))));
      cfctx.fillStyle = c.color;
      if (c.shape === "circle") {
        cfctx.beginPath();
        cfctx.arc(0, 0, c.w * 0.42, 0, Math.PI * 2);
        cfctx.fill();
      } else if (c.shape === "star") {
        cfctx.beginPath();
        for (let k = 0; k < 10; k += 1) {
          const rad = k % 2 === 0 ? c.w * 0.65 : c.w * 0.28;
          const ang = (k * Math.PI) / 5;
          if (k === 0) cfctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else cfctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        cfctx.closePath();
        cfctx.fill();
      } else {
        cfctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
      }
      cfctx.restore();
    }

    // Update & draw glittering firework sparks
    for (let i = clearSparks.length - 1; i >= 0; i -= 1) {
      const s = clearSparks[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        clearSparks.splice(i, 1);
        continue;
      }
      s.vy += 180 * dt;
      s.vx *= Math.pow(0.25, dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const p = s.age / s.maxAge;
      cfctx.save();
      cfctx.globalAlpha = Math.max(0, 1 - p);
      cfctx.fillStyle = s.color;
      cfctx.shadowColor = s.color;
      cfctx.shadowBlur = 8;
      cfctx.beginPath();
      cfctx.arc(s.x, s.y, s.r * (1 - p * 0.5), 0, Math.PI * 2);
      cfctx.fill();
      cfctx.restore();
    }
  }

  function checkStageGoalsComplete() {
    if (!activeStage || stageCleared || gameOver) return;
    const allDone = activeStage.goals.every((g, i) => (goalProgress[i] || 0) >= g.count);
    if (!allDone) return;

    stageCleared = true;
    hammerMode = false;
    hitStopSec = 0.08;
    triggerFlash(0.85);
    speedLinesSec = 2.0;
    vibrate([40, 30, 60, 30, 90]);

    // Calculate 1..3 Stars based on remaining drops or time!
    const rem = activeStage.limitType === "drops" ? dropsLeft : timeLeftSec;
    const stars = rem >= activeStage.star3Left ? 3 : rem >= activeStage.star2Left ? 2 : 1;
    lastEarnedStars = stars;
    sfxHook.stageClear(stars);

    // Save stars & unlock next stage!
    const prevStars = stageProgress.stars[activeStage.id] || 0;
    if (stars > prevStars) stageProgress.stars[activeStage.id] = stars;
    if (activeStage.id >= stageProgress.unlockedStage && activeStage.id < STAGES.length) {
      stageProgress.unlockedStage = activeStage.id + 1;
    }
    stageProgress.lastStageId = Math.min(STAGES.length, activeStage.id + 1);
    const prevBest = stageProgress.stageBest[activeStage.id] || 0;
    if (score > prevBest) stageProgress.stageBest[activeStage.id] = score;
    saveProgress();
    clearBoardSnapshot();

    // Celebratory 3D fireworks burst!
    if (window.SUIKA_3D) {
      window.SUIKA_3D.spawnMergeFX(120, 220, 80, "#fde047", 11, 3);
      window.SUIKA_3D.spawnMergeFX(300, 200, 80, "#ec4899", 11, 3);
      window.SUIKA_3D.spawnMergeFX(210, 300, 95, "#22c55e", 11, 4);
    }

    // Sequential Slamming Stars (1..3) + 4-Dragon Dance + 60fps Confetti Cannon!
    clearStarEls.forEach((el, idx) => {
      if (!el) return;
      el.classList.toggle("is-empty", idx >= stars);
      el.textContent = idx < stars ? "⭐" : "☆";
    });
    clearBadgeEl.textContent = activeStage.id >= STAGES.length
      ? "👑 100 STAGE GRAND MASTER!!"
      : activeStage.isBoss
        ? `🔥 WORLD ${activeStage.worldId} BOSS CLEAR!!`
        : `🎉 STAGE ${activeStage.id} CLEAR!!`;
    clearSubEl.textContent = getLang() === "vi" ? activeStage.desc.vi : activeStage.desc.ko;
    clearScoreEl.textContent = score.toLocaleString();
    clearLeftEl.textContent = activeStage.limitType === "drops" ? `${dropsLeft}회` : `${Math.ceil(timeLeftSec)}s`;
    clearComboEl.textContent = `${maxCombo}x`;

    if (activeStage.id < STAGES.length) {
      btnNextStage.textContent = `🚀 STAGE ${activeStage.id + 1} 도전! →`;
    } else {
      btnNextStage.textContent = "♾️ 무한 랭킹 모드 →";
    }

    heroCutin.hidden = true;
    dangerPill.hidden = true;
    shotClockPill.hidden = true;
    stageClearOverlay.hidden = false;
    launchClearConfettiCannon();
    updateHUD();
  }

  function recordGoalEvent(type, level = 0) {
    if (!activeStage || stageCleared) return;
    let changed = false;
    activeStage.goals.forEach((g, idx) => {
      if (g.type === "thaw" && type === "thaw") {
        goalProgress[idx] = (goalProgress[idx] || 0) + 1;
        changed = true;
      } else if (g.type === "combo" && type === "combo") {
        goalProgress[idx] = (goalProgress[idx] || 0) + 1;
        changed = true;
      } else if (g.type === "fever" && type === "fever") {
        goalProgress[idx] = (goalProgress[idx] || 0) + 1;
        changed = true;
      } else if (g.type === "make" && type === "make" && level >= g.level) {
        goalProgress[idx] = (goalProgress[idx] || 0) + 1;
        changed = true;
      }
    });
    if (changed) {
      renderMissionBar();
      checkStageGoalsComplete();
    }
  }

  // ===== UI RENDERING =====
  function buildEvoStrip() {
    if (!evoStrip) return;
    evoStrip.innerHTML = "";
    for (let lv = 1; lv <= MAX_LEVEL; lv += 1) {
      const t = TIERS[lv];
      const node = document.createElement("div");
      node.className = "evo-node";
      node.dataset.lv = String(lv);
      node.title = `${lv}. ${t.ko}`;

      const dot = document.createElement("div");
      dot.className = "evo-dot";
      dot.style.background = t.bgColor;
      if (t.charId && lv >= 7 && lv <= 10) {
        const im = document.createElement("img");
        im.src = `assets/chars/${t.charId}.png`;
        im.alt = t.ko;
        dot.appendChild(im);
      } else {
        dot.textContent = t.emoji;
      }

      const lvEl = document.createElement("span");
      lvEl.className = "evo-lv";
      lvEl.textContent = String(lv);

      node.appendChild(dot);
      node.appendChild(lvEl);
      evoStrip.appendChild(node);
    }
    refreshEvoStrip();
  }

  function refreshEvoStrip() {
    if (!evoStrip) return;
    evoStrip.querySelectorAll(".evo-node").forEach((el) => {
      const lv = Number(el.dataset.lv);
      el.classList.toggle("is-unlocked", lv <= highestLevelReached);
      el.classList.toggle("is-highest", lv === highestLevelReached);
    });
  }

  function drawNextPreview() {
    const t = TIERS[nextLevel];
    if (!t || !nctx) return;
    const w = nextCanvas.width;
    const h = nextCanvas.height;
    nctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = Math.min(21, 11 + t.level * 1.9);

    const grad = nctx.createRadialGradient(cx - r * 0.32, cy - r * 0.35, r * 0.12, cx, cy, r);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.28, t.rimColor);
    grad.addColorStop(0.8, t.color);
    grad.addColorStop(1, t.color);
    nctx.beginPath();
    nctx.arc(cx, cy, r, 0, Math.PI * 2);
    nctx.fillStyle = grad;
    nctx.fill();

    nctx.font = `${Math.round(r * 1.1)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    nctx.textAlign = "center";
    nctx.textBaseline = "middle";
    nctx.fillText(t.emoji, cx, cy + 1);
  }

  function updateHUD() {
    scoreValEl.textContent = score.toLocaleString();
    if (score > bestScore) {
      bestScore = score;
      try { localStorage.setItem(BEST_STORAGE_KEY, String(bestScore)); } catch (_) {}
    }
    bestValEl.textContent = bestScore.toLocaleString();

    const feverOn = feverTimer > 0 && !gameOver && !stageCleared;
    const pct = feverOn ? Math.round((feverTimer / FEVER_DURATION_SEC) * 100) : Math.round(feverCharge);
    feverBarFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    feverMeterPct.textContent = feverOn ? `${Math.ceil(feverTimer)}s!` : `${pct}%`;
    feverMeterLbl.textContent = feverOn ? "🔥 OVERDRIVE!" : "⚡ FEVER";
    feverMeterBox.classList.toggle("is-hot", feverOn || feverCharge >= 75);

    cntShakeEl.textContent = String(shakeCharges);
    cntHammerEl.textContent = String(hammerCharges);
    cntSwapEl.textContent = String(swapCharges);

    const locked = gameOver || stageCleared;
    btnShake.disabled = locked || shakeCharges <= 0 || shakeCooldown > 0 || activeFruits.size === 0;
    btnHammer.disabled = locked || hammerCharges <= 0 || activeFruits.size === 0;
    btnSwap.disabled = locked || swapCharges <= 0 || !canDrop;
    btnHammer.classList.toggle("is-active", hammerMode);
    stageWrap.classList.toggle("is-hammer-mode", hammerMode);
    hammerBanner.hidden = !hammerMode;

    feverBadge.hidden = !feverOn;
    stageWrap.classList.toggle("is-fever", feverOn);
    stageWrap.classList.toggle("is-danger", !locked && (dangerSec > 0 || tensionLevel >= 0.72));
    if (feverOn) {
      feverBadge.textContent = `🔥 FEVER OVERDRIVE x2.5!! (${Math.ceil(feverTimer)}s)`;
    }
    renderMissionBar();
  }

  function updateLanguageUI() {
    const l = getLang();
    btnLang.textContent = l === "both" ? "한·베" : l === "ko" ? "한국어" : "VI";
    lblShakeEl.textContent = l === "vi" ? "Lắc hộp" : "흔들기";
    lblHammerEl.textContent = l === "vi" ? "Búa đập" : "뿅망치";
    lblSwapEl.textContent = l === "vi" ? "Đổi quả" : "바꾸기";
    hammerBannerTxt.textContent = l === "vi"
      ? "🔨 Chạm vào quả muốn xóa / phá băng!"
      : l === "ko"
        ? "🔨 없앨 구슬(얼음/폭탄 가능!)을 톡! 터치!"
        : "🔨 없앨 구슬을 톡! · Chạm để xóa!";
    startHint.textContent = activeStage
      ? `🎯 ${l === "vi" ? activeStage.desc.vi : activeStage.desc.ko}`
      : (l === "vi" ? "👆 Kéo trái/phải để ngắm, thả tay rơi mạnh!" : "👆 좌우 조준, 손 떼면 쾅! 낙하!");
    btnPlayAgain.textContent = l === "vi" ? "🔄 Chơi lại!" : "🔄 다시 도전!";
    renderMissionBar();
  }

  // ===== MATTER.JS PHYSICS & STAGE GIMMICKS =====
  function createFruitBody(level, x, y, opts = {}) {
    const tier = TIERS[level];
    const r = tier.radius;
    const clampedX = Math.max(r + 2, Math.min(BOARD_W - r - 2, x));
    const clampedY = Math.min(BOARD_H - r - 1, Math.max(18, y));

    const isFrozen = Boolean(opts.frozen);
    const body = Bodies.circle(clampedX, clampedY, r, {
      isStatic: isFrozen,
      density: 0.0016 + level * 0.00038,
      restitution: 0.16,
      friction: 0.22,
      frictionStatic: 0.30,
      frictionAir: 0.007,
      slop: 0.02,
      label: `fruit_${level}`,
    });

    const meta = {
      body,
      tier,
      level,
      frozen: isFrozen,
      bombTurns: opts.bombTurns || 0,
      lucky: Boolean(opts.lucky),
      bornAt: performance.now(),
      merged: false,
      landedOnce: Boolean(opts.pop || isFrozen),
      scaleX: opts.pop ? 0.45 : 1.0,
      scaleY: opts.pop ? 0.45 : 1.0,
      velScaleX: opts.pop ? 11.5 : 0,
      velScaleY: opts.pop ? 11.5 : 0,
      blinkPhase: Math.random() * 6,
    };
    activeFruits.set(body.id, meta);
    World.add(world, body);
    return meta;
  }

  function thawFrozenFruit(meta) {
    if (!meta || !meta.frozen) return;
    meta.frozen = false;
    Body.setStatic(meta.body, false);
    Body.setVelocity(meta.body, { x: (Math.random() - 0.5) * 2.5, y: -3.2 });
    meta.scaleX = 1.24;
    meta.scaleY = 0.82;
    sfxHook.iceCrack();
    triggerFlash(0.28);
    if (window.SUIKA_3D) {
      window.SUIKA_3D.spawnMergeFX(meta.body.position.x, meta.body.position.y, meta.tier.radius * 1.1, "#38bdf8", 6, 2);
    }
    addPopup(meta.body.position.x, meta.body.position.y - 18, "🧊 CRACK! 해동!", "#0284c7", 1.2);
    recordGoalEvent("thaw");
  }

  function triggerBombExplosion(meta) {
    if (!meta || !activeFruits.has(meta.body.id)) return;
    const bx = meta.body.position.x;
    const by = meta.body.position.y;
    World.remove(world, meta.body);
    activeFruits.delete(meta.body.id);

    hitStopSec = 0.075;
    triggerFlash(0.85);
    speedLinesSec = 0.9;
    sfxHook.bombExplode();
    vibrate([50, 30, 80]);
    if (window.SUIKA_3D) {
      window.SUIKA_3D.triggerBoxShake();
      window.SUIKA_3D.spawnMergeFX(bx, by, 95, "#ef4444", 10, 3);
    }
    addPopup(bx, by - 16, "💥 BOOM!!", "#dc2626", 1.5);
    showCutin("💣 TIME BOMB DETONATED!", "💥 쾅!! 위기 발생!", null, 1.0);

    // Blast nearby fruits upward (creates crazy dramatic danger!)
    activeFruits.forEach((other) => {
      if (other.frozen) return;
      const dx = other.body.position.x - bx;
      const dy = other.body.position.y - by;
      const d = Math.hypot(dx, dy);
      if (d < 210) {
        const k = 1 - d / 210;
        Body.setVelocity(other.body, {
          x: other.body.velocity.x + (dx / Math.max(12, d)) * 6.5 * k,
          y: other.body.velocity.y - (9.2 * k + 2.0),
        });
      }
    });
  }

  function tickAllBombsOnDrop() {
    const exploding = [];
    activeFruits.forEach((meta) => {
      if (meta.bombTurns > 0) {
        meta.bombTurns -= 1;
        if (meta.bombTurns <= 0) exploding.push(meta);
      }
    });
    exploding.forEach(triggerBombExplosion);
  }

  function handleCollisionPair(bodyA, bodyB) {
    const mA = activeFruits.get(bodyA.id);
    const mB = activeFruits.get(bodyB.id);

    // Stage 3D Obstacle Interactions (Pinball Bumper & Emerald Trampoline!)
    const fruitMeta = mA || mB;
    const otherBody = mA ? bodyB : bodyA;
    if (fruitMeta && !fruitMeta.frozen && otherBody) {
      if (otherBody.label === "bumper") {
        const dx = fruitMeta.body.position.x - otherBody.position.x;
        const dy = fruitMeta.body.position.y - otherBody.position.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        Body.setVelocity(fruitMeta.body, { x: (dx / d) * 7.8, y: (dy / d) * 7.8 - 2.2 });
        fruitMeta.scaleX = 1.22;
        fruitMeta.scaleY = 0.80;
        sfxHook.bumperHit();
        if (window.SUIKA_3D) window.SUIKA_3D.spawnLandFX(otherBody.position.x, otherBody.position.y, 26, "#f59e0b");
      } else if (otherBody.label === "trampoline") {
        if (fruitMeta.body.velocity.y > 1.2) {
          Body.setVelocity(fruitMeta.body, { x: fruitMeta.body.velocity.x * 1.15, y: -11.4 });
          fruitMeta.scaleX = 0.78;
          fruitMeta.scaleY = 1.28;
          sfxHook.trampolineBounce();
          if (window.SUIKA_3D) window.SUIKA_3D.spawnLandFX(fruitMeta.body.position.x, BOARD_H - 12, fruitMeta.tier.radius, "#10b981");
        }
      }
    }

    // Weighty landing thump
    [mA, mB].forEach((m) => {
      if (!m || m.frozen) return;
      const spd = Math.hypot(m.body.velocity.x, m.body.velocity.y);
      if (spd > 3.0) {
        m.scaleX = Math.min(1.24, m.scaleX + 0.12);
        m.scaleY = Math.max(0.76, m.scaleY - 0.12);
        if (!m.landedOnce) {
          m.landedOnce = true;
          sfxHook.land(m.level, spd);
          if (window.SUIKA_3D) window.SUIKA_3D.spawnLandFX(m.body.position.x, m.body.position.y, m.tier.radius, m.tier.rimColor);
        }
      }
    });

    if (!mA || !mB) return;
    if (mA.merged || mB.merged) return;
    if (mA.frozen || mB.frozen) return; // Frozen fruits must be thawed first!
    if (mA.level !== mB.level) return;

    mA.merged = true;
    mB.merged = true;
    pendingMerges.push({ mA, mB });
  }

  function activateFeverOverdrive() {
    feverCharge = 0;
    feverTimer = FEVER_DURATION_SEC;
    speedLinesSec = Math.max(speedLinesSec, 1.4);
    triggerFlash(0.72);
    hitStopSec = Math.max(hitStopSec, 0.075);
    sfxHook.feverStart();
    vibrate([30, 20, 50]);

    if (shakeCharges <= hammerCharges && shakeCharges <= swapCharges) shakeCharges += 1;
    else if (hammerCharges <= swapCharges) hammerCharges += 1;
    else swapCharges += 1;
    recordGoalEvent("fever");
    if (!stageCleared) {
      showCutin("⚡ 100% OVERDRIVE · BOOSTER +1!", "🔥 FEVER x2.5!!", "kkoryong", 1.5);
    }
  }

  function processPendingMerges() {
    if (!pendingMerges.length) return;
    const batch = pendingMerges.splice(0, pendingMerges.length);

    for (const { mA, mB } of batch) {
      if (!activeFruits.has(mA.body.id) || !activeFruits.has(mB.body.id)) continue;

      const midX = (mA.body.position.x + mB.body.position.x) * 0.5;
      const midY = (mA.body.position.y + mB.body.position.y) * 0.5;
      const lv = mA.level;
      const defusedBomb = (mA.bombTurns > 0 || mB.bombTurns > 0);
      const hadLucky = Boolean(mA.lucky || mB.lucky);

      World.remove(world, mA.body);
      World.remove(world, mB.body);
      activeFruits.delete(mA.body.id);
      activeFruits.delete(mB.body.id);

      if (defusedBomb) {
        score += 150;
        sfxHook.bombDefuse();
        addPopup(midX, midY - 26, "💣 DEFUSED! +150", "#16a34a", 1.25);
      }
      if (hadLucky) {
        feverCharge = Math.min(100, feverCharge + 35);
        triggerFlash(0.45);
        if (window.SUIKA_3D) window.SUIKA_3D.spawnMergeFX(midX, midY, 68, "#fde047", 9, 3);
        addPopup(midX, midY - 38, "🌟 LUCKY x2! FEVER +35%!", "#ca8a04", 1.3);
      }

      // Thaw any nearby 🧊 Frozen Ice Cage caught in the merge shockwave!
      const thawR = TIERS[Math.min(MAX_LEVEL, lv + 1)].radius + 108;
      activeFruits.forEach((other) => {
        if (!other.frozen) return;
        const d = Math.hypot(other.body.position.x - midX, other.body.position.y - midY);
        if (d <= thawR + other.tier.radius) {
          thawFrozenFruit(other);
        }
      });

      // Combo Chain Tracker
      if (comboTimer > 0) comboCount += 1;
      else comboCount = 1;
      comboTimer = COMBO_WINDOW_SEC;
      if (comboCount > maxCombo) maxCombo = comboCount;
      if (comboCount === 2) recordGoalEvent("combo");

      scoreBumpTimer = 0.22;
      if (scoreCardEl) scoreCardEl.classList.add("is-bump");

      const feverMult = feverTimer > 0 ? 2.5 : (comboCount >= 2 ? Math.min(2.2, 1 + (comboCount - 1) * 0.35) : 1.0);

      if (lv >= MAX_LEVEL) {
        const gain = Math.round(DOUBLE_WATERMELON_BONUS * feverMult);
        score += gain;
        hitStopSec = 0.095;
        speedLinesSec = 2.0;
        triggerFlash(0.95);
        sfxHook.doubleWatermelon();
        vibrate([50, 30, 80]);
        if (window.SUIKA_3D) {
          window.SUIKA_3D.spawnMergeFX(midX, midY, 135, "#fde047", 12, 4);
          window.SUIKA_3D.spawnMergeFX(midX, midY, 100, "#22c55e", 11, 3);
        }
        addPopup(midX, midY - 12, `🍉👑 DOUBLE VANISH! +${gain}`, "#16a34a", 1.45);
        recordGoalEvent("make", 11);
        continue;
      }

      const nextLv = lv + 1;
      const nextTier = TIERS[nextLv];
      const spawned = createFruitBody(nextLv, midX, midY, { pop: true });
      Body.setVelocity(spawned.body, {
        x: (mA.body.velocity.x + mB.body.velocity.x) * 0.22,
        y: Math.max(-3.0, (mA.body.velocity.y + mB.body.velocity.y) * 0.22 - 1.15),
      });

      const pushR = nextTier.radius * 2.35;
      activeFruits.forEach((other) => {
        if (other.body.id === spawned.body.id || other.frozen) return;
        const dx = other.body.position.x - midX;
        const dy = other.body.position.y - midY;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < pushR) {
          const strength = (1 - dist / pushR) * (0.006 + nextLv * 0.0011);
          Body.applyForce(other.body, other.body.position, {
            x: (dx / dist) * strength,
            y: (dy / dist) * strength - 0.0015,
          });
          other.scaleX = 1.12;
          other.scaleY = 0.90;
        }
      });

      const gain = Math.round(nextTier.score * feverMult * (hadLucky ? 2 : 1));
      score += gain;
      sfxHook.merge(nextLv, comboCount, hadLucky);
      if (nextLv >= 7) sfxHook.awaken(nextLv);
      vibrate(Math.min(55, 14 + nextLv * 4 + comboCount * 6));

      if (nextLv >= 4 || comboCount >= 2) {
        hitStopSec = Math.max(hitStopSec, Math.min(0.085, 0.032 + nextLv * 0.004 + (comboCount - 1) * 0.015));
        triggerFlash(Math.min(0.85, 0.22 + nextLv * 0.045 + (comboCount - 1) * 0.14));
      } else {
        triggerFlash(0.14);
      }
      if (comboCount >= 2 || nextLv >= 7) {
        speedLinesSec = Math.max(speedLinesSec, 0.75 + Math.min(0.9, comboCount * 0.2));
      }

      if (window.SUIKA_3D) {
        window.SUIKA_3D.spawnMergeFX(midX, midY, nextTier.radius, nextTier.color, nextLv, comboCount);
      }

      const comboSuffix = comboCount >= 2 ? ` 🔥${comboCount}x!` : "";
      addPopup(midX, midY - nextTier.radius * 0.45, `+${gain}${comboSuffix}`, nextTier.color, 1.05 + Math.min(0.55, nextLv * 0.045 + (comboCount - 1) * 0.12));

      if (feverTimer <= 0) {
        feverCharge = Math.min(100, feverCharge + 10 + nextLv * 2.5 + Math.max(0, comboCount - 1) * 14);
        if (feverCharge >= 100) activateFeverOverdrive();
      }

      const isNewMilestone = nextLv > highestLevelReached;
      if (isNewMilestone) {
        highestLevelReached = nextLv;
        refreshEvoStrip();
      }

      // Check stage mission goals!
      recordGoalEvent("make", nextLv);

      if (!stageCleared) {
        if (nextLv >= 7) {
          if (isNewMilestone) {
            shakeCharges += 1;
            showCutin(`✨ NEW TIER ${nextLv} · 흔들기 +1!`, tierLabel(nextTier), nextTier.charId, 1.45);
          } else {
            showCutin(comboCount >= 2 ? `🔥 ${comboCount} COMBO AWAKEN!!` : "⚡ DRAGON AWAKENING!!", tierLabel(nextTier), nextTier.charId, 1.3);
          }
        } else if (comboCount >= 2 && cutinTimer <= 0.1) {
          const subTxt = comboCount >= 4 ? "ULTRA MEGA CHAIN!!" : comboCount === 3 ? "SUPER CHAIN!!" : "DOUBLE COMBO!!";
          showCutin(subTxt, `🔥 ${comboCount} COMBO! +${gain}`, comboCount >= 3 ? "kkoryong" : null, 1.05);
        }
      }
    }
    saveBoardSnapshot();
    updateHUD();
  }

  function dropHeldFruit(isAutoShot = false) {
    if (gameOver || stageCleared || !canDrop || hammerMode) return;
    if (activeStage && activeStage.limitType === "drops" && dropsLeft <= 0) return;

    // Tick existing stage bombs on every drop!
    tickAllBombsOnDrop();

    const lv = heldLevel;
    const x = clampDropX(dropX, lv);
    const bombTurns = heldIsBomb && activeStage ? (activeStage.bombTurns || 5) : 0;
    const isLucky = heldIsLucky && bombTurns === 0;
    const meta = createFruitBody(lv, x, DROP_Y, { pop: false, bombTurns, lucky: isLucky });
    Body.setVelocity(meta.body, { x: 0, y: 2.8 });

    dropCount += 1;
    if (activeStage && activeStage.limitType === "drops") {
      dropsLeft = Math.max(0, dropsLeft - 1);
      if (dropsLeft === 0) outOfDropsGraceSec = 1.8;
    }

    if (dropCount === 1 && startHint) startHint.classList.add("is-hidden");
    if (isAutoShot) {
      addPopup(x, DROP_Y + 34, "⏱️ AUTO DROP!", "#dc2626", 1.1);
      vibrate([20, 20]);
    } else {
      vibrate(10);
    }

    sfxHook.drop(lv);
    heldLevel = nextLevel;
    nextLevel = pickDropLevel();
    heldIsBomb = Boolean(activeStage && activeStage.bombEveryDrops && ((dropCount + 1) % activeStage.bombEveryDrops === 0));
    heldIsLucky = Boolean(!heldIsBomb && activeStage && activeStage.luckyEveryDrops && ((dropCount + 1) % activeStage.luckyEveryDrops === 0));
    dropX = clampDropX(dropX, heldLevel);
    canDrop = false;
    cooldownTimer = DROP_COOLDOWN_MS / 1000;

    shotClockMax = currentShotClockDuration();
    shotClockRemain = shotClockMax;

    drawNextPreview();
    saveBoardSnapshot();
    updateHUD();
  }

  // ===== 3 STRATEGIC BOOSTERS =====
  function triggerShakeBooster() {
    if (gameOver || stageCleared || shakeCharges <= 0 || shakeCooldown > 0 || activeFruits.size === 0) return;
    shakeCharges -= 1;
    shakeCooldown = 1.0;
    sfxHook.shake();
    vibrate([30, 25, 45]);
    triggerFlash(0.28);
    speedLinesSec = Math.max(speedLinesSec, 0.55);

    if (window.SUIKA_3D) window.SUIKA_3D.triggerBoxShake();
    const dir = Math.random() < 0.5 ? -1 : 1;
    activeFruits.forEach((meta) => {
      if (meta.frozen) return;
      const b = meta.body;
      const massFactor = Math.min(1.75, 0.52 + meta.level * 0.13);
      Body.setVelocity(b, {
        x: b.velocity.x + dir * (4.2 + Math.random() * 3.0) / massFactor,
        y: b.velocity.y - (6.4 + Math.random() * 2.8) / massFactor,
      });
      meta.scaleX = 1.18;
      meta.scaleY = 0.84;
    });
    showCutin("QUAKE BOOST!", getLang() === "vi" ? "📳 LẮC HỘP!!" : "📳 3D 수조 대지진!!", null, 0.85);
    saveBoardSnapshot();
    updateHUD();
  }

  function toggleHammerBooster() {
    if (gameOver || stageCleared || hammerCharges <= 0 || activeFruits.size === 0) return;
    hammerMode = !hammerMode;
    updateHUD();
  }

  function tryHammerHitAt(clientX, clientY) {
    if (!hammerMode || hammerCharges <= 0) return false;
    const rect = stageWrap.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    let bestMeta = null;
    let bestDist = Infinity;
    activeFruits.forEach((meta) => {
      const proj = window.SUIKA_3D ? window.SUIKA_3D.projectToScreen(meta.body.position.x, meta.body.position.y, 0.1) : null;
      const rad = window.SUIKA_3D ? window.SUIKA_3D.projectRadius(meta.body.position.x, meta.body.position.y, meta.tier.radius) : meta.tier.radius;
      if (!proj) return;
      const d = Math.hypot(sx - proj.x, sy - proj.y);
      if (d <= rad * 1.25 && d < bestDist) {
        bestDist = d;
        bestMeta = meta;
      }
    });

    if (!bestMeta) return false;

    hammerCharges -= 1;
    hammerMode = false;
    hitStopSec = 0.055;
    triggerFlash(0.45);
    sfxHook.hammer();
    vibrate(35);

    if (bestMeta.frozen) {
      // Hammer shatters 3D ice cage immediately!
      thawFrozenFruit(bestMeta);
      saveBoardSnapshot();
      updateHUD();
      return true;
    }

    const { x, y } = bestMeta.body.position;
    const tier = bestMeta.tier;
    const wasBomb = bestMeta.bombTurns > 0;
    World.remove(world, bestMeta.body);
    activeFruits.delete(bestMeta.body.id);

    if (window.SUIKA_3D) {
      window.SUIKA_3D.spawnMergeFX(x, y, tier.radius * 1.25, wasBomb ? "#22c55e" : "#f43f5e", Math.max(5, tier.level), 2);
    }
    if (wasBomb) {
      score += 150;
      addPopup(x, y - 12, "🔨💣 DEFUSED! +150", "#16a34a", 1.3);
    } else {
      addPopup(x, y - 10, "🔨 SMASH POP!!", "#f43f5e", 1.28);
    }
    saveBoardSnapshot();
    updateHUD();
    return true;
  }

  function triggerSwapBooster() {
    if (gameOver || stageCleared || swapCharges <= 0 || !canDrop) return;
    swapCharges -= 1;
    const tmp = heldLevel;
    heldLevel = nextLevel;
    nextLevel = tmp;
    dropX = clampDropX(dropX, heldLevel);
    shotClockRemain = Math.min(shotClockMax, shotClockRemain + 1.5);
    sfxHook.swap();
    vibrate(12);
    drawNextPreview();
    saveBoardSnapshot();
    updateHUD();
  }

  // ===== GAME OVER / MISSION FAIL =====
  function triggerGameOver(reason = "overflow") {
    if (gameOver || stageCleared) return;
    gameOver = true;
    hammerMode = false;
    triggerFlash(0.8);
    sfxHook.gameOver();
    vibrate([60, 40, 100]);

    const isNewBest = score > 0 && score >= bestScore;
    if (isNewBest && window.SUIKA_3D) {
      window.SUIKA_3D.spawnMergeFX(130, 230, 85, "#fde047", 11, 3);
      window.SUIKA_3D.spawnMergeFX(290, 210, 85, "#ec4899", 11, 3);
    }
    const topTier = TIERS[highestLevelReached] || TIERS[1];

    if (activeStage) {
      goBadgeEl.textContent = reason === "time"
        ? "⏱️ TIME UP! 미션 실패!"
        : reason === "drops"
          ? "🎯 드롭 소진! 아쉽다!"
          : `💥 STAGE ${activeStage.id} 실패!`;
    } else {
      goBadgeEl.textContent = "💥 GAME OVER!";
    }
    goBestTierEl.textContent = getLang() === "vi"
      ? `Cao nhất: ${tierLabel(topTier)}`
      : `최고 진화: ${tierLabel(topTier)}`;
    goScoreEl.textContent = score.toLocaleString();
    goBestEl.textContent = bestScore.toLocaleString();
    goComboEl.textContent = `${maxCombo}x`;
    goNewBestEl.hidden = !isNewBest;

    const charKey = topTier.charId || "kkoryong";
    goCharImg.src = `assets/chars/${charKey}.png`;

    gameoverOverlay.hidden = false;
    dangerPill.hidden = true;
    shotClockPill.hidden = true;
    heroCutin.hidden = true;
    clearBoardSnapshot();
    updateHUD();
  }

  // ===== REAL-TIME MID-STAGE BOARD AUTO-SAVE & RESUME =====
  function saveBoardSnapshot() {
    if (gameOver || stageCleared || dropCount === 0) return;
    try {
      const snap = {
        stageId: currentStageId,
        score,
        dropCount,
        dropsLeft,
        timeLeftSec: Number(timeLeftSec.toFixed(1)),
        goalProgress: goalProgress.slice(),
        heldLevel,
        nextLevel,
        heldIsBomb,
        heldIsLucky,
        highestLevelReached,
        maxCombo,
        feverCharge: Math.round(feverCharge),
        boosters: { shake: shakeCharges, hammer: hammerCharges, swap: swapCharges },
        fruits: Array.from(activeFruits.values()).map((m) => ({
          level: m.level,
          x: Math.round(m.body.position.x),
          y: Math.round(m.body.position.y),
          frozen: m.frozen,
          bombTurns: m.bombTurns,
          lucky: m.lucky,
        })),
        savedAt: Date.now(),
      };
      localStorage.setItem(BOARD_SAVE_KEY, JSON.stringify(snap));
    } catch (_) {}
  }

  function loadBoardSnapshot() {
    try {
      const raw = localStorage.getItem(BOARD_SAVE_KEY);
      if (!raw) return null;
      const snap = JSON.parse(raw);
      if (!snap || !Array.isArray(snap.fruits) || snap.fruits.length === 0) return null;
      return snap;
    } catch (_) {
      return null;
    }
  }

  function restoreFromSnapshot(snap) {
    if (!snap) return false;
    // Enforce strict unlock guard on restored stage too!
    if (snap.stageId > 0 && snap.stageId > stageProgress.unlockedStage) return false;
    currentStageId = snap.stageId;
    activeStage = snap.stageId > 0 ? getStageById(snap.stageId) : null;
    initGame({ skipPreSpawn: true, skipIntroCutin: true, keepSnapshot: true });

    score = snap.score || 0;
    dropCount = snap.dropCount || 1;
    if (activeStage && activeStage.limitType === "drops") dropsLeft = Math.max(1, snap.dropsLeft || 1);
    if (activeStage && activeStage.limitType === "time") timeLeftSec = Math.max(5, snap.timeLeftSec || 15);
    if (Array.isArray(snap.goalProgress) && activeStage) {
      goalProgress = activeStage.goals.map((_, idx) => snap.goalProgress[idx] || 0);
    }
    heldLevel = Math.max(1, Math.min(5, snap.heldLevel || 1));
    nextLevel = Math.max(1, Math.min(5, snap.nextLevel || 2));
    heldIsBomb = Boolean(snap.heldIsBomb);
    heldIsLucky = Boolean(snap.heldIsLucky);
    highestLevelReached = Math.max(1, Math.min(MAX_LEVEL, snap.highestLevelReached || 1));
    maxCombo = snap.maxCombo || 0;
    feverCharge = Math.min(99, snap.feverCharge || 0);
    if (snap.boosters) {
      shakeCharges = snap.boosters.shake ?? shakeCharges;
      hammerCharges = snap.boosters.hammer ?? hammerCharges;
      swapCharges = snap.boosters.swap ?? swapCharges;
    }

    for (const f of snap.fruits) {
      if (f.level >= 1 && f.level <= MAX_LEVEL) {
        const m = createFruitBody(f.level, f.x, f.y, {
          pop: false,
          frozen: Boolean(f.frozen),
          bombTurns: f.bombTurns || 0,
          lucky: Boolean(f.lucky),
        });
        m.bornAt -= 3000;
      }
    }
    if (startHint) startHint.classList.add("is-hidden");
    refreshEvoStrip();
    drawNextPreview();
    updateHUD();
    showCutin(
      "💾 AUTO-SAVED GAME",
      getLang() === "vi" ? "Tiếp tục ván chơi!" : "저장된 판 이어하기!",
      null,
      1.25
    );
    return true;
  }

  // ===== START STAGE / INFINITE MODE (STRICT SEQUENTIAL LOCK!) =====
  function startStage(stageId, opts = {}) {
    if (stageId > 0 && !opts.force && stageId > stageProgress.unlockedStage) {
      return false;
    }
    currentStageId = stageId;
    activeStage = stageId > 0 ? getStageById(stageId) : null;
    stageProgress.lastStageId = currentStageId;
    saveProgress();
    clearBoardSnapshot();
    initGame();
    return true;
  }

  function initGame(opts = {}) {
    if (!opts.keepSnapshot) clearBoardSnapshot();
    if (engine) {
      World.clear(engine.world, false);
      Engine.clear(engine);
    }
    activeFruits.clear();
    pendingMerges = [];
    nearMissPairs = [];
    popups.length = 0;

    engine = Engine.create({
      positionIterations: 10,
      velocityIterations: 8,
      enableSleeping: false,
    });
    engine.gravity.x = 0;
    engine.gravity.y = 2.08;
    world = engine.world;

    // Static Container Walls
    const wallOpts = { isStatic: true, friction: 0.32, restitution: 0.12 };
    World.add(world, [
      Bodies.rectangle(-WALL_T * 0.5, BOARD_H * 0.5, WALL_T, BOARD_H + 300, wallOpts),
      Bodies.rectangle(BOARD_W + WALL_T * 0.5, BOARD_H * 0.5, WALL_T, BOARD_H + 300, wallOpts),
      Bodies.rectangle(BOARD_W * 0.5, BOARD_H + WALL_T * 0.5, BOARD_W + WALL_T * 2, WALL_T, wallOpts),
    ]);

    // Build Stage-Specific Physics Obstacles!
    if (activeStage) {
      (activeStage.bumpers || []).forEach((bm) => {
        World.add(world, Bodies.circle(bm.x, bm.y, bm.r, { isStatic: true, restitution: 1.05, friction: 0.05, label: "bumper" }));
      });
      (activeStage.slopes || []).forEach((sl) => {
        World.add(world, Bodies.rectangle(sl.x, sl.y, sl.w, sl.h, { isStatic: true, angle: sl.angle, friction: 0.12, restitution: 0.15, label: "slope" }));
      });
      (activeStage.trampolines || []).forEach((tr) => {
        World.add(world, Bodies.rectangle(tr.x, tr.y, tr.w, tr.h, { isStatic: true, restitution: 1.1, friction: 0.1, label: "trampoline" }));
      });
    }

    Events.on(engine, "collisionStart", (ev) => {
      for (const pair of ev.pairs) {
        handleCollisionPair(pair.bodyA, pair.bodyB);
      }
    });

    if (window.SUIKA_3D) {
      window.SUIKA_3D.clearAllFruits();
      window.SUIKA_3D.setStageGeometry(activeStage);
    }
    if (stageWrap) {
      const th = activeStage && activeStage.theme ? activeStage.theme : null;
      stageWrap.style.background = (th && th.bg)
        ? th.bg
        : "linear-gradient(180deg, #1d75c8 0%, #7dd3fc 36%, #fde68a 74%, #f9a8d4 100%)";
      stageWrap.style.setProperty("--stage-glow", (th && th.frameGlow) ? th.frameGlow : "rgba(244, 114, 182, 0.32)");
      document.body.style.background = (th && th.pageBg)
        ? th.pageBg
        : "radial-gradient(circle at 18% 0%, #fff1f2 0%, #fde8d8 42%, #fbcfe8 100%)";
    }

    score = 0;
    dropCount = 0;
    highestLevelReached = 1;
    gameOver = false;
    stageCleared = false;
    stageElapsedSec = 0;
    outOfDropsGraceSec = 0;
    waveTilt = 0;

    hitStopSec = 0;
    flashAlpha = 0;
    speedLinesSec = 0;
    cutinTimer = 0;
    dangerSec = 0;
    tensionLevel = 0;
    dangerFruitId = null;

    comboCount = 0;
    maxCombo = 0;
    comboTimer = 0;
    feverCharge = 0;
    feverTimer = 0;

    if (activeStage) {
      goalProgress = activeStage.goals.map(() => 0);
      dropsLeft = activeStage.limitType === "drops" ? activeStage.limitVal : 999;
      timeLeftSec = activeStage.limitType === "time" ? activeStage.limitVal : 0;
      shakeCharges = activeStage.boosters.shake;
      hammerCharges = activeStage.boosters.hammer;
      swapCharges = activeStage.boosters.swap;

      // Pre-spawn stage puzzle setup (skip if restoring mid-stage saved board!)
      if (!opts.skipPreSpawn) {
        (activeStage.preSpawn || []).forEach((ps) => {
          const m = createFruitBody(ps.level, ps.x, ps.y, {
            pop: false,
            frozen: Boolean(ps.frozen),
            bombTurns: ps.bombTurns || 0,
            lucky: Boolean(ps.lucky),
          });
          m.bornAt -= 3000;
          if (ps.level > highestLevelReached) highestLevelReached = ps.level;
        });
      }
    } else {
      goalProgress = [];
      dropsLeft = 999;
      timeLeftSec = 0;
      shakeCharges = 3;
      hammerCharges = 2;
      swapCharges = 3;
    }

    hammerMode = false;
    shakeCooldown = 0;

    heldLevel = pickDropLevel();
    nextLevel = pickDropLevel();
    heldIsBomb = false;
    heldIsLucky = false;
    dropX = BOARD_W * 0.5;
    canDrop = true;
    cooldownTimer = 0;

    shotClockMax = currentShotClockDuration();
    shotClockRemain = shotClockMax;

    gameoverOverlay.hidden = true;
    stageClearOverlay.hidden = true;
    dangerPill.hidden = true;
    shotClockPill.hidden = true;
    heroCutin.hidden = true;
    if (startHint) startHint.classList.remove("is-hidden");

    refreshEvoStrip();
    updateLanguageUI();
    drawNextPreview();
    updateHUD();

    if (activeStage && !opts.skipIntroCutin) {
      showCutin(
        `STAGE ${activeStage.id} · ${activeStage.limitType === "drops" ? `🎯 ${activeStage.limitVal}회` : `⏱️ ${activeStage.limitVal}초`}`,
        `${activeStage.icon} ${getLang() === "vi" ? activeStage.desc.vi : activeStage.desc.ko}`,
        null,
        1.65
      );
    }
  }

  // ===== FIXED-STEP SIMULATION =====
  function stepSimulation(dt) {
    if (flashAlpha > 0) {
      flashAlpha = Math.max(0, flashAlpha - dt * 3.8);
      if (impactFlashEl) impactFlashEl.style.opacity = flashAlpha.toFixed(3);
    }
    if (speedLinesSec > 0) speedLinesSec = Math.max(0, speedLinesSec - dt);
    if (cutinTimer > 0) {
      cutinTimer -= dt;
      if (cutinTimer <= 0 && heroCutin) heroCutin.hidden = true;
    }
    if (scoreBumpTimer > 0) {
      scoreBumpTimer -= dt;
      if (scoreBumpTimer <= 0 && scoreCardEl) scoreCardEl.classList.remove("is-bump");
    }

    if (gameOver || stageCleared) return;

    if (hitStopSec > 0) {
      hitStopSec = Math.max(0, hitStopSec - dt);
      return;
    }

    stageElapsedSec += dt;

    // 🌊 Wave Gravity Gimmick (Stage 6 & Stage 10 Boss!)
    if (activeStage && activeStage.waveStrength) {
      const gx = Math.sin(stageElapsedSec * 0.72) * activeStage.waveStrength;
      engine.gravity.x = gx;
      waveTilt = -gx * 0.085;
    } else {
      engine.gravity.x = 0;
      waveTilt = 0;
    }

    // ⏱️ Stage Time-Attack Countdown!
    if (activeStage && activeStage.limitType === "time" && dropCount >= 1) {
      timeLeftSec = Math.max(0, timeLeftSec - dt);
      renderMissionBar();
      if (timeLeftSec <= 0) {
        triggerGameOver("time");
        return;
      }
    }

    // Out-of-drops grace window so last drop can finish chain-merging!
    if (activeStage && activeStage.limitType === "drops" && dropsLeft <= 0) {
      outOfDropsGraceSec -= dt;
      if (outOfDropsGraceSec <= 0 && !stageCleared) {
        triggerGameOver("drops");
        return;
      }
    }

    if (cooldownTimer > 0) {
      cooldownTimer -= dt;
      if (cooldownTimer <= 0) {
        canDrop = true;
        updateHUD();
      }
    }
    if (shakeCooldown > 0) {
      shakeCooldown = Math.max(0, shakeCooldown - dt);
      if (shakeCooldown === 0) updateHUD();
    }
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) comboCount = 0;
    }
    if (feverTimer > 0) {
      feverTimer = Math.max(0, feverTimer - dt);
      updateHUD();
    }

    // ⏱️ Shot Clock Tension Timer
    if (dropCount >= 1 && canDrop && !hammerMode && (!activeStage || activeStage.limitType !== "drops" || dropsLeft > 0)) {
      const prevCeil = Math.ceil(shotClockRemain);
      shotClockRemain -= dt;
      const curCeil = Math.ceil(shotClockRemain);
      if (curCeil >= 1 && curCeil <= 3 && curCeil < prevCeil) {
        sfxHook.shotTick(curCeil);
      }
      if (shotClockRemain <= 2.6 && shotClockRemain > 0) {
        shotClockPill.hidden = false;
        shotClockPill.textContent = `⏱️ ${shotClockRemain.toFixed(1)}s!!`;
      } else {
        shotClockPill.hidden = true;
      }
      if (shotClockRemain <= 0) {
        shotClockPill.hidden = true;
        dropHeldFruit(true);
      }
    } else {
      shotClockPill.hidden = true;
    }

    Engine.update(engine, dt * 1000);
    processPendingMerges();

    // Near-miss sparks + FEVER magnetic pull
    nearMissPairs = [];
    const list = Array.from(activeFruits.values());
    for (let i = 0; i < list.length; i += 1) {
      const a = list[i];
      if (a.frozen) continue;
      for (let j = i + 1; j < list.length; j += 1) {
        const b = list[j];
        if (b.frozen || a.level !== b.level) continue;
        const dx = b.body.position.x - a.body.position.x;
        const dy = b.body.position.y - a.body.position.y;
        const dist = Math.hypot(dx, dy);
        const gap = dist - (a.tier.radius + b.tier.radius);
        if (gap > -2 && gap < 22) {
          nearMissPairs.push({ a, b, gap });
          if (feverTimer > 0 && dist > 1) {
            const pull = 0.0022;
            Body.applyForce(a.body, a.body.position, { x: (dx / dist) * pull, y: (dy / dist) * pull });
            Body.applyForce(b.body, b.body.position, { x: (-dx / dist) * pull, y: (-dy / dist) * pull });
          }
        }
      }
    }

    const nowMs = performance.now();
    let highestSettledTopY = BOARD_H;
    let highestOverMeta = null;

    activeFruits.forEach((meta) => {
      const k = 175;
      const damp = 13.5;
      const ax = (1.0 - meta.scaleX) * k - meta.velScaleX * damp;
      const ay = (1.0 - meta.scaleY) * k - meta.velScaleY * damp;
      meta.velScaleX += ax * dt;
      meta.velScaleY += ay * dt;
      meta.scaleX = Math.max(0.42, Math.min(1.48, meta.scaleX + meta.velScaleX * dt));
      meta.scaleY = Math.max(0.42, Math.min(1.48, meta.scaleY + meta.velScaleY * dt));

      const ageMs = nowMs - meta.bornAt;
      if (ageMs > BORN_GRACE_MS && !meta.frozen) {
        const topY = meta.body.position.y - meta.tier.radius;
        if (topY < highestSettledTopY) highestSettledTopY = topY;
        if (topY < DANGER_Y && (!highestOverMeta || topY < highestOverMeta.body.position.y - highestOverMeta.tier.radius)) {
          highestOverMeta = meta;
        }
      }
    });

    const fillRatio = Math.max(0, Math.min(1, (BOARD_H - highestSettledTopY) / (BOARD_H - DANGER_Y)));
    const targetTension = fillRatio > 0.58 ? Math.min(1, (fillRatio - 0.58) / 0.42) : 0;
    tensionLevel += (targetTension - tensionLevel) * Math.min(1, dt * 6);

    if (highestOverMeta) {
      dangerFruitId = highestOverMeta.body.id;
      dangerSec += dt;
      tensionLevel = 1.0;
      sfxHook.dangerWarning(1.0);
      const remain = Math.max(0, DANGER_LIMIT_SEC - dangerSec);
      dangerPill.hidden = false;
      dangerPill.textContent = `🚨 DANGER ${remain.toFixed(1)}s!`;
      if (dangerSec >= DANGER_LIMIT_SEC) {
        triggerGameOver("overflow");
      }
    } else {
      dangerFruitId = null;
      dangerSec = Math.max(0, dangerSec - dt * 2.4);
      if (dangerSec <= 0.05) dangerPill.hidden = true;
      if (tensionLevel >= 0.78) sfxHook.dangerWarning(tensionLevel);
    }

    if (tensionVignetteEl) {
      if (tensionLevel > 0.05) {
        const pulse = 0.55 + Math.abs(Math.sin(nowMs * 0.009 * (1 + tensionLevel))) * 0.45;
        tensionVignetteEl.style.opacity = (tensionLevel * pulse * 0.92).toFixed(3);
      } else {
        tensionVignetteEl.style.opacity = "0";
      }
    }
    stageWrap.classList.toggle("is-danger", dangerSec > 0 || tensionLevel >= 0.72);

    for (let i = popups.length - 1; i >= 0; i -= 1) {
      popups[i].age += dt;
      popups[i].y -= 42 * dt;
      if (popups[i].age >= popups[i].maxAge) popups.splice(i, 1);
    }
  }

  // ===== RETINA 2D OVERLAY RENDERER =====
  function syncFxCanvasSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = stageWrap.clientWidth || 400;
    const h = stageWrap.clientHeight || 500;
    const tw = Math.round(w * dpr);
    const th = Math.round(h * dpr);
    if (fxCanvas.width !== tw || fxCanvas.height !== th) {
      fxCanvas.width = tw;
      fxCanvas.height = th;
    }
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function drawAnimeSpeedLines(ctx, w, h, tNow, intensity) {
    ctx.save();
    const cx = w * 0.5;
    const cy = h * 0.48;
    const maxR = Math.hypot(w, h) * 0.65;
    const rays = 28;
    for (let i = 0; i < rays; i += 1) {
      const a = (i / rays) * Math.PI * 2 + Math.sin(tNow * 14 + i) * 0.04;
      const inner = maxR * (0.42 + ((i * 37) % 10) * 0.025);
      ctx.strokeStyle = i % 2 === 0
        ? `rgba(255, 255, 255, ${0.42 * intensity})`
        : `rgba(254, 240, 138, ${0.38 * intensity})`;
      ctx.lineWidth = 2.5 + (i % 3) * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawKawaiiFace(ctx, x, y, r, angle, blink, level, isPanicking, tNow) {
    ctx.save();
    const jitterX = isPanicking ? Math.sin(tNow * 55) * 1.6 : 0;
    ctx.translate(x + jitterX, y);
    ctx.rotate(angle * 0.42);
    const eyeOffX = r * 0.28;
    const eyeY = -r * 0.04;
    const eyeR = Math.max(1.9, r * 0.115);

    if (isPanicking) {
      [-eyeOffX, eyeOffX].forEach((ex) => {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#2b1810";
        ctx.lineWidth = Math.max(1.3, r * 0.055);
        ctx.beginPath();
        ctx.arc(ex, eyeY, eyeR * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#2b1810";
        ctx.beginPath();
        ctx.arc(ex, eyeY, eyeR * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#991b1b";
      ctx.beginPath();
      ctx.ellipse(0, eyeY + eyeR * 1.45, eyeR * 0.72, eyeR * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      const dropY = -r * 0.55 + ((tNow * 18) % 8);
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.52, dropY - eyeR * 1.2);
      ctx.quadraticCurveTo(r * 0.52 + eyeR * 0.9, dropY + eyeR * 0.6, r * 0.52, dropY + eyeR * 1.0);
      ctx.quadraticCurveTo(r * 0.52 - eyeR * 0.9, dropY + eyeR * 0.6, r * 0.52, dropY - eyeR * 1.2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.fillStyle = "rgba(255, 182, 193, 0.65)";
    ctx.beginPath();
    ctx.ellipse(-eyeOffX * 1.45, eyeY + eyeR * 1.15, eyeR * 1.15, eyeR * 0.72, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeOffX * 1.45, eyeY + eyeR * 1.15, eyeR * 1.15, eyeR * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2b1810";
    ctx.strokeStyle = "#2b1810";
    ctx.lineWidth = Math.max(1.4, r * 0.065);
    ctx.lineCap = "round";
    if (blink) {
      [-eyeOffX, eyeOffX].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, eyeY + eyeR * 0.2, eyeR * 0.95, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      });
    } else {
      [-eyeOffX, eyeOffX].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2b1810";
      });
    }

    ctx.beginPath();
    ctx.arc(0, eyeY + eyeR * 0.88, eyeR * (level === 5 ? 1.12 : 0.95), 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function drawDragonInCrystalOrb(ctx, x, y, r, angle, tier, tNow, isPanicking) {
    const img = CHAR_IMGS[tier.charId];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const jitterX = isPanicking ? Math.sin(tNow * 52) * 2.0 : 0;
    ctx.save();
    ctx.translate(x + jitterX, y);
    ctx.rotate(Math.sin(angle) * 0.14);

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.90, 0, Math.PI * 2);
    ctx.clip();

    const drawSize = r * 1.66;
    const bob = Math.sin(tNow * 3.0 + tier.level) * (r * 0.04);
    ctx.drawImage(img, -drawSize * 0.5, -drawSize * 0.5 + bob, drawSize, drawSize);

    const domeGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.42, r * 0.08, 0, 0, r * 0.92);
    domeGrad.addColorStop(0, "rgba(255, 255, 255, 0.52)");
    domeGrad.addColorStop(0.32, "rgba(255, 255, 255, 0.10)");
    domeGrad.addColorStop(0.78, "rgba(255, 255, 255, 0.0)");
    domeGrad.addColorStop(1, "rgba(255, 255, 255, 0.28)");
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.90, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const badgeTxt = isPanicking ? "💦" : tier.badge;
    if (badgeTxt && r >= 22) {
      ctx.save();
      ctx.font = `900 ${Math.round(Math.max(12, r * 0.32))}px 'Pretendard', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const bx = x + r * 0.58;
      const by = y - r * 0.56 + Math.sin(tNow * 5 + tier.level) * 2.5;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      ctx.strokeText(badgeTxt, bx, by);
      ctx.fillStyle = tier.level === 7 ? "#6366f1" : "#ea580c";
      ctx.fillText(badgeTxt, bx, by);
      ctx.restore();
    }
  }

  function renderFrame(dt) {
    const tNow = performance.now() * 0.001;
    const fruitsArr = [];
    activeFruits.forEach((meta) => {
      fruitsArr.push({
        id: meta.body.id,
        x: meta.body.position.x,
        y: meta.body.position.y,
        angle: meta.body.angle,
        tier: meta.tier,
        frozen: meta.frozen,
        bombTurns: meta.bombTurns,
        lucky: meta.lucky,
        scaleX: meta.scaleX,
        scaleY: meta.scaleY,
        blinkPhase: meta.blinkPhase,
        bornAt: meta.bornAt,
      });
    });

    const heldTier = TIERS[heldLevel];
    const ghostLandingY = computeGhostLandingY(dropX, heldTier.radius);

    if (window.SUIKA_3D && window.SUIKA_3D.isReady()) {
      window.SUIKA_3D.render({
        fruits: fruitsArr,
        dropX,
        dropY: DROP_Y,
        heldTier,
        canDrop: canDrop && !stageCleared && (!activeStage || activeStage.limitType !== "drops" || dropsLeft > 0),
        ghostLandingY,
        gameOver: gameOver || stageCleared,
        dangerRatio: dangerSec / DANGER_LIMIT_SEC,
        tensionLevel,
        feverActive: feverTimer > 0 && !gameOver && !stageCleared,
        shotClockRemain: dropCount >= 1 ? shotClockRemain : 99,
        waveTilt,
      }, dt);
    }

    const { w, h } = syncFxCanvasSize();
    fctx.clearRect(0, 0, w, h);

    if (window.SUIKA_3D && window.SUIKA_3D.isReady()) {
      if (speedLinesSec > 0 || feverTimer > 0) {
        const str = feverTimer > 0 ? 0.65 : Math.min(1, speedLinesSec * 1.4);
        drawAnimeSpeedLines(fctx, w, h, tNow, str);
      }

      // Held fruit face + Bomb warning + Shot Clock ring
      if (canDrop && !gameOver && !stageCleared && heldTier) {
        const hp = window.SUIKA_3D.projectToScreen(dropX, DROP_Y, heldTier.radius * 0.02 * 0.72);
        const hr = window.SUIKA_3D.projectRadius(dropX, DROP_Y, heldTier.radius);
        if (hp) {
          const shotUrgent = dropCount >= 1 && shotClockRemain <= 2.5;
          if (heldTier.level <= 6) {
            drawKawaiiFace(fctx, hp.x, hp.y, hr, 0, false, heldTier.level, shotUrgent, tNow);
          }
          if (heldIsBomb) {
            fctx.save();
            fctx.font = "900 13px 'Pretendard', sans-serif";
            fctx.textAlign = "center";
            fctx.lineWidth = 3;
            fctx.strokeStyle = "#fff";
            fctx.strokeText("💣 NEXT BOMB!", hp.x, hp.y - hr - 10);
            fctx.fillStyle = "#dc2626";
            fctx.fillText("💣 NEXT BOMB!", hp.x, hp.y - hr - 10);
            fctx.restore();
          } else if (heldIsLucky) {
            fctx.save();
            fctx.font = "900 13px 'Pretendard', sans-serif";
            fctx.textAlign = "center";
            fctx.lineWidth = 3;
            fctx.strokeStyle = "#fff";
            fctx.strokeText("🌟 LUCKY 2x!", hp.x, hp.y - hr - 10);
            fctx.fillStyle = "#ca8a04";
            fctx.fillText("🌟 LUCKY 2x!", hp.x, hp.y - hr - 10);
            fctx.restore();
          }
          if (dropCount >= 1 && shotClockRemain < shotClockMax - 0.8) {
            const ratio = Math.max(0, shotClockRemain / shotClockMax);
            fctx.save();
            fctx.strokeStyle = ratio < 0.38 ? "#ef4444" : "#f59e0b";
            fctx.lineWidth = 3.5;
            fctx.beginPath();
            fctx.arc(hp.x, hp.y, hr + 7, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
            fctx.stroke();
            fctx.restore();
          }
        }
      }

      // Near-Miss Electric Merge Sparks
      for (const pair of nearMissPairs) {
        const pA = window.SUIKA_3D.projectToScreen(pair.a.body.position.x, pair.a.body.position.y, 0.3);
        const pB = window.SUIKA_3D.projectToScreen(pair.b.body.position.x, pair.b.body.position.y, 0.3);
        if (!pA || !pB) continue;
        const mx = (pA.x + pB.x) * 0.5 + Math.sin(tNow * 60) * 5;
        const my = (pA.y + pB.y) * 0.5 + Math.cos(tNow * 55) * 5;
        fctx.save();
        fctx.strokeStyle = "#fef08a";
        fctx.shadowColor = "#f59e0b";
        fctx.shadowBlur = 10;
        fctx.lineWidth = 3;
        fctx.beginPath();
        fctx.moveTo(pA.x, pA.y);
        fctx.lineTo(mx, my);
        fctx.lineTo(pB.x, pB.y);
        fctx.stroke();
        fctx.restore();
      }

      // Active fruits inside 3D Glass Box
      const nowMs = performance.now();
      for (const item of fruitsArr) {
        const zFront = item.tier.level >= 7 ? 0.12 : item.tier.radius * 0.02 * 0.78;
        const proj = window.SUIKA_3D.projectToScreen(item.x, item.y, zFront);
        if (!proj) continue;
        const rad = window.SUIKA_3D.projectRadius(item.x, item.y, item.tier.radius) * ((item.scaleX + item.scaleY) * 0.5);

        const isSettledHigh = !item.frozen && (nowMs - item.bornAt > BORN_GRACE_MS) && (item.y - item.tier.radius < DANGER_Y + 95);
        const isPanicking = Boolean(isSettledHigh && (tensionLevel > 0.35 || item.id === dangerFruitId));

        if (item.tier.level >= 7 && item.tier.charId) {
          drawDragonInCrystalOrb(fctx, proj.x, proj.y, rad, item.angle, item.tier, tNow, isPanicking);
        } else {
          const blink = ((tNow + item.blinkPhase) % 4.2) < 0.14;
          drawKawaiiFace(fctx, proj.x, proj.y, rad, item.angle, blink, item.tier.level, isPanicking, tNow);
        }

        // 🧊 Crisp Frost Badge on Frozen Fruits!
        if (item.frozen) {
          fctx.save();
          fctx.font = `900 ${Math.round(Math.max(13, rad * 0.42))}px 'Pretendard', sans-serif`;
          fctx.textAlign = "center";
          fctx.textBaseline = "middle";
          fctx.lineWidth = 3.5;
          fctx.strokeStyle = "rgba(255,255,255,0.95)";
          fctx.strokeText("❄️", proj.x - rad * 0.58, proj.y - rad * 0.58);
          fctx.fillStyle = "#0284c7";
          fctx.fillText("❄️", proj.x - rad * 0.58, proj.y - rad * 0.58);
          fctx.restore();
        }

        // 🌟 Sparkling Lucky Star 2x Pill!
        if (item.lucky) {
          const pulse = 1 + Math.abs(Math.sin(tNow * 8)) * 0.14;
          fctx.save();
          fctx.translate(proj.x, proj.y - rad * 0.88);
          fctx.scale(pulse, pulse);
          fctx.fillStyle = "#fef08a";
          fctx.strokeStyle = "#ca8a04";
          fctx.lineWidth = 2;
          fctx.beginPath();
          fctx.roundRect(-24, -10, 48, 20, 10);
          fctx.fill();
          fctx.stroke();
          fctx.fillStyle = "#854d0e";
          fctx.font = "900 11px 'Pretendard', sans-serif";
          fctx.textAlign = "center";
          fctx.textBaseline = "middle";
          fctx.fillText("🌟 2x", 0, 1);
          fctx.restore();
        }

        // 💣 Pulsing Time-Bomb Countdown Pill!
        if (item.bombTurns > 0) {
          const urgent = item.bombTurns <= 2;
          const pulse = urgent ? 1 + Math.abs(Math.sin(tNow * 16)) * 0.18 : 1;
          fctx.save();
          fctx.translate(proj.x, proj.y - rad * 0.92);
          fctx.scale(pulse, pulse);
          fctx.fillStyle = urgent ? "#dc2626" : "#1e293b";
          fctx.strokeStyle = urgent ? "#fef08a" : "#f97316";
          fctx.lineWidth = 2.5;
          fctx.beginPath();
          fctx.roundRect(-24, -12, 48, 24, 12);
          fctx.fill();
          fctx.stroke();
          fctx.fillStyle = "#ffffff";
          fctx.font = "900 13px 'Pretendard', sans-serif";
          fctx.textAlign = "center";
          fctx.textBaseline = "middle";
          fctx.fillText(`💣${item.bombTurns}`, 0, 1);
          fctx.restore();
        }

        // Blazing Crimson Danger Countdown Ring
        if (item.id === dangerFruitId && dangerSec > 0) {
          const remainRatio = Math.max(0, 1 - dangerSec / DANGER_LIMIT_SEC);
          fctx.save();
          fctx.strokeStyle = "#ef4444";
          fctx.lineWidth = 5;
          fctx.shadowColor = "#dc2626";
          fctx.shadowBlur = 12;
          fctx.beginPath();
          fctx.arc(proj.x, proj.y, rad + 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * remainRatio);
          fctx.stroke();
          fctx.restore();
        }

        // Hammer Target Reticle
        if (hammerMode) {
          fctx.save();
          fctx.strokeStyle = item.frozen ? "#0ea5e9" : "rgba(244, 63, 94, 0.95)";
          fctx.lineWidth = 2.8;
          fctx.setLineDash([5, 4]);
          fctx.beginPath();
          fctx.arc(proj.x, proj.y, rad + 4, 0, Math.PI * 2);
          fctx.stroke();
          fctx.restore();
        }
      }

      // Floating Score & Combo Popups
      for (const pop of popups) {
        const p = pop.age / pop.maxAge;
        const proj = window.SUIKA_3D.projectToScreen(pop.x, pop.y, 0.85);
        if (!proj) continue;
        fctx.save();
        fctx.globalAlpha = Math.max(0, 1 - p * p);
        const sc = pop.scale * (1 + Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * 0.24);
        fctx.font = `900 ${Math.round(18 * sc)}px 'Pretendard', sans-serif`;
        fctx.textAlign = "center";
        fctx.textBaseline = "middle";
        fctx.lineWidth = 5;
        fctx.strokeStyle = "rgba(255,255,255,0.98)";
        fctx.strokeText(pop.text, proj.x, proj.y);
        fctx.fillStyle = pop.color;
        fctx.fillText(pop.text, proj.x, proj.y);
        fctx.restore();
      }
    }
  }

  // ===== INPUT CONTROLS =====
  function screenXToBoardX(clientX) {
    if (window.SUIKA_3D && window.SUIKA_3D.isReady()) {
      const leftEdge = window.SUIKA_3D.projectToScreen(0, DROP_Y, 0);
      const rightEdge = window.SUIKA_3D.projectToScreen(BOARD_W, DROP_Y, 0);
      const rect = stageWrap.getBoundingClientRect();
      if (leftEdge && rightEdge && rightEdge.x > leftEdge.x + 40) {
        const localX = clientX - rect.left;
        const t = (localX - leftEdge.x) / (rightEdge.x - leftEdge.x);
        return clampDropX(t * BOARD_W, heldLevel);
      }
    }
    const rect = stageWrap.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    return clampDropX(ratio * BOARD_W, heldLevel);
  }

  stageWrap.addEventListener("pointerdown", (e) => {
    if (gameOver || stageCleared || !stageMapModal.hidden) return;
    if (e.target.closest("button")) return;
    e.preventDefault();

    if (hammerMode) {
      tryHammerHitAt(e.clientX, e.clientY);
      return;
    }

    isPointerDragging = true;
    dragStartClientX = e.clientX;
    dropX = screenXToBoardX(e.clientX);
    if (stageWrap.setPointerCapture) {
      try { stageWrap.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  stageWrap.addEventListener("pointermove", (e) => {
    if (!isPointerDragging || gameOver || stageCleared || hammerMode) return;
    e.preventDefault();
    dropX = screenXToBoardX(e.clientX);
  });

  function onPointerRelease(e) {
    if (!isPointerDragging) return;
    isPointerDragging = false;
    if (e) e.preventDefault();
    if (!gameOver && !stageCleared && !hammerMode) {
      dropX = screenXToBoardX(e ? e.clientX : dragStartClientX);
      dropHeldFruit(false);
    }
  }

  stageWrap.addEventListener("pointerup", onPointerRelease);
  stageWrap.addEventListener("pointercancel", () => { isPointerDragging = false; });

  window.addEventListener("keydown", (e) => {
    if (gameOver || stageCleared || !stageMapModal.hidden) return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") {
      dropX = clampDropX(dropX - 18, heldLevel);
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      dropX = clampDropX(dropX + 18, heldLevel);
    } else if (e.code === "Space" || e.code === "ArrowDown" || e.code === "KeyS") {
      e.preventDefault();
      dropHeldFruit(false);
    }
  });

  // ===== UI BUTTON WIRING =====
  btnStageMap.addEventListener("click", openStageMap);
  btnCloseMap.addEventListener("click", () => { stageMapModal.hidden = true; });
  btnModeInfinite.addEventListener("click", () => {
    stageMapModal.hidden = true;
    startStage(0);
  });
  if (btnSaveBackup) {
    btnSaveBackup.addEventListener("click", async () => {
      const code = encodeSaveBackup();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(code);
        }
      } catch (_) {}
      if (saveToastEl) {
        saveToastEl.textContent = `✅ 자동 저장 중! 백업 코드 복사됨 (S${stageProgress.unlockedStage} · ⭐${getTotalEarnedStars()})`;
        saveToastEl.hidden = false;
      }
      const pasted = window.prompt(
        `💾 현재 진행도(Stage ${stageProgress.unlockedStage}, ⭐${getTotalEarnedStars()})가 자동 저장되었습니다!\n아래 백업 코드를 보관하거나, 다른 기기의 코드를 붙여넣어 복원하세요:`,
        code
      );
      if (pasted && pasted.trim() !== code && pasted.trim().startsWith("KK3D-")) {
        if (applySaveBackup(pasted)) {
          buildStageMapModal();
          if (saveToastEl) {
            saveToastEl.textContent = `🎉 복원 완료! Stage ${stageProgress.unlockedStage} (⭐${getTotalEarnedStars()})`;
            saveToastEl.hidden = false;
          }
        } else if (saveToastEl) {
          saveToastEl.textContent = "❌ 올바르지 않은 저장 코드입니다.";
          saveToastEl.hidden = false;
        }
      }
    });
  }

  // Save mid-stage board automatically when closing/refreshing tab!
  window.addEventListener("pagehide", saveBoardSnapshot);
  window.addEventListener("beforeunload", saveBoardSnapshot);

  btnNextStage.addEventListener("click", () => {
    if (activeStage && activeStage.id < STAGES.length) startStage(activeStage.id + 1);
    else startStage(0);
  });
  btnClearRetry.addEventListener("click", () => initGame());
  btnGoMap.addEventListener("click", () => {
    gameoverOverlay.hidden = true;
    openStageMap();
  });

  btnShake.addEventListener("click", triggerShakeBooster);
  btnHammer.addEventListener("click", toggleHammerBooster);
  btnCancelHammer.addEventListener("click", () => { hammerMode = false; updateHUD(); });
  btnSwap.addEventListener("click", triggerSwapBooster);
  btnRestart.addEventListener("click", () => initGame());
  btnPlayAgain.addEventListener("click", () => initGame());
  if (btnSound) {
    btnSound.textContent = (window.SUIKA_SFX && !window.SUIKA_SFX.isEnabled()) ? "🔇" : "🔊";
    btnSound.addEventListener("click", () => {
      if (!window.SUIKA_SFX) return;
      const next = !window.SUIKA_SFX.isEnabled();
      window.SUIKA_SFX.setEnabled(next);
      btnSound.textContent = next ? "🔊" : "🔇";
      if (next) window.SUIKA_SFX.merge(6, 1, false);
    });
  }
  btnLang.addEventListener("click", () => {
    langIdx = (langIdx + 1) % LANG_MODES.length;
    updateLanguageUI();
  });

  window.addEventListener("resize", () => {
    if (window.SUIKA_3D) window.SUIKA_3D.resize();
    syncFxCanvasSize();
  });

  // ===== MAIN LOOP =====
  let lastTs = 0;
  function loop(ts) {
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.032) : 0.016;
    lastTs = ts;
    stepSimulation(dt);
    renderFrame(dt);
    if (stageCleared) stepAndRenderClearCelebration(dt);
    requestAnimationFrame(loop);
  }

  // ===== DETERMINISTIC QA HANDLE =====
  window.KKORYONG_SUIKA_3D = {
    tiers: TIERS,
    stages: STAGES,
    getState: () => ({
      stageId: currentStageId,
      stageCleared,
      lastEarnedStars,
      unlockedStage: stageProgress.unlockedStage,
      goalProgress: goalProgress.slice(),
      dropsLeft,
      timeLeftSec: Number(timeLeftSec.toFixed(1)),
      score,
      bestScore,
      dropX: Math.round(dropX),
      heldLevel,
      nextLevel,
      canDrop,
      dropCount,
      highestLevelReached,
      fruitCount: activeFruits.size,
      frozenCount: Array.from(activeFruits.values()).filter((m) => m.frozen).length,
      bombCount: Array.from(activeFruits.values()).filter((m) => m.bombTurns > 0).length,
      fruits: Array.from(activeFruits.values()).map((m) => ({
        id: m.body.id,
        level: m.level,
        frozen: m.frozen,
        bombTurns: m.bombTurns,
        x: Math.round(m.body.position.x),
        y: Math.round(m.body.position.y),
      })),
      comboCount,
      maxCombo,
      feverCharge: Math.round(feverCharge),
      feverActive: feverTimer > 0,
      tensionLevel: Number(tensionLevel.toFixed(2)),
      dangerSec: Number(dangerSec.toFixed(2)),
      waveTilt: Number(waveTilt.toFixed(4)),
      gameOver,
      boosters: { shake: shakeCharges, hammer: hammerCharges, swap: swapCharges, hammerMode },
      is3DReady: Boolean(window.SUIKA_3D && window.SUIKA_3D.isReady()),
    }),
    startStage,
    openStageMap,
    setDropX: (x) => { dropX = clampDropX(x, heldLevel); },
    drop: () => dropHeldFruit(false),
    spawnAt: (level, x, y, opts = {}) => {
      const m = createFruitBody(level, x, y, { pop: true, frozen: Boolean(opts.frozen), bombTurns: opts.bombTurns || 0 });
      if (opts.ageBackMs) m.bornAt -= opts.ageBackMs;
      if (level > highestLevelReached) {
        highestLevelReached = level;
        refreshEvoStrip();
      }
      updateHUD();
      return m.body.id;
    },
    triggerShake: triggerShakeBooster,
    triggerSwap: triggerSwapBooster,
    toggleHammer: toggleHammerBooster,
    stepPhysics: (frames = 60) => {
      for (let i = 0; i < frames; i += 1) {
        stepSimulation(1 / 60);
        if (stageCleared) stepAndRenderClearCelebration(1 / 60);
      }
      renderFrame(1 / 60);
      if (stageCleared) stepAndRenderClearCelebration(1 / 60);
    },
    encodeSaveBackup,
    applySaveBackup,
    saveBoardSnapshot,
    getProgress: () => ({ ...stageProgress, stars: { ...stageProgress.stars }, stageBest: { ...stageProgress.stageBest } }),
    restart: () => initGame(),
  };

  if (window.SUIKA_3D) {
    window.SUIKA_3D.init(glCanvas, { boardW: BOARD_W, boardH: BOARD_H, dangerY: DANGER_Y });
  }
  buildEvoStrip();
  const savedSnap = loadBoardSnapshot();
  if (!restoreFromSnapshot(savedSnap)) {
    const resumeId = Math.min(stageProgress.unlockedStage, Math.max(0, stageProgress.lastStageId || 1));
    startStage(resumeId);
  }
  requestAnimationFrame(loop);
})();
