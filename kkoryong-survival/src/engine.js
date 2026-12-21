(() => {
  "use strict";

  const CFG = window.SURV_CONFIG;
  const SFX = window.SURV_SFX;
  const TILE_W = 760;
  const TILE_H = 1351;
  const WORLD_W = TILE_W * 3;
  const WORLD_H = TILE_H * 2;

  // snow_village_arena.jpg (756x1344)의 실제 건물·울타리·나무·상자 픽셀 정밀 매핑!
  const TILE_OBSTACLES = [
    { name: "cabin",       x1: 0.55, y1: 0.00, x2: 1.00, y2: 0.27 },
    { name: "top_pines",   x1: 0.00, y1: 0.00, x2: 0.52, y2: 0.14 },
    { name: "top_fence",   x1: 0.27, y1: 0.14, x2: 0.54, y2: 0.21 },
    { name: "mid_l_pine",  x1: 0.00, y1: 0.13, x2: 0.16, y2: 0.28 },
    { name: "mid_l_crate", x1: 0.00, y1: 0.28, x2: 0.24, y2: 0.40 },
    { name: "mid_r_pine",  x1: 0.86, y1: 0.25, x2: 1.00, y2: 0.41 },
    { name: "bot_l_pine",  x1: 0.00, y1: 0.62, x2: 0.18, y2: 1.00 },
    { name: "bot_l_fence", x1: 0.14, y1: 0.75, x2: 0.52, y2: 0.87 },
    { name: "bot_l_pine2", x1: 0.18, y1: 0.87, x2: 0.41, y2: 1.00 },
    { name: "bot_r_crate", x1: 0.76, y1: 0.61, x2: 1.00, y2: 0.79 },
  ];

  function classifyObstacleKind(name) {
    if (!name) return "prop";
    if (name === "cabin") return "building";
    if (name.includes("fence")) return "fence";
    if (name.includes("pine")) return "green";
    return "prop";
  }

  function buildAllWorldColliders() {
    const out = [];
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const flipX = ((col + 1) & 1) !== 0;
        const flipY = (row & 1) !== 0;
        const ox = col * TILE_W;
        const oy = row * TILE_H;
        for (const r of TILE_OBSTACLES) {
          const rx1 = flipX ? (1 - r.x2) : r.x1;
          const rx2 = flipX ? (1 - r.x1) : r.x2;
          const ry1 = flipY ? (1 - r.y2) : r.y1;
          const ry2 = flipY ? (1 - r.y1) : r.y2;
          out.push({
            name: r.name,
            kind: classifyObstacleKind(r.name),
            x: ox + rx1 * TILE_W,
            y: oy + ry1 * TILE_H,
            w: (rx2 - rx1) * TILE_W,
            h: (ry2 - ry1) * TILE_H,
          });
        }
      }
    }
    return out;
  }

  class KkoryongSurvivalEngine {
    constructor(canvas, radarCanvas, callbacks, canvas3d = null) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.canvas3d = canvas3d;
      this.radarCanvas = radarCanvas;
      this.rctx = radarCanvas ? radarCanvas.getContext("2d") : null;
      this.cb = callbacks || {};

      this.worldColliders = buildAllWorldColliders();
      this.crates = [];
      this.wallBumpCd = 0;

      this.saveState = window.SURV_STORAGE.load();
      const savedStage = this.saveState && this.saveState.stageId;
      const validStageIds = (CFG.stages || []).map((s) => s.id);
      this.stageId = validStageIds.includes(savedStage) ? savedStage : "goldmark";
      this.hero = CFG.heroes.find((h) => h.id === this.saveState.heroId) || CFG.heroes[0];
      this.assetsReady = false;
      this.assetLoadReport = { loaded: 0, total: 0, failed: [], readyAt: 0, timedOut: false };
      this._imgPromises = {};
      this.renderer3d = (window.Kkoryong3DRenderer && canvas3d)
        ? new window.Kkoryong3DRenderer(canvas3d, this.worldColliders, this.stageId, this.hero.id)
        : null;
      const savedCam = this.saveState.cameraMode;
      this.cameraMode = (savedCam !== "top" && this.renderer3d && this.renderer3d.ready)
        ? (savedCam === "tps3d" ? "tps3d" : "vamp3d")
        : "top";
      this.cameraYaw = 0; // 0 = 북쪽(-Y)을 향해 3D 길을 걸어감!
      this.camZoom = 1.0;
      this.heroFacingBack = true; // 3D 백뷰 기본: 앞길을 향해 뒷모습으로 걸어감!
      this.heroDir = "up"; // "up" | "down" | "left" | "right" 4방향 실시간 전환!
      this.moveLeanX = 0;
      this.dangerLevel = 0;
      this.dangerPingCd = 0;
      this.closeThreats = [];
      this.edgeThreats = { top: 0, bottom: 0, left: 0, right: 0 };
      this.rearDanger = false;
      this.justDodgeCount = 0;

      // 🧭 탐험·수색·현장 해결 미션 & 3D 이동 포탈 & 🎬 Phase B 런 기승전결(Arc) 상태
      this.missions = [];
      this.stagePhase = "explore"; // explore | levelwait | boss | portal | endless
      this.stageBossSpawned = false;
      this.stageClearedThisRun = false;
      this.spawnedMiniBosses = [];
      this.miniBossKills = 0;
      this.lastActId = "act1";
      this.lastDiffTier = 1;
      this.exitPortal = { open: false, x: 0, y: 0, radius: 92, holdSec: 0 };
      if (this.canvas3d) {
        this.canvas3d.style.display = this.is3DMode() ? "block" : "none";
      }

      this.imgs = {};
      this.queue2DAssetsFor(this.stageId, this.hero.id);

      this.mode = "lobby"; // lobby | playing | levelup | gameover
      this.difficultyId = (window.SURV_STORAGE && window.SURV_STORAGE.sanitizeDifficultyId)
        ? window.SURV_STORAGE.sanitizeDifficultyId(this.saveState && this.saveState.difficultyId)
        : ((CFG && CFG.difficulties && CFG.difficulties.defaultId) || "easy");
      this.tutorial = null;
      this._forceTutorialReplay = false;

      this.px = TILE_W * 1.5;
      this.py = TILE_H * 0.5;
      this.facingAngle = 0.25;
      this.facingLeft = false;
      this.hp = this.hero.maxHp;
      this.maxHp = this.hero.maxHp;
      this.energy = 100;
      this.maxEnergy = 100;
      this.level = 1;
      this.stageStartLv = 1;
      this.exp = 0;
      const luInit = CFG.levelUp || {};
      this.expNeed = Math.max(85, Number(luInit.initialExpNeed) || 165);
      this.levelUpModalCd = 0;
      this.pendingRelic = false;
      this.kills = 0;
      this.runGold = 0;
      this.elapsed = 0;
      this.waveIdx = 0;
      this.bossSpawnedWave = {};
      this.spawnedMiniBosses = [];
      this.miniBossKills = 0;
      this.lastActId = "act1";
      this.lastDiffTier = 1;

      // 조작 & 전투 상태
      this.moveVec = { x: 0, y: 0 };
      this.keys = {};
      this.fireHeld = false;
      this.dashTimer = 0;
      this.dashDir = { x: 1, y: 0 };
      this.ultTimer = 0;
      this.ultTickCd = 0;
      this.ultAngle = 0;
      this.invulnTimer = 0;
      this.walkPhase = 0;
      this.stepDistAccum = 0;

      // 킬스트릭 & 무기 각성 & V13 피버/시너지/유물/돌발이벤트
      this.streakCount = 0;
      this.streakTimer = 0;
      this.lastStreakMilestone = 0;
      this.weaponEvolved = false;
      this.synergies = [];
      this.relics = [];
      this.fever = 0;
      this.feverTimer = 0;
      this.fieldEventCd = Math.max(12, Number((CFG && CFG.fieldEvents && CFG.fieldEvents.firstEventSec)) || 38);
      this.fieldEventSeq = 0;
      this.supplyDrop = null;
      this.activeEvent = null;
      this.starFeverTimer = 0;
      this.lastNormalDamageTextAt = 0;
      this.lastBannerShownAt = 0;
      this.lowHpWarnCd = 0;
      this.isLowHp = false;
      this.hitIndicators = [];
      this.bossIntroBanner = null;
      this.buddyCd = 8;
      this.buddyTimer = 0;
      this.buddyTickCd = 0;
      this.buddyHero = null;
      this.activePets = [];
      this.flameMines = [];
      this.iceRingCd = 1.4;
      this.iceWaves = [];
      this.regenTickCd = 1.5;
      this.evoFlashTimer = 0;
      this.evoFlashColor = "#facc15";
      this.hitStopUntil = 0;

      // 스킬 & 쿨타임
      this.skillLevels = { main_up: 1 };
      this.activeSlots = ["main_up"];
      this.mainCd = 0;
      this.scatterCd = 0;
      this.novaCd = 0;
      this.missileCd = 0;
      this.orbitBurstCd = 0;
      this.orbitBurstTimer = 0;
      this.orbitAngle = 0;
      this.orbitIntroShown = false;
      this.orbitLabelTimer = 0;
      this.orbitLabelText = "";
      this.flameActive = false;
      this.flameSoundCd = 0;
      this.goldDuckCd = 22;

      // 월드 엔티티
      this.enemies = [];
      this.bullets = [];
      this.enemyBullets = [];
      this.telegraphs = [];
      this.gems = [];
      this.particles = [];
      this.impactRings = [];
      this.hitSparks = [];
      this.deathPops = [];
      this.lastHitStopAt = 0;
      this.deathPops = [];
      this._particleFree = [];
      this._sparkFree = [];
      this._ringFree = [];
      this._deathPopFree = [];
      this._floatTextFree = [];
      this.poolMetrics = { reused: 0, allocated: 0, capped: 0 };
      this.lastHitStopAt = 0;
      this.lightningArcs = [];
      this.floatTexts = [];
      this.ghosts = [];
      this.footprints = [];
      this.snowflakes = [];
      this.spawnTimer = 0;
      this.shakeTimer = 0;
      this.shakePower = 0;
      this.shakeDirX = 0;
      this.shakeDirY = 0;
      this.lastShakeAt = 0;
      this.camPunchZoom = 0;
      this.slowMoTimer = 0;
      this.juiceFlashTimer = 0;
      this.juiceFlashColor = "#fde047";
      this.hitFlash = 0;
      this.bannerText = "";
      this.bannerTimer = 0;
      this.streakBanner = "";
      this.streakBannerTimer = 0;

      for (let i = 0; i < 48; i += 1) {
        this.snowflakes.push({
          x: Math.random() * 1400,
          y: Math.random() * 1400,
          r: 1.5 + Math.random() * 2.5,
          vx: -0.6 - Math.random() * 0.8,
          vy: 1.0 + Math.random() * 1.4,
        });
      }

      this.resize();
      window.addEventListener("resize", () => this.resize());
      window.addEventListener("orientationchange", () => setTimeout(() => this.resize(), 120));
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", () => this.resize());
      }
      this.lastAt = performance.now();
      this.hudAccum = 0;
      this.autoSaveCd = 10.0;
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }

    loadImage(key, src) {
      if (!src) return Promise.resolve(null);
      if (this.imgs[key] && this.imgs[key]._srcKey === src && this._imgPromises[key]) {
        return this._imgPromises[key];
      }
      // 3D 렌더러의 중복 없는 이미지 캐시를 공유해 동일 파일 이중 다운로드 방지
      if (this.renderer3d && typeof this.renderer3d.loadImageAsset === "function") {
        const p = this.renderer3d.loadImageAsset(src).then((img) => {
          if (img) {
            img._srcKey = src;
            this.imgs[key] = img;
          }
          return img;
        });
        this._imgPromises[key] = p;
        return p;
      }
      const im = new Image();
      im.decoding = "async";
      im._srcKey = src;
      this.imgs[key] = im;
      const p = new Promise((resolve) => {
        let settled = false;
        const done = (ok) => {
          if (settled) return;
          settled = true;
          resolve(ok ? im : null);
        };
        im.onload = () => done(true);
        im.onerror = () => done(false);
        im.src = src;
        if (im.complete && im.naturalWidth > 0) done(true);
      });
      this._imgPromises[key] = p;
      return p;
    }

    queue2DAssetsFor(stageId, heroId) {
      const stages = (CFG && CFG.stages) || [];
      const st = stages.find((s) => s.id === (stageId || this.stageId)) || stages[0];
      const heroes = (CFG && CFG.heroes) || [];
      const h = heroes.find((x) => x.id === (heroId || (this.hero && this.hero.id))) || heroes[0];
      const ps = [];
      ps.push(this.loadImage("duck", "assets/art/enemy_snow_duck.png"));
      ps.push(this.loadImage("boss", "assets/art/enemy_frost_boss.png"));
      if (st) {
        if (st.arenaImg) ps.push(this.loadImage(`arena_${st.id}`, st.arenaImg));
        if (st.mobImg) ps.push(this.loadImage(`mob_${st.id}`, st.mobImg));
        if (st.bossImg) ps.push(this.loadImage(`boss_${st.id}`, st.bossImg));
      }
      if (h) {
        if (h.imagePath) ps.push(this.loadImage(`hero_${h.id}`, h.imagePath));
        if (h.backImagePath) ps.push(this.loadImage(`hero_back_${h.id}`, h.backImagePath));
        if (h.sideImagePath) ps.push(this.loadImage(`hero_side_${h.id}`, h.sideImagePath));
      }
      return ps;
    }

    areEssentialAssetsReady(stageId, heroId) {
      const targetStage = stageId || this.stageId;
      const targetHero = heroId || (this.hero && this.hero.id) || "kkoryong";
      if (this.is3DMode() && this.renderer3d && typeof this.renderer3d.areEssentialAssetsReady === "function") {
        if (!this.renderer3d.areEssentialAssetsReady(targetStage, targetHero)) return false;
      }
      const arena = this.imgs[`arena_${targetStage}`];
      const heroIm = this.imgs[`hero_${targetHero}`];
      if (!arena || !arena.complete || !arena.naturalWidth) return false;
      if (!heroIm || !heroIm.complete || !heroIm.naturalWidth) return false;
      return true;
    }

    preloadEssentialAssets(stageId, heroId, onProgress) {
      const targetStage = stageId || this.stageId;
      const targetHero = heroId || (this.hero && this.hero.id) || "kkoryong";
      const preCfg = (CFG && CFG.preloader) || {};
      const timeoutMs = Math.max(1500, Number(preCfg.timeoutMs) || 9000);
      const tasks2d = this.queue2DAssetsFor(targetStage, targetHero);

      const p3d = (this.renderer3d && typeof this.renderer3d.ensureEssentialAssets === "function")
        ? this.renderer3d.ensureEssentialAssets(targetStage, targetHero, onProgress)
        : Promise.all(tasks2d).then(() => ({ timedOut: false, done: tasks2d.length, total: tasks2d.length, failed: [] }));

      const p2d = Promise.all(tasks2d);
      const combined = Promise.all([p3d, p2d]).then(([r3d]) => r3d);
      const withTimeout = new Promise((resolve) => {
        let settled = false;
        const t = setTimeout(() => {
          if (settled) return;
          settled = true;
          resolve({ timedOut: true, done: 0, total: tasks2d.length, failed: (this.renderer3d && this.renderer3d._failedUrls) ? [...this.renderer3d._failedUrls] : [] });
        }, timeoutMs);
        combined.then((rep) => {
          if (settled) return;
          settled = true;
          clearTimeout(t);
          resolve(rep || { timedOut: false, done: tasks2d.length, total: tasks2d.length, failed: [] });
        });
      });

      return withTimeout.then((rep) => {
        this.assetsReady = true;
        this.assetLoadReport = {
          loaded: rep.done || tasks2d.length,
          total: rep.total || tasks2d.length,
          failed: rep.failed || [],
          timedOut: !!rep.timedOut,
          readyAt: Math.round(performance.now()),
        };
        this.prewarmRender();
        return this.assetLoadReport;
      });
    }

    prewarmRender() {
      if (this.renderer3d && this.renderer3d.ready) {
        this.renderer3d.syncLoadedMaterials(this.stageId, this.hero && this.hero.id);
        this.renderer3d.camInitialized = false;
        this.renderer3d.resize(this.vw, this.vh);
      }
      this.render();
    }

    resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const vv = window.visualViewport;
      const rawW = Math.max(240, Math.round((vv && vv.width) || window.innerWidth || 420));
      const rawH = Math.max(240, Math.round((vv && vv.height) || window.innerHeight || 840));
      const rotated = document.documentElement.classList.contains("is-rotated-landscape");
      this.vw = rotated ? Math.max(rawW, rawH) : rawW;
      this.vh = rotated ? Math.min(rawW, rawH) : rawH;
      this.dpr = dpr;
      this.canvas.width = Math.round(this.vw * dpr);
      this.canvas.height = Math.round(this.vh * dpr);
      if (this.renderer3d && this.renderer3d.ready) {
        this.renderer3d.resize(this.vw, this.vh);
      }
    }

    is3DMode() {
      return (this.cameraMode === "vamp3d" || this.cameraMode === "tps3d") && !!(this.renderer3d && this.renderer3d.ready);
    }

    setCameraMode(mode) {
      const can3d = !!(this.renderer3d && this.renderer3d.ready);
      if (mode === "3d") mode = "vamp3d";
      if (!can3d || mode === "top") {
        this.cameraMode = "top";
      } else {
        this.cameraMode = mode === "tps3d" ? "tps3d" : "vamp3d";
      }
      if (this.canvas3d) {
        this.canvas3d.style.display = this.is3DMode() ? "block" : "none";
      }
      if (this.is3DMode() && this.renderer3d) {
        this.renderer3d.resize(this.vw, this.vh);
      }
      this.saveState.cameraMode = this.cameraMode;
      window.SURV_STORAGE.save(this.saveState);
      if (this.mode === "playing") {
        const label = this.cameraMode === "vamp3d"
          ? "⚔️ 3D 뱀서뷰 (58° 하이앵글 360° 시야!)"
          : this.cameraMode === "tps3d"
            ? "🚶 3D 백뷰 (28° 시네마틱 걷기!)"
            : "🗺️ 클래식 탑뷰 (90° 위에서 보기!)";
        this.showBanner(label, 2.0);
      }
      this.emitHud();
      return this.cameraMode;
    }

    cycleCameraMode() {
      const order = ["vamp3d", "tps3d", "top"];
      const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
      return this.setCameraMode(next);
    }

    adjustZoom(delta) {
      if (!this.is3DMode()) return;
      this.camZoom = Math.max(0.75, Math.min(1.42, (this.camZoom || 1.0) + delta));
    }

    rotateCamera(deltaYaw) {
      if (!this.is3DMode()) return;
      const camCfg = (CFG && CFG.camera) || {};
      if (camCfg.preset !== "legacy" && !camCfg.allowRotation) return;
      this.cameraYaw += deltaYaw;
    }

    getPermStats() {
      const pu = (this.saveState && this.saveState.permUpgrades) || {};
      return {
        atkMult: 1 + (pu.atk || 0) * 0.12,
        hpBonus: (pu.hp || 0) * 500,
        critChance: 0.14 + (pu.crit || 0) * 0.04,
        magnetBonus: (pu.magnet || 0) * 25,
        feverChargeMult: 1 + (pu.fever || 0) * 0.18,
        feverDurBonus: (pu.fever || 0) * 0.8,
        goldMult: 1 + (pu.greed || 0) * 0.15,
        expMult: 1 + (pu.greed || 0) * 0.12,
      };
    }

    hasRelic(id) {
      return Array.isArray(this.relics) && this.relics.includes(id);
    }

    hasSynergy(id) {
      return Array.isArray(this.synergies) && this.synergies.includes(id);
    }

    hasEvolution(id) {
      return this.hasSynergy(id);
    }

    getSkillCfg(id) {
      return (CFG.skills || []).find((s) => s.id === id) || null;
    }

    getSkillVal(id, arrKey = "valuesByLv", fallback = 0) {
      const lv = (this.skillLevels && this.skillLevels[id]) || 0;
      if (lv <= 0) return fallback;
      const cfg = this.getSkillCfg(id);
      if (!cfg || !Array.isArray(cfg[arrKey]) || !cfg[arrKey].length) return fallback;
      const idx = Math.max(0, Math.min(cfg[arrKey].length - 1, lv - 1));
      return cfg[arrKey][idx];
    }

    getEvolutionCfg(id) {
      return (CFG.evolutions || []).find((e) => e.id === id) || null;
    }

    findEvolutionHint(skillId) {
      const evo = (CFG.evolutions || []).find((e) => e.weaponId === skillId || e.passiveId === skillId);
      if (!evo || this.hasEvolution(evo.id)) return "";
      const partnerId = evo.weaponId === skillId ? evo.passiveId : evo.weaponId;
      const partnerCfg = this.getSkillCfg(partnerId);
      if (!partnerCfg) return "";
      const partnerLv = this.skillLevels[partnerId] || 0;
      const partnerMax = evo.weaponId === skillId ? evo.passiveLv : evo.weaponLv;
      const status = partnerLv >= partnerMax ? "✅MAX" : `Lv.${partnerLv}/${partnerMax}`;
      return `🔗 진화 짝꿍: ${partnerCfg.icon}${partnerCfg.name}(${status}) → ${evo.icon}${evo.name}`;
    }

    getBuildStats() {
      return {
        atkMult: 1 + this.getSkillVal("atk_power", "valuesByLv", 0),
        atkSpdMult: 1 + this.getSkillVal("atk_speed", "valuesByLv", 0),
        moveSpdMult: 1 + this.getSkillVal("haste", "valuesByLv", 0),
        energyRegenMult: 1 + this.getSkillVal("haste", "energyMultByLv", 0),
        regenPerSec: this.getSkillVal("regen", "valuesByLv", 0),
        magnetBonus: this.getSkillVal("magnet_up", "valuesByLv", 0),
        critBonus: this.getSkillVal("crit_up", "valuesByLv", 0),
        projSizeMult: 1 + this.getSkillVal("proj_size", "valuesByLv", 0),
        extraProj: this.getSkillVal("extra_proj", "valuesByLv", 0),
        extraPierce: this.getSkillVal("pierce_up", "valuesByLv", 0),
      };
    }

    addFever(amount) {
      if (this.feverTimer > 0) return;
      const ps = this.getPermStats();
      this.fever = Math.min(100, this.fever + amount * ps.feverChargeMult);
      if (this.fever >= 100) {
        this.activateFever();
      }
    }

    activateFever() {
      const ps = this.getPermStats();
      this.fever = 0;
      this.feverTimer = 8.0 + ps.feverDurBonus;
      this.invulnTimer = Math.max(this.invulnTimer, 1.0);
      this.triggerShake(0.24, 1.0);
      if (SFX.feverStart) SFX.feverStart();
      else SFX.ultSquad();
      this.spawnBurst(this.px, this.py, "#facc15", 34);
      this.spawnBurst(this.px, this.py, "#fb7185", 20);
      if (window.SURV_STORAGE && window.SURV_STORAGE.addStat) {
        window.SURV_STORAGE.addStat(this.saveState, "totalFevers", 1);
      }
      this.showOnceHint("hint_fever_first", "🔥 FEVER! 공속·이속·보상 2배!", 2.0);
      this.emitHud();
    }

    triggerFieldEvent(forcedType = null) {
      const evCfg = (CFG && CFG.fieldEvents) || {};
      if (evCfg.enabled === false && !forcedType) return;
      const clPop = this.getClarityCfg().popups;
      const order = ["supply", "gold_rush", "star_fever"];
      const kind = forcedType || order[this.fieldEventSeq % order.length];
      this.fieldEventSeq += 1;
      const stMult = (this.getStageConfig().rewardMult || 1.0);

      if (kind === "supply") {
        const ang = Math.random() * Math.PI * 2;
        const dist = 240 + Math.random() * 140;
        const pt = this.findOpenPoint(this.px + Math.cos(ang) * dist, this.py + Math.sin(ang) * dist, 52);
        const dur = Math.max(12, Number(evCfg.supplyDurationSec) || 25);
        const dropGold = Math.round((Number(evCfg.supplyGoldBase) || 100) * stMult);
        const healPct = Math.round((Number(evCfg.supplyHealPct) || 0.30) * 100);
        this.supplyDrop = { x: pt.x, y: pt.y, radius: 78, timer: dur, maxTimer: dur };
        this.activeEvent = {
          kind: "supply",
          icon: "🪂",
          title: "황금 공중 보급 투하!",
          desc: "빛나는 노란 구역으로 이동해 보급상자를 회수하세요!",
          rewardText: `🎁 전설 유물 3택1 · +${dropGold}G · 체력 ${healPct}% 회복`,
          color: "#facc15",
          timer: dur,
          maxTimer: dur,
          x: pt.x,
          y: pt.y,
        };
        if (SFX.supplyDrop) SFX.supplyDrop();
        else SFX.chestOpen();
        this.evoFlashColor = "#facc15";
        this.evoFlashTimer = 0.22;
        this.spawnImpactRing(pt.x, pt.y, 135, "#fde047", 5.5, 0.45);
        this.spawnImpactRing(pt.x, pt.y, 85, "#ffffff", 4.0, 0.32);
        this.spawnBurst(pt.x, pt.y, "#fde047", 30);
        if (!clPop.suppressRoutineFloatSpam) {
          this.pushFloatText(this.px, this.py - 64, "🪂 황금 보급 투하!", "#fde047", { life: 1.2, big: true });
        }
      } else if (kind === "gold_rush") {
        const cnt = Math.max(2, Number(evCfg.goldRushCount) || 3);
        const dur = Math.max(12, Number(evCfg.goldRushDurationSec) || 22);
        if (SFX.chestOpen) SFX.chestOpen();
        this.evoFlashColor = "#fbbf24";
        this.evoFlashTimer = 0.22;
        let firstPt = { x: this.px + 260, y: this.py };
        for (let i = 0; i < cnt; i += 1) {
          const a = (Math.PI * 2 * i) / cnt + 0.45;
          const pt = this.findOpenPoint(this.px + Math.cos(a) * 290, this.py + Math.sin(a) * 290, 34);
          if (i === 0) firstPt = pt;
          this.spawnEnemyAt(pt.x, pt.y, "gold");
          const last = this.enemies[this.enemies.length - 1];
          if (last) { last.alerted = true; last.isEventTarget = true; }
          this.spawnImpactRing(pt.x, pt.y, 86, "#fde047", 4.5, 0.36);
          this.spawnBurst(pt.x, pt.y, "#fde047", 14);
        }
        this.activeEvent = {
          kind: "gold_rush",
          icon: "👑",
          title: "황금 오리 보물 행진!",
          desc: `반짝이는 황금 오리 ${cnt}마리가 나타났어요! 도망가기 전에 잡으세요!`,
          rewardText: "🎁 마리당 보물상자 + 대량 골드 + 에너지 MAX",
          color: "#fbbf24",
          timer: dur,
          maxTimer: dur,
          x: firstPt.x,
          y: firstPt.y,
          targetCount: cnt,
          killedCount: 0,
        };
        if (!clPop.suppressRoutineFloatSpam) {
          this.pushFloatText(this.px, this.py - 64, `👑 황금 오리 ${cnt}마리 출현!`, "#fde047", { life: 1.2, big: true });
        }
      } else {
        // 🌟 별빛 피버 타임! (기존 10마리 억지 포위 대신 12초간 2배 보너스 버프 + 적당한 5마리 보석 적!)
        const dur = Math.max(8, Number(evCfg.starFeverDurationSec) || 12);
        const mobCnt = Math.max(3, Number(evCfg.starFeverBonusMobs) || 5);
        this.starFeverTimer = dur;
        this.addFever(32);
        if (SFX.comboMilestone) SFX.comboMilestone();
        else if (SFX.levelUp) SFX.levelUp();
        this.evoFlashColor = "#38bdf8";
        this.evoFlashTimer = 0.24;
        this.spawnImpactRing(this.px, this.py, 150, "#38bdf8", 5.5, 0.42);
        this.spawnBurst(this.px, this.py, "#fde047", 24);
        for (let i = 0; i < mobCnt; i += 1) {
          const a = (Math.PI * 2 * i) / mobCnt + Math.random() * 0.3;
          const pt = this.findOpenPoint(this.px + Math.cos(a) * 380, this.py + Math.sin(a) * 380, 32);
          this.spawnEnemyAt(pt.x, pt.y, "normal");
          const last = this.enemies[this.enemies.length - 1];
          if (last) {
            last.alerted = true;
            last.isEventTarget = true;
            last.bonusGemDrop = true;
          }
          this.spawnImpactRing(pt.x, pt.y, 64, "#38bdf8", 3.5, 0.30);
        }
        this.activeEvent = {
          kind: "star_fever",
          icon: "🌟",
          title: "별빛 피버 타임 발동!",
          desc: `${dur}초간 골드·EXP 2배 + 공격속도 +25%! 보너스 적 ${mobCnt}마리 처치!`,
          rewardText: "⚡ 공속 +25% · 🪙 골드·EXP 2배 · 보석 대방출",
          color: "#38bdf8",
          timer: dur,
          maxTimer: dur,
          x: this.px,
          y: this.py,
          targetCount: mobCnt,
          killedCount: 0,
        };
        if (!clPop.suppressRoutineFloatSpam) {
          this.pushFloatText(this.px, this.py - 64, "🌟 별빛 피버! 골드·EXP 2배!", "#7dd3fc", { life: 1.2, big: true });
        }
      }
      this.emitHud();
    }

    openRelicChoices() {
      const pool = CFG.relics || [];
      if (!pool.length) return;
      // 이미 레벨업/클리어/다른 모달이 열려 있으면 충돌 방지용 큐에 안전하게 예약!
      if (this.mode !== "playing") {
        this.pendingRelic = true;
        return;
      }
      this.pendingRelic = false;
      const unowned = pool.filter((r) => !this.hasRelic(r.id));
      const src = unowned.length >= 3 ? unowned : pool;
      const picks = [...src].sort(() => Math.random() - 0.5).slice(0, 3);
      if (!picks.length) return;
      this.mode = "relic";
      this.moveVec = { x: 0, y: 0 };
      this.fireHeld = false;
      this.emitHud();
      if (typeof this.cb.onRelicPick === "function") {
        try {
          this.cb.onRelicPick(picks);
        } catch (_err) {
          this.applyRelicChoice(picks[0].id);
        }
      } else {
        this.applyRelicChoice(picks[0].id);
      }
    }

    applyRelicChoice(relicId) {
      const rCfg = (CFG.relics || []).find((r) => r.id === relicId);
      if (rCfg && !this.hasRelic(relicId)) {
        this.relics.push(relicId);
      }
      if (SFX.synergyEvo) SFX.synergyEvo();
      else SFX.upgrade();
      this.spawnBurst(this.px, this.py, "#c084fc", 26);
      if (rCfg) {
        this.pushFloatText(this.px, this.py - 60, `🎲 ${rCfg.icon} ${rCfg.name} 장착!`, "#e879f9", { life: 1.4, big: true });
      }
      this.mode = "playing";
      this.lastAt = performance.now();
      this.invulnTimer = Math.max(this.invulnTimer, 1.1);
      // 유물 직후 스킬 팝업이 1초 만에 또 뜨지 않도록 최소 4초 여유 보장!
      this.levelUpModalCd = Math.max(this.levelUpModalCd || 0, 4.0);
      this.saveCurrentRun(false);
      this.emitHud();
    }

    getDifficultyConfig(diffId = null) {
      const defId = (CFG && CFG.difficulties && CFG.difficulties.defaultId) || "easy";
      const id = diffId || this.difficultyId || (this.saveState && this.saveState.difficultyId) || defId;
      if (window.SURV_STORAGE && window.SURV_STORAGE.getDifficultyCfg) {
        return window.SURV_STORAGE.getDifficultyCfg(id);
      }
      const list = (CFG && CFG.difficulties && Array.isArray(CFG.difficulties.list)) ? CFG.difficulties.list : [];
      return list.find((d) => d.id === id) || list[0] || {
        id: "normal", icon: "🐥🐥", name: "보통", shortName: "🐥🐥보통", subLabel: "중간", stars: "⭐⭐", color: "#facc15",
        spawnSpeedMult: 1, maxEnemiesMult: 1, enemyHpMult: 1, enemyDmgMult: 1,
      };
    }

    setDifficulty(diffId) {
      const cleanId = (window.SURV_STORAGE && window.SURV_STORAGE.sanitizeDifficultyId)
        ? window.SURV_STORAGE.sanitizeDifficultyId(diffId)
        : (diffId || "easy");
      this.difficultyId = cleanId;
      if (this.saveState) {
        this.saveState.difficultyId = cleanId;
        window.SURV_STORAGE.save(this.saveState);
      }
      return this.getDifficultyConfig(cleanId);
    }

    // ===== 📖 첫 플레이 점진적 가이드 / 튜토리얼 엔진 (레벨 5까지 한 번에 하나씩 · 100% Config 주도!) =====
    getTutorialCfg() {
      const t = (CFG && CFG.tutorial) || {};
      const rawSteps = Array.isArray(t.steps) ? t.steps : [];
      const steps = rawSteps.filter((s) => s && s.enabled !== false);
      return {
        enabled: t.enabled !== false,
        autoStartFirstPlay: t.autoStartFirstPlay !== false,
        maxGuideLevel: Math.max(2, Math.floor(Number(t.maxGuideLevel) || 5)),
        showBilingualSub: t.showBilingualSub !== false,
        damageMultDuringTutorial: typeof t.damageMultDuringTutorial === "number" ? t.damageMultDuringTutorial : 0.35,
        minHpRatioDuringTutorial: typeof t.minHpRatioDuringTutorial === "number" ? t.minHpRatioDuringTutorial : 0.35,
        firstCompleteBonusGold: Math.max(0, Math.floor(Number(t.firstCompleteBonusGold) || 50)),
        guideCharacter: t.guideCharacter || { id: "pig_guide", icon: "🐷", name: { ko: "꿀꿀 가이드", vi: "Heo Hướng Dẫn", en: "Piggy Guide" } },
        steps,
      };
    }

    requestTutorialReplay() {
      this._forceTutorialReplay = true;
    }

    startTutorial(isReplay = false) {
      const cfg = this.getTutorialCfg();
      if (!cfg.enabled || !cfg.steps.length) {
        this.tutorial = null;
        return null;
      }
      this.tutorial = {
        active: true,
        replay: !!isReplay,
        stepIdx: 0,
        visible: false,
        waitElapsed: 0,
        stepElapsed: 0,
        movedDist: 0,
        kiteDist: 0,
        gemsCollected: 0,
        completedIds: {},
      };
      // Step 0가 start 트리거면 즉시 표시 여부 체크
      this.checkTutorialTriggers(0);
      this.emitHud();
      return this.getTutorialSnapshot();
    }

    showTutorialStep(idx) {
      if (!this.tutorial || !this.tutorial.active) return;
      const cfg = this.getTutorialCfg();
      const step = cfg.steps[idx];
      if (!step) return;
      this.tutorial.stepIdx = idx;
      this.tutorial.visible = true;
      this.tutorial.stepElapsed = 0;
      this.tutorial.waitElapsed = 0;
      if (step.goalType === "gems") {
        const nearbyGems = this.gems.filter((g) => Math.hypot(g.x - this.px, g.y - this.py) < 260).length;
        const needSpawn = Math.max(0, (Math.floor(Number(step.gemSpawnCount) || 4)) - nearbyGems);
        const rad = Math.max(85, Number(step.gemSpawnRadiusPx) || 125);
        for (let i = 0; i < needSpawn; i += 1) {
          const ang = -Math.PI * 0.75 + (Math.PI * 1.5 * i) / Math.max(1, needSpawn - 1);
          const gx = Math.max(90, Math.min(WORLD_W - 90, this.px + Math.cos(ang) * rad));
          const gy = Math.max(90, Math.min(WORLD_H - 90, this.py + Math.sin(ang) * rad));
          const pt = this.findOpenPoint(gx, gy, 24);
          this.spawnPopGem("exp", pt.x, pt.y, 32);
        }
      } else if (step.goalType === "ult" && step.grantFullUltEnergy) {
        this.energy = this.maxEnergy;
      }
      this.emitHud();
    }

    checkTutorialTriggers(dtSec) {
      if (!this.tutorial || !this.tutorial.active || this.tutorial.visible) return;
      const cfg = this.getTutorialCfg();
      if (!this.tutorial.replay && this.level > cfg.maxGuideLevel) {
        this.finishTutorial(false);
        return;
      }
      const step = cfg.steps[this.tutorial.stepIdx];
      if (!step) {
        this.finishTutorial(false);
        return;
      }
      if (!this.tutorial.replay && step.maxLevel && this.level > step.maxLevel) {
        this.completeCurrentTutorialStep(true);
        return;
      }
      this.tutorial.waitElapsed += dtSec;
      const delay = Math.max(0, Number(step.delaySec) || 0);
      if (this.tutorial.waitElapsed < delay) return;

      const trig = step.trigger || "start";
      if (trig === "start") {
        this.showTutorialStep(this.tutorial.stepIdx);
      } else if (trig === "enemies_near") {
        const distLim = Math.max(150, Number(step.nearEnemyDistPx) || 320);
        const reqCnt = Math.max(1, Math.floor(Number(step.nearEnemyCount) || 2));
        const nearCnt = this.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - this.px, e.y - this.py) <= distLim).length;
        const fb = Number(step.fallbackAfterSec) || 6.0;
        if (nearCnt >= reqCnt || this.tutorial.waitElapsed >= fb) {
          this.showTutorialStep(this.tutorial.stepIdx);
        }
      } else if (trig === "gems_dropped") {
        const fb = Number(step.fallbackAfterSec) || 5.0;
        if (this.gems.length >= 1 || this.tutorial.waitElapsed >= fb) {
          this.showTutorialStep(this.tutorial.stepIdx);
        }
      } else if (trig === "levelup_modal") {
        // 레벨업 모달은 openLevelUpChoices()에서 직접 트리거됨!
      } else if (trig === "pet_or_ult") {
        const minLv = Math.max(1, Number(step.minLevel) || 2);
        const fb = Number(step.fallbackAfterSec) || 4.5;
        if (this.level >= minLv || this.energy >= CFG.world.ultCost || this.tutorial.waitElapsed >= fb) {
          this.showTutorialStep(this.tutorial.stepIdx);
        }
      }
    }

    notifyTutorialLevelUpOpen() {
      if (!this.tutorial || !this.tutorial.active) return;
      const cfg = this.getTutorialCfg();
      const idx = cfg.steps.findIndex((s) => s.id === "levelup_pick" || s.trigger === "levelup_modal");
      if (idx < 0 || this.tutorial.completedIds[cfg.steps[idx].id]) return;
      // 이전 단계(gems 등)가 완료 직전이었어도 레벨업 모달이 뜨면 즉시 레벨업 선택 가이드를 보여줌!
      this.tutorial.stepIdx = idx;
      this.showTutorialStep(idx);
    }

    notifyTutorialLevelUpPicked() {
      if (!this.tutorial || !this.tutorial.active) return;
      const cfg = this.getTutorialCfg();
      const step = cfg.steps[this.tutorial.stepIdx];
      if (step && (step.goalType === "levelup_pick" || step.trigger === "levelup_modal")) {
        this.completeCurrentTutorialStep(false);
      }
    }

    completeCurrentTutorialStep(silent = false) {
      if (!this.tutorial || !this.tutorial.active) return this.getTutorialSnapshot();
      const cfg = this.getTutorialCfg();
      const curStep = cfg.steps[this.tutorial.stepIdx];
      if (curStep) this.tutorial.completedIds[curStep.id] = true;
      this.tutorial.visible = false;
      this.tutorial.waitElapsed = 0;
      this.tutorial.stepElapsed = 0;

      if (!silent) {
        if (SFX.gem) SFX.gem();
        this.spawnBurst(this.px, this.py, "#fde047", 14);
      }
      // 아직 완료되지 않은 다음 단계 찾기
      let nextIdx = -1;
      for (let i = this.tutorial.stepIdx + 1; i < cfg.steps.length; i += 1) {
        if (!this.tutorial.completedIds[cfg.steps[i].id]) {
          nextIdx = i;
          break;
        }
      }
      if (nextIdx < 0) {
        return this.finishTutorial(false);
      }
      this.tutorial.stepIdx = nextIdx;
      if (!silent) {
        this.pushFloatText(this.px, this.py - 56, `✨ ${nextIdx}/${cfg.steps.length} 잘했어요!`, "#4ade80", { life: 1.0, big: true });
      }
      this.emitHud();
      return this.getTutorialSnapshot();
    }

    advanceTutorialStep() {
      if (!this.tutorial || !this.tutorial.active) return this.getTutorialSnapshot();
      // 사용자가 '다음 ▶'을 누르면 현재 단계를 완료하고, 다음 단계가 대기 중이면 바로 진행!
      return this.completeCurrentTutorialStep(false);
    }

    finishTutorial(skipped = false) {
      const wasActive = !!(this.tutorial && this.tutorial.active);
      this.tutorial = null;
      const cfg = this.getTutorialCfg();
      let res = { rewarded: false, bonusGold: 0 };
      if (window.SURV_STORAGE && window.SURV_STORAGE.completeTutorial && this.saveState) {
        res = window.SURV_STORAGE.completeTutorial(this.saveState, skipped ? 0 : cfg.firstCompleteBonusGold);
        if (typeof this.cb.onSaveUpdated === "function") this.cb.onSaveUpdated(this.saveState);
      }
      if (wasActive) {
        if (!skipped) {
          if (SFX.levelUp) SFX.levelUp();
          this.spawnBurst(this.px, this.py, "#4ade80", 22);
          const giftTxt = res.rewarded ? ` (+${res.bonusGold}G 선물!)` : "";
          this.pushFloatText(this.px, this.py - 62, `🎉 가이드 완료! 이제 용사님 차례!${giftTxt}`, "#fde047", { life: 1.5, big: true });
        } else {
          this.pushFloatText(this.px, this.py - 56, "⏭️ 가이드를 건너뛰었어요!", "#bae6fd", { life: 1.1 });
        }
      }
      this.emitHud();
      return { done: true, skipped: !!skipped, ...res };
    }

    recordTutorialDash() {
      if (!this.tutorial || !this.tutorial.active || !this.tutorial.visible) return;
      const cfg = this.getTutorialCfg();
      const step = cfg.steps[this.tutorial.stepIdx];
      if (step && step.goalType === "kite") {
        this.completeCurrentTutorialStep(false);
      }
    }

    recordTutorialUlt() {
      if (!this.tutorial || !this.tutorial.active) return;
      const cfg = this.getTutorialCfg();
      const step = cfg.steps[this.tutorial.stepIdx];
      if (step && step.goalType === "ult") {
        this.completeCurrentTutorialStep(false);
      }
    }

    recordTutorialGem() {
      if (!this.tutorial || !this.tutorial.active || !this.tutorial.visible) return;
      const cfg = this.getTutorialCfg();
      const step = cfg.steps[this.tutorial.stepIdx];
      if (!step || step.goalType !== "gems") return;
      this.tutorial.gemsCollected += 1;
      if (this.tutorial.gemsCollected >= (step.goalTarget || 2)) {
        this.completeCurrentTutorialStep(false);
      }
    }

    getTutorialSnapshot() {
      if (!this.tutorial || !this.tutorial.active) return null;
      const cfg = this.getTutorialCfg();
      const step = cfg.steps[this.tutorial.stepIdx];
      if (!step) return null;
      const target = Math.max(1, Number(step.goalTarget) || 1);
      let cur = 0;
      if (step.goalType === "move") cur = Math.min(target, Math.round(this.tutorial.movedDist));
      else if (step.goalType === "kite") cur = Math.min(target, Math.round(this.tutorial.kiteDist));
      else if (step.goalType === "gems") cur = Math.min(target, this.tutorial.gemsCollected);
      else cur = 0;
      return {
        active: true,
        visible: !!this.tutorial.visible,
        replay: !!this.tutorial.replay,
        stepIdx: this.tutorial.stepIdx,
        totalSteps: cfg.steps.length,
        isLast: this.tutorial.stepIdx >= cfg.steps.length - 1,
        inModal: step.trigger === "levelup_modal",
        showBilingualSub: cfg.showBilingualSub,
        guideCharacter: cfg.guideCharacter,
        step,
        progress: cur,
        target,
        pct: Math.min(100, Math.round((cur / target) * 100)),
        bonusGold: (!this.saveState || !this.saveState.tutorialRewardClaimed) ? cfg.firstCompleteBonusGold : 0,
      };
    }

    getStageConfig() {
      const list = CFG.stages || [];
      return list.find((s) => s.id === this.stageId) || list[0] || {
        id: "goldmark",
        name: "하노이 골드마크시티",
        hasSnow: false,
        startBanner: "🏙️ 하노이 골드마크시티 출격! 사파이어·루비 광장을 사수하라!",
      };
    }

    setStage(stageId, force = false) {
      const validIds = (CFG.stages || []).map((s) => s.id);
      const target = validIds.includes(stageId) ? stageId : "goldmark";
      if (!force && window.SURV_STORAGE && !window.SURV_STORAGE.isStageUnlocked(this.saveState, target)) {
        return this.stageId;
      }
      this.stageId = target;
      this.saveState.stageId = this.stageId;
      window.SURV_STORAGE.save(this.saveState);
      this.queue2DAssetsFor(this.stageId, this.hero && this.hero.id);
      if (this.renderer3d && this.renderer3d.ready) {
        this.renderer3d.setStage(this.stageId);
      }
      if (this.mode === "playing") {
        const st = this.getStageConfig();
        this.showBanner(`${st.icon || "🗺️"} ${st.name} 지역으로 전환!`, 2.2);
      }
      return this.stageId;
    }

    awardAccountExp(expGain = 0) {
      if (!window.SURV_STORAGE || !window.SURV_STORAGE.grantAccountExp) return null;
      const prog = window.SURV_STORAGE.grantAccountExp(this.saveState, expGain, this.level);
      if (prog && prog.unlockedStages && prog.unlockedStages.length > 0) {
        const names = prog.unlockedStages.map((s) => s.shortName || s.name).join(", ");
        if (SFX.stageClear) SFX.stageClear();
        this.showBanner(`🔓 ${names} 해금!`, 2.0, "important");
      }
      if (typeof this.cb.onSaveUpdated === "function") this.cb.onSaveUpdated(this.saveState);
      return prog;
    }

    getArcConfig() {
      return CFG.runArc || {
        durationSec: 180,
        difficultyStepSec: 20,
        hpScalePerStep: 0.16,
        dmgScalePerStep: 0.09,
        spdScalePerStep: 0.04,
        spawnRateScalePerStep: 0.08,
        maxAlivePerStep: 3,
        maxAliveCap: 60,
        miniBossScheduleSec: [50, 105],
        finalBossTimeSec: 165,
        miniBossHpMult: 11.5,
        miniBossDmgMult: 1.55,
        miniBossRewardGold: 110,
        acts: [],
      };
    }

    getHeroTier() {
      const accLv = (window.SURV_STORAGE && window.SURV_STORAGE.getEffectiveLevel)
        ? window.SURV_STORAGE.getEffectiveLevel(this.saveState)
        : 1;
      const powerLv = Math.max(this.level || 1, accLv);
      if (window.SURV_STORAGE && window.SURV_STORAGE.getHeroTier) {
        return window.SURV_STORAGE.getHeroTier(powerLv);
      }
      return { tier: 1, minLv: 1, scale: 1.0, crown: 0, wings: 0, orbs: 0, halo: false, color: "#38bdf8", name: { ko: "🌱 수습 탐험가" } };
    }

    getLevelScaling() {
      const ls = CFG.levelScaling || {};
      const lvDelta = Math.max(0, (this.level || 1) - (this.stageStartLv || 1));
      const hpMult = 1 + lvDelta * (Number(ls.hpPerHeroLv) || 0.12);
      const dmgMult = 1 + lvDelta * (Number(ls.dmgPerHeroLv) || 0.055);
      const spdBonus = Math.min(Number(ls.maxSpdBonus) || 0.38, lvDelta * (Number(ls.spdPerHeroLv) || 0.015));
      const expMult = 1 + lvDelta * (Number(ls.expPerHeroLv) || 0.08);
      const goldMult = 1 + lvDelta * (Number(ls.goldPerHeroLv) || 0.07);
      const specialBonus = Math.min(0.42, lvDelta * (Number(ls.specialChancePerLv) || 0.012));
      return {
        level: this.level || 1,
        hpMult: Number(hpMult.toFixed(3)),
        dmgMult: Number(dmgMult.toFixed(3)),
        spdMult: Number((1 + spdBonus).toFixed(3)),
        expMult: Number(expMult.toFixed(3)),
        goldMult: Number(goldMult.toFixed(3)),
        specialBonus: Number(specialBonus.toFixed(3)),
      };
    }

    getArcDifficulty() {
      const arc = this.getArcConfig();
      const stepSec = Math.max(5, Number(arc.difficultyStepSec) || 20);
      const tier = 1 + Math.floor(Math.max(0, this.elapsed || 0) / stepSec);
      const delta = tier - 1;
      return {
        tier,
        hpMult: 1 + delta * (Number(arc.hpScalePerStep) || 0.16),
        dmgMult: 1 + delta * (Number(arc.dmgScalePerStep) || 0.09),
        spdMult: 1 + delta * (Number(arc.spdScalePerStep) || 0.04),
        spawnIntervalMult: 1 / (1 + delta * (Number(arc.spawnRateScalePerStep) || 0.08)),
        maxAliveBonus: delta * (Number(arc.maxAlivePerStep) || 3),
        maxAliveCap: Number(arc.maxAliveCap) || 60,
      };
    }

    getCurrentAct() {
      const arc = this.getArcConfig();
      const acts = arc.acts || [];
      if (!acts.length) return { id: "act1", badge: "🌱 기 · 탐색", title: "", color: "#38bdf8" };
      if (this.stageBossSpawned || this.stagePhase === "boss" || this.stagePhase === "portal") {
        return acts[acts.length - 1];
      }
      let cur = acts[0];
      for (const a of acts) {
        if (this.elapsed >= a.startSec) cur = a;
      }
      return cur;
    }

    getArcSummary() {
      const arc = this.getArcConfig();
      const diff = this.getArcDifficulty();
      const act = this.getCurrentAct();
      const finalSec = Math.max(30, Number(arc.finalBossTimeSec) || 165);
      const sched = Array.isArray(arc.miniBossScheduleSec) ? arc.miniBossScheduleSec : [50, 105];
      const progressPct = (this.stageBossSpawned || this.stageClearedThisRun)
        ? 100
        : Math.max(0, Math.min(100, (this.elapsed / finalSec) * 100));

      let nextLabel = "";
      if (this.stagePhase === "endless") {
        nextLabel = `🔥 무한모드 · 난이도 Lv.${diff.tier}`;
      } else if (this.exitPortal && this.exitPortal.open) {
        nextLabel = "🚪 게이트 진입 시 클리어!";
      } else if (this.stageBossSpawned) {
        nextLabel = "👑 끝판 보스 결전 중!";
      } else {
        const nextMbSec = sched.find((sec, idx) => !this.spawnedMiniBosses.includes(idx) && sec > this.elapsed);
        if (typeof nextMbSec === "number") {
          const rem = Math.max(0, Math.ceil(nextMbSec - this.elapsed));
          nextLabel = `🛡️ 미니보스 ${rem}초`;
        } else {
          const rem = Math.max(0, Math.ceil(finalSec - this.elapsed));
          nextLabel = `👑 끝판보스 ${rem}초`;
        }
      }

      return {
        actId: act.id,
        actBadge: act.badge,
        actColor: act.color || "#38bdf8",
        diffTier: diff.tier,
        hpMult: Number(diff.hpMult.toFixed(2)),
        progressPct: Number(progressPct.toFixed(1)),
        nextLabel,
        finalBossTimeSec: finalSec,
        miniBossScheduleSec: sched,
        spawnedMiniBosses: [...this.spawnedMiniBosses],
        miniBossKills: this.miniBossKills,
        stageBossSpawned: !!this.stageBossSpawned,
        portalOpen: !!(this.exitPortal && this.exitPortal.open),
      };
    }

    spawnMiniBoss(idx) {
      if (this.spawnedMiniBosses.includes(idx)) return null;
      this.spawnedMiniBosses.push(idx);
      const stCfg = this.getStageConfig();
      const arc = this.getArcConfig();
      const diff = this.getArcDifficulty();
      const names = Array.isArray(stCfg.miniBosses) && stCfg.miniBosses.length
        ? stCfg.miniBosses
        : ["🛡️ 지역 정예 미니보스", "🛡️ 2차 정예 미니보스"];
      const title = names[idx % names.length];
      const pt = this.findOpenPoint(this.px + (idx % 2 === 0 ? 270 : -270), this.py - 190, 48);
      const diffCfg = this.getDifficultyConfig();
      const hp = Math.round(120 * (Number(arc.miniBossHpMult) || 7.5) * diff.hpMult * (stCfg.enemyHpMult || 1.0) * (diffCfg.enemyHpMult || 1.0));
      const dmg = Math.round(165 * (Number(arc.miniBossDmgMult) || 1.2) * diff.dmgMult * (stCfg.enemyDmgMult || 1.0) * (diffCfg.enemyDmgMult || 1.0));
      const mb = {
        x: pt.x,
        y: pt.y,
        kind: "miniboss",
        isBoss: false,
        isMiniBoss: true,
        isMissionElite: true,
        miniBossIdx: idx,
        bossTitle: title,
        radius: 38,
        hp,
        maxHp: hp,
        speed: 2.1 * diff.spdMult,
        damage: dmg,
        hitCd: 0,
        slowTimer: 0,
        hurtFlash: 0,
        wobble: 0,
        aiState: "chase",
        aiTimer: 2.2,
        chargeDir: { x: 1, y: 0 },
        bossPattern: 0,
      };
      this.enemies.push(mb);
      SFX.bossWarn();
      this.triggerShake(0.30, 1.25, null, null, true);
      this.evoFlashColor = "#f59e0b";
      this.evoFlashTimer = 0.36;
      this.triggerBossIntro(title, true);
      this.saveCurrentRun(false);
      this.emitHud();
      return mb;
    }

    spawnFinalStageBoss(reasonLabel = "⚠️ 모든 거점 해결!") {
      if (this.stageBossSpawned) return false;
      const stCfg = this.getStageConfig();
      this.stageBossSpawned = true;
      this.stagePhase = "boss";
      const bossTitle = stCfg.bossName || "👑 지역 수호 보스";
      const bPt = this.findOpenPoint(this.px, this.py - 300, 56);
      this.spawnEnemyAt(bPt.x, bPt.y, "boss", bossTitle);
      SFX.bossWarn();
      this.triggerShake(0.42, 1.5, null, null, true);
      this.evoFlashColor = "#ef4444";
      this.evoFlashTimer = 0.48;
      this.triggerBossIntro(bossTitle, false);
      this.saveCurrentRun(false);
      this.emitHud();
      return true;
    }

    updateRunArc() {
      if (this.stagePhase === "endless" || this.stageClearedThisRun) return;
      const arc = this.getArcConfig();
      const diff = this.getArcDifficulty();

      if (diff.tier > this.lastDiffTier) {
        this.lastDiffTier = diff.tier;
        if (!this.getClarityCfg().popups.suppressRoutineFloatSpam) {
          this.pushFloatText(this.px, this.py - 62, `⚡ 난이도 Lv.${diff.tier}`, "#fb923c", { life: 1.1 });
        }
      }

      const act = this.getCurrentAct();
      if (act && act.id !== this.lastActId) {
        this.lastActId = act.id;
        this.showBanner(`${act.badge} — ${act.title}`, 2.2, "routine");
      }

      // 주기적 미니보스 출격 체크
      const sched = Array.isArray(arc.miniBossScheduleSec) ? arc.miniBossScheduleSec : [50, 105];
      sched.forEach((sec, idx) => {
        if (this.elapsed >= sec && !this.spawnedMiniBosses.includes(idx) && !this.stageBossSpawned) {
          this.spawnMiniBoss(idx);
        }
      });

      // 끝판 보스 강림 시각 도달 시 자동 출격!
      const finalSec = Math.max(30, Number(arc.finalBossTimeSec) || 165);
      if (this.elapsed >= finalSec && !this.stageBossSpawned) {
        this.spawnFinalStageBoss("👑 최종 결전 시각 도달!!");
      }
    }

    trySpawnStageBoss() {
      const allDone = this.missions.length > 0 && this.missions.every((x) => x.done);
      if (!allDone || this.stageBossSpawned) return false;
      const stCfg = this.getStageConfig();
      const reqLv = Math.max(1, Number(stCfg.bossReqLv) || 3);
      if (this.level < reqLv) {
        this.stagePhase = "levelwait";
        this.showOnceHint(`hint_boss_lvreq_${this.stageId}`, `⭐ Lv.${reqLv} 달성 시 보스 등장!`, 2.2);
        this.emitHud();
        return false;
      }
      return this.spawnFinalStageBoss(`⚠️ Lv.${reqLv} & 거점 3곳 조기 완료!`);
    }

    findOpenPoint(targetX, targetY, pad = 52) {
      const clampX = (x) => Math.max(130, Math.min(WORLD_W - 130, x));
      const clampY = (y) => Math.max(130, Math.min(WORLD_H - 130, y));
      const tx = clampX(targetX);
      const ty = clampY(targetY);
      if (!this.isPointBlocked(tx, ty, pad)) return { x: tx, y: ty };
      for (let rad = 55; rad <= 420; rad += 45) {
        for (let a = 0; a < 12; a += 1) {
          const ang = (Math.PI * 2 * a) / 12;
          const cx = clampX(tx + Math.cos(ang) * rad);
          const cy = clampY(ty + Math.sin(ang) * rad);
          if (!this.isPointBlocked(cx, cy, pad)) return { x: cx, y: cy };
        }
      }
      return { x: this.px + 180, y: this.py };
    }

    initStageMissions() {
      const stCfg = this.getStageConfig();
      const defs = stCfg.missions || [];
      const mult = stCfg.rewardMult || 1.0;
      this.missions = [];
      this.stagePhase = "explore";
      this.stageBossSpawned = false;
      this.stageClearedThisRun = false;
      this.exitPortal = { open: false, x: this.px, y: this.py - 220, radius: 94, holdSec: 0 };

      defs.forEach((def, idx) => {
        let pt = this.findOpenPoint(def.rx * WORLD_W, def.ry * WORLD_H, 54);
        // 시작 지점과 너무 가까우면 조금 떨어뜨려 탐험하는 재미 확보!
        if (Math.hypot(pt.x - this.px, pt.y - this.py) < 230) {
          const ang = (idx * 2.1) + 0.6;
          pt = this.findOpenPoint(this.px + Math.cos(ang) * 320, this.py + Math.sin(ang) * 320, 54);
        }
        const m = {
          id: def.id,
          type: def.type,
          icon: def.icon,
          title: def.title,
          hint: def.hint,
          fact: def.fact,
          x: pt.x,
          y: pt.y,
          radius: 92,
          progress: 0,
          needSec: 3.0,
          done: false,
          playerInside: false,
          tickCd: 0,
          surgeCd: 0.9,
          eliteRef: null,
        };
        if (def.type === "elite") {
          const diffCfgE = this.getDifficultyConfig();
          const hp = Math.round(780 * mult * (diffCfgE.enemyHpMult || 1.0));
          const elite = {
            x: pt.x,
            y: pt.y,
            homeX: pt.x,
            homeY: pt.y,
            alerted: false,
            alertFlash: 0,
            patrolAngle: Math.random() * Math.PI * 2,
            patrolTimer: 1.5,
            kind: "dash",
            isBoss: false,
            isMissionElite: true,
            missionId: def.id,
            bossTitle: `🛡️ ${def.title}`,
            radius: 34,
            hp,
            maxHp: hp,
            speed: 2.05,
            damage: Math.round(250 * (diffCfgE.enemyDmgMult || 1.0)),
            hitCd: 0,
            slowTimer: 0,
            hurtFlash: 0,
            wobble: Math.random() * Math.PI * 2,
            aiState: "chase",
            aiTimer: 2.0,
            chargeDir: { x: 1, y: 0 },
            bossPattern: 0,
          };
          this.enemies.push(elite);
          m.eliteRef = elite;
        }
        this.missions.push(m);
      });
    }

    completeMission(m) {
      if (!m || m.done) return;
      m.done = true;
      m.playerInside = false;
      const stCfg = this.getStageConfig();
      const mult = stCfg.rewardMult || 1.0;
      const bonusGold = Math.round(55 * mult);
      this.runGold += bonusGold;

      if (SFX.missionComplete) SFX.missionComplete();
      else SFX.levelUp();
      this.spawnBurst(m.x, m.y, "#facc15", 30);
      this.floatTexts.push({
        x: m.x,
        y: m.y - 44,
        text: `${m.icon} 해결! +${bonusGold}G`,
        color: "#fde047",
        life: 1.4,
        big: true,
      });

      // 지역 특산물 회복 음식 드롭! (🍜 쌀국수 / 🥖 반미 / ☕ 쓰어다 커피!)
      this.gems.push({ kind: "medkit", x: m.x + 28, y: m.y + 18, val: Math.round(this.maxHp * 0.28) });
      this.showBanner(m.fact || `${m.icon} ${m.title} 해결 완료!`, 3.6);

      // 대량 보너스 경험치 지급 + 영구 탐험가 EXP & 미션 통계 & 피버 적립!
      if (window.SURV_STORAGE && window.SURV_STORAGE.addStat) {
        window.SURV_STORAGE.addStat(this.saveState, "totalMissions", 1);
      }
      this.addFever(25);
      this.grantExp(Math.round(this.expNeed * 0.35));
      this.awardAccountExp(Math.round(80 * mult));

      // 3개 미션 모두 해결 + 목표 전투 레벨 달성 시 -> 지역 수호 보스 소환!!
      this.trySpawnStageBoss();
      this.saveCurrentRun(false);
      this.emitHud();
    }

    openExitPortal(nearX, nearY) {
      if (this.exitPortal && this.exitPortal.open) return;
      const stCfg = this.getStageConfig();
      const pt = this.findOpenPoint(nearX + 180, nearY - 120, 62);
      this.exitPortal = { open: true, x: pt.x, y: pt.y, radius: 94, holdSec: 0 };
      this.stagePhase = "portal";
      if (SFX.portalOpen) SFX.portalOpen();
      else SFX.chestOpen();
      this.spawnBurst(pt.x, pt.y, "#4ade80", 34);
      this.showBanner("🚪 다음 지역 포탈 오픈!", 2.0, "important");
      this.saveCurrentRun(false);
      this.emitHud();
    }

    updateMissionsAndPortal(dtSec) {
      // 1) 미션 3곳 체크 (점령 존 / 엘리트 수호 몹 위치 추적)
      for (const m of this.missions) {
        if (m.done) continue;
        if (m.type === "elite") {
          if (m.eliteRef && m.eliteRef.hp > 0) {
            m.x = m.eliteRef.x;
            m.y = m.eliteRef.y;
          } else {
            this.completeMission(m);
          }
          continue;
        }
        // 점령 미션 ("capture"): 원 안에 들어가 3초간 버티면 해결!
        const dist = Math.hypot(this.px - m.x, this.py - m.y);
        if (dist <= m.radius) {
          m.playerInside = true;
          m.progress = Math.min(m.needSec, m.progress + dtSec);
          m.tickCd -= dtSec;
          if (m.tickCd <= 0) {
            m.tickCd = 0.34;
            if (SFX.captureTick) SFX.captureTick(m.progress / m.needSec);
            this.spawnBurst(m.x + (Math.random() - 0.5) * 36, m.y + (Math.random() - 0.5) * 36, "#4ade80", 4);
          }
          // 점령 중엔 적당한 템포로 수비대 합류 (config captureSurgeIntervalSec 제어!)
          const scCfg = (CFG && CFG.spawnControl) || {};
          const surgeIv = Math.max(1.2, Number(scCfg.captureSurgeIntervalSec) || 2.6);
          const surgeCap = Math.max(10, Number(scCfg.captureSurgeMaxAlive) || 24);
          m.surgeCd -= dtSec;
          if (m.surgeCd <= 0 && this.enemies.length < surgeCap) {
            m.surgeCd = surgeIv;
            this.spawnWaveEnemy(Math.random() < 0.25 ? "dash" : "normal");
          }
          if (m.progress >= m.needSec) {
            this.completeMission(m);
          }
        } else {
          m.playerInside = false;
          if (m.progress > 0) {
            m.progress = Math.max(0, m.progress - dtSec * 0.25);
          }
        }
      }

      // 2) 🚪 3D 탈출/이동 포탈 게이트 진입 체크 (1.4초 머물면 클리어 모달 오픈!)
      if (this.exitPortal && this.exitPortal.open && !this.stageClearedThisRun) {
        const d = Math.hypot(this.px - this.exitPortal.x, this.py - this.exitPortal.y);
        if (d <= this.exitPortal.radius) {
          this.exitPortal.holdSec += dtSec;
          if (Math.random() < 0.45) {
            this.spawnBurst(this.exitPortal.x, this.exitPortal.y, "#fde047", 2);
          }
          if (this.exitPortal.holdSec >= 1.4) {
            this.stageClearedThisRun = true;
            this.triggerStageClear();
          }
        } else if (this.exitPortal.holdSec > 0) {
          this.exitPortal.holdSec = Math.max(0, this.exitPortal.holdSec - dtSec * 0.8);
        }
      }
    }

    triggerStageClear() {
      const stCfg = this.getStageConfig();
      const diffCfgC = this.getDifficultyConfig();
      const bonusGold = stCfg.clearBonusGold || 180;
      const mult = stCfg.rewardMult || 1.0;
      const clearExp = (stCfg.clearExpBonus || 280) + Math.round(this.kills * 4 * mult);
      this.mode = "stageclear";
      if (SFX.stageClear) SFX.stageClear();
      else SFX.chestOpen();
      const clrRes = window.SURV_STORAGE.recordStageClear(this.saveState, this.stageId, bonusGold, clearExp, this.level, this.difficultyId);
      const timeInt = Math.floor(this.elapsed);
      const resRec = window.SURV_STORAGE.recordResult(this.saveState, this.kills, timeInt, this.level, this.runGold, 0);
      const unlockedStages = [...(clrRes.unlockedStages || []), ...(resRec.unlockedStages || [])];
      window.SURV_STORAGE.clearActiveRun(this.saveState);
      if (typeof this.cb.onSaveUpdated === "function") this.cb.onSaveUpdated(this.saveState);
      this.emitHud();
      if (typeof this.cb.onStageClear === "function") {
        this.cb.onStageClear({
          stage: stCfg,
          difficulty: diffCfgC,
          firstClear: clrRes.firstClear,
          bonusGold,
          accountExpGained: clearExp,
          unlockedStages,
          runGold: this.runGold,
          kills: this.kills,
          timeSec: timeInt,
          level: this.level,
          saveState: this.saveState,
        });
      }
    }

    continueEndless() {
      this.mode = "playing";
      this.stagePhase = "endless";
      if (this.exitPortal) this.exitPortal.open = false;
      this.invulnTimer = 2.0;
      this.saveCurrentRun(false);
      this.showBanner("🔥 무한 파밍 모드 돌입!! 끝없이 골드와 최고 기록에 도전하라!", 3.2);
      this.emitHud();
    }

    selectHero(heroId) {
      const found = CFG.heroes.find((h) => h.id === heroId);
      if (found) {
        this.hero = found;
        this.saveState.heroId = heroId;
        window.SURV_STORAGE.save(this.saveState);
        this.queue2DAssetsFor(this.stageId, found.id);
        if (this.renderer3d && typeof this.renderer3d._queueHeroSprites === "function") {
          this.renderer3d._queueHeroSprites(found.id);
        }
      }
    }

    isGreenZoneCollisionEnabled(stageId = this.stageId) {
      const mc = (CFG && CFG.mapCollision) || {};
      const st = mc.byStage && mc.byStage[stageId];
      if (st && typeof st.greenZoneCollision === "boolean") return st.greenZoneCollision;
      return !!mc.defaultGreenZoneCollision;
    }

    isColliderSolid(c) {
      if (!c) return false;
      if (c.kind === "green") return this.isGreenZoneCollisionEnabled();
      return true;
    }

    // 실제 3D 메시 바닥 크기와 1:1 정합된 물리 충돌 박스 (보이는 것 = 막히는 것!)
    getColliderBox(c) {
      const mc = (CFG && CFG.mapCollision) || {};
      const sr = (mc.shrinkRatio && mc.shrinkRatio[c.kind]) || null;
      let rw = sr && typeof sr.w === "number" ? sr.w : 1.0;
      let rh = sr && typeof sr.h === "number" ? sr.h : 1.0;
      // 울타리는 가로/세로 방향에 따라 얇은 축만 슬림화!
      if (c.kind === "fence" && c.h > c.w) {
        const tmp = rw;
        rw = rh;
        rh = tmp;
      }
      const nw = c.w * rw;
      const nh = c.h * rh;
      return {
        x: c.x + (c.w - nw) * 0.5,
        y: c.y + (c.h - nh) * 0.5,
        w: nw,
        h: nh,
      };
    }

    isPointBlocked(x, y, pad = 26) {
      if (x < 60 || x > WORLD_W - 60 || y < 60 || y > WORLD_H - 60) return true;
      for (const c of this.worldColliders) {
        if (!this.isColliderSolid(c)) continue;
        const b = this.getColliderBox(c);
        if (x + pad > b.x && x - pad < b.x + b.w && y + pad > b.y && y - pad < b.y + b.h) {
          return true;
        }
      }
      return false;
    }

    resolveCircleVsColliders(ent, radius, includeCrates = true) {
      let collided = false;
      for (const c of this.worldColliders) {
        if (!this.isColliderSolid(c)) continue;
        const b = this.getColliderBox(c);
        const closestX = Math.max(b.x, Math.min(ent.x, b.x + b.w));
        const closestY = Math.max(b.y, Math.min(ent.y, b.y + b.h));
        const dx = ent.x - closestX;
        const dy = ent.y - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          collided = true;
          if (distSq > 0.0001) {
            const d = Math.sqrt(distSq);
            const push = radius - d;
            ent.x += (dx / d) * push;
            ent.y += (dy / d) * push;
          } else {
            const dl = Math.abs(ent.x - b.x);
            const dr = Math.abs(b.x + b.w - ent.x);
            const dt = Math.abs(ent.y - b.y);
            const db = Math.abs(b.y + b.h - ent.y);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) ent.x = b.x - radius;
            else if (m === dr) ent.x = b.x + b.w + radius;
            else if (m === dt) ent.y = b.y - radius;
            else ent.y = b.y + b.h + radius;
          }
        }
      }

      if (includeCrates) {
        for (const cr of this.crates) {
          if (cr.hp <= 0) continue;
          const dx = ent.x - cr.x;
          const dy = ent.y - cr.y;
          const d = Math.hypot(dx, dy);
          const minD = radius + cr.radius;
          if (d < minD) {
            collided = true;
            const nx = d > 0.01 ? dx / d : 1;
            const ny = d > 0.01 ? dy / d : 0;
            ent.x += nx * (minD - d);
            ent.y += ny * (minD - d);
          }
        }
      }

      ent.x = Math.max(60, Math.min(WORLD_W - 60, ent.x));
      ent.y = Math.max(60, Math.min(WORLD_H - 60, ent.y));
      return collided;
    }

    spawnSupplyCrates() {
      this.crates = [];
      let tries = 0;
      while (this.crates.length < 15 && tries < 240) {
        tries += 1;
        const cx = 140 + Math.random() * (WORLD_W - 280);
        const cy = 140 + Math.random() * (WORLD_H - 280);
        if (Math.hypot(cx - this.px, cy - this.py) < 165) continue;
        if (this.isPointBlocked(cx, cy, 42)) continue;
        if (this.crates.some((o) => Math.hypot(o.x - cx, o.y - cy) < 145)) continue;
        this.crates.push({ x: cx, y: cy, radius: 22, hp: 160, maxHp: 160, hurtFlash: 0 });
      }
    }

    damageCrate(cr, dmg) {
      if (cr.hp <= 0) return;
      cr.hp -= dmg;
      cr.hurtFlash = 0.12;
      if (cr.hp <= 0) {
        SFX.boom();
        this.spawnBurst(cr.x, cr.y, "#f59e0b", 18);
        this.runGold += 12;
        const r = Math.random();
        if (r < 0.48) {
          this.gems.push({ kind: "medkit", x: cr.x, y: cr.y, val: Math.round(this.maxHp * 0.25) });
        } else if (r < 0.72) {
          this.gems.push({ kind: "magnet", x: cr.x, y: cr.y, val: 1 });
        } else {
          for (let i = 0; i < 3; i += 1) {
            this.gems.push({ kind: "exp", x: cr.x + (i - 1) * 16, y: cr.y, val: 40 });
          }
        }
        this.floatTexts.push({ x: cr.x, y: cr.y - 26, text: "📦 +12G!", color: "#fef08a", life: 1.0 });
      }
    }

    startGame(saveState) {
      if (saveState) this.saveState = saveState;
      SFX.unlock();
      const ps = this.getPermStats();

      this.mode = "playing";
      this.px = TILE_W * 1.5;
      this.py = TILE_H * 0.5;
      this.cam2dX = this.px;
      this.cam2dY = this.py;
      this.cameraYaw = 0; // 북쪽(-Y) 눈밭 마을 길을 향해 출발!
      this.heroFacingBack = true;
      this.heroDir = "up";
      this.moveLeanX = 0;
      this.dangerLevel = 0;
      this.dangerPingCd = 0;
      this.closeThreats = [];
      this.edgeThreats = { top: 0, bottom: 0, left: 0, right: 0 };
      this.rearDanger = false;
      this.justDodgeCount = 0;
      if (this.renderer3d) this.renderer3d.camInitialized = false;
      this.facingAngle = -Math.PI * 0.5;
      this.facingLeft = false;
      this.difficultyId = (window.SURV_STORAGE && window.SURV_STORAGE.sanitizeDifficultyId)
        ? window.SURV_STORAGE.sanitizeDifficultyId(this.saveState && this.saveState.difficultyId)
        : (this.difficultyId || "easy");
      this.maxHp = this.hero.maxHp + ps.hpBonus;
      this.hp = this.maxHp;
      this.energy = 100;
      const stCfgStart = this.getStageConfig();
      this.stageStartLv = Math.max(1, Number(stCfgStart && stCfgStart.unlockLv) || 1);
      this.level = this.stageStartLv;
      this.exp = 0;
      const luInit = CFG.levelUp || {};
      this.expNeed = Math.max(85, Number(luInit.initialExpNeed) || 165);
      this.levelUpModalCd = 0;
      this.pendingRelic = false;
      this.kills = 0;
      this.runGold = 0;
      this.elapsed = 0;
      this.waveIdx = 0;
      this.bossSpawnedWave = {};
      this.spawnedMiniBosses = [];
      this.miniBossKills = 0;
      this.lastActId = "act1";
      this.lastDiffTier = 1;

      this.streakCount = 0;
      this.streakTimer = 0;
      this.lastStreakMilestone = 0;
      this.weaponEvolved = false;
      this.synergies = [];
      this.relics = [];
      this.fever = 0;
      this.feverTimer = 0;
      const evCfgInit = (CFG && CFG.fieldEvents) || {};
      this.fieldEventCd = Math.max(12, Number(evCfgInit.firstEventSec) || 38);
      this.fieldEventSeq = 0;
      this.supplyDrop = null;
      this.activeEvent = null;
      this.starFeverTimer = 0;
      this.lastNormalDamageTextAt = 0;
      this.lastBannerShownAt = 0;
      this.lowHpWarnCd = 0;
      this.isLowHp = false;
      this.hitIndicators = [];
      this.bossIntroBanner = null;
      this.buddyCd = 8;
      this.buddyTimer = 0;
      this.buddyTickCd = 0;
      this.buddyHero = null;
      this.activePets = [];
      this.flameMines = [];
      this.iceRingCd = 1.4;
      this.iceWaves = [];
      this.regenTickCd = 1.5;
      this.evoFlashTimer = 0;
      this.evoFlashColor = "#facc15";
      this.hitStopUntil = 0;

      const owCfg = (CFG && CFG.orbitWeapon) || {};
      const owStartLv = (owCfg.enabled !== false) ? Math.max(0, Math.min(5, Math.floor(Number(owCfg.startLv) || 0))) : 0;
      this.skillLevels = { main_up: 1 };
      this.activeSlots = ["main_up"];
      this.orbitIntroShown = false;
      this.orbitLabelTimer = 0;
      this.orbitLabelText = "";
      if (owStartLv >= 1) {
        this.skillLevels.orbit = owStartLv;
        this.activeSlots.push("orbit");
        this.triggerOrbitIntro();
      }
      this.mainCd = 0;
      this.scatterCd = 0;
      this.novaCd = 0;
      this.iceRingCd = 0;
      this.missileCd = 0;
      this.orbitBurstCd = 0;
      this.orbitBurstTimer = 0;
      this.dashTimer = 0;
      this.ultTimer = 0;
      this.ultTickCd = 0;
      this.invulnTimer = 0.8;
      this.shakeTimer = 0;
      this.shakePower = 0;
      this.shakeDirX = 0;
      this.shakeDirY = 0;
      this.lastShakeAt = 0;
      this.camPunchZoom = 0;
      this.slowMoTimer = 0;
      this.juiceFlashTimer = 0;
      this.hitFlash = 0;
      this.goldDuckCd = 20;

      this.enemies = [];
      this.bullets = [];
      this.enemyBullets = [];
      this.telegraphs = [];
      this.gems = [];
      this.particles = [];
      this.impactRings = [];
      this.hitSparks = [];
      this.deathPops = [];
      this.lastHitStopAt = 0;
      this.deathPops = [];
      this._particleFree = [];
      this._sparkFree = [];
      this._ringFree = [];
      this._deathPopFree = [];
      this._floatTextFree = [];
      this.poolMetrics = { reused: 0, allocated: 0, capped: 0 };
      this.lastHitStopAt = 0;
      this.lightningArcs = [];
      this.floatTexts = [];
      this.ghosts = [];
      this.footprints = [];
      this.spawnTimer = 1.0;

      this.spawnSupplyCrates();

      // ⚔️ 시작 적 배치: 기본(enemyAggro=false)은 안전 거리 바깥(320~440px)에 8마리 배치해 초반 완만하게 카이팅 시작!
      const scInit = (CFG && CFG.spawnControl) || {};
      const aggInit = (CFG && CFG.enemyAggro) || {};
      const safeR = Math.max(260, Number(scInit.initialPlayerSafeRadiusPx) || 320);
      if (aggInit.enabled && (Number(scInit.initialZoneGroups) || 0) > 0) {
        const zoneGroups = Math.max(2, Math.floor(Number(scInit.initialZoneGroups) || 6));
        const groupSize = Math.max(1, Math.floor(Number(scInit.initialGroupSize) || 2));
        for (let g = 0; g < zoneGroups; g += 1) {
          const baseAng = (Math.PI * 2 * g) / zoneGroups + (Math.random() - 0.5) * 0.35;
          const baseDist = safeR + 90 + Math.random() * 440;
          const gx = Math.max(160, Math.min(WORLD_W - 160, this.px + Math.cos(baseAng) * baseDist));
          const gy = Math.max(160, Math.min(WORLD_H - 160, this.py + Math.sin(baseAng) * baseDist));
          const anchor = this.findOpenPoint(gx, gy, 36);
          for (let k = 0; k < groupSize; k += 1) {
            const ox = anchor.x + (Math.random() - 0.5) * 76;
            const oy = anchor.y + (Math.random() - 0.5) * 76;
            if (!this.isPointBlocked(ox, oy, 30) && Math.hypot(ox - this.px, oy - this.py) >= safeR * 0.85) {
              const kind = (g === zoneGroups - 1 && k === groupSize - 1) ? "sniper" : (g === zoneGroups - 2 && k === 0) ? "dash" : "normal";
              this.spawnEnemyAt(ox, oy, kind);
            }
          }
        }
      } else {
        const diffCfgInit = this.getDifficultyConfig();
        const baseInitCnt = Math.max(4, Math.floor(Number(scInit.initialEnemyCount) || 8));
        const initCnt = Math.max(4, Math.round(baseInitCnt * (Number(diffCfgInit.maxEnemiesMult) || 1.0)));
        let spawned = 0;
        for (let i = 0; i < 24 && spawned < initCnt; i += 1) {
          const ang = (Math.PI * 2 * i) / initCnt + (Math.random() - 0.5) * 0.3;
          const dist = safeR + Math.random() * 120;
          const ex = this.px + Math.cos(ang) * dist;
          const ey = this.py + Math.sin(ang) * dist;
          if (!this.isPointBlocked(ex, ey, 30)) {
            const kind = spawned === initCnt - 1 ? "dash" : "normal";
            this.spawnEnemyAt(ex, ey, kind);
            spawned += 1;
          }
        }
      }

      const stCfg = this.getStageConfig();
      if (this.renderer3d && this.renderer3d.ready) {
        this.renderer3d.setStage(this.stageId);
      }
      this.initStageMissions();
      this.autoSaveCd = 8.0;
      this.saveCurrentRun(false);
      this.showBanner(`${this.hero.icon} ${this.hero.name} · ${stCfg.startBanner}`, 2.4, "start");
      this.initActivePets();
      const tutCfg = this.getTutorialCfg();
      const wantReplay = !!this._forceTutorialReplay;
      this._forceTutorialReplay = false;
      if (tutCfg.enabled && (wantReplay || (tutCfg.autoStartFirstPlay && this.saveState && !this.saveState.tutorialDone))) {
        this.startTutorial(wantReplay);
      } else {
        this.tutorial = null;
      }
      this.emitHud();
    }

    exportRunSnapshot() {
      const activeBoss = this.enemies.find((e) => e.isBoss && e.hp > 0);
      return {
        savedAt: Date.now(),
        heroId: this.hero.id,
        stageId: this.stageId,
        difficultyId: this.difficultyId || ((CFG && CFG.difficulties && CFG.difficulties.defaultId) || "easy"),
        cameraMode: this.cameraMode,
        cameraYaw: Number((this.cameraYaw || 0).toFixed(3)),
        camZoom: Number((this.camZoom || 1.0).toFixed(3)),
        px: Math.round(this.px),
        py: Math.round(this.py),
        facingAngle: Number((this.facingAngle || 0).toFixed(3)),
        hp: Math.max(1, Math.round(this.hp)),
        maxHp: Math.round(this.maxHp),
        energy: Math.round(this.energy),
        level: this.level,
        stageStartLv: this.stageStartLv || 1,
        exp: Math.round(this.exp),
        expNeed: Math.round(this.expNeed),
        kills: this.kills,
        runGold: this.runGold,
        elapsed: Number(this.elapsed.toFixed(1)),
        waveIdx: this.waveIdx,
        skillLevels: { ...this.skillLevels },
        activeSlots: [...this.activeSlots],
        weaponEvolved: !!this.weaponEvolved,
        synergies: [...(this.synergies || [])],
        evolutions: [...(this.synergies || [])],
        buildStats: this.getBuildStats(),
        relics: [...(this.relics || [])],
        fever: Math.round(this.fever || 0),
        feverTimer: Number((this.feverTimer || 0).toFixed(1)),
        justDodgeCount: this.justDodgeCount || 0,
        stagePhase: this.stagePhase,
        stageBossSpawned: !!this.stageBossSpawned,
        stageClearedThisRun: !!this.stageClearedThisRun,
        spawnedMiniBosses: [...(this.spawnedMiniBosses || [])],
        miniBossKills: this.miniBossKills || 0,
        bossSpawnedWave: { ...this.bossSpawnedWave },
        missions: (this.missions || []).map((m) => ({
          id: m.id,
          x: Math.round(m.x),
          y: Math.round(m.y),
          progress: Number((m.progress || 0).toFixed(2)),
          done: !!m.done,
          eliteHp: (m.eliteRef && m.eliteRef.hp > 0) ? Math.round(m.eliteRef.hp) : 0,
          eliteMaxHp: m.eliteRef ? Math.round(m.eliteRef.maxHp) : 0,
        })),
        boss: activeBoss ? {
          x: Math.round(activeBoss.x),
          y: Math.round(activeBoss.y),
          hp: Math.round(activeBoss.hp),
          maxHp: Math.round(activeBoss.maxHp),
          bossTitle: activeBoss.bossTitle || "👑 지역 수호 보스",
        } : null,
        exitPortal: this.exitPortal ? {
          open: !!this.exitPortal.open,
          x: Math.round(this.exitPortal.x),
          y: Math.round(this.exitPortal.y),
          radius: this.exitPortal.radius || 94,
          holdSec: Number((this.exitPortal.holdSec || 0).toFixed(2)),
        } : { open: false, x: 0, y: 0, radius: 94, holdSec: 0 },
      };
    }

    saveCurrentRun(showToast = false) {
      if (this.mode !== "playing" && this.mode !== "levelup") return false;
      const snap = this.exportRunSnapshot();
      const ok = window.SURV_STORAGE.saveActiveRun(this.saveState, snap);
      if (ok && showToast) {
        if (SFX.saveOk) SFX.saveOk();
        this.showBanner("💾 저장 완료", 1.4, "save");
      }
      if (ok && typeof this.cb.onSaveUpdated === "function") {
        this.cb.onSaveUpdated(this.saveState);
      }
      return ok;
    }

    resumeGame(saveState) {
      if (saveState) this.saveState = saveState;
      const run = this.saveState && this.saveState.activeRun;
      if (!run) {
        this.startGame(this.saveState);
        return false;
      }
      SFX.unlock();

      // 영웅 & 스테이지 & 난이도 & 카메라 복원
      const foundHero = CFG.heroes.find((h) => h.id === run.heroId) || CFG.heroes[0];
      this.hero = foundHero;
      this.saveState.heroId = foundHero.id;
      this.difficultyId = (window.SURV_STORAGE && window.SURV_STORAGE.sanitizeDifficultyId)
        ? window.SURV_STORAGE.sanitizeDifficultyId(run.difficultyId || this.saveState.difficultyId)
        : "normal";
      this.saveState.difficultyId = this.difficultyId;
      const validIds = (CFG.stages || []).map((s) => s.id);
      this.stageId = validIds.includes(run.stageId) ? run.stageId : "goldmark";
      this.saveState.stageId = this.stageId;
      if (this.renderer3d && this.renderer3d.ready) {
        this.renderer3d.setStage(this.stageId);
        this.renderer3d.camInitialized = false;
      }
      const can3d = !!(this.renderer3d && this.renderer3d.ready);
      this.cameraMode = (!can3d || run.cameraMode === "top") ? "top" : (run.cameraMode === "tps3d" ? "tps3d" : "vamp3d");
      if (this.canvas3d) {
        this.canvas3d.style.display = this.is3DMode() ? "block" : "none";
      }
      if (this.is3DMode() && this.renderer3d) {
        this.renderer3d.resize(this.vw, this.vh);
      }

      this.mode = "playing";
      const safePt = this.findOpenPoint(run.px, run.py, 26);
      this.px = safePt.x;
      this.py = safePt.y;
      this.cameraYaw = run.cameraYaw || 0;
      this.camZoom = run.camZoom || 1.0;
      this.facingAngle = run.facingAngle || -Math.PI * 0.5;
      this.facingLeft = false;
      this.heroFacingBack = true;
      this.heroDir = "up";
      this.moveLeanX = 0;

      const ps = this.getPermStats();
      this.maxHp = Math.max(run.maxHp || 1000, this.hero.maxHp + ps.hpBonus);
      this.hp = Math.max(1, Math.min(this.maxHp, run.hp || this.maxHp));
      this.energy = Math.max(0, Math.min(100, run.energy || 0));
      const stCfgResume = this.getStageConfig();
      this.stageStartLv = Math.max(1, Number(run.stageStartLv) || Number(stCfgResume && stCfgResume.unlockLv) || 1);
      this.level = Math.max(this.stageStartLv, run.level || this.stageStartLv);
      this.exp = Math.max(0, run.exp || 0);
      this.expNeed = Math.max(120, run.expNeed || (CFG.levelUp && CFG.levelUp.initialExpNeed) || 165);
      this.levelUpModalCd = 0;
      this.pendingRelic = false;
      this.kills = Math.max(0, run.kills || 0);
      this.runGold = Math.max(0, run.runGold || 0);
      this.elapsed = Math.max(0, run.elapsed || 0);
      this.waveIdx = Math.max(0, run.waveIdx || 0);
      this.bossSpawnedWave = { ...(run.bossSpawnedWave || {}) };
      this.justDodgeCount = run.justDodgeCount || 0;

      this.skillLevels = { main_up: 1, ...(run.skillLevels || {}) };
      this.activeSlots = (Array.isArray(run.activeSlots) && run.activeSlots.length) ? [...run.activeSlots] : ["main_up"];
      this.weaponEvolved = !!run.weaponEvolved;
      this.synergies = Array.isArray(run.synergies) ? [...run.synergies] : [];
      this.relics = Array.isArray(run.relics) ? [...run.relics] : [];
      this.fever = Math.max(0, Math.min(100, Number(run.fever) || 0));
      this.feverTimer = Math.max(0, Number(run.feverTimer) || 0);
      this.fieldEventCd = 20;
      this.supplyDrop = null;
      this.buddyCd = 8;
      this.buddyTimer = 0;
      this.buddyHero = null;
      this.flameMines = [];
      this.iceRingCd = 1.4;
      this.iceWaves = [];
      this.regenTickCd = 1.5;
      this.evoFlashTimer = 0;

      this.streakCount = 0;
      this.streakTimer = 0;
      this.lastStreakMilestone = 0;
      this.hitStopUntil = 0;
      this.dangerLevel = 0;
      this.dangerPingCd = 0;
      this.closeThreats = [];
      this.edgeThreats = { top: 0, bottom: 0, left: 0, right: 0 };
      this.rearDanger = false;

      this.mainCd = 0;
      this.scatterCd = 0;
      this.novaCd = 0;
      this.iceRingCd = 0;
      this.missileCd = 0;
      this.orbitBurstCd = 0;
      this.orbitBurstTimer = 0;
      this.dashTimer = 0;
      this.ultTimer = 0;
      this.ultTickCd = 0;
      this.invulnTimer = 2.2; // 이어하기 직후 안전 무적 2.2초!
      this.shakeTimer = 0;
      this.shakePower = 0;
      this.shakeDirX = 0;
      this.shakeDirY = 0;
      this.lastShakeAt = 0;
      this.camPunchZoom = 0;
      this.slowMoTimer = 0;
      this.juiceFlashTimer = 0;
      this.impactRings = [];
      this.hitSparks = [];
      this.hitFlash = 0;
      this.goldDuckCd = 18;
      this.autoSaveCd = 10.0;

      this.enemies = [];
      this.bullets = [];
      this.enemyBullets = [];
      this.telegraphs = [];
      this.gems = [];
      this.particles = [];
      this.lightningArcs = [];
      this.floatTexts = [];
      this.ghosts = [];
      this.footprints = [];
      this.spawnTimer = 0.5;

      this.spawnSupplyCrates();

      // 미션 3곳 & 엘리트 수호자 정확히 복원!
      const stCfg = this.getStageConfig();
      const defs = stCfg.missions || [];
      const savedMap = {};
      (run.missions || []).forEach((sm) => { savedMap[sm.id] = sm; });
      const mult = stCfg.rewardMult || 1.0;
      this.missions = [];

      defs.forEach((def, idx) => {
        const sm = savedMap[def.id];
        let pt = sm ? this.findOpenPoint(sm.x, sm.y, 48) : this.findOpenPoint(def.rx * WORLD_W, def.ry * WORLD_H, 54);
        const done = sm ? !!sm.done : false;
        const m = {
          id: def.id,
          type: def.type,
          icon: def.icon,
          title: def.title,
          hint: def.hint,
          fact: def.fact,
          x: pt.x,
          y: pt.y,
          radius: 92,
          progress: sm ? (sm.progress || 0) : 0,
          needSec: 3.0,
          done,
          playerInside: false,
          tickCd: 0,
          surgeCd: 0.9,
          eliteRef: null,
        };
        if (def.type === "elite" && !done) {
          const diffCfgR = this.getDifficultyConfig();
          const maxHp = (sm && sm.eliteMaxHp > 0) ? sm.eliteMaxHp : Math.round(780 * mult * (diffCfgR.enemyHpMult || 1.0));
          const curHp = (sm && sm.eliteHp > 0) ? Math.min(maxHp, sm.eliteHp) : maxHp;
          const elite = {
            x: pt.x,
            y: pt.y,
            kind: "dash",
            isBoss: false,
            isMissionElite: true,
            missionId: def.id,
            bossTitle: `🛡️ ${def.title}`,
            radius: 34,
            hp: curHp,
            maxHp,
            speed: 2.05,
            damage: Math.round(250 * (diffCfgR.enemyDmgMult || 1.0)),
            hitCd: 0,
            slowTimer: 0,
            hurtFlash: 0,
            wobble: Math.random() * Math.PI * 2,
            aiState: "chase",
            aiTimer: 2.0,
            chargeDir: { x: 1, y: 0 },
            bossPattern: 0,
          };
          this.enemies.push(elite);
          m.eliteRef = elite;
        }
        this.missions.push(m);
      });

      this.stagePhase = run.stagePhase || "explore";
      this.stageBossSpawned = !!run.stageBossSpawned;
      this.stageClearedThisRun = !!run.stageClearedThisRun;
      this.spawnedMiniBosses = Array.isArray(run.spawnedMiniBosses) ? [...run.spawnedMiniBosses] : [];
      this.miniBossKills = Math.max(0, Number(run.miniBossKills) || 0);
      this.lastDiffTier = this.getArcDifficulty().tier;
      this.lastActId = this.getCurrentAct().id;
      this.exitPortal = run.exitPortal
        ? { ...run.exitPortal, holdSec: 0 }
        : { open: false, x: this.px, y: this.py - 220, radius: 94, holdSec: 0 };

      // 보스전 중이었다면 보스도 체력 그대로 복원!
      if (run.boss && run.boss.hp > 0) {
        const bPt = this.findOpenPoint(run.boss.x, run.boss.y, 56);
        const beforeLen = this.enemies.length;
        this.spawnEnemyAt(bPt.x, bPt.y, "boss", run.boss.bossTitle || stCfg.bossName);
        if (this.enemies.length > beforeLen) {
          const b = this.enemies[this.enemies.length - 1];
          b.maxHp = Math.max(run.boss.maxHp || b.maxHp, run.boss.hp);
          b.hp = Math.min(b.maxHp, run.boss.hp);
        }
      } else if (this.stagePhase === "boss" && !this.exitPortal.open) {
        const bPt = this.findOpenPoint(this.px, this.py - 300, 56);
        this.spawnEnemyAt(bPt.x, bPt.y, "boss", stCfg.bossName || "👑 지역 수호 보스");
      }

      // 주변 일반 몹 6마리 안전 거리(>260px)에 배치
      let spawned = 0;
      for (let i = 0; i < 18 && spawned < 6; i += 1) {
        const ang = (Math.PI * 2 * i) / 6 + 0.3;
        const ex = this.px + Math.cos(ang) * (270 + Math.random() * 90);
        const ey = this.py + Math.sin(ang) * (270 + Math.random() * 90);
        if (!this.isPointBlocked(ex, ey, 30)) {
          this.spawnEnemyAt(ex, ey, spawned === 5 ? "dash" : "normal");
          spawned += 1;
        }
      }

      const doneCnt = this.missions.filter((m) => m.done).length;
      if (SFX.saveOk) SFX.saveOk();
      this.initActivePets();
      this.showBanner(`▶️ 이어하기 복귀! ${stCfg.shortName || stCfg.name} · Lv.${this.level} · 미션 ${doneCnt}/${this.missions.length}`, 3.0);
      this.emitHud();
      return true;
    }

    getClarityCfg() {
      const c = (CFG && CFG.clarity) || {};
      const enabled = c.enabled !== false;
      const pop = c.popups || {};
      const dng = c.danger || {};
      const bi = c.bossIntro || {};
      const out = c.outline || {};
      return {
        enabled,
        outline: {
          enabled: enabled && out.enabled !== false,
          heroOutlineColor: out.heroOutlineColor || "#090d16",
          enemyOutlineColor: out.enemyOutlineColor || "#090d16",
          normalRingEnabled: out.normalRingEnabled !== false,
        },
        enemyTypes: c.enemyTypes || {},
        bossIntro: {
          enabled: enabled && bi.enabled !== false,
          prefix: bi.prefix || "⚠️ BOSS",
          durationSec: Math.max(1.2, Number(bi.durationSec) || 2.6),
        },
        popups: {
          maxConcurrentFloatTexts: Math.max(3, Math.floor(Number(pop.maxConcurrentFloatTexts) || 10)),
          maxConcurrentPopups: Math.max(1, Math.floor(Number(pop.maxConcurrentPopups) || 1)),
          suppressKillStreaks: enabled && pop.suppressKillStreaks !== false,
          suppressRoutineFloatSpam: enabled && pop.suppressRoutineFloatSpam !== false,
          oneTimeHintsOnly: enabled && pop.oneTimeHintsOnly !== false,
          bannerScale: Math.max(0.6, Math.min(1.2, typeof pop.bannerScale === "number" ? pop.bannerScale : 0.82)),
          bannerCooldownSec: Math.max(0, typeof pop.bannerCooldownSec === "number" ? pop.bannerCooldownSec : 6.0),
          eventCardCompact: enabled && pop.eventCardCompact !== false,
        },
        danger: {
          lowHpThreshold: Math.max(0.1, Math.min(0.6, typeof dng.lowHpThreshold === "number" ? dng.lowHpThreshold : 0.30)),
          lowHpVignetteEnabled: enabled && dng.lowHpVignetteEnabled !== false,
          lowHpVignetteMaxAlpha: Math.max(0.1, Math.min(0.85, typeof dng.lowHpVignetteMaxAlpha === "number" ? dng.lowHpVignetteMaxAlpha : 0.54)),
          lowHpSoundEnabled: enabled && dng.lowHpSoundEnabled !== false,
          lowHpSoundIntervalSec: Math.max(0.4, Number(dng.lowHpSoundIntervalSec) || 1.35),
          hitIndicatorEnabled: enabled && dng.hitIndicatorEnabled !== false,
          hitIndicatorDurationSec: Math.max(0.3, Number(dng.hitIndicatorDurationSec) || 1.05),
          hitIndicatorMaxCount: Math.max(1, Math.floor(Number(dng.hitIndicatorMaxCount) || 4)),
        },
      };
    }

    showOnceHint(hintId, text, dur = 2.0) {
      if (!hintId || !text) return false;
      const clPop = this.getClarityCfg().popups;
      const stApi = window.SURV_STORAGE;
      if (clPop.oneTimeHintsOnly && stApi && stApi.hasSeenHint && stApi.hasSeenHint(this.saveState, hintId)) {
        return false;
      }
      if (stApi && stApi.markHintSeen) {
        stApi.markHintSeen(this.saveState, hintId);
      }
      this.showBanner(text, dur, "hint");
      return true;
    }

    triggerBossIntro(bossTitle, isMiniBoss = false) {
      const bi = this.getClarityCfg().bossIntro;
      const cleanName = String(bossTitle || "지역 수호 보스").replace(/^[👑🛡️⚠️\s]+/, "").trim() || "지역 수호 보스";
      if (!bi.enabled) {
        this.showBanner(`${isMiniBoss ? "⚠️ MINI BOSS" : bi.prefix} ${cleanName}`, 2.0, "boss");
        return;
      }
      const dur = isMiniBoss ? Math.max(1.6, bi.durationSec * 0.8) : bi.durationSec;
      this.bossIntroBanner = {
        prefix: isMiniBoss ? "⚠️ MINI BOSS" : bi.prefix,
        name: cleanName,
        isMiniBoss: !!isMiniBoss,
        timer: dur,
        maxTimer: dur,
      };
      // 보스 전용 연출이 뜰 때는 일반 배너를 지워 동시 겹침 차단!
      this.bannerTimer = 0;
      this.bannerText = "";
    }

    showBanner(text, dur = 2.0, kind = "routine") {
      const hn = (CFG && CFG.hudNotices) || {};
      const clPop = this.getClarityCfg().popups;
      const nowSec = performance.now() * 0.001;
      if (hn.minimalMode) {
        if (kind === "start" && !hn.showStartBanner) return;
        if (kind === "save" && !hn.showAutoSaveBanner) return;
        if (kind === "routine" && !hn.showRoutineEvents) return;
        const maxDur = Math.max(0.6, Number(hn.maxBannerDurationSec) || 1.65);
        dur = Math.min(dur, maxDur);
      }
      // 동시 팝업 상한 & 쿨다운 제어 (보스 연출 중에는 일반 배너 덮어쓰기 차단!)
      if (kind !== "boss" && this.bossIntroBanner && this.bossIntroBanner.timer > 0) return;
      if (kind !== "boss" && kind !== "important") {
        if (this.bannerTimer > 0 && clPop.maxConcurrentPopups <= 1) return;
        if (clPop.bannerCooldownSec > 0 && (nowSec - (this.lastBannerShownAt || 0)) < clPop.bannerCooldownSec) return;
      }
      this.lastBannerShownAt = nowSec;
      this.bannerText = text;
      this.bannerTimer = dur;
    }

    triggerDash() {
      SFX.unlock();
      if (this.mode !== "playing" || this.dashTimer > 0) return false;
      if (this.energy < CFG.world.dashCost) return false;
      this.energy -= CFG.world.dashCost;
      this.dashTimer = CFG.world.dashDuration;
      this.invulnTimer = Math.max(this.invulnTimer, CFG.world.dashDuration + 0.18);

      const mv = this.getMoveDirection();
      if (Math.hypot(mv.x, mv.y) > 0.1) this.dashDir = { x: mv.x, y: mv.y };
      else this.dashDir = { x: Math.cos(this.facingAngle), y: Math.sin(this.facingAngle) };

      // 🔥 불꽃 질주 부츠 유물: 대시 경로에 화염 지뢰 투하!
      if (this.hasRelic("flame_trail")) {
        for (let k = 0; k < 3; k += 1) {
          this.flameMines.push({
            x: this.px + this.dashDir.x * (k * 28),
            y: this.py + this.dashDir.y * (k * 28),
            r: 56,
            life: 4.0,
            tickCd: 0,
          });
        }
      }

      // ⚡ 아슬아슬 회피 (Near-Miss Just-Dodge!): 적이 지근거리(<125px)로 덮칠 때 대시 회피 시 에너지 +15 환급 & 피버 충전 & 번개 반격!
      const nearThreat = this.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - this.px, e.y - this.py) < 125 + e.radius * 0.4)
        || this.enemyBullets.some((eb) => Math.hypot(eb.x - this.px, eb.y - this.py) < 110);
      if (nearThreat) {
        this.justDodgeCount += 1;
        this.energy = Math.min(this.maxEnergy, this.energy + 15);
        if (window.SURV_STORAGE && window.SURV_STORAGE.addStat) {
          window.SURV_STORAGE.addStat(this.saveState, "totalJustDodges", 1);
        }
        this.addFever(this.hasRelic("dodge_bolt") ? 34 : 16);
        if (SFX.justDodge) SFX.justDodge();
        else SFX.dash();
        this.spawnBurst(this.px, this.py, "#38bdf8", 22);
        this.floatTexts.push({ x: this.px, y: this.py - 46, text: "⚡ 아슬아슬 회피! +15⚡", color: "#38bdf8", life: 1.15, big: true });
        if (this.hasRelic("dodge_bolt")) {
          const zaps = [...this.enemies]
            .filter((e) => e.hp > 0 && Math.hypot(e.x - this.px, e.y - this.py) < 320)
            .slice(0, 5);
          zaps.forEach((z) => {
            this.damageEnemy(z, 420, 0, 0, false, true);
            this.lightningArcs.push({ x1: this.px, y1: this.py - 18, x2: z.x, y2: z.y - 12, life: 0.34 });
          });
          this.floatTexts.push({ x: this.px, y: this.py - 72, text: "⚡ 번개 반격 폭격!!", color: "#fde047", life: 1.1, big: true });
        }
      } else {
        SFX.dash();
        this.spawnBurst(this.px, this.py, "#38bdf8", 14);
      }
      this.recordTutorialDash();
      return true;
    }

    // ===== 🐉 4형제 합동 화력 지원 궁극기! (에너지 100% 소모 -> 4.2초간 4형제 완전체 소탕!) =====
    triggerUltimate() {
      SFX.unlock();
      if (this.mode !== "playing" || this.ultTimer > 0) return false;
      if (this.energy < CFG.world.ultCost) return false;
      this.energy = 0;
      this.ultTimer = 4.2;
      this.ultTickCd = 0;
      this.invulnTimer = Math.max(this.invulnTimer, 1.5);
      this.triggerShake(0.30, 1.35, null, null, true);
      SFX.ultSquad();
      this.spawnBurst(this.px, this.py, "#facc15", 32);
      this.showBanner("🐉 꼬룡이 4형제 합동 총공격!! ALL-OUT FIRE!!", 2.8);
      this.recordTutorialUlt();
      this.emitHud();
      return true;
    }

    getRawInputDirection() {
      let dx = this.moveVec.x;
      let dy = this.moveVec.y;
      if (this.keys.ArrowLeft || this.keys.KeyA) dx -= 1;
      if (this.keys.ArrowRight || this.keys.KeyD) dx += 1;
      if (this.keys.ArrowUp || this.keys.KeyW) dy -= 1;
      if (this.keys.ArrowDown || this.keys.KeyS) dy += 1;
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      return { x: dx, y: dy };
    }

    getMoveDirection() {
      const raw = this.getRawInputDirection();
      if (!this.is3DMode()) return raw;
      // 3D 모드: 조이스틱 위(W)=카메라 정면 전진, 좌우(A/D)=카메라 기준 좌우 이동!
      const yaw = this.cameraYaw || 0;
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      const fwd = -raw.y;
      const right = raw.x;
      return {
        x: fwd * (-sin) + right * cos,
        y: fwd * (-cos) + right * (-sin),
      };
    }

    spawnEnemyAt(x, y, kind = "normal", bossTitle = "👑 프로스트 예티 킹") {
      const wCfg = CFG.waves[this.waveIdx] || CFG.waves[0];
      const isBoss = kind === "boss";
      const ent = {
        x: Math.max(70, Math.min(WORLD_W - 70, x)),
        y: Math.max(70, Math.min(WORLD_H - 70, y)),
      };
      const radius = isBoss ? 48 : kind === "gold" ? 26 : 24;
      this.resolveCircleVsColliders(ent, radius + 6, true);

      let baseHp = 120;
      let baseSpd = 1.7 + Math.random() * 0.5;
      let dmg = 165;
      if (kind === "dash") { baseHp = 140; baseSpd = 2.05; dmg = 230; }
      else if (kind === "sniper") { baseHp = 105; baseSpd = 1.6; dmg = 150; }
      else if (kind === "gold") { baseHp = 280; baseSpd = 2.4; dmg = 80; }
      else if (isBoss) { baseHp = 3200; baseSpd = 1.85; dmg = 420; }

      const stCfg = this.getStageConfig();
      const diff = this.getArcDifficulty();
      const diffCfg = this.getDifficultyConfig();
      const lvScale = this.getLevelScaling();
      const trait = stCfg.mobTrait || {};
      const stHpMult = (stCfg.enemyHpMult || 1.0) * (trait.hpBonus || 1.0);
      const stDmgMult = stCfg.enemyDmgMult || 1.0;
      const stSpdMult = trait.spdMult || 1.0;
      const dHpMult = Number(diffCfg.enemyHpMult) || 1.0;
      const dDmgMult = Number(diffCfg.enemyDmgMult) || 1.0;
      const hp = Math.round(baseHp * wCfg.hpMult * stHpMult * diff.hpMult * lvScale.hpMult * dHpMult);
      const finalDmg = Math.round(dmg * stDmgMult * diff.dmgMult * lvScale.dmgMult * dDmgMult);
      const aggOnSpawn = !!(CFG && CFG.enemyAggro && CFG.enemyAggro.enabled);
      this.enemies.push({
        x: ent.x,
        y: ent.y,
        homeX: ent.x,
        homeY: ent.y,
        alerted: isBoss || !aggOnSpawn, // 기본(aggro OFF)은 즉시 전방위 몰이(카이팅 핵심!), aggro ON 시에만 구역 순찰!
        alertFlash: 0,
        patrolAngle: Math.random() * Math.PI * 2,
        patrolTimer: 1.0 + Math.random() * 2.2,
        kind,
        isBoss,
        bossTitle,
        bossArchetype: isBoss ? (stCfg.bossArchetype || "yeti_avalanche") : null,
        radius,
        hp,
        maxHp: hp,
        speed: baseSpd * wCfg.spdMult * diff.spdMult * lvScale.spdMult * stSpdMult,
        damage: finalDmg,
        hitCd: 0,
        slowTimer: 0,
        hurtFlash: 0,
        wobble: Math.random() * Math.PI * 2,
        aiState: "chase", // chase | windup | charge | breath | whip | leap
        aiTimer: 1.5 + Math.random() * 1.4,
        chargeDir: { x: 1, y: 0 },
        bossPattern: 0,
        bossSubTimer: 0,
        bossTickCd: 0,
        bossChargesLeft: 0,
        bossBaseAngle: 0,
      });
    }

    spawnWaveEnemy(kind = "normal", bossTitle = "👑 프로스트 예티 킹") {
      const isBoss = kind === "boss";
      const scCfg = (CFG && CFG.spawnControl) || {};
      const minDist = Math.max(360, Number(scCfg.waveMinDistPx) || 460);
      const rad = Math.max(minDist, Math.max(this.vw, this.vh) * 0.54 + 80);
      const spreadChance = isBoss ? 0 : (typeof scCfg.zoneSpreadChance === "number" ? scCfg.zoneSpreadChance : 0.70);
      let sx = this.px + rad;
      let sy = this.py;

      // 70%는 맵 곳곳의 구역에 자연스럽게 분산 배치 (가까이 가야 따라오는 구역 수비대!), 30%는 외곽 리젠
      const useMapZone = !isBoss && kind !== "gold" && Math.random() < spreadChance;
      for (let attempt = 0; attempt < 16; attempt += 1) {
        let cx;
        let cy;
        if (useMapZone) {
          cx = 160 + Math.random() * (WORLD_W - 320);
          cy = 160 + Math.random() * (WORLD_H - 320);
          if (Math.hypot(cx - this.px, cy - this.py) < minDist) continue;
        } else {
          const ang = Math.random() * Math.PI * 2;
          cx = Math.max(120, Math.min(WORLD_W - 120, this.px + Math.cos(ang) * rad));
          cy = Math.max(120, Math.min(WORLD_H - 120, this.py + Math.sin(ang) * rad));
        }
        if (!this.isPointBlocked(cx, cy, isBoss ? 54 : 30)) {
          sx = cx;
          sy = cy;
          break;
        }
      }
      this.spawnEnemyAt(sx, sy, kind, bossTitle);
      if (isBoss) {
        SFX.bossWarn();
        this.triggerShake(0.36, 1.35, null, null, true);
        this.triggerBossIntro(bossTitle, false);
      } else if (kind === "gold") {
        SFX.bonusLetter ? SFX.bonusLetter() : SFX.gem();
        this.showOnceHint("hint_gold_duck", "✨ 황금 오리 처치 시 보물상자!", 2.0);
      }
    }

    findNearestEnemy(maxRange = 540) {
      let best = null;
      let bestD = maxRange;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - this.px, e.y - this.py);
        if (d < bestD) { bestD = d; best = e; }
      }
      return best;
    }

    // ===== 💥 Phase 1 타격 임팩트 심화 (100% Config-Driven + Object Pooling + 저사양 대응!) =====
    getJuiceCfg() {
      const j = (CFG && CFG.juice) || {};
      const enabled = j.enabled !== false;
      const lowSpec = !!j.lowSpecMode;
      const pool = j.pool || {};
      const poolScale = lowSpec ? 0.45 : 1.0;
      return {
        enabled,
        lowSpec,
        hitFlash: j.hitFlash || { enabled: true, durationSec: 0.10, color: "#ffffff" },
        hitStop: j.hitStop || { enabled: true, hitSec: 0.018, critSec: 0.04, bossKillSec: 0.085, cooldownSec: 0.095 },
        knockback: j.knockback || { enabled: true, strength: 1.15, minPushPx: 9.5, decayRate: 13.5, bossResistance: 0.22 },
        deathPop: j.deathPop || { enabled: true, durationSec: 0.13, squashX: 1.4, squashY: 0.64, burstParticles: 11, bossBurstParticles: 34, ringEnabled: true },
        gemPop: j.gemPop || { enabled: true, popSpeedMin: 2.6, popSpeedMax: 5.8, popUpVel: 6.4, gravity: 22.0, popDurationSec: 0.34, bonusCoinCount: 2, magnetAccel: 18.5 },
        damageNumbers: j.damageNumbers || { enabled: true, scale: 1.0, normalSizePx: 14, critSizePx: 21, normalColor: "#ffffff", critColor: "#fde047", critStroke: "#991b1b", popBounceScale: 1.62, upVel: 3.1, gravity: 7.5 },
        screenShake: j.screenShake || {
          enabled: true,
          shakeIntensity: 0.24,
          shakeDuration: 0.42,
          maxDurationSec: 0.22,
          maxShake: 0.34,
          cooldownSec: 0.14,
          decayRate: 14.0,
          dangerShakeEnabled: false,
        },
        maxParticles: Math.max(20, Math.round((Number(pool.maxParticles) || 110) * poolScale)),
        maxSparks: Math.max(12, Math.round((Number(pool.maxSparks) || 56) * poolScale)),
        maxRings: Math.max(6, Math.round((Number(pool.maxRings) || 24) * poolScale)),
        maxDeathPops: Math.max(8, Math.round((Number(pool.maxDeathPops) || 24) * poolScale)),
        maxFloatTexts: Math.max(12, Math.round((Number(pool.maxFloatTexts) || 32) * poolScale)),
      };
    }

    acquirePooled(activeArr, freeArr, maxCap) {
      let obj = null;
      if (activeArr.length >= maxCap) {
        obj = activeArr.shift();
        this.poolMetrics.capped += 1;
        this.poolMetrics.reused += 1;
      } else if (freeArr.length > 0) {
        obj = freeArr.pop();
        this.poolMetrics.reused += 1;
      } else {
        obj = {};
        this.poolMetrics.allocated += 1;
      }
      activeArr.push(obj);
      return obj;
    }

    releasePooled(activeArr, freeArr, idx, maxFree = 128) {
      const last = activeArr.length - 1;
      const obj = activeArr[idx];
      if (idx !== last) activeArr[idx] = activeArr[last];
      activeArr.pop();
      if (obj && freeArr.length < maxFree) freeArr.push(obj);
    }

    requestHitStop(sec, force = false) {
      const j = this.getJuiceCfg();
      if (!j.enabled || !j.hitStop.enabled) return false;
      const dur = Math.max(0, Number(sec) || 0);
      if (dur <= 0) return false;
      const now = performance.now();
      const cdMs = Math.max(0, (Number(j.hitStop.cooldownSec) || 0.095) * 1000);
      if (!force && now - (this.lastHitStopAt || 0) < cdMs) return false;
      this.lastHitStopAt = now;
      const until = now + dur * 1000;
      if (until > (this.hitStopUntil || 0)) this.hitStopUntil = until;
      return true;
    }

    triggerShake(durationSec, power = 1.0, dirX = null, dirY = null, priority = false) {
      const j = this.getJuiceCfg();
      const sh = j.screenShake || {};
      if (!j.enabled || sh.enabled === false) return false;
      const baseInt = typeof sh.shakeIntensity === "number"
        ? sh.shakeIntensity
        : (typeof sh.intensity === "number" ? sh.intensity : 0.24);
      const intensity = Math.max(0, baseInt) * (j.lowSpec ? 0.5 : 1.0);
      if (intensity <= 0) return false;

      const durScale = typeof sh.shakeDuration === "number" ? Math.max(0, sh.shakeDuration) : 0.42;
      const maxDur = typeof sh.maxDurationSec === "number" ? Math.max(0.02, sh.maxDurationSec) : 0.22;
      const maxAmp = typeof sh.maxShake === "number" ? Math.max(0, sh.maxShake) : 0.34;
      const cdMs = Math.max(0, (typeof sh.cooldownSec === "number" ? sh.cooldownSec : 0.14) * 1000);

      const finalDur = Math.min(maxDur, Math.max(0, Number(durationSec) || 0) * durScale);
      const finalAmp = Math.min(maxAmp, Math.max(0, (Number(power) || 1.0) * 0.42 * intensity));
      if (finalDur <= 0.004 || finalAmp <= 0.002) return false;

      const now = performance.now();
      const inCooldown = now - (this.lastShakeAt || 0) < cdMs;
      // 동시/연속 흔들림 겹쳐 쌓임 방지: 쿨다운 중 약하거나 동급인 흔들림은 무시, 강한 이벤트도 누적(+)하지 않고 상한 내 치환!
      if (inCooldown && !priority && finalAmp <= (this.shakePower || 0) * 1.15) return false;

      this.lastShakeAt = now;
      this.shakeTimer = Math.min(maxDur, Math.max(this.shakeTimer || 0, finalDur));
      this.shakePower = Math.min(maxAmp, Math.max(this.shakePower || 0, finalAmp));
      if (typeof dirX === "number") this.shakeDirX = dirX;
      if (typeof dirY === "number") this.shakeDirY = dirY;
      return true;
    }

    triggerOrbitIntro(customLabel = null) {
      const ow = (CFG && CFG.orbitWeapon) || {};
      if (ow.enabled === false) return;
      this.orbitIntroShown = true;
      this.orbitLabelText = customLabel || ow.firstAppearLabel || "🪐 회전 수호성! 닿는 적 자동 공격!";
      this.orbitLabelTimer = Math.max(1.2, Number(ow.firstAppearDurationSec) || 3.0);
    }

    // 🪐 회전 무기(Orbit Weapon) 단일 진실 공급원 — 충돌·2D·3D가 100% 동일한 개수·반경·크기·속도·색상 공유!
    getOrbitState() {
      const ow = (CFG && CFG.orbitWeapon) || {};
      const lv = this.skillLevels.orbit || 0;
      if (ow.enabled === false || lv <= 0) {
        return { active: false, lv: 0, count: 0, radius: 96, rotSpeed: 3.2, sizeScale: 1.0, hitRadius: 18, damage: 0, hitCd: 0.24, burstOn: false, evo: null, shape: "star_blade", showTrack: false, trackOpacity: 0.3, colors: { core: "#ff6b2b", glow: "#fde047", rim: "#ffffff", track: "#fb923c" } };
      }
      const idx = Math.max(0, Math.min(4, lv - 1));
      const pickArr = (arr, fallback) => (Array.isArray(arr) && arr.length > 0 ? arr[Math.min(idx, arr.length - 1)] : fallback);
      const bs = this.getBuildStats();
      const szMult = bs.sizeMult || 1.0;
      const burstOn = (this.orbitBurstTimer || 0) > 0;
      const evoVor = this.hasEvolution("evo_thunder_vortex") ? this.getEvolutionCfg("evo_thunder_vortex") : null;

      const baseCount = evoVor ? evoVor.effect.orbCount : pickArr(ow.countByLv, this.getSkillVal("orbit", "countByLv", 2));
      const count = Math.min(10, baseCount + Math.min(2, Math.floor((bs.extraProj || 0) / 2)) + (burstOn ? 2 : 0));
      const baseRot = evoVor ? evoVor.effect.rotSpeed : pickArr(ow.rotSpeedByLv, this.getSkillVal("orbit", "rotSpeedByLv", 3.2));
      const rotSpeed = baseRot * (burstOn ? 2.15 : 1.0);
      const baseRad = evoVor ? evoVor.effect.orbRadius : pickArr(ow.radiusByLv, this.getSkillVal("orbit", "radiusByLv", 96));
      const radius = baseRad * Math.min(1.35, 0.92 + szMult * 0.14) * (burstOn ? 1.15 : 1.0);
      const baseSize = pickArr(ow.sizeByLv, this.getSkillVal("orbit", "sizeByLv", 1.0));
      const sizeScale = baseSize * Math.min(1.4, 0.85 + szMult * 0.18) * (burstOn ? 1.18 : 1.0) * (evoVor ? 1.18 : 1.0);
      const baseDmg = pickArr(ow.damageByLv, this.getSkillVal("orbit", "valuesByLv", 78));
      const damage = Math.round(baseDmg * (burstOn ? 1.45 : 1.0) * (evoVor ? (evoVor.effect.dmgMult || 1.5) : 1.0));
      const hitCd = evoVor ? evoVor.effect.hitCd : Math.max(0.10, (Number(ow.hitCooldownSec) || 0.24) * (burstOn ? 0.68 : 1.0));
      const heroId = (this.hero && this.hero.id) || "kkoryong";
      const palette = (ow.colorByHero && ow.colorByHero[heroId]) || { core: "#ff6b2b", glow: "#fde047", rim: "#ffffff", track: "#fb923c" };
      const colors = evoVor
        ? { core: "#eab308", glow: "#fef08a", rim: "#ffffff", track: "#facc15" }
        : palette;

      return {
        active: true,
        lv,
        count,
        radius,
        rotSpeed,
        sizeScale,
        hitRadius: (evoVor ? 22 : 18) * sizeScale,
        damage,
        hitCd,
        burstOn,
        evo: evoVor,
        shape: ow.shape || "star_blade",
        showTrack: ow.showTrack !== false,
        trackOpacity: typeof ow.trackOpacity === "number" ? ow.trackOpacity : 0.30,
        colors,
      };
    }

    // ===== 🐾 펫(동료) 시스템 — 🐷 돼지(수집) · 🦇 박쥐(흡혈) · 🐝 벌(연사) 3종 AI & 밸런스 보조 계산 =====
    getPetEffectiveStats(petCfg, lv = 1) {
      if (!petCfg) return null;
      const petsRoot = (CFG && CFG.pets) || {};
      const maxLv = Math.max(1, Number(petCfg.maxLv) || 5);
      const level = Math.max(1, Math.min(maxLv, Math.floor(Number(lv) || 1)));
      const idx = level - 1;
      const pickArr = (arr, fallback) => (Array.isArray(arr) && arr.length > 0 ? Number(arr[Math.min(idx, arr.length - 1)]) : fallback);

      const attackInterval = Math.max(0.18, pickArr(petCfg.attackIntervalByLv, 0.95));
      let rawDmg = Math.round(pickArr(petCfg.damageByLv, 20));
      let rawHeal = Math.round(pickArr(petCfg.healOnHitByLv, 0));

      // ★ 밸런스 안전장치: 전투/흡혈 펫은 "보조"이지 "대신 플레이"가 아니게 DPS & 회복량 상한 유지!
      if (petCfg.role === "vampire" || petCfg.role === "rapid") {
        const capRatio = typeof petsRoot.dpsCapRatio === "number" ? Math.max(0.05, Math.min(0.6, petsRoot.dpsCapRatio)) : 0.28;
        const ps = this.getPermStats ? this.getPermStats() : { atkMult: 1 };
        const bs = this.getBuildStats ? this.getBuildStats() : { atkMult: 1, atkSpdMult: 1 };
        const mainLv = (this.skillLevels && this.skillLevels.main_up) || 1;
        const approxHeroDps = (170 + (mainLv - 1) * 52) * (ps.atkMult || 1) * (bs.atkMult || 1) * (bs.atkSpdMult || 1);
        const maxPetDmgPerShot = Math.max(10, Math.round(approxHeroDps * capRatio * attackInterval));
        rawDmg = Math.min(rawDmg, maxPetDmgPerShot);
      }
      if (petCfg.role === "vampire" && rawHeal > 0) {
        const healCapRatio = typeof petsRoot.maxHealPerSecRatio === "number" ? Math.max(0.005, Math.min(0.1, petsRoot.maxHealPerSecRatio)) : 0.025;
        const maxHealPerShot = Math.max(12, Math.round((this.maxHp || 4800) * healCapRatio * attackInterval));
        rawHeal = Math.min(rawHeal, maxHealPerShot);
      }

      return {
        lv: level,
        collectRadius: Math.round(pickArr(petCfg.collectRadiusByLv, 350)),
        collectSpeed: Number(pickArr(petCfg.collectSpeedByLv, 8.4).toFixed(2)),
        magnetPullRadius: Math.round(pickArr(petCfg.magnetPullByLv, 160)),
        goldBonus: Number(pickArr(petCfg.goldBonusByLv, 0).toFixed(3)),
        damage: rawDmg,
        healOnHit: rawHeal,
        attackInterval: Number(attackInterval.toFixed(3)),
        attackRange: Math.round(pickArr(petCfg.attackRangeByLv, 320)),
        bulletSpeed: Number(petCfg.bulletSpeed) || 10.5,
      };
    }

    initActivePets() {
      this.activePets = [];
      const petsRoot = (CFG && CFG.pets) || {};
      if (petsRoot.enabled === false) return;
      const list = Array.isArray(petsRoot.list) ? petsRoot.list : [];
      const stPets = (this.saveState && this.saveState.pets) || { unlocked: [], levels: {}, equipped: [], equipSlots: 1 };
      const eq = Array.isArray(stPets.equipped) ? stPets.equipped : [];
      const slotCap = Math.max(1, Math.min(Number(petsRoot.maxEquipSlots) || 2, Number(stPets.equipSlots) || 1));
      const followR = Number(petsRoot.followRadiusPx) || 64;

      let slot = 0;
      for (const id of eq) {
        if (slot >= slotCap) break;
        const cfg = list.find((p) => p.id === id);
        if (!cfg) continue;
        const lv = Math.max(1, Math.floor(Number((stPets.levels && stPets.levels[id]) || 1)));
        const side = slot % 2 === 0 ? -1 : 1;
        this.activePets.push({
          id: cfg.id,
          species: cfg.species || "pig",
          role: cfg.role,
          cfg,
          lv,
          slotIdx: slot,
          x: this.px + side * followR,
          y: this.py + 22,
          vx: 0,
          vy: 0,
          faceLeft: side < 0,
          bobPhase: slot * 1.9,
          atkCd: 0.25 + slot * 0.15,
          targetGem: null,
          collectedCount: 0,
          shotsFired: 0,
          totalHealed: 0,
        });
        slot += 1;
      }
    }

    updatePets(dtSec, dt60) {
      if (!this.activePets || this.activePets.length === 0) return;
      const petsRoot = (CFG && CFG.pets) || {};
      if (petsRoot.enabled === false) return;
      const followR = Number(petsRoot.followRadiusPx) || 64;
      const followSpd = Number(petsRoot.followSpeed) || 6.6;

      for (const pet of this.activePets) {
        const stats = this.getPetEffectiveStats(pet.cfg, pet.lv);
        if (!stats) continue;
        pet.bobPhase += dtSec * (pet.species === "bee" ? 15.0 : pet.species === "bat" ? 11.5 : 8.5);

        // 기본 추종 앵커 (좌/우 뒤편으로 통통 따라다님)
        const side = pet.slotIdx % 2 === 0 ? -1 : 1;
        let goalX = this.px + side * followR + Math.cos(this.elapsed * 2.2 + pet.slotIdx * 2.4) * 14;
        let goalY = this.py + 20 + Math.sin(this.elapsed * 2.5 + pet.slotIdx * 1.7) * 12;
        let moveSpd = followSpd;
        pet.targetGem = null;

        if (pet.role === "collector") {
          // 1) 🐷 돼지 (수집 펫): 넓은 반경의 코인·보석·음식을 직접 잽싸게 주워옴!
          let bestGem = null;
          let bestD = stats.collectRadius;
          for (const g of this.gems) {
            if ((g.popTimer || 0) > 0) continue;
            if (g.kind !== "coin" && g.kind !== "exp" && g.kind !== "medkit" && g.kind !== "magnet") continue;
            const dFromHero = Math.hypot(g.x - this.px, g.y - this.py);
            if (dFromHero > stats.collectRadius) continue;
            const dFromPet = Math.hypot(g.x - pet.x, g.y - pet.y);
            if (dFromPet < bestD) {
              bestD = dFromPet;
              bestGem = g;
            }
          }
          if (bestGem) {
            pet.targetGem = bestGem;
            goalX = bestGem.x;
            goalY = bestGem.y;
            moveSpd = stats.collectSpeed;
          }
        }

        const dx = goalX - pet.x;
        const dy = goalY - pet.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const step = Math.min(dist, moveSpd * dt60);
          pet.vx = (dx / dist) * step;
          pet.vy = (dy / dist) * step;
          pet.x += pet.vx;
          pet.y += pet.vy;
          if (Math.abs(pet.vx) > 0.25) pet.faceLeft = pet.vx < 0;
        }
        if (Math.hypot(pet.x - this.px, pet.y - this.py) > Math.max(480, stats.collectRadius + 150)) {
          pet.x = this.px + side * followR;
          pet.y = this.py + 20;
        }

        if (pet.role === "collector") {
          for (let gi = this.gems.length - 1; gi >= 0; gi -= 1) {
            const g = this.gems[gi];
            if ((g.popTimer || 0) > 0) continue;
            const gd = Math.hypot(g.x - pet.x, g.y - pet.y);
            if (gd < stats.magnetPullRadius && (g.kind === "coin" || g.kind === "exp")) {
              g.magnetPull = true;
            }
            if (gd < 34 && (g.kind === "coin" || g.kind === "exp" || g.kind === "medkit" || g.kind === "magnet")) {
              if (g.kind === "coin") {
                const bonusVal = Math.max(1, Math.round(g.val * (1 + stats.goldBonus)));
                this.runGold += bonusVal;
                SFX.gem();
              } else if (g.kind === "exp") {
                SFX.gem();
                this.grantExp(g.val);
              } else if (g.kind === "medkit") {
                this.hp = Math.min(this.maxHp, this.hp + g.val);
                SFX.heal();
              } else if (g.kind === "magnet") {
                SFX.levelUp();
                this.gems.forEach((x) => { if (x.kind === "exp" || x.kind === "coin") x.magnetPull = true; });
              }
              pet.collectedCount += 1;
              this.spawnHitSparks(pet.x, pet.y, 0, 2, pet.cfg.auraColor || "#f472b6", 8);
              this.gems.splice(gi, 1);
            }
          }
        } else if (pet.role === "vampire" || pet.role === "rapid") {
          // 2) 🦇 박쥐 (흡혈 펫: 공격 + 명중 시 플레이어 체력 회복!) / 3) 🐝 벌 (연사 펫: 빠른 침 연사!)
          pet.atkCd = Math.max(0, (pet.atkCd || 0) - dtSec);
          if (pet.atkCd <= 0) {
            let bestE = null;
            let bestD = stats.attackRange;
            for (const e of this.enemies) {
              if (e.hp <= 0) continue;
              const ed = Math.hypot(e.x - pet.x, e.y - pet.y);
              if (ed < bestD) {
                bestD = ed;
                bestE = e;
              }
            }
            if (bestE) {
              const ang = Math.atan2(bestE.y - pet.y, bestE.x - pet.x);
              pet.faceLeft = Math.cos(ang) < 0;
              pet.atkCd = stats.attackInterval;
              pet.shotsFired += 1;
              const isVamp = pet.role === "vampire";
              this.bullets.push({
                kind: isVamp ? "pet_vamp" : "pet_sting",
                x: pet.x,
                y: pet.y - 6,
                vx: Math.cos(ang) * stats.bulletSpeed,
                vy: Math.sin(ang) * stats.bulletSpeed,
                r: isVamp ? 7.5 : 5.5,
                dmg: stats.damage,
                healOnHit: isVamp ? stats.healOnHit : 0,
                petRef: pet,
                pierce: 0,
                life: Math.max(0.65, stats.attackRange / Math.max(4, stats.bulletSpeed * 50)),
                isPetBullet: true,
              });
              this.spawnHitSparks(pet.x, pet.y - 6, ang, 2, pet.cfg.bulletColor || (isVamp ? "#c084fc" : "#fde047"), 7.5);
            }
          }
        }
      }
    }

    triggerJuice(opts = {}) {
      const j = this.getJuiceCfg();
      if (!j.enabled) return;
      if (opts.shake) {
        this.triggerShake(opts.shake, opts.power || 1.0, opts.dirX, opts.dirY, !!opts.forceHitStop);
      }
      if (opts.zoomPunch) {
        this.camPunchZoom = Math.min(0.085, Math.max(this.camPunchZoom || 0, opts.zoomPunch));
      }
      if (opts.hitStopMs) {
        this.requestHitStop(opts.hitStopMs / 1000, !!opts.forceHitStop);
      }
      if (opts.slowMo) {
        this.slowMoTimer = Math.max(this.slowMoTimer || 0, opts.slowMo);
      }
      if (opts.flashColor) {
        this.juiceFlashColor = opts.flashColor;
        this.juiceFlashTimer = Math.max(this.juiceFlashTimer || 0, opts.flashDur || 0.22);
      }
    }

    spawnImpactRing(x, y, maxR = 64, color = "#fde047", lineW = 4.5, maxLife = 0.28) {
      const j = this.getJuiceCfg();
      if (!j.enabled) return;
      const obj = this.acquirePooled(this.impactRings, this._ringFree, j.maxRings);
      obj.x = x; obj.y = y; obj.r = 8; obj.maxR = maxR;
      obj.color = color; obj.lineW = lineW; obj.life = maxLife; obj.maxLife = maxLife;
    }

    spawnHitSparks(x, y, baseAngle = 0, count = 6, color = "#fde047", speed = 13) {
      const j = this.getJuiceCfg();
      if (!j.enabled) return;
      const finalCount = j.lowSpec ? Math.max(1, Math.round(count * 0.5)) : count;
      for (let i = 0; i < finalCount; i += 1) {
        const spread = finalCount >= 8
          ? (Math.PI * 2 * i) / finalCount + (Math.random() - 0.5) * 0.35
          : baseAngle + (Math.random() - 0.5) * 1.15;
        const spd = speed * (0.65 + Math.random() * 0.75);
        const obj = this.acquirePooled(this.hitSparks, this._sparkFree, j.maxSparks);
        obj.x = x; obj.y = y;
        obj.vx = Math.cos(spread) * spd;
        obj.vy = Math.sin(spread) * spd;
        obj.len = 11 + Math.random() * 14;
        obj.color = color;
        obj.life = 0.22 + Math.random() * 0.12;
        obj.maxLife = 0.34;
      }
    }

    spawnDeathPop(e, popColor, burstCount) {
      const j = this.getJuiceCfg();
      const dp = j.deathPop;
      if (!j.enabled || !dp.enabled) {
        this.spawnBurst(e.x, e.y, popColor, burstCount);
        return;
      }
      const dur = Math.max(0.05, Number(dp.durationSec) || 0.13);
      const obj = this.acquirePooled(this.deathPops, this._deathPopFree, j.maxDeathPops);
      obj.x = e.x;
      obj.y = e.y;
      obj.kind = e.kind || "normal";
      obj.isBoss = !!e.isBoss;
      obj.isMiniBoss = !!e.isMiniBoss;
      obj.isMissionElite = !!e.isMissionElite;
      obj.life = dur;
      obj.maxLife = dur;
      obj.burstDone = false;
      obj.popColor = popColor;
      obj.burstCount = burstCount;
      obj.ringMaxR = e.isBoss ? 175 : e.isMiniBoss ? 125 : e.isMissionElite ? 95 : 52;
      obj.ringLineW = e.isBoss ? 8 : 4.2;
    }

    spawnPopGem(kind, x, y, val, extra = {}) {
      const j = this.getJuiceCfg();
      const gp = j.gemPop;
      const g = { kind, x, y, val, z: 0, vz: 0, vx: 0, vy: 0, popTimer: 0, magnetSpeed: 0, ...extra };
      if (j.enabled && gp.enabled) {
        const ang = Math.random() * Math.PI * 2;
        const spdMin = Number(gp.popSpeedMin) || 2.6;
        const spdMax = Number(gp.popSpeedMax) || 5.8;
        const spd = spdMin + Math.random() * Math.max(0.2, spdMax - spdMin);
        g.vx = Math.cos(ang) * spd;
        g.vy = Math.sin(ang) * spd;
        g.vz = (Number(gp.popUpVel) || 6.4) * (0.85 + Math.random() * 0.3);
        g.z = 2;
        g.popTimer = Number(gp.popDurationSec) || 0.34;
      }
      this.gems.push(g);
      return g;
    }

    pushFloatText(x, y, text, color = "#ffffff", opts = {}) {
      const j = this.getJuiceCfg();
      const dn = j.damageNumbers;
      const clPop = this.getClarityCfg().popups;
      if (opts.isDamage && (!j.enabled || !dn.enabled)) return null;
      const maxFt = Math.min(j.maxFloatTexts, clPop.maxConcurrentFloatTexts);
      // 동시 텍스트 상한 초과 시 일반 데미지는 스킵해 겹쳐 쌓임 차단!
      if (this.floatTexts.length >= maxFt && opts.isDamage && !opts.crit) return null;
      const obj = this.acquirePooled(this.floatTexts, this._floatTextFree, maxFt);
      obj.x = x;
      obj.y = y;
      obj.vx = typeof opts.vx === "number" ? opts.vx : (opts.isDamage ? (Math.random() - 0.5) * 1.3 : 0);
      obj.vy = typeof opts.vy === "number" ? opts.vy : (opts.isDamage ? -(Number(dn.upVel) || 2.6) * (opts.crit ? 1.15 : 0.92) : -1.3);
      obj.gravity = typeof opts.gravity === "number" ? opts.gravity : (opts.isDamage ? (Number(dn.gravity) || 7.2) : 0);
      obj.text = text;
      obj.color = color;
      obj.stroke = opts.stroke || "#0f172a";
      obj.life = opts.life || (opts.isDamage ? 0.56 : 0.78);
      obj.maxLife = obj.life;
      obj.age = 0;
      obj.big = !!opts.big;
      obj.crit = !!opts.crit;
      obj.isDamage = !!opts.isDamage;
      obj.opacity = typeof opts.opacity === "number"
        ? opts.opacity
        : (opts.isDamage
          ? (opts.crit ? (typeof dn.critOpacity === "number" ? dn.critOpacity : 0.94) : (typeof dn.normalOpacity === "number" ? dn.normalOpacity : 0.68))
          : 0.96);
      return obj;
    }

    damageEnemy(e, rawDmg, knockX = 0, knockY = 0, chill = false, noChain = false, forceCrit = false, chillSec = 1.6) {
      if (e.hp <= 0) return;
      const j = this.getJuiceCfg();
      const ps = this.getPermStats();
      const bs = this.getBuildStats();
      const critBonus = bs.critBonus + (this.feverTimer > 0 ? 0.30 : 0) + (this.hasRelic("lucky_jackpot") ? 0.12 : 0);
      const isCrit = forceCrit || (Math.random() < (ps.critChance + critBonus));
      const dmg = Math.round(rawDmg * ps.atkMult * bs.atkMult * (isCrit ? 1.85 : 1.0));

      e.hp -= dmg;
      // 🗺️ 구역 어그로 활성화 시 원거리 피격 즉시 발견 + 주변 동료 연계 반응
      const agCfg = (CFG && CFG.enemyAggro) || {};
      if (agCfg.enabled === true && agCfg.aggroOnDamage !== false) {
        if (!e.alerted) {
          e.alerted = true;
          e.alertFlash = 0.85;
          this.pushFloatText(e.x, e.y - 36, "❗", "#fde047", { life: 0.65, big: true });
        }
        const allyR = Math.max(0, Number(agCfg.allyAlertRadiusPx) || 135);
        if (allyR > 0) {
          for (const other of this.enemies) {
            if (other !== e && other.hp > 0 && !other.alerted && Math.hypot(other.x - e.x, other.y - e.y) <= allyR) {
              other.alerted = true;
              other.alertFlash = 0.7;
            }
          }
        }
      }
      // 1) 히트 플래시 (config durationSec 기본 0.10초, 순백 번쩍!)
      if (j.enabled && j.hitFlash.enabled) {
        e.hurtFlash = Math.max(e.hurtFlash || 0, Number(j.hitFlash.durationSec) || 0.10);
      }
      e.hitSquash = Math.min(1.15, Math.max(e.hitSquash || 0, isCrit ? 1.0 : 0.62));
      if (chill) e.slowTimer = Math.max(e.slowTimer || 0, chillSec);

      // 3) 방향성 물리 넉백 (공격 방향으로 묵직하게 밀림 — config 세기 제어!)
      const hitAng = (Math.abs(knockX) + Math.abs(knockY) > 0.1)
        ? Math.atan2(knockY, knockX)
        : Math.atan2(e.y - this.py, e.x - this.px);
      if (j.enabled && j.knockback.enabled && (Number(j.knockback.strength) || 0) > 0) {
        const kbCfg = j.knockback;
        const resist = e.isBoss ? (Number(kbCfg.bossResistance) || 0.22) : e.isMiniBoss ? 0.45 : 1.0;
        const kStr = (Number(kbCfg.strength) || 1.15) * resist * (isCrit ? 1.35 : 1.0);
        const rawMag = Math.hypot(knockX, knockY);
        const pushPx = Math.max(Number(kbCfg.minPushPx) || 9.5, rawMag * 1.45) * kStr;
        const impulseVel = pushPx * (Number(kbCfg.decayRate) || 13.5);
        e.knockVx = (e.knockVx || 0) + Math.cos(hitAng) * impulseVel;
        e.knockVy = (e.knockVy || 0) + Math.sin(hitAng) * impulseVel;
      }

      // 6) 데미지 숫자 팝업 + 7) 타격음/크리음 구분 + 2) 히트스톱!
      const dn = j.damageNumbers;
      if (isCrit) {
        SFX.crit();
        this.spawnImpactRing(e.x, e.y, e.isBoss ? 92 : 62, dn.critColor || "#fde047", 5.0, 0.24);
        this.spawnHitSparks(e.x, e.y, hitAng, 6, dn.critColor || "#fde047", 14.5);
        this.requestHitStop(Number(j.hitStop.critSec) || 0.04);
        this.triggerJuice({
          shake: 0.11,
          power: e.isBoss ? 1.55 : 1.15,
          dirX: Math.cos(hitAng),
          dirY: Math.sin(hitAng),
          zoomPunch: 0.032,
        });
        this.pushFloatText(
          e.x + (Math.random() - 0.5) * 16,
          e.y - 30,
          `💥 ${dmg}!`,
          dn.critColor || "#fde047",
          { stroke: dn.critStroke || "#991b1b", life: 0.88, big: true, crit: true, isDamage: true },
        );
        // 💥 치명타 연쇄 폭탄 유물: 주변 95px 적에게 광역 폭발!
        if (!noChain && this.hasRelic("crit_boom")) {
          this.spawnBurst(e.x, e.y, "#fb923c", 10);
          this.spawnImpactRing(e.x, e.y, 96, "#fb923c", 5.5, 0.3);
          for (const other of this.enemies) {
            if (other !== e && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= 95 + other.radius) {
              this.damageEnemy(other, 125, 0, 0, false, true);
            }
          }
        }
      } else {
        if (SFX.hitEnemy) SFX.hitEnemy();
        if (Math.random() < 0.45) {
          this.spawnHitSparks(e.x, e.y, hitAng, 2, chill ? "#7dd3fc" : "#fef08a", 10.5);
        }
        // 일반 데미지 숫자는 빈도·간격을 절제해 은은하고 깨끗하게!
        const nowDmgMs = performance.now();
        const showChance = typeof dn.normalShowChance === "number" ? dn.normalShowChance : 0.45;
        const minGapMs = typeof dn.normalMinIntervalMs === "number" ? dn.normalMinIntervalMs : 115;
        if ((e.isBoss || e.isMiniBoss || Math.random() < showChance) && (nowDmgMs - (this.lastNormalDamageTextAt || 0) >= minGapMs)) {
          this.lastNormalDamageTextAt = nowDmgMs;
          this.pushFloatText(
            e.x + (Math.random() - 0.5) * 12,
            e.y - 22,
            `${dmg}`,
            chill ? "#bae6fd" : (dn.normalColor || "#ffffff"),
            { life: 0.52, isDamage: true },
          );
        }
      }

      if (e.hp <= 0) {
        const stMult = (this.getStageConfig().rewardMult || 1.0);
        const lvScale = this.getLevelScaling();
        const starMult = (this.starFeverTimer || 0) > 0 ? 2.0 : 1.0;
        const goldBoost = ps.goldMult * (this.hasRelic("lucky_jackpot") ? 1.4 : 1.0) * (this.feverTimer > 0 ? 2.0 : 1.0) * starMult * lvScale.goldMult;
        this.kills += 1;
        // 🎉 진행 중인 이벤트 목표 처치 카운트 반영!
        if (this.activeEvent && e.isEventTarget) {
          if (this.activeEvent.kind === "gold_rush" && e.kind === "gold") {
            this.activeEvent.killedCount = (this.activeEvent.killedCount || 0) + 1;
            if (this.activeEvent.killedCount >= (this.activeEvent.targetCount || 3)) {
              this.activeEvent = null;
              this.pushFloatText(this.px, this.py - 68, "👑 황금 오리 전부 격파!! 대박!", "#fde047", { life: 1.5, big: true });
            }
          } else if (this.activeEvent.kind === "star_fever") {
            this.activeEvent.killedCount = (this.activeEvent.killedCount || 0) + 1;
          }
        }
        if (e.bonusGemDrop) {
          for (let bg = 0; bg < 2; bg += 1) {
            this.spawnPopGem("exp", e.x, e.y, Math.round(28 * lvScale.expMult));
            this.spawnPopGem("coin", e.x, e.y, Math.round(14 * stMult));
          }
        }
        const baseKillGold = Math.round((e.isBoss ? 150 : e.isMissionElite ? 70 : e.kind === "gold" ? 80 : 4) * stMult * goldBoost);
        this.streakCount += 1;
        this.streakTimer = 3.5;
        this.checkKillStreak();
        if (window.SURV_STORAGE && window.SURV_STORAGE.addStat) {
          window.SURV_STORAGE.addStat(this.saveState, "totalKills", 1);
          if (e.isBoss) window.SURV_STORAGE.addStat(this.saveState, "totalBossKills", 1);
        }
        this.addFever(e.isBoss ? 45 : e.isMissionElite ? 22 : e.kind === "gold" ? 14 : 4.2);

        if (e.isBoss || e.isMiniBoss) {
          if (SFX.bossKill) SFX.bossKill();
          else SFX.kill();
        } else if (SFX.killPop) {
          SFX.killPop(this.streakCount);
        } else {
          SFX.kill();
        }
        // 2) 처치 시 미세 히트스톱 + 4) 스쿼시 → "팟!" 처치 연출!
        if (!e.isBoss && !e.isMiniBoss) {
          this.requestHitStop(Number(j.hitStop.hitSec) || 0.018);
        }
        const popColor = e.isBoss ? "#facc15" : e.isMissionElite ? "#e879f9" : e.kind === "gold" ? "#fde047" : "#4ade80";
        const dpCfg = j.deathPop;
        const burstCnt = e.isBoss
          ? (Number(dpCfg.bossBurstParticles) || 34)
          : e.isMissionElite
            ? 24
            : (Number(dpCfg.burstParticles) || 11);
        this.spawnDeathPop(e, popColor, burstCnt);
        this.spawnHitSparks(e.x, e.y, 0, e.isBoss ? 16 : e.isMissionElite ? 10 : 5, popColor, e.isBoss ? 18 : 13);

        if (e.isMissionElite && e.missionId) {
          const mm = this.missions.find((m) => m.id === e.missionId);
          if (mm && !mm.done) this.completeMission(mm);
        }

        // 5) 보석/코인 분출 (처치 시 포물선으로 톡 튀어나와 → 자석으로 플레이어에게 빨려옴!)
        const coinN = j.enabled && j.gemPop.enabled
          ? (e.isBoss ? 8 : e.isMiniBoss ? 5 : e.kind === "gold" ? 5 : Math.max(0, Number(j.gemPop.bonusCoinCount) || 2))
          : 0;
        if (coinN > 0) {
          const perCoin = Math.max(1, Math.round(baseKillGold / coinN));
          for (let c = 0; c < coinN; c += 1) {
            this.spawnPopGem("coin", e.x, e.y, perCoin);
          }
        } else {
          this.runGold += baseKillGold;
        }

        if (e.isBoss || e.isMiniBoss || e.kind === "gold") {
          // 🎁 황금 보물 상자 드롭! (끝판 보스 / 미니보스 / 황금 오리)
          const arcCfg = this.getArcConfig();
          const chestVal = e.isBoss
            ? Math.round(150 * stMult)
            : e.isMiniBoss
              ? Math.round((Number(arcCfg.miniBossRewardGold) || 110) * stMult)
              : Math.round(75 * stMult);
          this.spawnPopGem("chest", e.x, e.y, chestVal, { isBossChest: !!(e.isBoss || e.isMiniBoss) });
          if (e.isMiniBoss) {
            this.miniBossKills += 1;
            this.triggerJuice({ shake: 0.36, power: 1.85, zoomPunch: 0.06, hitStopMs: 65, forceHitStop: true, slowMo: 0.24, flashColor: "#f59e0b", flashDur: 0.28 });
            this.spawnImpactRing(e.x, e.y, 155, "#ffffff", 6, 0.38);
            this.addFever(30);
            this.showBanner(`🎉 미니보스 [${e.bossTitle}] 격파!! 황금 보물상자 & 전술 유물을 획득하세요!`, 3.4);
          } else if (e.isBoss) {
            const bossStopMs = (Number(j.hitStop.bossKillSec) || 0.085) * 1000;
            this.triggerJuice({ shake: 0.52, power: 2.3, zoomPunch: 0.08, hitStopMs: bossStopMs, forceHitStop: true, slowMo: 0.35, flashColor: "#fde047", flashDur: 0.4 });
            this.spawnImpactRing(e.x, e.y, 230, "#ffffff", 7, 0.55);
            this.spawnImpactRing(e.x, e.y, 130, "#fb923c", 6, 0.38);
            if (!this.stageClearedThisRun && !(this.exitPortal && this.exitPortal.open)) {
              this.openExitPortal(e.x, e.y);
            } else {
              this.showBanner("🎉 BOSS DEFEATED!! 황금 보물 상자를 주우세요!!", 3.2);
            }
          }
        } else {
          const luMob = CFG.levelUp || {};
          const expBase = e.kind === "normal"
            ? (Number(luMob.baseMobExpNormal) || 18)
            : (Number(luMob.baseMobExpSpecial) || 26);
          this.spawnPopGem("exp", e.x, e.y, Math.round(expBase * lvScale.expMult));
          if (Math.random() < 0.065) {
            this.spawnPopGem("medkit", e.x, e.y, Math.round(this.maxHp * 0.22));
          } else if (Math.random() < 0.028) {
            this.spawnPopGem("magnet", e.x, e.y, 1);
          }
        }
      }
    }

    checkKillStreak() {
      const milestones = [
        { n: 100, txt: "👑 100 KILL GODLIKE!!" },
        { n: 50, txt: "🔥 50 KILL RAMPAGE!!" },
        { n: 30, txt: "⚡ 30 UNSTOPPABLE!!" },
        { n: 15, txt: "🔥 15 KILL STREAK!" },
      ];
      const clPop = this.getClarityCfg().popups;
      for (const m of milestones) {
        if (this.streakCount >= m.n && this.lastStreakMilestone < m.n) {
          this.lastStreakMilestone = m.n;
          if (!clPop.suppressKillStreaks) {
            this.streakBanner = m.txt;
            this.streakBannerTimer = 2.0;
          }
          this.energy = Math.min(this.maxEnergy, this.energy + 18);
          if (SFX.comboMilestone) SFX.comboMilestone();
          this.triggerJuice({ shake: 0.14, power: 1.15, zoomPunch: 0.03, flashColor: "#facc15", flashDur: 0.18 });
          this.spawnImpactRing(this.px, this.py, 115, "#facc15", 5, 0.32);
          break;
        }
      }
    }

    grantExp(amount, bypassCooldown = false) {
      const feverExpMult = this.feverTimer > 0 ? 1.45 : 1.0;
      const starExpMult = (this.starFeverTimer || 0) > 0 ? 2.0 : 1.0;
      this.exp += Math.round(amount * feverExpMult * starExpMult);
      this.recordTutorialGem();
      this.tryTriggerPendingLevelUp(bypassCooldown);
    }

    // 📋 스킬별 발동 방식 + 현재→다음 레벨 변화 상세 계산 (플레이어가 "변하는 게 뭔지" 한눈에 확인!)
    getSkillChangeDetails(skillId, curLv = 0, nextLv = 1) {
      const s = this.getSkillCfg(skillId);
      if (!s) return { triggerLabel: "✨ 능력", changes: [] };
      const trigMap = {
        auto: "🤖 자동 공격",
        manual: "👆 버튼 발사",
        orbit: "🪐 상시 회전 + 버튼 광폭",
        passive: "✨ 상시 패시브",
      };
      const triggerLabel = trigMap[s.triggerType] || (s.category === "weapon" ? "⚔️ 무기" : "✨ 패시브");
      const pick = (arr, lv) => (Array.isArray(arr) && lv > 0 ? arr[Math.min(arr.length - 1, lv - 1)] : null);
      const changes = [];
      const addPct = (label, arr, base = 0) => {
        const b = curLv > 0 ? Math.round((Number(pick(arr, curLv)) || 0) * 100) : base;
        const a = Math.round((Number(pick(arr, nextLv)) || 0) * 100);
        const d = a - b;
        changes.push({ label, before: `+${b}%`, after: `+${a}%`, delta: d > 0 ? `+${d}%` : "" });
      };
      const addNum = (label, arr, unit = "", zeroTxt = "없음") => {
        const b = curLv > 0 ? Number(pick(arr, curLv)) : null;
        const a = Number(pick(arr, nextLv));
        if (!Number.isFinite(a)) return;
        const d = b !== null ? Number((a - b).toFixed(2)) : null;
        changes.push({
          label,
          before: b !== null ? `${b}${unit}` : zeroTxt,
          after: `${a}${unit}`,
          delta: d !== null && d !== 0 ? `${d > 0 ? "+" : ""}${d}${unit}` : (b === null ? "신규!" : ""),
        });
      };

      if (skillId === "main_up") {
        const b = curLv > 0 ? Math.round((Number(pick(s.valuesByLv, curLv)) || 1) * 100) : 100;
        const a = Math.round((Number(pick(s.valuesByLv, nextLv)) || 1.35) * 100);
        changes.push({ label: "주무기 화력", before: `${b}%`, after: `${a}%`, delta: `+${a - b}%` });
        if (nextLv >= (s.maxLv || 5)) {
          changes.push({ label: "특수 효과", before: "일반 형태", after: "🌟 초월 무기 각성!", delta: "MAX" });
        }
      } else if (skillId === "extra_proj") {
        addNum("동시 발사 수", s.valuesByLv, "발", "+0발");
      } else if (skillId === "pierce_up") {
        addNum("관통 횟수", s.valuesByLv, "회", "0회");
      } else if (skillId === "scatter") {
        addNum("발당 피해", s.valuesByLv, "");
        addNum("발사 탄환", s.pelletsByLv, "발");
        addNum("쿨타임", s.cdByLv, "초");
      } else if (skillId === "nova") {
        addNum("낙뢰 피해", s.valuesByLv, "");
        addNum("타격 대상", s.targetsByLv, "체");
        addNum("쿨타임", s.cdByLv, "초");
      } else if (skillId === "ice_ring") {
        addNum("파동 피해", s.valuesByLv, "");
        addNum("빙결 반경", s.radiusByLv, "px");
        addNum("빙결 지속", s.chillSecByLv, "초");
        addNum("쿨타임", s.cdByLv, "초");
      } else if (skillId === "orbit") {
        const ow = (CFG && CFG.orbitWeapon) || {};
        addNum("회전체 개수", ow.countByLv || s.countByLv, "개");
        addNum("접촉 데미지", ow.damageByLv || s.valuesByLv, "");
        addNum("회전 속도", ow.rotSpeedByLv || s.rotSpeedByLv, "");
        const bSz = curLv > 0 ? Math.round((Number(pick(ow.sizeByLv || s.sizeByLv, curLv)) || 1) * 100) : null;
        const aSz = Math.round((Number(pick(ow.sizeByLv || s.sizeByLv, nextLv)) || 1) * 100);
        changes.push({ label: "크기", before: bSz ? `${bSz}%` : "없음", after: `${aSz}%`, delta: bSz ? `+${aSz - bSz}%` : "신규!" });
      } else if (skillId === "missile") {
        addNum("폭발 피해", s.valuesByLv, "");
        addNum("폭발 범위", s.splashByLv, "px");
        addNum("쿨타임", s.cdByLv, "초");
      } else if (skillId === "atk_power") {
        addPct("전체 공격력", s.valuesByLv);
      } else if (skillId === "atk_speed") {
        addPct("공속·쿨감", s.valuesByLv);
      } else if (skillId === "haste") {
        addPct("이동속도", s.valuesByLv);
        addPct("에너지 회복", s.energyMultByLv);
      } else if (skillId === "heal") {
        const prevB = curLv > 0 ? (Number(pick(s.valuesByLv, curLv)) || 0) : 0;
        const nextB = Number(pick(s.valuesByLv, nextLv)) || 600;
        const deltaHp = Math.max(0, nextB - prevB);
        changes.push({ label: "최대 체력", before: `${Math.round(this.maxHp)}`, after: `${Math.round(this.maxHp + deltaHp)}`, delta: `+${deltaHp}` });
        changes.push({ label: "즉시 회복", before: "-", after: `최대 HP +${Math.round((s.healRatio || 0.35) * 100)}%`, delta: "회복" });
      } else if (skillId === "regen") {
        addNum("초당 회복", s.valuesByLv, "HP/초", "0HP/초");
      } else if (skillId === "magnet_up") {
        addNum("자석 반경", s.valuesByLv, "px", "+0px");
      } else if (skillId === "crit_up") {
        addPct("치명타 확률", s.valuesByLv);
      } else if (skillId === "proj_size") {
        addPct("투사체 크기", s.valuesByLv);
      }
      return { triggerLabel, changes };
    }

    // 📊 현재 내 캐릭터 종합 스탯 & 보유 스킬 스냅샷 (레벨업 창·내 스킬 확인 모달 공용!)
    getPlayerStatSnapshot() {
      const ps = this.getPermStats();
      const bs = this.getBuildStats();
      const atkPct = Math.round((ps.atkMult || 1) * (bs.atkMult || 1) * 100);
      const fireRatePct = Math.round((bs.atkSpdMult || 1) * ((this.starFeverTimer || 0) > 0 ? 1.25 : 1.0) * 100);
      const moveSpdPct = Math.round((bs.moveSpdMult || 1) * 100);
      const critPct = Math.min(100, Math.round((ps.critChance + bs.critBonus + (this.hasRelic("lucky_jackpot") ? 0.12 : 0)) * 100));
      const pickupPx = Math.round((CFG.world.pickupRadius || 295) + ps.magnetBonus + bs.magnetBonus);
      const projSizePct = Math.round((bs.projSizeMult || 1.0) * 100);

      const ownedSkills = (CFG.skills || [])
        .filter((s) => (this.skillLevels[s.id] || 0) > 0)
        .map((s) => {
          const lv = this.skillLevels[s.id] || 0;
          const maxLv = s.maxLv || 5;
          const detCur = this.getSkillChangeDetails(s.id, Math.max(0, lv - 1), lv);
          const detNext = lv < maxLv ? this.getSkillChangeDetails(s.id, lv, lv + 1) : null;
          return {
            id: s.id,
            icon: s.icon,
            name: s.name,
            category: s.category,
            desc: s.desc,
            lv,
            maxLv,
            triggerLabel: detCur.triggerLabel,
            curValues: detCur.changes.map((c) => `${c.label} ${c.after}`).join(" · "),
            nextChanges: detNext ? detNext.changes : [],
          };
        });

      const ownedRelics = (this.relics || [])
        .map((id) => (CFG.relics || []).find((r) => r.id === id))
        .filter(Boolean);

      const ownedEvos = (this.synergies || [])
        .map((id) => (CFG.evolutions || []).find((ev) => ev.id === id))
        .filter(Boolean);

      return {
        heroName: this.hero ? this.hero.name : "꼬룡이",
        level: this.level,
        hp: Math.round(this.hp),
        maxHp: Math.round(this.maxHp),
        atkPct,
        fireRatePct,
        moveSpdPct,
        critPct,
        pickupPx,
        projSizePct,
        regenPerSec: Math.round(bs.regenPerSec || 0),
        extraProj: bs.extraProj || 0,
        extraPierce: bs.extraPierce || 0,
        ownedSkills,
        ownedRelics,
        ownedEvos,
        activePets: (this.activePets || []).map((p) => ({
          id: p.id,
          icon: p.cfg ? p.cfg.icon : "🐾",
          name: p.cfg ? p.cfg.name : p.id,
          lv: p.lv,
          title: p.cfg ? p.cfg.title : "",
        })),
      };
    }

    tryTriggerPendingLevelUp(bypassCooldown = false) {
      if (this.mode !== "playing") return false;
      if (!bypassCooldown && (this.levelUpModalCd || 0) > 0) return false;
      if (this.exp < this.expNeed) return false;

      const luCfg = CFG.levelUp || {};
      const mult = Number(luCfg.expGrowthMult) || 1.35;
      const flat = Number(luCfg.expGrowthFlat) || 65;
      this.exp -= this.expNeed;
      this.level += 1;
      this.expNeed = Math.round(this.expNeed * mult + flat);
      const ls = CFG.levelScaling || {};
      if (Array.isArray(ls.milestones) && ls.milestones.includes(this.level)) {
        const stCfg = this.getStageConfig();
        const mobLabel = stCfg.mobName || "적 군단";
        this.showBanner(`📈 꼬룡이 Lv.${this.level} 달성! ${mobLabel}도 더 강해지고 보상도 UP!!`, 3.2);
      }
      SFX.levelUp();
      this.openLevelUpChoices();
      return true;
    }

    openLevelUpChoices() {
      if (this.mode !== "playing") return;
      this.mode = "levelup";
      this.moveVec = { x: 0, y: 0 };
      this.fireHeld = false;
      const luCfg = CFG.levelUp || {};
      const cardCount = Math.max(1, Number(luCfg.cardCount) || 3);
      const maxEvoCards = Math.max(1, Number(luCfg.maxEvolutionCardsPerRoll) || 1);
      const catWeights = luCfg.categoryWeights || { weapon: 1.15, passive: 1.0 };
      const ownedBonus = Number(luCfg.ownedBonusWeight) || 1.25;

      // 🌟 Phase A: 슈퍼 무기 진화 조건 (특정 무기 MAX + 특정 패시브 MAX) 확인!
      const readyEvos = (CFG.evolutions || []).filter((evo) => (
        !this.hasEvolution(evo.id)
        && (this.skillLevels[evo.weaponId] || 0) >= evo.weaponLv
        && (this.skillLevels[evo.passiveId] || 0) >= evo.passiveLv
      )).map((evo) => {
        const wCfg = this.getSkillCfg(evo.weaponId);
        const pCfg = this.getSkillCfg(evo.passiveId);
        const recipeTxt = (wCfg && pCfg) ? `${wCfg.icon}${wCfg.name} MAX + ${pCfg.icon}${pCfg.name} MAX` : "슈퍼 진화 조건 달성!";
        return {
          id: evo.id,
          category: "evolution",
          icon: evo.icon,
          curLv: 5,
          nextLv: "★진화",
          maxLv: 5,
          name: `🌟 [슈퍼 진화] ${evo.name}`,
          desc: evo.desc,
          valSummary: recipeTxt,
          evoHint: "✨ 오! 슈퍼 무기로 대진화합니다!",
          isEvo: true,
          isSynergy: true,
          flashColor: evo.flashColor || "#facc15",
        };
      });

      const evoPicks = (luCfg.evolutionPriority !== false) ? readyEvos.slice(0, maxEvoCards) : [];

      // 🎲 가중치 랜덤 뽑기 (config의 weight × categoryWeight × ownedBonusWeight)
      const candidates = (CFG.skills || []).filter((s) => (this.skillLevels[s.id] || 0) < (s.maxLv || 5));
      const remaining = [...candidates];
      const needNormal = Math.max(0, cardCount - evoPicks.length);
      const pickedSkills = [];

      while (pickedSkills.length < needNormal && remaining.length > 0) {
        const weights = remaining.map((s) => {
          const baseW = Math.max(0.1, Number(s.weight) || 1.0);
          const catW = Number(catWeights[s.category]) || 1.0;
          const ownW = (this.skillLevels[s.id] || 0) > 0 ? ownedBonus : 1.0;
          return baseW * catW * ownW;
        });
        const totalW = weights.reduce((acc, w) => acc + w, 0);
        let r = Math.random() * totalW;
        let pickIdx = remaining.length - 1;
        for (let i = 0; i < remaining.length; i += 1) {
          r -= weights[i];
          if (r <= 0) { pickIdx = i; break; }
        }
        pickedSkills.push(remaining.splice(pickIdx, 1)[0]);
      }

      const normalPicks = pickedSkills.map((s) => {
        const curLv = this.skillLevels[s.id] || 0;
        const nextLv = curLv + 1;
        const isMainEvo = s.id === "main_up" && nextLv === (s.maxLv || 5);
        const labels = Array.isArray(s.valueLabels) ? s.valueLabels : [];
        const curLbl = curLv > 0 && labels[curLv - 1] ? labels[curLv - 1] : null;
        const nextLbl = labels[nextLv - 1] || null;
        const valSummary = nextLbl ? (curLbl ? `${curLbl} → ${nextLbl}` : `획득: ${nextLbl}`) : "";
        const det = this.getSkillChangeDetails(s.id, curLv, nextLv);
        return {
          ...s,
          curLv,
          nextLv,
          name: isMainEvo ? `🌟 [초월 각성] ${this.hero.evolvedName}` : s.name,
          desc: isMainEvo ? "꼬룡이 기본 무기가 전설 단계로 초월 각성해요!!" : s.desc,
          valSummary,
          triggerLabel: det.triggerLabel,
          changes: det.changes,
          evoHint: this.findEvolutionHint(s.id),
          isEvo: isMainEvo,
        };
      });

      const picks = [...evoPicks, ...normalPicks].slice(0, cardCount);
      if (!picks.length) {
        const healPct = Math.round((Number(luCfg.fallbackHealPct) || 0.45) * 100);
        const bonusG = Math.round(Number(luCfg.fallbackGoldBonus) || 60);
        picks.push({
          id: "fallback_bonus",
          category: "passive",
          icon: "🎁",
          curLv: 5,
          nextLv: "MAX",
          maxLv: 5,
          name: "만렙 보너스 보급!",
          desc: `모든 능력을 다 찍었어요! 체력 ${healPct}% 회복 + ${bonusG}G!`,
          valSummary: `❤️+${healPct}% · 🪙+${bonusG}G`,
          evoHint: "",
          isEvo: false,
        });
      }
      this.lastLevelUpPicks = picks;
      this.notifyTutorialLevelUpOpen();
      this.emitHud();
      if (typeof this.cb.onLevelUp === "function") {
        try {
          this.cb.onLevelUp(this.level, picks);
        } catch (_err) {
          this.applySkillChoice(picks[0].id);
        }
      } else {
        this.applySkillChoice(picks[0].id);
      }
    }

    applySkillChoice(skillId) {
      const luCfg = CFG.levelUp || {};
      const evoCfg = this.getEvolutionCfg(skillId);
      if (evoCfg) {
        if (!this.hasEvolution(evoCfg.id)) this.synergies.push(evoCfg.id);
        if (window.SURV_STORAGE && window.SURV_STORAGE.addStat) {
          window.SURV_STORAGE.addStat(this.saveState, "totalSynergies", 1);
        }
        // 🌟 "오!" 슈퍼 진화 화면 연출 (전체 번쩍임 + 카메라 쉐이크 + 60개 별빛 폭발 + 진화 팡파르!)
        this.evoFlashColor = evoCfg.flashColor || "#facc15";
        this.evoFlashTimer = 0.78;
        this.triggerShake(0.36, 1.3, null, null, true);
        this.hitStopUntil = performance.now() + 90;
        if (SFX.synergyEvo) SFX.synergyEvo();
        else SFX.ultSquad();
        this.spawnBurst(this.px, this.py, this.evoFlashColor, 38);
        this.spawnBurst(this.px, this.py, "#ffffff", 22);
        this.floatTexts.push({ x: this.px, y: this.py - 66, text: `🌟 ${evoCfg.name} 진화!!`, color: "#fde047", life: 1.6, big: true });
        this.showBanner(`🌟 ${evoCfg.name} 진화!`, 1.8, "important");
      } else if (skillId === "fallback_bonus") {
        const healRatio = Number(luCfg.fallbackHealPct) || 0.45;
        const bonusG = Math.round(Number(luCfg.fallbackGoldBonus) || 60);
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * healRatio));
        this.runGold += bonusG;
        this.addFever(25);
        SFX.chestOpen();
        this.floatTexts.push({ x: this.px, y: this.py - 56, text: `🎁 체력 회복 & +${bonusG}G!`, color: "#fde047", life: 1.2, big: true });
      } else {
        const sCfg = this.getSkillCfg(skillId);
        const cur = this.skillLevels[skillId] || 0;
        const maxLv = (sCfg && sCfg.maxLv) || 5;
        const next = Math.min(maxLv, cur + 1);
        this.skillLevels[skillId] = next;

        if (skillId === "main_up" && next >= maxLv && !this.weaponEvolved) {
          this.weaponEvolved = true;
          this.evoFlashColor = "#c084fc";
          this.evoFlashTimer = 0.72;
          this.triggerShake(0.28, 1.15, null, null, true);
          if (window.SURV_STORAGE && window.SURV_STORAGE.addStat) {
            window.SURV_STORAGE.addStat(this.saveState, "totalSynergies", 1);
          }
          SFX.ultSquad();
          this.spawnBurst(this.px, this.py, "#c084fc", 36);
          this.showBanner(`🌟 초월 각성!! ${this.hero.evolvedName}!!`, 3.4);
        }

        // 하단 장착 슬롯에 무기 우선 표시 (최대 6슬롯까지 확장! 새로 얻은 보조 무기는 바로 눌러 쏠 수 있게 즉시 장전!)
        const isManualWeapon = ["scatter", "nova", "ice_ring", "missile", "orbit"].includes(skillId);
        if (sCfg && sCfg.category === "weapon" && !this.activeSlots.includes(skillId)) {
          if (this.activeSlots.length < 6) this.activeSlots.push(skillId);
          if (isManualWeapon) {
            if (skillId === "scatter") this.scatterCd = 0;
            if (skillId === "nova") this.novaCd = 0;
            if (skillId === "ice_ring") this.iceRingCd = 0;
            if (skillId === "missile") this.missileCd = 0;
            if (skillId === "orbit") {
              this.orbitBurstCd = 0;
              if (!this.orbitIntroShown) this.triggerOrbitIntro();
            }
            this.showOnceHint("hint_manual_weapon", `${sCfg.icon} 아래 무기 버튼을 눌러 직접 발사!`, 2.2);
          }
        } else if (skillId === "orbit") {
          this.triggerOrbitIntro(`🪐 회전 수호성 Lv.${next}! 개수+1·속도↑·크기↑!`);
        }

        // ❤️ 최대체력 강화: config의 valuesByLv 증분만큼 정확히 최대 HP 증가 + 비율 회복!
        if (skillId === "heal" && sCfg && Array.isArray(sCfg.valuesByLv)) {
          const prevBonus = cur > 0 ? (sCfg.valuesByLv[cur - 1] || 0) : 0;
          const nextBonus = sCfg.valuesByLv[next - 1] || prevBonus;
          const deltaHp = Math.max(0, nextBonus - prevBonus);
          const ratio = Number(sCfg.healRatio) || 0.35;
          this.maxHp += deltaHp;
          this.hp = Math.min(this.maxHp, this.hp + deltaHp + Math.round(this.maxHp * ratio));
          SFX.heal();
          this.floatTexts.push({ x: this.px, y: this.py - 56, text: `❤️ 최대HP +${deltaHp} & 회복!`, color: "#86efac", life: 1.1 });
        }
        // ✨ 선택한 스킬의 핵심 변화 1줄 피드백 (플레이어가 바로 "이게 바뀌었구나!" 체감!)
        if (sCfg && skillId !== "heal") {
          const detCh = this.getSkillChangeDetails(skillId, cur, next);
          const firstC = detCh && detCh.changes && detCh.changes[0];
          const chTxt = firstC
            ? `${sCfg.icon} ${sCfg.name} Lv.${next}! (${firstC.label} ${firstC.before}→${firstC.after})`
            : `${sCfg.icon} ${sCfg.name} Lv.${next}!`;
          this.pushFloatText(this.px, this.py - 60, chTxt, "#fde047", { life: 1.35, big: true });
        }
      }
      this.mode = "playing";
      this.lastAt = performance.now();
      this.invulnTimer = Math.max(this.invulnTimer, 0.9);
      this.levelUpModalCd = Math.max(0, Number(luCfg.minModalIntervalSec) || 15.0);
      this.awardAccountExp(25);
      this.trySpawnStageBoss();
      this.saveCurrentRun(false);
      this.notifyTutorialLevelUpPicked();
      this.emitHud();
    }

    getWeaponCooldownInfo(skillId) {
      if (skillId === "scatter") {
        const evoGun = this.hasEvolution("evo_inferno_gun") ? this.getEvolutionCfg("evo_inferno_gun") : null;
        const maxCd = (evoGun && evoGun.effect) ? evoGun.effect.cdSec : this.getSkillVal("scatter", "cdByLv", 0.9);
        const cd = Math.max(0, this.scatterCd || 0);
        return { manual: true, cd, maxCd, ready: cd <= 0.01, burstActive: false };
      }
      if (skillId === "nova") {
        const evoZeus = this.hasEvolution("evo_zeus_judgment") ? this.getEvolutionCfg("evo_zeus_judgment") : null;
        const maxCd = (evoZeus && evoZeus.effect) ? evoZeus.effect.cdSec : this.getSkillVal("nova", "cdByLv", 2.2);
        const cd = Math.max(0, this.novaCd || 0);
        return { manual: true, cd, maxCd, ready: cd <= 0.01, burstActive: false };
      }
      if (skillId === "ice_ring") {
        const evoBliz = this.hasEvolution("evo_blizzard_nova") ? this.getEvolutionCfg("evo_blizzard_nova") : null;
        const maxCd = (evoBliz && evoBliz.effect) ? evoBliz.effect.cdSec : this.getSkillVal("ice_ring", "cdByLv", 2.5);
        const cd = Math.max(0, this.iceRingCd || 0);
        return { manual: true, cd, maxCd, ready: cd <= 0.01, burstActive: false };
      }
      if (skillId === "missile") {
        const evoNuke = this.hasEvolution("evo_cluster_nuke") ? this.getEvolutionCfg("evo_cluster_nuke") : null;
        const maxCd = (evoNuke && evoNuke.effect) ? evoNuke.effect.cdSec : this.getSkillVal("missile", "cdByLv", 1.8);
        const cd = Math.max(0, this.missileCd || 0);
        return { manual: true, cd, maxCd, ready: cd <= 0.01, burstActive: false };
      }
      if (skillId === "orbit") {
        const maxCd = 6.0;
        const cd = Math.max(0, this.orbitBurstCd || 0);
        return { manual: true, cd, maxCd, ready: cd <= 0.01, burstActive: (this.orbitBurstTimer || 0) > 0 };
      }
      return { manual: false, cd: 0, maxCd: 1, ready: false, burstActive: false };
    }

    triggerActiveWeapon(skillId) {
      if (this.mode !== "playing") return false;
      if (!skillId || !(this.skillLevels[skillId] > 0)) return false;
      const cdInfo = this.getWeaponCooldownInfo(skillId);
      if (!cdInfo.manual || !cdInfo.ready) return false;

      const bs = this.getBuildStats();
      const szMult = bs.projSizeMult || 1.0;
      const manualBoost = 1.3; // 직접 눌러 쏘면 1.3배 강화 사격 손맛!
      let nearest = null;
      let nearD = 680;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - this.px, e.y - this.py);
        if (d < nearD) { nearD = d; nearest = e; }
      }
      const aimAngle = nearest ? Math.atan2(nearest.y - this.py, nearest.x - this.px) : (this.facingAngle || -Math.PI * 0.5);

      if (skillId === "scatter") {
        const evoGun = this.hasEvolution("evo_inferno_gun") ? this.getEvolutionCfg("evo_inferno_gun") : null;
        const baseDmg = Math.round(this.getSkillVal("scatter", "valuesByLv", 60) * manualBoost);
        if (evoGun && evoGun.effect) {
          const ef = evoGun.effect;
          this.scatterCd = ef.cdSec;
          const totalP = ef.pellets + bs.extraProj;
          for (let i = 0; i < totalP; i += 1) {
            const a = aimAngle + (i - (totalP - 1) * 0.5) * ef.spread;
            this.bullets.push({
              kind: "gold", x: this.px, y: this.py - 8,
              vx: Math.cos(a) * ef.speed, vy: Math.sin(a) * ef.speed,
              r: 8.5 * szMult, dmg: Math.round(baseDmg * ef.dmgMult),
              pierce: ef.pierce + bs.extraPierce, life: 0.9,
            });
          }
        } else {
          this.scatterCd = this.getSkillVal("scatter", "cdByLv", 0.9);
          const totalP = this.getSkillVal("scatter", "pelletsByLv", 3) + bs.extraProj;
          for (let i = 0; i < totalP; i += 1) {
            const a = aimAngle + (i - (totalP - 1) * 0.5) * 0.22;
            this.bullets.push({
              kind: "gold", x: this.px, y: this.py - 8,
              vx: Math.cos(a) * 13.5, vy: Math.sin(a) * 13.5,
              r: 7.5 * szMult, dmg: baseDmg, pierce: bs.extraPierce, life: 0.82,
            });
          }
        }
        if (SFX.manualWeapon) SFX.manualWeapon("scatter");
        else if (SFX.shoot) SFX.shoot();
        this.triggerJuice({ shake: 0.14, power: 1.35, dirX: -Math.cos(aimAngle), dirY: -Math.sin(aimAngle), zoomPunch: 0.036, flashColor: "#fde047", flashDur: 0.14 });
        this.spawnImpactRing(this.px + Math.cos(aimAngle) * 20, this.py + Math.sin(aimAngle) * 20, 62, "#fde047", 4.5, 0.22);
        this.spawnHitSparks(this.px + Math.cos(aimAngle) * 22, this.py + Math.sin(aimAngle) * 22, aimAngle, 8, "#fde047", 15);
        this.spawnBurst(this.px + Math.cos(aimAngle) * 18, this.py + Math.sin(aimAngle) * 18, "#fde047", 10);
        this.floatTexts.push({ x: this.px, y: this.py - 48, text: "🔫 산탄 발사!", color: "#fde047", life: 0.72, age: 0, big: true });
        this.emitHud();
        return true;
      }

      if (skillId === "nova") {
        const evoZeus = this.hasEvolution("evo_zeus_judgment") ? this.getEvolutionCfg("evo_zeus_judgment") : null;
        const ef = evoZeus ? evoZeus.effect : null;
        this.novaCd = ef ? ef.cdSec : this.getSkillVal("nova", "cdByLv", 2.2);
        const baseDmg = Math.round(this.getSkillVal("nova", "valuesByLv", 130) * manualBoost);
        const maxT = (ef ? ef.targets : this.getSkillVal("nova", "targetsByLv", 3)) + bs.extraProj;
        const range = (ef ? ef.range : 460) * Math.min(1.4, szMult);
        const dmg = ef ? Math.round(baseDmg * ef.dmgMult) : baseDmg;
        const inRange = this.enemies.filter((t) => t.hp > 0 && Math.hypot(t.x - this.px, t.y - this.py) < range);
        const targets = inRange.sort(() => Math.random() - 0.5).slice(0, maxT);
        if (targets.length > 0) {
          targets.forEach((t) => {
            this.damageEnemy(t, dmg, 0, 0, false, false, !!(ef && ef.forceCrit));
            this.lightningArcs.push({ x1: this.px, y1: this.py - 20, x2: t.x, y2: t.y - 10, life: 0.36 });
            this.spawnImpactRing(t.x, t.y, 68, "#38bdf8", 4.5, 0.25);
          });
        } else {
          // 주변에 적이 없어도 시원한 전방 번개 연출!
          for (let k = -1; k <= 1; k += 1) {
            const a = aimAngle + k * 0.35;
            this.lightningArcs.push({ x1: this.px, y1: this.py - 20, x2: this.px + Math.cos(a) * 210, y2: this.py + Math.sin(a) * 210, life: 0.32 });
          }
        }
        if (SFX.manualWeapon) SFX.manualWeapon("nova");
        else if (SFX.boom) SFX.boom();
        this.triggerJuice({ shake: 0.2, power: 1.55, zoomPunch: 0.048, hitStopMs: 26, flashColor: "#38bdf8", flashDur: 0.18 });
        this.spawnImpactRing(this.px, this.py, 115, "#7dd3fc", 5.5, 0.28);
        this.spawnHitSparks(this.px, this.py, 0, 12, "#7dd3fc", 16);
        this.spawnBurst(this.px, this.py, "#38bdf8", 14);
        this.floatTexts.push({ x: this.px, y: this.py - 48, text: "⚡ 번개 폭격!", color: "#7dd3fc", life: 0.78, age: 0, big: true });
        this.emitHud();
        return true;
      }

      if (skillId === "ice_ring") {
        const evoBliz = this.hasEvolution("evo_blizzard_nova") ? this.getEvolutionCfg("evo_blizzard_nova") : null;
        const ef = evoBliz ? evoBliz.effect : null;
        this.iceRingCd = ef ? ef.cdSec : this.getSkillVal("ice_ring", "cdByLv", 2.5);
        const baseDmg = Math.round(this.getSkillVal("ice_ring", "valuesByLv", 90) * manualBoost);
        const baseRad = this.getSkillVal("ice_ring", "radiusByLv", 165);
        const chillSec = ef ? ef.chillSec : this.getSkillVal("ice_ring", "chillSecByLv", 1.8);
        const rad = baseRad * szMult * (ef ? ef.radiusMult : 1.0);
        const dmg = ef ? Math.round(baseDmg * ef.dmgMult) : baseDmg;
        this.iceWaves.push({ x: this.px, y: this.py, maxR: rad, life: 1.0, evo: !!ef });
        if (SFX.manualWeapon) SFX.manualWeapon("ice_ring");
        else if (SFX.snowball) SFX.snowball();
        this.triggerJuice({ shake: 0.18, power: 1.45, zoomPunch: 0.044, hitStopMs: 22, flashColor: "#bae6fd", flashDur: 0.18 });
        this.spawnImpactRing(this.px, this.py, rad, "#7dd3fc", 6.5, 0.34);
        this.spawnHitSparks(this.px, this.py, 0, 14, "#e0f2fe", 15);
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - this.px, e.y - this.py) <= rad + e.radius) {
            this.damageEnemy(e, dmg, 0, 0, true, false, false, chillSec);
          }
        }
        this.floatTexts.push({ x: this.px, y: this.py - 48, text: "❄️ 빙결 폭발!", color: "#bae6fd", life: 0.78, age: 0, big: true });
        this.emitHud();
        return true;
      }

      if (skillId === "missile") {
        const evoNuke = this.hasEvolution("evo_cluster_nuke") ? this.getEvolutionCfg("evo_cluster_nuke") : null;
        const ef = evoNuke ? evoNuke.effect : null;
        this.missileCd = ef ? ef.cdSec : this.getSkillVal("missile", "cdByLv", 1.8);
        const baseDmg = Math.round(this.getSkillVal("missile", "valuesByLv", 150) * manualBoost);
        const baseSplash = this.getSkillVal("missile", "splashByLv", 115);
        const shots = 1 + Math.min(3, Math.floor((bs.extraProj + 1) / 2));
        for (let sIdx = 0; sIdx < shots; sIdx += 1) {
          const a = aimAngle + (shots === 1 ? 0 : (sIdx - (shots - 1) * 0.5) * 0.25);
          this.bullets.push({
            kind: "donut", x: this.px, y: this.py - 12,
            vx: Math.cos(a) * 11.5, vy: Math.sin(a) * 11.5,
            r: (ef ? 15 : 12) * szMult,
            dmg: ef ? Math.round(baseDmg * ef.dmgMult) : baseDmg,
            splash: baseSplash * szMult * (ef ? ef.splashMult : 1.0),
            clusterCount: ef ? ef.clusterCount : 0,
            clusterDmgRatio: ef ? ef.clusterDmgRatio : 0.55,
            clusterSplash: ef ? ef.clusterSplash * szMult : 82,
            life: 1.25,
          });
        }
        if (SFX.manualWeapon) SFX.manualWeapon("missile");
        else if (SFX.boom) SFX.boom();
        this.triggerJuice({ shake: 0.2, power: 1.6, dirX: -Math.cos(aimAngle), dirY: -Math.sin(aimAngle), zoomPunch: 0.045, flashColor: "#f472b6", flashDur: 0.16 });
        this.spawnImpactRing(this.px, this.py, 78, "#f472b6", 5, 0.26);
        this.spawnHitSparks(this.px, this.py, aimAngle, 9, "#f9a8d4", 14);
        this.spawnBurst(this.px, this.py, "#f472b6", 12);
        this.floatTexts.push({ x: this.px, y: this.py - 48, text: "🚀 로켓 발사!", color: "#f9a8d4", life: 0.78, age: 0, big: true });
        this.emitHud();
        return true;
      }

      if (skillId === "orbit") {
        this.orbitBurstCd = 6.0;
        this.orbitBurstTimer = 3.0;
        if (SFX.manualWeapon) SFX.manualWeapon("orbit");
        else if (SFX.dash) SFX.dash();
        this.triggerJuice({ shake: 0.18, power: 1.4, zoomPunch: 0.04, flashColor: "#38bdf8", flashDur: 0.2 });
        this.spawnImpactRing(this.px, this.py, 130, "#67e8f9", 5.5, 0.34);
        this.spawnHitSparks(this.px, this.py, 0, 12, "#67e8f9", 15);
        this.spawnBurst(this.px, this.py, "#38bdf8", 18);
        this.floatTexts.push({ x: this.px, y: this.py - 48, text: "🌪️ 광폭 회오리 3초!", color: "#67e8f9", life: 0.9, age: 0, big: true });
        this.emitHud();
        return true;
      }

      return false;
    }

    damagePlayer(amount, label = "", srcX = null, srcY = null, srcMeta = null) {
      if (this.invulnTimer > 0) return;
      let finalAmt = amount;
      if (this.tutorial && this.tutorial.active) {
        const tCfg = this.getTutorialCfg();
        finalAmt = Math.max(1, Math.round(amount * tCfg.damageMultDuringTutorial));
        const minHp = Math.max(1, Math.round(this.maxHp * tCfg.minHpRatioDuringTutorial));
        this.hp = Math.max(minHp, this.hp - finalAmt);
      } else {
        this.hp = Math.max(0, this.hp - finalAmt);
      }
      this.invulnTimer = 0.55;
      this.hitFlash = 0.42;
      this.triggerShake(0.20, 1.1, null, null, true);
      SFX.hit();

      // 🚨 피격 방향 표시 기록 ("누가 어느 쪽에서 때렸는지!" 즉시 가독성!)
      const dngCfg = this.getClarityCfg().danger;
      if (dngCfg.hitIndicatorEnabled && typeof srcX === "number" && typeof srcY === "number") {
        const dx = srcX - this.px;
        const dy = srcY - this.py;
        const dur = dngCfg.hitIndicatorDurationSec || 1.05;
        const maxInd = dngCfg.hitIndicatorMaxCount || 4;
        if (!Array.isArray(this.hitIndicators)) this.hitIndicators = [];
        this.hitIndicators.push({
          dx,
          dy,
          life: dur,
          maxLife: dur,
          label: label || (srcMeta && srcMeta.isBoss ? "👑" : srcMeta && srcMeta.kind === "dash" ? "⚡" : srcMeta && srcMeta.kind === "sniper" ? "🎯" : "💥"),
          isBoss: !!(srcMeta && (srcMeta.isBoss || srcMeta.isMiniBoss)),
        });
        while (this.hitIndicators.length > maxInd) this.hitIndicators.shift();
      }

      this.pushFloatText(this.px, this.py - 52, `${label ? label + " " : ""}-${finalAmt}`, "#fca5a5", { life: 0.78 });
      if (this.hp <= 0) this.triggerGameOver();
    }

    spawnBurst(x, y, color, count) {
      const j = this.getJuiceCfg();
      const finalCount = j.lowSpec ? Math.max(2, Math.round(count * 0.45)) : count;
      for (let i = 0; i < finalCount; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const spd = 1.8 + Math.random() * 5.2;
        const p = this.acquirePooled(this.particles, this._particleFree, j.maxParticles);
        p.x = x;
        p.y = y;
        p.vx = Math.cos(a) * spd;
        p.vy = Math.sin(a) * spd;
        p.r = 3 + Math.random() * 4.5;
        p.color = color;
        p.life = 1;
        p.isFlame = false;
      }
    }

    update(dtSec) {
      const rawDt = dtSec;
      if (this.slowMoTimer > 0) {
        this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
        dtSec = rawDt * 0.34;
      }
      const dt60 = dtSec * 60;

      for (const sf of this.snowflakes) {
        sf.x += sf.vx * dt60;
        sf.y += sf.vy * dt60;
        if (sf.y > this.vh + 20) { sf.y = -15; sf.x = Math.random() * (this.vw + 120); }
        if (sf.x < -20) sf.x = this.vw + 20;
      }

      if (this.mode !== "playing") return;
      if (performance.now() < this.hitStopUntil) return;

      this.elapsed += dtSec;
      if (this.levelUpModalCd > 0) this.levelUpModalCd = Math.max(0, this.levelUpModalCd - dtSec);
      if (this.pendingRelic) {
        this.openRelicChoices();
        if (this.mode !== "playing") return;
      }
      if (this.levelUpModalCd <= 0 && this.exp >= this.expNeed) {
        if (this.tryTriggerPendingLevelUp(false)) return;
      }
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dtSec);
      if (this.shakeTimer > 0 || this.shakePower > 0) {
        const shCfg = (CFG && CFG.juice && CFG.juice.screenShake) || {};
        const decayRate = Math.max(2, Number(shCfg.decayRate) || 14.0);
        this.shakeTimer = Math.max(0, (this.shakeTimer || 0) - rawDt);
        this.shakePower = (this.shakePower || 0) * Math.exp(-decayRate * rawDt);
        if (this.shakeTimer <= 0 || this.shakePower < 0.002) {
          this.shakeTimer = 0;
          this.shakePower = 0;
          this.shakeDirX = 0;
          this.shakeDirY = 0;
        }
      }
      if (this.camPunchZoom > 0) this.camPunchZoom = Math.max(0, this.camPunchZoom - rawDt * 0.28);
      if (this.juiceFlashTimer > 0) this.juiceFlashTimer = Math.max(0, this.juiceFlashTimer - rawDt);
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - rawDt * 2.2);
      if (this.evoFlashTimer > 0) this.evoFlashTimer = Math.max(0, this.evoFlashTimer - rawDt);
      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - rawDt);
      if (this.streakBannerTimer > 0) this.streakBannerTimer = Math.max(0, this.streakBannerTimer - rawDt);
      if (this.orbitLabelTimer > 0) this.orbitLabelTimer = Math.max(0, this.orbitLabelTimer - rawDt);
      if (this.wallBumpCd > 0) this.wallBumpCd -= dtSec;
      for (let i = this.iceWaves.length - 1; i >= 0; i -= 1) {
        this.iceWaves[i].life -= dtSec * 1.9;
        if (this.iceWaves[i].life <= 0) this.iceWaves.splice(i, 1);
      }
      if (this.impactRings) {
        for (let i = this.impactRings.length - 1; i >= 0; i -= 1) {
          const ir = this.impactRings[i];
          ir.life -= rawDt;
          const p = 1 - Math.max(0, ir.life / Math.max(0.05, ir.maxLife));
          ir.r = 8 + (ir.maxR - 8) * (1 - Math.pow(1 - p, 2.4));
          if (ir.life <= 0) this.releasePooled(this.impactRings, this._ringFree, i, 64);
        }
      }
      if (this.hitSparks) {
        for (let i = this.hitSparks.length - 1; i >= 0; i -= 1) {
          const sp = this.hitSparks[i];
          sp.x += sp.vx * dt60;
          sp.y += sp.vy * dt60;
          sp.vx *= 0.88;
          sp.vy *= 0.88;
          sp.life -= rawDt;
          if (sp.life <= 0) this.releasePooled(this.hitSparks, this._sparkFree, i, 96);
        }
      }
      if (this.deathPops) {
        const jNow = this.getJuiceCfg();
        for (let i = this.deathPops.length - 1; i >= 0; i -= 1) {
          const dp = this.deathPops[i];
          dp.life -= rawDt;
          if (!dp.burstDone && dp.life <= dp.maxLife * 0.45) {
            dp.burstDone = true;
            this.spawnBurst(dp.x, dp.y, dp.popColor, dp.burstCount);
            if (jNow.deathPop.ringEnabled) {
              this.spawnImpactRing(dp.x, dp.y, dp.ringMaxR, dp.popColor, dp.ringLineW, dp.isBoss ? 0.45 : 0.24);
            }
          }
          if (dp.life <= 0) this.releasePooled(this.deathPops, this._deathPopFree, i, 48);
        }
      }

      const bs = this.getBuildStats();
      // 💚 체력 자동재생 패시브 (config valuesByLv)
      if (bs.regenPerSec > 0 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + bs.regenPerSec * dtSec);
        this.regenTickCd -= dtSec;
        if (this.regenTickCd <= 0) {
          this.regenTickCd = 2.0;
          this.floatTexts.push({ x: this.px, y: this.py - 46, text: `💚 +${Math.round(bs.regenPerSec * 2)}`, color: "#86efac", life: 0.75 });
        }
      }

      if (this.streakTimer > 0) {
        this.streakTimer -= dtSec;
        if (this.streakTimer <= 0) { this.streakCount = 0; this.lastStreakMilestone = 0; }
      }

      // 🔥 FEVER OVERDRIVE 타이머 & 🌟 별빛 피버 & 🪂 돌발 현장 이벤트 타이머!
      if (this.feverTimer > 0) {
        this.feverTimer = Math.max(0, this.feverTimer - dtSec);
      } else if (this.fever > 0 && this.streakTimer <= 0) {
        this.fever = Math.max(0, this.fever - dtSec * 1.4);
      }
      if ((this.starFeverTimer || 0) > 0) {
        this.starFeverTimer = Math.max(0, this.starFeverTimer - dtSec);
      }
      if (this.activeEvent) {
        this.activeEvent.timer = Math.max(0, this.activeEvent.timer - dtSec);
        if (this.activeEvent.kind === "supply" && this.supplyDrop) {
          this.activeEvent.timer = Math.max(0, this.supplyDrop.timer);
          this.activeEvent.x = this.supplyDrop.x;
          this.activeEvent.y = this.supplyDrop.y;
        } else if (this.activeEvent.kind === "gold_rush") {
          const goldDuck = this.enemies.find((e) => e.hp > 0 && e.kind === "gold");
          if (goldDuck) { this.activeEvent.x = goldDuck.x; this.activeEvent.y = goldDuck.y; }
        }
        if (this.activeEvent.timer <= 0) {
          this.activeEvent = null;
        }
      }
      const feverRate = (this.feverTimer > 0 ? 1.6 : 1.0) * ((this.starFeverTimer || 0) > 0 ? 1.25 : 1.0);

      const evCfgLoop = (CFG && CFG.fieldEvents) || {};
      this.fieldEventCd -= dtSec;
      if (this.fieldEventCd <= 0 && !this.supplyDrop && !this.activeEvent) {
        const minIv = Math.max(20, Number(evCfgLoop.intervalMinSec) || 36);
        const maxIv = Math.max(minIv + 4, Number(evCfgLoop.intervalMaxSec) || 46);
        this.fieldEventCd = minIv + Math.random() * (maxIv - minIv);
        this.triggerFieldEvent();
      }

      // 🪂 공중 보급상자 회수 판정 (25초 내 도착 시 전설 유물 3택1 + 골드 + 회복!)
      if (this.supplyDrop) {
        this.supplyDrop.timer -= dtSec;
        if (Math.hypot(this.px - this.supplyDrop.x, this.py - this.supplyDrop.y) <= this.supplyDrop.radius) {
          const sx = this.supplyDrop.x;
          const sy = this.supplyDrop.y;
          this.supplyDrop = null;
          if (this.activeEvent && this.activeEvent.kind === "supply") this.activeEvent = null;
          const stMult = this.getStageConfig().rewardMult || 1.0;
          const dropGold = Math.round((Number(evCfgLoop.supplyGoldBase) || 100) * stMult);
          const healPct = Number(evCfgLoop.supplyHealPct) || 0.30;
          this.runGold += dropGold;
          this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * healPct));
          this.addFever(30);
          if (window.SURV_STORAGE && window.SURV_STORAGE.addStat) {
            window.SURV_STORAGE.addStat(this.saveState, "totalSupplyDrops", 1);
          }
          SFX.chestOpen();
          this.spawnImpactRing(sx, sy, 120, "#fde047", 5, 0.35);
          this.spawnBurst(sx, sy, "#facc15", 34);
          this.floatTexts.push({ x: sx, y: sy - 44, text: `🪂 보급 회수! +${dropGold}G`, color: "#fde047", life: 1.4, big: true });
          this.openRelicChoices();
          return;
        } else if (this.supplyDrop.timer <= 0) {
          this.supplyDrop = null;
          if (this.activeEvent && this.activeEvent.kind === "supply") this.activeEvent = null;
          this.pushFloatText(this.px, this.py - 56, "🪂 보급상자가 사라졌어요!", "#cbd5e1", { life: 1.2 });
        }
      }

      // 🐉 4형제 상시 지원군 유물: 10초마다 다른 형제가 4초간 합동 지원 사격!
      if (this.hasRelic("buddy_assist")) {
        if (this.buddyTimer > 0) {
          this.buddyTimer = Math.max(0, this.buddyTimer - dtSec);
          this.buddyTickCd -= dtSec;
          if (this.buddyTickCd <= 0 && this.buddyHero) {
            this.buddyTickCd = 0.34;
            const a = this.elapsed * 3.4;
            const bx = this.px + Math.cos(a) * 76;
            const by = this.py - 8 + Math.sin(a) * 76;
            const t = this.findNearestEnemy(440);
            const aim = t ? Math.atan2(t.y - by, t.x - bx) : a;
            this.bullets.push({
              kind: this.buddyHero.id === "gwiryeong" ? "ice" : this.buddyHero.id === "ttungryong" ? "donut" : "gold",
              x: bx, y: by,
              vx: Math.cos(aim) * 13, vy: Math.sin(aim) * 13,
              r: this.buddyHero.id === "ttungryong" ? 12 : 8,
              dmg: 120,
              splash: this.buddyHero.id === "ttungryong" ? 85 : 0,
              chill: this.buddyHero.id === "gwiryeong",
              life: 0.85,
            });
          }
          if (this.buddyTimer <= 0) this.buddyHero = null;
        } else {
          this.buddyCd -= dtSec;
          if (this.buddyCd <= 0) {
            this.buddyCd = 10.0;
            const mates = CFG.heroes.filter((h) => h.id !== this.hero.id);
            this.buddyHero = mates[Math.floor(Math.random() * mates.length)] || mates[0];
            this.buddyTimer = 4.2;
            this.buddyTickCd = 0;
            this.floatTexts.push({ x: this.px, y: this.py - 64, text: `🐉 ${this.buddyHero.name} 지원 출격!`, color: "#fde047", life: 1.2, big: true });
          }
        }
      }

      // 🐾 장착된 펫(수집 펫 / 전투 펫) AI 업데이트!
      this.updatePets(dtSec, dt60);

      // 🔥 불꽃 질주 부츠 유물 화염 지뢰 업데이트!
      for (let i = this.flameMines.length - 1; i >= 0; i -= 1) {
        const fm = this.flameMines[i];
        fm.life -= dtSec;
        fm.tickCd -= dtSec;
        if (fm.tickCd <= 0) {
          fm.tickCd = 0.28;
          for (const e of this.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - fm.x, e.y - fm.y) <= fm.r + e.radius) {
              this.damageEnemy(e, 75, 0, 0, false, true);
            }
          }
          const jP1 = this.getJuiceCfg();
          if (this.particles.length < jP1.maxParticles) {
            const p = this.acquirePooled(this.particles, this._particleFree, jP1.maxParticles);
            p.x = fm.x + (Math.random() - 0.5) * 32;
            p.y = fm.y + (Math.random() - 0.5) * 32;
            p.vx = (Math.random() - 0.5) * 0.8;
            p.vy = -1.4 - Math.random() * 1.2;
            p.r = 5 + Math.random() * 4;
            p.color = Math.random() < 0.5 ? "#fb923c" : "#facc15";
            p.life = 0.55;
            p.isFlame = true;
          }
        }
        if (fm.life <= 0) this.flameMines.splice(i, 1);
      }

      this.energy = Math.min(this.maxEnergy, this.energy + CFG.world.energyRegen * bs.energyRegenMult * dtSec);

      // 웨이브 진행 체크
      for (let i = CFG.waves.length - 1; i >= 0; i -= 1) {
        if (this.elapsed >= CFG.waves[i].startSec) {
          if (i !== this.waveIdx) {
            this.waveIdx = i;
            const w = CFG.waves[i];
            this.showBanner(w.title, 2.8);
            if (w.spawnBoss && !this.bossSpawnedWave[w.wave] && this.stagePhase === "endless") {
              this.bossSpawnedWave[w.wave] = true;
              this.spawnWaveEnemy("boss", w.bossName || "👑 프로스트 예티 킹");
            }
          }
          break;
        }
      }

      // 황금 보물 오리 주기 출현
      this.goldDuckCd -= dtSec;
      if (this.goldDuckCd <= 0) {
        this.goldDuckCd = 28 + Math.random() * 10;
        this.spawnWaveEnemy("gold");
      }

      // 1) 플레이어 360° 이동 / 대시 + 3D 부드러운 시점 회전 + 눈 발자국 + 건물 실물 충돌!
      const prevPx = this.px;
      const prevPy = this.py;
      const rawIn = this.getRawInputDirection();
      this.moveLeanX += (rawIn.x - this.moveLeanX) * Math.min(1, dtSec * 12);
      // 4방향 실시간 캐릭터 시선/달리기 전환 (상=뒷모습 / 하=앞모습 / 좌·우=측면 달리기!)
      if (Math.hypot(rawIn.x, rawIn.y) > 0.12) {
        if (Math.abs(rawIn.x) >= Math.abs(rawIn.y) * 0.85) {
          this.heroDir = rawIn.x > 0 ? "right" : "left";
        } else {
          this.heroDir = rawIn.y < 0 ? "up" : "down";
        }
        this.heroFacingBack = this.heroDir === "up";
      }
      if (this.is3DMode()) {
        // ⚔️ 뱀서 황금뷰(vamp3d)에서는 카이팅 시 어지럼증 0%를 위해 카메라 방향 고정!
        // 🚶 몰입 백뷰(tps3d)에서만 원핸드 좌우 자동 회전 지원!
        if (this.cameraMode === "tps3d" && Math.abs(rawIn.x) > 0.16 && rawIn.y <= 0.35) {
          this.cameraYaw -= rawIn.x * 1.15 * dtSec;
        }
      }
      const mv = this.getMoveDirection();
      const playerEnt = { x: this.px, y: this.py };
      const ultSpeedBoost = (this.ultTimer > 0 ? 1.32 : 1.0) * (this.feverTimer > 0 ? 1.25 : 1.0);

      if (this.dashTimer > 0) {
        this.dashTimer = Math.max(0, this.dashTimer - dtSec);
        playerEnt.x += this.dashDir.x * CFG.world.dashSpeed * dt60;
        playerEnt.y += this.dashDir.y * CFG.world.dashSpeed * dt60;
        this.ghosts.push({ x: this.px, y: this.py, left: this.facingLeft, life: 0.65 });
      } else if (Math.hypot(mv.x, mv.y) > 0.05) {
        const spd = this.hero.speed * bs.moveSpdMult * ultSpeedBoost;
        playerEnt.x += mv.x * spd * dt60;
        playerEnt.y += mv.y * spd * dt60;
        this.walkPhase += dtSec * 12;
        if (Math.abs(mv.x) > 0.08) this.facingLeft = mv.x < 0;
      }

      const bumped = this.resolveCircleVsColliders(playerEnt, 24, true);
      this.px = playerEnt.x;
      this.py = playerEnt.y;
      if (bumped && this.wallBumpCd <= 0 && (this.dashTimer > 0 || Math.hypot(mv.x, mv.y) > 0.25)) {
        this.wallBumpCd = 0.28;
        this.spawnBurst(this.px, this.py, "#e2e8f0", 5);
      }

      // 눈밭 발자국 + 발밑 눈보라 스텝 파티클 생성 (달리는 손맛 강화!)
      const movedD = Math.hypot(this.px - prevPx, this.py - prevPy);
      if (this.tutorial && this.tutorial.active) {
        this.checkTutorialTriggers(dtSec);
        if (this.tutorial && this.tutorial.active && this.tutorial.visible) {
          const tCfg = this.getTutorialCfg();
          const tStep = tCfg.steps[this.tutorial.stepIdx];
          this.tutorial.stepElapsed += dtSec;
          if (tStep && tStep.goalType === "move" && movedD > 0.1) {
            this.tutorial.movedDist += movedD;
            if (this.tutorial.movedDist >= (tStep.goalTarget || 85)) {
              this.completeCurrentTutorialStep(false);
            }
          } else if (tStep && tStep.goalType === "kite" && movedD > 0.1) {
            this.tutorial.kiteDist += movedD;
            if (this.tutorial.kiteDist >= (tStep.goalTarget || 115)) {
              this.completeCurrentTutorialStep(false);
            }
          }
        }
      }
      this.stepDistAccum += movedD;
      if (this.stepDistAccum >= 22) {
        this.stepDistAccum = 0;
        this.footprints.push({ x: this.px + (Math.random() - 0.5) * 10, y: this.py + 8, life: 1.0 });
        if (this.footprints.length > 36) this.footprints.shift();
        const jP2 = this.getJuiceCfg();
        if (this.particles.length < jP2.maxParticles) {
          const p = this.acquirePooled(this.particles, this._particleFree, jP2.maxParticles);
          p.x = this.px - mv.x * 12 + (Math.random() - 0.5) * 10;
          p.y = this.py + 6 - mv.y * 12 + (Math.random() - 0.5) * 8;
          p.vx = -mv.x * 1.4 + (Math.random() - 0.5) * 0.9;
          p.vy = -mv.y * 1.4 + (Math.random() - 0.5) * 0.9;
          p.r = 4.5 + Math.random() * 2.5;
          p.color = "#e2e8f0";
          p.life = 0.42;
          p.isFlame = false;
        }
      }

      // 2) 🐉 4형제 합동 궁극기 활성화 중 처리
      if (this.ultTimer > 0) {
        this.ultTimer = Math.max(0, this.ultTimer - dtSec);
        this.ultAngle += 3.8 * dtSec;
        this.ultTickCd -= dtSec;
        if (this.ultTickCd <= 0) {
          this.ultTickCd = 0.24;
          const mates = CFG.heroes.filter((h) => h.id !== this.hero.id);
          mates.forEach((m, idx) => {
            const a = this.ultAngle + (Math.PI * 2 * idx) / mates.length;
            const mx = this.px + Math.cos(a) * 86;
            const my = this.py - 8 + Math.sin(a) * 86;
            const t = this.findNearestEnemy(440);
            const aim = t ? Math.atan2(t.y - my, t.x - mx) : a;
            this.bullets.push({
              kind: m.id === "gwiryeong" ? "ice" : m.id === "ttungryong" ? "donut" : "gold",
              x: mx, y: my,
              vx: Math.cos(aim) * 13.5, vy: Math.sin(aim) * 13.5,
              r: m.id === "ttungryong" ? 13 : 9,
              dmg: 145,
              splash: m.id === "ttungryong" ? 105 : 0,
              chill: m.id === "gwiryeong",
              life: 0.9,
            });
          });
        }
      }

      // 3) 자동 타겟팅 & 시그니처 주무기 (3D 백뷰에서는 전방 시야의 적을 우선 조준!)
      let nearest = this.findNearestEnemy(480);
      if (this.cameraMode === "tps3d" && this.heroFacingBack) {
        const fwdX = -Math.sin(this.cameraYaw || 0);
        const fwdY = -Math.cos(this.cameraYaw || 0);
        let bestFwd = null;
        let bestScore = Infinity;
        for (const e of this.enemies) {
          const dx = e.x - this.px;
          const dy = e.y - this.py;
          const d = Math.hypot(dx, dy);
          if (d > 480) continue;
          const dot = (dx * fwdX + dy * fwdY) / Math.max(1, d);
          const score = d < 155 ? d * 0.75 : (dot > -0.1 ? d * 0.85 : d * 1.85);
          if (score < bestScore) { bestScore = score; bestFwd = e; }
        }
        if (bestFwd) nearest = bestFwd;
      }
      if (nearest) {
        this.facingAngle = Math.atan2(nearest.y - this.py, nearest.x - this.px);
        this.facingLeft = Math.cos(this.facingAngle) < -0.1;
      } else if (this.is3DMode() && this.heroFacingBack) {
        this.facingAngle = Math.atan2(-Math.cos(this.cameraYaw || 0), -Math.sin(this.cameraYaw || 0));
      } else if (Math.hypot(mv.x, mv.y) > 0.1) {
        this.facingAngle = Math.atan2(mv.y, mv.x);
      }

      const mainLv = this.skillLevels.main_up || 1;
      const mainDmgMult = this.getSkillVal("main_up", "valuesByLv", 1.0);
      const fireRateMult = feverRate * bs.atkSpdMult;
      const overdrive = (this.fireHeld ? 1.38 : 1.0) * fireRateMult;
      const szMult = bs.projSizeMult;
      this.flameActive = false;

      if (this.hero.weaponType === "flamethrower") {
        if (nearest || this.fireHeld) {
          this.flameActive = true;
          this.mainCd -= dtSec;
          this.flameSoundCd -= dtSec;
          if (this.flameSoundCd <= 0) { this.flameSoundCd = 0.16; SFX.flame(); }

          const range = (225 + mainLv * 24) * szMult * (this.fireHeld ? 1.18 : 1.0) * (this.weaponEvolved ? 1.18 : 1.0);
          const halfArc = (0.44 + mainLv * 0.04) * Math.min(1.4, 0.88 + szMult * 0.14);
          const dirs = this.weaponEvolved ? [this.facingAngle, this.facingAngle + Math.PI] : [this.facingAngle];

          if (Math.random() < 0.85) {
            for (const dir of dirs) {
              const ang = dir + (Math.random() - 0.5) * halfArc * 1.5;
              const spd = 6.5 + Math.random() * 5.5;
              const jP3 = this.getJuiceCfg();
              const p = this.acquirePooled(this.particles, this._particleFree, jP3.maxParticles);
              p.x = this.px + Math.cos(dir) * 24;
              p.y = this.py - 8 + Math.sin(dir) * 24;
              p.vx = Math.cos(ang) * spd;
              p.vy = Math.sin(ang) * spd;
              p.r = (7 + Math.random() * 9) * Math.min(1.5, szMult);
              p.color = this.weaponEvolved ? (Math.random() < 0.45 ? "#fde047" : "#c084fc") : (Math.random() < 0.35 ? "#fef08a" : "#4ade80");
              p.life = 0.72;
              p.isFlame = true;
            }
          }

          if (this.mainCd <= 0) {
            this.mainCd = 0.13 / overdrive;
            const dmg = Math.round(52 * mainDmgMult * (this.fireHeld ? 1.25 : 1.0));
            for (const dir of dirs) {
              for (const e of this.enemies) {
                const dx = e.x - this.px;
                const dy = e.y - this.py;
                const d = Math.hypot(dx, dy);
                if (d <= range + e.radius) {
                  let diff = Math.atan2(dy, dx) - dir;
                  while (diff > Math.PI) diff -= Math.PI * 2;
                  while (diff < -Math.PI) diff += Math.PI * 2;
                  if (Math.abs(diff) <= halfArc) {
                    this.damageEnemy(e, dmg, (dx / Math.max(1, d)) * 4.5, (dy / Math.max(1, d)) * 4.5, false);
                  }
                }
              }
              for (const cr of this.crates) {
                if (cr.hp <= 0) continue;
                const dx = cr.x - this.px;
                const dy = cr.y - this.py;
                const d = Math.hypot(dx, dy);
                if (d <= range + cr.radius) {
                  let diff = Math.atan2(dy, dx) - dir;
                  while (diff > Math.PI) diff -= Math.PI * 2;
                  while (diff < -Math.PI) diff += Math.PI * 2;
                  if (Math.abs(diff) <= halfArc) this.damageCrate(cr, dmg);
                }
              }
            }
          }
        }
      } else {
        this.mainCd -= dtSec;
        if (this.mainCd <= 0 && (nearest || this.fireHeld)) {
          if (this.hero.weaponType === "shotgun") {
            this.mainCd = 0.46 / overdrive;
            SFX.shoot();
            const pellets = (this.weaponEvolved ? 10 : 4 + Math.min(3, mainLv)) + bs.extraProj;
            const dmg = Math.round(62 * mainDmgMult);
            for (let i = 0; i < pellets; i += 1) {
              const a = this.weaponEvolved
                ? this.facingAngle + (Math.PI * 2 * i) / pellets
                : this.facingAngle + ((i / Math.max(1, pellets - 1)) - 0.5) * 0.72;
              this.bullets.push({ kind: "ice", x: this.px, y: this.py - 8, vx: Math.cos(a) * 12.5, vy: Math.sin(a) * 12.5, r: 8 * szMult, dmg, chill: true, pierce: bs.extraPierce, life: 0.72 });
            }
          } else if (this.hero.weaponType === "lightning") {
            this.mainCd = 0.54 / overdrive;
            SFX.shoot();
            const dmg = Math.round(108 * mainDmgMult);
            const maxT = (this.weaponEvolved ? 8 : 2 + mainLv) + bs.extraProj;
            const targets = [...this.enemies]
              .sort((a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py))
              .slice(0, maxT);
            targets.forEach((t) => {
              if (Math.hypot(t.x - this.px, t.y - this.py) < (this.weaponEvolved ? 460 : 360) * Math.min(1.4, szMult)) {
                this.damageEnemy(t, dmg, 0, 0, false);
                this.lightningArcs.push({ x1: this.px, y1: this.py - 16, x2: t.x, y2: t.y - 12, life: 0.24 });
              }
            });
          } else {
            this.mainCd = 0.65 / overdrive;
            SFX.shoot();
            const dmg = Math.round(150 * mainDmgMult);
            const count = (this.weaponEvolved ? 2 : 1) + Math.min(3, Math.floor(bs.extraProj / 2) + (bs.extraProj > 0 ? 1 : 0));
            for (let k = 0; k < count; k += 1) {
              const off = count === 1 ? 0 : ((k / (count - 1)) - 0.5) * 0.28;
              const a = this.facingAngle + off;
              this.bullets.push({
                kind: "donut", x: this.px, y: this.py - 8,
                vx: Math.cos(a) * 10.8, vy: Math.sin(a) * 10.8,
                r: (this.weaponEvolved ? 17 : 14) * szMult, dmg, splash: (120 + mainLv * 14) * szMult, life: 1.15,
              });
            }
          }
        }
      }

      // 4) 보조 무기 5종 — 획득한 무기는 쿨타임 충전 후 아래 무기 버튼을 눌러 직접 발사! (orbit은 상시 회전 + 버튼 탭 시 광폭 버스트!)
      const scatterLv = this.skillLevels.scatter || 0;
      if (scatterLv > 0 && this.scatterCd > 0) {
        this.scatterCd = Math.max(0, this.scatterCd - dtSec * fireRateMult);
      }

      const orbState = this.getOrbitState();
      if (orbState.active) {
        if (this.orbitBurstCd > 0) this.orbitBurstCd = Math.max(0, this.orbitBurstCd - dtSec * fireRateMult);
        if (this.orbitBurstTimer > 0) this.orbitBurstTimer = Math.max(0, this.orbitBurstTimer - dtSec);
        const evoVor = orbState.evo;
        this.orbitAngle += orbState.rotSpeed * fireRateMult * dtSec;
        for (let i = 0; i < orbState.count; i += 1) {
          const a = this.orbitAngle + (Math.PI * 2 * i) / orbState.count;
          const ox = this.px + Math.cos(a) * orbState.radius;
          const oy = this.py - 8 + Math.sin(a) * orbState.radius;
          for (const e of this.enemies) {
            if (e.hp > 0 && e.hitCd <= 0 && Math.hypot(e.x - ox, e.y - oy) < e.radius + orbState.hitRadius) {
              e.hitCd = orbState.hitCd;
              this.damageEnemy(e, orbState.damage, (e.x - ox) * 0.35, (e.y - oy) * 0.35, false);
              this.spawnHitSparks(ox, oy, a + Math.PI * 0.5, 3, orbState.colors.core, 11.5);
              if (evoVor) {
                const chainT = this.enemies.find((o) => o !== e && o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < evoVor.effect.chainRange);
                if (chainT) {
                  this.damageEnemy(chainT, evoVor.effect.chainDmg, 0, 0, false, true);
                  this.lightningArcs.push({ x1: e.x, y1: e.y - 10, x2: chainT.x, y2: chainT.y - 10, life: 0.22 });
                }
              }
            }
          }
        }
      }

      const novaLv = this.skillLevels.nova || 0;
      if (novaLv > 0 && this.novaCd > 0) {
        this.novaCd = Math.max(0, this.novaCd - dtSec * fireRateMult);
      }

      const iceLv = this.skillLevels.ice_ring || 0;
      if (iceLv > 0 && this.iceRingCd > 0) {
        this.iceRingCd = Math.max(0, this.iceRingCd - dtSec * fireRateMult);
      }

      const missileLv = this.skillLevels.missile || 0;
      if (missileLv > 0 && this.missileCd > 0) {
        this.missileCd = Math.max(0, this.missileCd - dtSec * fireRateMult);
      }

      // 5) 웨이브 적 스폰 + 🎬 Phase B 시간 경과 난이도 + 🎚️ 선택 난이도 배율 + 📈 꼬룡이 레벨 연동!
      const wCfg = CFG.waves[this.waveIdx] || CFG.waves[0];
      const arcCfgNow = this.getArcConfig();
      const arcDiff = this.getArcDifficulty();
      const diffCfgS = this.getDifficultyConfig();
      const lvScale = this.getLevelScaling();
      const stTrait = (this.getStageConfig().mobTrait) || {};
      const maxEnMult = Math.max(0.25, Number(diffCfgS.maxEnemiesMult) || 1.0);
      const spawnSpdMult = Math.max(0.25, Number(diffCfgS.spawnSpeedMult) || 1.0);
      const capWithDiff = Math.max(8, Math.round(arcDiff.maxAliveCap * maxEnMult));
      const maxAliveNow = Math.min(capWithDiff, Math.max(6, Math.round((wCfg.maxAlive + arcDiff.maxAliveBonus) * maxEnMult)));
      const minSpawnIv = Math.max(0.32, (Number(arcCfgNow.minSpawnIntervalSec) || 0.50) / spawnSpdMult);
      this.spawnTimer -= dtSec;
      if (this.spawnTimer <= 0 && this.enemies.length < maxAliveNow) {
        this.spawnTimer = Math.max(minSpawnIv, (wCfg.spawnInterval * arcDiff.spawnIntervalMult) / spawnSpdMult);
        const dashP = Math.min(0.36, wCfg.dashChance + (stTrait.dashBonus || 0) + lvScale.specialBonus * 0.45);
        const sniperP = Math.min(0.32, wCfg.sniperChance + (stTrait.sniperBonus || 0) + lvScale.specialBonus * 0.35);
        const r = Math.random();
        const kind = r < dashP ? "dash" : r < dashP + sniperP ? "sniper" : "normal";
        this.spawnWaveEnemy(kind);
      }

      // 6) 플레이어 탄환 이동 & 건물·보급상자·적 충돌
      for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
        const b = this.bullets[i];
        b.life -= dtSec;
        b.x += b.vx * dt60;
        b.y += b.vy * dt60;

        let hit = false;
        if (this.isPointBlocked(b.x, b.y, b.r * 0.5)) {
          this.spawnBurst(b.x, b.y, "#e2e8f0", 7);
          if (b.splash) {
            SFX.boom();
            for (const other of this.enemies) {
              if (other.hp > 0 && Math.hypot(other.x - b.x, other.y - b.y) <= b.splash + other.radius) {
                this.damageEnemy(other, b.dmg, 0, 0, false);
              }
            }
          }
          hit = true;
        }
        if (!hit) {
          for (const cr of this.crates) {
            if (cr.hp > 0 && Math.hypot(cr.x - b.x, cr.y - b.y) < cr.radius + b.r) {
              this.damageCrate(cr, b.dmg);
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const e of this.enemies) {
            if (e.hp > 0 && (!b.hitSet || !b.hitSet.has(e)) && Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.r) {
              if (b.splash) {
                SFX.boom();
                this.spawnBurst(b.x, b.y, "#f472b6", 18);
                for (const other of this.enemies) {
                  if (other.hp > 0 && Math.hypot(other.x - b.x, other.y - b.y) <= b.splash + other.radius) {
                    this.damageEnemy(other, b.dmg, 0, 0, false);
                  }
                }
                // ☢️ 슈퍼 메가 핵로켓 진화: config 기반 2차 분열 폭탄 투하!
                if (b.clusterCount && b.clusterCount > 0) {
                  const cnt = b.clusterCount;
                  const ratio = b.clusterDmgRatio || 0.55;
                  const cSplash = b.clusterSplash || 82;
                  for (let k = 0; k < cnt; k += 1) {
                    const ca = (Math.PI * 2 * k) / cnt + 0.4;
                    this.bullets.push({
                      kind: "donut",
                      x: b.x + Math.cos(ca) * 16,
                      y: b.y + Math.sin(ca) * 16,
                      vx: Math.cos(ca) * 7.5,
                      vy: Math.sin(ca) * 7.5,
                      r: 9,
                      dmg: Math.round(b.dmg * ratio),
                      splash: cSplash,
                      life: 0.38,
                    });
                  }
                }
                hit = true;
              } else {
                this.damageEnemy(e, b.dmg, b.vx * 0.4, b.vy * 0.4, !!b.chill);
                // 🦇 박쥐 흡혈 펫: 명중 시 플레이어 체력 소량 회복 (라이프스틸!)
                if (b.healOnHit && b.healOnHit > 0 && this.hp > 0 && this.hp < this.maxHp) {
                  const beforeHp = this.hp;
                  this.hp = Math.min(this.maxHp, this.hp + b.healOnHit);
                  const healed = Math.round(this.hp - beforeHp);
                  if (healed > 0) {
                    if (b.petRef) b.petRef.totalHealed = (b.petRef.totalHealed || 0) + healed;
                    this.spawnHitSparks(this.px, this.py - 18, -Math.PI * 0.5, 2, "#86efac", 7.5);
                    this.pushFloatText(this.px + (Math.random() - 0.5) * 18, this.py - 46, `+${healed}`, "#86efac", { life: 0.65 });
                  }
                }
                if (b.pierce && b.pierce > 0) {
                  b.pierce -= 1;
                  if (!b.hitSet) b.hitSet = new Set();
                  b.hitSet.add(e);
                } else {
                  hit = true;
                }
              }
              if (hit) break;
            }
          }
        }
        if (hit || b.life <= 0) this.bullets.splice(i, 1);
      }

      // 7) 적 원거리 투사체 (눈덩이 / 보스 아이스 스파이크 — 오두막·울타리 뒤로 숨으면 막힘!!)
      for (let i = this.enemyBullets.length - 1; i >= 0; i -= 1) {
        const eb = this.enemyBullets[i];
        eb.life -= dtSec;
        eb.x += eb.vx * dt60;
        eb.y += eb.vy * dt60;
        let hit = false;
        if (this.isPointBlocked(eb.x, eb.y, eb.r * 0.5)) {
          this.spawnBurst(eb.x, eb.y, "#bae6fd", 6);
          hit = true;
        } else if (Math.hypot(eb.x - this.px, eb.y - this.py) < eb.r + 20) {
          this.damagePlayer(eb.dmg, "❄️", eb.x, eb.y, { kind: "sniper" });
          hit = true;
        }
        if (hit || eb.life <= 0) this.enemyBullets.splice(i, 1);
      }

      // 8) 보스 광역 충격파 경고 링 업데이트
      for (let i = this.telegraphs.length - 1; i >= 0; i -= 1) {
        const tg = this.telegraphs[i];
        tg.timer -= dtSec;
        if (tg.timer <= 0) {
          SFX.boom();
          this.triggerShake(0.28, 1.35, null, null, true);
          this.spawnBurst(tg.x, tg.y, "#38bdf8", 28);
          if (Math.hypot(this.px - tg.x, this.py - tg.y) <= tg.r) {
            this.damagePlayer(tg.dmg, "❄️ 충격파!", tg.x, tg.y, { isBoss: true });
          }
          this.telegraphs.splice(i, 1);
        }
      }

      for (let i = this.crates.length - 1; i >= 0; i -= 1) {
        if (this.crates[i].hp <= 0) { this.crates.splice(i, 1); continue; }
        if (this.crates[i].hurtFlash > 0) this.crates[i].hurtFlash -= dtSec;
      }

      // 9) 적 AI (일반 / 돌진 오리 / 저격 오리 / 황금 오리 / 프로스트 예티 보스 2패턴!)
      for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
        const e = this.enemies[i];
        if (e.hp <= 0) { this.enemies.splice(i, 1); continue; }
        if (e.hitCd > 0) e.hitCd -= dtSec;
        if (e.hurtFlash > 0) e.hurtFlash -= dtSec;
        if (e.hitSquash > 0) e.hitSquash = Math.max(0, e.hitSquash - dtSec * 6.8);
        if (e.slowTimer > 0) e.slowTimer -= dtSec;
        // 3) 물리 넉백 속도 적분 & 부드러운 감쇠!
        if (Math.abs(e.knockVx || 0) > 1.5 || Math.abs(e.knockVy || 0) > 1.5) {
          const decayR = Number((CFG.juice && CFG.juice.knockback && CFG.juice.knockback.decayRate)) || 13.5;
          const nextKx = e.x + (e.knockVx || 0) * dtSec;
          const nextKy = e.y + (e.knockVy || 0) * dtSec;
          if (!this.isPointBlocked(nextKx, nextKy, Math.max(12, e.radius * 0.6))) {
            e.x = Math.max(60, Math.min(WORLD_W - 60, nextKx));
            e.y = Math.max(60, Math.min(WORLD_H - 60, nextKy));
          }
          const damp = Math.exp(-decayR * dtSec);
          e.knockVx = (e.knockVx || 0) * damp;
          e.knockVy = (e.knockVy || 0) * damp;
        } else {
          e.knockVx = 0;
          e.knockVy = 0;
        }
        e.wobble += dtSec * (e.isBoss ? 6 : 9.5);

        const dx = this.px - e.x;
        const dy = this.py - e.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const spd = e.speed * (e.slowTimer > 0 ? 0.5 : 1.0);
        if (e.alertFlash > 0) e.alertFlash = Math.max(0, e.alertFlash - dtSec);

        // 🗺️ 구역 어그로 AI (기본 OFF = 다 몰리는 뱀서 카이팅 유지! enemyAggro.enabled=true 시에만 구역 순찰 활성화)
        const aggCfg = (CFG && CFG.enemyAggro) || {};
        if (aggCfg.enabled === true && e.kind !== "gold") {
          const aggroR = (e.isBoss || e.isMiniBoss)
            ? (Number(aggCfg.bossAggroRadiusPx) || 760)
            : (Number(aggCfg.aggroRadiusPx) || 390);
          const deaggroR = (e.isBoss || e.isMiniBoss)
            ? aggroR * 1.45
            : (Number(aggCfg.deaggroRadiusPx) || 640);
          if (typeof e.homeX !== "number") { e.homeX = e.x; e.homeY = e.y; }

          if (!e.alerted) {
            if (dist <= aggroR) {
              e.alerted = true;
              e.alertFlash = 0.9;
              this.pushFloatText(e.x, e.y - 36, "❗", "#fde047", { life: 0.65, big: true });
            } else {
              // 자기 구역(homeX, homeY) 주변을 여유롭게 순찰·배회! (플레이어 쪽으로 우르르 안 몰림!)
              const patR = Math.max(40, Number(aggCfg.patrolRadiusPx) || 115);
              const patSpd = spd * (Number(aggCfg.patrolSpeedMult) || 0.42);
              const retSpd = spd * (Number(aggCfg.returnSpeedMult) || 0.72);
              const hdx = e.homeX - e.x;
              const hdy = e.homeY - e.y;
              const hdist = Math.hypot(hdx, hdy);
              if (hdist > patR) {
                e.x += (hdx / hdist) * retSpd * dt60;
                e.y += (hdy / hdist) * retSpd * dt60;
              } else {
                e.patrolTimer = (e.patrolTimer || 0) - dtSec;
                if (e.patrolTimer <= 0) {
                  e.patrolTimer = 1.4 + Math.random() * 2.2;
                  e.patrolAngle = Math.random() * Math.PI * 2;
                }
                const pa = e.patrolAngle || 0;
                e.x += Math.cos(pa) * patSpd * dt60;
                e.y += Math.sin(pa) * patSpd * dt60;
              }
              this.resolveCircleVsColliders(e, e.radius, true);
              continue;
            }
          } else if (!e.isBoss && !e.isMiniBoss && dist > deaggroR) {
            // 플레이어가 충분히 멀어지면 추적 해제 → 자기 구역으로 복귀!
            e.alerted = false;
            e.aiState = "chase";
            continue;
          }
        }

        if (e.kind === "dash") {
          e.aiTimer -= dtSec;
          if (e.aiState === "chase") {
            e.x += (dx / dist) * spd * dt60;
            e.y += (dy / dist) * spd * dt60;
            if (dist < 240 && e.aiTimer <= 0) {
              e.aiState = "windup";
              e.aiTimer = 0.62;
              e.chargeDir = { x: dx / dist, y: dy / dist };
              SFX.dashWarn();
            }
          } else if (e.aiState === "windup") {
            if (e.aiTimer <= 0) {
              e.aiState = "charge";
              e.aiTimer = 0.42;
            }
          } else if (e.aiState === "charge") {
            e.x += e.chargeDir.x * 8.2 * dt60;
            e.y += e.chargeDir.y * 8.2 * dt60;
            if (e.aiTimer <= 0) {
              e.aiState = "chase";
              e.aiTimer = 2.4;
            }
          }
        } else if (e.kind === "sniper") {
          e.aiTimer -= dtSec;
          if (dist > 260) {
            e.x += (dx / dist) * spd * dt60;
            e.y += (dy / dist) * spd * dt60;
          } else if (dist < 165) {
            e.x -= (dx / dist) * spd * 0.7 * dt60;
            e.y -= (dy / dist) * spd * 0.7 * dt60;
          }
          if (e.aiTimer <= 0 && dist < 380) {
            e.aiTimer = 2.2;
            SFX.snowball();
            this.enemyBullets.push({
              x: e.x, y: e.y - 10,
              vx: (dx / dist) * 5.2, vy: (dy / dist) * 5.2,
              r: 9, dmg: e.damage, color: "#38bdf8", life: 2.2,
            });
          }
        } else if (e.kind === "gold") {
          // 황금 오리는 살짝 비스듬히 도망치듯 이동!
          const perpX = -dy / dist;
          const perpY = dx / dist;
          const dirX = dist < 240 ? (-dx / dist * 0.7 + perpX * 0.7) : (dx / dist * 0.4 + perpX * 0.8);
          const dirY = dist < 240 ? (-dy / dist * 0.7 + perpY * 0.7) : (dy / dist * 0.4 + perpY * 0.8);
          e.x += dirX * spd * dt60;
          e.y += dirY * spd * dt60;
        } else if (e.isMiniBoss) {
          // 🛡️ Phase B 주기적 미니보스 AI: 추격 + 5방향 보라 탄막 + 돌진 경고!
          e.x += (dx / dist) * spd * dt60;
          e.y += (dy / dist) * spd * dt60;
          e.aiTimer -= dtSec;
          if (e.aiTimer <= 0) {
            e.aiTimer = 2.9;
            e.bossPattern = (e.bossPattern + 1) % 2;
            if (e.bossPattern === 0) {
              SFX.snowball();
              const baseA = Math.atan2(dy, dx);
              for (let k = -2; k <= 2; k += 1) {
                const a = baseA + k * 0.26;
                this.enemyBullets.push({
                  x: e.x, y: e.y - 12,
                  vx: Math.cos(a) * 5.3, vy: Math.sin(a) * 5.3,
                  r: 10, dmg: Math.round(e.damage * 0.8), color: "#e879f9", life: 2.3,
                });
              }
            } else {
              SFX.dashWarn();
              this.telegraphs.push({ x: this.px, y: this.py, r: 84, timer: 1.0, maxTimer: 1.0, dmg: Math.round(e.damage * 1.1) });
            }
          }
        } else if (e.isBoss) {
          // 👑 명소별 진짜 다른 보스 시그니처 AI! (물소 돌진 / 크라켄 촉수 휘두르기 / 드래곤 브레스 등 8종 고유 패턴!)
          const arch = e.bossArchetype || "yeti_avalanche";
          const bDmg = Math.max(80, Math.round(e.damage * 0.72));

          // 진행 중인 특수 상태 처리 (돌진 / 브레스 스위핑 / 촉수 휩쓸기 / 사자 점프)
          if (e.aiState === "windup") {
            e.bossSubTimer -= dtSec;
            if (e.bossSubTimer <= 0) {
              e.aiState = "charge";
              e.bossSubTimer = (arch === "metro_rush") ? 0.68 : 0.48;
              e.bossTickCd = 0;
              SFX.dash();
              this.spawnBurst(e.x, e.y, "#f97316", 14);
            }
          } else if (e.aiState === "charge") {
            const cSpd = (arch === "metro_rush") ? 11.4 : 9.4;
            e.x += e.chargeDir.x * cSpd * dt60;
            e.y += e.chargeDir.y * cSpd * dt60;
            e.bossSubTimer -= dtSec;
            e.bossTickCd -= dtSec;
            if (e.bossTickCd <= 0) {
              e.bossTickCd = 0.14;
              this.spawnBurst(e.x, e.y, arch === "metro_rush" ? "#38bdf8" : "#fde047", 4);
              if (arch === "metro_rush") {
                const perp = Math.atan2(e.chargeDir.y, e.chargeDir.x) + Math.PI * 0.5;
                this.enemyBullets.push({ x: e.x, y: e.y - 10, vx: Math.cos(perp) * 3.6, vy: Math.sin(perp) * 3.6, r: 9, dmg: bDmg, color: "#38bdf8", life: 1.5 });
                this.enemyBullets.push({ x: e.x, y: e.y - 10, vx: -Math.cos(perp) * 3.6, vy: -Math.sin(perp) * 3.6, r: 9, dmg: bDmg, color: "#38bdf8", life: 1.5 });
              }
            }
            if (e.bossSubTimer <= 0) {
              if ((e.bossChargesLeft || 0) > 1) {
                e.bossChargesLeft -= 1;
                e.aiState = "windup";
                e.bossSubTimer = 0.45;
                e.chargeDir = { x: dx / dist, y: dy / dist };
                SFX.dashWarn();
                this.telegraphs.push({ x: this.px, y: this.py, r: 66, timer: 0.45, maxTimer: 0.45, dmg: Math.round(bDmg * 0.8) });
              } else {
                e.aiState = "chase";
                e.aiTimer = 2.4;
              }
            }
          } else if (e.aiState === "breath") {
            // 🐉 사이공 꼬마 황금 드래곤: 1.35초간 좌→우로 천천히 쓸어가는 별빛 네온 브레스!!
            e.bossSubTimer -= dtSec;
            e.bossTickCd -= dtSec;
            const prog = 1 - Math.max(0, e.bossSubTimer / 1.35);
            const sweepA = e.bossBaseAngle + (prog - 0.5) * 1.45;
            if (e.bossTickCd <= 0) {
              e.bossTickCd = 0.085;
              SFX.flame();
              for (let k = -1; k <= 1; k += 1) {
                const a = sweepA + k * 0.07;
                this.enemyBullets.push({
                  x: e.x + Math.cos(a) * 36, y: e.y - 14 + Math.sin(a) * 36,
                  vx: Math.cos(a) * 7.6, vy: Math.sin(a) * 7.6,
                  r: 11, dmg: bDmg, color: k === 0 ? "#fde047" : "#67e8f9", life: 1.4,
                });
              }
              this.spawnBurst(e.x + Math.cos(sweepA) * 44, e.y + Math.sin(sweepA) * 44, "#fde047", 4);
            }
            if (e.bossSubTimer <= 0) {
              e.aiState = "chase";
              e.aiTimer = 2.6;
            }
          } else if (e.aiState === "whip") {
            // 🐙 냐짱 베이비 크라켄: 120° 광역 촉수 휘두르기 채찍 파동!!
            e.bossSubTimer -= dtSec;
            e.bossTickCd -= dtSec;
            const prog = 1 - Math.max(0, e.bossSubTimer / 0.85);
            const whipA = e.bossBaseAngle + (prog - 0.5) * 2.15;
            if (e.bossTickCd <= 0) {
              e.bossTickCd = 0.09;
              SFX.snowball();
              for (let seg = 1; seg <= 3; seg += 1) {
                const spdB = 4.2 + seg * 1.5;
                this.enemyBullets.push({
                  x: e.x + Math.cos(whipA) * (28 * seg), y: e.y - 12 + Math.sin(whipA) * (28 * seg),
                  vx: Math.cos(whipA) * spdB, vy: Math.sin(whipA) * spdB,
                  r: 12 - seg, dmg: bDmg, color: seg === 1 ? "#f472b6" : "#a855f7", life: 1.15,
                });
              }
            }
            if (e.bossSubTimer <= 0) {
              e.aiState = "chase";
              e.aiTimer = 2.5;
            }
          } else {
            // 기본 추격 + 고유 시그니처 패턴 발동!
            e.x += (dx / dist) * spd * dt60;
            e.y += (dy / dist) * spd * dt60;
            e.aiTimer -= dtSec;
            if (e.aiTimer <= 0) {
              e.bossPattern = (e.bossPattern + 1) % 2;
              const aimA = Math.atan2(dy, dx);

              if (arch === "buffalo_charge") {
                if (e.bossPattern === 0) {
                  e.aiState = "windup";
                  e.bossSubTimer = 0.58;
                  e.bossChargesLeft = 3;
                  e.chargeDir = { x: dx / dist, y: dy / dist };
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🐃 물소 3연속 돌진!!", color: "#fde047", life: 1.4, big: true });
                  this.telegraphs.push({ x: this.px, y: this.py, r: 72, timer: 0.58, maxTimer: 0.58, dmg: bDmg });
                } else {
                  e.aiTimer = 2.7;
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🪨 계단논 바위 낙하!", color: "#fb923c", life: 1.3, big: true });
                  for (let k = 0; k < 3; k += 1) {
                    const a = (Math.PI * 2 * k) / 3 + Math.random() * 0.5;
                    const md = k === 0 ? 12 : 95 + Math.random() * 45;
                    this.telegraphs.push({ x: this.px + Math.cos(a) * md, y: this.py + Math.sin(a) * md, r: 82, timer: 1.0 + k * 0.16, maxTimer: 1.0 + k * 0.16, dmg: bDmg });
                  }
                }
              } else if (arch === "kraken_whip") {
                if (e.bossPattern === 0) {
                  e.aiState = "whip";
                  e.bossSubTimer = 0.85;
                  e.bossTickCd = 0;
                  e.bossBaseAngle = aimA;
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🐙 크라켄 촉수 휘두르기!!", color: "#f472b6", life: 1.4, big: true });
                } else {
                  e.aiTimer = 2.7;
                  SFX.snowball();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🫧 산호 거품 소용돌이!", color: "#67e8f9", life: 1.3, big: true });
                  for (let k = 0; k < 12; k += 1) {
                    const a = (Math.PI * 2 * k) / 12 + this.elapsed;
                    this.enemyBullets.push({ x: e.x, y: e.y - 14, vx: Math.cos(a) * 5.0, vy: Math.sin(a) * 5.0, r: 11, dmg: bDmg, color: k % 2 ? "#67e8f9" : "#f472b6", life: 2.5 });
                  }
                }
              } else if (arch === "dragon_breath") {
                if (e.bossPattern === 0) {
                  e.aiState = "breath";
                  e.bossSubTimer = 1.35;
                  e.bossTickCd = 0;
                  e.bossBaseAngle = aimA;
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🐉 황금 별빛 브레스!!", color: "#fde047", life: 1.5, big: true });
                } else {
                  e.aiTimer = 2.6;
                  SFX.snowball();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "⭐ 사이공 네온 별탄막!", color: "#67e8f9", life: 1.3, big: true });
                  for (let k = 0; k < 10; k += 1) {
                    const a = aimA + (Math.PI * 2 * k) / 10;
                    this.enemyBullets.push({ x: e.x, y: e.y - 16, vx: Math.cos(a) * 5.8, vy: Math.sin(a) * 5.8, r: 10, dmg: bDmg, color: k % 2 ? "#fde047" : "#f472b6", life: 2.4 });
                  }
                }
              } else if (arch === "metro_rush") {
                if (e.bossPattern === 0) {
                  e.aiState = "windup";
                  e.bossSubTimer = 0.55;
                  e.bossChargesLeft = 2;
                  e.chargeDir = { x: dx / dist, y: dy / dist };
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🚆 메트로 초고속 돌진!!", color: "#38bdf8", life: 1.4, big: true });
                  this.telegraphs.push({ x: this.px, y: this.py, r: 78, timer: 0.55, maxTimer: 0.55, dmg: bDmg });
                } else {
                  e.aiTimer = 2.6;
                  SFX.snowball();
                  for (let k = -3; k <= 3; k += 1) {
                    const a = aimA + k * 0.18;
                    this.enemyBullets.push({ x: e.x, y: e.y - 14, vx: Math.cos(a) * 6.0, vy: Math.sin(a) * 6.0, r: 10, dmg: bDmg, color: "#38bdf8", life: 2.2 });
                  }
                }
              } else if (arch === "petal_spiral") {
                e.aiTimer = 2.5;
                if (e.bossPattern === 0) {
                  SFX.snowball();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🌸 꽃잎 이중 회오리!!", color: "#f9a8d4", life: 1.4, big: true });
                  for (let k = 0; k < 14; k += 1) {
                    const a = (Math.PI * 2 * k) / 14 + this.elapsed * 1.2;
                    const s2 = 4.2 + (k % 2) * 1.8;
                    this.enemyBullets.push({ x: e.x, y: e.y - 14, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2, r: 10, dmg: bDmg, color: k % 2 ? "#f472b6" : "#c084fc", life: 2.7 });
                  }
                } else {
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "💐 수국 꽃가루 폭발!", color: "#c084fc", life: 1.3, big: true });
                  this.telegraphs.push({ x: this.px, y: this.py, r: 106, timer: 1.0, maxTimer: 1.0, dmg: bDmg });
                }
              } else if (arch === "pearl_barrage") {
                e.aiTimer = 2.6;
                if (e.bossPattern === 0) {
                  SFX.boom();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🦪 황금 진주 대포알 포격!!", color: "#fde047", life: 1.4, big: true });
                  for (let k = -2; k <= 2; k += 1) {
                    const a = aimA + k * 0.22;
                    this.enemyBullets.push({ x: e.x, y: e.y - 16, vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5, r: 14, dmg: bDmg, color: "#fef08a", life: 2.5 });
                  }
                } else {
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🌅 선셋 파도 링!", color: "#fb923c", life: 1.3, big: true });
                  for (let k = 0; k < 2; k += 1) {
                    this.telegraphs.push({ x: this.px + (k === 0 ? -50 : 50), y: this.py, r: 88, timer: 1.0 + k * 0.25, maxTimer: 1.0 + k * 0.25, dmg: bDmg });
                  }
                }
              } else if (arch === "lion_leap") {
                if (e.bossPattern === 0) {
                  e.aiState = "windup";
                  e.bossSubTimer = 0.5;
                  e.bossChargesLeft = 2;
                  e.chargeDir = { x: dx / dist, y: dy / dist };
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🦁 사자춤 점프 스매시!!", color: "#fde047", life: 1.4, big: true });
                  this.telegraphs.push({ x: this.px, y: this.py, r: 86, timer: 0.5, maxTimer: 0.5, dmg: bDmg });
                } else {
                  e.aiTimer = 2.7;
                  SFX.boom();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🧨 축제 폭죽 탄막!", color: "#f97316", life: 1.3, big: true });
                  for (let k = 0; k < 8; k += 1) {
                    const a = (Math.PI * 2 * k) / 8 + this.elapsed;
                    this.enemyBullets.push({ x: e.x, y: e.y - 14, vx: Math.cos(a) * 5.2, vy: Math.sin(a) * 5.2, r: 10, dmg: bDmg, color: "#facc15", life: 2.3 });
                  }
                }
              } else {
                // ❄️ yeti_avalanche (솜사탕 캔디 예티): 거대 눈덩이 3방향 + 4연속 고드름 낙하!
                e.aiTimer = 2.8;
                if (e.bossPattern === 0) {
                  SFX.snowball();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "❄️ 거대 눈덩이 굴리기!!", color: "#bae6fd", life: 1.4, big: true });
                  for (let k = -1; k <= 1; k += 1) {
                    const a = aimA + k * 0.34;
                    this.enemyBullets.push({ x: e.x, y: e.y - 16, vx: Math.cos(a) * 5.4, vy: Math.sin(a) * 5.4, r: 16, dmg: bDmg, color: "#bae6fd", life: 2.8 });
                  }
                } else {
                  SFX.dashWarn();
                  this.floatTexts.push({ x: e.x, y: e.y - 74, text: "🍬 캔디 고드름 폭격!", color: "#f9a8d4", life: 1.3, big: true });
                  for (let k = 0; k < 4; k += 1) {
                    const ma = (Math.PI * 2 * k) / 4 + Math.random() * 0.5;
                    const md = k === 0 ? 12 : 98 + Math.random() * 48;
                    this.telegraphs.push({ x: this.px + Math.cos(ma) * md, y: this.py + Math.sin(ma) * md, r: 80, timer: 1.05 + k * 0.16, maxTimer: 1.05 + k * 0.16, dmg: bDmg });
                  }
                }
              }
            }
          }
        } else {
          e.x += (dx / dist) * spd * dt60;
          e.y += (dy / dist) * spd * dt60;
        }

        this.resolveCircleVsColliders(e, e.radius, true);

        for (let j = i - 1; j >= Math.max(0, i - 10); j -= 1) {
          const o = this.enemies[j];
          const sdx = e.x - o.x;
          const sdy = e.y - o.y;
          const sd = Math.hypot(sdx, sdy);
          const minD = e.radius + o.radius - 4;
          if (sd > 0.1 && sd < minD) {
            const push = (minD - sd) * 0.25;
            e.x += (sdx / sd) * push;
            e.y += (sdy / sd) * push;
            o.x -= (sdx / sd) * push;
            o.y -= (sdy / sd) * push;
          }
        }

        const postDist = Math.hypot(this.px - e.x, this.py - e.y);
        if (postDist < e.radius + 22 && this.invulnTimer <= 0) {
          const hitLbl = e.isBoss ? "👑" : e.isMiniBoss ? "🛡️" : e.kind === "dash" ? "⚡" : "";
          this.damagePlayer(e.damage, hitLbl, e.x, e.y, { kind: e.kind, isBoss: e.isBoss, isMiniBoss: e.isMiniBoss });
          if (this.mode !== "playing") return;
        }
      }

      // 9.5) 🚨 후방/측면 360° 위험 근접 감지 + 🧭 탐험 미션/탈출 포탈 + 🎬 Phase B 런 Arc(기승전결) 업데이트!
      this.updateProximityDanger(dtSec);
      this.updateMissionsAndPortal(dtSec);
      this.updateRunArc();
      if (this.mode !== "playing") return;

      // 10) 보석 / 구급상자 / 자석 / 황금 보물 상자 흡입
      const ps = this.getPermStats();
      // 10) 보석/황금코인 포물선 분출 → 가속 자석 흡입 & 획득!
      const pickR = CFG.world.pickupRadius + ps.magnetBonus + bs.magnetBonus;
      const gpCfg = (CFG.juice && CFG.juice.gemPop) || {};
      const gGrav = Number(gpCfg.gravity) || 22.0;
      const magAcc = Number(gpCfg.magnetAccel) || 18.5;
      for (let i = this.gems.length - 1; i >= 0; i -= 1) {
        const g = this.gems[i];
        // 5) 처치 시 사방으로 톡! 튀어나와 1회 통 바운스!
        if ((g.popTimer || 0) > 0) {
          g.popTimer = Math.max(0, g.popTimer - dtSec);
          g.x = Math.max(40, Math.min(WORLD_W - 40, g.x + (g.vx || 0) * dt60));
          g.y = Math.max(40, Math.min(WORLD_H - 40, g.y + (g.vy || 0) * dt60));
          g.vx = (g.vx || 0) * 0.9;
          g.vy = (g.vy || 0) * 0.9;
          g.vz = (g.vz || 0) - gGrav * dtSec;
          g.z = (g.z || 0) + (g.vz || 0) * dt60 * 0.45;
          if (g.z < 0) {
            g.z = 0;
            g.vz = Math.abs(g.vz || 0) * 0.42;
          }
          continue;
        }
        if ((g.z || 0) > 0) {
          g.z = Math.max(0, g.z - 28 * dtSec);
        }
        const dx = this.px - g.x;
        const dy = this.py - g.y;
        const d = Math.hypot(dx, dy);
        const coinRange = g.kind === "coin" ? pickR * 1.28 : pickR;
        if (d < coinRange || g.magnetPull) {
          g.magnetSpeed = Math.min(22, (g.magnetSpeed || (g.magnetPull ? 12 : 8.5)) + magAcc * dtSec);
          g.x += (dx / Math.max(1, d)) * g.magnetSpeed * dt60;
          g.y += (dy / Math.max(1, d)) * g.magnetSpeed * dt60;
        }
        if (d < 34) {
          if (g.kind === "coin") {
            this.runGold += g.val;
            this.recordTutorialGem();
            SFX.gem();
          } else if (g.kind === "exp") {
            SFX.gem();
            if (this.hasRelic("gold_vamp")) {
              this.hp = Math.min(this.maxHp, this.hp + 26);
              this.addFever(1.8);
            }
            this.grantExp(g.val);
          } else if (g.kind === "medkit") {
            const healAmt = g.val;
            this.hp = Math.min(this.maxHp, this.hp + healAmt);
            if (this.hasRelic("gold_vamp")) this.addFever(10);
            SFX.heal();
            const foods = this.getStageConfig().foodDrops || [{ icon: "🍜", name: "쌀국수" }];
            const food = foods[Math.floor(Math.random() * foods.length)];
            this.pushFloatText(this.px, this.py - 50, `${food.icon} ${food.name}! +${healAmt}`, "#86efac", { life: 1.15, big: true });
          } else if (g.kind === "magnet") {
            SFX.levelUp();
            this.gems.forEach((x) => { if (x.kind === "exp" || x.kind === "coin") x.magnetPull = true; });
            this.pushFloatText(this.px, this.py - 50, "🧲 전체 보석·코인 흡입!!", "#38bdf8", { life: 1.1, big: true });
          } else if (g.kind === "chest") {
            SFX.chestOpen();
            const goldBonus = Math.round(g.val * ps.goldMult * (this.hasRelic("lucky_jackpot") ? 1.4 : 1.0));
            this.runGold += goldBonus;
            this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35) + (this.hasRelic("gold_vamp") ? 120 : 0));
            this.energy = this.maxEnergy;
            this.addFever(20);
            this.spawnBurst(this.px, this.py, "#facc15", 26);
            this.floatTexts.push({ x: this.px, y: this.py - 56, text: `🎁 보물상자 +${goldBonus}G & 에너지 MAX!`, color: "#fef08a", life: 1.3, big: true });
            if (g.isBossChest) {
              this.gems.splice(i, 1);
              this.openRelicChoices();
              return;
            }
          }
          this.gems.splice(i, 1);
          if (this.mode !== "playing") return;
        }
      }

      // 11) 파티클 / 발자국 / 잔상 / 번개 / 텍스트 감소 (오브젝트 풀 반납으로 GC 부하 0!)
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx * dt60;
        p.y += p.vy * dt60;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= (p.isFlame ? 0.055 : 0.042) * dt60;
        if (p.life <= 0) this.releasePooled(this.particles, this._particleFree, i, 160);
      }
      for (let i = this.footprints.length - 1; i >= 0; i -= 1) {
        this.footprints[i].life -= dtSec * 0.38;
        if (this.footprints[i].life <= 0) this.footprints.splice(i, 1);
      }
      for (let i = this.ghosts.length - 1; i >= 0; i -= 1) {
        this.ghosts[i].life -= dtSec * 3.2;
        if (this.ghosts[i].life <= 0) this.ghosts.splice(i, 1);
      }
      for (let i = this.lightningArcs.length - 1; i >= 0; i -= 1) {
        this.lightningArcs[i].life -= dtSec;
        if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i -= 1) {
        const ft = this.floatTexts[i];
        ft.age = (ft.age || 0) + dtSec;
        if (typeof ft.vy === "number") {
          ft.x += (ft.vx || 0) * dt60;
          ft.y += ft.vy * dt60;
          ft.vy += (ft.gravity || 0) * dtSec;
        } else {
          ft.y -= (ft.age < 0.16 ? 2.1 : 1.05) * dt60;
        }
        ft.life -= dtSec * 1.1;
        if (ft.life <= 0) this.releasePooled(this.floatTexts, this._floatTextFree, i, 64);
      }
      if (this.hitIndicators && this.hitIndicators.length) {
        for (let i = this.hitIndicators.length - 1; i >= 0; i -= 1) {
          this.hitIndicators[i].life -= dtSec;
          if (this.hitIndicators[i].life <= 0) this.hitIndicators.splice(i, 1);
        }
      }
      if (this.bossIntroBanner) {
        this.bossIntroBanner.timer -= dtSec;
        if (this.bossIntroBanner.timer <= 0) this.bossIntroBanner = null;
      }

      this.hudAccum += dtSec;
      if (this.hudAccum >= 0.07) {
        this.hudAccum = 0;
        this.emitHud();
      }

      this.autoSaveCd -= dtSec;
      if (this.autoSaveCd <= 0) {
        this.autoSaveCd = 10.0;
        this.saveCurrentRun(false);
      }
    }

    updateProximityDanger(dtSec) {
      const yaw = this.is3DMode() ? (this.cameraYaw || 0) : 0;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const threats = [];
      const edges = { top: 0, bottom: 0, left: 0, right: 0 };
      let maxUrgency = 0;
      let rearThreat = false;

      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const dx = e.x - this.px;
        const dy = e.y - this.py;
        const dist = Math.hypot(dx, dy);
        if (dist > 410) continue;

        // 카메라 화면 기준 상대 방향 (rx: 좌-/우+, ry: 앞-/뒤+)
        const rx = dx * cosY - dy * sinY;
        const ry = dx * sinY + dy * cosY;
        const screenAng = Math.atan2(ry, rx);
        const isBehind = ry > 28;
        const isDashing = e.kind === "dash" && (e.aiState === "windup" || e.aiState === "charge");

        // 가까울수록 급상승 + 뒤/측면 기습·보스·돌진 적 가중치! (58° 뱀서뷰 광역 시야에서도 확실한 긴박감!)
        const baseU = Math.max(0, 1 - Math.max(0, dist - (e.radius + 24)) / 360);
        const mult = (isBehind ? 1.38 : 1.0) * (e.isBoss || isDashing ? 1.4 : 1.0);
        const urgency = Math.min(1, baseU * mult);

        if (dist < 350 || isDashing || (isBehind && dist < 400)) {
          threats.push({
            e,
            dist,
            rx,
            ry,
            screenAng,
            urgency,
            isBehind,
            isDashing,
          });
        }
        if (isBehind && dist < 320) rearThreat = true;
        if (urgency > maxUrgency) maxUrgency = urgency;

        // 화면 가장자리 붉은 위협 글로우 압력 누적 (뒤쪽=하단 가장자리 강조!)
        const edgeU = Math.max(0, 1 - Math.max(0, dist - 30) / 410) * (isBehind ? 1.45 : 1.05);
        if (edgeU > 0.04) {
          const ax = Math.abs(rx);
          const ay = Math.abs(ry);
          if (ry > 14 && ay >= ax * 0.45) edges.bottom = Math.min(1, Math.max(edges.bottom, edgeU * 1.25));
          if (ry < -14 && ay >= ax * 0.45) edges.top = Math.min(1, Math.max(edges.top, edgeU * 0.85));
          if (rx < -14 && ax >= ay * 0.45) edges.left = Math.min(1, Math.max(edges.left, edgeU * 1.1));
          if (rx > 14 && ax >= ay * 0.45) edges.right = Math.min(1, Math.max(edges.right, edgeU * 1.1));
        }
      }

      threats.sort((a, b) => b.urgency - a.urgency);
      this.closeThreats = threats.slice(0, 8);
      this.edgeThreats = edges;
      this.rearDanger = rearThreat;

      const dngCfg = this.getClarityCfg().danger;
      const hpRatio = this.hp / Math.max(1, this.maxHp);
      this.isLowHp = hpRatio <= dngCfg.lowHpThreshold;
      const lowHpBoost = this.isLowHp ? 0.65 : 0;
      const targetDanger = Math.min(1, Math.max(maxUrgency, lowHpBoost));
      this.dangerLevel += (targetDanger - this.dangerLevel) * Math.min(1, dtSec * 8.5);

      if (this.lowHpWarnCd > 0) this.lowHpWarnCd -= dtSec;
      if (this.isLowHp && dngCfg.lowHpSoundEnabled && this.lowHpWarnCd <= 0) {
        if (SFX.dangerPing) SFX.dangerPing(true);
        this.lowHpWarnCd = dngCfg.lowHpSoundIntervalSec || 1.35;
      }

      if (this.dangerPingCd > 0) this.dangerPingCd -= dtSec;
      if (!this.isLowHp && this.dangerLevel > 0.44 && this.dangerPingCd <= 0) {
        const urgent = this.dangerLevel > 0.72 || rearThreat;
        if (SFX.dangerPing) SFX.dangerPing(urgent);
        this.dangerPingCd = Math.max(0.45, 0.85 - this.dangerLevel * 0.40);
      }
    }

    triggerGameOver() {
      if (this.mode === "gameover") return;
      this.mode = "gameover";
      SFX.gameOver();
      const timeInt = Math.floor(this.elapsed);
      const stCfg = this.getStageConfig();
      const killAccountExp = Math.round(this.kills * 4 * (stCfg.rewardMult || 1.0));
      const { isNewBest } = window.SURV_STORAGE.recordResult(this.saveState, this.kills, timeInt, this.level, this.runGold, killAccountExp);
      window.SURV_STORAGE.clearActiveRun(this.saveState);
      if (typeof this.cb.onSaveUpdated === "function") this.cb.onSaveUpdated(this.saveState);
      this.emitHud();
      if (typeof this.cb.onGameOver === "function") {
        this.cb.onGameOver({
          kills: this.kills,
          timeSec: timeInt,
          level: this.level,
          wave: this.waveIdx + 1,
          earnedGold: this.runGold,
          isNewBest,
          saveState: this.saveState,
        });
      }
    }

    render() {
      const ctx = this.ctx;
      const vw = this.vw;
      const vh = this.vh;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      if (this.is3DMode()) {
        this.renderer3d.render(this);
        ctx.clearRect(0, 0, vw, vh);

        // 💥 3D 투영 충격파 링 (타격/크리티컬/수동무기/보스 격파 임팩트!)
        if (this.impactRings && this.impactRings.length) {
          for (const ir of this.impactRings) {
            const pt = this.renderer3d.projectToScreen(ir.x, ir.y, 0.35);
            if (!pt) continue;
            const alpha = Math.max(0, Math.min(1, ir.life / Math.max(0.05, ir.maxLife)));
            const rx = ir.r * 0.85;
            const ry = ir.r * 0.48;
            ctx.save();
            ctx.globalAlpha = alpha * 0.92;
            ctx.strokeStyle = ir.color;
            ctx.lineWidth = Math.max(1.5, ir.lineW * alpha);
            ctx.beginPath();
            ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // ⚡ 3D 투영 방향성 네온 히트 스파크!
        if (this.hitSparks && this.hitSparks.length) {
          ctx.save();
          ctx.lineCap = "round";
          for (const sp of this.hitSparks) {
            const pt = this.renderer3d.projectToScreen(sp.x, sp.y, 1.3);
            if (!pt) continue;
            const alpha = Math.max(0, Math.min(1, sp.life / Math.max(0.05, sp.maxLife)));
            const ang = Math.atan2(sp.vy, sp.vx);
            const ln = sp.len * alpha;
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = sp.color;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
            ctx.lineTo(pt.x - Math.cos(ang) * ln, pt.y - Math.sin(ang) * ln * 0.72);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 3D 공간 좌표 -> 은은하고 깔끔한 2D 데미지/크리티컬 팝업 투영 (config 크기·투명도 연동!)
        const dnCfg3 = (CFG.juice && CFG.juice.damageNumbers) || {};
        const dnScale3 = Number(dnCfg3.scale) || 0.78;
        const normPx3 = Math.round((Number(dnCfg3.normalSizePx) || 11) * dnScale3);
        const critPx3 = Math.round((Number(dnCfg3.critSizePx) || 17) * dnScale3);
        const bounce3 = Number(dnCfg3.popBounceScale) || 1.38;
        for (const ft of this.floatTexts) {
          const pt = this.renderer3d.projectToScreen(ft.x, ft.y, 2.9 + (1 - Math.min(1, ft.life)) * 1.5);
          if (!pt) continue;
          const age = ft.age || 0;
          const popScale = age < 0.14 ? (bounce3 - (age / 0.14) * (bounce3 - 1.0)) : 1.0;
          const baseOp = typeof ft.opacity === "number" ? ft.opacity : (ft.isDamage && !ft.crit ? 0.68 : 0.94);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.scale(popScale, popScale);
          ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.35)) * baseOp;
          ctx.font = ft.crit
            ? `900 ${critPx3}px Pretendard, sans-serif`
            : ft.big
              ? `900 ${Math.round(14.5 * dnScale3)}px Pretendard, sans-serif`
              : `900 ${normPx3}px Pretendard, sans-serif`;
          ctx.textAlign = "center";
          ctx.strokeStyle = ft.stroke || "#0f172a";
          ctx.lineWidth = ft.crit ? 4.4 : 3.2;
          ctx.strokeText(ft.text, 0, 0);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, 0, 0);
          ctx.restore();
        }

        this.renderScreenOverlays(ctx, vw, vh);
        this.renderRadar();
        return;
      }

      const vpCfg = CFG.viewport || {};
      const isCompactLandscape = vw > vh && vh <= (vpCfg.compactLandscapeMaxHeight || 520);
      const viewScale = isCompactLandscape ? (vpCfg.topViewLandscapeScale || 1.04) : 1.0;
      const effW = vw / viewScale;
      const effH = vh / viewScale;
      const shakeCfg2 = (CFG.juice && CFG.juice.screenShake) || {};
      const shEnabled2 = CFG.juice && CFG.juice.enabled !== false && shakeCfg2.enabled !== false;
      const maxShake2 = typeof shakeCfg2.maxShake === "number" ? Math.max(0, shakeCfg2.maxShake) : 0.34;
      let amp2d = (shEnabled2 && this.shakeTimer > 0 && this.shakePower > 0)
        ? Math.min(maxShake2, this.shakePower) * 12
        : 0;
      if (shEnabled2 && shakeCfg2.dangerShakeEnabled === true && (this.dangerLevel || 0) > 0.45) {
        const dInt = typeof shakeCfg2.shakeIntensity === "number" ? shakeCfg2.shakeIntensity : 0.24;
        amp2d = Math.min(maxShake2 * 12, Math.max(amp2d, (this.dangerLevel - 0.45) * 2.4 * dInt));
      }
      const shakeX = amp2d > 0 ? (Math.random() - 0.5) * amp2d : 0;
      const shakeY = amp2d > 0 ? (Math.random() - 0.5) * amp2d : 0;
      const camCfg2 = (CFG && CFG.camera) || {};
      if (camCfg2.preset === "legacy") {
        this.cam2dX = this.px;
        this.cam2dY = this.py;
      } else {
        if (typeof this.cam2dX !== "number") { this.cam2dX = this.px; this.cam2dY = this.py; }
        const damp2 = Math.max(1.2, Math.min(20, Number(camCfg2.damping) || 5.2));
        const a2 = 1 - Math.exp(-damp2 * (1 / 60));
        this.cam2dX += (this.px - this.cam2dX) * a2;
        this.cam2dY += (this.py - this.cam2dY) * a2;
      }
      const camX = this.cam2dX - effW * 0.5 + shakeX;
      const camY = this.cam2dY - effH * 0.5 + shakeY;

      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      if (viewScale !== 1.0) ctx.scale(viewScale, viewScale);
      ctx.translate(-camX, -camY);

      // 1) 지역별 바닥 맵 (Ping-Pong 이음매 0%: 하노이 골드마크시티 광장 / 겨울 눈밭!)
      const arena = this.imgs[`arena_${this.stageId}`] || this.imgs.arena_goldmark || this.imgs.arena_snow;
      if (arena && arena.complete && arena.naturalWidth > 0) {
        const tw = TILE_W;
        const th = TILE_H;
        const colStart = Math.floor(camX / tw) - 1;
        const colEnd = Math.floor((camX + effW) / tw) + 1;
        const rowStart = Math.floor(camY / th) - 1;
        const rowEnd = Math.floor((camY + effH) / th) + 1;
        for (let row = rowStart; row <= rowEnd; row += 1) {
          for (let col = colStart; col <= colEnd; col += 1) {
            const flipX = ((col + 1) & 1) !== 0;
            const flipY = (row & 1) !== 0;
            ctx.save();
            ctx.translate(col * tw + (flipX ? tw : 0), row * th + (flipY ? th : 0));
            ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
            ctx.drawImage(arena, 0, 0, tw + 1, th + 1);
            ctx.restore();
          }
        }
      }

      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 8;
      ctx.strokeRect(40, 40, WORLD_W - 80, WORLD_H - 80);

      // 2) 눈밭 발자국 디테일!
      for (const fp of this.footprints) {
        ctx.fillStyle = `rgba(100, 116, 139, ${fp.life * 0.34})`;
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, 7, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3) 보스 얼음 충격파 빨간 경고 링 + 돌진 오리 경고선!
      for (const tg of this.telegraphs) {
        const prog = 1 - tg.timer / tg.maxTimer;
        ctx.save();
        ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(239, 68, 68, 0.28)";
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.r * prog, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      }
      for (const e of this.enemies) {
        if (e.kind === "dash" && e.aiState === "windup") {
          ctx.save();
          ctx.strokeStyle = "rgba(239, 68, 68, 0.85)";
          ctx.lineWidth = 4;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + e.chargeDir.x * 230, e.y + e.chargeDir.y * 230);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4) 바닥 드롭 아이템 (보석 / 황금 코인 분출 / 구급상자 / 자석 / 황금 보물 상자!)
      for (const g of this.gems) {
        if (g.x < camX - 40 || g.x > camX + effW + 40 || g.y < camY - 40 || g.y > camY + effH + 40) continue;
        const bob = Math.sin(this.elapsed * 7 + g.x * 0.05) * 3 - Math.max(0, g.z || 0) * 1.3;
        ctx.save();
        if (g.kind === "coin") {
          ctx.fillStyle = "rgba(250, 204, 21, 0.36)";
          ctx.beginPath(); ctx.arc(g.x, g.y + bob, 9.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fde047";
          ctx.beginPath(); ctx.arc(g.x, g.y + bob, 6.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#b45309"; ctx.lineWidth = 1.8; ctx.stroke();
        } else if (g.kind === "exp") {
          ctx.fillStyle = "rgba(56,189,248,0.35)";
          ctx.beginPath(); ctx.arc(g.x, g.y + bob, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.moveTo(g.x, g.y - 9 + bob); ctx.lineTo(g.x + 7, g.y + bob);
          ctx.lineTo(g.x, g.y + 9 + bob); ctx.lineTo(g.x - 7, g.y + bob);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6; ctx.stroke();
        } else {
          ctx.fillStyle = g.kind === "chest" ? "#f59e0b" : g.kind === "medkit" ? "#22c55e" : "#3b82f6";
          ctx.beginPath(); ctx.arc(g.x, g.y + bob, g.kind === "chest" ? 18 : 14, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 3; ctx.stroke();
          ctx.font = g.kind === "chest" ? "20px sans-serif" : "15px sans-serif";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(g.kind === "chest" ? "🎁" : g.kind === "medkit" ? "➕" : "🧲", g.x, g.y + bob + 1);
        }
        ctx.restore();
      }

      // 5) 네온 화염방사 플라즈마 (Lv.5 각성 시 보라-황금 쌍방향 인페르노!)
      if (this.flameActive && this.mode === "playing") {
        const mainLv = this.skillLevels.main_up || 1;
        const range = (225 + mainLv * 24) * (this.fireHeld ? 1.18 : 1.0) * (this.weaponEvolved ? 1.18 : 1.0);
        const dirs = this.weaponEvolved ? [this.facingAngle, this.facingAngle + Math.PI] : [this.facingAngle];
        for (const dir of dirs) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.translate(this.px, this.py - 12);
          ctx.rotate(dir);
          for (let step = 1; step <= 7; step += 1) {
            const t = step / 7;
            const dist = 18 + t * (range - 26);
            const sway = Math.sin(this.elapsed * 22 - step * 1.1) * (5 + t * 14);
            const rad = 16 + t * (46 + mainLv * 4);
            const grad = ctx.createRadialGradient(dist, sway, 2, dist, sway, rad);
            if (this.weaponEvolved) {
              grad.addColorStop(0, "rgba(254, 240, 138, 0.9)");
              grad.addColorStop(0.5, "rgba(192, 132, 252, 0.5)");
              grad.addColorStop(1, "rgba(147, 51, 234, 0)");
            } else {
              grad.addColorStop(0, t < 0.45 ? "rgba(254, 249, 195, 0.85)" : "rgba(187, 247, 208, 0.72)");
              grad.addColorStop(0.5, "rgba(74, 222, 128, 0.42)");
              grad.addColorStop(1, "rgba(34, 197, 94, 0)");
            }
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(dist, sway, rad, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }

      // 6) 대시 잔상
      const heroImg = this.imgs[`hero_${this.hero.id}`];
      for (const gh of this.ghosts) {
        if (heroImg && heroImg.complete) {
          ctx.save();
          ctx.globalAlpha = gh.life * 0.45;
          ctx.translate(gh.x, gh.y - 26);
          if (gh.left) ctx.scale(-1, 1);
          ctx.drawImage(heroImg, -36, -36, 72, 72);
          ctx.restore();
        }
      }

      // 7) Y좌표 깊이 정렬 렌더링
      const renderables = [{ kind: "player", y: this.py }];
      for (const cr of this.crates) {
        if (cr.hp > 0 && cr.x >= camX - 60 && cr.x <= camX + vw + 60 && cr.y >= camY - 60 && cr.y <= camY + vh + 60) {
          renderables.push({ kind: "crate", y: cr.y, ref: cr });
        }
      }
      for (const e of this.enemies) {
        if (e.x >= camX - 90 && e.x <= camX + vw + 90 && e.y >= camY - 90 && e.y <= camY + vh + 90) {
          renderables.push({ kind: "enemy", y: e.y, ref: e });
        }
      }
      renderables.sort((a, b) => a.y - b.y);
      for (const item of renderables) {
        if (item.kind === "player") this.drawPlayer(ctx);
        else if (item.kind === "crate") this.drawCrate(ctx, item.ref);
        else this.drawEnemy(ctx, item.ref);
      }

      // 7-B) 2D 적 처치 스쿼시→"팟!" 팝 연출
      if (this.deathPops && this.deathPops.length) {
        const dpCfg2 = (CFG.juice && CFG.juice.deathPop) || {};
        const dpSqX = dpCfg2.squashX || 1.4;
        const dpSqY = dpCfg2.squashY || 0.64;
        for (const dp of this.deathPops) {
          const t = 1 - Math.max(0, dp.life / Math.max(0.04, dp.maxLife));
          const sx = t < 0.5 ? 1 + (dpSqX - 1) * (t / 0.5) : dpSqX + ((t - 0.5) / 0.5) * 0.45;
          const sy = t < 0.5 ? 1 - (1 - dpSqY) * (t / 0.5) : dpSqY + ((t - 0.5) / 0.5) * 0.85;
          const baseSz = dp.isBoss ? 124 : dp.isMiniBoss ? 86 : 56;
          const sprite = dp.isBoss ? (this.imgs[`boss_${this.stageId}`] || this.imgs.boss) : (this.imgs[`mob_${this.stageId}`] || this.imgs.duck);
          ctx.save();
          ctx.translate(dp.x, dp.y - baseSz * 0.32);
          ctx.scale(sx, sy);
          ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (t - 0.55) / 0.45));
          ctx.filter = "brightness(3.2) contrast(0.3)";
          if (sprite && sprite.complete && sprite.naturalWidth > 0) {
            ctx.drawImage(sprite, -baseSz * 0.5, -baseSz * 0.5, baseSz, baseSz);
          } else {
            ctx.fillStyle = "#ffffff";
            ctx.beginPath(); ctx.arc(0, 0, baseSz * 0.36, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }

      // 8) 🐉 4형제 합동 궁극기 지원 형제들!
      if (this.ultTimer > 0) {
        const mates = CFG.heroes.filter((h) => h.id !== this.hero.id);
        mates.forEach((m, idx) => {
          const a = this.ultAngle + (Math.PI * 2 * idx) / mates.length;
          const mx = this.px + Math.cos(a) * 86;
          const my = this.py - 20 + Math.sin(a) * 86;
          const im = this.imgs[`hero_${m.id}`];
          ctx.save();
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.stroke();
          if (im && im.complete) ctx.drawImage(im, mx - 28, my - 28, 56, 56);
          ctx.restore();
        });
      }

      // 8.5) 🐾 장착된 펫(동료) 2D 렌더링 (귀여운 통통 돼지·박쥐·벌 벡터 모델 + 오라 링 + 수집 빔!)
      if (this.activePets && this.activePets.length > 0 && this.mode === "playing") {
        for (const pet of this.activePets) {
          const bob = Math.abs(Math.sin(pet.bobPhase || 0)) * 5;
          const flap = Math.sin((pet.bobPhase || 0) * 1.4) * 5;
          ctx.save();
          if (pet.role === "collector" && pet.targetGem) {
            ctx.strokeStyle = pet.cfg.auraColor || "#f472b6";
            ctx.globalAlpha = 0.55;
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(pet.x, pet.y - 6);
            ctx.lineTo(pet.targetGem.x, pet.targetGem.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
          }
          ctx.strokeStyle = pet.cfg.auraColor || "#f472b6";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(pet.x, pet.y + 9, 16, 7.5, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.translate(pet.x, pet.y - 6 - bob);
          if (pet.faceLeft) ctx.scale(-1, 1);

          if (pet.species === "pig") {
            // 🐷 통통 핑크 아기 돼지
            ctx.fillStyle = "#f9a8d4"; ctx.strokeStyle = "#be185d"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(-9, -9, 4.5, 0, Math.PI * 2); ctx.arc(6, -9, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fbcfe8";
            ctx.beginPath(); ctx.ellipse(10, 2, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#1e293b";
            ctx.beginPath(); ctx.arc(4, -3, 2, 0, Math.PI * 2); ctx.arc(9, 1, 1.1, 0, Math.PI * 2); ctx.arc(12, 1, 1.1, 0, Math.PI * 2); ctx.fill();
          } else if (pet.species === "bat") {
            // 🦇 동글동글 귀여운 보라 아기 박쥐
            ctx.fillStyle = "#9333ea"; ctx.strokeStyle = "#f5d0fe"; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(-12, -2 + flap * 0.6, 9, 5, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(12, -2 - flap * 0.6, 9, 5, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#a855f7";
            ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fde047";
            ctx.beginPath(); ctx.arc(-4, -2, 2.6, 0, Math.PI * 2); ctx.arc(4, -2, 2.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#0f172a";
            ctx.beginPath(); ctx.arc(-3.5, -2, 1.3, 0, Math.PI * 2); ctx.arc(4.5, -2, 1.3, 0, Math.PI * 2); ctx.fill();
          } else {
            // 🐝 통통 노랑-검정 아기 꿀벌
            ctx.fillStyle = "rgba(224, 242, 254, 0.92)";
            ctx.beginPath(); ctx.ellipse(-4, -11 + flap * 0.5, 7, 4.5, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(4, -11 - flap * 0.5, 7, 4.5, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#422006"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(-5, -9, 3.5, 18); ctx.fillRect(1, -9, 3.5, 18);
            ctx.beginPath(); ctx.arc(8, -2, 2, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }

      // 9) 회전 무기(Orbit Weapon — 궤도 + 4날 빛나는 회전 블레이드/글로우/미니꼬룡이 + 잔상 꼬리!) / 탄환 / 번개
      const orbSt2d = this.getOrbitState();
      if (orbSt2d.active && this.mode === "playing") {
        const oc = orbSt2d.colors;
        // 은은한 공전 궤도 (도는 길)
        if (orbSt2d.showTrack) {
          ctx.save();
          ctx.strokeStyle = oc.track;
          ctx.globalAlpha = orbSt2d.burstOn ? Math.min(0.6, orbSt2d.trackOpacity * 1.6) : orbSt2d.trackOpacity;
          ctx.lineWidth = orbSt2d.burstOn ? 3.2 : 2.0;
          ctx.setLineDash([10, 8]);
          ctx.lineDashOffset = -this.orbitAngle * 38;
          ctx.beginPath();
          ctx.arc(this.px, this.py - 8, orbSt2d.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        const sz = 14 * orbSt2d.sizeScale;
        const spin = this.orbitAngle * 4.5;
        for (let i = 0; i < orbSt2d.count; i += 1) {
          const a = this.orbitAngle + (Math.PI * 2 * i) / orbSt2d.count;
          const ox = this.px + Math.cos(a) * orbSt2d.radius;
          const oy = this.py - 8 + Math.sin(a) * orbSt2d.radius;
          ctx.save();
          // 회전 방향 잔상 꼬리 2개
          for (let tr = 1; tr <= 2; tr += 1) {
            const ta = a - tr * 0.16;
            const tx = this.px + Math.cos(ta) * orbSt2d.radius;
            const ty = this.py - 8 + Math.sin(ta) * orbSt2d.radius;
            ctx.globalAlpha = 0.42 - tr * 0.14;
            ctx.fillStyle = oc.glow;
            ctx.beginPath();
            ctx.arc(tx, ty, sz * (0.58 - tr * 0.14), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.translate(ox, oy);
          if (orbSt2d.shape === "guardian_orb") {
            ctx.fillStyle = oc.core;
            ctx.beginPath(); ctx.arc(0, 0, sz * 0.85, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = oc.rim; ctx.lineWidth = 2.8; ctx.stroke();
            ctx.strokeStyle = oc.glow; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 0, sz * 1.25, sz * 0.45, spin, 0, Math.PI * 2); ctx.stroke();
          } else {
            // star_blade (기본) — 4날 빛나는 회전 수호별 블레이드! (XP 보석/코인과 100% 차별화)
            ctx.rotate(spin);
            ctx.fillStyle = oc.core;
            ctx.strokeStyle = oc.rim;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            for (let k = 0; k < 8; k += 1) {
              const r = k % 2 === 0 ? sz * 1.28 : sz * 0.44;
              const ka = (Math.PI * 2 * k) / 8;
              if (k === 0) ctx.moveTo(Math.cos(ka) * r, Math.sin(ka) * r);
              else ctx.lineTo(Math.cos(ka) * r, Math.sin(ka) * r);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = oc.glow;
            ctx.beginPath(); ctx.arc(0, 0, sz * 0.42, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }
      for (const b of this.bullets) {
        ctx.save();
        ctx.fillStyle = b.kind === "ice" ? "#38bdf8" : b.kind === "donut" ? "#f472b6" : b.kind === "pet_vamp" ? "#c084fc" : b.kind === "pet_sting" ? "#fde047" : "#facc15";
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.restore();
      }
      for (const eb of this.enemyBullets) {
        ctx.save();
        ctx.fillStyle = eb.color || "#38bdf8";
        ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.restore();
      }
      for (const arc of this.lightningArcs) {
        ctx.save();
        ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        ctx.lineTo((arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 24, (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 24);
        ctx.lineTo(arc.x2, arc.y2);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.particles) {
        ctx.save();
        if (p.isFlame) ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // 💥 2D 모드 충격파 링 & 방향성 히트 스파크
      if (this.impactRings && this.impactRings.length) {
        for (const ir of this.impactRings) {
          const alpha = Math.max(0, Math.min(1, ir.life / Math.max(0.05, ir.maxLife)));
          ctx.save();
          ctx.globalAlpha = alpha * 0.9;
          ctx.strokeStyle = ir.color;
          ctx.lineWidth = Math.max(1.5, ir.lineW * alpha);
          ctx.beginPath();
          ctx.arc(ir.x, ir.y, ir.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (this.hitSparks && this.hitSparks.length) {
        ctx.save();
        ctx.lineCap = "round";
        for (const sp of this.hitSparks) {
          const alpha = Math.max(0, Math.min(1, sp.life / Math.max(0.05, sp.maxLife)));
          const ang = Math.atan2(sp.vy, sp.vx);
          const ln = sp.len * alpha;
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(sp.x - Math.cos(ang) * ln, sp.y - Math.sin(ang) * ln);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.textAlign = "center";
      const dnCfg2 = (CFG.juice && CFG.juice.damageNumbers) || {};
      const dnScale2 = Number(dnCfg2.scale) || 0.78;
      const normPx2 = Math.round((Number(dnCfg2.normalSizePx) || 11) * dnScale2);
      const critPx2 = Math.round((Number(dnCfg2.critSizePx) || 17) * dnScale2);
      for (const ft of this.floatTexts) {
        const age = ft.age || 0;
        const popScale = age < 0.14 ? (1.36 - (age / 0.14) * 0.36) : 1.0;
        const baseOp2 = typeof ft.opacity === "number" ? ft.opacity : (ft.isDamage && !ft.crit ? 0.68 : 0.94);
        ctx.save();
        ctx.translate(ft.x, ft.y);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.35)) * baseOp2;
        ctx.font = ft.crit
          ? `900 ${critPx2}px Pretendard, sans-serif`
          : ft.big
            ? `900 ${Math.round(14.5 * dnScale2)}px Pretendard, sans-serif`
            : `900 ${normPx2}px Pretendard, sans-serif`;
        ctx.strokeStyle = ft.stroke || "#0f172a"; ctx.lineWidth = ft.crit ? 4.4 : 3.2;
        ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);
        ctx.restore();
      }

      ctx.restore();

      // 10) 지역별 날씨 (눈밭=눈발 / 하노이 골드마크시티=눈 없는 겨울밤 황금 불빛!)
      const isSnowStage = this.stageId === "snow";
      ctx.fillStyle = isSnowStage ? "rgba(255,255,255,0.72)" : "rgba(253,230,138,0.42)";
      for (const sf of this.snowflakes) {
        ctx.beginPath(); ctx.arc(sf.x, sf.y, isSnowStage ? sf.r : sf.r * 0.72, 0, Math.PI * 2); ctx.fill();
      }

      this.renderScreenOverlays(ctx, vw, vh);
      this.renderRadar();
    }

    renderScreenOverlays(ctx, vw, vh) {
      const now = performance.now() * 0.001;

      if (this.mode === "playing") {
        // ===== 🚨 LAYER 1: 영웅 중심 360° 근접 위험 레이더 아크 & 방향 화살표! =====
        let heroPt = { x: vw * 0.5, y: vh * 0.5 };
        if (this.is3DMode()) {
          const p = this.renderer3d.projectToScreen(this.px, this.py, 0.9);
          if (p) heroPt = p;
        }

        const pulse = 0.72 + 0.28 * Math.sin(now * 14);
        const arcCount = Math.min(6, this.closeThreats.length);
        for (let i = 0; i < arcCount; i += 1) {
          const th = this.closeThreats[i];
          if (th.dist > 360) continue;
          const u = Math.max(0.28, th.urgency);
          const rad = 60 + (1 - u) * 18;
          const span = 0.26 + u * 0.24;
          const ang = th.screenAng;

          ctx.save();
          ctx.translate(heroPt.x, heroPt.y);
          // 밝은 눈밭 위에서도 100% 또렷한 다크 아웃라인 + 선홍빛 위험 레이더 아크!
          ctx.lineCap = "round";
          ctx.strokeStyle = `rgba(69, 10, 10, ${Math.min(0.88, (0.48 + u * 0.4) * pulse)})`;
          ctx.lineWidth = 7.5 + u * 4.5;
          ctx.beginPath();
          ctx.arc(0, 0, rad, ang - span, ang + span);
          ctx.stroke();

          ctx.strokeStyle = th.dist < 165
            ? `rgba(254, 240, 138, ${Math.min(1, (0.72 + u * 0.28) * pulse)})`
            : `rgba(239, 68, 68, ${Math.min(1, (0.62 + u * 0.38) * pulse)})`;
          ctx.lineWidth = 4.2 + u * 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, rad, ang - span, ang + span);
          ctx.stroke();

          // 날카로운 위험 방향 화살촉 (적이 다가오는 쪽을 정확히 가리킴!)
          const tipR = rad + 15 + u * 6;
          ctx.rotate(ang);
          ctx.fillStyle = th.dist < 165 ? "#fef08a" : "#ef4444";
          ctx.strokeStyle = "#450a0a";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(tipR, 0);
          ctx.lineTo(tipR - 13, -8.5);
          ctx.lineTo(tipR - 9.5, 0);
          ctx.lineTo(tipR - 13, 8.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // ===== 🌟 우리 꼬룡이 위치 하이라이트 마커 (가로화면 난전에서도 0.1초 만에 내 캐릭터 확인!) =====
        const isCompactLs = vw > vh && vh <= ((CFG.viewport && CFG.viewport.compactLandscapeMaxHeight) || 520);
        if (isCompactLs) {
          let headPt = { x: heroPt.x, y: heroPt.y - 44 };
          if (this.is3DMode()) {
            const hp3 = this.renderer3d.projectToScreen(this.px, this.py, 3.85);
            if (hp3) headPt = hp3;
          }
          const bobM = Math.sin(now * 6) * 3;
          ctx.save();
          ctx.translate(headPt.x, Math.max(46, headPt.y - 8 + bobM));
          ctx.fillStyle = "#4ade80";
          ctx.strokeStyle = "#052e16";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, 7);
          ctx.lineTo(-7, -4);
          ctx.lineTo(7, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // ===== 🚨 LAYER 2: 돌진/보스 위험 경고 배지 (!)만 선별 표시 (일반 몹으로 영웅 가림 방지!) =====
        for (const th of this.closeThreats) {
          const isImportantThreat = th.isDashing || th.e.isBoss || th.e.isMiniBoss;
          if (!isImportantThreat) continue;
          let ep = null;
          if (this.is3DMode()) {
            ep = this.renderer3d.projectToScreen(th.e.x, th.e.y, th.e.isBoss ? 6.6 : 3.4);
          } else {
            ep = { x: th.e.x - this.px + vw * 0.5, y: th.e.y - this.py + vh * 0.5 - (th.e.isBoss ? 112 : 66) };
          }
          if (!ep || ep.x < 16 || ep.x > vw - 16 || ep.y < 16 || ep.y > vh - 16) continue;
          const hop = Math.abs(Math.sin(now * 16 + th.e.wobble)) * 5.5;
          ctx.save();
          ctx.fillStyle = "#dc2626";
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(ep.x, ep.y - hop, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = "900 13px Pretendard, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#ffffff";
          ctx.fillText("!", ep.x, ep.y - hop + 0.5);
          ctx.restore();
        }

        // ===== 🚨 LAYER 3: 화면 4면 방향별 붉은 기습 경고 글로우 + 심장박동 비네트! =====
        const ed = this.edgeThreats || { top: 0, bottom: 0, left: 0, right: 0 };
        const edgePulse = 0.72 + 0.28 * Math.sin(now * 11);
        const drawEdgeGlow = (side, strength) => {
          if (strength <= 0.08) return;
          const a = Math.min(0.62, strength * 0.52 * edgePulse);
          ctx.save();
          let grad;
          if (side === "bottom") {
            const h = Math.min(130, vh * 0.22);
            grad = ctx.createLinearGradient(0, vh, 0, vh - h);
            grad.addColorStop(0, `rgba(220, 38, 38, ${a})`);
            grad.addColorStop(1, "rgba(220, 38, 38, 0)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, vh - h, vw, h);
          } else if (side === "top") {
            const h = Math.min(95, vh * 0.16);
            grad = ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, `rgba(220, 38, 38, ${a * 0.85})`);
            grad.addColorStop(1, "rgba(220, 38, 38, 0)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, vw, h);
          } else if (side === "left") {
            const w = Math.min(110, vw * 0.18);
            grad = ctx.createLinearGradient(0, 0, w, 0);
            grad.addColorStop(0, `rgba(220, 38, 38, ${a})`);
            grad.addColorStop(1, "rgba(220, 38, 38, 0)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, vh);
          } else if (side === "right") {
            const w = Math.min(110, vw * 0.18);
            grad = ctx.createLinearGradient(vw, 0, vw - w, 0);
            grad.addColorStop(0, `rgba(220, 38, 38, ${a})`);
            grad.addColorStop(1, "rgba(220, 38, 38, 0)");
            ctx.fillStyle = grad;
            ctx.fillRect(vw - w, 0, w, vh);
          }
          ctx.restore();
        };
        drawEdgeGlow("bottom", ed.bottom);
        drawEdgeGlow("left", ed.left);
        drawEdgeGlow("right", ed.right);
        drawEdgeGlow("top", ed.top);

        // ❄️ 얼음 결정 폭풍 / 슈퍼 절대영도 눈보라 팽창 링 연출!
        for (const iw of this.iceWaves) {
          let pt = null;
          if (this.is3DMode()) {
            pt = this.renderer3d.projectToScreen(iw.x, iw.y, 0.3);
          } else {
            pt = { x: iw.x - this.px + vw * 0.5, y: iw.y - this.py + vh * 0.5 };
          }
          if (!pt) continue;
          const prog = 1 - iw.life;
          const rPx = Math.max(18, iw.maxR * (0.28 + prog * 0.72) * (this.is3DMode() ? 0.62 : 1.0));
          ctx.save();
          ctx.globalAlpha = Math.max(0, iw.life * 0.85);
          ctx.strokeStyle = iw.evo ? "#67e8f9" : "#38bdf8";
          ctx.lineWidth = iw.evo ? 8 : 5;
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y, rPx, rPx * (this.is3DMode() ? 0.65 : 1.0), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = iw.evo ? "rgba(103, 232, 249, 0.16)" : "rgba(56, 189, 248, 0.10)";
          ctx.fill();
          ctx.restore();
        }

        // 🔥 FEVER OVERDRIVE 황금빛 외곽 오라! (8초 광폭화 도파민!)
        if (this.feverTimer > 0) {
          const fav = 0.22 + 0.14 * Math.sin(now * 14);
          const fg = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.34, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
          fg.addColorStop(0, "rgba(250, 204, 21, 0)");
          fg.addColorStop(1, `rgba(250, 204, 21, ${fav})`);
          ctx.fillStyle = fg;
          ctx.fillRect(0, 0, vw, vh);
        }

        // 위험 수치가 높거나 HP가 임계값 이하일 때 화면 가장자리 심장박동 붉은 경고!
        const clCfgOv = this.getClarityCfg();
        const dngOv = clCfgOv.danger;
        const hpRatioOv = this.hp / Math.max(1, this.maxHp);
        const lowHpActive = dngOv.lowHpVignetteEnabled && hpRatioOv <= dngOv.lowHpThreshold;
        if (lowHpActive) {
          const severity = Math.max(0.25, 1 - hpRatioOv / Math.max(0.05, dngOv.lowHpThreshold));
          const hbPulse = 0.58 + 0.42 * Math.sin(now * 9.5);
          const vigA = Math.min(dngOv.lowHpVignetteMaxAlpha, (0.28 + severity * 0.34) * hbPulse);
          const vg = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.24, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.68);
          vg.addColorStop(0, "rgba(220, 38, 38, 0)");
          vg.addColorStop(0.65, `rgba(220, 38, 38, ${vigA * 0.35})`);
          vg.addColorStop(1, `rgba(185, 28, 28, ${vigA})`);
          ctx.fillStyle = vg;
          ctx.fillRect(0, 0, vw, vh);

          // 화면 테두리 붉은 위험 테두리 라인 (폰에서도 "곧 죽는다!" 0.1초 인지!)
          ctx.save();
          ctx.strokeStyle = `rgba(239, 68, 68, ${Math.min(0.82, vigA * 1.35)})`;
          ctx.lineWidth = Math.max(6, Math.min(12, Math.min(vw, vh) * 0.018));
          ctx.strokeRect(0, 0, vw, vh);
          ctx.restore();
        } else if (this.dangerLevel > 0.45) {
          const vigA = Math.min(0.30, (this.dangerLevel - 0.40) * 0.42 * edgePulse);
          const vg = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.30, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
          vg.addColorStop(0, "rgba(220, 38, 38, 0)");
          vg.addColorStop(1, `rgba(185, 28, 28, ${vigA})`);
          ctx.fillStyle = vg;
          ctx.fillRect(0, 0, vw, vh);
        }

        // 🎯 피격 방향 표시 ("어느 쪽에서 누구에게 맞았는지!" 선명한 붉은-황금 방향 아크 + 화살촉!)
        if (dngOv.hitIndicatorEnabled && this.hitIndicators && this.hitIndicators.length) {
          const yawHit = this.is3DMode() ? (this.cameraYaw || 0) : 0;
          const cosH = Math.cos(yawHit);
          const sinH = Math.sin(yawHit);
          const hitRad = Math.max(54, Math.min(92, Math.min(vw, vh) * 0.19));
          for (const hi of this.hitIndicators) {
            const alpha = Math.max(0, Math.min(1, hi.life / Math.max(0.1, hi.maxLife)));
            const rx = hi.dx * cosH - hi.dy * sinH;
            const ry = hi.dx * sinH + hi.dy * cosH;
            const ang = Math.atan2(ry, rx);
            ctx.save();
            ctx.translate(heroPt.x, heroPt.y);
            ctx.globalAlpha = Math.min(1, alpha * 1.15);
            // 붉은 방향 호(Arc)
            ctx.strokeStyle = hi.isBoss ? "#facc15" : "#ef4444";
            ctx.lineWidth = hi.isBoss ? 8 : 6.5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(0, 0, hitRad, ang - 0.42, ang + 0.42);
            ctx.stroke();
            // 바깥을 가리키는 공격자 방향 화살촉
            ctx.rotate(ang);
            const tip = hitRad + 20;
            ctx.fillStyle = "#ef4444";
            ctx.strokeStyle = "#fef08a";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(tip, 0);
            ctx.lineTo(tip - 15, -10);
            ctx.lineTo(tip - 10, 0);
            ctx.lineTo(tip - 15, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }

        // 후방 기습 직전(뒤에서 <235px 접근 중!) 긴박 배지 (hudNotices.showRearWarningBadge 토글 제어!)
        const hnOv = (CFG && CFG.hudNotices) || {};
        if (this.rearDanger && (!hnOv.minimalMode || hnOv.showRearWarningBadge)) {
          const vpCfgR = CFG.viewport || {};
          const isCompactR = vw > vh && vh <= (vpCfgR.compactLandscapeMaxHeight || 520);
          const badgeA = 0.78 + 0.22 * Math.sin(now * 16);
          ctx.save();
          ctx.globalAlpha = badgeA;
          const label = isCompactR ? "⚠️ 뒤에서 접근!" : "⚠️ 뒤에서 접근 중! (Shift 회피)";
          ctx.font = isCompactR ? "900 10.5px Pretendard, sans-serif" : "900 13px Pretendard, sans-serif";
          const bh = isCompactR ? 20 : 28;
          const bw = Math.min(vw - 36, ctx.measureText(label).width + (isCompactR ? 18 : 26));
          const bx = vw * 0.5 - bw * 0.5;
          const by = vh - (isCompactR ? 78 : (vh < 560 ? 92 : 124));
          ctx.fillStyle = "rgba(127, 29, 29, 0.86)";
          this.roundRect(ctx, bx, by, bw, bh, bh * 0.5);
          ctx.fill();
          ctx.strokeStyle = "#fca5a5";
          ctx.lineWidth = isCompactR ? 1.5 : 2;
          this.roundRect(ctx, bx, by, bw, bh, bh * 0.5);
          ctx.stroke();
          ctx.fillStyle = "#fef2f2";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, vw * 0.5, by + bh * 0.5 + 0.5);
          ctx.restore();
        }

        // 🪐 회전 수호성(Orbit Weapon) 첫 등장 / 업그레이드 짧은 정체 안내 툴팁 라벨! (hudNotices.showOrbitTooltip 토글 제어)
        if (this.orbitLabelTimer > 0 && this.orbitLabelText && (!hnOv.minimalMode || hnOv.showOrbitTooltip)) {
          const orbStLbl = this.getOrbitState();
          const hPt = this.is3DMode() && this.renderer3d
            ? this.renderer3d.projectToScreen(this.px, this.py, 2.7)
            : { x: vw * 0.5, y: vh * 0.5 - 58 };
          if (hPt) {
            const fade = Math.min(1, this.orbitLabelTimer * 1.8);
            const vpCfgO = CFG.viewport || {};
            const isCompactO = vw > vh && vh <= (vpCfgO.compactLandscapeMaxHeight || 520);
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.font = isCompactO ? "900 11px Pretendard, sans-serif" : "900 13px Pretendard, sans-serif";
            const txt = this.orbitLabelText;
            const lh = isCompactO ? 22 : 28;
            const lw = Math.min(vw - 24, ctx.measureText(txt).width + (isCompactO ? 20 : 28));
            const lx = Math.max(12, Math.min(vw - lw - 12, hPt.x - lw * 0.5));
            const ly = Math.max(isCompactO ? 54 : 70, Math.min(vh - 96, hPt.y - lh - 10));
            ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
            this.roundRect(ctx, lx, ly, lw, lh, lh * 0.5);
            ctx.fill();
            ctx.strokeStyle = orbStLbl.colors.core || "#fb923c";
            ctx.lineWidth = 2;
            this.roundRect(ctx, lx, ly, lw, lh, lh * 0.5);
            ctx.stroke();
            ctx.fillStyle = "#fef9c3";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(txt, lx + lw * 0.5, ly + lh * 0.5 + 0.5);
            ctx.restore();
          }
        }

        // 🧭 2D 탑뷰 전용 탐험 점령 존 & 3D 포탈 표시
        if (!this.is3DMode()) {
          // (2D 캔버스 화면 좌표 기준으로 그리기 위해 월드->스크린 변환)
          for (const m of this.missions) {
            if (m.done || m.type !== "capture") continue;
            const mx = m.x - this.px + vw * 0.5;
            const my = m.y - this.py + vh * 0.5;
            if (mx < -120 || mx > vw + 120 || my < -120 || my > vh + 120) continue;
            const prog = Math.max(0, Math.min(1, m.progress / Math.max(0.1, m.needSec)));
            ctx.save();
            ctx.fillStyle = m.playerInside ? "rgba(74, 222, 128, 0.24)" : "rgba(56, 189, 248, 0.16)";
            ctx.beginPath(); ctx.arc(mx, my, m.radius, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = m.playerInside ? "#4ade80" : "#38bdf8";
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(mx, my, m.radius, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.max(0.05, prog)); ctx.stroke();
            ctx.restore();
          }
          if (this.exitPortal && this.exitPortal.open) {
            const px2 = this.exitPortal.x - this.px + vw * 0.5;
            const py2 = this.exitPortal.y - this.py + vh * 0.5;
            ctx.save();
            ctx.fillStyle = "rgba(16, 185, 129, 0.28)";
            ctx.beginPath(); ctx.arc(px2, py2, this.exitPortal.radius, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4.5;
            ctx.stroke();
            ctx.restore();
          }
          if (this.supplyDrop) {
            const sx2 = this.supplyDrop.x - this.px + vw * 0.5;
            const sy2 = this.supplyDrop.y - this.py + vh * 0.5;
            ctx.save();
            ctx.fillStyle = "rgba(250, 204, 21, 0.26)";
            ctx.beginPath(); ctx.arc(sx2, sy2, this.supplyDrop.radius, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#fde047"; ctx.lineWidth = 4;
            ctx.stroke();
            ctx.restore();
          }
          for (const fm of this.flameMines) {
            const fx = fm.x - this.px + vw * 0.5;
            const fy = fm.y - this.py + vh * 0.5;
            ctx.save();
            ctx.fillStyle = "rgba(249, 115, 22, 0.34)";
            ctx.beginPath(); ctx.arc(fx, fy, fm.r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }

        // 🧭 월드 내 미션 비콘 / 엘리트 / 탈출 포탈 머리 위 라벨 & 진행률 투영!
        const drawWorldTag = (wx, wy, h3d, text, borderCol, progPct = -1) => {
          let pt = null;
          if (this.is3DMode()) {
            pt = this.renderer3d.projectToScreen(wx, wy, h3d);
          } else {
            pt = { x: wx - this.px + vw * 0.5, y: wy - this.py + vh * 0.5 - 56 };
          }
          if (!pt || pt.x < 24 || pt.x > vw - 24 || pt.y < 24 || pt.y > vh - 24) return;
          ctx.save();
          ctx.font = "900 12px Pretendard, sans-serif";
          const tw = Math.max(96, ctx.measureText(text).width + 20);
          const bx = pt.x - tw * 0.5;
          const by = pt.y - 16;
          ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
          this.roundRect(ctx, bx, by, tw, progPct >= 0 ? 30 : 22, 10);
          ctx.fill();
          ctx.strokeStyle = borderCol;
          ctx.lineWidth = 2;
          this.roundRect(ctx, bx, by, tw, progPct >= 0 ? 30 : 22, 10);
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(text, pt.x, by + 11.5);
          if (progPct >= 0) {
            ctx.fillStyle = "rgba(255,255,255,0.18)";
            ctx.fillRect(bx + 8, by + 21, tw - 16, 5);
            ctx.fillStyle = "#4ade80";
            ctx.fillRect(bx + 8, by + 21, (tw - 16) * Math.max(0, Math.min(1, progPct)), 5);
          }
          ctx.restore();
        };

        const showMissionTags = !hnOv.minimalMode || !!hnOv.showMissionWorldLabels;
        for (const m of this.missions) {
          if (m.done) continue;
          if (m.type === "capture") {
            const pct = m.progress / Math.max(0.1, m.needSec);
            if (m.playerInside) {
              drawWorldTag(m.x, m.y, 4.4, `${m.icon} ${Math.round(pct * 100)}%`, "#4ade80", pct);
            } else if (showMissionTags) {
              drawWorldTag(m.x, m.y, 4.4, `${m.icon} ${m.title}`, "#38bdf8", pct);
            }
          } else if (showMissionTags && m.type === "elite" && m.eliteRef && m.eliteRef.hp > 0) {
            drawWorldTag(m.eliteRef.x, m.eliteRef.y, 4.4, `🛡️ ${m.title}`, "#e879f9", -1);
          }
        }
        if (this.exitPortal && this.exitPortal.open) {
          const pct = (this.exitPortal.holdSec || 0) / 1.4;
          drawWorldTag(
            this.exitPortal.x,
            this.exitPortal.y,
            5.4,
            pct > 0.02 ? `✨ ${Math.round(pct * 100)}%` : "🚪 포탈",
            "#facc15",
            pct,
          );
        }

        if (this.supplyDrop) {
          const sd = this.supplyDrop;
          const pct = Math.max(0, Math.min(1, sd.timer / Math.max(1, sd.maxTimer)));
          drawWorldTag(sd.x, sd.y, 4.6, `🪂 ${Math.ceil(sd.timer)}s`, "#facc15", pct);
        }

        // 화면 밖 보스(👑) · 미션(💎/🛡️) · 탈출 포탈(🚪) · 공중보급(🪂) · 황금 보물상자(🎁) 방향 나침반 화살표!
        const targets = [];
        if (this.supplyDrop) {
          targets.push({
            x: this.supplyDrop.x,
            y: this.supplyDrop.y,
            icon: "🪂",
            color: "#facc15",
            distM: Math.round(Math.hypot(this.supplyDrop.x - this.px, this.supplyDrop.y - this.py) / 14),
          });
        }
        for (const m of this.missions) {
          if (!m.done) {
            targets.push({
              x: m.x,
              y: m.y,
              icon: m.icon,
              color: m.type === "elite" ? "#e879f9" : "#38bdf8",
              distM: Math.round(Math.hypot(m.x - this.px, m.y - this.py) / 14),
            });
          }
        }
        if (this.exitPortal && this.exitPortal.open) {
          targets.push({
            x: this.exitPortal.x,
            y: this.exitPortal.y,
            icon: "🚪",
            color: "#4ade80",
            distM: Math.round(Math.hypot(this.exitPortal.x - this.px, this.exitPortal.y - this.py) / 14),
          });
        }
        for (const e of this.enemies) {
          if (e.isBoss && e.hp > 0) targets.push({ x: e.x, y: e.y, icon: "👑", color: "#f97316" });
        }
        for (const g of this.gems) {
          if (g.kind === "chest") targets.push({ x: g.x, y: g.y, icon: "🎁", color: "#4ade80" });
        }
        const pad = 42;
        for (const t of targets) {
          let sx, sy, off = false;
          if (this.is3DMode()) {
            const pt = this.renderer3d.projectToScreen(t.x, t.y, 1.5);
            if (!pt || pt.x < pad || pt.x > vw - pad || pt.y < pad || pt.y > vh - pad) {
              off = true;
              const yaw = this.cameraYaw || 0;
              const dx = t.x - this.px;
              const dy = t.y - this.py;
              const rx = dx * Math.cos(yaw) - dy * Math.sin(yaw);
              const ry = dx * Math.sin(yaw) + dy * Math.cos(yaw);
              const ang = Math.atan2(ry, rx);
              sx = vw * 0.5 + Math.cos(ang) * (vw * 0.5 - pad);
              sy = vh * 0.5 + Math.sin(ang) * (vh * 0.5 - pad);
            }
          } else {
            const tx = t.x - this.px + vw * 0.5;
            const ty = t.y - this.py + vh * 0.5;
            if (tx < pad || tx > vw - pad || ty < pad || ty > vh - pad) {
              off = true;
              const ang = Math.atan2(t.y - this.py, t.x - this.px);
              sx = vw * 0.5 + Math.cos(ang) * (vw * 0.5 - pad);
              sy = vh * 0.5 + Math.sin(ang) * (vh * 0.5 - pad);
            }
          }
          if (off) {
            const vpCfg = CFG.viewport || {};
            const isCompactL = vw > vh && vh <= (vpCfg.compactLandscapeMaxHeight || 520);
            const wpR = isCompactL ? (vpCfg.waypointRadiusCompact || 14) : 19;
            sy = Math.max(isCompactL ? 54 : 76, Math.min(vh - (isCompactL ? 58 : 108), sy));
            ctx.save();
            ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
            ctx.strokeStyle = t.color;
            ctx.lineWidth = isCompactL ? 2.0 : 2.6;
            ctx.beginPath(); ctx.arc(sx, sy, wpR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.font = isCompactL ? "12px sans-serif" : "16px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(t.icon, sx, sy);
            if (typeof t.distM === "number") {
              ctx.font = isCompactL ? "900 9px Pretendard, sans-serif" : "900 10px Pretendard, sans-serif";
              ctx.strokeStyle = "#0f172a";
              ctx.lineWidth = 3;
              ctx.strokeText(`${t.distM}m`, sx, sy + wpR + 7);
              ctx.fillStyle = "#fef08a";
              ctx.fillText(`${t.distM}m`, sx, sy + wpR + 7);
            }
            ctx.restore();
          }
        }
      }

      const vpCfgOverlay = CFG.viewport || {};
      const isCompactOverlay = vw > vh && vh <= (vpCfgOverlay.compactLandscapeMaxHeight || 520);
      const hasActiveBossBar = this.enemies.some((e) => (e.isBoss || e.isMiniBoss) && e.hp > 0);
      const bossOffset = (isCompactOverlay && hasActiveBossBar) ? 26 : 0;
      const clPopOv = this.getClarityCfg().popups;
      const bScale = clPopOv.bannerScale || 0.82;

      // ⚠️ BOSS [이름] 전용 선명한 등장 연출 배너 (일반 적·잡배너와 확실히 분리!)
      if (this.bossIntroBanner && this.bossIntroBanner.timer > 0) {
        const bi = this.bossIntroBanner;
        const tProg = 1 - Math.max(0, bi.timer / Math.max(0.1, bi.maxTimer));
        const enterScale = tProg < 0.14 ? (1.18 - (tProg / 0.14) * 0.18) : 1.0;
        const fadeOut = Math.min(1, bi.timer * 2.2);
        const label = `${bi.prefix} ${bi.name}`;
        ctx.save();
        ctx.globalAlpha = fadeOut;
        const fontPx = Math.round((isCompactOverlay ? 13 : 16) * enterScale);
        ctx.font = `900 ${fontPx}px Pretendard, sans-serif`;
        const bh = isCompactOverlay ? 30 : 38;
        const tw = Math.min(vw - 32, Math.max(isCompactOverlay ? 210 : 250, ctx.measureText(label).width + 38));
        const bx = vw * 0.5 - tw * 0.5;
        const by = (isCompactOverlay ? 46 : (vh < 500 ? 52 : 112)) + bossOffset;
        const bgGrad = ctx.createLinearGradient(bx, by, bx + tw, by);
        bgGrad.addColorStop(0, bi.isMiniBoss ? "rgba(120, 53, 15, 0.94)" : "rgba(127, 29, 29, 0.95)");
        bgGrad.addColorStop(0.5, bi.isMiniBoss ? "rgba(180, 83, 9, 0.96)" : "rgba(185, 28, 28, 0.96)");
        bgGrad.addColorStop(1, bi.isMiniBoss ? "rgba(120, 53, 15, 0.94)" : "rgba(127, 29, 29, 0.95)");
        ctx.fillStyle = bgGrad;
        this.roundRect(ctx, bx, by, tw, bh, bh * 0.5);
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = isCompactOverlay ? 2.2 : 2.8;
        this.roundRect(ctx, bx, by, tw, bh, bh * 0.5);
        ctx.stroke();
        ctx.fillStyle = "#fef9c3";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, vw * 0.5, by + bh * 0.5 + 0.5, tw - 20);
        ctx.restore();
      } else if (this.bannerTimer > 0 && this.bannerText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.bannerTimer * 1.8);
        const fSz = Math.max(9.5, Math.round((isCompactOverlay ? 11 : 13) * bScale));
        ctx.font = `900 ${fSz}px Pretendard, sans-serif`;
        const bh = Math.round((isCompactOverlay ? 22 : 28) * bScale);
        const tw = Math.min(vw - (isCompactOverlay ? 150 : 36), ctx.measureText(this.bannerText).width + (isCompactOverlay ? 18 : 24));
        const bx = vw * 0.5 - tw * 0.5;
        const by = (isCompactOverlay ? (vpCfgOverlay.bannerTopCompact || 52) : (vh < 500 ? 54 : 134)) + bossOffset;
        ctx.fillStyle = "rgba(15, 23, 42, 0.80)";
        this.roundRect(ctx, bx, by, tw, bh, bh * 0.5);
        ctx.fill();
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = isCompactOverlay ? 1.4 : 1.8;
        this.roundRect(ctx, bx, by, tw, bh, bh * 0.5);
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(this.bannerText, vw * 0.5, by + bh * 0.5 + 0.5, tw - 12);
        ctx.restore();
      }

      if (!clPopOv.suppressKillStreaks && this.streakBannerTimer > 0 && this.streakBanner) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.streakBannerTimer * 2);
        ctx.font = isCompactOverlay ? "900 13.5px Pretendard, sans-serif" : "900 17px Pretendard, sans-serif";
        ctx.textAlign = "center";
        const syStreak = (isCompactOverlay ? (vpCfgOverlay.streakTopCompact || 80) : (vh < 500 ? 96 : 184)) + bossOffset;
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = isCompactOverlay ? 4 : 5;
        ctx.strokeText(this.streakBanner, vw * 0.5, syStreak);
        ctx.fillStyle = "#fb923c";
        ctx.fillText(this.streakBanner, vw * 0.5, syStreak);
        ctx.restore();
      }

      if (this.juiceFlashTimer > 0) {
        ctx.save();
        const a = Math.min(0.32, this.juiceFlashTimer * 1.2);
        const grad = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.34, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.68);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(1, this.juiceFlashColor || "#fde047");
        ctx.globalAlpha = a;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, vw, vh);
        ctx.restore();
      }

      if (this.evoFlashTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.62, this.evoFlashTimer * 0.78);
        ctx.fillStyle = this.evoFlashColor || "#facc15";
        ctx.fillRect(0, 0, vw, vh);
        ctx.restore();
      }

      if (this.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${this.hitFlash})`;
        ctx.fillRect(0, 0, vw, vh);
      }
    }

    drawCrate(ctx, cr) {
      const r = cr.radius;
      ctx.save();
      ctx.fillStyle = "rgba(15,23,42,0.36)";
      ctx.beginPath(); ctx.ellipse(cr.x, cr.y + r * 0.65, r * 1.05, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cr.hurtFlash > 0 ? "#fef08a" : "#b45309";
      this.roundRect(ctx, cr.x - r, cr.y - r * 1.15, r * 2, r * 1.9, 8); ctx.fill();
      ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 2.5;
      this.roundRect(ctx, cr.x - r, cr.y - r * 1.15, r * 2, r * 1.9, 8); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      this.roundRect(ctx, cr.x - r + 2, cr.y - r * 1.15, r * 2 - 4, 8, 5); ctx.fill();
      ctx.font = "18px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("📦", cr.x, cr.y - 2);
      ctx.restore();
    }

    drawPlayer(ctx) {
      const hDir = this.heroDir || "down";
      const key = hDir === "up"
        ? `hero_back_${this.hero.id}`
        : (hDir === "left" || hDir === "right")
          ? `hero_side_${this.hero.id}`
          : `hero_${this.hero.id}`;
      const heroImg = this.imgs[key] || this.imgs[`hero_${this.hero.id}`];
      const flipX = hDir === "left";
      const bob = Math.abs(Math.sin(this.walkPhase)) * 5.5;
      const tierCfg = this.getHeroTier();
      const tScale = tierCfg.scale || 1.0;
      const tCol = tierCfg.color || this.hero.color;
      const now = performance.now() * 0.001;

      ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
      ctx.beginPath(); ctx.ellipse(this.px, this.py + 8, 28 * tScale, 11 * tScale, 0, 0, Math.PI * 2); ctx.fill();

      // Tier 2+ 외곽 성장 룬 오라 링
      if (tierCfg.tier >= 2) {
        ctx.save();
        ctx.strokeStyle = tCol;
        ctx.globalAlpha = 0.72 + Math.sin(now * 6) * 0.18;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.ellipse(this.px, this.py + 6, 44 * tScale, 19 * tScale, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = this.dangerLevel > 0.42 ? "#ef4444" : this.ultTimer > 0 ? "#fef08a" : this.weaponEvolved ? "#c084fc" : tCol;
      ctx.lineWidth = this.ultTimer > 0 || this.dangerLevel > 0.42 ? 4 : 2.5;
      ctx.beginPath(); ctx.ellipse(this.px, this.py + 6, 33 * tScale, 14 * tScale, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Tier 5 초신성 후광 & Tier 3+ 빛날개
      if (tierCfg.halo) {
        ctx.save();
        const hg = ctx.createRadialGradient(this.px, this.py - 28, 6, this.px, this.py - 28, 68 * tScale);
        hg.addColorStop(0, "rgba(254, 240, 138, 0.52)");
        hg.addColorStop(1, "rgba(250, 204, 21, 0)");
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(this.px, this.py - 28, 68 * tScale, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if ((tierCfg.wings || 0) > 0) {
        ctx.save();
        const flap = Math.sin(now * 8.5) * 6;
        const wSpan = (tierCfg.wings >= 2 ? 44 : 32) * tScale;
        ctx.fillStyle = tCol;
        ctx.globalAlpha = 0.56;
        ctx.beginPath();
        ctx.moveTo(this.px - 8, this.py - 24 - bob);
        ctx.lineTo(this.px - wSpan, this.py - 44 - bob + flap);
        ctx.lineTo(this.px - wSpan * 0.72, this.py - 14 - bob + flap * 0.5);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(this.px + 8, this.py - 24 - bob);
        ctx.lineTo(this.px + wSpan, this.py - 44 - bob + flap);
        ctx.lineTo(this.px + wSpan * 0.72, this.py - 14 - bob + flap * 0.5);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(this.px, this.py - 26 * tScale - bob);
      if (flipX) ctx.scale(-1, 1);
      ctx.rotate(Math.sin(this.walkPhase) * 0.09);
      const vpCfg2d = CFG.viewport || {};
      const isCompactLs2d = this.vw > this.vh && this.vh <= (vpCfg2d.compactLandscapeMaxHeight || 520);
      const drawSz = Math.round(52 * tScale * (isCompactLs2d ? (vpCfg2d.landscapeHero2dScale || 0.64) : 0.78));
      if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
        ctx.drawImage(heroImg, -drawSz * 0.5, -drawSz * 0.5, drawSz, drawSz);
      } else {
        ctx.fillStyle = this.hero.color;
        ctx.beginPath(); ctx.arc(0, 0, 28 * tScale, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Tier 3+ 황금/다이아 왕관
      if ((tierCfg.crown || 0) > 0) {
        ctx.save();
        ctx.font = tierCfg.crown >= 2 ? "22px sans-serif" : "17px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("👑", this.px, this.py - 64 * tScale - bob + Math.sin(now * 4) * 2);
        ctx.restore();
      }

      // Tier 2+ 공전 원소 보주
      const orbCnt = tierCfg.orbs || 0;
      if (orbCnt > 0) {
        ctx.save();
        ctx.fillStyle = tCol;
        for (let i = 0; i < orbCnt; i += 1) {
          const a = now * 2.6 + (Math.PI * 2 * i) / orbCnt;
          const ox = this.px + Math.cos(a) * (46 * tScale);
          const oy = this.py - 18 + Math.sin(a) * (20 * tScale);
          ctx.beginPath(); ctx.arc(ox, oy, 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    drawEnemy(ctx, e) {
      const sprite = e.isBoss
        ? (this.imgs[`boss_${this.stageId}`] || this.imgs.boss)
        : (this.imgs[`mob_${this.stageId}`] || this.imgs.duck);
      const cl2 = this.getClarityCfg();
      const etMap2 = cl2.enemyTypes || {};
      const typeKey2 = e.isBoss ? "boss" : e.isMiniBoss ? "miniboss" : e.isMissionElite ? "missionElite" : (e.kind && etMap2[e.kind]) ? e.kind : "normal";
      const tCfg2 = etMap2[typeKey2] || {};
      const heroRef2d = 66;
      const fallbackRatio2 = e.isBoss ? 1.92 : e.isMiniBoss ? 1.30 : e.isMissionElite ? 1.08 : e.kind === "gold" ? 0.84 : e.kind === "sniper" ? 0.78 : e.kind === "dash" ? 0.74 : 0.76;
      const size = Math.round(heroRef2d * (typeof tCfg2.sizeRatio === "number" ? tCfg2.sizeRatio : fallbackRatio2));
      const bob = Math.abs(Math.sin(e.wobble)) * (e.isBoss ? 6 : 4);
      const tilt = Math.sin(e.wobble) * 0.1;
      const faceLeft = this.px < e.x;

      ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
      ctx.beginPath(); ctx.ellipse(e.x, e.y + (e.isBoss ? 12 : 6), e.radius * 0.95, e.radius * 0.38, 0, 0, Math.PI * 2); ctx.fill();

      // 적 타입별 고대비 바닥 오라 구분 (일반도 얇은 붉은 대비 링!)
      if (e.kind !== "normal" || cl2.outline.normalRingEnabled) {
        ctx.save();
        ctx.strokeStyle = tCfg2.ringColor || (e.kind === "dash" ? "#ff5722" : e.kind === "sniper" ? "#0ea5e9" : e.kind === "gold" ? "#facc15" : e.isBoss ? "#ef4444" : "#f87171");
        ctx.globalAlpha = typeKey2 === "normal" ? 0.55 : 0.9;
        ctx.lineWidth = e.isBoss ? 4 : typeKey2 === "normal" ? 1.8 : 2.8;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + 5, e.radius * 1.08, e.radius * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        if (e.isBoss || e.isMiniBoss) {
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.ellipse(e.x, e.y + 5, e.radius * 1.36, e.radius * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(e.x, e.y - size * 0.42 - bob);
      if (!faceLeft) ctx.scale(-1, 1);
      ctx.rotate(tilt);
      const sq2d = Math.max(0, e.hitSquash || 0);
      const silW2 = typeof tCfg2.silhouetteW === "number" ? tCfg2.silhouetteW : 0.92;
      const silH2 = typeof tCfg2.silhouetteH === "number" ? tCfg2.silhouetteH : 1.0;
      ctx.scale(silW2 * (1 + sq2d * 0.32), silH2 * (1 - sq2d * 0.22));
      if (e.hurtFlash > 0) ctx.filter = "brightness(3.0) contrast(0.35)";
      else if (e.kind === "gold") ctx.filter = "sepia(1) saturate(4) hue-rotate(5deg) brightness(1.15)";
      else if (e.kind === "dash") ctx.filter = "hue-rotate(-25deg) saturate(1.6)";
      else if (e.kind === "sniper") ctx.filter = "hue-rotate(155deg) saturate(1.4)";
      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        const aspect = sprite.naturalWidth / sprite.naturalHeight;
        const dh = size;
        const dw = dh * aspect;
        if (cl2.outline.enabled) {
          ctx.shadowColor = cl2.outline.enemyOutlineColor || "#090d16";
          ctx.shadowBlur = 4;
        }
        ctx.drawImage(sprite, -dw * 0.5, -dh * 0.5, dw, dh);
      }
      ctx.restore();

      if (e.isBoss || e.isMiniBoss) {
        ctx.font = e.isBoss ? "22px sans-serif" : "16px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("👑", e.x, e.y - size - 6);
      } else if (e.kind === "gold") {
        ctx.font = "15px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("⭐", e.x, e.y - size - 2);
      } else if (e.kind === "dash") {
        ctx.font = "900 14px Pretendard, sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#ff5722";
        ctx.fillText(e.aiState === "windup" ? "❗" : "⚡", e.x, e.y - size - 2);
      } else if (e.kind === "sniper") {
        ctx.font = "900 13px Pretendard, sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#38bdf8";
        ctx.fillText("🎯", e.x, e.y - size - 2);
      } else if (e.isMissionElite) {
        ctx.font = "14px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("🛡️", e.x, e.y - size - 2);
      }

      if (e.isBoss || e.hp < e.maxHp) {
        const bw = e.isBoss ? 82 : 34;
        const bh = e.isBoss ? 7 : 4.5;
        const bx = e.x - bw * 0.5;
        const by = e.y - size - 8;
        ctx.fillStyle = "rgba(15,23,42,0.78)"; ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = e.isBoss ? "#f97316" : e.kind === "gold" ? "#facc15" : "#ef4444";
        ctx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), bh - 2);
      }
    }

    // ===== 전술 레이더 미니맵 V3 (벽·상자·적·보스·보물상자 실시간 표시!) =====
    renderRadar() {
      const rctx = this.rctx;
      if (!rctx) return;
      const s = this.radarCanvas.width;
      const c = s * 0.5;
      const r = c - 4;
      const radarRange = 540;
      const scale = (r - 5) / radarRange;

      rctx.clearRect(0, 0, s, s);
      rctx.save();
      rctx.beginPath(); rctx.arc(c, c, r, 0, Math.PI * 2); rctx.clip();

      rctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      rctx.fillRect(0, 0, s, s);

      // 3D 모드일 때는 위쪽 = 내가 바라보는 3D 정면이 되도록 레이더 회전 + 전방 시야 콘!
      if (this.is3DMode()) {
        rctx.save();
        rctx.fillStyle = "rgba(56, 189, 248, 0.14)";
        rctx.beginPath();
        rctx.moveTo(c, c);
        rctx.arc(c, c, r, -Math.PI * 0.72, -Math.PI * 0.28);
        rctx.closePath();
        rctx.fill();
        rctx.restore();

        rctx.save();
        rctx.translate(c, c);
        rctx.rotate(this.cameraYaw || 0);
        rctx.translate(-c, -c);
      }

      // 주변 건물/장애물 윤곽 표시! (실제 막힌 충돌체만 표시해 보이는 것 = 막힌 것 일치!)
      rctx.fillStyle = "rgba(148, 163, 184, 0.34)";
      for (const w of this.worldColliders) {
        if (!this.isColliderSolid(w)) continue;
        const b = this.getColliderBox(w);
        const rx = c + (b.x - this.px) * scale;
        const ry = c + (b.y - this.py) * scale;
        const rw = b.w * scale;
        const rh = b.h * scale;
        if (rx + rw >= 0 && rx <= s && ry + rh >= 0 && ry <= s) {
          rctx.fillRect(rx, ry, rw, rh);
        }
      }

      rctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      rctx.lineWidth = 1;
      rctx.beginPath();
      rctx.arc(c, c, r * 0.52, 0, Math.PI * 2);
      rctx.moveTo(c - r, c); rctx.lineTo(c + r, c);
      rctx.moveTo(c, c - r); rctx.lineTo(c, c + r);
      rctx.stroke();

      // 보급 상자(주황 네모) & 보물 상자(초록 별점)
      rctx.fillStyle = "#f59e0b";
      for (const cr of this.crates) {
        if (cr.hp <= 0) continue;
        const rx = c + (cr.x - this.px) * scale;
        const ry = c + (cr.y - this.py) * scale;
        if (Math.hypot(rx - c, ry - c) < r - 3) rctx.fillRect(rx - 1.5, ry - 1.5, 3, 3);
      }
      for (const g of this.gems) {
        if (g.kind !== "chest") continue;
        const rx = c + (g.x - this.px) * scale;
        const ry = c + (g.y - this.py) * scale;
        rctx.fillStyle = "#4ade80";
        rctx.beginPath(); rctx.arc(rx, ry, 4, 0, Math.PI * 2); rctx.fill();
      }

      // 🧭 레이더 위 탐험 미션(시안 다이아 / 보라 엘리트) & 🚪 탈출 포탈(황금-초록) 표시!
      for (const m of this.missions) {
        if (m.done) continue;
        const rx = (m.x - this.px) * scale;
        const ry = (m.y - this.py) * scale;
        const d = Math.hypot(rx, ry);
        const clamp = d > r - 6 ? (r - 6) / d : 1;
        const mx = c + rx * clamp;
        const my = c + ry * clamp;
        rctx.fillStyle = m.type === "elite" ? "#e879f9" : "#38bdf8";
        rctx.strokeStyle = "#ffffff";
        rctx.lineWidth = 1.4;
        rctx.beginPath();
        rctx.moveTo(mx, my - 4.5); rctx.lineTo(mx + 4.5, my);
        rctx.lineTo(mx, my + 4.5); rctx.lineTo(mx - 4.5, my);
        rctx.closePath();
        rctx.fill(); rctx.stroke();
      }
      if (this.exitPortal && this.exitPortal.open) {
        const rx = (this.exitPortal.x - this.px) * scale;
        const ry = (this.exitPortal.y - this.py) * scale;
        const d = Math.hypot(rx, ry);
        const clamp = d > r - 6 ? (r - 6) / d : 1;
        rctx.fillStyle = "#4ade80";
        rctx.strokeStyle = "#fef08a";
        rctx.lineWidth = 2;
        rctx.beginPath(); rctx.arc(c + rx * clamp, c + ry * clamp, 5.2, 0, Math.PI * 2); rctx.fill(); rctx.stroke();
      }

      // 적들 (보스 노랑 / 엘리트 보라 / 황금오리 금빛 / 일반·돌진·저격 빨강·시안)
      for (const e of this.enemies) {
        const rx = (e.x - this.px) * scale;
        const ry = (e.y - this.py) * scale;
        const d = Math.hypot(rx, ry);
        const clamp = d > r - 6 ? (r - 6) / d : 1;
        rctx.fillStyle = e.isBoss || e.kind === "gold" ? "#facc15" : e.isMissionElite ? "#e879f9" : e.kind === "sniper" ? "#38bdf8" : "#ef4444";
        rctx.beginPath(); rctx.arc(c + rx * clamp, c + ry * clamp, e.isBoss ? 4.8 : e.isMissionElite ? 4.0 : 2.6, 0, Math.PI * 2); rctx.fill();
      }

      if (this.supplyDrop) {
        const srx = (this.supplyDrop.x - this.px) * scale;
        const sry = (this.supplyDrop.y - this.py) * scale;
        const sd = Math.hypot(srx, sry);
        const sClamp = sd > r - 6 ? (r - 6) / sd : 1;
        rctx.fillStyle = "#fde047";
        rctx.beginPath(); rctx.arc(c + srx * sClamp, c + sry * sClamp, 4.4, 0, Math.PI * 2); rctx.fill();
      }

      // 내 위치 노란 방향 화살표
      rctx.save();
      rctx.translate(c, c);
      rctx.rotate(this.facingAngle + Math.PI * 0.5);
      rctx.fillStyle = "#facc15";
      rctx.beginPath(); rctx.moveTo(0, -7); rctx.lineTo(5, 5); rctx.lineTo(0, 2); rctx.lineTo(-5, 5); rctx.closePath(); rctx.fill();
      rctx.restore();
      if (this.is3DMode()) rctx.restore();
      rctx.restore();

      rctx.strokeStyle = "rgba(226, 232, 240, 0.78)";
      rctx.lineWidth = 2.5;
      rctx.beginPath(); rctx.arc(c, c, r, 0, Math.PI * 2); rctx.stroke();
    }

    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    getMissionSummary() {
      const total = this.missions ? this.missions.length : 0;
      const done = this.missions ? this.missions.filter((m) => m.done).length : 0;
      const stCfg = this.getStageConfig();
      const next = this.missions ? this.missions.find((m) => !m.done) : null;
      const minimal = !!(CFG && CFG.hudNotices && CFG.hudNotices.minimalMode);
      if (this.stagePhase === "endless") {
        return { done, total, phase: "endless", badge: "🔥 무한 파밍", title: minimal ? "자유 전투" : "끝없이 골드 & 최고 기록에 도전하세요!" };
      }
      if (this.exitPortal && this.exitPortal.open) {
        return { done, total, phase: "portal", badge: "🚪 포탈 오픈", title: minimal ? "게이트로 이동!" : `${stCfg.portalLabel || "이동 게이트"}로 이동 (또는 무한 파밍)` };
      }
      if (this.stagePhase === "boss") {
        return { done, total, phase: "boss", badge: "👑 보스전", title: minimal ? (stCfg.bossName || "지역 보스") : `${stCfg.bossName || "지역 보스"}를 격파하여 게이트를 열어라!` };
      }
      const reqLv = Math.max(1, Number(stCfg.bossReqLv) || 3);
      if (this.stagePhase === "levelwait") {
        return { done, total, phase: "levelwait", badge: `⭐ Lv.${this.level}/${reqLv}`, title: minimal ? "보스 대기" : `거점 3곳 완료! 전투 Lv.${reqLv} 달성 시 보스 출현 (현재 Lv.${this.level})` };
      }
      return {
        done,
        total,
        phase: "explore",
        badge: minimal ? `🧭 ${done}/${total} · Lv.${reqLv}` : `🧭 탐험 ${done}/${total} · 목표 Lv.${reqLv}`,
        title: next
          ? (minimal ? `${next.icon} ${next.title}` : `${next.icon} ${next.title} — ${next.hint}`)
          : "탐색 중",
      };
    }

    emitHud() {
      if (typeof this.cb.onHudUpdate !== "function") return;
      const activeBoss = this.enemies.find((e) => e.isBoss && e.hp > 0)
        || this.enemies.find((e) => e.isMiniBoss && e.hp > 0)
        || null;
      const stCfgHud = this.getStageConfig();
      this.cb.onHudUpdate({
        mode: this.mode,
        cameraMode: this.cameraMode,
        stageId: this.stageId,
        stageNum: stCfgHud.stageNum || 1,
        stageCode: stCfgHud.code || "1-1",
        stageStartLv: this.stageStartLv || 1,
        mission: this.getMissionSummary(),
        arc: this.getArcSummary(),
        hero: this.hero,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        energy: Math.round(this.energy),
        ultReady: this.energy >= CFG.world.ultCost && this.ultTimer <= 0,
        ultActive: this.ultTimer > 0,
        level: this.level,
        exp: this.exp,
        expNeed: this.expNeed,
        kills: this.kills,
        runGold: this.runGold,
        elapsed: Math.floor(this.elapsed),
        wave: this.waveIdx + 1,
        difficulty: (() => {
          const d = this.getDifficultyConfig();
          return {
            id: d.id,
            icon: d.icon,
            name: d.name,
            shortName: d.shortName,
            subLabel: d.subLabel,
            stars: d.stars,
            color: d.color,
            spawnSpeedMult: d.spawnSpeedMult,
            maxEnemiesMult: d.maxEnemiesMult,
            enemyHpMult: d.enemyHpMult,
            enemyDmgMult: d.enemyDmgMult,
          };
        })(),
        weaponEvolved: this.weaponEvolved,
        fever: Math.round(this.fever || 0),
        feverTimer: Number((this.feverTimer || 0).toFixed(1)),
        starFeverTimer: Number((this.starFeverTimer || 0).toFixed(1)),
        activeEvent: this.activeEvent ? {
          ...this.activeEvent,
          timer: Number(Math.max(0, this.activeEvent.timer || 0).toFixed(1)),
          distM: typeof this.activeEvent.x === "number"
            ? Math.round(Math.hypot(this.activeEvent.x - this.px, this.activeEvent.y - this.py) / 14)
            : 0,
        } : null,
        tutorial: this.getTutorialSnapshot(),
        isLowHp: !!this.isLowHp,
        eventCardCompact: !!this.getClarityCfg().popups.eventCardCompact,
        streakCount: this.streakCount || 0,
        synergies: [...(this.synergies || [])],
        relics: (this.relics || []).map((id) => (CFG.relics || []).find((r) => r.id === id)).filter(Boolean),
        boss: activeBoss ? { name: activeBoss.bossTitle, hp: Math.max(0, Math.round(activeBoss.hp)), maxHp: activeBoss.maxHp } : null,
        activeSlots: this.activeSlots.map((id) => {
          const s = CFG.skills.find((x) => x.id === id) || CFG.skills[0];
          const evoMatch = (CFG.evolutions || []).find((ev) => ev.weaponId === id && this.hasEvolution(ev.id));
          const cdInfo = this.getWeaponCooldownInfo(id);
          return {
            ...s,
            icon: evoMatch ? evoMatch.icon : s.icon,
            lv: this.skillLevels[id] || 1,
            evolved: (id === "main_up" && this.weaponEvolved) || !!evoMatch,
            manual: cdInfo.manual,
            cd: Number(cdInfo.cd.toFixed(2)),
            maxCd: Number(cdInfo.maxCd.toFixed(2)),
            ready: cdInfo.ready,
            burstActive: cdInfo.burstActive,
          };
        }),
      });
    }

    loop(now) {
      const dtSec = Math.min(0.05, Math.max(0.004, (now - this.lastAt) / 1000));
      this.lastAt = now;
      if (this.assetsReady) {
        this.update(dtSec);
        this.render();
      }
      requestAnimationFrame(this.loop);
    }

    getState() {
      const activeBoss = this.enemies.find((e) => e.isBoss && e.hp > 0);
      return {
        mode: this.mode,
        assetsReady: !!this.assetsReady,
        assetLoadReport: this.assetLoadReport ? { ...this.assetLoadReport } : null,
        cameraMode: this.cameraMode,
        stageId: this.stageId,
        difficultyId: this.difficultyId || ((CFG && CFG.difficulties && CFG.difficulties.defaultId) || "easy"),
        difficulty: this.getDifficultyConfig(),
        tutorial: this.getTutorialSnapshot(),
        tutorialDone: !!(this.saveState && this.saveState.tutorialDone),
        stagePhase: this.stagePhase,
        missionsDone: this.missions ? this.missions.filter((m) => m.done).length : 0,
        missionsTotal: this.missions ? this.missions.length : 0,
        portalOpen: !!(this.exitPortal && this.exitPortal.open),
        cameraYaw: Number((this.cameraYaw || 0).toFixed(2)),
        camZoom: Number((this.camZoom || 1.0).toFixed(2)),
        has3D: !!(this.renderer3d && this.renderer3d.ready),
        heroId: this.hero.id,
        heroDir: this.heroDir,
        dangerLevel: Number((this.dangerLevel || 0).toFixed(2)),
        isLowHp: !!this.isLowHp,
        hitIndicatorCount: this.hitIndicators ? this.hitIndicators.length : 0,
        bossIntroActive: !!(this.bossIntroBanner && this.bossIntroBanner.timer > 0),
        bossIntroText: this.bossIntroBanner ? `${this.bossIntroBanner.prefix} ${this.bossIntroBanner.name}` : "",
        floatTextCount: this.floatTexts ? this.floatTexts.length : 0,
        seenHintsCount: (this.saveState && this.saveState.seenHints) ? Object.keys(this.saveState.seenHints).length : 0,
        rearDanger: !!this.rearDanger,
        closeThreatCount: this.closeThreats ? this.closeThreats.length : 0,
        justDodgeCount: this.justDodgeCount || 0,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        energy: Math.round(this.energy),
        ultTimer: Number(this.ultTimer.toFixed(2)),
        level: this.level,
        exp: this.exp,
        expNeed: this.expNeed,
        kills: this.kills,
        runGold: this.runGold,
        enemiesAlive: this.enemies.length,
        hasBoss: !!activeBoss,
        hasMiniBoss: this.enemies.some((e) => e.isMiniBoss && e.hp > 0),
        arc: this.getArcSummary(),
        levelScaling: this.getLevelScaling(),
        heroTier: this.getHeroTier(),
        stageMobName: (this.getStageConfig().mobName) || "적 군단",
        cratesAlive: this.crates.length,
        wave: this.waveIdx + 1,
        elapsed: Math.floor(this.elapsed),
        px: Math.round(this.px),
        py: Math.round(this.py),
        flameActive: this.flameActive,
        weaponEvolved: this.weaponEvolved,
        fever: Math.round(this.fever || 0),
        feverTimer: Number((this.feverTimer || 0).toFixed(2)),
        streakCount: this.streakCount || 0,
        synergies: [...(this.synergies || [])],
        evolutions: [...(this.synergies || [])],
        buildStats: this.getBuildStats(),
        relics: [...(this.relics || [])],
        hasSupplyDrop: !!this.supplyDrop,
        activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
        starFeverTimer: Number((this.starFeverTimer || 0).toFixed(2)),
        alertedEnemyCount: this.enemies.filter((e) => e.hp > 0 && e.alerted).length,
        patrolEnemyCount: this.enemies.filter((e) => e.hp > 0 && !e.alerted).length,
        skillLevels: { ...this.skillLevels },
        poolMetrics: { ...this.poolMetrics, activeParticles: this.particles.length, activeSparks: this.hitSparks.length, activeRings: this.impactRings.length, activeDeathPops: this.deathPops.length, activeFloatTexts: this.floatTexts.length },
        saveState: JSON.parse(JSON.stringify(this.saveState)),
      };
    }
  }

  window.KkoryongSurvivalEngine = KkoryongSurvivalEngine;
})();
