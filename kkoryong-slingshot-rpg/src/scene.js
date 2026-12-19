(() => {
  "use strict";

  const CFG = window.SRPG_CONFIG;
  const STORAGE = window.SRPG_STORAGE;
  const SFX = window.SRPG_SFX;

  // 선명한 과일 + 진화 과일 텍스처 생성
  function createFruitTextures(scene) {
    const specs = [
      { key: "fruit_apple", r: 22, evolved: false },
      { key: "fruit_apple_evo", r: 24, evolved: true },
      { key: "fruit_grape", r: 20, evolved: false },
      { key: "fruit_grape_evo", r: 22, evolved: true },
      { key: "fruit_donut", r: 21, evolved: false },
      { key: "fruit_donut_evo", r: 23, evolved: true },
    ];
    specs.forEach(({ key, r, evolved }) => {
      if (scene.textures.exists(key)) return;
      const size = (r + 8) * 2;
      const cx = size / 2;
      const cy = size / 2;
      const g = scene.make.graphics({ x: 0, y: 0, add: false });

      if (evolved) {
        g.fillStyle(0xfacc15, 0.34);
        g.fillCircle(cx, cy, r + 5);
      }

      if (key.startsWith("fruit_apple")) {
        g.fillStyle(evolved ? 0xdc2626 : 0xef4444, 1);
        g.fillCircle(cx, cy + 1, r);
        g.lineStyle(2.5, evolved ? 0xfacc15 : 0x7f1d1d, 1);
        g.strokeCircle(cx, cy + 1, r);
        g.fillStyle(evolved ? 0xfde047 : 0xfca5a5, 0.72);
        g.fillEllipse(cx - r * 0.32, cy - r * 0.25, r * 0.44, r * 0.28);
        // 잎사귀
        g.fillStyle(evolved ? 0xf97316 : 0x22c55e, 1);
        g.fillEllipse(cx + 5, cy - r + 1, 10, 6);
        g.fillStyle(0x1f2937, 1);
        g.fillCircle(cx - 5, cy + 1, 2.3);
        g.fillCircle(cx + 5, cy + 1, 2.3);
      } else if (key.startsWith("fruit_grape")) {
        const col = evolved ? 0x9333ea : 0xa855f7;
        const pts = [
          [0, -7], [-7, -2], [7, -2], [-4, 6], [4, 6], [0, 12],
        ];
        pts.forEach(([dx, dy]) => {
          g.fillStyle(col, 1);
          g.fillCircle(cx + dx, cy + dy - 2, 8);
          g.lineStyle(1.6, evolved ? 0xfef08a : 0x581c87, 1);
          g.strokeCircle(cx + dx, cy + dy - 2, 8);
        });
        g.fillStyle(evolved ? 0xfacc15 : 0x22c55e, 1);
        g.fillEllipse(cx, cy - r + 4, 11, 5);
      } else {
        // 도넛 (바깥 링 + 핑크/황금 아이싱 + 스프링클)
        g.fillStyle(evolved ? 0xeab308 : 0xd97706, 1);
        g.fillCircle(cx, cy, r);
        g.fillStyle(evolved ? 0xfef08a : 0xf472b6, 1);
        g.fillCircle(cx, cy, r - 3.5);
        g.fillStyle(0x0369a1, 1);
        g.fillCircle(cx, cy, r * 0.34);
        g.lineStyle(2.5, evolved ? 0xffffff : 0x9d174d, 1);
        g.strokeCircle(cx, cy, r);
        const spr = [[-8, -7, 0xfef08a], [8, -6, 0x38bdf8], [-7, 8, 0x4ade80], [8, 7, 0xffffff]];
        spr.forEach(([dx, dy, c]) => {
          g.fillStyle(c, 1);
          g.fillCircle(cx + dx, cy + dy, 2.2);
        });
      }

      g.generateTexture(key, size, size);
      g.destroy();
    });
  }

  class SlingshotRpgScene extends Phaser.Scene {
    constructor() {
      super({ key: "SlingshotRpgScene" });
      this.stageCfg = null;
      this.saveState = null;
      this.phase = "idle"; // idle | aiming | flying | won | lost
      this.blocks = new Map();
      this.projectiles = [];
      this.debris = [];
      this.coins = [];
      this.confetti = [];
      this.flightTrail = [];

      this.ammoSlots = [];      // [{ uid, fruitId, used }] — 유저가 원하는 과일을 골라 쏠 수 있음!
      this.selectedSlotUid = null;
      this.activeFlightFruitId = null;
      this.skillUsed = false;
      this.shotsFired = 0;
      this.battleCoinsEarned = 0;

      this.loadedFruitGroup = null;
      this.companionSprites = [];
      this.dragonSprite = null;
      this.cageGroup = null;

      this.isDragging = false;
      this.pullPos = { x: CFG.physics.slingshotX, y: CFG.physics.slingshotY };
      this.graceUntil = 0;
      this.flightStartAt = 0;
      this.settleSince = 0;
      this.slowMoTimer = null;
      this.endDelayTimer = null;
    }

    preload() {
      CFG.dragons.forEach((d) => {
        const key = `dragon_${d.id}`;
        if (d.imagePath && !this.textures.exists(key)) {
          this.load.image(key, d.imagePath);
        }
      });
    }

    create() {
      createFruitTextures(this);

      this.bgGraphics = this.add.graphics().setDepth(0);
      this.slingshotBackGfx = this.add.graphics().setDepth(4);
      this.trailGfx = this.add.graphics().setDepth(5);
      this.trajectoryGfx = this.add.graphics().setDepth(6);
      this.slingshotFrontGfx = this.add.graphics().setDepth(14);
      this.fxGraphics = this.add.graphics().setDepth(22);

      const { width, groundY, groundHeight } = CFG.viewport;
      this.groundBody = this.matter.add.rectangle(
        width * 0.5,
        groundY + groundHeight * 0.5,
        width + 320,
        groundHeight,
        {
          isStatic: true,
          friction: CFG.physics.groundFriction,
          restitution: CFG.physics.groundRestitution,
          label: "ground",
        }
      );

      this.matter.world.on("collisionstart", (event) => {
        if (this.phase === "won" || this.phase === "lost") return;
        if (this.time.now < this.graceUntil) return;
        for (const pair of event.pairs) {
          this.handleCollision(pair.bodyA, pair.bodyB);
        }
      });

      this.input.on("pointerdown", (p) => this.onPointerDown(p));
      this.input.on("pointermove", (p) => this.onPointerMove(p));
      this.input.on("pointerup", () => this.onPointerUp());

      this.updateCameraFraming(this.scale.width, this.scale.height);
      this.scale.on("resize", (gameSize) => {
        this.updateCameraFraming(gameSize.width, gameSize.height);
      });

      window.SRPG_SCENE = this;
      if (typeof window.onSrpgSceneReady === "function") {
        window.onSrpgSceneReady(this);
      }
    }

    updateCameraFraming(viewW, viewH) {
      if (!this.cameras || !this.cameras.main) return;
      const worldW = CFG.viewport.width;
      const worldH = CFG.viewport.height;
      const zoom = Math.min(viewW / worldW, viewH / worldH);
      const cam = this.cameras.main;
      cam.setZoom(zoom);
      cam.centerOn(worldW * 0.5, worldH * 0.5);
    }

    drawBackground(theme) {
      const g = this.bgGraphics;
      const { width, groundY } = CFG.viewport;
      g.clear();

      const palettes = {
        meadow: { top: 0x0284c7, mid: 0x7dd3fc, hill: 0x22c55e, ground: 0x15803d, dirt: 0x78350f },
        stream: { top: 0x0369a1, mid: 0x67e8f9, hill: 0x0d9488, ground: 0x0f766e, dirt: 0x1e3a5f },
        glacier: { top: 0x1e3a8a, mid: 0xbae6fd, hill: 0x38bdf8, ground: 0x0284c7, dirt: 0x0c4a6e },
        sunset: { top: 0x9a3412, mid: 0xfdba74, hill: 0xd97706, ground: 0xb45309, dirt: 0x451a03 },
        volcano: { top: 0x450a0a, mid: 0xf97316, hill: 0x7f1d1d, ground: 0x572414, dirt: 0x1c1917 },
      };
      const pal = palettes[theme] || palettes.meadow;
      const padX = 900;
      const padTop = 500;
      const padBot = 500;
      const fullW = width + padX * 2;

      g.fillGradientStyle(pal.top, pal.top, pal.mid, pal.mid, 1);
      g.fillRect(-padX, -padTop, fullW, groundY + padTop);

      g.fillStyle(0xffffff, 0.22);
      g.fillCircle(125, 102, 64);
      g.fillStyle(0xffffff, 0.52);
      g.fillCircle(125, 102, 28);

      g.fillStyle(0xffffff, 0.40);
      [[-80, 120, 40], [275, 118, 36], [312, 112, 30], [545, 92, 34], [580, 88, 28], [815, 128, 38], [1050, 110, 42]].forEach(([cx, cy, cr]) => {
        g.fillCircle(cx, cy, cr);
      });

      g.fillStyle(pal.hill, 0.45);
      [-260, 80, 460, 860, 1240].forEach((hx, idx) => {
        g.fillEllipse(hx, groundY + 26, 460, idx % 2 === 0 ? 185 : 155);
      });
      g.fillStyle(pal.hill, 0.72);
      [-140, 220, 620, 1020].forEach((hx, idx) => {
        g.fillEllipse(hx, groundY + 38, 360, idx % 2 === 0 ? 128 : 110);
      });

      g.fillStyle(pal.dirt, 1);
      g.fillRect(-padX, groundY, fullW, padBot);
      g.fillStyle(pal.ground, 1);
      g.fillRect(-padX, groundY - 6, fullW, 20);
      g.fillStyle(0xffffff, 0.16);
      g.fillRect(-padX, groundY - 6, fullW, 4);
    }

    drawSlingshot(pullX, pullY, showBand) {
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      const gy = CFG.viewport.groundY;
      const aura = this.saveState ? STORAGE.getSlingshotAura(this.saveState.slingshotEnchant) : null;

      const back = this.slingshotBackGfx;
      const front = this.slingshotFrontGfx;
      back.clear();
      front.clear();

      // 리니지 슬링샷 강화 오라 (+4/+7/+9!)
      if (aura) {
        back.lineStyle(18, aura.glowHex, this.saveState.slingshotEnchant >= 7 ? 0.42 : 0.25);
        back.beginPath();
        back.moveTo(sx, gy);
        back.lineTo(sx, sy + 24);
        back.lineTo(sx - 18, sy - 6);
        back.strokePath();
      }

      back.lineStyle(12, 0x5c2d0c, 1);
      back.beginPath();
      back.moveTo(sx, gy);
      back.lineTo(sx, sy + 28);
      back.lineTo(sx - 18, sy - 6);
      back.strokePath();

      back.lineStyle(10, 0x78350f, 1);
      back.beginPath();
      back.moveTo(sx, sy + 28);
      back.lineTo(sx + 16, sy - 6);
      back.strokePath();

      if (aura) {
        back.lineStyle(2.8, aura.glowHex, 0.95);
        back.strokeCircle(sx, sy + 26, 8);
      }

      if (showBand) {
        back.lineStyle(5, 0x3b1806, 1);
        back.beginPath();
        back.moveTo(sx + 16, sy - 4);
        back.lineTo(pullX, pullY);
        back.strokePath();

        front.lineStyle(5.5, aura ? aura.glowHex : 0xf59e0b, 1);
        front.beginPath();
        front.moveTo(sx - 17, sy - 4);
        front.lineTo(pullX, pullY);
        front.strokePath();

        front.fillStyle(0x451a03, 1);
        front.fillCircle(pullX, pullY, 7);
      }
    }

    drawTrajectory(dx, dy) {
      const g = this.trajectoryGfx;
      g.clear();
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      const vx0 = -dx * CFG.physics.launchPowerScale;
      const vy0 = -dy * CFG.physics.launchPowerScale;
      const gPerTick = CFG.physics.gravityY * 0.278;
      const air = 0.004;

      let x = sx + dx;
      let y = sy + dy;
      let vx = vx0;
      let vy = vy0;
      const dots = CFG.physics.trajectoryDots;
      const ticksPerDot = Math.max(2, Math.round(CFG.physics.trajectoryStepMs / 16.67));

      const slot = this.getSelectedSlot();
      const fCfg = slot ? CFG.fruits[slot.fruitId] : CFG.fruits.apple;
      const dotCol = fCfg ? fCfg.trailColor : 0xffffff;

      for (let i = 1; i <= dots; i += 1) {
        for (let t = 0; t < ticksPerDot; t += 1) {
          vx *= (1 - air);
          vy = (vy + gPerTick) * (1 - air);
          x += vx;
          y += vy;
        }
        if (y > CFG.viewport.groundY) break;
        const alpha = Math.max(0.2, 0.94 - (i / dots) * 0.7);
        const r = Math.max(2.8, 5.8 - i * 0.16);
        g.fillStyle(dotCol, alpha);
        g.fillCircle(x, y, r);
        g.lineStyle(1.4, 0x042f2e, alpha * 0.72);
        g.strokeCircle(x, y, r);
      }
    }

    clearStageObjects() {
      if (this.slowMoTimer) {
        this.slowMoTimer.remove(false);
        this.slowMoTimer = null;
      }
      if (this.endDelayTimer) {
        this.endDelayTimer.remove(false);
        this.endDelayTimer = null;
      }
      this.matter.world.engine.timing.timeScale = 1.0;

      this.blocks.forEach((b) => {
        if (b.container) b.container.destroy();
        if (b.body) this.matter.world.remove(b.body);
      });
      this.blocks.clear();

      this.projectiles.forEach((p) => {
        if (p.container) p.container.destroy();
        if (p.body) this.matter.world.remove(p.body);
      });
      this.projectiles = [];

      if (this.loadedFruitGroup) {
        this.loadedFruitGroup.destroy();
        this.loadedFruitGroup = null;
      }
      this.companionSprites.forEach((c) => {
        if (c) c.destroy();
      });
      this.companionSprites = [];

      if (this.dragonSprite) {
        this.dragonSprite.destroy();
        this.dragonSprite = null;
      }
      if (this.cageGroup) {
        this.cageGroup.destroy();
        this.cageGroup = null;
      }

      this.debris = [];
      this.coins = [];
      this.confetti = [];
      this.flightTrail = [];
      this.fxGraphics.clear();
      this.trajectoryGfx.clear();
      this.trailGfx.clear();
    }

    // 장착한 꼬룡이 동료(최대 2마리)를 새총 옆에 배치! (장비 장착 체감!)
    spawnEquippedCompanions() {
      this.companionSprites.forEach((c) => {
        if (c) c.destroy();
      });
      this.companionSprites = [];
      if (!this.saveState) return;

      const eqIds = this.saveState.equippedDragons || [];
      const positions = [
        { x: 98, y: CFG.viewport.groundY - 26 },
        { x: 46, y: CFG.viewport.groundY - 24 },
      ];
      eqIds.forEach((dId, idx) => {
        const dCfg = CFG.dragons.find((d) => d.id === dId);
        const owned = this.saveState.ownedDragons[dId];
        if (!dCfg || !owned || !positions[idx]) return;
        const rCfg = CFG.dragonRanks[owned.rank] || CFG.dragonRanks[0];
        const pos = positions[idx];

        const cont = this.add.container(pos.x, pos.y).setDepth(9);
        const aura = this.add.circle(0, 0, 24, Phaser.Display.Color.HexStringToColor(rCfg.color).color, 0.24);
        aura.setStrokeStyle(2, Phaser.Display.Color.HexStringToColor(rCfg.color).color, 0.9);
        cont.add(aura);

        const texKey = `dragon_${dCfg.id}`;
        if (this.textures.exists(texKey)) {
          const img = this.add.image(0, 0, texKey);
          img.setDisplaySize(44, 44);
          cont.add(img);
        }
        const tag = this.add.text(0, 23, `장착${idx + 1}`, {
          fontFamily: "Pretendard, sans-serif",
          fontSize: "9px",
          fontStyle: "bold",
          color: "#fef08a",
          backgroundColor: "#042f2e",
          padding: { x: 3, y: 1 },
        }).setOrigin(0.5);
        cont.add(tag);

        this.tweens.add({
          targets: cont,
          y: pos.y - 4,
          duration: 680 + idx * 140,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
        this.companionSprites.push(cont);
      });
    }

    loadStage(stageId, saveState) {
      const stage = CFG.stages.find((s) => s.id === stageId);
      if (!stage) return false;
      this.saveState = saveState || this.saveState || STORAGE.load().state;
      this.clearStageObjects();

      this.stageCfg = stage;
      this.ammoSlots = stage.ammo.map((fruitId, i) => ({ uid: i, fruitId, used: false }));
      this.selectedSlotUid = null;
      this.activeFlightFruitId = null;
      this.skillUsed = false;
      this.shotsFired = 0;
      this.battleCoinsEarned = 0;
      this.phase = "idle";
      this.isDragging = false;
      this.graceUntil = this.time.now + 460;

      this.drawBackground(stage.bgTheme);
      this.spawnEquippedCompanions();
      this.spawnTrappedDragon(stage);
      stage.blocks.forEach((bDef) => this.spawnBlock(bDef));

      this.mountSlot(0);
      this.emitHudUpdate();
      return true;
    }

    refreshMetaVisuals(saveState) {
      this.saveState = saveState;
      this.spawnEquippedCompanions();
      if (this.phase === "idle" && this.selectedSlotUid !== null) {
        this.mountSlot(this.selectedSlotUid);
      } else {
        this.drawSlingshot(CFG.physics.slingshotX, CFG.physics.slingshotY, false);
      }
      this.emitHudUpdate();
    }

    getSelectedSlot() {
      return this.ammoSlots.find((s) => s.uid === this.selectedSlotUid && !s.used) || null;
    }

    selectAmmoSlot(uid) {
      if (this.phase !== "idle") return false;
      const target = this.ammoSlots.find((s) => s.uid === uid && !s.used);
      if (!target) return false;
      this.mountSlot(uid);
      this.emitHudUpdate();
      return true;
    }

    createFruitVisual(fruitId, stats) {
      const fCfg = CFG.fruits[fruitId];
      const texKey = stats.isEvolved ? `fruit_${fruitId}_evo` : `fruit_${fruitId}`;
      const cont = this.add.container(0, 0).setDepth(13);

      // 슬링샷 강화 오라 (+4/+7/+9!)
      if (stats.aura) {
        const ring = this.add.circle(0, 0, fCfg.radius + (this.saveState.slingshotEnchant >= 7 ? 8 : 5), stats.aura.glowHex, 0.26);
        ring.setStrokeStyle(this.saveState.slingshotEnchant >= 7 ? 3 : 2, stats.aura.glowHex, 0.95);
        cont.add(ring);
      }

      const img = this.add.image(0, 0, texKey);
      img.setDisplaySize((fCfg.radius + 4) * 2, (fCfg.radius + 4) * 2);
      cont.add(img);
      return cont;
    }

    mountSlot(uid) {
      if (this.loadedFruitGroup) {
        this.loadedFruitGroup.destroy();
        this.loadedFruitGroup = null;
      }
      const slot = this.ammoSlots.find((s) => s.uid === uid && !s.used);
      if (!slot) {
        this.selectedSlotUid = null;
        this.drawSlingshot(CFG.physics.slingshotX, CFG.physics.slingshotY, false);
        return;
      }
      this.selectedSlotUid = slot.uid;
      const stats = STORAGE.getFruitStats(this.saveState, slot.fruitId);
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      this.pullPos = { x: sx, y: sy };
      this.loadedFruitGroup = this.createFruitVisual(slot.fruitId, stats);
      this.loadedFruitGroup.setPosition(sx, sy);
      this.drawSlingshot(sx, sy, true);
    }

    spawnTrappedDragon(stage) {
      const dCfg = CFG.dragons.find((d) => d.id === stage.dragonId) || CFG.dragons[0];
      const { x, y } = stage.dragonPos;

      const dCont = this.add.container(x, y).setDepth(7);
      const texKey = `dragon_${dCfg.id}`;
      if (this.textures.exists(texKey)) {
        const img = this.add.image(0, 0, texKey);
        img.setDisplaySize(58, 58);
        dCont.add(img);
      }
      if (dCfg.isAwakened) {
        const crown = this.add.text(0, -34, "👑", { fontSize: "20px" }).setOrigin(0.5);
        dCont.add(crown);
      }
      this.dragonSprite = dCont;

      this.tweens.add({
        targets: dCont,
        y: y - 4,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      const cage = this.add.container(x, y).setDepth(8);
      const cg = this.add.graphics();
      cg.fillStyle(0xfef08a, 0.14);
      cg.fillRoundedRect(-30, -32, 60, 64, 12);
      cg.lineStyle(3, 0xfacc15, 0.92);
      cg.strokeRoundedRect(-30, -32, 60, 64, 12);
      for (let bx = -16; bx <= 16; bx += 11) {
        cg.lineStyle(2.2, 0xfde047, 0.68);
        cg.beginPath();
        cg.moveTo(bx, -30);
        cg.lineTo(bx, 30);
        cg.strokePath();
      }
      cage.add(cg);
      const helpTxt = this.add.text(0, 26, "구해줘!", {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#fef9c3",
        backgroundColor: "#064e3b",
        padding: { x: 4, y: 1 },
      }).setOrigin(0.5);
      cage.add(helpTxt);
      this.cageGroup = cage;
    }

    spawnBlock(bDef) {
      const mCfg = CFG.blocks[bDef.type] || CFG.blocks.wood;
      const shape = bDef.shape || "rect";
      const opts = {
        density: mCfg.density,
        restitution: mCfg.restitution,
        friction: mCfg.friction,
        frictionAir: 0.008,
        label: "block",
      };

      let body = null;
      const w = bDef.w || (bDef.r ? bDef.r * 2 : 48);
      const h = bDef.h || (bDef.r ? bDef.r * 2 : 48);
      const r = bDef.r || Math.min(w, h) * 0.5;

      if (shape === "circle") {
        body = this.matter.add.circle(bDef.x, bDef.y, r, opts);
      } else if (shape === "hex") {
        body = this.matter.add.polygon(bDef.x, bDef.y, 6, r, opts);
      } else if (shape === "trapezoid") {
        body = this.matter.add.trapezoid(bDef.x, bDef.y, w, h, 0.36, opts);
      } else if (shape === "triangle") {
        const hw = w * 0.5;
        const hh = h * 0.5;
        body = this.matter.add.fromVertices(
          bDef.x,
          bDef.y,
          [{ x: 0, y: -hh }, { x: hw, y: hh }, { x: -hw, y: hh }],
          opts
        );
      } else {
        body = this.matter.add.rectangle(bDef.x, bDef.y, w, h, opts);
      }

      const localVerts = shape === "circle"
        ? null
        : body.vertices.map((v) => ({ x: v.x - body.position.x, y: v.y - body.position.y }));

      const container = this.add.container(body.position.x, body.position.y).setDepth(10);
      const gfx = this.add.graphics();
      container.add(gfx);

      let lockTxt = null;
      if (bDef.isTarget) {
        const iconPx = Math.min(22, Math.max(14, Math.min(w, h) * 0.48));
        lockTxt = this.add.text(0, shape === "triangle" ? 5 : 0, "🔒", { fontSize: `${Math.round(iconPx)}px` }).setOrigin(0.5);
        container.add(lockTxt);
      }

      const entry = {
        id: body.id,
        body,
        container,
        gfx,
        lockTxt,
        shape,
        localVerts,
        w,
        h,
        r,
        type: bDef.type,
        mCfg,
        isTarget: Boolean(bDef.isTarget),
        maxHp: mCfg.hp,
        hp: mCfg.hp,
      };
      this.redrawBlock(entry);
      this.blocks.set(body.id, entry);
    }

    redrawBlock(entry) {
      const { gfx, shape, localVerts, w, h, r, mCfg, isTarget, hp, maxHp } = entry;
      gfx.clear();
      const fillCol = Phaser.Display.Color.HexStringToColor(mCfg.color).color;
      const strokeCol = isTarget ? 0xfacc15 : Phaser.Display.Color.HexStringToColor(mCfg.stroke).color;
      const alphaFill = entry.type === "ice" ? 0.85 : 1;

      if (shape === "circle") {
        gfx.fillStyle(fillCol, alphaFill);
        gfx.fillCircle(0, 0, r);
        gfx.lineStyle(2, 0xffffff, entry.type === "ice" ? 0.45 : 0.18);
        gfx.strokeCircle(-r * 0.18, -r * 0.18, r * 0.48);
        if (entry.type === "wood") {
          gfx.lineStyle(1.5, 0x7c3f14, 0.55);
          gfx.strokeCircle(0, 0, r * 0.62);
          gfx.strokeCircle(0, 0, r * 0.30);
        }
        gfx.lineStyle(isTarget ? 4 : 2.5, strokeCol, 1);
        gfx.strokeCircle(0, 0, r);
      } else if (localVerts && localVerts.length >= 3) {
        gfx.fillStyle(fillCol, alphaFill);
        gfx.beginPath();
        gfx.moveTo(localVerts[0].x, localVerts[0].y);
        for (let i = 1; i < localVerts.length; i += 1) {
          gfx.lineTo(localVerts[i].x, localVerts[i].y);
        }
        gfx.closePath();
        gfx.fillPath();

        if (shape === "hex" || shape === "triangle") {
          gfx.fillStyle(0xffffff, entry.type === "ice" ? 0.34 : 0.16);
          gfx.beginPath();
          gfx.moveTo(0, 0);
          gfx.lineTo(localVerts[0].x * 0.86, localVerts[0].y * 0.86);
          gfx.lineTo(localVerts[1].x * 0.86, localVerts[1].y * 0.86);
          gfx.closePath();
          gfx.fillPath();
        } else {
          const hh = h * 0.5;
          const topSpan = shape === "trapezoid" ? w * 0.44 : w * 0.72;
          gfx.fillStyle(0xffffff, entry.type === "ice" ? 0.38 : 0.18);
          gfx.fillRect(-topSpan * 0.5, -hh + 3, topSpan, Math.min(6, h * 0.22));
        }

        gfx.lineStyle(isTarget ? 4 : 2.5, strokeCol, 1);
        gfx.beginPath();
        gfx.moveTo(localVerts[0].x, localVerts[0].y);
        for (let i = 1; i < localVerts.length; i += 1) {
          gfx.lineTo(localVerts[i].x, localVerts[i].y);
        }
        gfx.closePath();
        gfx.strokePath();
      }

      const ratio = hp / maxHp;
      if (ratio < 0.72) {
        const span = Math.min(w, h) * 0.32;
        gfx.lineStyle(2, 0x0f172a, 0.72);
        gfx.beginPath();
        gfx.moveTo(-span, -span * 0.5);
        gfx.lineTo(0, 0);
        gfx.lineTo(span, span * 0.6);
        if (ratio < 0.42) {
          gfx.moveTo(span * 0.7, -span * 0.6);
          gfx.lineTo(-span * 0.6, span * 0.6);
        }
        gfx.strokePath();
      }
    }

    onPointerDown(pointer) {
      SFX.unlock();
      // 비행 중 화면 아무 곳이나 탭 -> 100% 확실하게 과일 공중 필살기 발동!! (포도 분열 100% 보장!)
      if (this.phase === "flying") {
        this.triggerActiveSkill();
        return;
      }
      if (this.phase !== "idle" || this.selectedSlotUid === null) return;

      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      if (Math.hypot(pointer.worldX - sx, pointer.worldY - sy) <= 135) {
        this.isDragging = true;
        this.phase = "aiming";
        this.updatePull(pointer.worldX, pointer.worldY);
      }
    }

    onPointerMove(pointer) {
      if (!this.isDragging || this.phase !== "aiming") return;
      this.updatePull(pointer.worldX, pointer.worldY);
    }

    updatePull(wx, wy) {
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      let dx = wx - sx;
      let dy = wy - sy;
      const dist = Math.hypot(dx, dy);
      const maxR = CFG.physics.maxPullRadius;
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      if (sy + dy > CFG.viewport.groundY - 22) {
        dy = CFG.viewport.groundY - 22 - sy;
      }
      this.pullPos = { x: sx + dx, y: sy + dy };
      if (this.loadedFruitGroup) this.loadedFruitGroup.setPosition(this.pullPos.x, this.pullPos.y);
      this.drawSlingshot(this.pullPos.x, this.pullPos.y, true);
      if (Math.hypot(dx, dy) >= CFG.physics.minPullToFire) {
        this.drawTrajectory(dx, dy);
      } else {
        this.trajectoryGfx.clear();
      }
    }

    onPointerUp() {
      if (!this.isDragging || this.phase !== "aiming") return;
      this.isDragging = false;
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      const dx = this.pullPos.x - sx;
      const dy = this.pullPos.y - sy;
      this.trajectoryGfx.clear();

      if (Math.hypot(dx, dy) < CFG.physics.minPullToFire) {
        this.phase = "idle";
        this.pullPos = { x: sx, y: sy };
        if (this.loadedFruitGroup) this.loadedFruitGroup.setPosition(sx, sy);
        this.drawSlingshot(sx, sy, true);
        return;
      }
      this.fireFruitVector(dx, dy);
    }

    fireFruitVector(dx, dy) {
      const slot = this.getSelectedSlot();
      if ((this.phase !== "idle" && this.phase !== "aiming") || !slot) return false;
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      const dist = Math.hypot(dx, dy);
      const maxR = CFG.physics.maxPullRadius;
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }

      slot.used = true;
      const fruitId = slot.fruitId;
      this.selectedSlotUid = null;
      this.activeFlightFruitId = fruitId;
      this.skillUsed = false;
      this.shotsFired += 1;

      if (this.loadedFruitGroup) {
        this.loadedFruitGroup.destroy();
        this.loadedFruitGroup = null;
      }
      this.trajectoryGfx.clear();
      this.drawSlingshot(sx, sy, false);

      const fCfg = CFG.fruits[fruitId];
      const stats = STORAGE.getFruitStats(this.saveState, fruitId);
      const spawnX = sx + dx;
      const spawnY = sy + dy;
      const vx = -dx * CFG.physics.launchPowerScale;
      const vy = -dy * CFG.physics.launchPowerScale;

      this.flightTrail = [{ x: spawnX, y: spawnY, r: 4.8, color: fCfg.trailColor }];
      this.redrawFlightTrails();

      this.spawnFruitProjectile(fruitId, spawnX, spawnY, vx, vy, fCfg.radius, stats, false);
      SFX.launch(fruitId);

      this.phase = "flying";
      this.flightStartAt = this.time.now;
      this.settleSince = 0;
      this.emitHudUpdate();
      return true;
    }

    spawnFruitProjectile(fruitId, x, y, vx, vy, radius, stats, isSplitChild) {
      const fCfg = CFG.fruits[fruitId];
      const body = this.matter.add.circle(x, y, radius, {
        density: fCfg.density * (isSplitChild ? 0.78 : 1),
        restitution: fCfg.restitution,
        friction: fCfg.friction,
        frictionAir: 0.004,
        label: "fruit",
      });
      this.matter.body.setVelocity(body, { x: vx, y: vy });

      const container = this.createFruitVisual(fruitId, stats);
      if (isSplitChild) container.setScale(0.84);
      container.setPosition(x, y);

      const proj = {
        id: body.id,
        fruitId,
        fCfg,
        stats,
        body,
        container,
        radius,
        isSplitChild,
        skillActive: false,
        bounceCount: 0,
        pierceCount: 0,
        preVx: vx,
        preVy: vy,
        lastTrailX: x,
        lastTrailY: y,
      };
      this.projectiles.push(proj);
      return proj;
    }

    // ===== 과일 3종 100% 확실한 공중 필살기! =====
    triggerActiveSkill() {
      if (this.phase !== "flying" || this.skillUsed) return false;
      const mainProj = this.projectiles.find((p) => !p.isSplitChild && p.body);
      if (!mainProj) return false;

      this.skillUsed = true;
      const { fruitId, fCfg, stats, body } = mainProj;
      const px = body.position.x;
      const py = body.position.y;

      if (fruitId === "apple") {
        // 🍎 사과: 돌직구 로켓 급가속!
        mainProj.skillActive = true;
        SFX.heroSkill("fire_dash");
        const angle = Math.atan2(body.velocity.y, Math.max(2.5, body.velocity.x));
        const spd = fCfg.dashSpeed * (stats.isEvolved ? 1.15 : 1.0);
        this.matter.body.setVelocity(body, { x: Math.cos(angle) * spd, y: Math.sin(angle) * spd });
        this.spawnRingWave(px, py, 92, 0xf97316);
        this.spawnBurstDebris(px, py, 0xf97316, 15);
        this.spawnFloatingText(px, py - 26, stats.isEvolved ? "☄️ 용암 돌직구!!" : "🔥 돌직구 가속!!", "#fb923c", 18);
        this.cameras.main.shake(140, 0.008);
      } else if (fruitId === "grape") {
        // 🍇 포도: 100% 확실한 3→4→5→7발 산탄 분열!! (레벨업 + 귀룡이 장착에 따라 분열 수 증가!)
        mainProj.skillActive = true;
        SFX.heroSkill("mirror_split");
        const count = stats.splitCount;
        const vx = Math.max(5.5, body.velocity.x);
        const vy = body.velocity.y;
        const spd = Math.max(9.0, Math.hypot(vx, vy) * 1.14);
        const baseAngle = Math.atan2(vy, vx);
        const stepRad = (fCfg.splitSpreadDeg * Math.PI) / 180;
        const startOffset = -(count - 1) / 2;

        // 기존 본체는 중앙(또는 첫 번째) 각도로, 나머지는 새 분열체로!
        const centerIdx = Math.floor(count / 2);
        for (let i = 0; i < count; i += 1) {
          const ang = baseAngle + (startOffset + i) * stepRad;
          if (i === centerIdx) {
            this.matter.body.setVelocity(body, { x: Math.cos(ang) * spd, y: Math.sin(ang) * spd });
          } else {
            const child = this.spawnFruitProjectile(
              fruitId,
              px + Math.cos(ang) * 10,
              py + Math.sin(ang) * 10,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd,
              Math.round(fCfg.radius * 0.8),
              stats,
              true
            );
            child.skillActive = true;
          }
        }
        this.spawnRingWave(px, py, 108, 0xc084fc);
        this.spawnBurstDebris(px, py, 0xc084fc, 16);
        this.spawnFloatingText(px, py - 28, `🍇 ${count}발 산탄 분열!!`, "#e879f9", 18);
        this.cameras.main.shake(130, 0.007);
      } else if (fruitId === "donut") {
        // 🍩 도넛: 하이퍼 스핀 급강하 + 핀볼 부스트 (진화 시 거대화!)
        mainProj.skillActive = true;
        SFX.heroSkill("donut_giant");
        if (stats.isEvolved) {
          this.matter.body.scale(body, 1.45, 1.45);
          mainProj.container.setScale(1.45);
        }
        const curVx = Math.max(7.5, body.velocity.x * 1.25);
        this.matter.body.setVelocity(body, { x: curVx, y: Math.max(body.velocity.y + 5.5, 7.5) });
        this.spawnRingWave(px, py, 96, 0xf472b6);
        this.spawnBurstDebris(px, py, 0xf472b6, 15);
        this.spawnFloatingText(px, py - 26, stats.isEvolved ? "🌟 황금 하이퍼 핀볼!!" : "🍩 하이퍼 스핀!!", "#f9a8d4", 18);
        this.cameras.main.shake(130, 0.007);
      }

      this.emitHudUpdate();
      return true;
    }

    handleCollision(bodyA, bodyB) {
      const proj = this.projectiles.find((p) => p.body === bodyA || p.body === bodyB);
      const blk = this.blocks.get(bodyA.id) || this.blocks.get(bodyB.id);
      const hitGround = bodyA.label === "ground" || bodyB.label === "ground";

      const relVx = bodyA.velocity.x - bodyB.velocity.x;
      const relVy = bodyA.velocity.y - bodyB.velocity.y;
      const speed = Math.hypot(relVx, relVy);

      if (proj && blk && speed > 0.9) {
        this.applyFruitHitBlock(proj, blk, speed);
        return;
      }

      // 도넛 바닥 핀볼 바운스!
      if (proj && proj.fruitId === "donut" && hitGround && speed > 2.2) {
        this.boostDonutPinball(proj, proj.body.position.x, proj.body.position.y, false);
        return;
      }

      // 블록 붕괴 연쇄 피해
      if (blk && speed > 2.4) {
        const dmg = speed * CFG.physics.baseDamageScale * 0.44;
        if (dmg >= 5) this.damageBlock(blk, dmg, blk.body.position.x, blk.body.position.y, false, null);
      }
    }

    boostDonutPinball(proj, hx, hy, isIceSlide) {
      const maxB = proj.fCfg.maxPinballBoosts || 4;
      if (proj.bounceCount >= maxB) return;
      proj.bounceCount += 1;
      const boost = isIceSlide ? proj.stats.iceSlideBoost : (proj.fCfg.pinballBoost || 1.18);
      const vx = isIceSlide
        ? Phaser.Math.Clamp(Math.max(9.5, Math.abs(proj.body.velocity.x) * boost), 9.5, 20)
        : Phaser.Math.Clamp(proj.body.velocity.x * boost, -18, 18);
      const vy = isIceSlide
        ? Math.min(proj.body.velocity.y, -2.2)
        : Phaser.Math.Clamp(proj.body.velocity.y * boost, -15, 15);
      this.matter.body.setVelocity(proj.body, { x: vx, y: vy });

      this.spawnRingWave(hx, hy, isIceSlide ? 84 : 58, isIceSlide ? 0x38bdf8 : 0xf472b6);
      this.spawnFloatingText(
        hx,
        hy - 22,
        isIceSlide ? "🧊 얼음 미끄럼 급가속!!" : `🍩 핀볼 x${proj.bounceCount}!`,
        isIceSlide ? "#7dd3fc" : "#f9a8d4",
        14
      );
    }

    applyFruitHitBlock(proj, blk, speed) {
      const { fruitId, fCfg, stats } = proj;
      const hx = blk.body.position.x;
      const hy = blk.body.position.y;

      // 1) 과일 vs 블록 물리 상성 배율!
      let matchupMult = 1.0;
      let matchupTag = "";
      if (blk.type === "stone") {
        matchupMult = fCfg.stoneBonus || 1.0;
        if (fruitId === "apple") matchupTag = "🪨돌 특효!";
      } else if (blk.type === "ice") {
        matchupMult = fCfg.iceBonus || 1.0;
        if (fruitId === "donut") matchupTag = "🧊얼음 미끄럼!";
        if (fruitId === "grape") matchupTag = "❄️얼음 산탄!";
      } else if (blk.type === "wood") {
        matchupMult = fCfg.woodBonus || 1.0;
        if (fruitId === "grape") matchupTag = "🪵산탄 특효!";
      }

      // 2) 리니지 성장 숫자 (슬링샷 강화 + 과일 레벨/진화 + 장착 꼬룡이 + 치명타!)
      const isCrit = Math.random() < stats.critRate;
      const critMult = isCrit ? stats.critMult : 1.0;
      const skillMult = proj.skillActive ? 1.38 : 1.0;
      const rawDmg = speed * CFG.physics.baseDamageScale * stats.damageFactor * matchupMult * critMult * skillMult;
      const finalDmg = Math.max(12, Math.round(rawDmg));

      const dmgLabel = isCrit
        ? `💥 ${finalDmg} CRIT!${matchupTag ? " " + matchupTag : ""}`
        : `${finalDmg}${matchupTag ? " " + matchupTag : ""}`;
      this.spawnFloatingText(hx, hy - 22, dmgLabel, isCrit ? "#facc15" : matchupTag ? "#6ee7b7" : "#ffffff", isCrit ? 17 : 13);

      const broken = this.damageBlock(blk, finalDmg, hx, hy, true, isCrit);

      // 3) 과일별 고유 물리 기믹 발동!
      if (fruitId === "apple") {
        // 사과: 나무/얼음 파괴 시 관통 + 돌/스킬 명중 시 크러시 충격파!
        if (broken && blk.type !== "stone" && proj.pierceCount < (stats.isEvolved ? 3 : 2)) {
          proj.pierceCount += 1;
          this.matter.body.setVelocity(proj.body, { x: proj.preVx * 0.85, y: proj.preVy * 0.85 });
          this.spawnFloatingText(hx, hy - 40, "🔥 관통!", "#fb923c", 14);
        }
        if (blk.type === "stone" || proj.skillActive) {
          const rad = stats.shockwaveRadius;
          this.spawnRingWave(hx, hy, rad, 0xf97316);
          this.spawnFloatingText(hx, hy - 42, "💥 돌직구 충격파!", "#fde047", 15);
          this.cameras.main.shake(170, 0.011);
          const snap = Array.from(this.blocks.values());
          snap.forEach((other) => {
            if (other.id === blk.id || !this.blocks.has(other.id)) return;
            const d = Math.hypot(other.body.position.x - hx, other.body.position.y - hy);
            if (d <= rad) {
              this.damageBlock(other, finalDmg * 0.62 * (1 - d / rad * 0.4), other.body.position.x, other.body.position.y, false, false);
            }
          });
        }
      } else if (fruitId === "grape") {
        // 포도: 얼음 파괴 시 연쇄 폭발! (진화 시 나무까지 번개 연쇄!)
        if (broken && (blk.type === "ice" || (stats.isEvolved && blk.type === "wood"))) {
          const rad = fCfg.iceChainRadius;
          this.spawnRingWave(hx, hy, rad, 0xc084fc);
          this.spawnFloatingText(hx, hy - 40, stats.isEvolved ? "⚡ 번개 연쇄!!" : "❄️ 얼음 연쇄!!", "#e879f9", 15);
          const snap = Array.from(this.blocks.values());
          snap.forEach((other) => {
            if (other.id === blk.id || !this.blocks.has(other.id)) return;
            if (other.type !== blk.type) return;
            if (Math.hypot(other.body.position.x - hx, other.body.position.y - hy) <= rad) {
              this.damageBlock(other, other.maxHp * 1.2, other.body.position.x, other.body.position.y, false, false);
            }
          });
        }
      } else if (fruitId === "donut") {
        // 도넛: 얼음 블록에 닿으면 마찰 0 초고속 미끄럼 급가속! 그 외엔 핀볼 바운스!
        this.boostDonutPinball(proj, hx, hy, blk.type === "ice");
      }
    }

    damageBlock(blk, dmg, hx, hy, isDirect, isCrit) {
      if (!this.blocks.has(blk.id)) return false;
      blk.hp -= dmg;
      if (blk.hp > 0) {
        this.redrawBlock(blk);
        return false;
      }

      this.blocks.delete(blk.id);
      if (blk.container) blk.container.destroy();
      if (blk.body) this.matter.world.remove(blk.body);

      const eq = STORAGE.getEquipBonuses(this.saveState);
      const coinGain = Math.round((blk.mCfg.coinDrop || 10) * (1 + eq.coinBonusPct));
      this.battleCoinsEarned += coinGain;

      SFX.blockBreak(blk.type);
      SFX.coin();
      this.spawnBurstDebris(hx, hy, blk.isTarget ? 0xfacc15 : Phaser.Display.Color.HexStringToColor(blk.mCfg.color).color, blk.isTarget ? 18 : 10);
      this.spawnCoinBurst(hx, hy, coinGain);
      if (isDirect || isCrit) {
        this.cameras.main.shake(isCrit ? 150 : 95, isCrit ? 0.01 : 0.005);
        if (isCrit || blk.isTarget) this.triggerImpactSlowMo(85);
      }

      this.emitHudUpdate();
      this.checkWinCondition();
      return true;
    }

    getRemainingTargetCount() {
      let n = 0;
      this.blocks.forEach((b) => {
        if (b.isTarget) n += 1;
      });
      return n;
    }

    checkWinCondition() {
      if (this.phase === "won" || this.phase === "lost") return;
      if (this.getRemainingTargetCount() > 0) return;

      this.phase = "won";
      this.matter.world.engine.timing.timeScale = 1.0;

      if (this.cageGroup) {
        const oldCage = this.cageGroup;
        this.tweens.add({
          targets: oldCage,
          scale: 1.5,
          alpha: 0,
          duration: 320,
          onComplete: () => {
            if (oldCage && oldCage.active) oldCage.destroy();
            if (this.cageGroup === oldCage) this.cageGroup = null;
          },
        });
      }
      if (this.dragonSprite) {
        this.tweens.killTweensOf(this.dragonSprite);
        const baseY = this.stageCfg.dragonPos.y;
        this.tweens.add({
          targets: this.dragonSprite,
          y: baseY - 38,
          scaleX: 1.2,
          scaleY: 1.2,
          duration: 240,
          yoyo: true,
          repeat: 3,
          ease: "Quad.easeOut",
        });
      }

      const cols = [0xfef08a, 0x34d399, 0x38bdf8, 0xf472b6, 0xc084fc, 0xf97316];
      for (let i = 0; i < 65; i += 1) {
        this.confetti.push({
          x: Math.random() * CFG.viewport.width,
          y: -20 - Math.random() * 160,
          vx: (Math.random() - 0.5) * 2.5,
          vy: 2.2 + Math.random() * 3.8,
          w: 6 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          color: cols[i % cols.length],
        });
      }

      const stStars = this.stageCfg.stars;
      const earnedStars = this.shotsFired <= stStars.threeMaxShots ? 3 : this.shotsFired <= stStars.twoMaxShots ? 2 : 1;
      SFX.bossVictory(earnedStars === 3 ? "legend" : "rare");
      this.emitHudUpdate();

      const capStage = this.stageCfg;
      const capCoins = this.battleCoinsEarned;
      const capShots = this.shotsFired;
      this.endDelayTimer = this.time.delayedCall(820, () => {
        this.endDelayTimer = null;
        if (this.phase !== "won") return;
        if (typeof window.onSrpgStageEnd === "function") {
          window.onSrpgStageEnd({
            won: true,
            stage: capStage,
            stars: earnedStars,
            blockCoins: capCoins,
            shotsFired: capShots,
          });
        }
      });
    }

    triggerLoss() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "lost";
      SFX.stageFail();
      this.emitHudUpdate();

      const capStage = this.stageCfg;
      const capCoins = this.battleCoinsEarned;
      const rem = this.getRemainingTargetCount();
      this.endDelayTimer = this.time.delayedCall(420, () => {
        this.endDelayTimer = null;
        if (this.phase !== "lost") return;
        if (typeof window.onSrpgStageEnd === "function") {
          window.onSrpgStageEnd({
            won: false,
            stage: capStage,
            blockCoins: capCoins,
            remainingTargets: rem,
          });
        }
      });
    }

    triggerImpactSlowMo(ms) {
      if (this.slowMoTimer) this.slowMoTimer.remove(false);
      this.matter.world.engine.timing.timeScale = 0.45;
      this.slowMoTimer = this.time.delayedCall(ms, () => {
        this.matter.world.engine.timing.timeScale = 1.0;
        this.slowMoTimer = null;
      });
    }

    spawnBurstDebris(x, y, colorHex, count) {
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.8 + Math.random() * 5.0;
        this.debris.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.5,
          size: 3 + Math.random() * 5,
          life: 1,
          color: colorHex,
        });
      }
    }

    spawnCoinBurst(x, y, coinAmount) {
      this.coins.push({ x, y, vy: -2.4, vx: (Math.random() - 0.5) * 1.4, life: 1 });
      this.spawnFloatingText(x, y - 4, `+${coinAmount}💰`, "#facc15", 11);
    }

    spawnRingWave(x, y, maxR, colorHex) {
      const ring = this.add.circle(x, y, 12).setDepth(21);
      ring.setStrokeStyle(4, colorHex, 0.95);
      ring.setFillStyle(colorHex, 0.16);
      this.tweens.add({
        targets: ring,
        radius: maxR,
        alpha: 0,
        duration: 330,
        ease: "Quad.easeOut",
        onUpdate: () => ring.setScale(ring.radius / 12),
        onComplete: () => {
          if (ring && ring.active) ring.destroy();
        },
      });
    }

    spawnFloatingText(x, y, text, color = "#fef08a", size = 15) {
      const t = this.add.text(x, y, text, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: `${size}px`,
        fontStyle: "bold",
        color,
        stroke: "#042f2e",
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(25);
      this.tweens.add({
        targets: t,
        y: y - 44,
        alpha: 0,
        duration: 760,
        ease: "Cubic.easeOut",
        onComplete: () => {
          if (t && t.active) t.destroy();
        },
      });
    }

    redrawFlightTrails() {
      const g = this.trailGfx;
      g.clear();
      this.flightTrail.forEach((pt) => {
        g.fillStyle(pt.color || 0xffffff, 0.84);
        g.fillCircle(pt.x, pt.y, pt.r || 4);
        g.lineStyle(1.1, 0x042f2e, 0.55);
        g.strokeCircle(pt.x, pt.y, pt.r || 4);
      });
    }

    emitHudUpdate() {
      if (typeof window.onSrpgHudUpdate !== "function" || !this.stageCfg) return;
      window.onSrpgHudUpdate({
        stage: this.stageCfg,
        phase: this.phase,
        ammoSlots: this.ammoSlots.map((s) => ({ ...s })),
        selectedSlotUid: this.selectedSlotUid,
        activeFlightFruitId: this.activeFlightFruitId,
        skillUsed: this.skillUsed,
        remainingTargets: this.getRemainingTargetCount(),
        battleCoinsEarned: this.battleCoinsEarned,
      });
    }

    update() {
      this.blocks.forEach((b) => {
        if (!b.body || !b.container) return;
        b.container.setPosition(b.body.position.x, b.body.position.y);
        b.container.setRotation(b.body.angle);
      });

      let trailUpdated = false;
      this.projectiles.forEach((p) => {
        if (!p.body || !p.container) return;
        p.preVx = p.body.velocity.x;
        p.preVy = p.body.velocity.y;
        p.container.setPosition(p.body.position.x, p.body.position.y);
        p.container.setRotation(p.body.angle);

        if (this.phase === "flying" && Math.hypot(p.body.position.x - p.lastTrailX, p.body.position.y - p.lastTrailY) >= 24) {
          p.lastTrailX = p.body.position.x;
          p.lastTrailY = p.body.position.y;
          const col = p.stats.aura ? p.stats.aura.glowHex : p.fCfg.trailColor;
          this.flightTrail.push({ x: p.body.position.x, y: p.body.position.y, r: p.isSplitChild ? 3.5 : 4.5, color: col });
          if (this.flightTrail.length > 90) this.flightTrail.shift();
          trailUpdated = true;
        }
      });
      if (trailUpdated) this.redrawFlightTrails();

      const fx = this.fxGraphics;
      fx.clear();
      for (let i = this.debris.length - 1; i >= 0; i -= 1) {
        const d = this.debris[i];
        d.x += d.vx;
        d.y += d.vy;
        d.vy += 0.22;
        d.life -= 0.028;
        if (d.life <= 0) {
          this.debris.splice(i, 1);
          continue;
        }
        fx.fillStyle(d.color, d.life);
        fx.fillRect(d.x - d.size * 0.5, d.y - d.size * 0.5, d.size, d.size);
      }
      for (let i = this.coins.length - 1; i >= 0; i -= 1) {
        const c = this.coins[i];
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.14;
        c.life -= 0.025;
        if (c.life <= 0) {
          this.coins.splice(i, 1);
          continue;
        }
        fx.fillStyle(0xfacc15, c.life);
        fx.fillCircle(c.x, c.y, 5.5);
        fx.lineStyle(1.5, 0x92400e, c.life);
        fx.strokeCircle(c.x, c.y, 5.5);
      }
      for (let i = this.confetti.length - 1; i >= 0; i -= 1) {
        const c = this.confetti[i];
        c.x += c.vx;
        c.y += c.vy;
        c.rot += c.vRot;
        if (c.y > CFG.viewport.height + 40) {
          this.confetti.splice(i, 1);
          continue;
        }
        fx.fillStyle(c.color, 0.95);
        fx.fillRect(c.x - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h);
      }

      if (this.phase === "flying") {
        const now = this.time.now;
        const elapsed = now - this.flightStartAt;
        const allCalm = this.projectiles.every((p) => {
          if (!p.body) return true;
          const off = p.body.position.x > CFG.viewport.width + 60 || p.body.position.x < -80 || p.body.position.y > CFG.viewport.height + 80;
          const spd = Math.hypot(p.body.velocity.x, p.body.velocity.y);
          return off || spd < CFG.physics.settleSpeedThreshold;
        });

        if (elapsed > CFG.physics.maxFlightMs || (elapsed > 1100 && allCalm)) {
          if (!this.settleSince) this.settleSince = now;
          if (elapsed > CFG.physics.maxFlightMs || now - this.settleSince >= CFG.physics.settleHoldMs) {
            this.finishTurn();
          }
        } else {
          this.settleSince = 0;
        }
      }
    }

    finishTurn() {
      if (this.phase !== "flying") return;
      this.projectiles.forEach((p) => {
        if (p.container) p.container.destroy();
        if (p.body) this.matter.world.remove(p.body);
      });
      this.projectiles = [];
      this.activeFlightFruitId = null;
      this.skillUsed = false;
      this.flightTrail = [];
      this.trailGfx.clear();

      if (this.getRemainingTargetCount() === 0) {
        this.checkWinCondition();
        return;
      }

      const nextSlot = this.ammoSlots.find((s) => !s.used);
      if (nextSlot) {
        this.phase = "idle";
        this.mountSlot(nextSlot.uid);
        this.emitHudUpdate();
      } else {
        this.triggerLoss();
      }
    }
  }

  window.SlingshotRpgSceneClass = SlingshotRpgScene;
})();
