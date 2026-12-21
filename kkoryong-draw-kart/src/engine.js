(() => {
  "use strict";

  /**
   * 🏁 꼬룡이 그림레이스 엔진 (Kkoryong Draw Kart Engine)
   * - 자동 전진 (액셀 없음!) + 좌/우 조향 + 아이템 + 선택 드리프트
   * - 벽 없는 포용적 코스: 코스 이탈 시 하드 크래시/정지 0%, 부드러운 감속 + 자연 복귀
   * - 그린 모양 성격(바퀴/다리/스프링/별/네모/세모/카오스)에 따른 웃긴 뒤뚱/통통/꽈당 물리!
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
      this.renderer3d = new window.DrawKartRenderer3D(canvas, this.track, this.cfg);

      this.mode = "lobby"; // "lobby" | "countdown" | "racing" | "finished"
      this.selectedRacerId = "kkoryong";
      this.aiDifficulty = this.cfg.race.aiDifficulty || "normal";

      // 플레이어가 그린 1회 탈것 데이터 (레이스 전 1회 완성 → 경기 중 고정!)
      const defaultPreset = window.DRAW_CLASSIFIER.getPresetDrawing("wheel");
      this.playerDrawing = {
        shapeId: defaultPreset.analysis.shapeId,
        quality: defaultPreset.analysis.quality,
        normalizedStrokes: defaultPreset.analysis.normalizedStrokes,
        signature: `init_wheel`,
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
      this.inkTimer = 0;

      // 입력 상태 (자동 전진이라 액셀 입력 없음!)
      this.input = { left: false, right: false, drift: false };
      this._lastAt = performance.now();
      this._hudAccum = 0;
      this._rafId = null;

      this._setupPreviewRacers();
      this._loop = this._loop.bind(this);
      this._rafId = requestAnimationFrame(this._loop);
    }

    setSelectedRacer(id) {
      if (this.cfg.racers.some((r) => r.id === id)) {
        this.selectedRacerId = id;
        if (this.mode === "lobby") this._setupPreviewRacers();
      }
    }

    setDifficulty(diffId) {
      if (this.cfg.race.aiDifficulties && this.cfg.race.aiDifficulties[diffId]) {
        this.aiDifficulty = diffId;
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
      const sp = this.track.sampleAtT((1.0 - (gridIdx * 0.010)) % 1.0);
      const latOffset = ((gridIdx % 2 === 0 ? -1 : 1) * 3.8);
      const shapeCfg = this._getShapeCfg(drawingData.shapeId);
      const dqCfg = this.cfg.drawingQuality || {};
      const qual = clamp(Number(drawingData.quality) || 0.7, 0.25, 1.0);
      const qualSpeedBonus = dqCfg.enabled !== false ? (qual - 0.5) * (dqCfg.maxSpeedBonus || 0.06) : 0;
      const qualStabBonus = dqCfg.enabled !== false ? (qual - 0.5) * (dqCfg.maxStabilityBonus || 0.08) : 0;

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

        // 위치/속도
        x: sp.x + sp.rx * latOffset,
        z: sp.z + sp.rz * latOffset,
        yaw: sp.yaw,
        speed: 0,
        steerValue: 0,
        turnRate: 0,
        visualSlipYaw: 0,
        wheelSpin: 0,

        // 뒤뚱 & 통통 & 꽈당 상태
        wobblePhase: gridIdx * 1.4,
        wobbleRoll: 0,
        wobblePitch: 0,
        hopY: 0,
        tumbleTimer: 0,
        tumbleMax: 0.72,
        tumbleDir: 1,
        tumbleCd: 2.5 + gridIdx * 0.7,
        chaosSurgeTimer: 0,
        chaosSurgeCd: 3.5 + gridIdx * 1.1,
        tumbleCount: 0,

        // 선택 드리프트 상태
        drifting: false,
        driftDir: 0,
        driftGauge: 0,
        driftHopY: 0,
        driftHopVel: 0,

        // 부스트 & 아이템 상태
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

        // 트랙 진행/랩/순위
        trackIdx: 0,
        trackT: sp.t,
        lastT: sp.t,
        lateral: latOffset,
        isOffroad: false,
        lap: 1,
        progress: 0,
        rank: gridIdx + 1,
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
        // AI 3마리가 서로 다른 재미있는 모양을 타도록 분배!
        const candidatePool = aiPool.filter((s) => s !== pl.shapeId);
        const shapeId = candidatePool[(idx * 2 + Math.floor(Math.random() * 2)) % candidatePool.length] || aiPool[idx % aiPool.length];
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
      this.mode = "countdown";
      this._emitHud();
    }

    returnToDrawPad() {
      this.mode = "lobby";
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

    _rollRandomItem(racer) {
      const enabled = (this.cfg.items || []).filter((it) => it.enabled !== false);
      if (!enabled.length) return null;
      // 뒤처질수록 부스트/저격 확률 소폭 우대 (역전의 재미!)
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
        this.sfx.itemUse();
        this.showCallout(`${item.icon} ${item.name} 발동!`, 1.25);
      }

      if (item.effectType === "speed_boost") {
        racer.boostAddSpeed = Math.max(racer.boostAddSpeed, Number(item.effectValue) || 18);
        racer.boostTimer = Math.max(racer.boostTimer, Number(item.durationSec) || 2.0);
        if (racer.isPlayer) this.sfx.boost(2);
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
          o.tumbleTimer = Math.max(o.tumbleTimer, p.stunSec || 0.5);
          o.tumbleMax = Math.max(o.tumbleMax, 0.5);
          if (o.isPlayer) { this.sfx.hitSpin(); this.showCallout("⛈️ 찌릿! 먹구름 번개!", 1.2); }
        }
      } else if (item.effectType === "throw_slow_zone") {
        // 앞쪽에 진흙 웅덩이 배치
        const dropDist = 16;
        this.hazards.push({
          ownerId: racer.id,
          kind: "slow_zone",
          x: racer.x + fx * dropDist,
          z: racer.z + fz * dropDist,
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
      target.spinTimer = Math.max(target.spinTimer, spinSec || 1.0);
      target.invulnTimer = this.cfg.driving.hitInvulnSec || 2.2;
      target.speed *= (this.cfg.driving.spinKeepSpeedRatio || 0.48);
      if (target.isPlayer) {
        this.sfx.hitSpin();
        this.showCallout(`${icon} 어지러워~ 빙글빙글!`, 1.2);
      }
    }

    _triggerCuteTumble(racer, reason = "") {
      const wCfg = this.cfg.wobble || {};
      if (wCfg.tumbleEnabled === false || racer.tumbleTimer > 0 || racer.tumbleCd > 0 || racer.spinTimer > 0) return;
      const dur = Math.max(0.45, Number(wCfg.tumbleDurationSec) || 0.72);
      racer.tumbleTimer = dur;
      racer.tumbleMax = dur;
      racer.tumbleDir = Math.random() < 0.5 ? 1 : -1;
      racer.tumbleCd = Number(wCfg.tumbleCooldownSec) || 5.5;
      racer.tumbleCount += 1;
      racer.speed = Math.max(racer.speed * (wCfg.tumbleKeepSpeedRatio || 0.56), 12);
      if (racer.isPlayer) {
        this.sfx.tumble();
        const lines = wCfg.funnyCallouts || ["앗! 꽈당~ 🤪", "우당탕! 💫", "어이쿠~ 😂"];
        this.showCallout(reason || lines[Math.floor(Math.random() * lines.length)], 1.2);
      }
    }

    _updateRacer(r, dtSec) {
      const drv = this.cfg.driving;
      const wCfg = this.cfg.wobble;
      const offCfg = drv.offroad;
      const driftCfg = drv.drift;
      const sc = r.shapeCfg;

      // 타이머 감소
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
      if (r.tumbleCd > 0) r.tumbleCd = Math.max(0, r.tumbleCd - dtSec);
      if (r.itemRollingTimer > 0) r.itemRollingTimer = Math.max(0, r.itemRollingTimer - dtSec);

      const wasTumbling = r.tumbleTimer > 0;
      if (r.tumbleTimer > 0) {
        r.tumbleTimer = Math.max(0, r.tumbleTimer - dtSec);
        if (wasTumbling && r.tumbleTimer <= 0) {
          // 벌떡 일어나며 통! 귀여운 회복 점프
          r.driftHopVel = Math.max(r.driftHopVel, wCfg.tumbleRecoveryHop || 3.2);
          if (r.isPlayer) this.sfx.recoverHop();
        }
      }

      // 트랙 투영
      const proj = this.track.projectPoint(r.x, r.z, r.trackIdx);
      r.trackIdx = proj.index;
      r.trackT = proj.t;
      r.lateral = proj.lateral;
      const absLat = Math.abs(r.lateral);
      r.isOffroad = absLat > this.track.halfWidth + 0.5;

      // 1) 조향 입력 결정 (플레이어 vs AI)
      let rawSteer = 0;
      let wantDrift = false;
      if (r.isPlayer && !r.finished) {
        if (this.input.left) rawSteer += 1;
        if (this.input.right) rawSteer -= 1;
        wantDrift = !!this.input.drift && driftCfg.enabled !== false;
      } else {
        // AI 조향 + 약간의 인간미(가끔 코스 살짝 흔들림!)
        const diffCfg = (this.cfg.race.aiDifficulties && this.cfg.race.aiDifficulties[this.aiDifficulty]) || {
          speedMult: 0.95, itemUseChance: 0.72, rubberBehind: 0.09, rubberAhead: 0.09, offroadMistake: 0.10,
        };
        r.aiLatChangeCd -= dtSec;
        if (r.aiLatChangeCd <= 0) {
          r.aiLatChangeCd = 1.6 + Math.random() * 2.2;
          const mistake = Math.random() < (diffCfg.offroadMistake || 0.10) ? 1.25 : 0.72;
          r.aiTargetLat = (Math.random() * 2 - 1) * (this.track.halfWidth - 2.5) * mistake;
        }
        const lookP = this.track.sampleAtT(r.trackT + 0.036);
        const tx = lookP.x + lookP.rx * r.aiTargetLat;
        const tz = lookP.z + lookP.rz * r.aiTargetLat;
        const desiredYaw = Math.atan2(tx - r.x, tz - r.z);
        const dYaw = normalizeAngle(desiredYaw - r.yaw);
        rawSteer = clamp(dYaw * 1.9, -1, 1);

        // AI 아이템 사용
        if (!r.finished && r.heldItem && r.itemRollingTimer <= 0 && this.cfg.race.aiItemUse.enabled) {
          r.aiItemCd -= dtSec;
          if (r.aiItemCd <= 0 && this.aiGlobalItemCd <= 0) {
            if (Math.random() < (diffCfg.itemUseChance || 0.7)) {
              this._activateItem(r);
              this.aiGlobalItemCd = this.cfg.race.aiItemUse.globalCooldownSec || 2.6;
            }
            r.aiItemCd = 2.0 + Math.random() * 2.0;
          }
        }
      }

      // 2) 조향 보간 (부드럽고 직관적!)
      const rate = rawSteer !== 0 ? (drv.steerInterpSpeed || 4.8) : (drv.steerReturnSpeed || 6.8);
      r.steerValue += (rawSteer - r.steerValue) * (1 - Math.exp(-rate * dtSec));

      // 3) 선택 드리프트 처리 (플레이어 선택 사항 — 몰라도 완주/우승 OK!)
      const baseMax = (drv.baseSpeed || 40) * (sc.speedMult || 1.0) * (1 + r.qualSpeedBonus);
      if (wantDrift && !r.drifting && r.speed >= baseMax * (driftCfg.minSpeedRatio || 0.42) && Math.abs(r.steerValue) > 0.14 && r.tumbleTimer <= 0 && r.spinTimer <= 0) {
        r.drifting = true;
        r.driftDir = r.steerValue > 0 ? 1 : -1;
        r.driftGauge = 0;
        r.driftHopVel = driftCfg.hopVel || 5.2;
        if (r.isPlayer) this.sfx.driftHop();
      } else if (r.drifting && (!wantDrift || r.speed < 10 || r.tumbleTimer > 0 || r.spinTimer > 0)) {
        // 드리프트 떼면 부스트 발동!
        const levels = driftCfg.boostLevels || [];
        let best = null;
        for (const lv of levels) {
          if (r.driftGauge >= lv.minGauge) best = lv;
        }
        if (best && r.tumbleTimer <= 0 && r.spinTimer <= 0) {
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
        r.driftGauge = clamp(r.driftGauge + ((driftCfg.chargeRate || 0.72) + inner * (driftCfg.steerBonusCharge || 0.38)) * dtSec, 0, 1.0);
      }

      // 4) 뒤뚱·통통·카오스 물리 & 웃긴 꽈당 체크!
      const gWob = Number(wCfg.globalScale) || 1.0;
      const stab = clamp((sc.stability || 0.75) + r.qualStabBonus, 0.25, 0.99);
      const speedNorm = clamp(r.speed / Math.max(1, baseMax), 0, 1.4);
      const offWobMult = r.isOffroad ? (offCfg.offroadWobbleMult || 1.35) : 1.0;
      r.wobblePhase += dtSec * (sc.wobbleFreq || 5.5) * (0.45 + speedNorm * 0.85);

      const wobStrength = (sc.wobbleAmp || 0.35) * gWob * offWobMult * (0.35 + speedNorm * 0.85);
      r.wobbleRoll = Math.sin(r.wobblePhase) * wobStrength * 0.42 - r.steerValue * 0.12;
      r.wobblePitch = Math.cos(r.wobblePhase * 2) * ((sc.strideAmp || 0.1) * gWob * 0.22) * speedNorm;

      // 스프링 통통 점프 / 다리 들썩임
      if ((sc.hopHeight || 0) > 0.05 && speedNorm > 0.18 && r.tumbleTimer <= 0) {
        const s = Math.sin(r.wobblePhase * ((sc.hopFreq || 2.6) / Math.max(1, sc.wobbleFreq || 5.0)) * 2.0);
        const nextHop = Math.max(0, s) * sc.hopHeight * gWob;
        if (r.hopY <= 0.05 && nextHop > 0.22 && r.isPlayer && (sc.hopHeight || 0) >= 0.8) {
          this.sfx.boing();
        }
        r.hopY = nextHop;
      } else {
        r.hopY *= Math.exp(-12 * dtSec);
      }

      // 드리프트/복귀 호프
      if (r.driftHopY > 0 || r.driftHopVel > 0) {
        r.driftHopY += r.driftHopVel * dtSec;
        r.driftHopVel -= (driftCfg.gravity || 25.0) * dtSec;
        if (r.driftHopY <= 0) { r.driftHopY = 0; r.driftHopVel = 0; }
      }

      // 카오스 탈것 랜덤 "엉뚱 터보!"
      if ((sc.chaosSurgeChance || 0) > 0 && r.chaosSurgeCd <= 0 && r.tumbleTimer <= 0 && !r.finished) {
        if (Math.random() < sc.chaosSurgeChance * dtSec) {
          r.chaosSurgeTimer = wCfg.chaosSurgeDurSec || 1.15;
          r.chaosSurgeCd = wCfg.chaosSurgeCooldownSec || 6.0;
          if (r.isPlayer) {
            this.sfx.boost(1);
            this.showCallout("💥 엉뚱 터보 발동!! 까르르~", 1.15);
          }
        }
      }

      // 귀여운 꽈당 확률 (급조향/잔디이탈/낮은 안정성일수록 살짝 높음, 쿨다운으로 짜증 0%!)
      if (wCfg.tumbleEnabled !== false && !r.finished && r.tumbleCd <= 0 && r.speed > 18) {
        const turnRisk = Math.abs(r.steerValue) > 0.65 ? 1.55 : 0.75;
        const offRisk = r.isOffroad ? 1.65 : 1.0;
        const pTumble = (sc.tumbleChancePerSec || 0.02) * gWob * (1.35 - stab * 0.65) * turnRisk * offRisk * dtSec;
        if (Math.random() < pTumble) {
          this._triggerCuteTumble(r);
        }
      }

      // 5) 회전 + 벽 없는 포용적 코스 이탈 복귀 보조 (절대 정지/크래시 없음!)
      const spdFactor = drv.lowSpeedSteerFactor - (drv.lowSpeedSteerFactor - drv.highSpeedSteerFactor) * clamp(speedNorm, 0, 1);
      const maxTurn = (drv.maxTurnRate || 1.55) * (r.drifting ? (driftCfg.turnRateMult || 1.55) : 1.0);
      const wiggleYaw = Math.sin(r.wobblePhase * 1.15) * (sc.lateralWiggle || 0.15) * gWob * 0.28 * speedNorm;
      let targetTurn = r.steerValue * maxTurn * spdFactor + wiggleYaw;

      if (r.drifting) {
        targetTurn += r.driftDir * 0.45;
      }

      // 코스 진행 방향 부드러운 보조 (플레이어가 조작 안 할 때 살짝 길 따라가줌)
      const roadDiff = normalizeAngle(proj.point.yaw - r.yaw);
      if (r.isPlayer && Math.abs(rawSteer) < 0.05 && !r.drifting) {
        targetTurn += clamp(roadDiff, -0.5, 0.5) * (drv.gentleRoadAlign || 0.24);
      }

      // ★ 벽 없는 코스: 도로에서 많이 벗어나면 길 쪽으로 아주 부드럽게 곡선 안내 (튕김·충돌 0%!)
      const softStart = offCfg.softReturnStartOffset || 16.0;
      if (absLat > softStart) {
        const overRatio = clamp((absLat - softStart) / Math.max(4, (offCfg.maxRoamOffset || 30) - softStart), 0, 1);
        const inwardPt = this.track.sampleAtT(r.trackT + 0.025);
        const backYaw = Math.atan2(inwardPt.x - r.x, inwardPt.z - r.z);
        const backDiff = normalizeAngle(backYaw - r.yaw);
        targetTurn += clamp(backDiff * 2.0, -1.6, 1.6) * (offCfg.softReturnTurnRate || 1.35) * overRatio;
      }

      r.turnRate += (targetTurn - r.turnRate) * (1 - Math.exp(-9.0 * dtSec));
      r.yaw = normalizeAngle(r.yaw + r.turnRate * dtSec);

      const targetSlip = r.drifting ? (r.driftDir * ((driftCfg.slipAngleDeg || 28) * Math.PI) / 180) : 0;
      r.visualSlipYaw += (targetSlip - r.visualSlipYaw) * (1 - Math.exp(-8.5 * dtSec));

      // 6) ★ 자동 전진 목표 속도 & 코스 이탈 부드러운 감속 (크래시/멈춤 절대 금지!)
      let targetSpeed = baseMax;
      if (!r.isPlayer) {
        const diffCfg = (this.cfg.race.aiDifficulties && this.cfg.race.aiDifficulties[this.aiDifficulty]) || { speedMult: 0.95, rubberBehind: 0.09, rubberAhead: 0.09 };
        targetSpeed *= diffCfg.speedMult;
        // 약한 러버밴딩 (항상 아슬아슬한 접전!)
        if (this.player && !this.player.finished) {
          const gap = r.progress - this.player.progress;
          if (gap < -0.06) targetSpeed *= (1 + (diffCfg.rubberBehind || 0.09));
          else if (gap > 0.08) targetSpeed *= (1 - (diffCfg.rubberAhead || 0.09));
        }
      }

      if (r.isOffroad) {
        const resist = clamp(sc.offroadResist || 0.05, 0, 0.25);
        const baseGrass = absLat > this.track.halfWidth + 8.5
          ? (offCfg.farGrassSpeedMult || 0.60)
          : (offCfg.grassSpeedMult || 0.72);
        targetSpeed *= Math.min(0.95, baseGrass + resist);
      }

      if (r.drifting) targetSpeed *= (driftCfg.speedKeep || 0.93);
      if (r.slowTimer > 0) targetSpeed *= r.slowMult;
      if (r.tumbleTimer > 0) targetSpeed *= (wCfg.tumbleKeepSpeedRatio || 0.56);
      if (r.spinTimer > 0) targetSpeed *= (drv.spinKeepSpeedRatio || 0.48);
      if (r.boostTimer > 0) targetSpeed += r.boostAddSpeed;
      if (r.chaosSurgeTimer > 0) targetSpeed += (wCfg.chaosSurgeAddSpeed || 14.0);

      const accel = (r.speed < targetSpeed) ? (drv.accelRate || 22.0) : 26.0;
      if (r.speed < targetSpeed) r.speed = Math.min(targetSpeed, r.speed + accel * dtSec);
      else r.speed = Math.max(targetSpeed, r.speed - accel * dtSec);

      // 전진 이동
      r.x += Math.sin(r.yaw) * r.speed * dtSec;
      r.z += Math.cos(r.yaw) * r.speed * dtSec;
      r.wheelSpin += r.speed * dtSec * 0.55;

      // 절대 벽 충돌은 없되, 맵 끝 무한 이탈만 소프트 클램프(속도 0 안 만듦!)
      const maxRoam = offCfg.maxRoamOffset || 30.0;
      const postProj = this.track.projectPoint(r.x, r.z, r.trackIdx);
      if (Math.abs(postProj.lateral) > maxRoam) {
        const clampedLat = Math.sign(postProj.lateral) * maxRoam;
        r.x = postProj.point.x + postProj.point.rx * clampedLat;
        r.z = postProj.point.z + postProj.point.rz * clampedLat;
      }

      // 7) 랩 카운트 & 진행률 갱신
      const newT = postProj.t;
      const deltaT = newT - r.lastT;
      if (deltaT < -0.5) {
        // 피니시 라인 정방향 통과!
        r.lap += 1;
        if (r.isPlayer && r.lap <= this.cfg.race.laps) {
          this.sfx.lap();
          this.showCallout(r.lap === this.cfg.race.laps ? "🔥 파이널 랩!!" : `🏁 LAP ${r.lap} / ${this.cfg.race.laps}`, 1.4);
        }
        if (r.lap > this.cfg.race.laps && !r.finished) {
          r.finished = true;
          r.finishTime = this.raceTime;
          if (r.isPlayer) {
            this._finishRace();
          }
        }
      } else if (deltaT > 0.5) {
        r.lap = Math.max(1, r.lap - 1);
      }
      r.lastT = newT;
      r.progress = (r.lap - 1) + newT;

      // 8) 부스트 패드 체크
      for (const pad of this.track.boostPads) {
        if (Math.hypot(r.x - pad.x, r.z - pad.z) < 4.2) {
          r.boostAddSpeed = Math.max(r.boostAddSpeed, drv.boostPadAddSpeed || 17.5);
          r.boostTimer = Math.max(r.boostTimer, drv.boostPadDurationSec || 1.15);
          if (r.isPlayer) this.sfx.boost(1);
        }
      }

      // 9) 아이템 박스 획득 체크
      const pickR = (this.cfg.race.itemBoxes && this.cfg.race.itemBoxes.pickupRadius) || 3.6;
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
            const dx = tgt.x - p.x;
            const dz = tgt.z - p.z;
            const curYaw = Math.atan2(p.vx, p.vz);
            const desYaw = Math.atan2(dx, dz);
            const d = normalizeAngle(desYaw - curYaw);
            const nextYaw = curYaw + clamp(d, -p.turnRate * dtSec, p.turnRate * dtSec);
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
          if (r.id === h.ownerId && h.life > 14.0) continue; // 방금 던진 자기 함정 보호
          if (r.finished) continue;
          if (Math.hypot(r.x - h.x, r.z - h.z) <= h.radius + 1.5) {
            if (h.kind === "slow_zone") {
              r.slowTimer = Math.max(r.slowTimer, h.slowDurationSec || 2.0);
              r.slowMult = Math.min(r.slowMult, h.slowMult || 0.60);
              if (r.isPlayer) this.showCallout("🟤 찐득! 진흙 밟았다!", 0.9);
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

    _finishRace() {
      if (this.mode === "finished") return;
      this._updateRanks();
      this.mode = "finished";
      this.sfx.finish(this.player.rank);

      // 아직 안 들어온 AI들 예상 완주 시간 산출
      const baseT = this.raceTime;
      for (const r of this.racers) {
        if (!r.finished) {
          const remain = Math.max(0.02, this.cfg.race.laps - r.progress);
          r.finishTime = baseT + remain * 18.5;
        }
      }
      this._updateRanks();
      this._emitHud();
      if (typeof this.cb.onFinish === "function") {
        this.cb.onFinish(this.getResults());
      }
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

      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      ctx.beginPath();
      this.track.points.forEach((p, idx) => {
        const px = p.x * scale + ox;
        const py = p.z * scale + oy;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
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
      this.cb.onHud({
        mode: this.mode,
        countdown: Math.ceil(this.countdownTimer),
        rank: pl.rank,
        totalRacers: this.racers.length,
        lap: Math.min(pl.lap, this.cfg.race.laps),
        totalLaps: this.cfg.race.laps,
        speedKmh: Math.round(pl.speed * (this.cfg.driving.speedDisplayMult || 3.0)),
        isOffroad: pl.isOffroad,
        shapeIcon: pl.shapeCfg.icon,
        shapeName: pl.shapeCfg.name,
        drifting: pl.drifting,
        driftGauge: pl.driftGauge,
        heldItem: pl.heldItem,
        itemRolling: pl.itemRollingTimer > 0,
        shieldOn: pl.shieldTimer > 0,
        boostOn: pl.boostTimer > 0 || pl.chaosSurgeTimer > 0,
        callout: this.calloutTimer > 0 ? this.calloutText : "",
        raceTime: this.raceTime,
      });
    }

    getState() {
      const pl = this.player;
      return {
        mode: this.mode,
        has3D: this.renderer3d.ready,
        raceTime: Number(this.raceTime.toFixed(2)),
        player: pl ? {
          id: pl.id,
          shapeId: pl.shapeId,
          quality: pl.quality,
          x: Number(pl.x.toFixed(2)),
          z: Number(pl.z.toFixed(2)),
          speed: Number(pl.speed.toFixed(2)),
          lateral: Number(pl.lateral.toFixed(2)),
          isOffroad: pl.isOffroad,
          lap: pl.lap,
          progress: Number(pl.progress.toFixed(3)),
          rank: pl.rank,
          drifting: pl.drifting,
          driftGauge: Number(pl.driftGauge.toFixed(2)),
          boostTimer: Number(pl.boostTimer.toFixed(2)),
          tumbleTimer: Number(pl.tumbleTimer.toFixed(2)),
          tumbleCount: pl.tumbleCount,
          heldItem: pl.heldItem ? pl.heldItem.id : null,
          finished: pl.finished,
        } : null,
        racers: this.racers.map((r) => ({
          id: r.id, isPlayer: r.isPlayer, shapeId: r.shapeId,
          rank: r.rank, lap: r.lap, progress: Number(r.progress.toFixed(3)),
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
          this.showCallout("🚀 출발!! 뒤뚱뒤뚱 달려라!!", 1.3);
        }
      } else if (this.mode === "racing") {
        this.raceTime += dtSec;
        if (this.aiGlobalItemCd > 0) this.aiGlobalItemCd = Math.max(0, this.aiGlobalItemCd - dtSec);

        // 아이템 박스 재생성
        for (const b of this.track.itemBoxes) {
          if (!b.active) {
            b.respawnTimer -= dtSec;
            if (b.respawnTimer <= 0) b.active = true;
          }
        }

        for (const r of this.racers) {
          this._updateRacer(r, dtSec);
        }

        // 레이서 간 부드러운 밀어내기 (부딪혀도 멈추지 않고 통통!)
        const minD = (this.cfg.driving.racerBumpRadius || 2.0) * 2;
        for (let i = 0; i < this.racers.length; i += 1) {
          for (let j = i + 1; j < this.racers.length; j += 1) {
            const a = this.racers[i];
            const b = this.racers[j];
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const d = Math.hypot(dx, dz);
            if (d > 0.01 && d < minD) {
              const push = (minD - d) * 0.45;
              const nx = dx / d;
              const nz = dz / d;
              a.x -= nx * push; a.z -= nz * push;
              b.x += nx * push; b.z += nz * push;
            }
          }
        }

        this._updateProjectilesAndHazards(dtSec);
        this._updateRanks();
      } else if (this.mode === "lobby") {
        // 로비에서는 내 그린 탈것이 제자리에서 귀엽게 살짝 바운스!
        if (this.player) {
          this.player.wobblePhase += dtSec * 3.5;
          this.player.wobbleRoll = Math.sin(this.player.wobblePhase) * 0.08;
        }
      }

      this.renderer3d.render(this, dtSec);
      if (this.mode === "racing" || this.mode === "countdown") {
        this._renderMinimap();
      }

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
