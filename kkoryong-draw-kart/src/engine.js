(() => {
  "use strict";

  /**
   * 🏁 꼬룡이 그림레이스 엔진 V2 (하노이 벽 없는 포용 코스 + 래그돌 떨어짐 & 자동 기어올라 복귀!)
   * - ★ Forgiving 원칙: 뒤집히거나 크게 부딪혀도 게임오버 ❌!
   *   꼬룡이가 귀엽게 데굴 떨어졌다가("어어어~ 우당탕!") → 스스로 기어올라 재탑승("영차! 뿅!")하며 계속 레이스!
   */

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  class DrawKartEngine {
    constructor(canvas, minimapCanvas, callbacks = {}) {
      this.cfg = window.DRAW_KART_CONFIG;
      this.sfx = window.DRAW_KART_SFX;
      this.canvas = canvas;
      this.minimapCanvas = minimapCanvas;
      this.mctx = minimapCanvas ? minimapCanvas.getContext("2d") : null;
      this.cb = callbacks;

      this.track = new window.DrawKartTrack(this.cfg.track, this.cfg.race.itemBoxes);
      this.prefs = this._loadPrefs();
      if (this.prefs.envPreset && this.cfg.environment) {
        this.cfg.environment.preset = this.prefs.envPreset;
      }
      if (typeof this.prefs.lowSpecMode === "boolean" && this.cfg.graphics) {
        this.cfg.graphics.lowSpecMode = this.prefs.lowSpecMode;
      }
      if (typeof this.prefs.muted === "boolean" && this.sfx && typeof this.sfx.setMuted === "function") {
        this.sfx.setMuted(this.prefs.muted);
      }
      this.renderer3d = new window.DrawKartRenderer3D(canvas, this.track, this.cfg);

      this.mode = "lobby"; // "lobby" | "countdown" | "racing" | "finished"
      this.selectedRacerId = this.prefs.selectedRacerId || "kkoryong";
      this.aiDifficulty = this.prefs.aiDifficulty || this.cfg.race.aiDifficulty || "easy";

      const defaultPreset = window.DRAW_CLASSIFIER.getPresetDrawing("wheel");
      this.playerDrawing = {
        shapeId: defaultPreset.analysis.shapeId,
        quality: defaultPreset.analysis.quality,
        normalizedStrokes: defaultPreset.analysis.normalizedStrokes,
        signature: "init_wheel",
      };

      this.racers = [];
      this.player = null;
      this.projectiles = [];
      this.hazards = [];
      this.raceTime = 0;
      this.countdownTimer = 0;
      this.lastCountdownNum = 4;
      this.aiGlobalItemCd = 0;
      this.calloutText = "";
      this.calloutTimer = 0;
      this.pairBumpCd = new Map();
      this.crowdMood = "meh";
      this.prevCrowdMood = "meh";
      this.crowdMoodFlipTimer = 0;
      this.crowdMoodChanges = 0;
      this.crowdSfxCd = 0;
      this._crowdInitialSfxPlayed = false;
      this.lastCrowdMoodEvent = null;
      this.driveSfxTimer = 0;
      this.prevPlayerRank = 4;
      this.overtakeSfxCd = 0;
      this.takeFirstSfxCd = 0;

      this.input = { left: false, right: false, drift: false };
      this._lastAt = performance.now();
      this._hudAccum = 0;
      this._rafId = null;

      this._setupPreviewRacers();
      this._loop = this._loop.bind(this);
      this._rafId = requestAnimationFrame(this._loop);
    }

    _loadPrefs() {
      const defaults = {
        selectedRacerId: (this.cfg.vehicle && this.cfg.vehicle.defaultRacerId) || "kkoryong",
        aiDifficulty: (this.cfg.race && this.cfg.race.aiDifficulty) || "easy",
        envPreset: (this.cfg.environment && this.cfg.environment.preset) || "hanoi_hoan_kiem",
        lowSpecMode: !!(this.cfg.graphics && this.cfg.graphics.lowSpecMode),
        muted: !!(this.cfg.audio && this.cfg.audio.muted),
        racesPlayed: 0,
        wins: 0,
        bestTimeSec: null,
      };
      try {
        const raw = window.localStorage && window.localStorage.getItem(this.cfg.storageKey || "kkoryong_draw_kart_v2");
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return defaults;
        return { ...defaults, ...parsed };
      } catch (_err) {
        return defaults;
      }
    }

    _savePrefs() {
      try {
        if (!window.localStorage) return;
        this.prefs.selectedRacerId = this.selectedRacerId;
        this.prefs.aiDifficulty = this.aiDifficulty;
        this.prefs.envPreset = (this.cfg.environment && this.cfg.environment.preset) || "hanoi_hoan_kiem";
        this.prefs.lowSpecMode = !!(this.cfg.graphics && this.cfg.graphics.lowSpecMode);
        this.prefs.muted = !!(this.sfx && this.sfx.muted);
        window.localStorage.setItem(this.cfg.storageKey || "kkoryong_draw_kart_v2", JSON.stringify(this.prefs));
      } catch (_err) {}
    }

    setEnvironmentPreset(presetId) {
      if (!this.cfg.environment) this.cfg.environment = {};
      this.cfg.environment.preset = presetId === "meadow_rainbow" ? "meadow_rainbow" : "hanoi_hoan_kiem";
      this.renderer3d.rebuildEnvironment();
      this._savePrefs();
      this._emitHud();
    }

    setLowSpecMode(enabled) {
      if (!this.cfg.graphics) this.cfg.graphics = {};
      this.cfg.graphics.lowSpecMode = !!enabled;
      this.cfg.graphics.detailLevel = enabled ? "low" : "high";
      if (this.renderer3d && typeof this.renderer3d.applyGraphicsSettings === "function") {
        this.renderer3d.applyGraphicsSettings(true);
      }
      this._savePrefs();
      this._emitHud();
    }

    setGraphicsDetail(level) {
      if (!this.cfg.graphics) this.cfg.graphics = {};
      const valid = ["high", "medium", "low"].includes(level) ? level : "high";
      this.cfg.graphics.detailLevel = valid;
      this.cfg.graphics.lowSpecMode = valid === "low";
      if (this.renderer3d && typeof this.renderer3d.applyGraphicsSettings === "function") {
        this.renderer3d.applyGraphicsSettings(true);
      }
      this._savePrefs();
      this._emitHud();
    }

    setLightingPreset(presetId) {
      if (!this.cfg.graphics) this.cfg.graphics = {};
      this.cfg.graphics.lightingPreset = presetId || "hanoi_golden";
      if (this.renderer3d && typeof this.renderer3d.applyGraphicsSettings === "function") {
        this.renderer3d.applyGraphicsSettings(true);
      }
      this._emitHud();
    }

    setSelectedRacer(id) {
      if (this.cfg.racers.some((r) => r.id === id)) {
        this.selectedRacerId = id;
        this._savePrefs();
        if (this.mode === "lobby") this._setupPreviewRacers();
      }
    }

    setDifficulty(diffId) {
      if (this.cfg.race.aiDifficulties && this.cfg.race.aiDifficulties[diffId]) {
        this.aiDifficulty = diffId;
        this._savePrefs();
      }
    }

    setPlayerDrawing(analysis, customSig = null) {
      if (!analysis) return;
      this.playerDrawing = {
        shapeId: analysis.shapeId || "wheel",
        quality: typeof analysis.quality === "number" ? analysis.quality : 0.75,
        normalizedStrokes: analysis.normalizedStrokes || [],
        signature: customSig || `${analysis.shapeId}_${Math.round(analysis.quality * 100)}_${Date.now()}`,
      };
      if (this.mode === "lobby") this._setupPreviewRacers();
    }

    _getShapeCfg(shapeId) {
      const shapes = this.cfg.shapes || {};
      return shapes[shapeId] || shapes.wheel;
    }

    _createRacer(racerCfg, isPlayer, gridIdx, drawingData) {
      // ★ 전원 출발선 직후 2×2 포메이션 그리드(t=0.012~0.020): 출발 시 AI 3명이 플레이어 바로 옆·앞에 나란히 보이고, 0.99 랩 점프 버그 0%!
      const gridOffsets = [
        { t: 0.012, lat: -3.5 },
        { t: 0.014, lat:  3.5 },
        { t: 0.019, lat: -3.5 },
        { t: 0.021, lat:  3.5 },
      ];
      const gPos = gridOffsets[gridIdx] || { t: 0.012 + gridIdx * 0.004, lat: (gridIdx % 2 === 0 ? -1 : 1) * 3.5 };
      const sp = this.track.sampleAtT(gPos.t);
      const latOffset = gPos.lat;
      const shapeCfg = this._getShapeCfg(drawingData.shapeId);
      const dqCfg = this.cfg.drawingQuality || {};
      const qual = clamp(Number(drawingData.quality) || 0.7, 0.25, 1.0);
      const qualSpeedBonus = dqCfg.enabled !== false ? (qual - 0.5) * (dqCfg.maxSpeedBonus || 0.06) : 0;
      const qualStabBonus = dqCfg.enabled !== false ? (qual - 0.5) * (dqCfg.maxStabilityBonus || 0.08) : 0;

      const racersList = this.cfg.racers || [];
      const kartNumIdx = Math.max(0, racersList.findIndex((rc) => rc.id === racerCfg.id));
      return {
        id: racerCfg.id,
        name: racerCfg.name,
        racerCfg,
        isPlayer,
        shapeId: shapeCfg.id,
        shapeCfg,
        quality: qual,
        qualSpeedBonus,
        qualStabBonus,
        normalizedStrokes: drawingData.normalizedStrokes,
        drawSignature: drawingData.signature,
        kartChassisColor: racerCfg.chassisColor || "#22c55e",
        kartTrimColor: racerCfg.trimColor || "#facc15",
        kartNumber: kartNumIdx + 1,
        kartOwnerName: racerCfg.name,
        pendingSwapPartnerId: null,
        swapFxTimer: 0,
        lastSwapAt: -999,
        swapCount: 0,
        inWater: false,
        swimTimer: 0,
        swimPaddleCd: 0,
        waterExitGrace: 0,
        swimCount: 0,

        x: sp.x + sp.rx * latOffset,
        z: sp.z + sp.rz * latOffset,
        yaw: sp.yaw,
        speed: 0,
        steerValue: 0,
        turnRate: 0,
        visualSlipYaw: 0,
        wheelSpin: 0,

        // 뒤뚱 & 통통 & 모양별 움직임 프로필 & 이유 있는 코믹 래그돌 상태!
        wobblePhase: gridIdx * 1.4,
        bouncePhase: gridIdx * 0.35,
        prevBounceCycle: 0,
        wobbleRoll: 0,
        wobblePitch: 0,
        waddleSwayX: 0,
        chassisSquash: 1.0,
        effectiveSpeedPulse: 1.0,
        hopY: 0,
        fallState: "riding", // "riding" | "falling" | "climbing"
        fallTimer: 0,
        fallMax: 1.65,
        fallDir: 1,
        climbTimer: 0,
        climbMax: 1.15,
        customClimbDur: null,
        climbStartX: 0,
        climbStartY: 0.3,
        climbStartZ: 0,
        knockVx: 0,
        knockVz: 0,
        aiSkillOffset: isPlayer ? 0 : (gridIdx === 1 ? 0.018 : (gridIdx === 2 ? 0.000 : -0.022)),
        landSquashTimer: 0,
        oversteerRiskSec: 0,
        ragOffX: 0,
        ragOffY: 1.5,
        ragOffZ: 0,
        ragVx: 0,
        ragVy: 0,
        ragVz: 0,
        ragRotZ: 0,
        ragRotVel: 0,
        fallCd: 3.5 + gridIdx * 0.5,
        dizzyTimer: 0,
        panicTimer: 0,
        panicCd: 0,
        chaosSurgeTimer: 0,
        chaosSurgeCd: 3.5 + gridIdx * 1.1,
        tumbleCount: 0,

        drifting: false,
        driftDir: 0,
        driftGauge: 0,
        driftHopY: 0,
        driftHopVel: 0,

        boostTimer: 0,
        boostAddSpeed: 0,
        shieldTimer: 0,
        slowTimer: 0,
        slowMult: 1.0,
        spinTimer: 0,
        invulnTimer: 0,
        heldItem: null,
        itemRollingTimer: 0,
        aiItemCd: 2.2 + Math.random() * 1.6,
        aiTargetLat: latOffset,
        aiLatChangeCd: 1.8 + Math.random() * 1.8,

        trackIdx: Math.floor(sp.t * this.track.points.length) % this.track.points.length,
        trackT: sp.t,
        lastT: sp.t,
        passedHalfLap: false,
        lateral: latOffset,
        isOffroad: false,
        lap: 1,
        progress: sp.t,
        rank: 4 - gridIdx,
        finished: false,
        finishTime: 0,
      };
    }

    _setupPreviewRacers() {
      const racersCfg = this.cfg.racers || [];
      const plCfg = racersCfg.find((r) => r.id === this.selectedRacerId) || racersCfg[0];
      const others = racersCfg.filter((r) => r.id !== plCfg.id).slice(0, this.cfg.race.aiCount || 3);
      const aiPool = this.cfg.race.aiShapePool || ["wheel", "legs", "spring", "star", "square", "triangle", "chaos"];

      this.racers = [];
      const pl = this._createRacer(plCfg, true, 0, this.playerDrawing);
      this.racers.push(pl);
      this.player = pl;

      others.forEach((rc, idx) => {
        // AI 1명은 빠른 축(동그라미/별/스프링), 나머지는 다양한 개성 모양으로 배정해 공정하고 재밌는 레이스 구성!
        const fastPool = ["wheel", "star", "spring"];
        const funPool = aiPool.filter((s) => s !== "wheel");
        let shapeId;
        if (idx === 0) {
          shapeId = this.aiDifficulty === "hard" ? "wheel" : fastPool[Math.floor(Math.random() * fastPool.length)];
        } else {
          shapeId = funPool[(idx * 2 + Math.floor(Math.random() * funPool.length)) % funPool.length] || aiPool[idx % aiPool.length];
        }
        const preset = window.DRAW_CLASSIFIER.getPresetDrawing(shapeId);
        const aiDraw = {
          shapeId,
          quality: 0.62 + Math.random() * 0.30,
          normalizedStrokes: preset.analysis.normalizedStrokes,
          signature: `ai_${rc.id}_${shapeId}`,
        };
        this.racers.push(this._createRacer(rc, false, idx + 1, aiDraw));
      });

      this.renderer3d.camInit = false;
    }

    startRace() {
      this.sfx.unlock();
      this._setupPreviewRacers();
      this.projectiles = [];
      this.hazards = [];
      for (const b of this.track.itemBoxes) {
        b.active = true;
        b.respawnTimer = 0;
      }
      this.raceTime = 0;
      this.countdownTimer = this.cfg.race.countdownSec || 3;
      this.lastCountdownNum = Math.ceil(this.countdownTimer) + 1;
      this.aiGlobalItemCd = 1.5;
      this.calloutText = "";
      this.calloutTimer = 0;
      this.pairBumpCd = new Map();
      this.lastGlobalSwapAt = -999;
      this.totalSwapCount = 0;
      this.lastSwapEvent = null;
      const initRank = this.player ? this.player.rank : 4;
      this.crowdMood = this._computeCrowdMood(initRank, this.racers.length);
      this.prevCrowdMood = this.crowdMood;
      this.crowdMoodFlipTimer = 0;
      this.crowdMoodChanges = 0;
      this.crowdSfxCd = 0;
      this._crowdInitialSfxPlayed = false;
      this.lastCrowdMoodEvent = null;
      this.driveSfxTimer = 0;
      this.prevPlayerRank = initRank;
      this.overtakeSfxCd = 0;
      this.takeFirstSfxCd = 0;
      if (this.sfx && typeof this.sfx.setBgmMode === "function") this.sfx.setBgmMode("countdown", false);
      this.mode = "countdown";
      this._emitHud();
    }

    // 🔄 [V10] 충돌·헤롱 상태의 가까운 두 라이더 "차 바꿔타기" 예약 판정 (확률·충돌세기·쿨다운·플레이어포함 Config 준수!)
    _tryQueueKartSwap(a, b, impactSpeed = 0, forceBypassChance = false) {
      const ksCfg = (this.cfg.comedy && this.cfg.comedy.kartSwap) || {};
      if (ksCfg.enabled === false || (this.cfg.comedy && this.cfg.comedy.enabled === false)) return false;
      if (!a || !b || a.id === b.id || a.finished || b.finished) return false;
      if (ksCfg.includePlayer === false && (a.isPlayer || b.isPlayer)) return false;
      if (a.pendingSwapPartnerId || b.pendingSwapPartnerId) return false;

      const minSpd = typeof ksCfg.minImpactSpeed === "number" ? ksCfg.minImpactSpeed : 8.5;
      if (!forceBypassChance && impactSpeed < minSpd) return false;

      const maxDist = typeof ksCfg.maxProximityDist === "number" ? ksCfg.maxProximityDist : 14.0;
      if (!forceBypassChance && Math.hypot(a.x - b.x, a.z - b.z) > maxDist) return false;

      const cdSec = typeof ksCfg.cooldownSec === "number" ? ksCfg.cooldownSec : 12.0;
      if (typeof this.lastGlobalSwapAt !== "number") this.lastGlobalSwapAt = -999;
      if ((this.raceTime - this.lastGlobalSwapAt) < cdSec) return false;
      if ((this.raceTime - (a.lastSwapAt || -999)) < cdSec) return false;
      if ((this.raceTime - (b.lastSwapAt || -999)) < cdSec) return false;

      if (ksCfg.preferDifferentShape !== false && a.shapeId === b.shapeId) return false;

      const chance = typeof ksCfg.chance === "number" ? clamp(ksCfg.chance, 0, 1) : 0.45;
      if (!forceBypassChance && Math.random() >= chance) return false;

      a.pendingSwapPartnerId = b.id;
      b.pendingSwapPartnerId = a.id;
      return true;
    }

    // 🔄 [V10] 헤롱 복귀 시 실제 차 바꿔타기 실행 (3D 차체·번호·그린 바퀴 + 모양별 핸들링 물리까지 통째로 교환!)
    _executeKartSwap(a, b) {
      if (!a || !b || a.id === b.id) return false;
      const ksCfg = (this.cfg.comedy && this.cfg.comedy.kartSwap) || {};
      a.pendingSwapPartnerId = null;
      b.pendingSwapPartnerId = null;

      const oldAShape = a.shapeCfg;
      const oldBShape = b.shapeCfg;
      const swapKeys = [
        "shapeId", "shapeCfg", "normalizedStrokes",
        "quality", "qualSpeedBonus", "qualStabBonus",
        "kartChassisColor", "kartTrimColor", "kartNumber", "kartOwnerName",
      ];
      for (const k of swapKeys) {
        const tmp = a[k];
        a[k] = b[k];
        b[k] = tmp;
      }

      this.totalSwapCount = (this.totalSwapCount || 0) + 1;
      a.drawSignature = `swap_${this.totalSwapCount}_${a.id}_${a.shapeId}_${a.kartNumber}`;
      b.drawSignature = `swap_${this.totalSwapCount}_${b.id}_${b.shapeId}_${b.kartNumber}`;

      const fxDur = Math.max(0.5, Number(ksCfg.swapFxDurationSec) || 1.6);
      for (const r of [a, b]) {
        r.bouncePhase = 0;
        r.prevBounceCycle = 0;
        r.waddleSwayX = 0;
        r.chassisSquash = 1.0;
        r.oversteerRiskSec = 0;
        r.lastSwapAt = this.raceTime;
        r.swapFxTimer = fxDur;
        r.swapCount = (r.swapCount || 0) + 1;
        if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
          this.renderer3d.spawnDustBurst(r.x, 1.5, r.z, "#38bdf8", 8);
          this.renderer3d.spawnDustBurst(r.x, 1.8, r.z, "#fde047", 6);
        }
      }
      this.lastGlobalSwapAt = this.raceTime;

      const bannerDur = Math.max(0.8, Number(ksCfg.bannerDurationSec) || 2.1);
      const involvesPlayer = a.isPlayer || b.isPlayer;
      const pl = a.isPlayer ? a : (b.isPlayer ? b : null);
      const partner = a.isPlayer ? b : (b.isPlayer ? a : null);

      if (involvesPlayer && pl && partner) {
        const oldIcon = a.isPlayer ? oldAShape.icon : oldBShape.icon;
        const newIcon = pl.shapeCfg.icon;
        const newShort = pl.shapeCfg.shortName || pl.shapeCfg.name;
        const templates = ksCfg.callouts || ["🔄 아이쿠! 차 바꿔탔다!! {oldIcon}→{newIcon} 😂"];
        const tpl = templates[Math.floor(Math.random() * templates.length)];
        const formatted = tpl
          .replace(/\{oldIcon\}/g, oldIcon)
          .replace(/\{newIcon\}/g, `${newIcon}${newShort}`)
          .replace(/\{partner\}/g, partner.name);
        this.showCallout(formatted, bannerDur);
        if (typeof this.sfx.kartSwap === "function") this.sfx.kartSwap();
      } else {
        this.showCallout(`🔄 ${a.name}↔${b.name} 차 바꿔탐!! (${a.shapeCfg.icon}↔${b.shapeCfg.icon}) 😂`, Math.min(1.6, bannerDur));
      }

      this.lastSwapEvent = {
        at: Number(this.raceTime.toFixed(2)),
        aId: a.id,
        bId: b.id,
        aNewShape: a.shapeId,
        bNewShape: b.shapeId,
        involvesPlayer,
      };
      this._emitHud();
      return true;
    }

    returnToDrawPad() {
      this.mode = "lobby";
      if (this.sfx && typeof this.sfx.stopDrivingLoops === "function") this.sfx.stopDrivingLoops();
      if (this.sfx && typeof this.sfx.setBgmMode === "function") this.sfx.setBgmMode("lobby", false);
      this._setupPreviewRacers();
      this._emitHud();
    }

    showCallout(text, dur = 1.35) {
      this.calloutText = text;
      this.calloutTimer = dur;
    }

    usePlayerItem() {
      if (this.mode !== "racing" || !this.player) return false;
      return this._activateItem(this.player);
    }

    // 🤪 코믹 래그돌 떨어짐 트리거 (뒤집힘 / 아이템 / 카트끼리 충돌 시 — 게임오버 절대 금지, 곧바로 기어올라 재탑승!)
    triggerRagdollFall(racer, reason = "", forceBypassCd = false, opts = {}) {
      const cCfg = this.cfg.comedy || {};
      if (cCfg.enabled === false || racer.finished) return false;
      if (racer.fallState !== "riding") return false;
      if (!forceBypassCd && racer.fallCd > 0) return false;

      const fallDur = Math.max(0.45, typeof opts.fallDurationSec === "number" ? opts.fallDurationSec : (Number(cCfg.fallDurationSec) || 1.65));
      const climbDur = typeof opts.climbDurationSec === "number" ? Math.max(0.35, opts.climbDurationSec) : null;
      const exag = Math.max(0.6, Number(cCfg.ragdollExaggeration) || 1.45);
      const str = (Number(cCfg.ragdollStrength) || 1.16) * (0.72 + exag * 0.24);
      const dir = (opts.fallDir === 1 || opts.fallDir === -1) ? opts.fallDir : (Math.random() < 0.5 ? 1 : -1);

      racer.fallState = "falling";
      racer.fallTimer = fallDur;
      racer.fallMax = fallDur;
      racer.fallDir = dir;
      racer.customClimbDur = climbDur;
      racer.fallCd = typeof opts.cooldownSec === "number" ? opts.cooldownSec : (Number(cCfg.cooldownSec) || 5.5);
      racer.tumbleCount += 1;
      const effClimb = climbDur || Number(cCfg.climbBackDurationSec) || 1.15;
      racer.dizzyTimer = Math.max(racer.dizzyTimer, fallDur + effClimb + (typeof opts.dizzyExtra === "number" ? opts.dizzyExtra : (Number(cCfg.dizzyDurationSec) || 2.1)));
      racer.drifting = false;
      racer.driftGauge = 0;

      // 래그돌 초기 포물선 탄도 (만화처럼 높게 뿅! 튕겨나가 카메라 앞에서 데굴통통!)
      const seatY = (this.cfg.vehicle && this.cfg.vehicle.seatOffsetY) || 1.48;
      const throwSpd = Number(cCfg.ragdollThrowSpeed) || 6.2;
      racer.ragOffX = 0;
      racer.ragOffY = seatY + 0.35;
      racer.ragOffZ = -0.1;
      racer.ragVx = dir * throwSpd * 0.52 * str;
      racer.ragVy = (Number(cCfg.ragdollUpVel) || 10.6) * (0.78 + exag * 0.20) * (fallDur < 1.1 ? 0.80 : 1.0);
      racer.ragVz = -throwSpd * 0.34 * str;
      racer.ragRotZ = 0;
      racer.ragRotVel = dir * (8.5 + Math.random() * 2.5) * (0.75 + exag * 0.25);

      // 작은 시간 손실만 (완전 정지 ❌ → 부드럽게 굴러가며 카메라가 낙상을 또렷하게 추적!)
      const keepRatio = typeof opts.speedMult === "number" ? opts.speedMult : (Number(cCfg.keepSpeedRatio) || 0.42);
      racer.speed = Math.max(racer.speed * keepRatio, 8.5);

      if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
        this.renderer3d.spawnDustBurst(racer.x, 1.3, racer.z, "#fde68a", 6);
      }

      if (racer.isPlayer) {
        this.sfx.crashTumble();
        const lines = cCfg.fallCallouts || ["어어어~ 우당탕! 💫", "에구구~ 데굴데굴! 😵"];
        this.showCallout(reason || lines[Math.floor(Math.random() * lines.length)], Math.min(2.0, fallDur + 0.30));
      }
      return true;
    }

    _rollRandomItem(racer) {
      const enabled = (this.cfg.items || []).filter((it) => it.enabled !== false);
      if (!enabled.length) return null;
      const weights = enabled.map((it) => {
        let w = Math.max(1, Number(it.weight) || 10);
        if (racer.rank >= 3 && (it.category === "boost" || it.id === "coconut_sniper" || it.id === "storm_lightning")) w *= 1.45;
        if (racer.rank === 1 && (it.category === "defense" || it.targetRole === "rear")) w *= 1.35;
        return w;
      });
      const total = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      for (let i = 0; i < enabled.length; i += 1) {
        r -= weights[i];
        if (r <= 0) return enabled[i];
      }
      return enabled[0];
    }

    _activateItem(racer) {
      if (!racer.heldItem || racer.itemRollingTimer > 0) return false;
      const item = racer.heldItem;
      racer.heldItem = null;
      const p = item.params || {};
      const fx = Math.sin(racer.yaw);
      const fz = Math.cos(racer.yaw);

      if (racer.isPlayer) {
        this.sfx.itemUse(item.id);
        this.showCallout(`${item.icon} ${item.name} 발동!`, 1.25);
      }

      if (item.effectType === "speed_boost") {
        racer.boostAddSpeed = Math.max(racer.boostAddSpeed, Number(item.effectValue) || 18);
        racer.boostTimer = Math.max(racer.boostTimer, Number(item.durationSec) || 2.0);
      } else if (item.effectType === "shield") {
        racer.shieldTimer = Math.max(racer.shieldTimer, Number(item.durationSec) || 8.0);
      } else if (item.effectType === "projectile_straight" || item.effectType === "projectile_homing") {
        let targetId = null;
        if (item.effectType === "projectile_homing") {
          if (p.targetRank === 1) {
            const leader = this.racers.find((o) => o !== racer && !o.finished && o.rank === 1) || this.racers.find((o) => o !== racer);
            if (leader) targetId = leader.id;
          } else {
            const ahead = this.racers
              .filter((o) => o !== racer && !o.finished && o.progress > racer.progress)
              .sort((a, b) => a.progress - b.progress)[0];
            if (ahead) targetId = ahead.id;
          }
        }
        this.projectiles.push({
          ownerId: racer.id,
          x: racer.x + fx * 3.0,
          z: racer.z + fz * 3.0,
          vx: fx * (p.speed || 74),
          vz: fz * (p.speed || 74),
          speed: p.speed || 74,
          homing: item.effectType === "projectile_homing",
          targetId,
          turnRate: p.turnRate || 6.2,
          radius: p.radius || 2.5,
          spinSec: Number(item.effectValue) || 1.05,
          life: Number(item.durationSec) || 5.0,
          color: p.color || item.color || "#ef4444",
          icon: item.icon,
        });
      } else if (item.effectType === "global_slow") {
        for (const o of this.racers) {
          if (o === racer || o.finished) continue;
          if (p.aheadOnly && o.progress <= racer.progress) continue;
          if (o.shieldTimer > 0) {
            o.shieldTimer = 0;
            if (o.isPlayer) { this.sfx.shieldBlock(); this.showCallout("🫧 쉴드로 번개 방어!", 1.2); }
            continue;
          }
          o.slowTimer = Math.max(o.slowTimer, Number(item.durationSec) || 2.2);
          o.slowMult = Math.min(o.slowMult, Number(item.effectValue) || 0.65);
          this.triggerRagdollFall(o, "⛈️ 찌릿! 우당탕!", true);
        }
      } else if (item.effectType === "throw_slow_zone") {
        this.hazards.push({
          ownerId: racer.id,
          kind: "slow_zone",
          x: racer.x + fx * 16,
          z: racer.z + fz * 16,
          radius: p.radius || 4.6,
          slowMult: Number(item.effectValue) || 0.60,
          slowDurationSec: p.slowDurationSec || 2.1,
          life: Number(item.durationSec) || 16.0,
          color: p.color || "#78350f",
        });
      } else if (item.effectType === "drop_hazard") {
        this.hazards.push({
          ownerId: racer.id,
          kind: "spin",
          x: racer.x - fx * 3.6,
          z: racer.z - fz * 3.6,
          radius: p.radius || 2.4,
          spinSec: Number(item.effectValue) || 1.05,
          life: Number(item.durationSec) || 18.0,
          color: p.color || "#a3e635",
        });
      } else if (item.effectType === "drop_hazard_row") {
        const cnt = Math.max(1, p.count || 3);
        const spread = p.spread || 4.8;
        const rx = -fz;
        const rz = fx;
        for (let k = 0; k < cnt; k += 1) {
          const frac = cnt === 1 ? 0 : (k / (cnt - 1)) * 2 - 1;
          this.hazards.push({
            ownerId: racer.id,
            kind: "spin",
            x: racer.x - fx * 4.2 + rx * frac * spread,
            z: racer.z - fz * 4.2 + rz * frac * spread,
            radius: p.radius || 2.1,
            spinSec: Number(item.effectValue) || 1.0,
            life: Number(item.durationSec) || 15.0,
            color: p.color || "#f59e0b",
          });
        }
      }

      this._emitHud();
      return true;
    }

    _hitRacer(target, spinSec, icon = "💥") {
      if (target.invulnTimer > 0 || target.finished) return;
      if (target.shieldTimer > 0) {
        target.shieldTimer = 0;
        if (target.isPlayer) {
          this.sfx.shieldBlock();
          this.showCallout("🫧 쉴드로 방어 성공!", 1.2);
        }
        return;
      }
      target.invulnTimer = this.cfg.driving.hitInvulnSec || 2.3;
      const cCfg = this.cfg.comedy || {};
      // 큰 충돌(아이템 적중) 시 귀여운 래그돌 떨어짐 + 자동 복귀 발동!
      if (cCfg.enabled !== false && (spinSec || 1.0) >= (Number(cCfg.bigCollisionThreshold) || 1.0) * 0.85) {
        if (this.triggerRagdollFall(target, `${icon} 우당탕! 데굴데굴! 😵`, true)) return;
      }
      target.spinTimer = Math.max(target.spinTimer, spinSec || 1.0);
      target.dizzyTimer = Math.max(target.dizzyTimer, 1.5);
      target.speed *= (this.cfg.driving.spinKeepSpeedRatio || 0.50);
      if (target.isPlayer) {
        this.sfx.hitSpin();
        this.showCallout(`${icon} 어지러워~ 뱅글뱅글!`, 1.2);
      }
    }

    _updateRacer(r, dtSec) {
      const drv = this.cfg.driving;
      const wCfg = this.cfg.wobble || {};
      const cCfg = this.cfg.comedy || {};
      const offCfg = drv.offroad;
      const driftCfg = drv.drift;
      const sc = r.shapeCfg;

      if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dtSec);
      if (r.chaosSurgeTimer > 0) r.chaosSurgeTimer = Math.max(0, r.chaosSurgeTimer - dtSec);
      if (r.chaosSurgeCd > 0) r.chaosSurgeCd = Math.max(0, r.chaosSurgeCd - dtSec);
      if (r.shieldTimer > 0) r.shieldTimer = Math.max(0, r.shieldTimer - dtSec);
      if (r.slowTimer > 0) {
        r.slowTimer = Math.max(0, r.slowTimer - dtSec);
        if (r.slowTimer <= 0) r.slowMult = 1.0;
      }
      if (r.spinTimer > 0) r.spinTimer = Math.max(0, r.spinTimer - dtSec);
      if (r.invulnTimer > 0) r.invulnTimer = Math.max(0, r.invulnTimer - dtSec);
      if (r.fallCd > 0) r.fallCd = Math.max(0, r.fallCd - dtSec);
      if (r.dizzyTimer > 0) r.dizzyTimer = Math.max(0, r.dizzyTimer - dtSec);
      if (r.panicTimer > 0) r.panicTimer = Math.max(0, r.panicTimer - dtSec);
      if (r.panicCd > 0) r.panicCd = Math.max(0, r.panicCd - dtSec);
      if (r.landSquashTimer > 0) r.landSquashTimer = Math.max(0, r.landSquashTimer - dtSec);
      if (r.swapFxTimer > 0) r.swapFxTimer = Math.max(0, r.swapFxTimer - dtSec);
      if (r.waterExitGrace > 0) r.waterExitGrace = Math.max(0, r.waterExitGrace - dtSec);
      if (r.itemRollingTimer > 0) r.itemRollingTimer = Math.max(0, r.itemRollingTimer - dtSec);

      // ★ 래그돌 떨어짐(느리고 또렷하게!) → 스스로 기어올라 "벌떡!" 재탑승 상태머신!
      if (r.fallState === "falling") {
        r.fallTimer -= dtSec;
        const grav = Number(cCfg.ragdollGravity) || 15.2;
        const bounce = Number(cCfg.ragdollBounce) || 0.56;
        r.ragOffX += r.ragVx * dtSec;
        r.ragOffY += r.ragVy * dtSec;
        r.ragOffZ += r.ragVz * dtSec;
        r.ragVy -= grav * dtSec;
        r.ragRotZ += r.ragRotVel * dtSec;
        if (r.ragOffY <= 0.30) {
          r.ragOffY = 0.30;
          if (r.ragVy < -1.4) {
            r.ragVy = -r.ragVy * bounce;
            r.ragVx *= 0.78;
            r.ragVz *= 0.78;
            r.ragRotVel *= 0.82;
            if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
              this.renderer3d.spawnDustBurst(r.x, 0.35, r.z, "#f8fafc", 5);
            }
            if (r.isPlayer) this.sfx.aigu();
          } else {
            r.ragVy = 0;
            r.ragVx *= Math.exp(-3.2 * dtSec);
            r.ragVz *= Math.exp(-3.2 * dtSec);
            r.ragRotVel *= Math.exp(-2.8 * dtSec);
          }
        }
        // 카메라 정면 시야 안에서 데굴 구르는 모습이 잘 보이도록 반경 유지
        r.ragOffX = clamp(r.ragOffX, -3.8, 3.8);
        r.ragOffZ = clamp(r.ragOffZ, -3.4, 2.0);

        if (r.fallTimer <= 0) {
          // 🔄 예약된 "차 바꿔타기"가 있으면 복귀 순간 서로의 차로 바꿔 탑승!!
          let didSwap = false;
          if (r.pendingSwapPartnerId) {
            const partner = this.racers.find((o) => o.id === r.pendingSwapPartnerId);
            if (partner && !partner.finished) {
              didSwap = this._executeKartSwap(r, partner);
              if (partner.fallState === "falling") {
                partner.fallTimer = Math.min(partner.fallTimer, 0.04);
              }
            } else {
              r.pendingSwapPartnerId = null;
            }
          }
          // 자동으로 기어올라 "벌떡!" 다시 탑승 시작!
          const climbDur = Math.max(0.35, r.customClimbDur || Number(cCfg.climbBackDurationSec) || 1.15);
          r.customClimbDur = null;
          r.fallState = "climbing";
          r.climbTimer = climbDur;
          r.climbMax = climbDur;
          r.climbStartX = r.ragOffX;
          r.climbStartY = r.ragOffY;
          r.climbStartZ = r.ragOffZ;
          if (r.isPlayer && !didSwap && r.swapFxTimer <= 0) {
            const rLines = cCfg.recoverCallouts || ["영차! 벌떡! 다시 탑승! 뿅! ✨"];
            this.showCallout(rLines[Math.floor(Math.random() * rLines.length)], Math.min(1.8, climbDur + 0.35));
          }
        }
      } else if (r.fallState === "climbing") {
        r.climbTimer -= dtSec;
        if (r.climbTimer <= 0) {
          r.fallState = "riding";
          r.driftHopVel = Math.max(r.driftHopVel, 4.2);
          r.landSquashTimer = 0.32;
          if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
            this.renderer3d.spawnDustBurst(r.x, 1.5, r.z, "#fde047", 7);
          }
          if (r.isPlayer) {
            this.sfx.pyongMount();
            this.sfx.dizzyStars();
          }
        }
      }

      // 트랙 투영
      const proj = this.track.projectPoint(r.x, r.z, r.trackIdx);
      r.trackIdx = proj.index;
      r.trackT = proj.t;
      r.lateral = proj.lateral;
      const absLat = Math.abs(r.lateral);
      r.isOffroad = absLat > this.track.halfWidth + 0.5;

      // 1) 조향 입력 결정
      let rawSteer = 0;
      let wantDrift = false;
      if (r.isPlayer && !r.finished) {
        if (this.input.left) rawSteer += 1;
        if (this.input.right) rawSteer -= 1;
        wantDrift = !!this.input.drift && driftCfg.enabled !== false && r.fallState === "riding";
      } else {
        // ★ [수정 4] 경쟁력 있는 스마트 레이싱 AI (코스 에이펙스 공략 + 부스트패드/아이템 탐색 + 코너 드리프트!)
        const diffCfg = (this.cfg.race.aiDifficulties && this.cfg.race.aiDifficulties[this.aiDifficulty]) || {
          speedMult: 1.04, itemUseChance: 0.82, rubberBehind: 0.14, rubberAhead: 0.06, cornerSkill: 0.94, boostPadSeek: 0.82, offroadMistake: 0.02,
        };
        const cornerSkill = typeof diffCfg.cornerSkill === "number" ? diffCfg.cornerSkill : 0.90;
        const seekChance = typeof diffCfg.boostPadSeek === "number" ? diffCfg.boostPadSeek : 0.78;

        r.aiLatChangeCd -= dtSec;
        if (r.aiLatChangeCd <= 0) {
          r.aiLatChangeCd = 1.4 + Math.random() * 1.6;
          const mistake = Math.random() < (diffCfg.offroadMistake || 0.02) ? 1.08 : 0.56;
          r.aiTargetLat = (Math.random() * 2 - 1) * (this.track.halfWidth - 3.0) * mistake;
        }

        // 다가오는 커브 방향을 미리 읽고 인코스(에이펙스) 라인으로 공략! (도로 안쪽 안전 여유 유지)
        const nearP = this.track.sampleAtT(r.trackT + 0.028);
        const farP = this.track.sampleAtT(r.trackT + 0.064);
        const curveYaw = normalizeAngle(farP.yaw - nearP.yaw);
        const safeHalf = Math.max(3.5, this.track.halfWidth - 4.2);
        let desiredLat = clamp(r.aiTargetLat, -safeHalf, safeHalf);
        if (Math.abs(curveYaw) > 0.14) {
          const apexSide = curveYaw > 0 ? -1 : 1; // 좌회전(-rx), 우회전(+rx) 안쪽 공략
          desiredLat = clamp(apexSide * safeHalf * cornerSkill, -safeHalf, safeHalf);
        }

        // 전방 부스트 패드 / 아이템 박스 탐색 (실력 있는 AI가 적극 활용!)
        let tx = nearP.x + nearP.rx * desiredLat;
        let tz = nearP.z + nearP.rz * desiredLat;
        const fwdX0 = Math.sin(r.yaw);
        const fwdZ0 = Math.cos(r.yaw);
        let foundTarget = false;
        if (seekChance > 0.3) {
          let bestDist = 32;
          for (const pad of this.track.boostPads) {
            const ddx = pad.x - r.x;
            const ddz = pad.z - r.z;
            const dist = Math.hypot(ddx, ddz);
            const dot = (ddx * fwdX0 + ddz * fwdZ0) / Math.max(0.1, dist);
            if (dist > 3.5 && dist < bestDist && dot > 0.78) {
              bestDist = dist;
              tx = pad.x;
              tz = pad.z;
              foundTarget = true;
            }
          }
          if (!foundTarget && !r.heldItem) {
            let boxDist = 26;
            for (const box of this.track.itemBoxes) {
              if (!box.active) continue;
              const ddx = box.x - r.x;
              const ddz = box.z - r.z;
              const dist = Math.hypot(ddx, ddz);
              const dot = (ddx * fwdX0 + ddz * fwdZ0) / Math.max(0.1, dist);
              if (dist > 3.5 && dist < boxDist && dot > 0.82) {
                boxDist = dist;
                tx = box.x;
                tz = box.z;
              }
            }
          }
        }

        const desiredYaw = Math.atan2(tx - r.x, tz - r.z);
        const dYaw = normalizeAngle(desiredYaw - r.yaw);
        rawSteer = clamp(dYaw * (2.6 + cornerSkill * 0.65), -1, 1);

        // 급커브에서만 안전하게 AI 드리프트 (도로 밖 이탈 방지 + 확실한 미니부스트!)
        wantDrift = driftCfg.enabled !== false && r.fallState === "riding" && absLat < safeHalf - 1.2
          && cornerSkill >= 0.90 && Math.abs(curveYaw) > 0.38 && Math.abs(dYaw) > 0.24 && r.speed > 18;

        if (!r.finished && r.heldItem && r.itemRollingTimer <= 0 && this.cfg.race.aiItemUse.enabled) {
          r.aiItemCd -= dtSec;
          if (r.aiItemCd <= 0 && this.aiGlobalItemCd <= 0) {
            if (Math.random() < (diffCfg.itemUseChance || 0.80)) {
              this._activateItem(r);
              this.aiGlobalItemCd = this.cfg.race.aiItemUse.globalCooldownSec || 2.4;
            }
            r.aiItemCd = 1.6 + Math.random() * 1.8;
          }
        }
      }

      // 2) ★ kkoryong_kart 정밀 조향 입력 보간 (눌렀을 때 또렷하게 상승, 떼면 깔끔하게 중앙 복귀!)
      const steerCfg = drv.steering || {};
      const interpSpd = Number(steerCfg.interpSpeed) || Number(drv.steerInterpSpeed) || 4.4;
      const returnSpd = Number(steerCfg.returnSpeed) || Number(drv.steerReturnSpeed) || 7.2;
      const hasSteerInput = Math.abs(rawSteer) > 0.02;
      const rate = hasSteerInput ? interpSpd : returnSpd;
      r.steerValue += (rawSteer - r.steerValue) * (1 - Math.exp(-rate * dtSec));
      if (!hasSteerInput && Math.abs(r.steerValue) < 0.004) r.steerValue = 0;

      // 3) ★ 6세+ 친화 최고속도 (쉬움 모드 시 플레이어도 부드럽게 감속) + 선택 드리프트
      const activeDiff = (this.cfg.race.aiDifficulties && this.cfg.race.aiDifficulties[this.aiDifficulty]) || {
        playerSpeedMult: 1.0, speedMult: 1.01, rubberBehind: 0.14, rubberAhead: 0.05,
      };
      const smCfg = this.cfg.shapeMotion || {};
      const gSpeedScale = typeof smCfg.globalSpeedScale === "number" ? smCfg.globalSpeedScale : 1.0;
      const gWaddleScale = typeof smCfg.globalWaddleScale === "number" ? smCfg.globalWaddleScale : 1.0;
      const gBounceScale = typeof smCfg.globalBounceScale === "number" ? smCfg.globalBounceScale : 1.0;
      const gJitterScale = typeof smCfg.globalJitterScale === "number" ? smCfg.globalJitterScale : 1.0;
      const shapeSpeedMult = 1 + ((sc.speedMult || 1.0) - 1) * gSpeedScale;
      const baseMaxRaw = Number(drv.maxSpeed) || Number(drv.baseSpeed) || 28.0;
      const diffPlayerMult = r.isPlayer ? (Number(activeDiff.playerSpeedMult) || 1.0) : 1.0;
      const baseMax = baseMaxRaw * diffPlayerMult * shapeSpeedMult * (1 + r.qualSpeedBonus);

      if (wantDrift && !r.drifting && r.speed >= baseMax * (driftCfg.minSpeedRatio || 0.38) && Math.abs(r.steerValue) > 0.12 && r.fallState === "riding" && r.spinTimer <= 0) {
        r.drifting = true;
        r.driftDir = r.steerValue > 0 ? 1 : -1;
        r.driftGauge = 0;
        r.driftHopVel = driftCfg.hopVel || 4.8;
        if (r.isPlayer) this.sfx.driftHop();
      } else if (r.drifting && (!wantDrift || r.speed < 6 || r.fallState !== "riding" || r.spinTimer > 0)) {
        const levels = driftCfg.boostLevels || [];
        let best = null;
        for (const lv of levels) {
          if (r.driftGauge >= lv.minGauge) best = lv;
        }
        if (best && r.fallState === "riding" && r.spinTimer <= 0) {
          r.boostAddSpeed = Math.max(r.boostAddSpeed, best.addSpeed);
          r.boostTimer = Math.max(r.boostTimer, best.durationSec);
          if (r.isPlayer) {
            this.sfx.boost(best.level);
            this.showCallout(`⚡ ${best.name}`, 1.05);
          }
        }
        r.drifting = false;
        r.driftDir = 0;
        r.driftGauge = 0;
      }
      if (r.drifting) {
        const inner = (r.steerValue * r.driftDir) > 0 ? Math.abs(r.steerValue) : 0;
        const driftChargeMult = Number(sc.driftChargeMult) || 1.0;
        r.driftGauge = clamp(r.driftGauge + ((driftCfg.chargeRate || 0.72) + inner * (driftCfg.steerBonusCharge || 0.40)) * driftChargeMult * dtSec, 0, 1.0);
        if (r.driftGauge > 0.35 && Math.random() < 0.25 && this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
          this.renderer3d.spawnDustBurst(r.x, 0.4, r.z, r.driftGauge > 0.65 ? "#fb923c" : "#38bdf8", 1);
        }
      }

      // 4) ★ 모양별 차별화 움직임 엔진 (동그라미 매끈 / 네모 4박자 덜컹 / 세모 3박자 불규칙 톡톡 / 발·다리 좌우 대뒤뚱 / 스프링 통통 점프!)
      const gWob = Number(wCfg.globalScale) || 1.0;
      const stab = clamp((sc.stability || 0.75) + r.qualStabBonus, 0.25, 0.99);
      const speedNorm = clamp(r.speed / Math.max(1, baseMax), 0, 1.4);
      const offWobMult = r.isOffroad ? (offCfg.offroadWobbleMult || 1.38) : 1.0;
      const waddleFreq = Number(sc.waddleFreq) || Number(sc.wobbleFreq) || 5.5;
      const rawWaddleAmp = typeof sc.waddleAmp === "number" ? sc.waddleAmp : (Number(sc.wobbleAmp) || 0.35);
      const waddleStrength = rawWaddleAmp * gWob * gWaddleScale * offWobMult * (0.28 + speedNorm * 0.92);
      const bounceAmp = (typeof sc.bounceAmp === "number" ? sc.bounceAmp : (Number(sc.hopHeight) || 0)) * gWob * gBounceScale * clamp(speedNorm * 1.15, 0, 1.25);
      const swayAmp = (Number(sc.waddleSwayX) || 0) * gWob * gWaddleScale * clamp(speedNorm * 1.1, 0, 1.25);
      const strideScale = (Number(sc.strideAmp) || 0) * gWob * gWaddleScale * clamp(speedNorm, 0, 1.25);
      const pulseAmp = (Number(sc.speedPulseAmp) || 0) * clamp(speedNorm, 0, 1.15);
      const squashAmp = (Number(sc.chassisSquashAmp) || 0) * gBounceScale * clamp(speedNorm, 0, 1.15);
      const pattern = sc.bouncePattern || "smooth";

      r.wobblePhase += dtSec * waddleFreq * (0.35 + speedNorm * 0.95);
      const cornerTilt = -r.steerValue * (0.12 + (1 - stab) * 0.28) * speedNorm;
      let targetHopY = 0;
      let targetSquash = 1.0;
      let targetSpeedPulse = 1.0;
      let targetSwayX = 0;
      let intentionalRoll = 0;

      if (r.fallState === "riding" && speedNorm > 0.08) {
        if (pattern === "smooth") {
          // 🛞 동그라미: 비단처럼 매끈! 흔들림·바운스 거의 0
          intentionalRoll = Math.sin(r.wobblePhase) * waddleStrength * 0.22;
          r.wobblePitch = 0;
          targetHopY = 0;
          targetSwayX = 0;
          targetSquash = 1.0;
          targetSpeedPulse = 1.0;
        } else if (pattern === "square_clunk") {
          // 🔲 네모: 각진 4박자 덜컹! 덜컹! 상하 바운스 + 둔탁한 속도 맥동
          const clunk4 = Math.abs(Math.sin(r.wheelSpin * 2.0));
          targetHopY = Math.pow(clunk4, 0.72) * bounceAmp;
          intentionalRoll = Math.sin(r.wheelSpin * 2.0) * waddleStrength * 0.42;
          r.wobblePitch = (clunk4 - 0.48) * 0.44 * strideScale;
          targetSwayX = Math.sin(r.wheelSpin * 2.0) * swayAmp;
          targetSquash = 1 + (0.48 - clunk4) * squashAmp;
          targetSpeedPulse = 1 - pulseAmp * (clunk4 - 0.36);
        } else if (pattern === "triangle_jitter") {
          // △ 세모: 3박자 비대칭 불규칙 톡! 쿵-탁! 튐
          const tp = r.wheelSpin * 1.5;
          const asym = 0.72 + 0.38 * Math.sin(tp * 2.37 + 0.7);
          const triH = Math.max(0, Math.abs(Math.sin(tp)) * asym);
          targetHopY = triH * bounceAmp;
          intentionalRoll = (Math.sin(tp * 1.15) * 0.68 + Math.sin(tp * 2.65) * 0.42) * waddleStrength * 0.48;
          r.wobblePitch = (Math.cos(tp * 2.1) * 0.46 + Math.sin(tp * 3.3) * 0.18) * strideScale;
          targetSwayX = Math.sin(tp * 1.7 + 0.5) * swayAmp;
          targetSquash = 1 + (0.45 - Math.min(1, triH)) * squashAmp;
          targetSpeedPulse = 1 + pulseAmp * Math.sin(tp * 2.3);
        } else if (pattern === "waddle_step") {
          // 🦵 발·다리 / 🕷️ 6발: 압도적 좌우 뒤뚱(Waddle) + 성큼성큼 횡이동 + 발걸음 리듬!
          const stepSin = Math.sin(r.wobblePhase);
          const stepAbs = Math.abs(stepSin);
          intentionalRoll = stepSin * waddleStrength * 0.50;
          targetSwayX = stepSin * swayAmp;
          targetHopY = stepAbs * bounceAmp;
          r.wobblePitch = Math.cos(r.wobblePhase * 2.0) * 0.36 * strideScale;
          targetSquash = 1 + (0.40 - stepAbs) * squashAmp;
          targetSpeedPulse = 1 + pulseAmp * (stepAbs - 0.45);
        } else if (pattern === "spring_boing") {
          // 🌀 스프링: 통! 통! 큰 포물선 하이점프 + 착지 찌그러짐 & 탄성 발사 가속!
          const bFreq = Number(sc.bounceFreq) || Number(sc.hopFreq) || 2.35;
          r.bouncePhase += dtSec * bFreq * (0.45 + speedNorm * 0.75);
          const cyc = r.bouncePhase % 1.0;
          const cycNum = Math.floor(r.bouncePhase);
          if (cycNum > r.prevBounceCycle) {
            r.prevBounceCycle = cycNum;
            if (r.isPlayer) this.sfx.boing();
            if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
              this.renderer3d.spawnDustBurst(r.x, 0.3, r.z, "#e9d5ff", 3);
            }
          }
          const arc = Math.sin(cyc * Math.PI);
          targetHopY = Math.pow(Math.max(0, arc), 0.82) * bounceAmp;
          intentionalRoll = Math.sin(r.wobblePhase) * waddleStrength * 0.34;
          r.wobblePitch = (cyc < 0.35 ? -0.35 : 0.25) * Math.sin(cyc * Math.PI) * strideScale;
          targetSwayX = Math.sin(r.wobblePhase) * swayAmp;
          targetSquash = arc < 0.22
            ? (1 - squashAmp * (1 - arc / 0.22))
            : (1 + squashAmp * 0.65 * Math.sin(arc * Math.PI));
          // 착지 순간 탄성 추진(+) · 최고점 부유(-)가 균형 맞아 평균 속도는 스프링 고유 속도를 유지!
          targetSpeedPulse = 1 + pulseAmp * (arc < 0.32 ? 0.55 : -0.26);
        } else if (pattern === "star_grip") {
          // ⭐ 별바퀴: 5박자 톱니 경쾌한 그립 톡톡
          const g5 = Math.abs(Math.sin(r.wheelSpin * 2.5));
          targetHopY = g5 * bounceAmp;
          intentionalRoll = Math.sin(r.wobblePhase) * waddleStrength * 0.35;
          r.wobblePitch = Math.cos(r.wheelSpin * 5.0) * 0.22 * strideScale;
          targetSwayX = Math.sin(r.wobblePhase) * swayAmp;
          targetSquash = 1 + (0.5 - g5) * squashAmp;
          targetSpeedPulse = 1 + pulseAmp * (0.5 - g5);
        } else {
          // 💥 카오스: 제멋대로 다중주파수 대폭소 뒤뚱 + 불규칙 점프!
          const cw = Math.abs(Math.sin(r.wobblePhase * 0.72) * Math.cos(r.wobblePhase * 1.19 + 0.4));
          targetHopY = cw * bounceAmp * 1.25;
          intentionalRoll = (Math.sin(r.wobblePhase) * 0.65 + Math.cos(r.wobblePhase * 1.83) * 0.42) * waddleStrength * 0.48;
          r.wobblePitch = Math.sin(r.wobblePhase * 2.3) * 0.42 * strideScale;
          targetSwayX = Math.sin(r.wobblePhase * 0.95) * swayAmp;
          targetSquash = 1 + (0.35 - cw) * squashAmp;
          targetSpeedPulse = 1 + pulseAmp * Math.sin(r.wobblePhase * 1.6);
        }
      } else {
        r.wobblePitch *= Math.exp(-10 * dtSec);
      }

      r.wobbleRoll = intentionalRoll + cornerTilt;
      r.waddleSwayX += (targetSwayX - r.waddleSwayX) * (1 - Math.exp(-16 * dtSec));
      r.chassisSquash += (targetSquash - r.chassisSquash) * (1 - Math.exp(-18 * dtSec));
      r.effectiveSpeedPulse = targetSpeedPulse;
      r.hopY = r.fallState === "riding" ? targetHopY : r.hopY * Math.exp(-12 * dtSec);

      // ★ 이유 있는 낙상 판정 (모양의 개성 뒤뚱이 평지 랜덤 자빠짐을 유발하지 않도록 오프로드 과조향·극단 코너만 감시!)
      if (cCfg.enabled !== false && r.fallState === "riding" && !r.finished && r.speed > 11) {
        const flipRad = ((Number(cCfg.flipAngleThresholdDeg) || 48) * Math.PI) / 180;
        const holdNeed = Math.max(0.6, Number(cCfg.oversteerFallHoldSec) || 1.25);
        const unstableOversteer = (stab < 0.65 && r.isOffroad && Math.abs(r.steerValue) > 0.72);
        const extremeOffroadTilt = r.isOffroad && Math.abs(r.wobbleRoll) >= flipRad;

        if (unstableOversteer || extremeOffroadTilt) {
          r.oversteerRiskSec = (r.oversteerRiskSec || 0) + dtSec;
        } else {
          r.oversteerRiskSec = Math.max(0, (r.oversteerRiskSec || 0) - dtSec * 1.8);
        }

        // 넘어지기 전 명확한 "어어어~ 기울어진다!" 예고 경고
        const nearTip = r.oversteerRiskSec >= holdNeed * 0.45;
        if (cCfg.panicWobbleEnabled !== false && nearTip && r.panicCd <= 0) {
          r.panicTimer = 0.70;
          r.panicCd = 2.4;
          if (r.isPlayer) {
            this.sfx.uhOh();
            const pLines = cCfg.panicCallouts || ["어어어~ 너무 꺾었다! 기우뚱! 💦"];
            if (this.calloutTimer <= 0) this.showCallout(pLines[Math.floor(Math.random() * pLines.length)], 0.90);
          }
        }

        // 명확한 원인(불안정 탈것 이탈 과조향 지속 OR 설정된 randomFallEnabled===true)일 때만 넘어짐!
        if (r.fallCd <= 0 && r.oversteerRiskSec >= holdNeed) {
          r.oversteerRiskSec = 0;
          this.triggerRagdollFall(r, "🌀 너무 꺾어서 중심 잃고 꽈당! 데굴!", false);
        } else if (cCfg.randomFallEnabled === true && r.fallCd <= 0) {
          const pFall = (sc.tumbleChancePerSec || 0.02) * gWob * (1.35 - stab * 0.65) * dtSec;
          if (Math.random() < pFall) this.triggerRagdollFall(r);
        }
      } else {
        r.oversteerRiskSec = 0;
      }

      if (r.driftHopY > 0 || r.driftHopVel > 0) {
        r.driftHopY += r.driftHopVel * dtSec;
        r.driftHopVel -= (driftCfg.gravity || 25.0) * dtSec;
        if (r.driftHopY <= 0) { r.driftHopY = 0; r.driftHopVel = 0; }
      }

      if ((sc.chaosSurgeChance || 0) > 0 && r.chaosSurgeCd <= 0 && r.fallState === "riding" && !r.finished) {
        if (Math.random() < sc.chaosSurgeChance * dtSec) {
          r.chaosSurgeTimer = wCfg.chaosSurgeDurSec || 1.2;
          r.chaosSurgeCd = wCfg.chaosSurgeCooldownSec || 6.0;
          if (r.isPlayer) {
            this.sfx.boost(1);
            this.showCallout("💥 엉뚱 터보 발동!! 까르르~", 1.15);
          }
        }
      }

      // 5) ★ kkoryong_kart 정밀 조향 + 모양별 핸들링(turnRateMult · steerJitter · lateralWiggle) 차별화!
      const lowSpdF = Number(steerCfg.lowSpeedSteerFactor) || Number(drv.lowSpeedSteerFactor) || 1.15;
      const highSpdF = Number(steerCfg.highSpeedSteerFactor) || Number(drv.highSpeedSteerFactor) || 0.78;
      const steerExp = Number(steerCfg.steerExponent) || 1.28;
      const shapeTurnMult = Number(sc.turnRateMult) || 1.0;
      const maxTurnRate = (Number(steerCfg.maxTurnRate) || Number(drv.maxTurnRate) || 1.55) * shapeTurnMult;
      const driftMaxTurn = (Number(steerCfg.driftMaxTurnRate) || ((Number(steerCfg.maxTurnRate) || 1.55) * (driftCfg.turnRateMult || 1.52))) * shapeTurnMult;
      const turnSmooth = Number(steerCfg.turnRateSmoothing) || 7.5;
      const straightAssist = typeof steerCfg.straightAssist === "number" ? steerCfg.straightAssist : (Number(drv.gentleRoadAlign) || 0.14);

      const shapedSteer = Math.sign(r.steerValue) * Math.pow(Math.abs(r.steerValue), steerExp);
      const moveGate = clamp(r.speed / 3.5, 0.14, 1.0);
      const spdFactor = lowSpdF + (highSpdF - lowSpdF) * clamp(speedNorm, 0, 1);

      // 모양별 주행 흔들림 & 까다로운 핸들링 (동그라미≈0, 발·다리 뒤뚱 스웨이, 세모·카오스 톡톡 튐!)
      const wiggleDamp = (r.isPlayer && hasSteerInput) ? 0.48 : 0.85;
      const wiggleYaw = Math.sin(r.wobblePhase * 1.05) * (sc.lateralWiggle || 0.14) * gWob * gWaddleScale * 0.36 * speedNorm * wiggleDamp;
      const jitterAmp = (Number(sc.steerJitter) || 0) * gJitterScale;
      const jitterYaw = jitterAmp > 0
        ? (Math.sin(r.wobblePhase * 1.37) * 0.62 + Math.sin(r.wobblePhase * 2.91 + 0.8) * 0.38) * jitterAmp * 0.44 * speedNorm * (r.isPlayer ? 1.0 : 0.55)
        : 0;

      let targetTurn = 0;
      let lateralSlideVel = 0;
      let targetSlip = 0;

      if (r.drifting && r.driftDir !== 0) {
        const align = r.steerValue * r.driftDir; // +1 = 안쪽 급커브, -1 = 바깥 카운터스티어
        const dMult = Number(driftCfg.driftSteerMult) || 1.18;
        const turnFactor = align >= 0
          ? (0.44 + align * 0.54) * dMult
          : Math.max(0.08, 0.44 + align * 0.34) * dMult;
        targetTurn = clamp(r.driftDir * driftMaxTurn * turnFactor * moveGate, -driftMaxTurn, driftMaxTurn);
        lateralSlideVel = r.driftDir * r.speed * (Number(driftCfg.lateralSlide) || 0.28) * 0.24;
        targetSlip = r.driftDir * (((Number(driftCfg.slipAngleDeg) || 30) * Math.PI) / 180);
      } else {
        targetTurn = clamp(shapedSteer * maxTurnRate * spdFactor * moveGate, -maxTurnRate, maxTurnRate) + wiggleYaw + jitterYaw;
        targetSlip = shapedSteer * 0.08 + Math.sin(r.wobblePhase) * (Number(sc.waddleSwayX) || 0) * 0.08 * speedNorm;
      }

      // ★ 벽 없는 코스 + [V13] 호안끼엠 호수 풍덩·수영 탈출 유도!
      const lakeCfg = drv.lakeSwim || {};
      const lakeActive = lakeCfg.enabled !== false && (!this.cfg.environment || this.cfg.environment.lakeEnabled !== false)
        && this.track.lakePoly && this.track.lakePoly.length >= 3;
      const softStart = offCfg.softReturnStartOffset || 14.0;
      if (r.inWater) {
        // 🏊 물속: 플레이어가 ◀/▶로 자유롭게 방향을 틀어 나올 수 있고, 조향 안 하거나 오래 있으면 부드럽게 육지로 유도!
        const swimTurnMult = Number(lakeCfg.swimTurnMult) || 1.28;
        targetTurn *= swimTurnMult;
        const shorePt = proj.point;
        const toShoreYaw = Math.atan2(shorePt.x - r.x, shorePt.z - r.z);
        const shoreDiff = normalizeAngle(toShoreYaw - r.yaw);
        const maxSwimSec = Number(lakeCfg.maxSwimSec) || 5.5;
        const autoAssist = typeof lakeCfg.autoShoreAssist === "number" ? lakeCfg.autoShoreAssist : 0.58;
        const urgency = r.swimTimer >= maxSwimSec * 0.65 ? 1.85 : (!r.isPlayer ? 1.75 : (hasSteerInput ? 0.18 : 1.0));
        targetTurn += clamp(shoreDiff * 2.2, -1.9, 1.9) * autoAssist * urgency;
      } else if (absLat > softStart) {
        // 오른쪽(구시가지 건물 쪽)은 부드럽게 도로로 안내, 왼쪽(호수 쪽)은 호수 입수 가능하도록 안내 대폭 완화!
        const goingToLake = lakeActive && r.lateral < 0;
        if (!goingToLake) {
          const overRatio = clamp((absLat - softStart) / Math.max(3, (offCfg.maxRoamOffset || 22.5) - softStart), 0, 1);
          const inwardPt = this.track.sampleAtT(r.trackT + 0.026);
          const backYaw = Math.atan2(inwardPt.x - r.x, inwardPt.z - r.z);
          const backDiff = normalizeAngle(backYaw - r.yaw);
          targetTurn += clamp(backDiff * 2.0, -1.65, 1.65) * (offCfg.softReturnTurnRate || 1.35) * overRatio;
        }
      }

      // 프레임 독립 각속도 댐핑 → 순간이동 스냅 0%, 부드러운 곡선 주행!
      r.turnRate += (targetTurn - r.turnRate) * (1 - Math.exp(-turnSmooth * dtSec));
      let yawDelta = r.turnRate * dtSec;

      // 직진 중(조향 입력 없을 때만) 미세 도로 정렬 보조
      if (r.isPlayer && !hasSteerInput && !r.drifting && r.fallState === "riding" && straightAssist > 0 && r.speed > 5) {
        const roadDiff = normalizeAngle(proj.point.yaw - r.yaw);
        if (Math.abs(roadDiff) < 0.48) {
          yawDelta += clamp(roadDiff * straightAssist * 3.8, -0.32, 0.32) * dtSec;
        }
      }

      r.yaw = normalizeAngle(r.yaw + yawDelta);
      r.visualSlipYaw += (targetSlip - r.visualSlipYaw) * (1 - Math.exp(-8.5 * dtSec));

      // 6) ★ 자동 전진 목표 속도 & 공정한 모양별 AI 밸런스 (AI도 자기 모양 속도를 그대로 따름 — 동그라미 > 발·스프링 > 네모·세모!)
      let targetSpeed = baseMax;
      if (!r.isPlayer) {
        // AI는 실제 탑승한 모양의 speedMult를 공정하게 적용! (느린 모양이 동그라미를 직선에서 무작정 추월하는 불공정 제거!)
        const rawAiShape = sc.speedMult || 1.0;
        const aiShapeMult = 1 + (rawAiShape - 1) * gSpeedScale;
        const aiQualParity = clamp(r.qualSpeedBonus || 0, -0.02, 0.03);
        const aiGlobalMult = typeof this.cfg.race.aiSpeedGlobalMult === "number" ? this.cfg.race.aiSpeedGlobalMult : 1.0;
        const skillMult = 1 + (r.aiSkillOffset || 0);
        targetSpeed = baseMaxRaw * (Number(activeDiff.playerSpeedMult) || 0.98) * aiShapeMult * (1 + aiQualParity) * (activeDiff.speedMult || 0.97) * aiGlobalMult * skillMult;

        // 양방향 러버밴딩 (플레이어가 뒤처지면 AI가 살짝 기다려줘 역전 가능, 크게 앞서면 AI가 은근히 추격!)
        if (this.player && !this.player.finished) {
          const rbStr = typeof this.cfg.race.rubberBandStrength === "number" ? this.cfg.race.rubberBandStrength : 1.0;
          const gap = r.progress - this.player.progress; // 음수=AI 뒤처짐, 양수=AI 앞섬
          if (gap < -0.03 && rbStr > 0) {
            const behindRatio = clamp((-gap - 0.03) / 0.18, 0, 1);
            targetSpeed *= (1 + (activeDiff.rubberBehind || 0.09) * behindRatio * rbStr);
          } else if (gap > 0.02 && rbStr > 0) {
            const aheadRatio = clamp((gap - 0.02) / 0.16, 0, 1);
            targetSpeed *= (1 - (activeDiff.rubberAhead || 0.11) * aheadRatio * rbStr);
          }
        }
      }

      if (r.inWater) {
        // 🏊 호수 수영 페널티 속도 (확실한 시간 손해! 단 maxSwimSec 초과 시 해안 추진으로 절대 갇히지 않음)
        const swimMult = typeof lakeCfg.swimSpeedMult === "number" ? lakeCfg.swimSpeedMult : 0.44;
        const maxSwimSec = Number(lakeCfg.maxSwimSec) || 5.5;
        const escapeBoost = r.swimTimer >= maxSwimSec ? 1.45 : 1.0;
        targetSpeed *= clamp(swimMult * escapeBoost, 0.25, 0.78);
      } else if (r.isOffroad) {
        const resist = clamp(sc.offroadResist || 0.06, 0, 0.25);
        const baseGrass = absLat > this.track.halfWidth + 6.5
          ? (offCfg.farGrassSpeedMult || 0.62)
          : (offCfg.grassSpeedMult || 0.74);
        targetSpeed *= Math.min(0.95, baseGrass + resist);
      }

      if (r.drifting) targetSpeed *= (driftCfg.speedKeep || 0.92);
      if (r.fallState === "riding") targetSpeed *= (r.effectiveSpeedPulse || 1.0);
      if (r.slowTimer > 0) targetSpeed *= r.slowMult;
      if (r.fallState === "falling") targetSpeed *= (Number(cCfg.keepSpeedRatio) || 0.42);
      else if (r.fallState === "climbing") targetSpeed *= (Number(cCfg.climbSpeedRatio) || 0.72);
      if (r.spinTimer > 0) targetSpeed *= (drv.spinKeepSpeedRatio || 0.50);
      if (r.boostTimer > 0) targetSpeed += r.boostAddSpeed;
      if (r.chaosSurgeTimer > 0) targetSpeed += (wCfg.chaosSurgeAddSpeed || 10.0);

      const accelMult = Number(sc.accelMult) || 1.0;
      const accel = (r.speed < targetSpeed) ? ((Number(drv.accelRate) || 14.5) * accelMult) : 18.0;
      if (r.speed < targetSpeed) r.speed = Math.min(targetSpeed, r.speed + accel * dtSec);
      else r.speed = Math.max(targetSpeed, r.speed - accel * dtSec);

      const fwdX = Math.sin(r.yaw);
      const fwdZ = Math.cos(r.yaw);
      // 넉백 속도 자연 감쇠 적용 (카트 충돌 시 톡! 튕겨나가는 손맛!)
      if (Math.abs(r.knockVx) > 0.05 || Math.abs(r.knockVz) > 0.05) {
        r.x += r.knockVx * dtSec;
        r.z += r.knockVz * dtSec;
        const kDecay = Math.exp(-6.5 * dtSec);
        r.knockVx *= kDecay;
        r.knockVz *= kDecay;
      } else {
        r.knockVx = 0;
        r.knockVz = 0;
      }
      r.x += (fwdX * r.speed - fwdZ * lateralSlideVel) * dtSec;
      r.z += (fwdZ * r.speed + fwdX * lateralSlideVel) * dtSec;
      r.wheelSpin += r.speed * dtSec * 0.65;

      // 🔊 [V16] 주행 바퀴 구르는 소리 (모양별 차별화: 동글 매끈 / 네모 덜컹 / 세모 톡탁 / 발다리 뽀짝 / 스프링 띠용!)
      if (r.isPlayer && r.fallState === "riding" && !r.inWater && !r.finished && r.speed > 4.2) {
        const dCfg = (this.cfg.audio && this.cfg.audio.categories && this.cfg.audio.categories.drive) || {};
        const baseTick = typeof dCfg.tickIntervalSec === "number" ? Math.max(0.14, dCfg.tickIntervalSec) : 0.24;
        const speedRatio = clamp(r.speed / Math.max(10, baseMaxRaw), 0.15, 1.35);
        const shapePace = r.shapeId === "legs" || r.shapeId === "spider" ? 0.85
          : (r.shapeId === "square" || r.shapeId === "triangle" ? 0.92 : (r.shapeId === "spring" ? 1.15 : 1.05));
        this.driveSfxTimer -= dtSec;
        if (this.driveSfxTimer <= 0) {
          this.driveSfxTimer = (baseTick * shapePace) / Math.max(0.55, speedRatio);
          if (this.sfx && typeof this.sfx.driveRoll === "function") {
            this.sfx.driveRoll(r.shapeId, speedRatio, r.isOffroad, r.drifting);
          }
        }
      }

      // 건물 쪽은 maxRoamOffset, 호수 쪽은 maxLakeRoamOffset까지 허용해 실제로 호수에 풍덩 입수 가능!
      const maxRightRoam = offCfg.maxRoamOffset || 22.5;
      const maxLeftRoam = lakeActive ? (Number(lakeCfg.maxLakeRoamOffset) || 62.0) : maxRightRoam;
      const postProj = this.track.projectPoint(r.x, r.z, r.trackIdx);
      if (postProj.lateral > maxRightRoam) {
        r.x = postProj.point.x + postProj.point.rx * maxRightRoam;
        r.z = postProj.point.z + postProj.point.rz * maxRightRoam;
      } else if (postProj.lateral < -maxLeftRoam) {
        r.x = postProj.point.x - postProj.point.rx * maxLeftRoam;
        r.z = postProj.point.z - postProj.point.rz * maxLeftRoam;
      }

      // 🌊 [V13] 호안끼엠 호수 풍덩 입수 · 어푸어푸 수영 · 육지 탈출 상태 전이!
      if (lakeActive && !r.finished) {
        const nowInLake = this.track.isPointInLake(r.x, r.z);
        if (!r.inWater && nowInLake && r.waterExitGrace <= 0) {
          r.inWater = true;
          r.swimTimer = 0;
          r.swimPaddleCd = 0.22;
          r.swimCount = (r.swimCount || 0) + 1;
          r.drifting = false;
          r.driftDir = 0;
          r.driftGauge = 0;
          r.boostTimer = 0;
          r.speed *= 0.45;
          if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
            this.renderer3d.spawnDustBurst(r.x, 0.35, r.z, "#38bdf8", 8);
            this.renderer3d.spawnDustBurst(r.x, 0.55, r.z, "#ffffff", 6);
          }
          if (r.isPlayer) {
            if (typeof this.sfx.waterSplash === "function") this.sfx.waterSplash();
            const sLines = lakeCfg.splashCallouts || ["💦 풍덩!! 호수에 빠졌다! 어푸어푸 수영해서 나오자! 🏊"];
            this.showCallout(sLines[Math.floor(Math.random() * sLines.length)], 2.2);
          }
        } else if (r.inWater && nowInLake) {
          r.swimTimer += dtSec;
          r.swimPaddleCd -= dtSec;
          if (r.swimPaddleCd <= 0) {
            r.swimPaddleCd = Number(lakeCfg.paddleIntervalSec) || 0.52;
            if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
              this.renderer3d.spawnDustBurst(r.x, 0.20, r.z, "#e0f2fe", 4);
            }
            if (r.isPlayer && typeof this.sfx.waterPaddle === "function") this.sfx.waterPaddle();
          }
        } else if (r.inWater && !nowInLake) {
          r.inWater = false;
          r.swimTimer = 0;
          r.waterExitGrace = Number(lakeCfg.reenterGraceSec) || 1.4;
          r.driftHopVel = Math.max(r.driftHopVel, 5.4);
          r.landSquashTimer = 0.32;
          if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
            this.renderer3d.spawnDustBurst(r.x, 0.85, r.z, "#bae6fd", 9);
          }
          if (r.isPlayer) {
            if (typeof this.sfx.waterExit === "function") this.sfx.waterExit();
            const eLines = lakeCfg.exitCallouts || ["🌊 푸하! 육지 탈출! 물 털고 다시 달려!! 💪"];
            this.showCallout(eLines[Math.floor(Math.random() * eLines.length)], 1.6);
          }
        }
      } else if (r.inWater) {
        r.inWater = false;
        r.swimTimer = 0;
      }

      // 7) 랩 & 진행률 (절반 이상 주행 후 결승선 통과 시에만 랩 증가 — 출발선 오판 0%!)
      const newT = postProj.t;
      if (newT >= 0.42 && newT <= 0.68) {
        r.passedHalfLap = true;
      }
      const deltaT = newT - r.lastT;
      if (deltaT < -0.5 && r.passedHalfLap) {
        r.passedHalfLap = false;
        r.lap += 1;
        if (r.isPlayer && r.lap <= this.cfg.race.laps) {
          this.sfx.lap();
          this.showCallout(r.lap === this.cfg.race.laps ? "🔥 파이널 랩!!" : `🏁 LAP ${r.lap} / ${this.cfg.race.laps}`, 1.4);
        }
        if (r.lap > this.cfg.race.laps && !r.finished) {
          r.finished = true;
          r.finishTime = this.raceTime;
          if (r.isPlayer) this._finishRace();
        }
      }
      r.lastT = newT;
      r.progress = (r.lap - 1) + newT;

      // 8) 부스트 패드
      for (const pad of this.track.boostPads) {
        if (Math.hypot(r.x - pad.x, r.z - pad.z) < 4.2) {
          r.boostAddSpeed = Math.max(r.boostAddSpeed, drv.boostPadAddSpeed || 18.5);
          r.boostTimer = Math.max(r.boostTimer, drv.boostPadDurationSec || 1.20);
          if (r.isPlayer) this.sfx.boost(1);
        }
      }

      // 9) 아이템 박스
      const pickR = (this.cfg.race.itemBoxes && this.cfg.race.itemBoxes.pickupRadius) || 3.8;
      for (const box of this.track.itemBoxes) {
        if (!box.active) continue;
        if (Math.hypot(r.x - box.x, r.z - box.z) <= pickR) {
          box.active = false;
          box.respawnTimer = (this.cfg.race.itemBoxes && this.cfg.race.itemBoxes.respawnSec) || 4.2;
          if (!r.heldItem) {
            r.heldItem = this._rollRandomItem(r);
            r.itemRollingTimer = (this.cfg.race.itemBoxes && this.cfg.race.itemBoxes.rollDurationSec) || 0.48;
            if (r.isPlayer) this.sfx.itemBox();
          }
        }
      }
    }

    _updateProjectilesAndHazards(dtSec) {
      for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
        const p = this.projectiles[i];
        p.life -= dtSec;
        if (p.homing && p.targetId) {
          const tgt = this.racers.find((r) => r.id === p.targetId);
          if (tgt) {
            const curYaw = Math.atan2(p.vx, p.vz);
            const desYaw = Math.atan2(tgt.x - p.x, tgt.z - p.z);
            const nextYaw = curYaw + clamp(normalizeAngle(desYaw - curYaw), -p.turnRate * dtSec, p.turnRate * dtSec);
            p.vx = Math.sin(nextYaw) * p.speed;
            p.vz = Math.cos(nextYaw) * p.speed;
          }
        }
        p.x += p.vx * dtSec;
        p.z += p.vz * dtSec;

        let hit = false;
        for (const r of this.racers) {
          if (r.id === p.ownerId || r.finished) continue;
          if (Math.hypot(r.x - p.x, r.z - p.z) <= p.radius + 1.8) {
            if ((r.isPlayer || p.ownerId === (this.player && this.player.id)) && this.sfx && typeof this.sfx.itemHit === "function") {
              this.sfx.itemHit("bomb");
            }
            this._hitRacer(r, p.spinSec, p.icon);
            hit = true;
            break;
          }
        }
        if (hit || p.life <= 0) this.projectiles.splice(i, 1);
      }

      for (let i = this.hazards.length - 1; i >= 0; i -= 1) {
        const h = this.hazards[i];
        h.life -= dtSec;
        let consumed = false;
        for (const r of this.racers) {
          if (r.id === h.ownerId && h.life > 14.0) continue;
          if (r.finished) continue;
          if (Math.hypot(r.x - h.x, r.z - h.z) <= h.radius + 1.5) {
            if (h.kind === "slow_zone") {
              const wasSlow = r.slowTimer > 0.2;
              r.slowTimer = Math.max(r.slowTimer, h.slowDurationSec || 2.0);
              r.slowMult = Math.min(r.slowMult, h.slowMult || 0.60);
              if (r.isPlayer) {
                if (!wasSlow && this.sfx && typeof this.sfx.itemHit === "function") this.sfx.itemHit("mud");
                this.showCallout("🟤 찐득! 진흙 밟았다!", 0.9);
              }
            } else {
              this._hitRacer(r, h.spinSec || 1.0, "🌵");
              consumed = true;
              break;
            }
          }
        }
        if (consumed || h.life <= 0) this.hazards.splice(i, 1);
      }
    }

    _updateRanks() {
      const sorted = [...this.racers].sort((a, b) => {
        if (a.finished && b.finished) return a.finishTime - b.finishTime;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.progress - a.progress;
      });
      sorted.forEach((r, idx) => { r.rank = idx + 1; });
    }

    // 🎭 [V14] 플레이어 순위별 관객 변덕 반응 계산 ("cheer"=1등 | "meh"=중위권 | "boo"=꼴등)
    _computeCrowdMood(rank, total) {
      const n = Math.max(1, Number(total) || 4);
      const r = Number(rank) || 1;
      if (r <= 1) return "cheer";
      if (n >= 2 && r >= n) return "boo";
      return "meh";
    }

    _updateCrowdMood(dtSec) {
      if (!this.player) return;

      // 🏆 [V16] 레이스 흐름 사운드: 추월("슈욱-띠링!") & 1위 등극 팡파레!
      if (this.overtakeSfxCd > 0) this.overtakeSfxCd = Math.max(0, this.overtakeSfxCd - dtSec);
      if (this.takeFirstSfxCd > 0) this.takeFirstSfxCd = Math.max(0, this.takeFirstSfxCd - dtSec);
      const raceAudioCfg = (this.cfg.audio && this.cfg.audio.categories && this.cfg.audio.categories.race) || {};
      const curRank = this.player.rank;
      if (typeof this.prevPlayerRank === "number" && curRank < this.prevPlayerRank && this.raceTime >= 1.5 && !this.player.finished) {
        if (curRank === 1 && this.prevPlayerRank > 1 && this.takeFirstSfxCd <= 0) {
          if (this.sfx && typeof this.sfx.takeFirst === "function") this.sfx.takeFirst();
          this.takeFirstSfxCd = typeof raceAudioCfg.takeFirstCooldownSec === "number" ? raceAudioCfg.takeFirstCooldownSec : 5.5;
          this.overtakeSfxCd = typeof raceAudioCfg.overtakeCooldownSec === "number" ? raceAudioCfg.overtakeCooldownSec : 1.8;
        } else if (this.overtakeSfxCd <= 0) {
          if (this.sfx && typeof this.sfx.overtake === "function") this.sfx.overtake(curRank);
          this.overtakeSfxCd = typeof raceAudioCfg.overtakeCooldownSec === "number" ? raceAudioCfg.overtakeCooldownSec : 1.8;
        }
      }
      this.prevPlayerRank = curRank;

      const crowdCfg = (this.cfg && this.cfg.crowd) || {};
      if (crowdCfg.enabled === false) return;

      if (this.crowdMoodFlipTimer > 0) this.crowdMoodFlipTimer = Math.max(0, this.crowdMoodFlipTimer - dtSec);
      if (this.crowdSfxCd > 0) this.crowdSfxCd = Math.max(0, this.crowdSfxCd - dtSec);

      const nextMood = this._computeCrowdMood(this.player.rank, this.racers.length);
      const grace = typeof crowdCfg.moodFlipGraceSec === "number" ? crowdCfg.moodFlipGraceSec : 1.5;
      const sfxCd = typeof crowdCfg.sfxCooldownSec === "number" ? crowdCfg.sfxCooldownSec : 2.8;
      const boostSec = typeof crowdCfg.moodFlipBoostSec === "number" ? crowdCfg.moodFlipBoostSec : 1.65;

      if (nextMood !== this.crowdMood) {
        this.prevCrowdMood = this.crowdMood;
        this.crowdMood = nextMood;
        this.crowdMoodFlipTimer = boostSec;
        this.crowdMoodChanges += 1;
        this.lastCrowdMoodEvent = {
          from: this.prevCrowdMood,
          to: nextMood,
          rank: this.player.rank,
          at: Number(this.raceTime.toFixed(2)),
        };
        if (this.raceTime >= grace && this.crowdSfxCd <= 0) {
          if (nextMood === "cheer" && typeof this.sfx.crowdCheer === "function") {
            this.sfx.crowdCheer(1.0);
            this.crowdSfxCd = sfxCd;
            this._crowdInitialSfxPlayed = true;
          } else if (nextMood === "boo" && typeof this.sfx.crowdBoo === "function") {
            this.sfx.crowdBoo(1.0);
            this.crowdSfxCd = sfxCd;
            this._crowdInitialSfxPlayed = true;
          }
        }
      } else if (!this._crowdInitialSfxPlayed && this.raceTime >= grace && this.crowdSfxCd <= 0) {
        if (this.crowdMood === "cheer" && typeof this.sfx.crowdCheer === "function") {
          this.sfx.crowdCheer(0.9);
          this.crowdSfxCd = sfxCd;
          this._crowdInitialSfxPlayed = true;
        } else if (this.crowdMood === "boo" && typeof this.sfx.crowdBoo === "function") {
          this.sfx.crowdBoo(0.9);
          this.crowdSfxCd = sfxCd;
          this._crowdInitialSfxPlayed = true;
        }
      }
    }

    _finishRace() {
      if (this.mode === "finished") return;
      this._updateRanks();
      this.mode = "finished";
      if (this.sfx && typeof this.sfx.stopDrivingLoops === "function") this.sfx.stopDrivingLoops();
      if (this.sfx && typeof this.sfx.setBgmMode === "function") this.sfx.setBgmMode("finished", false);
      this.sfx.finish(this.player.rank);
      if (this.player) {
        const endMood = this._computeCrowdMood(this.player.rank, this.racers.length);
        this.crowdMood = endMood;
        this.crowdMoodFlipTimer = 2.0;
        if (endMood === "cheer" && typeof this.sfx.crowdCheer === "function") {
          this.sfx.crowdCheer(1.15);
        } else if (endMood === "boo" && typeof this.sfx.crowdBoo === "function") {
          this.sfx.crowdBoo(0.85);
        }
      }
      const baseT = this.raceTime;
      for (const r of this.racers) {
        if (!r.finished) {
          const remain = Math.max(0.02, this.cfg.race.laps - r.progress);
          r.finishTime = baseT + remain * 18.5;
        }
      }
      this._updateRanks();
      if (this.prefs) {
        this.prefs.racesPlayed = (this.prefs.racesPlayed || 0) + 1;
        if (this.player && this.player.rank === 1) this.prefs.wins = (this.prefs.wins || 0) + 1;
        if (this.player && (!this.prefs.bestTimeSec || this.player.finishTime < this.prefs.bestTimeSec)) {
          this.prefs.bestTimeSec = Number(this.player.finishTime.toFixed(2));
        }
        this._savePrefs();
      }
      this._emitHud();
      if (typeof this.cb.onFinish === "function") this.cb.onFinish(this.getResults());
    }

    getResults() {
      return [...this.racers]
        .sort((a, b) => a.rank - b.rank)
        .map((r) => ({
          id: r.id,
          name: r.name,
          isPlayer: r.isPlayer,
          rank: r.rank,
          shapeIcon: r.shapeCfg.icon,
          shapeName: r.shapeCfg.shortName,
          finishTime: Number((r.finishTime || this.raceTime).toFixed(2)),
          tumbleCount: r.tumbleCount,
          imagePath: r.racerCfg.imagePath,
        }));
    }

    _renderMinimap() {
      const ctx = this.mctx;
      if (!ctx || !this.minimapCanvas) return;
      const w = this.minimapCanvas.width;
      const h = this.minimapCanvas.height;
      ctx.clearRect(0, 0, w, h);

      const b = this.track.bounds;
      const pad = 12;
      const scale = Math.min((w - pad * 2) / Math.max(1, b.width), (h - pad * 2) / Math.max(1, b.height));
      const ox = w * 0.5 - (b.minX + b.width * 0.5) * scale;
      const oy = h * 0.5 - (b.minZ + b.height * 0.5) * scale;

      // 호안끼엠 호수 미니 실루엣
      if (this.track.lakePoly && this.track.lakePoly.length >= 3) {
        ctx.fillStyle = "rgba(20, 184, 166, 0.48)";
        ctx.beginPath();
        this.track.lakePoly.forEach((pt, idx) => {
          const px = pt.x * scale + ox;
          const py = pt.z * scale + oy;
          if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 5.5;
      ctx.lineJoin = "round";
      ctx.beginPath();
      this.track.points.forEach((p, idx) => {
        const px = p.x * scale + ox;
        const py = p.z * scale + oy;
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();

      for (const r of this.racers) {
        const rx = r.x * scale + ox;
        const ry = r.z * scale + oy;
        ctx.fillStyle = r.isPlayer ? "#fde047" : (r.racerCfg.chassisColor || "#38bdf8");
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, r.isPlayer ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    _emitHud() {
      if (typeof this.cb.onHud !== "function" || !this.player) return;
      const pl = this.player;
      const env = this.cfg.environment || {};
      this.cb.onHud({
        mode: this.mode,
        envPreset: env.preset || "hanoi_hoan_kiem",
        lowSpecMode: !!(this.cfg.graphics && this.cfg.graphics.lowSpecMode),
        detailLevel: (this.cfg.graphics && this.cfg.graphics.detailLevel) || "high",
        showOsmBadge: env.showOsmBadge !== false && env.preset !== "meadow_rainbow",
        osmAttribution: env.osmAttribution || "© OpenStreetMap contributors (ODbL)",
        countdown: Math.ceil(this.countdownTimer),
        rank: pl.rank,
        totalRacers: this.racers.length,
        lap: Math.min(pl.lap, this.cfg.race.laps),
        totalLaps: this.cfg.race.laps,
        speedKmh: Math.round(pl.speed * (this.cfg.driving.speedDisplayMult || 2.2)),
        isOffroad: pl.isOffroad,
        inWater: !!pl.inWater,
        swimTimer: Number((pl.swimTimer || 0).toFixed(2)),
        swimCount: pl.swimCount || 0,
        fallState: pl.fallState,
        isDizzy: pl.dizzyTimer > 0,
        swapFxOn: pl.swapFxTimer > 0,
        swapCount: pl.swapCount || 0,
        kartOwnerName: pl.kartOwnerName || pl.name,
        shapeIcon: pl.shapeCfg.icon,
        shapeName: pl.shapeCfg.name,
        drifting: pl.drifting,
        driftGauge: pl.driftGauge,
        heldItem: pl.heldItem,
        itemRolling: pl.itemRollingTimer > 0,
        shieldOn: pl.shieldTimer > 0,
        boostOn: pl.boostTimer > 0 || pl.chaosSurgeTimer > 0,
        callout: this.calloutTimer > 0 ? this.calloutText : "",
        crowdMood: this.crowdMood,
        raceTime: this.raceTime,
      });
    }

    getState() {
      const pl = this.player;
      const gCfg = this.cfg.graphics || {};
      const cCfg = this.cfg.comedy || {};
      const rCrowd = (this.renderer3d && typeof this.renderer3d.getCrowdStats === "function")
        ? this.renderer3d.getCrowdStats()
        : null;
      return {
        mode: this.mode,
        has3D: this.renderer3d.ready,
        aiDifficulty: this.aiDifficulty,
        envPreset: (this.cfg.environment && this.cfg.environment.preset) || "hanoi_hoan_kiem",
        audio: (this.sfx && typeof this.sfx.getStats === "function") ? this.sfx.getStats() : null,
        crowd: {
          mood: this.crowdMood,
          prevMood: this.prevCrowdMood,
          moodChanges: this.crowdMoodChanges,
          flipTimer: Number((this.crowdMoodFlipTimer || 0).toFixed(2)),
          lastEvent: this.lastCrowdMoodEvent || null,
          sfxCounts: this.sfx && this.sfx.crowdSfxCount ? { ...this.sfx.crowdSfxCount } : { cheer: 0, boo: 0 },
          ...(rCrowd || {}),
        },
        graphics: {
          detailLevel: gCfg.detailLevel || "high",
          lowSpecMode: !!gCfg.lowSpecMode,
          lightingPreset: gCfg.lightingPreset || "hanoi_golden",
          shadowsActive: !!(this.renderer3d && this.renderer3d.shadowsActive),
        },
        comedyConfig: {
          fallDurationSec: Number(cCfg.fallDurationSec) || 1.65,
          climbBackDurationSec: Number(cCfg.climbBackDurationSec) || 1.15,
          ragdollExaggeration: Number(cCfg.ragdollExaggeration) || 1.45,
        },
        savedPrefs: this.prefs ? { ...this.prefs } : null,
        raceTime: Number(this.raceTime.toFixed(2)),
        totalSwapCount: this.totalSwapCount || 0,
        lastSwapEvent: this.lastSwapEvent || null,
        player: pl ? {
          id: pl.id,
          shapeId: pl.shapeId,
          kartNumber: pl.kartNumber,
          kartOwnerName: pl.kartOwnerName,
          swapCount: pl.swapCount || 0,
          swapFxTimer: Number((pl.swapFxTimer || 0).toFixed(2)),
          pendingSwapPartnerId: pl.pendingSwapPartnerId || null,
          quality: pl.quality,
          x: Number(pl.x.toFixed(2)),
          z: Number(pl.z.toFixed(2)),
          yaw: Number(pl.yaw.toFixed(3)),
          steerValue: Number(pl.steerValue.toFixed(3)),
          turnRate: Number(pl.turnRate.toFixed(3)),
          speed: Number(pl.speed.toFixed(2)),
          speedKmh: Math.round(pl.speed * (this.cfg.driving.speedDisplayMult || 2.2)),
          wobbleRoll: Number(pl.wobbleRoll.toFixed(3)),
          wobblePitch: Number(pl.wobblePitch.toFixed(3)),
          waddleSwayX: Number((pl.waddleSwayX || 0).toFixed(3)),
          hopY: Number((pl.hopY || 0).toFixed(3)),
          chassisSquash: Number((pl.chassisSquash || 1).toFixed(3)),
          bouncePattern: (pl.shapeCfg && pl.shapeCfg.bouncePattern) || "smooth",
          lateral: Number(pl.lateral.toFixed(2)),
          isOffroad: pl.isOffroad,
          inWater: !!pl.inWater,
          swimTimer: Number((pl.swimTimer || 0).toFixed(2)),
          swimCount: pl.swimCount || 0,
          fallState: pl.fallState,
          fallTimer: Number(pl.fallTimer.toFixed(2)),
          climbTimer: Number(pl.climbTimer.toFixed(2)),
          dizzyTimer: Number(pl.dizzyTimer.toFixed(2)),
          panicTimer: Number(pl.panicTimer.toFixed(2)),
          ragOffY: Number(pl.ragOffY.toFixed(2)),
          lap: pl.lap,
          progress: Number(pl.progress.toFixed(3)),
          rank: pl.rank,
          drifting: pl.drifting,
          driftGauge: Number(pl.driftGauge.toFixed(2)),
          boostTimer: Number(pl.boostTimer.toFixed(2)),
          tumbleCount: pl.tumbleCount,
          heldItem: pl.heldItem ? pl.heldItem.id : null,
          finished: pl.finished,
        } : null,
        racers: this.racers.map((r) => ({
          id: r.id, isPlayer: r.isPlayer, shapeId: r.shapeId,
          fallState: r.fallState, rank: r.rank, lap: r.lap,
          progress: Number(r.progress.toFixed(3)),
          speed: Number(r.speed.toFixed(2)), finished: r.finished,
        })),
      };
    }

    _loop(now) {
      const dtSec = Math.min(0.05, Math.max(0.004, (now - this._lastAt) / 1000));
      this._lastAt = now;

      if (this.calloutTimer > 0) this.calloutTimer = Math.max(0, this.calloutTimer - dtSec);

      if (this.mode === "countdown") {
        this.countdownTimer -= dtSec;
        const cNum = Math.ceil(this.countdownTimer);
        if (cNum < this.lastCountdownNum && cNum > 0) {
          this.lastCountdownNum = cNum;
          this.sfx.countdown(false);
        }
        if (this.countdownTimer <= 0) {
          this.mode = "racing";
          this.sfx.countdown(true);
          this.showCallout("🚀 출발!! 하노이 호안끼엠 뒤뚱 레이스!!", 1.35);
        }
      } else if (this.mode === "racing") {
        this.raceTime += dtSec;
        if (this.aiGlobalItemCd > 0) this.aiGlobalItemCd = Math.max(0, this.aiGlobalItemCd - dtSec);

        for (const b of this.track.itemBoxes) {
          if (!b.active) {
            b.respawnTimer -= dtSec;
            if (b.respawnTimer <= 0) b.active = true;
          }
        }

        for (const r of this.racers) this._updateRacer(r, dtSec);

        // ★ [수정 3] 카트끼리 부딪치면 둘 다 넘어졌다 "벌떡!" (짧고 웃긴 상호 개그 충돌 + 넉백!)
        const kcCfg = (this.cfg.comedy && this.cfg.comedy.kartCollision) || {};
        const kcEnabled = kcCfg.enabled !== false && (!this.cfg.comedy || this.cfg.comedy.enabled !== false);
        const minD = (this.cfg.driving.racerBumpRadius || 2.05) * 2 * (Number(kcCfg.bumpRadiusMult) || 1.08);
        const startGrace = typeof kcCfg.startGraceSec === "number" ? kcCfg.startGraceSec : 1.6;
        const minImpactSpd = typeof kcCfg.minImpactSpeed === "number" ? kcCfg.minImpactSpeed : 4.5;
        const kbDist = typeof kcCfg.knockbackDist === "number" ? kcCfg.knockbackDist : 2.35;
        const kbVel = typeof kcCfg.knockbackVel === "number" ? kcCfg.knockbackVel : 8.5;
        const kbSpdMult = typeof kcCfg.knockbackSpeedMult === "number" ? kcCfg.knockbackSpeedMult : 0.62;
        const kcDown = typeof kcCfg.downDurationSec === "number" ? kcCfg.downDurationSec : 0.85;
        const kcClimb = typeof kcCfg.climbDurationSec === "number" ? kcCfg.climbDurationSec : 0.62;
        const pairCdSec = typeof kcCfg.pairCooldownSec === "number" ? kcCfg.pairCooldownSec : 4.2;

        for (let i = 0; i < this.racers.length; i += 1) {
          for (let j = i + 1; j < this.racers.length; j += 1) {
            const a = this.racers[i];
            const b = this.racers[j];
            if (a.finished || b.finished) continue;
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const d = Math.hypot(dx, dz);
            if (d > 0.001 && d < minD) {
              const nx = dx / d;
              const nz = dz / d;
              const push = (minD - d) * 0.55;
              a.x -= nx * push; a.z -= nz * push;
              b.x += nx * push; b.z += nz * push;

              const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
              const lastBumpAt = this.pairBumpCd.get(pairKey) || -999;
              const maxSpd = Math.max(a.speed, b.speed);

              if (
                kcEnabled
                && this.raceTime >= startGrace
                && (this.raceTime - lastBumpAt) >= pairCdSec
                && maxSpd >= minImpactSpd
                && a.fallState === "riding"
                && b.fallState === "riding"
              ) {
                this.pairBumpCd.set(pairKey, this.raceTime);
                // 양쪽 다 통! 튕겨나가는 넉백 (네모 탱크 등 bumpResist가 높으면 넉백·다운 살짝 완화 — 충돌 개그는 100% 유지!)
                const resA = 1 - clamp(Number(a.shapeCfg && a.shapeCfg.bumpResist) || 0, 0, 0.55);
                const resB = 1 - clamp(Number(b.shapeCfg && b.shapeCfg.bumpResist) || 0, 0, 0.55);
                const halfKb = kbDist * 0.5;
                a.x -= nx * halfKb * resA; a.z -= nz * halfKb * resA;
                b.x += nx * halfKb * resB; b.z += nz * halfKb * resB;
                a.knockVx -= nx * kbVel * resA; a.knockVz -= nz * kbVel * resA;
                b.knockVx += nx * kbVel * resB; b.knockVz += nz * kbVel * resB;

                const kcLines = kcCfg.callouts || ["💥 꽈당! 둘 다 우당탕! 🤪"];
                const msg = kcLines[Math.floor(Math.random() * kcLines.length)];
                const commonOpts = {
                  fallDurationSec: kcDown,
                  climbDurationSec: kcClimb,
                  cooldownSec: Math.max(2.0, pairCdSec * 0.65),
                  speedMult: kbSpdMult,
                  dizzyExtra: 0.75,
                };
                this.triggerRagdollFall(a, msg, true, { ...commonOpts, fallDir: -1 });
                this.triggerRagdollFall(b, msg, true, { ...commonOpts, fallDir: 1 });
                if ((a.isPlayer || b.isPlayer) && this.sfx && typeof this.sfx.kartBump === "function") {
                  this.sfx.kartBump();
                }

                // 🔄 [V10] 충돌 후 헤롱 복귀 시 확률·쿨다운 조건 충족하면 "차 바꿔타기" 예약!
                this._tryQueueKartSwap(a, b, maxSpd, false);

                if (this.renderer3d && typeof this.renderer3d.spawnDustBurst === "function") {
                  this.renderer3d.spawnDustBurst((a.x + b.x) * 0.5, 1.35, (a.z + b.z) * 0.5, "#fde047", 9);
                }
              }
            }
          }
        }

        // 🔄 [V10] 아이템 피격 등으로 근처 2명이 동시에 헤롱(falling) 상태일 때도 확률·쿨다운에 따라 차 바꿔타기 예약!
        const ksProx = (this.cfg.comedy && this.cfg.comedy.kartSwap) || {};
        if (ksProx.enabled !== false) {
          const maxProx = typeof ksProx.maxProximityDist === "number" ? ksProx.maxProximityDist : 14.0;
          for (let i = 0; i < this.racers.length; i += 1) {
            const a = this.racers[i];
            if (a.fallState !== "falling" || a.pendingSwapPartnerId || a.finished) continue;
            for (let j = i + 1; j < this.racers.length; j += 1) {
              const b = this.racers[j];
              if (b.fallState !== "falling" || b.pendingSwapPartnerId || b.finished) continue;
              if (Math.hypot(a.x - b.x, a.z - b.z) <= maxProx) {
                this._tryQueueKartSwap(a, b, Math.max(a.speed, b.speed, Number(ksProx.minImpactSpeed) || 8.5), false);
              }
            }
          }
        }

        this._updateProjectilesAndHazards(dtSec);
        this._updateRanks();
        this._updateCrowdMood(dtSec);

        // 🏎️🔊 [V17] 카트라이더풍 듀얼 BGM(파이널랩 가속) + 속도 연동 엔진음 + 드리프트 스키드 루프 실시간 업데이트!
        if (this.player && this.sfx) {
          if (typeof this.sfx.setBgmMode === "function") {
            const isFinal = this.player.lap >= (this.cfg.race.laps || 3);
            this.sfx.setBgmMode("racing", isFinal);
          }
          if (typeof this.sfx.updateDrivingLoops === "function") {
            const maxSpd = Number(this.cfg.driving && this.cfg.driving.maxSpeed) || 28.0;
            this.sfx.updateDrivingLoops({
              active: !this.player.finished,
              speedRatio: clamp(this.player.speed / Math.max(10, maxSpd), 0, 1.4),
              shapeId: this.player.shapeId,
              drifting: !!this.player.drifting,
              driftGauge: this.player.driftGauge || 0,
              boosting: this.player.boostTimer > 0 || this.player.chaosSurgeTimer > 0,
              inWater: !!this.player.inWater,
              fallState: this.player.fallState,
            });
          }
        }
      } else if (this.mode === "lobby") {
        if (this.sfx && typeof this.sfx.updateDrivingLoops === "function") {
          this.sfx.updateDrivingLoops({ active: false });
        }
        if (this.player) {
          this.player.wobblePhase += dtSec * 3.5;
          this.player.wobbleRoll = Math.sin(this.player.wobblePhase) * 0.08;
        }
      }

      this.renderer3d.render(this, dtSec);
      if (this.mode === "racing" || this.mode === "countdown") this._renderMinimap();

      this._hudAccum += dtSec;
      if (this._hudAccum >= 0.06) {
        this._hudAccum = 0;
        this._emitHud();
      }

      this._rafId = requestAnimationFrame(this._loop);
    }
  }

  window.DrawKartEngine = DrawKartEngine;
})();
