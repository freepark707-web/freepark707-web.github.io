(() => {
  "use strict";

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  class KartEngine {
    constructor(cfg, track, sfx) {
      this.cfg = cfg;
      this.track = track;
      this.sfx = sfx;

      this.phase = "lobby"; // "lobby" | "countdown" | "racing" | "finished"
      this.selectedRacerId = (cfg.racers[0] && cfg.racers[0].id) || "kkoryong";
      this.aiDifficulty = cfg.race.aiDifficulty || "normal";
      this.autoAccel = cfg.controls
        ? (cfg.controls.autoAccel !== false)
        : (cfg.physics.autoAccelerate !== false);
      this.assistMode = (cfg.assist && cfg.assist.defaultMode) || "easy";

      this.countdownTimer = 0;
      this.lastCountdownInt = 0;
      this.raceTime = 0;
      this.aiGlobalItemCooldown = 0;
      this.aiItemsUsed = 0;
      this.karts = [];
      this.projectiles = [];
      this.hazards = [];
      this.particles = [];
      this.toasts = [];
      this.nextEntityId = 1;

      this.input = {
        steer: 0,      // -1 (left) .. +1 (right)
        accel: false,  // 수동 액셀 버튼 (autoAccel=false일 때 누르는 동안 가속!)
        drift: false,
        brake: false,
        useItemPressed: false,
      };

      this.cameraShake = 0;
      this.onFinish = null;
      this.onEvent = null;

      // ★ Extensible Item Effect Registry (keyed by item.effectType)
      // Adding a new item to KART_CONFIG.items requires ZERO engine code edits!
      this.effectHandlers = this._createEffectHandlers();
    }

    setAutoAccel(enabled) {
      this.autoAccel = !!enabled;
      if (this.cfg && this.cfg.controls) {
        this.cfg.controls.autoAccel = this.autoAccel;
      }
      return this.autoAccel;
    }

    setAssistMode(mode) {
      const modes = (this.cfg && this.cfg.assist && this.cfg.assist.modes) || {};
      if (modes[mode]) {
        this.assistMode = mode;
      }
      return this.assistMode;
    }

    getAssistCfg() {
      const modes = (this.cfg && this.cfg.assist && this.cfg.assist.modes) || {};
      return modes[this.assistMode] || modes.easy || {
        id: "easy",
        steeringAssistStrength: 0.72,
        wallEdgeTriggerRatio: 0.58,
        cornerLookAhead: 24.0,
        autoDrift: true,
        autoDriftCurvature: 0.095,
        wallSpeedKeep: 0.88,
        wallPushInForce: 11.0,
        wallAlignRate: 0.62,
      };
    }

    getEnabledItems() {
      const pool = (this.cfg && this.cfg.items) || [];
      return pool.filter((it) => it && it.enabled === true && (it.weight === undefined || it.weight > 0));
    }

    getPassiveForRacer(racerCfg) {
      const passives = (this.cfg && this.cfg.characterPassives) || {};
      const p = racerCfg && racerCfg.passiveId ? passives[racerCfg.passiveId] : null;
      const stats = {
        accelMult: 1.0,
        driftControlMult: 1.0,
        boostChargeMult: 1.0,
        maxItemSlots: 1,
        activePassive: null,
        rawPassive: p || null,
      };
      if (p && p.enabled === true && p.stat) {
        stats[p.stat] = p.value;
        stats.activePassive = p;
      }
      return stats;
    }

    _createEffectHandlers() {
      return {
        // 1) Instant speed boost (rocket_boost, spicy_chili_x3, turbo_engine, custom boost items)
        speed_boost: (kart, item) => {
          const addSpd = Number(item.effectValue) || 18;
          const dur = Number(item.durationSec) || 2.0;
          kart.boostTimer = Math.max(kart.boostTimer, dur);
          kart.boostAddSpeed = Math.max(kart.boostAddSpeed, addSpd);
          kart.boostColor = (item.params && item.params.flameColor) || item.color || "#f97316";
          kart.speed = Math.max(kart.speed, this.cfg.physics.maxSpeed + addSpd * 0.72);
          this._spawnBurst(kart.x, 1.1, kart.z, kart.boostColor, 16);
          if (kart.isPlayer) {
            this.cameraShake = Math.max(this.cameraShake, 0.28);
            this._pushToast(`${item.icon} ${item.name} 발동!`, item.color);
          }
          return { ok: true, type: "speed_boost" };
        },

        // 2) Straight projectile (fruit_bomb, whirlwind, custom projectiles)
        projectile_straight: (kart, item) => {
          const p = item.params || {};
          const spd = Number(p.speed) || 82;
          const dirX = Math.sin(kart.yaw);
          const dirZ = Math.cos(kart.yaw);
          const proj = {
            id: this.nextEntityId++,
            kind: "straight",
            itemId: item.id,
            icon: item.icon,
            color: p.color || item.color || "#22c55e",
            ownerId: kart.id,
            x: kart.x + dirX * 3.1,
            z: kart.z + dirZ * 3.1,
            vx: dirX * spd,
            vz: dirZ * spd,
            speed: spd,
            radius: Number(p.radius) || 2.4,
            stunSec: Number(item.effectValue) || 1.35,
            ttl: Number(item.durationSec) || 4.5,
            age: 0,
          };
          this.projectiles.push(proj);
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name} 발사!`, item.color);
          return { ok: true, type: "projectile_straight", entityId: proj.id };
        },

        // 3) Homing projectile (homing_ember, coconut_sniper, custom homing items)
        projectile_homing: (kart, item) => {
          const p = item.params || {};
          const spd = Number(p.speed) || 74;
          const target = this._findHomingTarget(kart, p.targetRank || null);
          const dirX = Math.sin(kart.yaw);
          const dirZ = Math.cos(kart.yaw);
          const proj = {
            id: this.nextEntityId++,
            kind: "homing",
            style: p.style || "ember",
            itemId: item.id,
            icon: item.icon,
            color: p.color || item.color || "#f97316",
            ownerId: kart.id,
            targetId: target ? target.id : null,
            x: kart.x + dirX * 3.1,
            z: kart.z + dirZ * 3.1,
            vx: dirX * spd,
            vz: dirZ * spd,
            yaw: kart.yaw,
            speed: spd,
            turnRate: Number(p.turnRate) || 6.0,
            radius: Number(p.radius) || 2.4,
            stunSec: Number(item.effectValue) || 1.15,
            ttl: Number(item.durationSec) || 6.5,
            age: 0,
          };
          this.projectiles.push(proj);
          if (kart.isPlayer) {
            const tName = target ? ` → ${target.shortName}` : "";
            this._pushToast(`${item.icon} ${item.name} 추적${tName}!`, item.color);
          } else if (target && target.isPlayer) {
            this._pushToast(`⚠️ ${kart.shortName}의 ${item.icon} ${item.name} 접근 중!`, "#ef4444");
          }
          return { ok: true, type: "projectile_homing", entityId: proj.id, targetId: proj.targetId };
        },

        // 4) Drop hazard behind kart (durian_trap, custom traps)
        drop_hazard: (kart, item) => {
          const p = item.params || {};
          const backX = -Math.sin(kart.yaw);
          const backZ = -Math.cos(kart.yaw);
          const haz = {
            id: this.nextEntityId++,
            kind: "hazard",
            style: p.style || "durian",
            itemId: item.id,
            icon: item.icon,
            color: p.color || item.color || "#84cc16",
            ownerId: kart.id,
            x: kart.x + backX * 3.8,
            z: kart.z + backZ * 3.8,
            yaw: kart.yaw,
            radius: Number(p.radius) || 2.35,
            stunSec: Number(item.effectValue) || 1.15,
            ttl: Number(item.durationSec) || 22.0,
            graceTimer: 0.45,
            age: 0,
          };
          this.hazards.push(haz);
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name} 설치!`, item.color);
          return { ok: true, type: "drop_hazard", entityId: haz.id };
        },

        // 4b) Drop horizontal row of hazards behind kart (scooter_swarm — 뒤차 진로 차단!)
        drop_hazard_row: (kart, item) => {
          const p = item.params || {};
          const count = Math.max(2, Number(p.count) || 3);
          const spread = Number(p.spread) || 4.8;
          const backX = -Math.sin(kart.yaw);
          const backZ = -Math.cos(kart.yaw);
          const rightX = -Math.cos(kart.yaw);
          const rightZ = Math.sin(kart.yaw);
          const ids = [];
          for (let i = 0; i < count; i++) {
            const frac = (i - (count - 1) * 0.5);
            const haz = {
              id: this.nextEntityId++,
              kind: "hazard",
              style: p.style || "scooter",
              itemId: item.id,
              icon: item.icon,
              color: p.color || item.color || "#f59e0b",
              ownerId: kart.id,
              x: kart.x + backX * 4.4 + rightX * (frac * spread),
              z: kart.z + backZ * 4.4 + rightZ * (frac * spread),
              yaw: kart.yaw,
              radius: Number(p.radius) || 2.1,
              stunSec: Number(item.effectValue) || 1.05,
              ttl: Number(item.durationSec) || 17.0,
              graceTimer: 0.55,
              age: 0,
            };
            this.hazards.push(haz);
            ids.push(haz.id);
          }
          if (this.sfx.playScooterHonk) this.sfx.playScooterHonk();
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name} ${count}대 출동!`, item.color);
          return { ok: true, type: "drop_hazard_row", entityIds: ids };
        },

        // 5) Drop slow zone behind kart (pho_puddle, custom rear slow pools)
        drop_slow_zone: (kart, item) => {
          const p = item.params || {};
          const backX = -Math.sin(kart.yaw);
          const backZ = -Math.cos(kart.yaw);
          const zone = {
            id: this.nextEntityId++,
            kind: "slow_zone",
            itemId: item.id,
            icon: item.icon,
            color: p.color || item.color || "#78350f",
            ownerId: kart.id,
            x: kart.x + backX * 4.2,
            z: kart.z + backZ * 4.2,
            radius: Number(p.radius) || 4.5,
            slowMult: Number(item.effectValue) || 0.55,
            slowDurationSec: Number(p.slowDurationSec) || 2.3,
            ttl: Number(item.durationSec) || 20.0,
            graceTimer: 0.55,
            age: 0,
          };
          this.hazards.push(zone);
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name} 투하!`, item.color);
          return { ok: true, type: "drop_slow_zone", entityId: zone.id };
        },

        // 5b) Throw slow zone FORWARD toward front rival (sticky_mud — 앞차 감속!)
        throw_slow_zone: (kart, item) => {
          const p = item.params || {};
          const spd = Number(p.throwSpeed) || 76;
          const target = this._findHomingTarget(kart, null);
          let aimYaw = kart.yaw;
          // Gently lead toward closest front rival if within reasonable cone
          if (target && Math.hypot(target.x - kart.x, target.z - kart.z) < 65) {
            const toTarget = Math.atan2(target.x - kart.x, target.z - kart.z);
            const diff = wrapAngle(toTarget - kart.yaw);
            if (Math.abs(diff) < 0.75) aimYaw = toTarget;
          }
          const dirX = Math.sin(aimYaw);
          const dirZ = Math.cos(aimYaw);
          const proj = {
            id: this.nextEntityId++,
            kind: "mud_throw",
            style: "mud",
            itemId: item.id,
            icon: item.icon,
            color: p.color || item.color || "#78350f",
            ownerId: kart.id,
            x: kart.x + dirX * 3.0,
            z: kart.z + dirZ * 3.0,
            vx: dirX * spd,
            vz: dirZ * spd,
            speed: spd,
            radius: 2.3,
            zoneRadius: Number(p.radius) || 4.5,
            slowMult: Number(item.effectValue) || 0.58,
            slowDurationSec: Number(p.slowDurationSec) || 2.3,
            zoneTtl: Number(item.durationSec) || 18.0,
            ttl: Number(p.throwRangeSec) || 0.42,
            age: 0,
          };
          this.projectiles.push(proj);
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name} 앞으로 투척!`, item.color);
          return { ok: true, type: "throw_slow_zone", entityId: proj.id };
        },

        // 6) Protective shield (bubble_shield, lotus_barrier, mirror_reflect)
        shield: (kart, item) => {
          const p = item.params || {};
          kart.shieldCharges = Math.max(kart.shieldCharges, Number(item.effectValue) || 1);
          kart.shieldTimer = Math.max(kart.shieldTimer, Number(item.durationSec) || 8.0);
          kart.shieldColor = p.bubbleColor || item.color || "#38bdf8";
          kart.shieldReflect = !!p.reflect;
          this._spawnBurst(kart.x, 1.3, kart.z, kart.shieldColor, 12);
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name} 전개!`, item.color);
          return { ok: true, type: "shield" };
        },

        // --- 앞쪽 여럿 / 전체 방해 핸들러 (storm_lightning, shrink_potion 등) ---
        global_slow: (kart, item) => {
          const p = item.params || {};
          const mult = Number(item.effectValue) || 0.64;
          const dur = Number(item.durationSec) || 2.5;
          const aheadOnly = !!p.aheadOnly;
          let targets = this.karts.filter((other) => other.id !== kart.id && !other.finished && (!aheadOnly || other.rank < kart.rank));
          // If caster is already 1st, zap closest rival so item is still fun!
          if (targets.length === 0) {
            const fallback = this._findHomingTarget(kart, null);
            if (fallback) targets = [fallback];
          }
          let affected = 0;
          for (const other of targets) {
            if (this._tryConsumeShield(other, kart)) continue;
            other.slowTimer = Math.max(other.slowTimer, dur);
            other.slowMult = Math.min(other.slowMult, mult);
            other.cloudTimer = Math.max(other.cloudTimer, Number(p.cloudSec) || dur);
            if (p.stunSec && other.hitInvulnTimer <= 0) {
              other.spinTimer = Math.max(other.spinTimer, Number(p.stunSec));
              other.hitInvulnTimer = this.cfg.physics.hitInvulnSec || 2.2;
            }
            this._spawnBurst(other.x, 3.0, other.z, "#fde047", 14);
            this._spawnBurst(other.x, 2.4, other.z, "#818cf8", 8);
            affected++;
            if (other.isPlayer) {
              this.cameraShake = Math.max(this.cameraShake, 0.35);
              this._pushToast(`⛈️ ${kart.shortName}의 먹구름 번개! 찌릿!`, "#818cf8");
            }
          }
          if (affected > 0 && kart) kart.hitsLanded += affected;
          if (this.sfx.playThunder) this.sfx.playThunder();
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name} → 앞 라이벌 ${affected}대 찌릿!`, item.color);
          return { ok: true, type: "global_slow", affected };
        },

        invincible_boost: (kart, item) => {
          const dur = Number(item.durationSec) || 5.0;
          const addSpd = Number(item.effectValue) || 20.0;
          kart.invincibleTimer = Math.max(kart.invincibleTimer, dur);
          kart.boostTimer = Math.max(kart.boostTimer, dur);
          kart.boostAddSpeed = Math.max(kart.boostAddSpeed, addSpd);
          kart.boostColor = "#c084fc";
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name}!`, item.color);
          return { ok: true, type: "invincible_boost" };
        },

        cleanse: (kart, item) => {
          kart.slowTimer = 0;
          kart.spinTimer = 0;
          kart.reverseTimer = 0;
          kart.fogTimer = 0;
          kart.boostTimer = Math.max(kart.boostTimer, Number(item.durationSec) || 1.2);
          kart.boostAddSpeed = Math.max(kart.boostAddSpeed, Number(item.effectValue) || 10.0);
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name}!`, item.color);
          return { ok: true, type: "cleanse" };
        },

        reverse_steer: (kart, item) => {
          const target = this._findHomingTarget(kart, null);
          if (target && !this._tryConsumeShield(target, kart)) {
            target.reverseTimer = Math.max(target.reverseTimer, Number(item.durationSec) || 3.5);
          }
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name}!`, item.color);
          return { ok: true, type: "reverse_steer" };
        },

        screen_fog: (kart, item) => {
          const p = item.params || {};
          const dur = Number(item.durationSec) || 3.0;
          const aiSlowMult = Number(item.effectValue) || 0.84;
          const aiSlowSec = Number(p.aiSlowSec) || 2.2;
          let targets = this.karts.filter((other) => other.id !== kart.id && !other.finished && other.rank < kart.rank);
          if (targets.length === 0) {
            const fallback = this._findHomingTarget(kart, null);
            if (fallback) targets = [fallback];
          }
          let affected = 0;
          for (const other of targets) {
            if (this._tryConsumeShield(other, kart)) continue;
            other.fogTimer = Math.max(other.fogTimer, dur);
            if (!other.isPlayer) {
              // AI also briefly slows/wobbles when blinded by ink!
              other.slowTimer = Math.max(other.slowTimer, aiSlowSec);
              other.slowMult = Math.min(other.slowMult, aiSlowMult);
            } else {
              this._pushToast(`🦑 ${kart.shortName}의 먹물 안개! 앞이 흐려요!`, "#94a3b8");
            }
            this._spawnBurst(other.x, 2.0, other.z, "#334155", 12);
            affected++;
          }
          if (affected > 0) kart.hitsLanded += affected;
          if (this.sfx.playInkSplash) this.sfx.playInkSplash();
          if (kart.isPlayer) this._pushToast(`${item.icon} ${item.name} → 앞차 ${affected}대 시야 가림!`, item.color);
          return { ok: true, type: "screen_fog", affected };
        },
      };
    }

    startRace(racerId, aiDifficulty) {
      if (racerId) this.selectedRacerId = racerId;
      if (aiDifficulty && this.cfg.race.aiDifficulties[aiDifficulty]) {
        this.aiDifficulty = aiDifficulty;
      }

      // Reset track item boxes
      for (const box of this.track.itemBoxes) {
        box.active = true;
        box.respawnTimer = 0;
      }

      this.projectiles = [];
      this.hazards = [];
      this.particles = [];
      this.toasts = [];
      this.raceTime = 0;
      this.aiGlobalItemCooldown = 0;
      this.aiItemsUsed = 0;
      this.cameraShake = 0;
      this.input.useItemPressed = false;

      const racers = this.cfg.racers || [];
      const playerCfg = racers.find((r) => r.id === this.selectedRacerId) || racers[0];
      const others = racers.filter((r) => r.id !== playerCfg.id);
      const aiCount = Math.min(others.length, Math.max(1, this.cfg.race.aiCount || 3));
      const lineup = [playerCfg, ...others.slice(0, aiCount)];

      // Staggered 2x2 grid just behind Start/Finish (s near end of lap 0, lap = 1)
      const gridOffsets = [
        { backS: 10, lat: -3.2 },
        { backS: 16, lat: 3.2 },
        { backS: 22, lat: -3.2 },
        { backS: 28, lat: 3.2 },
      ];

      this.karts = lineup.map((rc, idx) => {
        const g = gridOffsets[idx] || { backS: 10 + idx * 6, lat: 0 };
        const startS = this.track.wrapS(this.track.totalLength - g.backS);
        const pt = this.track.sampleAtS(startS);
        const passive = this.getPassiveForRacer(rc);
        return {
          id: rc.id,
          name: rc.name,
          shortName: rc.shortName,
          icon: rc.icon,
          kartColor: rc.kartColor,
          trimColor: rc.trimColor,
          imagePath: rc.imagePath,
          backImagePath: rc.backImagePath,
          sideImagePath: rc.sideImagePath,
          isPlayer: idx === 0,
          passive,

          // Transform & motion
          x: pt.x + pt.rx * g.lat,
          z: pt.z + pt.rz * g.lat,
          y: 0,
          hopVel: 0,
          yaw: pt.yaw,
          speed: 0,
          steerSmoothed: 0,
          turnRate: 0,
          driverLean: 0,
          lastSteerSign: 1,
          wheelSpin: 0,

          // Drift & Boost
          isDrifting: false,
          autoDrifting: false,
          driftDir: 0,        // -1 (left) | +1 (right) | 0
          driftGauge: 0,      // 0..1
          driftLevel: 0,      // 0..3
          visualSlipYaw: 0,
          boostTimer: 0,
          boostAddSpeed: 0,
          boostColor: "#38bdf8",
          padCooldown: 0,
          wallHitCount: 0,
          wallHitCooldown: 0,

          // Status effects
          shieldCharges: 0,
          shieldTimer: 0,
          shieldColor: "#38bdf8",
          shieldReflect: false,
          spinTimer: 0,
          spinAngle: 0,
          slowTimer: 0,
          slowMult: 1.0,
          invincibleTimer: 0,
          hitInvulnTimer: 0,
          cloudTimer: 0,
          reverseTimer: 0,
          fogTimer: 0,

          // Items
          itemSlots: [],
          itemRollTimer: 0,
          pendingItem: null,

          // Track progress & lap
          trackIdx: Math.floor(pt.t * this.track.points.length) % this.track.points.length,
          progressS: startS,
          progressT: pt.t,
          lateral: g.lat,
          lap: 1,
          crossedStartOnce: false, // starts just behind start line
          passedHalfLap: false,
          lapStartTime: 0,
          bestLapSec: Infinity,
          rank: idx + 1,
          finished: false,
          finishTime: 0,
          streetName: pt.street,
          streetKo: pt.ko,

          // Stats
          driftBoostCount: 0,
          itemsCollected: 0,
          itemsUsed: 0,
          hitsLanded: 0,

          // AI fields
          aiLaneOffset: (idx % 2 === 0 ? -1 : 1) * (1.8 + idx * 1.1),
          aiLaneTimer: 2.0 + idx * 0.9,
          aiItemDelay: 1.2,
          aiSkillJitter: 0.96 + idx * 0.03,
        };
      });

      this.phase = "countdown";
      this.countdownTimer = Math.max(0.1, this.cfg.race.countdownSec || 3);
      this.lastCountdownInt = Math.ceil(this.countdownTimer) + 1;
      return this.getSnapshot();
    }

    getPlayerKart() {
      return this.karts.find((k) => k.isPlayer) || this.karts[0] || null;
    }

    /** Utility for tests/debug: grant a specific enabled or config item directly */
    giveItem(kart, itemId) {
      if (!kart) return null;
      const item = (this.cfg.items || []).find((it) => it.id === itemId);
      if (!item) return null;
      const maxSlots = kart.passive.maxItemSlots || 1;
      if (kart.itemSlots.length >= maxSlots) {
        kart.itemSlots[0] = item;
      } else {
        kart.itemSlots.push(item);
      }
      kart.itemRollTimer = 0;
      kart.pendingItem = null;
      return item;
    }

    usePlayerItem() {
      const p = this.getPlayerKart();
      if (!p || this.phase !== "racing") return null;
      return this.useItem(p);
    }

    useItem(kart) {
      if (!kart || kart.finished) return null;
      if (kart.itemRollTimer > 0 && kart.pendingItem) {
        // Allow instant snap-use if player taps fast during roulette
        const maxSlots = kart.passive.maxItemSlots || 1;
        if (kart.itemSlots.length < maxSlots) kart.itemSlots.push(kart.pendingItem);
        kart.pendingItem = null;
        kart.itemRollTimer = 0;
      }
      if (kart.itemSlots.length === 0) return null;
      const item = kart.itemSlots.shift();
      return this.executeItemEffect(kart, item);
    }

    executeItemEffect(kart, item) {
      if (!item) return null;
      const handler = this.effectHandlers[item.effectType];
      if (!handler) {
        // Fallback so unknown custom effectType never crashes
        return this.effectHandlers.speed_boost(kart, item);
      }
      kart.itemsUsed++;
      if (!kart.isPlayer) this.aiItemsUsed++;
      this.sfx.playItemUse(item.category);
      const res = handler(kart, item);
      if (this.onEvent) this.onEvent("item_used", { kartId: kart.id, item, result: res });
      return { item, result: res };
    }

    _rollRandomItem(kart) {
      const pool = this.getEnabledItems();
      if (pool.length === 0) return null;
      let totalW = 0;
      for (const it of pool) {
        // Subtle Mario-Kart rubber-band weighting: trailing racers see more boosts/attacks
        let w = Number(it.weight) || 10;
        if (kart.rank === 1 && it.category === "defense") w *= 1.35;
        if (kart.rank >= 3 && (it.category === "boost" || it.category === "attack")) w *= 1.45;
        totalW += w;
      }
      let r = Math.random() * totalW;
      for (const it of pool) {
        let w = Number(it.weight) || 10;
        if (kart.rank === 1 && it.category === "defense") w *= 1.35;
        if (kart.rank >= 3 && (it.category === "boost" || it.category === "attack")) w *= 1.45;
        r -= w;
        if (r <= 0) return it;
      }
      return pool[pool.length - 1];
    }

    _findHomingTarget(caster, targetRank) {
      const candidates = this.karts.filter((k) => k.id !== caster.id && !k.finished);
      if (candidates.length === 0) return null;
      if (targetRank) {
        const byRank = candidates.find((k) => k.rank === targetRank);
        if (byRank) return byRank;
      }
      // Prefer racer immediately ahead in rank, else closest racer
      const ahead = candidates.filter((k) => k.rank < caster.rank).sort((a, b) => b.rank - a.rank);
      if (ahead.length > 0) return ahead[0];
      candidates.sort((a, b) => Math.hypot(a.x - caster.x, a.z - caster.z) - Math.hypot(b.x - caster.x, b.z - caster.z));
      return candidates[0];
    }

    _tryConsumeShield(victim, attacker) {
      if (victim.invincibleTimer > 0) return true;
      if (victim.shieldCharges > 0 && victim.shieldTimer > 0) {
        victim.shieldCharges--;
        if (victim.shieldCharges <= 0) victim.shieldTimer = 0;
        this.sfx.playShieldBlock();
        this._spawnBurst(victim.x, 1.3, victim.z, victim.shieldColor || "#7dd3fc", 18);
        if (victim.isPlayer) this._pushToast("🫧 비눗방울 쉴드로 완벽 방어!", "#38bdf8");
        if (victim.shieldReflect && attacker && attacker.id !== victim.id) {
          attacker.spinTimer = Math.max(attacker.spinTimer, 1.1);
        }
        return true;
      }
      return false;
    }

    _applySpinHit(victim, stunSec, attacker, label) {
      if (victim.hitInvulnTimer > 0) return false;
      if (this._tryConsumeShield(victim, attacker)) return false;
      const keepRatio = this.cfg.physics.spinKeepSpeedRatio || 0.42;
      victim.spinTimer = Math.max(victim.spinTimer, stunSec || 1.15);
      victim.hitInvulnTimer = this.cfg.physics.hitInvulnSec || 2.2;
      victim.speed = Math.max(this.cfg.physics.maxSpeed * keepRatio * 0.6, victim.speed * keepRatio);
      victim.isDrifting = false;
      victim.driftDir = 0;
      victim.driftGauge = 0;
      victim.driftLevel = 0;
      if (attacker) attacker.hitsLanded++;
      this._spawnBurst(victim.x, 1.4, victim.z, "#fde047", 18);
      this.sfx.playHit();
      if (victim.isPlayer) {
        this.cameraShake = Math.max(this.cameraShake, 0.38);
        this._pushToast(`💥 ${label || "피격!"} 빙글빙글!`, "#ef4444");
      } else if (attacker && attacker.isPlayer) {
        this._pushToast(`🎯 ${victim.shortName} 명중!!`, "#22c55e");
      }
      return true;
    }

    _spawnBurst(x, y, z, color, count) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length > 140) this.particles.shift();
        const a = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 11;
        this.particles.push({
          x,
          y,
          z,
          vx: Math.cos(a) * spd,
          vy: 3.5 + Math.random() * 6.5,
          vz: Math.sin(a) * spd,
          color,
          size: 0.28 + Math.random() * 0.34,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
        });
      }
    }

    _pushToast(text, color = "#fde047") {
      this.toasts.push({ text, color, ttl: 1.85 });
      if (this.toasts.length > 3) this.toasts.shift();
    }

    update(rawDt) {
      const dt = clamp(rawDt || 0.016, 0.001, 0.05);

      if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 1.8);
      for (let i = this.toasts.length - 1; i >= 0; i--) {
        this.toasts[i].ttl -= dt;
        if (this.toasts[i].ttl <= 0) this.toasts.splice(i, 1);
      }
      this._updateParticles(dt);

      if (this.phase === "lobby") return;

      if (this.phase === "countdown") {
        this.countdownTimer -= dt;
        const curInt = Math.ceil(this.countdownTimer);
        if (curInt < this.lastCountdownInt && curInt > 0) {
          this.lastCountdownInt = curInt;
          this.sfx.playCountdown(false);
        }
        if (this.countdownTimer <= 0) {
          this.phase = "racing";
          this.sfx.playCountdown(true);
          this._pushToast("🏁 GO!! 호안끼엠 질주 시작!", "#22c55e");
        }
        return;
      }

      if (this.phase === "racing") {
        this.raceTime += dt;
        if (this.aiGlobalItemCooldown > 0) {
          this.aiGlobalItemCooldown = Math.max(0, this.aiGlobalItemCooldown - dt);
        }
      }

      // Consume buffered player item use
      if (this.phase === "racing" && this.input.useItemPressed) {
        this.input.useItemPressed = false;
        this.usePlayerItem();
      }

      // Update item boxes respawn
      const boxCfg = this.cfg.race.itemBoxes;
      for (const box of this.track.itemBoxes) {
        if (!box.active) {
          box.respawnTimer -= dt;
          if (box.respawnTimer <= 0) box.active = true;
        }
      }

      // Update each kart
      for (const kart of this.karts) {
        this._updateKart(kart, dt);
      }

      // Kart-to-kart collisions
      this._resolveKartCollisions();

      // Update projectiles & hazards
      this._updateProjectiles(dt);
      this._updateHazards(dt);

      // Update rankings
      this._updateRanks();

      // Engine audio synced to player kart
      const player = this.getPlayerKart();
      if (player && this.phase === "racing") {
        this.sfx.updateEngine(player.speed / this.cfg.physics.maxSpeed, player.isDrifting, player.boostTimer > 0);
      } else {
        this.sfx.stopEngine();
      }
    }

    _computeAiControls(kart, dt) {
      const diffCfg = this.cfg.race.aiDifficulties[this.aiDifficulty] || this.cfg.race.aiDifficulties.normal;
      const track = this.track;

      // Periodically shift lane offset (and aim toward nearby item box if empty)
      kart.aiLaneTimer -= dt;
      if (kart.aiLaneTimer <= 0) {
        kart.aiLaneTimer = 1.6 + Math.random() * 2.4;
        kart.aiLaneOffset = (Math.random() * 2 - 1) * (track.halfWidth * 0.52);
      }

      // Look ahead along spline
      const lookAhead = 22 + kart.speed * 0.25;
      const targetPt = track.sampleAtS(kart.progressS + lookAhead);
      let desiredLat = kart.aiLaneOffset;

      // Dodge nearby hazards ahead
      for (const h of this.hazards) {
        if (h.ownerId === kart.id && h.graceTimer > 0) continue;
        const dist = Math.hypot(h.x - kart.x, h.z - kart.z);
        if (dist < 18) {
          const hProj = track.project(h.x, h.z, kart.trackIdx);
          if (Math.abs(hProj.lateral - desiredLat) < h.radius + 2.6) {
            desiredLat = hProj.lateral > 0 ? -track.halfWidth * 0.45 : track.halfWidth * 0.45;
          }
        }
      }

      const tx = targetPt.x + targetPt.rx * desiredLat;
      const tz = targetPt.z + targetPt.rz * desiredLat;
      const desiredYaw = Math.atan2(tx - kart.x, tz - kart.z);
      const err = wrapAngle(desiredYaw - kart.yaw);

      // Notice in Three.js XZ (yaw = atan2(dx, dz)): increasing yaw turns LEFT (CCW from +Z toward +X)
      // Our player steer convention: steer = -1 (LEFT) increases yaw, steer = +1 (RIGHT) decreases yaw!
      const steer = clamp(-err * 2.2, -1, 1);

      // Drift on sharp corners based on AI driftSkill
      const aheadCurve = Math.abs(targetPt.curvature);
      const wantDrift = !kart.finished && aheadCurve > 0.16 && Math.abs(steer) > 0.38 && diffCfg.driftSkill > 0.35;

      // Rubber-banding relative to player
      const player = this.getPlayerKart();
      let speedMult = diffCfg.speedMult * kart.aiSkillJitter;
      if (player && !player.finished && !kart.finished) {
        const playerDist = (player.lap - 1) * track.totalLength + player.progressS;
        const aiDist = (kart.lap - 1) * track.totalLength + kart.progressS;
        const gap = aiDist - playerDist; // positive = AI ahead
        if (gap < -45) {
          speedMult += diffCfg.rubberBehind;
        } else if (gap > 55) {
          speedMult -= diffCfg.rubberAhead;
        }
      }

      // Smart AI item usage (driven by KART_CONFIG.race.aiItemUse)
      const aiItemCfg = (this.cfg.race && this.cfg.race.aiItemUse) || { enabled: true, minIntervalSec: 1.8, maxIntervalSec: 3.6, globalCooldownSec: 2.5 };
      if (aiItemCfg.enabled !== false && this.phase === "racing" && kart.itemSlots.length > 0 && !kart.finished) {
        kart.aiItemDelay -= dt;
        if (kart.aiItemDelay <= 0 && this.aiGlobalItemCooldown <= 0) {
          const span = Math.max(0.2, (aiItemCfg.maxIntervalSec || 3.6) - (aiItemCfg.minIntervalSec || 1.8));
          kart.aiItemDelay = (aiItemCfg.minIntervalSec || 1.8) + Math.random() * span;
          if (Math.random() < diffCfg.itemUseChance) {
            this.useItem(kart);
            this.aiGlobalItemCooldown = aiItemCfg.globalCooldownSec || 2.5;
          }
        }
      }

      return { steer, accel: true, drift: wantDrift, brake: false, aiSpeedMult: clamp(speedMult, 0.72, 1.14) };
    }

    _updateKart(kart, dt) {
      const phys = this.cfg.physics;
      const track = this.track;

      // Tick status timers
      if (kart.boostTimer > 0) {
        kart.boostTimer = Math.max(0, kart.boostTimer - dt);
        if (kart.boostTimer === 0) kart.boostAddSpeed = 0;
      }
      if (kart.shieldTimer > 0) {
        kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
        if (kart.shieldTimer === 0) kart.shieldCharges = 0;
      }
      if (kart.slowTimer > 0) {
        kart.slowTimer = Math.max(0, kart.slowTimer - dt);
        if (kart.slowTimer === 0) kart.slowMult = 1.0;
      }
      if (kart.invincibleTimer > 0) kart.invincibleTimer = Math.max(0, kart.invincibleTimer - dt);
      if (kart.hitInvulnTimer > 0) kart.hitInvulnTimer = Math.max(0, kart.hitInvulnTimer - dt);
      if (kart.cloudTimer > 0) kart.cloudTimer = Math.max(0, kart.cloudTimer - dt);
      if (kart.reverseTimer > 0) kart.reverseTimer = Math.max(0, kart.reverseTimer - dt);
      if (kart.fogTimer > 0) kart.fogTimer = Math.max(0, kart.fogTimer - dt);
      if (kart.padCooldown > 0) kart.padCooldown = Math.max(0, kart.padCooldown - dt);
      if (kart.wallHitCooldown > 0) kart.wallHitCooldown = Math.max(0, kart.wallHitCooldown - dt);

      // Item roulette timer
      if (kart.itemRollTimer > 0) {
        kart.itemRollTimer -= dt;
        if (kart.itemRollTimer <= 0 && kart.pendingItem) {
          const maxSlots = kart.passive.maxItemSlots || 1;
          if (kart.itemSlots.length < maxSlots) {
            kart.itemSlots.push(kart.pendingItem);
          }
          if (kart.isPlayer) {
            this._pushToast(`${kart.pendingItem.icon} ${kart.pendingItem.name} 획득!`, kart.pendingItem.color);
          }
          kart.pendingItem = null;
        }
      }

      // Spinout recovery
      if (kart.spinTimer > 0) {
        kart.spinTimer = Math.max(0, kart.spinTimer - dt);
        kart.spinAngle += dt * 13.5;
        if (kart.spinTimer === 0) kart.spinAngle = 0;
      }

      // Hop physics (for crisp drift hop feel)
      if (kart.y > 0 || kart.hopVel !== 0) {
        kart.y += kart.hopVel * dt;
        kart.hopVel -= phys.driftGravity * dt;
        if (kart.y <= 0) {
          kart.y = 0;
          kart.hopVel = 0;
        }
      }

      // Controls (AI takes over cleanly after finish too so karts cruise past finish)
      const assistCfg = kart.isPlayer ? this.getAssistCfg() : null;
      let ctrl;
      let autoDriftDirHint = 0;
      if (kart.isPlayer && !kart.finished && this.phase === "racing") {
        let steerIn = clamp(this.input.steer, -1, 1);
        if (kart.reverseTimer > 0) steerIn = -steerIn;
        const rawManualDrift = !!this.input.drift;
        let finalSteer = steerIn;
        let finalDrift = rawManualDrift;

        // ★ 1) 캐주얼 조향 보조 (Smart Steering Assist — 코너/벽 근처 부드러운 자동 보정, pro 모드=0 완전 OFF!)
        const assistStr = assistCfg ? (Number(assistCfg.steeringAssistStrength) || 0) : 0;
        const lookDist = (assistCfg && Number(assistCfg.cornerLookAhead)) || 22.0;
        const aheadPt = track.sampleAtS(kart.progressS + lookDist);
        const nearPt = track.sampleAtS(kart.progressS + 14.0);
        const aheadCurve = Math.abs(aheadPt.curvature) >= Math.abs(nearPt.curvature) ? aheadPt.curvature : nearPt.curvature;
        const desiredYaw = Math.atan2(aheadPt.x - kart.x, aheadPt.z - kart.z);
        const roadErr = wrapAngle(desiredYaw - kart.yaw);
        const roadSteer = clamp(-roadErr * 2.15, -1, 1);

        if (assistStr > 0 && kart.spinTimer <= 0 && kart.speed > 6) {
          const edgeTrigger = Number(assistCfg.wallEdgeTriggerRatio) || 0.6;
          const edgeRatio = Math.abs(kart.lateral) / Math.max(1, track.halfWidth);
          const wallUrgency = edgeRatio > edgeTrigger
            ? clamp((edgeRatio - edgeTrigger) / Math.max(0.15, 1.08 - edgeTrigger), 0, 1)
            : 0;
          const curveUrgency = clamp(Math.abs(aheadCurve) / 0.16, 0, 1);
          const hasPlayerSteer = Math.abs(steerIn) > 0.05;

          const effAssist = clamp(
            assistStr * (hasPlayerSteer
              ? (0.24 + 0.56 * wallUrgency + 0.24 * curveUrgency)
              : (0.82 + 0.18 * Math.max(wallUrgency, curveUrgency))),
            0,
            0.96
          );

          // Prevent ramming straight into wall when already close to edge
          const pushingIntoWall = wallUrgency > 0.30 && (steerIn * Math.sign(kart.lateral) > 0);
          if (pushingIntoWall) {
            finalSteer = clamp(steerIn * (1 - effAssist) + roadSteer * Math.max(effAssist, 0.78), -1, 1);
          } else {
            finalSteer = clamp(steerIn * (1 - effAssist * 0.45) + roadSteer * effAssist, -1, 1);
          }
        }

        // ★ 2) 오토 드리프트 (쉬움 모드: 급커브에서 자동 드리프트 진입 → 코너 탈출 시 자동 부스트!)
        if (assistCfg && assistCfg.autoDrift === true && !rawManualDrift && kart.spinTimer <= 0) {
          const curMag = Math.abs(aheadCurve);
          const enterThresh = Number(assistCfg.autoDriftCurvature) || 0.095;
          const curveDir = aheadCurve > 0 ? -1 : 1; // +curvature = left (-1), -curvature = right (+1)
          const minDriftSpd = (Number(this.cfg.acceleration && this.cfg.acceleration.maxSpeed) || phys.maxSpeed) * phys.driftMinSpeedRatio;
          const needMoreTurn = (-roadErr * curveDir) > 0.05; // nose still needs to turn into curve
          const tooCloseInner = (kart.lateral * curveDir) > (track.halfWidth * 0.45);

          if (!kart.autoDrifting && curMag >= enterThresh && needMoreTurn && !tooCloseInner && kart.speed >= minDriftSpd) {
            kart.autoDrifting = true;
          } else if (kart.autoDrifting) {
            const alignedWithExit = (-roadErr * (kart.driftDir || curveDir)) < -0.04;
            if (curMag < enterThresh * 0.40 || alignedWithExit || tooCloseInner || kart.speed < minDriftSpd * 0.85) {
              kart.autoDrifting = false;
            }
          }
          if (kart.autoDrifting) {
            finalDrift = true;
            autoDriftDirHint = curveDir;
            // Smoothly counter-balance steer inside auto-drift so kart hugs center of corner without touching inner rail!
            if (Math.abs(steerIn) <= 0.05) {
              finalSteer = clamp(roadSteer, -1, 1);
            }
          }
        } else {
          kart.autoDrifting = false;
        }

        ctrl = {
          steer: finalSteer,
          rawSteer: steerIn,
          accel: !!this.input.accel,
          drift: finalDrift,
          autoDriftDirHint,
          brake: !!this.input.brake,
          aiSpeedMult: 1.0,
        };
      } else {
        kart.autoDrifting = false;
        ctrl = this._computeAiControls(kart, dt);
      }

      if (Math.abs(ctrl.steer) > 0.12) {
        kart.lastSteerSign = Math.sign(ctrl.steer);
      }

      // ===== ★ 수정 1: 프레임 독립 조향 입력 보간 (눌렀을 때 서서히 증가, 떼면 서서히 중앙 복귀!) =====
      const steerCfg = this.cfg.steering || {};
      const interpSpeed = Number(steerCfg.interpSpeed) || phys.steerResponse || 5.2;
      const returnSpeed = Number(steerCfg.returnSpeed) || 7.4;
      const hasSteerInput = Math.abs(ctrl.steer) > 0.02;
      const steerRate = hasSteerInput ? interpSpeed : returnSpeed;
      const steerAlpha = 1 - Math.exp(-steerRate * dt);
      kart.steerSmoothed += (ctrl.steer - kart.steerSmoothed) * steerAlpha;
      if (!hasSteerInput && Math.abs(kart.steerSmoothed) < 0.004) {
        kart.steerSmoothed = 0;
      }

      // ===== ★ 수정 2: 가속 커브 (초반 부드럽게 → 중반 쭉 탄력 → 최고속 부드럽게 안착, 약 2.5~3.0초!) =====
      const accelCfg = this.cfg.acceleration || {};
      const ctrlCfg = this.cfg.controls || {};
      const maxSpeedBase = Number(accelCfg.maxSpeed) || phys.maxSpeed || 50.0;
      const baseAccel = Number(accelCfg.baseAccel) || Number(ctrlCfg.accelRate) || phys.accel || 22.0;
      const targetZeroToMax = Number(accelCfg.targetZeroToMaxSec) || 2.7;
      const timeScale = 2.7 / Math.max(0.5, targetZeroToMax);
      const earlyF = Number(accelCfg.earlyCurveFactor) || 0.56;
      const midF = Number(accelCfg.midCurveFactor) || 1.32;
      const topF = Number(accelCfg.topEndTaper) || 0.50;
      const coastDecel = Number(ctrlCfg.coastDecel) || 16.0;

      const accel = baseAccel * timeScale * (kart.passive.accelMult || 1.0);
      const driftCtrl = kart.passive.driftControlMult || 1.0;
      const boostChargeMult = kart.passive.boostChargeMult || 1.0;

      // Offroad check
      const isOffroad = Math.abs(kart.lateral) > track.halfWidth - 0.6;
      let speedCap = maxSpeedBase * ctrl.aiSpeedMult;
      if (kart.isDrifting) speedCap *= phys.driftSpeedKeep;
      if (isOffroad && kart.boostTimer <= 0 && kart.invincibleTimer <= 0) {
        speedCap *= phys.offroadSpeedMult;
      }
      if (kart.slowTimer > 0 && kart.invincibleTimer <= 0) {
        speedCap *= kart.slowMult;
      }
      if (kart.boostTimer > 0) {
        speedCap += kart.boostAddSpeed;
      }

      // ★ Longitudinal acceleration (S-커브 가속 + 자동가속 토글 ON vs 수동 액셀 + 부스트 별도 순간 가속!)
      const wantAccel = !kart.isPlayer || this.autoAccel || ctrl.accel || kart.boostTimer > 0;
      if (kart.spinTimer > 0) {
        const minSpinSpd = maxSpeedBase * (phys.spinKeepSpeedRatio || 0.42) * 0.45;
        kart.speed = Math.max(minSpinSpd, kart.speed - phys.brakeDecel * 0.65 * dt);
      } else if (ctrl.brake) {
        kart.speed = Math.max(-maxSpeedBase * 0.25, kart.speed - phys.brakeDecel * dt);
      } else if (wantAccel) {
        const spdRatio = clamp(kart.speed / Math.max(1, maxSpeedBase), 0, 1);
        let effAccel;
        if (kart.boostTimer > 0) {
          // Drift boost / Rocket boost provides crisp instant acceleration ON TOP of base curve!
          effAccel = baseAccel * 2.4 * (kart.passive.accelMult || 1.0);
        } else {
          // Smooth S-curve: slow launch -> strong mid-band pull -> smooth top-end settle
          const earlyToMid = smoothstep(0.0, 0.42, spdRatio);
          const midToTop = smoothstep(0.62, 1.0, spdRatio);
          const risingMult = earlyF + (midF - earlyF) * earlyToMid;
          const curveMult = risingMult + (topF - risingMult) * midToTop;
          effAccel = accel * curveMult;
        }
        if (kart.speed < speedCap) {
          kart.speed = Math.min(speedCap, kart.speed + effAccel * dt);
        } else {
          // Smooth bleed down after boost ends
          kart.speed = Math.max(speedCap, kart.speed - 22.0 * dt);
        }
      } else {
        // Manual mode coasting smoothly when accel button released
        kart.speed = Math.max(0, kart.speed - coastDecel * dt);
      }

      // ===== ★ DRIFT STATE MACHINE =====
      const deepOffroad = Math.abs(kart.lateral) > track.halfWidth + 2.4;
      const canDrift = kart.spinTimer <= 0 && kart.speed >= phys.maxSpeed * phys.driftMinSpeedRatio && !deepOffroad;
      if (ctrl.drift && canDrift) {
        if (!kart.isDrifting) {
          kart.isDrifting = true;
          kart.driftDir = ctrl.autoDriftDirHint
            ? ctrl.autoDriftDirHint
            : (Math.abs(ctrl.steer) > 0.08 ? Math.sign(ctrl.steer) : kart.lastSteerSign);
          kart.driftGauge = 0;
          kart.driftLevel = 0;
          if (kart.y <= 0.02) kart.hopVel = phys.driftHopVel;
          if (kart.isPlayer) this.sfx.playHop();
        }

        // Charge drift boost gauge (faster when leaning into drift direction!)
        const leaningIn = (ctrl.steer * kart.driftDir) > 0.15 ? 1 : 0;
        const chargeDelta = (phys.driftChargeRate + leaningIn * phys.driftSteerBonusCharge) * boostChargeMult * dt;
        kart.driftGauge = clamp(kart.driftGauge + chargeDelta, 0, 1.0);

        // Check drift boost level threshold
        let newLv = 0;
        const levels = phys.driftBoostLevels || [];
        for (const lv of levels) {
          if (kart.driftGauge >= lv.minGauge) newLv = lv.level;
        }
        if (newLv > kart.driftLevel) {
          kart.driftLevel = newLv;
          const lvDef = levels.find((l) => l.level === newLv);
          if (kart.isPlayer) this.sfx.playDriftLevel(newLv);
          if (lvDef) this._spawnBurst(kart.x, 0.5, kart.z, lvDef.color, 8);
        }

        // Emit subtle sparks during drift
        if (kart.driftLevel > 0 && Math.random() < 0.45) {
          const lvDef = levels.find((l) => l.level === kart.driftLevel);
          this._spawnBurst(kart.x - Math.sin(kart.yaw) * 1.4, 0.35, kart.z - Math.cos(kart.yaw) * 1.4, lvDef ? lvDef.color : "#38bdf8", 1);
        }
      } else if (kart.isDrifting) {
        // Release drift -> trigger Mini-Turbo if charged!
        this._releaseDriftBoost(kart);
      }

      // ===== ★ 수정 1B: 비선형 조향 곡선 + 속도별 조향 + 최대 각속도(maxTurnRate) 상한 + 직진 미세 보조 =====
      const maxTurnRate = Number(steerCfg.maxTurnRate) || phys.steerSpeed || 0.92;
      const driftMaxTurn = Number(steerCfg.driftMaxTurnRate) || 1.38;
      const turnSmooth = Number(steerCfg.turnRateSmoothing) || 5.2;
      const steerExp = Number(steerCfg.steerExponent) || 1.65;
      const lowSpdF = Number(steerCfg.lowSpeedSteerFactor) || 1.05;
      const highSpdF = Number(steerCfg.highSpeedSteerFactor) || 0.52;
      const straightAssist = Number(steerCfg.straightAssist) || 0.0;

      // Non-linear response curve: tiny taps give ultra-gentle lane micro-adjustment; full hold carves smooth turns!
      const shapedSteer = Math.sign(kart.steerSmoothed) * Math.pow(Math.abs(kart.steerSmoothed), steerExp);

      const spdNorm = clamp(Math.abs(kart.speed) / Math.max(1, maxSpeedBase), 0, 1);
      // Standing still barely turns; low speed is agile; high speed gently calms sensitivity to prevent spinout!
      const moveGate = clamp(Math.abs(kart.speed) / 4.0, 0.10, 1.0);
      const speedSteerSens = lowSpdF + (highSpdF - lowSpdF) * spdNorm;

      let targetYawRate = 0;
      let lateralSlideVel = 0;
      let targetVisualSlip = 0;

      if (kart.isDrifting && kart.driftDir !== 0) {
        // Base drift turn in driftDir, modulated smoothly by steerSmoothed (-1..+1)
        const align = kart.steerSmoothed * kart.driftDir; // +1 = deeper inside, -1 = countersteer wider
        const turnFactor = align >= 0
          ? (0.40 + align * 0.52) * phys.driftSteerMult
          : Math.max(0.05, (0.40 + align * 0.34)) * phys.driftSteerMult;
        const rawDriftRate = -kart.driftDir * driftMaxTurn * turnFactor * Math.min(1.22, 0.90 + driftCtrl * 0.10) * moveGate;
        targetYawRate = clamp(rawDriftRate, -driftMaxTurn, driftMaxTurn);

        // Outward slide (reduced by water dragon's driftControlMult!)
        const slideFactor = phys.driftLateralSlide / driftCtrl;
        lateralSlideVel = -kart.driftDir * kart.speed * slideFactor * 0.28;
        targetVisualSlip = -kart.driftDir * (phys.driftSlipAngleDeg * Math.PI / 180);
      } else {
        const rawTurnRate = -shapedSteer * maxTurnRate * speedSteerSens * moveGate;
        targetYawRate = clamp(rawTurnRate, -maxTurnRate, maxTurnRate);
        targetVisualSlip = -shapedSteer * 0.085;
      }

      // Frame-independent damping on angular velocity -> guaranteed smooth curves, zero instant snapping!
      const turnAlpha = 1 - Math.exp(-turnSmooth * dt);
      kart.turnRate += (targetYawRate - kart.turnRate) * turnAlpha;
      let yawDelta = kart.turnRate * dt;

      // Gentle road alignment assist when player is NOT actively steering (keeps straight driving rock-steady!)
      if (kart.isPlayer && !hasSteerInput && !kart.isDrifting && kart.spinTimer <= 0 && straightAssist > 0 && kart.speed > 10) {
        const curPt = track.points[kart.trackIdx];
        if (curPt) {
          const roadErr = wrapAngle(curPt.yaw - kart.yaw);
          if (Math.abs(roadErr) < 0.45) {
            yawDelta += clamp(roadErr * straightAssist * 4.5, -0.35, 0.35) * dt;
          }
        }
      }

      if (kart.spinTimer <= 0) {
        kart.yaw = wrapAngle(kart.yaw + yawDelta);
      }
      kart.visualSlipYaw += (targetVisualSlip - kart.visualSlipYaw) * (1 - Math.exp(-9.0 * dt));

      // Smooth driver lean (-1 = leaning left, +1 = leaning right) for cute cockpit character animation!
      const drvCfg = this.cfg.driver || {};
      const leanTarget = (drvCfg.leanEnabled !== false)
        ? clamp(kart.isDrifting ? (kart.driftDir * 0.85 + kart.steerSmoothed * 0.25) : kart.steerSmoothed, -1, 1)
        : 0;
      const leanAlpha = 1 - Math.exp(-(Number(drvCfg.leanSmoothSpeed) || 9.0) * dt);
      kart.driverLean += (leanTarget - kart.driverLean) * leanAlpha;

      // Integrate position (save previous position for swept anti-tunneling pickup checks)
      const prevX = kart.x;
      const prevZ = kart.z;
      const fwdX = Math.sin(kart.yaw);
      const fwdZ = Math.cos(kart.yaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;
      kart.x += (fwdX * kart.speed + rightX * lateralSlideVel) * dt;
      kart.z += (fwdZ * kart.speed + rightZ * lateralSlideVel) * dt;
      kart.wheelSpin += kart.speed * dt * 1.4;

      // Project onto track & handle wall bounds + lap progression
      const prevT = kart.progressT;
      const proj = track.project(kart.x, kart.z, kart.trackIdx);
      kart.trackIdx = proj.idx;
      kart.progressS = proj.s;
      kart.progressT = proj.t;
      kart.lateral = proj.lateral;
      kart.streetName = proj.point.street;
      kart.streetKo = proj.point.ko;

      // ★ 3) 부드러운 벽 충돌 처리 (즉시 정지/강한 반동 금지 → 살짝 감속 + 도로 중앙으로 부드럽게 밀어줌!)
      if (Math.abs(proj.lateral) > track.maxWallOffset) {
        const sign = Math.sign(proj.lateral);
        const wKeep = (assistCfg && Number(assistCfg.wallSpeedKeep)) || 0.82;
        const pushForce = (assistCfg && Number(assistCfg.wallPushInForce)) || 7.5;
        const alignRate = (assistCfg && Number(assistCfg.wallAlignRate)) || 0.50;

        if (kart.wallHitCooldown <= 0) {
          kart.wallHitCount++;
          kart.wallHitCooldown = 0.6;
        }

        // Clamp cleanly inside guardrail and gently glide inward toward road center!
        const pushStep = Math.min(2.2, pushForce * dt);
        const targetLat = sign * Math.max(0, track.maxWallOffset - pushStep);
        kart.x = proj.point.x + proj.point.rx * targetLat;
        kart.z = proj.point.z + proj.point.rz * targetLat;
        kart.lateral = targetLat;

        // Gentle speed preservation (NEVER hard-stop against a wall!)
        const minWallSpeed = maxSpeedBase * wKeep * 0.72;
        const softDecel = 1 - (1 - wKeep) * Math.min(1, dt * 4.0);
        if (kart.speed > minWallSpeed) {
          kart.speed = Math.max(minWallSpeed, kart.speed * softDecel);
        }

        // Smoothly re-align heading back along the road so even head-on hits glide right out!
        const alignErr = wrapAngle(proj.point.yaw - kart.yaw);
        kart.yaw = wrapAngle(kart.yaw + alignErr * alignRate);
        kart.turnRate *= 0.45;
        if (kart.speed > 12 && Math.random() < 0.4) {
          this._spawnBurst(kart.x, 0.7, kart.z, "#fde047", 2);
        }
      }

      // Lap tracking (must pass halfway mark before counting a full lap!)
      if (kart.progressT > 0.38 && kart.progressT < 0.72) {
        kart.passedHalfLap = true;
      }
      if (prevT > 0.78 && kart.progressT < 0.22) {
        if (!kart.crossedStartOnce) {
          kart.crossedStartOnce = true;
          kart.lapStartTime = this.raceTime;
        } else if (kart.passedHalfLap) {
          const lapDur = this.raceTime - kart.lapStartTime;
          if (lapDur > 3 && lapDur < kart.bestLapSec) kart.bestLapSec = lapDur;
          kart.lapStartTime = this.raceTime;
          kart.passedHalfLap = false;
          kart.lap++;

          const totalLaps = this.cfg.race.laps || 3;
          if (kart.lap > totalLaps && !kart.finished) {
            kart.finished = true;
            kart.finishTime = this.raceTime;
            kart.lap = totalLaps;
            if (kart.isPlayer) {
              this._finishRace();
            }
          } else if (kart.isPlayer) {
            const isFinal = kart.lap === totalLaps;
            this.sfx.playLap(isFinal);
            this._pushToast(isFinal ? "🔥 FINAL LAP!! 마지막 바퀴!" : `🏁 LAP ${kart.lap} / ${totalLaps}`, "#facc15");
          }
        }
      }

      // Check boost pads
      if (kart.padCooldown <= 0) {
        for (const pad of track.boostPads) {
          const d = Math.hypot(kart.x - pad.x, kart.z - pad.z);
          if (d < 4.3) {
            kart.boostTimer = Math.max(kart.boostTimer, phys.boostPadDurationSec);
            kart.boostAddSpeed = Math.max(kart.boostAddSpeed, phys.boostPadAddSpeed);
            kart.boostColor = "#22d3ee";
            kart.speed = Math.max(kart.speed, phys.maxSpeed + phys.boostPadAddSpeed * 0.65);
            kart.padCooldown = 0.75;
            this._spawnBurst(kart.x, 0.7, kart.z, "#22d3ee", 12);
            if (kart.isPlayer) {
              this.sfx.playBoost(false);
              this.cameraShake = Math.max(this.cameraShake, 0.18);
              this._pushToast("⚡ 부스트 패드!!", "#22d3ee");
            }
            break;
          }
        }
      }

      // Check item boxes (swept midpoint check prevents high-speed boost tunneling!)
      const boxCfg = this.cfg.race.itemBoxes;
      const maxSlots = kart.passive.maxItemSlots || 1;
      const pickR = boxCfg.pickupRadius || 3.4;
      const midX = (prevX + kart.x) * 0.5;
      const midZ = (prevZ + kart.z) * 0.5;
      for (const box of track.itemBoxes) {
        if (!box.active) continue;
        const dNow = Math.hypot(kart.x - box.x, kart.z - box.z);
        const dPrev = Math.hypot(prevX - box.x, prevZ - box.z);
        const dMid = Math.hypot(midX - box.x, midZ - box.z);
        if (Math.min(dNow, dPrev, dMid) < pickR) {
          box.active = false;
          box.respawnTimer = boxCfg.respawnSec || 4.5;
          this._spawnBurst(box.x, 1.5, box.z, "#fde047", 14);
          const canHoldMore = (kart.itemSlots.length + (kart.pendingItem ? 1 : 0)) < maxSlots;
          if (canHoldMore) {
            const rolled = this._rollRandomItem(kart);
            if (rolled) {
              kart.itemsCollected++;
              kart.pendingItem = rolled;
              kart.itemRollTimer = boxCfg.rollDurationSec || 0.55;
              if (kart.isPlayer) this.sfx.playItemBox();
            }
          }
          break;
        }
      }
    }

    _releaseDriftBoost(kart) {
      const levels = this.cfg.physics.driftBoostLevels || [];
      const lvDef = levels.find((l) => l.level === kart.driftLevel);
      if (lvDef) {
        kart.boostTimer = Math.max(kart.boostTimer, lvDef.durationSec);
        kart.boostAddSpeed = Math.max(kart.boostAddSpeed, lvDef.addSpeed);
        kart.boostColor = lvDef.color;
        kart.speed = Math.max(kart.speed, this.cfg.physics.maxSpeed + lvDef.addSpeed * 0.65);
        kart.driftBoostCount++;
        this._spawnBurst(kart.x, 0.8, kart.z, lvDef.color, 16);
        if (kart.isPlayer) {
          this.sfx.playBoost(lvDef.level >= 2);
          this.cameraShake = Math.max(this.cameraShake, 0.18 + lvDef.level * 0.08);
          this._pushToast(`💨 ${lvDef.name}`, lvDef.color);
        }
      }
      kart.isDrifting = false;
      kart.driftDir = 0;
      kart.driftGauge = 0;
      kart.driftLevel = 0;
    }

    _resolveKartCollisions() {
      const minDist = (this.cfg.physics.kartCollisionRadius || 1.75) * 2;
      for (let i = 0; i < this.karts.length; i++) {
        for (let j = i + 1; j < this.karts.length; j++) {
          const a = this.karts[i];
          const b = this.karts[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.001 && d < minDist) {
            const push = (minDist - d) * 0.52;
            const nx = dx / d;
            const nz = dz / d;
            a.x -= nx * push;
            a.z -= nz * push;
            b.x += nx * push;
            b.z += nz * push;
            // Invincible aura knocks rival spinning!
            if (a.invincibleTimer > 0 && b.invincibleTimer <= 0) {
              this._applySpinHit(b, 1.2, a, "무지개 오라 충돌");
            } else if (b.invincibleTimer > 0 && a.invincibleTimer <= 0) {
              this._applySpinHit(a, 1.2, b, "무지개 오라 충돌");
            }
          }
        }
      }
    }

    _updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.age += dt;
        p.ttl -= dt;
        if (p.ttl <= 0) {
          if (p.kind === "mud_throw") {
            // Splatter into slow_zone puddle right ahead on road!
            this.hazards.push({
              id: this.nextEntityId++,
              kind: "slow_zone",
              itemId: p.itemId,
              icon: p.icon,
              color: p.color,
              ownerId: p.ownerId,
              x: p.x,
              z: p.z,
              radius: p.zoneRadius || 4.5,
              slowMult: p.slowMult || 0.58,
              slowDurationSec: p.slowDurationSec || 2.3,
              ttl: p.zoneTtl || 18.0,
              graceTimer: 0.25,
              age: 0,
            });
            this._spawnBurst(p.x, 0.6, p.z, p.color, 12);
            this.sfx.playMudSplat();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.kind === "homing") {
          const target = this.karts.find((k) => k.id === p.targetId && !k.finished);
          if (target) {
            const desiredYaw = Math.atan2(target.x - p.x, target.z - p.z);
            const diff = wrapAngle(desiredYaw - p.yaw);
            p.yaw = wrapAngle(p.yaw + clamp(diff, -p.turnRate * dt, p.turnRate * dt));
            p.vx = Math.sin(p.yaw) * p.speed;
            p.vz = Math.cos(p.yaw) * p.speed;
          }
        }

        p.x += p.vx * dt;
        p.z += p.vz * dt;

        // Check wall bounce for straight projectiles
        const proj = this.track.project(p.x, p.z, -1);
        if (Math.abs(proj.lateral) > this.track.maxWallOffset + 2.0 && p.kind === "straight") {
          this._spawnBurst(p.x, 1.0, p.z, p.color, 10);
          this.projectiles.splice(i, 1);
          continue;
        }

        // Check hit against karts
        let hit = false;
        const owner = this.karts.find((k) => k.id === p.ownerId);
        for (const k of this.karts) {
          if (k.id === p.ownerId && p.age < 0.35) continue;
          const dist = Math.hypot(k.x - p.x, k.z - p.z);
          if (dist < p.radius + 1.55) {
            if (p.kind === "mud_throw") {
              // Direct front hit with sticky mud! Slow target + drop puddle underneath
              if (!this._tryConsumeShield(k, owner)) {
                k.slowTimer = Math.max(k.slowTimer, p.slowDurationSec || 2.3);
                k.slowMult = Math.min(k.slowMult, p.slowMult || 0.58);
                if (owner) owner.hitsLanded++;
                this.sfx.playMudSplat();
                this._spawnBurst(k.x, 1.1, k.z, p.color, 14);
                if (k.isPlayer) this._pushToast(`🟤 ${owner ? owner.shortName + "의 " : ""}끈끈이 진흙 직격! 감속!`, "#d97706");
                else if (owner && owner.isPlayer) this._pushToast(`🟤 ${k.shortName} 진흙 명중! 감속!`, "#fbbf24");
              }
              this.hazards.push({
                id: this.nextEntityId++,
                kind: "slow_zone",
                itemId: p.itemId,
                icon: p.icon,
                color: p.color,
                ownerId: p.ownerId,
                x: k.x,
                z: k.z,
                radius: p.zoneRadius || 4.5,
                slowMult: p.slowMult || 0.58,
                slowDurationSec: p.slowDurationSec || 2.3,
                ttl: p.zoneTtl || 18.0,
                graceTimer: 0.35,
                age: 0,
              });
            } else {
              this._applySpinHit(k, p.stunSec, owner, `${p.icon} 공격`);
            }
            hit = true;
            break;
          }
        }
        if (hit) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    _updateHazards(dt) {
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const h = this.hazards[i];
        h.age += dt;
        h.ttl -= dt;
        if (h.graceTimer > 0) h.graceTimer = Math.max(0, h.graceTimer - dt);
        if (h.ttl <= 0) {
          this.hazards.splice(i, 1);
          continue;
        }

        const owner = this.karts.find((k) => k.id === h.ownerId);
        let remove = false;
        for (const k of this.karts) {
          if (k.id === h.ownerId && h.graceTimer > 0) continue;
          const dist = Math.hypot(k.x - h.x, k.z - h.z);
          if (dist < h.radius + 1.2) {
            if (h.kind === "hazard") {
              this._applySpinHit(k, h.stunSec, owner, `${h.icon} 함정`);
              remove = true;
              break;
            } else if (h.kind === "slow_zone") {
              if (!this._tryConsumeShield(k, owner)) {
                const wasSlow = k.slowTimer > 0.3;
                k.slowTimer = Math.max(k.slowTimer, h.slowDurationSec || 2.6);
                k.slowMult = Math.min(k.slowMult, h.slowMult || 0.48);
                if (!wasSlow) {
                  this.sfx.playMudSplat();
                  this._spawnBurst(k.x, 0.5, k.z, h.color, 10);
                  if (k.isPlayer) this._pushToast(`${h.icon} 진흙에 빠졌다! 감속!`, "#d97706");
                  else if (owner && owner.isPlayer) {
                    owner.hitsLanded++;
                    this._pushToast(`🟤 ${k.shortName} 진흙 함정 적중!`, "#fbbf24");
                  }
                }
              }
            }
          }
        }
        if (remove) this.hazards.splice(i, 1);
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vy -= 18 * dt;
        if (pt.y < 0.1) pt.y = 0.1;
      }
    }

    _updateRanks() {
      const L = this.track.totalLength || 1;
      const scored = this.karts.map((k) => {
        // Before crossing start line on Lap 1, treat progressS near totalLength as negative
        let effectiveS = k.progressS;
        if (!k.crossedStartOnce && k.lap === 1 && k.progressT > 0.7) {
          effectiveS = k.progressS - L;
        }
        const score = k.finished
          ? 1e9 - k.finishTime
          : (k.lap - 1) * L + effectiveS;
        return { kart: k, score };
      });
      scored.sort((a, b) => b.score - a.score);
      scored.forEach((entry, idx) => {
        entry.kart.rank = idx + 1;
      });
    }

    _finishRace() {
      this._updateRanks();
      this.phase = "finished";
      this.sfx.stopEngine();

      // Estimate remaining finish times for unfinished AIs so podium table looks crisp
      const L = this.track.totalLength || 1;
      const totalLaps = this.cfg.race.laps || 3;
      const totalDist = totalLaps * L;
      for (const k of this.karts) {
        if (!k.finished) {
          const curDist = Math.max(1, (k.lap - 1) * L + k.progressS);
          const remain = Math.max(5, totalDist - curDist);
          const avgSpd = Math.max(30, this.cfg.physics.maxSpeed * 0.85);
          k.finishTime = this.raceTime + remain / avgSpd;
        }
      }
      this._updateRanks();
      const p = this.getPlayerKart();
      this.sfx.playFinish(p ? p.rank : 1);
      if (this.onFinish) this.onFinish(this.getSnapshot());
    }

    getSnapshot() {
      const p = this.getPlayerKart();
      const sorted = [...this.karts].sort((a, b) => a.rank - b.rank);
      return {
        phase: this.phase,
        countdown: Math.ceil(this.countdownTimer),
        raceTime: this.raceTime,
        totalLaps: this.cfg.race.laps || 3,
        autoAccel: this.autoAccel,
        assistMode: this.assistMode,
        aiItemsUsed: this.aiItemsUsed,
        player: p ? {
          id: p.id,
          name: p.name,
          shortName: p.shortName,
          icon: p.icon,
          speedKmh: Math.round(Math.abs(p.speed) * (this.cfg.physics.speedDisplayMult || 3.0)),
          speed: p.speed,
          steerSmoothed: p.steerSmoothed,
          turnRate: p.turnRate,
          driverLean: p.driverLean,
          rank: p.rank,
          totalRacers: this.karts.length,
          lap: Math.min(p.lap, this.cfg.race.laps || 3),
          isDrifting: p.isDrifting,
          autoDrifting: p.autoDrifting,
          wallHitCount: p.wallHitCount,
          driftGauge: p.driftGauge,
          driftLevel: p.driftLevel,
          boostTimer: p.boostTimer,
          shieldCharges: p.shieldCharges,
          shieldTimer: p.shieldTimer,
          slowTimer: p.slowTimer,
          cloudTimer: p.cloudTimer,
          hitInvulnTimer: p.hitInvulnTimer,
          fogTimer: p.fogTimer,
          reverseTimer: p.reverseTimer,
          itemSlots: p.itemSlots,
          maxItemSlots: p.passive.maxItemSlots || 1,
          itemRollTimer: p.itemRollTimer,
          streetName: p.streetName,
          streetKo: p.streetKo,
          driftBoostCount: p.driftBoostCount,
          itemsCollected: p.itemsCollected,
          itemsUsed: p.itemsUsed,
          hitsLanded: p.hitsLanded,
          bestLapSec: p.bestLapSec,
          finishTime: p.finishTime,
          passive: p.passive,
        } : null,
        standings: sorted.map((k) => ({
          id: k.id,
          name: k.name,
          shortName: k.shortName,
          icon: k.icon,
          imagePath: k.imagePath,
          kartColor: k.kartColor,
          isPlayer: k.isPlayer,
          rank: k.rank,
          lap: k.lap,
          finishTime: k.finishTime,
          finished: k.finished,
          x: k.x,
          z: k.z,
        })),
        toasts: this.toasts.slice(),
        activeProjectiles: this.projectiles.length,
        activeHazards: this.hazards.length,
      };
    }
  }

  window.KartEngine = KartEngine;
})();
