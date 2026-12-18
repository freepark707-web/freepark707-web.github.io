(() => {
  "use strict";

  const { Engine, World, Body, Bodies, Events, Composite } = Matter;

  // ===== 11-TIER ALADDIN X GOLDEN RATIO + OFFICIAL KKORYONG 4 DRAGON BROTHERS =====
  const TIERS = [
    null, // 1-indexed (1..11)
    { level: 1,  emoji: "🍒", ko: "루비 체리",     vi: "Anh đào",    radius: 17,  score: 1,   color: "#e11d48", rimColor: "#fda4af", bgColor: "#ffe4e6", charId: null },
    { level: 2,  emoji: "🍓", ko: "탱글 딸기",     vi: "Dâu tây",    radius: 23,  score: 3,   color: "#f43f5e", rimColor: "#fecdd3", bgColor: "#fff1f2", charId: null },
    { level: 3,  emoji: "🍇", ko: "보라 포도",     vi: "Nho tím",    radius: 29,  score: 6,   color: "#7c3aed", rimColor: "#c4b5fd", bgColor: "#ede9fe", charId: null },
    { level: 4,  emoji: "🍊", ko: "한라봉",       vi: "Quýt ngọt",  radius: 36,  score: 10,  color: "#f97316", rimColor: "#fed7aa", bgColor: "#ffedd5", charId: null },
    { level: 5,  emoji: "🍩", ko: "딸기 도넛",     vi: "Bánh donut", radius: 44,  score: 15,  color: "#ec4899", rimColor: "#fbcfe8", bgColor: "#fdf2f8", charId: null },
    { level: 6,  emoji: "🍎", ko: "황금 사과",     vi: "Táo đỏ",     radius: 52,  score: 21,  color: "#dc2626", rimColor: "#fca5a5", bgColor: "#fef2f2", charId: null },
    { level: 7,  emoji: "💛", ko: "나룡이 캡슐",   vi: "Naryong",    radius: 62,  score: 28,  color: "#eab308", rimColor: "#fef08a", bgColor: "#fef9c3", charId: "naryong",    badge: "Zzz" },
    { level: 8,  emoji: "🩷", ko: "뚱룡이 캡슐",   vi: "Ttungryong", radius: 72,  score: 36,  color: "#f472b6", rimColor: "#fbcfe8", bgColor: "#fce7f3", charId: "ttungryong", badge: "🍩" },
    { level: 9,  emoji: "💙", ko: "귀룡이 캡슐",   vi: "Gwiryeong",  radius: 84,  score: 45,  color: "#38bdf8", rimColor: "#bae6fd", bgColor: "#e0f2fe", charId: "gwiryeong",  badge: "✨" },
    { level: 10, emoji: "💚", ko: "꼬룡이 캡슐",   vi: "Kkoryong",   radius: 97,  score: 55,  color: "#10b981", rimColor: "#a7f3d0", bgColor: "#d1fae5", charId: "kkoryong",   badge: "😆" },
    { level: 11, emoji: "🍉", ko: "수박왕관 레전드", vi: "Vua Dưa Hấu", radius: 112, score: 66,  color: "#16a34a", rimColor: "#fde047", bgColor: "#dcfce7", charId: "kkoryong",   badge: "" },
  ];

  const MAX_LEVEL = 11;
  const DOUBLE_WATERMELON_BONUS = 500;
  // Authentic Aladdin X drop pool: ONLY Tiers 1..5 can be dropped by the cloud!
  const DROP_WEIGHTED_POOL = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5];

  const BOARD_W = 420;
  const BOARD_H = 580;
  const DROP_Y = 48;
  const DANGER_Y = 104;
  const WALL_T = 64;
  const DROP_COOLDOWN_MS = 420;
  const BORN_GRACE_MS = 1350;
  const DANGER_LIMIT_SEC = 2.5;
  const COMBO_WINDOW_SEC = 1.65;
  const FEVER_DURATION_SEC = 5.5;
  const BEST_STORAGE_KEY = "kkoryong_suika_3d_best_v1";

  // ===== I18N (한·베 / 한국어 / Tiếng Việt) =====
  const LANG_MODES = ["both", "ko", "vi"];
  let langIdx = 0;
  const getLang = () => LANG_MODES[langIdx];

  function tierLabel(t) {
    const l = getLang();
    if (l === "vi") return `${t.emoji} ${t.vi}`;
    if (l === "ko") return `${t.emoji} ${t.ko}`;
    return `${t.emoji} ${t.ko}`;
  }

  // ===== DOM ELEMENTS =====
  const stageWrap = document.getElementById("stage-wrap");
  const glCanvas = document.getElementById("gl-canvas");
  const fxCanvas = document.getElementById("fx-canvas");
  const fctx = fxCanvas.getContext("2d");
  const nextCanvas = document.getElementById("next-canvas");
  const nctx = nextCanvas.getContext("2d");

  const scoreValEl = document.getElementById("score-val");
  const bestValEl = document.getElementById("best-val");
  const appTitleEl = document.getElementById("app-title");
  const btnLang = document.getElementById("btn-lang");
  const btnRestart = document.getElementById("btn-restart");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnShake = document.getElementById("btn-shake");
  const btnHammer = document.getElementById("btn-hammer");
  const btnSwap = document.getElementById("btn-swap");
  const cntShakeEl = document.getElementById("cnt-shake");
  const cntHammerEl = document.getElementById("cnt-hammer");
  const cntSwapEl = document.getElementById("cnt-swap");
  const lblShakeEl = document.getElementById("lbl-shake");
  const lblHammerEl = document.getElementById("lbl-hammer");
  const lblSwapEl = document.getElementById("lbl-swap");

  const feverBadge = document.getElementById("fever-badge");
  const hammerBanner = document.getElementById("hammer-banner");
  const hammerBannerTxt = document.getElementById("hammer-banner-txt");
  const btnCancelHammer = document.getElementById("btn-cancel-hammer");
  const milestoneToast = document.getElementById("milestone-toast");
  const dangerPill = document.getElementById("danger-pill");
  const startHint = document.getElementById("start-hint");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const goCharImg = document.getElementById("go-char-img");
  const goBestTierEl = document.getElementById("go-best-tier");
  const goScoreEl = document.getElementById("go-score");
  const goBestEl = document.getElementById("go-best");
  const goComboEl = document.getElementById("go-combo");
  const goNewBestEl = document.getElementById("go-new-best");
  const evoStrip = document.getElementById("evo-strip");

  // Official 4 Dragon Brothers DOM Image Pool (Zero CORS mismatch!)
  const CHAR_IMGS = {
    kkoryong: document.getElementById("char-kkoryong"),
    ttungryong: document.getElementById("char-ttungryong"),
    gwiryeong: document.getElementById("char-gwiryeong"),
    naryong: document.getElementById("char-naryong"),
  };

  // ===== AUDIO PLACEHOLDER HOOKS (Luxury SFX will be plugged in as the final step!) =====
  const sfxHook = {
    drop: () => {},
    merge: () => {},
    doubleWatermelon: () => {},
    shake: () => {},
    hammer: () => {},
    swap: () => {},
    gameOver: () => {},
  };

  // ===== GAME STATE =====
  let engine = null;
  let world = null;
  const activeFruits = new Map(); // Matter body.id -> metadata
  let pendingMerges = [];

  let score = 0;
  let bestScore = 0;
  try {
    bestScore = Number(localStorage.getItem(BEST_STORAGE_KEY) || "0") || 0;
  } catch (_) {}

  let dropX = BOARD_W * 0.5;
  let heldLevel = 1;
  let nextLevel = 2;
  let canDrop = true;
  let cooldownTimer = 0;
  let dropCount = 0;
  let highestLevelReached = 1;
  let gameOver = false;
  let dangerSec = 0;

  // Combo & Fever
  let comboCount = 0;
  let maxCombo = 0;
  let comboTimer = 0;
  let feverTimer = 0;

  // Boosters
  let shakeCharges = 3;
  let hammerCharges = 2;
  let swapCharges = 3;
  let hammerMode = false;
  let shakeCooldown = 0;

  // Floating 2D popups & toasts
  const popups = [];
  let toastTimer = 0;
  let isPointerDragging = false;
  let dragStartClientX = 0;
  let dragStartDropX = 0;

  // ===== HELPERS =====
  function pickDropLevel() {
    if (dropCount === 0) return 1;
    if (dropCount === 1) return 2;
    return DROP_WEIGHTED_POOL[Math.floor(Math.random() * DROP_WEIGHTED_POOL.length)];
  }

  function clampDropX(x, level) {
    const r = TIERS[level].radius;
    return Math.max(r + 6, Math.min(BOARD_W - r - 6, x));
  }

  function vibrate(ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) {}
  }

  function showToast(msg, duration = 2.0) {
    if (!milestoneToast) return;
    milestoneToast.textContent = msg;
    milestoneToast.hidden = false;
    toastTimer = duration;
  }

  function addPopup(x, y, text, color = "#ea580c", scale = 1.0) {
    popups.push({ x, y, text, color, scale, age: 0, maxAge: 0.95 });
  }

  // Predict exact Y where the held fruit would first land (ghost preview!)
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

    // Glossy 3D sphere mini preview
    const grad = nctx.createRadialGradient(cx - r * 0.32, cy - r * 0.35, r * 0.12, cx, cy, r);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.28, t.rimColor);
    grad.addColorStop(0.8, t.color);
    grad.addColorStop(1, t.color);
    nctx.beginPath();
    nctx.arc(cx, cy, r, 0, Math.PI * 2);
    nctx.fillStyle = grad;
    nctx.fill();

    // Cute mini emoji icon centered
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

    cntShakeEl.textContent = String(shakeCharges);
    cntHammerEl.textContent = String(hammerCharges);
    cntSwapEl.textContent = String(swapCharges);

    btnShake.disabled = gameOver || shakeCharges <= 0 || shakeCooldown > 0 || activeFruits.size === 0;
    btnHammer.disabled = gameOver || hammerCharges <= 0 || activeFruits.size === 0;
    btnSwap.disabled = gameOver || swapCharges <= 0 || !canDrop;
    btnHammer.classList.toggle("is-active", hammerMode);
    stageWrap.classList.toggle("is-hammer-mode", hammerMode);
    hammerBanner.hidden = !hammerMode;

    const feverOn = feverTimer > 0 && !gameOver;
    feverBadge.hidden = !feverOn;
    stageWrap.classList.toggle("is-fever", feverOn);
    if (feverOn) {
      const mult = Math.min(3, 1 + Math.max(1, comboCount - 1) * 0.5);
      feverBadge.textContent = `🔥 FEVER x${mult.toFixed(1)}! (${Math.ceil(feverTimer)}s)`;
    }
  }

  function updateLanguageUI() {
    const l = getLang();
    btnLang.textContent = l === "both" ? "한·베" : l === "ko" ? "한국어" : "VI";
    appTitleEl.textContent = l === "vi" ? "Suika 3D Kkoryong" : "3D 꼬룡이 수박";
    lblShakeEl.textContent = l === "vi" ? "Lắc hộp" : "흔들기";
    lblHammerEl.textContent = l === "vi" ? "Búa đập" : "뿅망치";
    lblSwapEl.textContent = l === "vi" ? "Đổi quả" : "바꾸기";
    hammerBannerTxt.textContent = l === "vi"
      ? "🔨 Chạm vào quả muốn xóa!"
      : l === "ko"
        ? "🔨 없앨 구슬을 톡! 터치하세요!"
        : "🔨 없앨 구슬을 톡! · Chạm để xóa!";
    startHint.textContent = l === "vi"
      ? "👆 Kéo trái/phải để ngắm, thả tay để rơi!"
      : l === "ko"
        ? "👆 화면을 좌우로 끌어 조준하고, 손을 떼면 톡! 낙하!"
        : "👆 좌우로 끌어 조준, 손 떼면 톡! · Kéo thả để rơi!";
    btnPlayAgain.textContent = l === "vi" ? "🔄 Chơi lại!" : l === "ko" ? "🔄 다시 도전!" : "🔄 다시 도전! · Chơi lại!";
  }

  // ===== MATTER.JS PHYSICS ENGINE =====
  function createFruitBody(level, x, y, opts = {}) {
    const tier = TIERS[level];
    const r = tier.radius;
    const clampedX = Math.max(r + 2, Math.min(BOARD_W - r - 2, x));
    const clampedY = Math.min(BOARD_H - r - 1, Math.max(18, y));

    const body = Bodies.circle(clampedX, clampedY, r, {
      density: 0.0014 + level * 0.00032,
      restitution: 0.14,
      friction: 0.24,
      frictionStatic: 0.34,
      frictionAir: 0.008,
      slop: 0.02,
      label: `fruit_${level}`,
    });

    const meta = {
      body,
      tier,
      level,
      bornAt: performance.now(),
      merged: false,
      scaleX: opts.pop ? 0.55 : 1.0,
      scaleY: opts.pop ? 0.55 : 1.0,
      velScaleX: opts.pop ? 7.5 : 0,
      velScaleY: opts.pop ? 7.5 : 0,
      blinkPhase: Math.random() * 6,
      hitFlash: opts.pop ? 1.0 : 0,
    };
    activeFruits.set(body.id, meta);
    World.add(world, body);
    return meta;
  }

  function handleCollisionPair(bodyA, bodyB) {
    const mA = activeFruits.get(bodyA.id);
    const mB = activeFruits.get(bodyB.id);

    // Subtle impact squash on landing!
    if (mA && (!mB || mA.level !== mB.level)) {
      const spd = Math.hypot(bodyA.velocity.x, bodyA.velocity.y);
      if (spd > 3.2) {
        mA.scaleX = Math.min(1.18, mA.scaleX + 0.08);
        mA.scaleY = Math.max(0.84, mA.scaleY - 0.08);
      }
    }
    if (mB && (!mA || mA.level !== mB.level)) {
      const spd = Math.hypot(bodyB.velocity.x, bodyB.velocity.y);
      if (spd > 3.2) {
        mB.scaleX = Math.min(1.18, mB.scaleX + 0.08);
        mB.scaleY = Math.max(0.84, mB.scaleY - 0.08);
      }
    }

    if (!mA || !mB) return;
    if (mA.merged || mB.merged) return;
    if (mA.level !== mB.level) return;

    mA.merged = true;
    mB.merged = true;
    pendingMerges.push({ mA, mB });
  }

  function processPendingMerges() {
    if (!pendingMerges.length) return;
    const batch = pendingMerges.splice(0, pendingMerges.length);

    for (const { mA, mB } of batch) {
      if (!activeFruits.has(mA.body.id) || !activeFruits.has(mB.body.id)) continue;

      const midX = (mA.body.position.x + mB.body.position.x) * 0.5;
      const midY = (mA.body.position.y + mB.body.position.y) * 0.5;
      const lv = mA.level;

      // Remove merged pair cleanly
      World.remove(world, mA.body);
      World.remove(world, mB.body);
      activeFruits.delete(mA.body.id);
      activeFruits.delete(mB.body.id);

      // Update combo & FEVER
      if (comboTimer > 0) {
        comboCount += 1;
      } else {
        comboCount = 1;
      }
      comboTimer = COMBO_WINDOW_SEC;
      if (comboCount > maxCombo) maxCombo = comboCount;
      if (comboCount >= 2) {
        feverTimer = FEVER_DURATION_SEC;
      }
      const feverMult = feverTimer > 0 ? Math.min(3.0, 1 + Math.max(0, comboCount - 1) * 0.5) : 1.0;

      if (lv >= MAX_LEVEL) {
        // Authentic Aladdin X DOUBLE WATERMELON VANISH!!
        const gain = Math.round(DOUBLE_WATERMELON_BONUS * feverMult);
        score += gain;
        sfxHook.doubleWatermelon();
        vibrate([40, 30, 60]);
        if (window.SUIKA_3D) {
          window.SUIKA_3D.spawnMergeFX(midX, midY, 130, "#fde047", 12);
          window.SUIKA_3D.spawnMergeFX(midX, midY, 95, "#22c55e", 11);
        }
        addPopup(midX, midY - 12, `🍉👑 DOUBLE VANISH! +${gain}`, "#16a34a", 1.35);
        showToast("🍉👑 전설의 더블 수박 대폭발!! +500", 2.8);
        continue;
      }

      const nextLv = lv + 1;
      const nextTier = TIERS[nextLv];
      const spawned = createFruitBody(nextLv, midX, midY, { pop: true });
      // Gentle controlled upward pop velocity (authentic Aladdin X feel, zero sky-launch explosions!)
      Body.setVelocity(spawned.body, {
        x: (mA.body.velocity.x + mB.body.velocity.x) * 0.18,
        y: Math.max(-2.6, (mA.body.velocity.y + mB.body.velocity.y) * 0.18 - 0.8),
      });

      // Gentle radial nudge to immediate neighbors for juicy chain reaction feel
      const pushR = nextTier.radius * 2.15;
      activeFruits.forEach((other) => {
        if (other.body.id === spawned.body.id) return;
        const dx = other.body.position.x - midX;
        const dy = other.body.position.y - midY;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < pushR) {
          const strength = (1 - dist / pushR) * (0.004 + nextLv * 0.0007);
          Body.applyForce(other.body, other.body.position, {
            x: (dx / dist) * strength,
            y: (dy / dist) * strength - 0.001,
          });
        }
      });

      const basePts = nextTier.score;
      const gain = Math.round(basePts * feverMult);
      score += gain;
      sfxHook.merge(nextLv, comboCount);
      vibrate(Math.min(45, 10 + nextLv * 3));

      if (window.SUIKA_3D) {
        window.SUIKA_3D.spawnMergeFX(midX, midY, nextTier.radius, nextTier.color, nextLv);
      }

      const comboSuffix = comboCount >= 2 ? ` 🔥${comboCount}x!` : "";
      addPopup(midX, midY - nextTier.radius * 0.45, `+${gain}${comboSuffix}`, nextTier.color, 0.95 + Math.min(0.45, nextLv * 0.04));

      // First-time high-tier evolution milestone celebration!
      if (nextLv > highestLevelReached) {
        highestLevelReached = nextLv;
        refreshEvoStrip();
        if (nextLv >= 7) {
          showToast(`✨ ${tierLabel(nextTier)} 탄생!!`, 2.2);
        }
      }
    }
    updateHUD();
  }

  function dropHeldFruit() {
    if (gameOver || !canDrop || hammerMode) return;
    const lv = heldLevel;
    const x = clampDropX(dropX, lv);
    createFruitBody(lv, x, DROP_Y, { pop: false });
    dropCount += 1;
    if (dropCount === 1 && startHint) startHint.classList.add("is-hidden");

    sfxHook.drop(lv);
    vibrate(8);

    heldLevel = nextLevel;
    nextLevel = pickDropLevel();
    dropX = clampDropX(dropX, heldLevel);
    canDrop = false;
    cooldownTimer = DROP_COOLDOWN_MS / 1000;

    drawNextPreview();
    updateHUD();
  }

  // ===== 3 STRATEGIC BOOSTERS (GLOBAL BENCHMARK) =====
  function triggerShakeBooster() {
    if (gameOver || shakeCharges <= 0 || shakeCooldown > 0 || activeFruits.size === 0) return;
    shakeCharges -= 1;
    shakeCooldown = 1.1;
    sfxHook.shake();
    vibrate([25, 25, 35]);

    if (window.SUIKA_3D) window.SUIKA_3D.triggerBoxShake();
    const dir = Math.random() < 0.5 ? -1 : 1;
    activeFruits.forEach((meta) => {
      const b = meta.body;
      const massFactor = Math.min(1.8, 0.5 + meta.level * 0.14);
      Body.setVelocity(b, {
        x: b.velocity.x + dir * (3.2 + Math.random() * 2.5) / massFactor,
        y: b.velocity.y - (5.2 + Math.random() * 2.4) / massFactor,
      });
      meta.scaleX = 1.14;
      meta.scaleY = 0.88;
    });
    showToast(getLang() === "vi" ? "📳 LẮC HỘP!!" : "📳 3D 상자 흔들기!!", 1.2);
    updateHUD();
  }

  function toggleHammerBooster() {
    if (gameOver || hammerCharges <= 0 || activeFruits.size === 0) return;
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
      if (d <= rad * 1.18 && d < bestDist) {
        bestDist = d;
        bestMeta = meta;
      }
    });

    if (!bestMeta) return false;

    const { x, y } = bestMeta.body.position;
    const tier = bestMeta.tier;
    World.remove(world, bestMeta.body);
    activeFruits.delete(bestMeta.body.id);

    hammerCharges -= 1;
    hammerMode = false;
    sfxHook.hammer();
    vibrate(30);

    if (window.SUIKA_3D) {
      window.SUIKA_3D.spawnMergeFX(x, y, tier.radius * 1.15, "#f43f5e", Math.max(4, tier.level));
    }
    addPopup(x, y - 10, "🔨 POP!", "#f43f5e", 1.15);
    updateHUD();
    return true;
  }

  function triggerSwapBooster() {
    if (gameOver || swapCharges <= 0 || !canDrop) return;
    swapCharges -= 1;
    const tmp = heldLevel;
    heldLevel = nextLevel;
    nextLevel = tmp;
    dropX = clampDropX(dropX, heldLevel);
    sfxHook.swap();
    vibrate(10);
    drawNextPreview();
    updateHUD();
  }

  // ===== GAME OVER =====
  function triggerGameOver() {
    if (gameOver) return;
    gameOver = true;
    hammerMode = false;
    sfxHook.gameOver();
    vibrate([40, 40, 80]);

    const isNewBest = score > 0 && score >= bestScore;
    const topTier = TIERS[highestLevelReached] || TIERS[1];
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
    updateHUD();
  }

  // ===== INIT / RESET =====
  function initGame() {
    if (engine) {
      World.clear(engine.world, false);
      Engine.clear(engine);
    }
    activeFruits.clear();
    pendingMerges = [];
    popups.length = 0;

    engine = Engine.create({
      positionIterations: 10,
      velocityIterations: 8,
      enableSleeping: false,
    });
    engine.gravity.x = 0;
    engine.gravity.y = 1.68;
    world = engine.world;

    // Static Container Walls (Left, Right, Floor)
    const wallOpts = { isStatic: true, friction: 0.35, restitution: 0.1 };
    World.add(world, [
      Bodies.rectangle(-WALL_T * 0.5, BOARD_H * 0.5, WALL_T, BOARD_H + 300, wallOpts),
      Bodies.rectangle(BOARD_W + WALL_T * 0.5, BOARD_H * 0.5, WALL_T, BOARD_H + 300, wallOpts),
      Bodies.rectangle(BOARD_W * 0.5, BOARD_H + WALL_T * 0.5, BOARD_W + WALL_T * 2, WALL_T, wallOpts),
    ]);

    Events.on(engine, "collisionStart", (ev) => {
      for (const pair of ev.pairs) {
        handleCollisionPair(pair.bodyA, pair.bodyB);
      }
    });

    if (window.SUIKA_3D) window.SUIKA_3D.clearAllFruits();

    score = 0;
    dropCount = 0;
    highestLevelReached = 1;
    gameOver = false;
    dangerSec = 0;
    comboCount = 0;
    maxCombo = 0;
    comboTimer = 0;
    feverTimer = 0;

    shakeCharges = 3;
    hammerCharges = 2;
    swapCharges = 3;
    hammerMode = false;
    shakeCooldown = 0;

    heldLevel = pickDropLevel();
    dropCount = 1;
    nextLevel = pickDropLevel();
    dropCount = 0;
    dropX = BOARD_W * 0.5;
    canDrop = true;
    cooldownTimer = 0;

    gameoverOverlay.hidden = true;
    dangerPill.hidden = true;
    milestoneToast.hidden = true;
    if (startHint) startHint.classList.remove("is-hidden");

    refreshEvoStrip();
    drawNextPreview();
    updateHUD();
  }

  // ===== FIXED-STEP SIMULATION =====
  function stepSimulation(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0 && milestoneToast) milestoneToast.hidden = true;
    }

    if (gameOver) return;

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

    // Step Matter.js physics at fixed 60Hz equivalent
    Engine.update(engine, dt * 1000);
    processPendingMerges();

    // Update elastic 3D Squash & Stretch springs + Danger Line check
    const nowMs = performance.now();
    let anyOverLine = false;
    activeFruits.forEach((meta) => {
      // Critically-damped spring back toward (1.0, 1.0)
      const k = 155;
      const damp = 14;
      const ax = (1.0 - meta.scaleX) * k - meta.velScaleX * damp;
      const ay = (1.0 - meta.scaleY) * k - meta.velScaleY * damp;
      meta.velScaleX += ax * dt;
      meta.velScaleY += ay * dt;
      meta.scaleX = Math.max(0.45, Math.min(1.42, meta.scaleX + meta.velScaleX * dt));
      meta.scaleY = Math.max(0.45, Math.min(1.42, meta.scaleY + meta.velScaleY * dt));
      if (meta.hitFlash > 0) meta.hitFlash = Math.max(0, meta.hitFlash - dt * 3.5);

      const ageMs = nowMs - meta.bornAt;
      if (ageMs > BORN_GRACE_MS) {
        const topY = meta.body.position.y - meta.tier.radius;
        if (topY < DANGER_Y) {
          anyOverLine = true;
        }
      }
    });

    if (anyOverLine) {
      dangerSec += dt;
      const remain = Math.max(0, DANGER_LIMIT_SEC - dangerSec);
      dangerPill.hidden = false;
      dangerPill.textContent = `⚠️ ${remain.toFixed(1)}s`;
      if (dangerSec >= DANGER_LIMIT_SEC) {
        triggerGameOver();
      }
    } else {
      dangerSec = Math.max(0, dangerSec - dt * 2.2);
      if (dangerSec <= 0.05) dangerPill.hidden = true;
    }

    // Update floating score popups
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      popups[i].age += dt;
      popups[i].y -= 36 * dt;
      if (popups[i].age >= popups[i].maxAge) popups.splice(i, 1);
    }
  }

  // ===== RETINA 2D OVERLAY RENDERER (KAWAII FACES + OFFICIAL 4 DRAGON BROTHERS + POPUPS) =====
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

  function drawKawaiiFace(ctx, x, y, r, angle, blink, level) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * 0.45);
    const eyeOffX = r * 0.28;
    const eyeY = -r * 0.04;
    const eyeR = Math.max(1.8, r * 0.11);

    // Rosy cheeks
    ctx.fillStyle = "rgba(255, 182, 193, 0.65)";
    ctx.beginPath();
    ctx.ellipse(-eyeOffX * 1.45, eyeY + eyeR * 1.15, eyeR * 1.15, eyeR * 0.72, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeOffX * 1.45, eyeY + eyeR * 1.15, eyeR * 1.15, eyeR * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (cute periodic blink!)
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
        // Sparkle glint
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2b1810";
      });
    }

    // Happy smile
    ctx.beginPath();
    if (level === 5) {
      // Donut wide cute grin
      ctx.arc(0, eyeY + eyeR * 0.9, eyeR * 1.15, 0.1 * Math.PI, 0.9 * Math.PI);
    } else {
      ctx.arc(0, eyeY + eyeR * 0.85, eyeR * 0.95, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawDragonInCrystalOrb(ctx, x, y, r, angle, tier, tNow) {
    const img = CHAR_IMGS[tier.charId];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(angle) * 0.14);

    // Clip gently inside the 3D crystal gacha orb
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.90, 0, Math.PI * 2);
    ctx.clip();

    const drawSize = r * 1.66;
    const bob = Math.sin(tNow * 3.0 + tier.level) * (r * 0.04);
    ctx.drawImage(img, -drawSize * 0.5, -drawSize * 0.5 + bob, drawSize, drawSize);

    // Glossy crystal dome overlay sheen on top of character so it truly sits INSIDE the 3D glass orb!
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

    // Personality mini badge (Zzz / 🍩 / ✨ / 😆 / 👑)
    if (tier.badge && r >= 22) {
      ctx.save();
      ctx.font = `900 ${Math.round(Math.max(11, r * 0.32))}px 'Pretendard', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const bx = x + r * 0.58;
      const by = y - r * 0.56 + Math.sin(tNow * 4 + tier.level) * 2.5;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      ctx.strokeText(tier.badge, bx, by);
      ctx.fillStyle = tier.level === 7 ? "#6366f1" : "#ea580c";
      ctx.fillText(tier.badge, bx, by);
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
        scaleX: meta.scaleX,
        scaleY: meta.scaleY,
        blinkPhase: meta.blinkPhase,
      });
    });

    const heldTier = TIERS[heldLevel];
    const ghostLandingY = computeGhostLandingY(dropX, heldTier.radius);

    // 1) Render Three.js 3D Glass Box + 3D Fruits + 3D Gacha Orbs + 3D Particles
    if (window.SUIKA_3D && window.SUIKA_3D.isReady()) {
      window.SUIKA_3D.render({
        fruits: fruitsArr,
        dropX,
        dropY: DROP_Y,
        heldTier,
        canDrop,
        ghostLandingY,
        gameOver,
        dangerRatio: dangerSec / DANGER_LIMIT_SEC,
        feverActive: feverTimer > 0 && !gameOver,
      }, dt);
    }

    // 2) Render Retina 2D Overlay (Kawaii Fruit Faces + Official 4 Dragon Brothers + Hammer Reticles + Popups!)
    const { w, h } = syncFxCanvasSize();
    fctx.clearRect(0, 0, w, h);

    if (window.SUIKA_3D && window.SUIKA_3D.isReady()) {
      // Held fruit face in the cloud
      if (canDrop && !gameOver && heldTier && heldTier.level <= 6) {
        const hp = window.SUIKA_3D.projectToScreen(dropX, DROP_Y, heldTier.radius * 0.02 * 0.72);
        const hr = window.SUIKA_3D.projectRadius(dropX, DROP_Y, heldTier.radius);
        if (hp) drawKawaiiFace(fctx, hp.x, hp.y, hr, 0, false, heldTier.level);
      }

      // Active fruits inside the 3D Glass Box
      for (const item of fruitsArr) {
        const zFront = item.tier.level >= 7 ? 0.12 : item.tier.radius * 0.02 * 0.78;
        const proj = window.SUIKA_3D.projectToScreen(item.x, item.y, zFront);
        if (!proj) continue;
        const rad = window.SUIKA_3D.projectRadius(item.x, item.y, item.tier.radius) * ((item.scaleX + item.scaleY) * 0.5);

        if (item.tier.level >= 7 && item.tier.charId) {
          drawDragonInCrystalOrb(fctx, proj.x, proj.y, rad, item.angle, item.tier, tNow);
        } else {
          const blink = ((tNow + item.blinkPhase) % 4.2) < 0.14;
          drawKawaiiFace(fctx, proj.x, proj.y, rad, item.angle, blink, item.tier.level);
        }

        // Target ring highlight during Hammer Pop Mode!
        if (hammerMode) {
          fctx.save();
          fctx.strokeStyle = "rgba(244, 63, 94, 0.9)";
          fctx.lineWidth = 2.5;
          fctx.setLineDash([5, 4]);
          fctx.beginPath();
          fctx.arc(proj.x, proj.y, rad + 3, 0, Math.PI * 2);
          fctx.stroke();
          fctx.restore();
        }
      }

      // Floating Score & Combo Popups
      for (const pop of popups) {
        const p = pop.age / pop.maxAge;
        const proj = window.SUIKA_3D.projectToScreen(pop.x, pop.y, 0.8);
        if (!proj) continue;
        fctx.save();
        fctx.globalAlpha = Math.max(0, 1 - p * p);
        const sc = pop.scale * (1 + Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * 0.18);
        fctx.font = `900 ${Math.round(16 * sc)}px 'Pretendard', sans-serif`;
        fctx.textAlign = "center";
        fctx.textBaseline = "middle";
        fctx.lineWidth = 4;
        fctx.strokeStyle = "rgba(255,255,255,0.96)";
        fctx.strokeText(pop.text, proj.x, proj.y);
        fctx.fillStyle = pop.color;
        fctx.fillText(pop.text, proj.x, proj.y);
        fctx.restore();
      }
    }
  }

  // ===== INPUT CONTROLS (OFFSET DRAG FOR ZERO MOBILE THUMB BLINDSPOT + KEYBOARD) =====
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
    if (gameOver) return;
    if (e.target.closest("button")) return;
    e.preventDefault();

    if (hammerMode) {
      tryHammerHitAt(e.clientX, e.clientY);
      return;
    }

    isPointerDragging = true;
    dragStartClientX = e.clientX;
    dropX = screenXToBoardX(e.clientX);
    dragStartDropX = dropX;
    if (stageWrap.setPointerCapture) {
      try { stageWrap.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  stageWrap.addEventListener("pointermove", (e) => {
    if (!isPointerDragging || gameOver || hammerMode) return;
    e.preventDefault();
    dropX = screenXToBoardX(e.clientX);
  });

  function onPointerRelease(e) {
    if (!isPointerDragging) return;
    isPointerDragging = false;
    if (e) e.preventDefault();
    if (!gameOver && !hammerMode) {
      dropX = screenXToBoardX(e ? e.clientX : dragStartClientX);
      dropHeldFruit();
    }
  }

  stageWrap.addEventListener("pointerup", onPointerRelease);
  stageWrap.addEventListener("pointercancel", () => { isPointerDragging = false; });

  window.addEventListener("keydown", (e) => {
    if (gameOver) return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") {
      dropX = clampDropX(dropX - 18, heldLevel);
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      dropX = clampDropX(dropX + 18, heldLevel);
    } else if (e.code === "Space" || e.code === "ArrowDown" || e.code === "KeyS") {
      e.preventDefault();
      dropHeldFruit();
    }
  });

  // ===== UI BUTTON WIRING =====
  btnShake.addEventListener("click", triggerShakeBooster);
  btnHammer.addEventListener("click", toggleHammerBooster);
  btnCancelHammer.addEventListener("click", () => { hammerMode = false; updateHUD(); });
  btnSwap.addEventListener("click", triggerSwapBooster);
  btnRestart.addEventListener("click", initGame);
  btnPlayAgain.addEventListener("click", initGame);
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
    requestAnimationFrame(loop);
  }

  // ===== DETERMINISTIC QA / BENCHMARK TEST HANDLE =====
  window.KKORYONG_SUIKA_3D = {
    tiers: TIERS,
    getState: () => ({
      score,
      bestScore,
      dropX: Math.round(dropX),
      heldLevel,
      nextLevel,
      canDrop,
      dropCount,
      highestLevelReached,
      fruitCount: activeFruits.size,
      fruits: Array.from(activeFruits.values()).map((m) => ({
        id: m.body.id,
        level: m.level,
        x: Math.round(m.body.position.x),
        y: Math.round(m.body.position.y),
      })),
      comboCount,
      maxCombo,
      feverActive: feverTimer > 0,
      dangerSec: Number(dangerSec.toFixed(2)),
      gameOver,
      boosters: { shake: shakeCharges, hammer: hammerCharges, swap: swapCharges, hammerMode },
      is3DReady: Boolean(window.SUIKA_3D && window.SUIKA_3D.isReady()),
    }),
    setDropX: (x) => { dropX = clampDropX(x, heldLevel); },
    drop: () => dropHeldFruit(),
    spawnAt: (level, x, y) => {
      const m = createFruitBody(level, x, y, { pop: true });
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
      for (let i = 0; i < frames; i += 1) stepSimulation(1 / 60);
      renderFrame(1 / 60);
    },
    restart: initGame,
  };

  // Boot!
  if (window.SUIKA_3D) {
    window.SUIKA_3D.init(glCanvas, { boardW: BOARD_W, boardH: BOARD_H, dangerY: DANGER_Y });
  }
  buildEvoStrip();
  updateLanguageUI();
  initGame();
  requestAnimationFrame(loop);
})();
