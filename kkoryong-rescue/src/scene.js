(() => {
  "use strict";

  const CFG = window.RESCUE_CONFIG;
  const SFX = window.RESCUE_SFX;

  // 단일 텍스처 생성기 (과일 3종 프로시저럴 텍스처 — 추후 assets.useFruitImages=true 시 PNG 자동 교체!)
  function createFruitTextures(scene) {
    // 1) 🍎 사과 텍스처
    if (!scene.textures.exists("fruit_apple")) {
      const c = scene.textures.createCanvas("fruit_apple", 64, 64);
      const g = c.getContext();
      const grad = g.createRadialGradient(22, 20, 4, 32, 34, 26);
      grad.addColorStop(0, "#fca5a5");
      grad.addColorStop(0.35, "#ef4444");
      grad.addColorStop(1, "#991b1b");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(32, 35, 24, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = "#ffffff";
      g.stroke();
      // 꼭지 & 잎
      g.strokeStyle = "#78350f";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(32, 13);
      g.lineTo(35, 4);
      g.stroke();
      g.fillStyle = "#22c55e";
      g.beginPath();
      g.ellipse(42, 10, 8, 4.5, -0.4, 0, Math.PI * 2);
      g.fill();
      // 귀여운 눈 & 웃는 입
      g.fillStyle = "#1f2937";
      g.beginPath();
      g.arc(24, 34, 3.2, 0, Math.PI * 2);
      g.arc(40, 34, 3.2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#1f2937";
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(32, 38, 5, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
      c.refresh();
    }

    // 2) 🍩 도넛 텍스처
    if (!scene.textures.exists("fruit_donut")) {
      const c = scene.textures.createCanvas("fruit_donut", 64, 64);
      const g = c.getContext();
      g.fillStyle = "#f59e0b";
      g.beginPath();
      g.arc(32, 32, 25, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = "#ffffff";
      g.stroke();
      // 딸기 아이싱
      g.fillStyle = "#f472b6";
      g.beginPath();
      g.arc(32, 32, 21, 0, Math.PI * 2);
      g.fill();
      // 도넛 구멍
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.arc(32, 32, 7.5, 0, Math.PI * 2);
      g.fill();
      g.globalCompositeOperation = "source-over";
      // 스프링클
      const cols = ["#fef08a", "#38bdf8", "#4ade80", "#ffffff", "#fb923c"];
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        g.save();
        g.translate(32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14);
        g.rotate(a + 0.7);
        g.fillStyle = cols[i % cols.length];
        g.fillRect(-3.5, -1.5, 7, 3);
        g.restore();
      }
      c.refresh();
    }

    // 3) 🍇 포도 텍스처
    if (!scene.textures.exists("fruit_grape")) {
      const c = scene.textures.createCanvas("fruit_grape", 64, 64);
      const g = c.getContext();
      const grad = g.createRadialGradient(22, 20, 4, 32, 32, 25);
      grad.addColorStop(0, "#e9d5ff");
      grad.addColorStop(0.35, "#8b5cf6");
      grad.addColorStop(1, "#4c1d95");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(32, 34, 23, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = "#ffffff";
      g.stroke();
      // 포도 알 하이라이트 & 잎
      g.fillStyle = "#a78bfa";
      [[22, 28], [42, 28], [32, 44]].forEach(([bx, by]) => {
        g.beginPath();
        g.arc(bx, by, 7, 0, Math.PI * 2);
        g.fill();
      });
      g.fillStyle = "#22c55e";
      g.beginPath();
      g.ellipse(32, 10, 9, 4.5, 0, 0, Math.PI * 2);
      g.fill();
      // 눈
      g.fillStyle = "#1f2937";
      g.beginPath();
      g.arc(25, 34, 3, 0, Math.PI * 2);
      g.arc(39, 34, 3, 0, Math.PI * 2);
      g.fill();
      c.refresh();
    }
  }

  class RescueScene extends Phaser.Scene {
    constructor() {
      super({ key: "RescueScene" });
      this.stageCfg = null;
      this.blocks = new Map();       // bodyId -> blockEntry
      this.projectiles = [];         // 현재 비행 중인 과일 엔트리들
      this.ammoQueue = [];
      this.currentFruitId = null;
      this.shotsFired = 0;
      this.phase = "idle";           // "idle" | "aiming" | "flying" | "won" | "lost"
      this.isDragging = false;
      this.pullPos = { x: 0, y: 0 };
      this.flightStartAt = 0;
      this.settleSince = 0;
      this.graceUntil = 0;
      this.slowMoTimer = null;
      this.confetti = [];
      this.debris = [];
      this.flightTrail = [];         // 현재 샷 비행 궤적 점들
      this.prevFlightTrail = [];     // 직전 샷 궤적 (다음 샷 조준 참고용!)
      this.cageGroup = null;
      this.dragonSprite = null;
      this.loadedFruitSprite = null;
      this.pendingStageId = 1;
    }

    preload() {
      // 단일 에셋 로더: config.dragons의 모든 imagePath를 한 곳에서 로드!
      const loadedPaths = new Set();
      (CFG.dragons || []).forEach((d) => {
        const key = `dragon_${d.id}`;
        if (CFG.assets.useDragonImages && d.imagePath && !loadedPaths.has(key)) {
          this.load.image(key, d.imagePath);
          loadedPaths.add(key);
        }
      });
      if (CFG.assets.useFruitImages && CFG.assets.fruits) {
        Object.keys(CFG.assets.fruits).forEach((fid) => {
          this.load.image(`fruit_${fid}`, CFG.assets.fruits[fid]);
        });
      }
    }

    create() {
      createFruitTextures(this);

      this.bgGraphics = this.add.graphics().setDepth(0);
      this.slingshotBackGfx = this.add.graphics().setDepth(4);
      this.trailGfx = this.add.graphics().setDepth(5);
      this.trajectoryGfx = this.add.graphics().setDepth(6);
      this.slingshotFrontGfx = this.add.graphics().setDepth(14);
      this.fxGraphics = this.add.graphics().setDepth(22);

      // 정적 바닥 + 우측/좌측 경계벽 (좌측/우측은 과일이 빠져나갈 수 있도록 바닥만 길게!)
      const { width, height, groundY, groundHeight } = CFG.viewport;
      this.groundBody = this.matter.add.rectangle(
        width * 0.5,
        groundY + groundHeight * 0.5,
        width + 260,
        groundHeight,
        {
          isStatic: true,
          friction: CFG.physics.groundFriction,
          restitution: CFG.physics.groundRestitution,
          label: "ground",
        }
      );

      // Matter.js 충돌 이벤트
      this.matter.world.on("collisionstart", (event) => {
        if (this.phase === "won" || this.phase === "lost") return;
        if (this.time.now < this.graceUntil) return;
        for (const pair of event.pairs) {
          this.handleCollision(pair.bodyA, pair.bodyB);
        }
      });

      // 터치/드래그 슬링샷 & 공중 포도 3분열 탭 입력 (worldX/worldY 사용으로 어떤 RESIZE 화면에서도 100% 정확!)
      this.input.on("pointerdown", (p) => this.onPointerDown(p));
      this.input.on("pointermove", (p) => this.onPointerMove(p));
      this.input.on("pointerup", () => this.onPointerUp());

      // 100% 풀스크린 자동 카메라 프레이밍 (PC 와이드 / 모바일 가로 / 세로 모두 빈 여백 0px!)
      this.updateCameraFraming(this.scale.width, this.scale.height);
      this.scale.on("resize", (gameSize) => {
        this.updateCameraFraming(gameSize.width, gameSize.height);
      });

      window.RESCUE_SCENE = this;
      if (typeof window.onRescueSceneReady === "function") {
        window.onRescueSceneReady(this);
      } else {
        this.loadStage(this.pendingStageId || 1);
      }
    }

    updateCameraFraming(viewW, viewH) {
      if (!this.cameras || !this.cameras.main) return;
      const worldW = CFG.viewport.width;
      const worldH = CFG.viewport.height;
      // 가로·세로 어떤 화면에서도 960x540 핵심 플레이 영역이 잘리지 않고 최대 크기로 꽉 차게!
      const zoom = Math.min(viewW / worldW, viewH / worldH);
      const cam = this.cameras.main;
      cam.setZoom(zoom);
      cam.centerOn(worldW * 0.5, worldH * 0.5);
    }

    drawBackground(theme) {
      const g = this.bgGraphics;
      const { width, height, groundY } = CFG.viewport;
      g.clear();

      const palettes = {
        meadow: { top: 0x0284c7, mid: 0x7dd3fc, hill: 0x22c55e, ground: 0x15803d, dirt: 0x78350f },
        stream: { top: 0x0369a1, mid: 0x67e8f9, hill: 0x0d9488, ground: 0x0f766e, dirt: 0x1e3a5f },
        glacier: { top: 0x1e3a8a, mid: 0xbae6fd, hill: 0x38bdf8, ground: 0x0284c7, dirt: 0x0c4a6e },
        sunset: { top: 0x9a3412, mid: 0xfdba74, hill: 0xd97706, ground: 0xb45309, dirt: 0x451a03 },
        volcano: { top: 0x450a0a, mid: 0xf97316, hill: 0x7f1d1d, ground: 0x572414, dirt: 0x1c1917 },
      };
      const pal = palettes[theme] || palettes.meadow;

      // 초광폭(Overscan) 풀블리드 배경: 21:9 / 19.5:9 / 16:9 어떤 화면 비율에서도 좌우·상하 빈틈 0px!
      const padX = 900;
      const padTop = 500;
      const padBot = 500;
      const fullW = width + padX * 2;

      g.fillGradientStyle(pal.top, pal.top, pal.mid, pal.mid, 1);
      g.fillRect(-padX, -padTop, fullW, groundY + padTop);

      // 따뜻한 햇살 원 & 풍성한 가로 와이드 구름
      g.fillStyle(0xffffff, 0.24);
      g.fillCircle(125, 102, 64);
      g.fillStyle(0xffffff, 0.56);
      g.fillCircle(125, 102, 28);

      g.fillStyle(0xffffff, 0.44);
      [
        [-80, 120, 40], [275, 118, 36], [312, 112, 30], [244, 124, 24],
        [545, 92, 34], [580, 88, 28], [516, 98, 22],
        [815, 128, 38], [852, 122, 28], [1050, 110, 42],
      ].forEach(([cx, cy, cr]) => {
        g.fillCircle(cx, cy, cr);
      });

      // 원경 부드러운 와이드 언덕 (좌우 끝까지 자연스럽게 이어짐!)
      g.fillStyle(pal.hill, 0.45);
      g.fillEllipse(-120, groundY + 10, 520, 190);
      g.fillEllipse(180, groundY, 440, 175);
      g.fillStyle(pal.hill, 0.58);
      g.fillEllipse(510, groundY + 12, 500, 195);
      g.fillStyle(pal.hill, 0.72);
      g.fillEllipse(840, groundY + 8, 460, 185);
      g.fillEllipse(1160, groundY + 12, 520, 190);

      // 바닥 풀 잔디 띠 + 흙 지반 (좌우·하단 끝까지 100% 풀블리드!)
      g.fillStyle(pal.dirt, 1);
      g.fillRect(-padX, groundY, fullW, height - groundY + padBot);
      g.fillStyle(pal.ground, 1);
      g.fillRect(-padX, groundY, fullW, 20);
      g.fillStyle(0xffffff, 0.22);
      g.fillRect(-padX, groundY, fullW, 4);
    }

    drawSlingshot(fruitX, fruitY, showBand) {
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      const groundY = CFG.viewport.groundY;

      this.slingshotBackGfx.clear();
      this.slingshotFrontGfx.clear();

      // Y자 나무 슬링샷 뒤쪽 가지
      this.slingshotBackGfx.lineStyle(12, 0x5c2e0e, 1);
      this.slingshotBackGfx.beginPath();
      this.slingshotBackGfx.moveTo(sx, groundY + 4);
      this.slingshotBackGfx.lineTo(sx, sy + 24);
      this.slingshotBackGfx.lineTo(sx + 16, sy - 8);
      this.slingshotBackGfx.strokePath();

      // 뒤쪽 고무줄
      if (showBand) {
        this.slingshotBackGfx.lineStyle(5, 0x451a03, 1);
        this.slingshotBackGfx.beginPath();
        this.slingshotBackGfx.moveTo(sx + 15, sy - 6);
        this.slingshotBackGfx.lineTo(fruitX, fruitY);
        this.slingshotBackGfx.strokePath();
      }

      // 앞쪽 고무줄 + 앞쪽 가지
      if (showBand) {
        this.slingshotFrontGfx.lineStyle(5.5, 0x78350f, 1);
        this.slingshotFrontGfx.beginPath();
        this.slingshotFrontGfx.moveTo(sx - 15, sy - 6);
        this.slingshotFrontGfx.lineTo(fruitX, fruitY);
        this.slingshotFrontGfx.strokePath();
      }
      this.slingshotFrontGfx.lineStyle(12, 0x92400e, 1);
      this.slingshotFrontGfx.beginPath();
      this.slingshotFrontGfx.moveTo(sx, sy + 24);
      this.slingshotFrontGfx.lineTo(sx - 16, sy - 8);
      this.slingshotFrontGfx.strokePath();

      // 가죽 포켓
      if (showBand) {
        this.slingshotFrontGfx.fillStyle(0x451a03, 1);
        this.slingshotFrontGfx.fillCircle(fruitX, fruitY, 6);
      }
    }

    drawTrajectoryGuide(dx, dy) {
      const g = this.trajectoryGfx;
      g.clear();
      const pullDist = Math.hypot(dx, dy);
      if (pullDist < CFG.physics.minPullToFire || !this.currentFruitId) return;

      const fCfg = CFG.fruits[this.currentFruitId];
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      let x = sx + dx;
      let y = sy + dy;
      let vx = -dx * CFG.physics.launchPowerScale;
      let vy = -dy * CFG.physics.launchPowerScale;
      if (this.currentFruitId === "donut" && Math.abs(vy) < Math.abs(vx) * 0.45) {
        vx *= fCfg.rollBoostX || 1.15;
      }

      // Matter.js 실제 1틱 중력/공기저항과 동일하게 시뮬레이션!
      const gPerTick = CFG.physics.gravityY * 0.001 * (16.666 * 16.666);
      const air = fCfg.frictionAir || 0.004;
      const dots = CFG.physics.trajectoryDots;
      const stepTicks = CFG.physics.trajectoryStepTicks;

      for (let i = 0; i < dots; i += 1) {
        for (let s = 0; s < stepTicks; s += 1) {
          vx *= (1 - air);
          vy = (vy + gPerTick) * (1 - air);
          x += vx;
          y += vy;
        }
        if (y > CFG.viewport.groundY) break;
        const alpha = Math.max(0.18, 0.92 - (i / dots) * 0.72);
        const r = Math.max(2.6, 5.6 - i * 0.16);
        g.fillStyle(0xffffff, alpha);
        g.fillCircle(x, y, r);
        g.lineStyle(1.5, 0x064e3b, alpha * 0.7);
        g.strokeCircle(x, y, r);
      }
    }

    clearStageObjects() {
      if (this.slowMoTimer) {
        this.slowMoTimer.remove(false);
        this.slowMoTimer = null;
      }
      this.matter.world.engine.timing.timeScale = 1.0;

      this.blocks.forEach((b) => {
        if (b.container) b.container.destroy();
        if (b.body) this.matter.world.remove(b.body);
      });
      this.blocks.clear();

      this.projectiles.forEach((p) => {
        if (p.sprite) p.sprite.destroy();
        if (p.body) this.matter.world.remove(p.body);
      });
      this.projectiles = [];

      if (this.loadedFruitSprite) {
        this.loadedFruitSprite.destroy();
        this.loadedFruitSprite = null;
      }
      if (this.dragonSprite) {
        this.dragonSprite.destroy();
        this.dragonSprite = null;
      }
      if (this.cageGroup) {
        this.cageGroup.destroy();
        this.cageGroup = null;
      }
      this.debris = [];
      this.confetti = [];
      this.flightTrail = [];
      this.prevFlightTrail = [];
      this.fxGraphics.clear();
      this.trajectoryGfx.clear();
      if (this.trailGfx) this.trailGfx.clear();
    }

    loadStage(stageId) {
      const stage = CFG.stages.find((s) => s.id === stageId);
      if (!stage) return false;
      this.clearStageObjects();

      this.stageCfg = stage;
      this.ammoQueue = stage.ammo.slice();
      this.shotsFired = 0;
      this.phase = "idle";
      this.isDragging = false;
      this.graceUntil = this.time.now + 480;

      this.drawBackground(stage.bgTheme);

      // 갇힌 꼬룡이 + 황금 자물쇠 우리 생성!
      this.spawnTrappedDragon(stage);

      // 스테이지 블록 배치 (나무 / 얼음 / 돌 + 🔒 목표 블록)
      stage.blocks.forEach((bDef) => this.spawnBlock(bDef));

      // 첫 번째 과일 장전
      this.loadNextFruit();
      this.emitHudUpdate();
      return true;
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
      } else {
        const circ = this.add.circle(0, 0, 26, Phaser.Display.Color.HexStringToColor(dCfg.color).color);
        dCont.add(circ);
      }
      if (dCfg.isAwakened) {
        const crown = this.add.text(0, -34, "👑", { fontSize: "20px" }).setOrigin(0.5);
        dCont.add(crown);
      }
      this.dragonSprite = dCont;

      // 살짝 떨리며 구출을 기다리는 애니메이션
      this.tweens.add({
        targets: dCont,
        y: y - 4,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      // 황금 반투명 우리(감옥 창살) - 블록보다 뒤(depth 8)에 두어 🔒 목표 블록이 절대 가리지 않게!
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
      const helpTxt = this.add.text(0, 26, "살려줘!", {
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
      const body = this.matter.add.rectangle(bDef.x, bDef.y, bDef.w, bDef.h, {
        density: mCfg.density,
        restitution: mCfg.restitution,
        friction: mCfg.friction,
        frictionAir: 0.008,
        label: "block",
      });

      const container = this.add.container(bDef.x, bDef.y).setDepth(10);
      const gfx = this.add.graphics();
      container.add(gfx);

      let lockTxt = null;
      if (bDef.isTarget) {
        lockTxt = this.add.text(0, 0, "🔒", { fontSize: `${Math.min(20, Math.max(13, Math.min(bDef.w, bDef.h) * 0.75))}px` }).setOrigin(0.5);
        container.add(lockTxt);
      }

      const entry = {
        id: body.id,
        body,
        container,
        gfx,
        lockTxt,
        w: bDef.w,
        h: bDef.h,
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
      const { gfx, w, h, mCfg, isTarget, hp, maxHp } = entry;
      gfx.clear();
      const fillCol = Phaser.Display.Color.HexStringToColor(mCfg.color).color;
      const strokeCol = isTarget ? 0xfacc15 : Phaser.Display.Color.HexStringToColor(mCfg.stroke).color;
      const hw = w * 0.5;
      const hh = h * 0.5;

      gfx.fillStyle(fillCol, entry.type === "ice" ? 0.84 : 1);
      gfx.fillRoundedRect(-hw, -hh, w, h, 4);

      // 상단 입체 하이라이트
      gfx.fillStyle(0xffffff, entry.type === "ice" ? 0.42 : 0.18);
      gfx.fillRect(-hw + 2, -hh + 2, Math.max(2, w - 4), Math.min(6, h * 0.28));

      // 외곽선 (목표 🔒 블록은 두꺼운 황금 테두리!)
      gfx.lineStyle(isTarget ? 3.5 : 2, strokeCol, 1);
      gfx.strokeRoundedRect(-hw, -hh, w, h, 4);

      // 내구도 65% 미만이면 금 간 크랙 표시!
      const ratio = hp / maxHp;
      if (ratio < 0.68) {
        gfx.lineStyle(2, 0x1e293b, 0.82);
        gfx.beginPath();
        gfx.moveTo(-hw * 0.4, -hh * 0.35);
        gfx.lineTo(0, 0);
        gfx.lineTo(hw * 0.35, hh * 0.4);
        if (ratio < 0.38) {
          gfx.moveTo(hw * 0.3, -hh * 0.3);
          gfx.lineTo(-hw * 0.25, hh * 0.35);
        }
        gfx.strokePath();
      }
    }

    loadNextFruit() {
      if (this.loadedFruitSprite) {
        this.loadedFruitSprite.destroy();
        this.loadedFruitSprite = null;
      }
      if (this.ammoQueue.length === 0) {
        this.currentFruitId = null;
        this.drawSlingshot(CFG.physics.slingshotX, CFG.physics.slingshotY, false);
        return false;
      }

      this.currentFruitId = this.ammoQueue[0];
      const fCfg = CFG.fruits[this.currentFruitId];
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;

      this.loadedFruitSprite = this.add.image(sx, sy, `fruit_${this.currentFruitId}`).setDepth(11);
      this.loadedFruitSprite.setDisplaySize(fCfg.radius * 2, fCfg.radius * 2);
      this.pullPos = { x: sx, y: sy };
      this.phase = "idle";
      this.drawSlingshot(sx, sy, true);
      this.emitHudUpdate();
      return true;
    }

    onPointerDown(pointer) {
      if (this.phase === "won" || this.phase === "lost") return;

      // 🍇 포도 공중 비행 중 화면 탭 -> 3갈래 산탄 분열!
      if (this.phase === "flying") {
        this.triggerGrapeSplit();
        return;
      }

      if (this.phase !== "idle" || !this.currentFruitId) return;
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      const wx = pointer.worldX;
      const wy = pointer.worldY;
      const dist = Phaser.Math.Distance.Between(wx, wy, sx, sy);
      if (dist <= 200 || wx < CFG.viewport.width * 0.46) {
        this.isDragging = true;
        this.phase = "aiming";
        this.updatePull(wx, wy);
      }
    }

    onPointerMove(pointer) {
      if (!this.isDragging || this.phase !== "aiming") return;
      this.updatePull(pointer.worldX, pointer.worldY);
    }

    updatePull(px, py) {
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      let dx = px - sx;
      let dy = py - sy;
      const dist = Math.hypot(dx, dy);
      const maxR = CFG.physics.maxPullRadius;
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      // 바닥 아래로 과도하게 내려가지 않게 클램핑
      if (sy + dy > CFG.viewport.groundY - 16) {
        dy = CFG.viewport.groundY - 16 - sy;
      }

      this.pullPos = { x: sx + dx, y: sy + dy };
      if (this.loadedFruitSprite) {
        this.loadedFruitSprite.setPosition(this.pullPos.x, this.pullPos.y);
      }
      this.drawSlingshot(this.pullPos.x, this.pullPos.y, true);
      this.drawTrajectoryGuide(dx, dy);
      if (dist > 28) SFX.pullStretch();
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
        // 발사 취소 -> 제자리 복귀
        this.phase = "idle";
        this.pullPos = { x: sx, y: sy };
        if (this.loadedFruitSprite) this.loadedFruitSprite.setPosition(sx, sy);
        this.drawSlingshot(sx, sy, true);
        return;
      }

      this.fireFruitVector(dx, dy);
    }

    // 실제 발사 (터치 드래그 + QA 결정론적 호출 겸용!)
    fireFruitVector(dx, dy) {
      if ((this.phase !== "idle" && this.phase !== "aiming") || !this.currentFruitId) return false;
      const sx = CFG.physics.slingshotX;
      const sy = CFG.physics.slingshotY;
      const dist = Math.hypot(dx, dy);
      const maxR = CFG.physics.maxPullRadius;
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }

      const fruitId = this.ammoQueue.shift();
      this.currentFruitId = null;
      this.shotsFired += 1;

      if (this.loadedFruitSprite) {
        this.loadedFruitSprite.destroy();
        this.loadedFruitSprite = null;
      }
      this.trajectoryGfx.clear();
      this.drawSlingshot(sx, sy, false);

      const fCfg = CFG.fruits[fruitId];
      const spawnX = sx + dx;
      const spawnY = sy + dy;
      let vx = -dx * CFG.physics.launchPowerScale;
      let vy = -dy * CFG.physics.launchPowerScale;
      if (fruitId === "donut" && Math.abs(vy) < Math.abs(vx) * 0.45) {
        vx *= fCfg.rollBoostX || 1.15;
      }

      // 직전 샷 궤적을 은은한 참고선으로 보관하고 새 비행 궤적 시작!
      if (this.flightTrail.length > 0) {
        this.prevFlightTrail = this.flightTrail.slice();
      }
      this.flightTrail = [{ x: spawnX, y: spawnY, r: 4.5, color: 0xffffff }];
      this.redrawFlightTrails();

      this.spawnProjectile(fruitId, spawnX, spawnY, vx, vy, fCfg.radius, false);
      SFX.launch(fruitId);

      this.phase = "flying";
      this.flightStartAt = this.time.now;
      this.settleSince = 0;
      this.emitHudUpdate();
      return true;
    }

    spawnProjectile(fruitId, x, y, vx, vy, radius, isSplitChild) {
      const fCfg = CFG.fruits[fruitId];
      const body = this.matter.add.circle(x, y, radius, {
        density: fCfg.density * (isSplitChild ? 0.85 : 1),
        restitution: fCfg.restitution,
        friction: fCfg.friction,
        frictionAir: fCfg.frictionAir,
        label: "projectile",
      });
      this.matter.body.setVelocity(body, { x: vx, y: vy });

      const sprite = this.add.image(x, y, `fruit_${fruitId}`).setDepth(11);
      sprite.setDisplaySize(radius * 2, radius * 2);

      const proj = {
        id: body.id,
        fruitId,
        fCfg,
        body,
        sprite,
        hasSplit: isSplitChild,
        hitSomething: false,
        lastTrailX: x,
        lastTrailY: y,
      };
      this.projectiles.push(proj);
      return proj;
    }

    redrawFlightTrails() {
      if (!this.trailGfx) return;
      const g = this.trailGfx;
      g.clear();
      // 직전 샷 궤적 (연한 회색-흰색으로 남아 다음 샷 각도 조절 도움!)
      for (const pt of this.prevFlightTrail) {
        g.fillStyle(0xffffff, 0.30);
        g.fillCircle(pt.x, pt.y, pt.r * 0.78);
      }
      // 현재 샷 비행 궤적 (선명한 흰색/과일빛 점선 꼬리!)
      for (let i = 0; i < this.flightTrail.length; i += 1) {
        const pt = this.flightTrail[i];
        g.fillStyle(pt.color || 0xffffff, 0.90);
        g.fillCircle(pt.x, pt.y, pt.r);
        g.lineStyle(1.4, 0x064e3b, 0.45);
        g.strokeCircle(pt.x, pt.y, pt.r);
      }
    }

    triggerGrapeSplit() {
      if (this.phase !== "flying") return false;
      const target = this.projectiles.find((p) => p.fruitId === "grape" && !p.hasSplit && !p.hitSomething);
      if (!target) return false;

      target.hasSplit = true;
      const fCfg = target.fCfg;
      const pos = target.body.position;
      const vel = target.body.velocity;
      const speed = Math.max(8, Math.hypot(vel.x, vel.y) * (fCfg.splitSpeedBoost || 1.12));
      const baseAngle = Math.atan2(vel.y, vel.x);
      const count = fCfg.splitCount || 3;
      const spread = fCfg.splitSpreadAngle || 0.24;

      // 원래 포도는 중앙 탄도로 가속
      this.matter.body.setVelocity(target.body, {
        x: Math.cos(baseAngle) * speed,
        y: Math.sin(baseAngle) * speed,
      });

      // 나머지 산탄 포도 생성 (총 splitCount발!)
      const extra = count - 1;
      for (let i = 0; i < extra; i += 1) {
        const dir = i % 2 === 0 ? 1 : -1;
        const step = Math.floor(i / 2) + 1;
        const ang = baseAngle + dir * spread * step;
        this.spawnProjectile(
          "grape",
          pos.x,
          pos.y + dir * 10,
          Math.cos(ang) * speed,
          Math.sin(ang) * speed,
          fCfg.splitRadius || 13,
          true
        );
      }

      SFX.grapeSplit();
      this.spawnImpactRing(pos.x, pos.y, 0xa855f7, 46);
      this.cameras.main.shake(90, 0.005);
      return true;
    }

    handleCollision(bodyA, bodyB) {
      const pA = this.projectiles.find((p) => p.id === bodyA.id);
      const pB = this.projectiles.find((p) => p.id === bodyB.id);
      const bA = this.blocks.get(bodyA.id);
      const bB = this.blocks.get(bodyB.id);

      const relVx = (bodyA.velocity.x || 0) - (bodyB.velocity.x || 0);
      const relVy = (bodyA.velocity.y || 0) - (bodyB.velocity.y || 0);
      const relSpeed = Math.hypot(relVx, relVy);

      if (pA && bodyB.label !== "projectile") pA.hitSomething = true;
      if (pB && bodyA.label !== "projectile") pB.hitSomething = true;

      if (relSpeed < CFG.physics.damageSpeedThreshold) return;

      // 과일 -> 블록 직격
      if (pA && bB) {
        const dmg = this.computeFruitDamage(pA, bB, relSpeed);
        this.damageBlock(bB, dmg, pA.body.position.x, pA.body.position.y, true);
      } else if (pB && bA) {
        const dmg = this.computeFruitDamage(pB, bA, relSpeed);
        this.damageBlock(bA, dmg, pB.body.position.x, pB.body.position.y, true);
      } else if (bA && bB) {
        // 블록끼리 붕괴 연쇄 충돌 데미지
        const dmg = relSpeed * CFG.physics.damageMultiplier * 0.58;
        this.damageBlock(bA, dmg, bA.body.position.x, bA.body.position.y, false);
        this.damageBlock(bB, dmg, bB.body.position.x, bB.body.position.y, false);
      } else if ((bA && bodyB.label === "ground") || (bB && bodyA.label === "ground")) {
        const blk = bA || bB;
        if (relSpeed > 3.2) {
          const dmg = relSpeed * CFG.physics.damageMultiplier * 0.62;
          this.damageBlock(blk, dmg, blk.body.position.x, blk.body.position.y, false);
        }
      }
    }

    computeFruitDamage(proj, blk, relSpeed) {
      let mult = proj.fCfg.damageMult || 1.0;
      if (proj.fruitId === "apple" && blk.type === "stone") {
        mult *= proj.fCfg.stoneBonus || 1.35;
      }
      return relSpeed * CFG.physics.damageMultiplier * mult;
    }

    damageBlock(entry, dmg, hitX, hitY, isDirectFruitHit) {
      if (!this.blocks.has(entry.id) || dmg < 2) return;
      entry.hp = Math.max(0, entry.hp - dmg);

      if (isDirectFruitHit && dmg >= CFG.juice.slowMoMinImpact) {
        this.triggerHitJuice(hitX, hitY, entry.mCfg.debrisColor, dmg);
      }

      if (entry.hp <= 0) {
        this.destroyBlock(entry);
      } else {
        this.redrawBlock(entry);
        SFX.hitMaterial(entry.type, Math.min(1.4, dmg / 18));
      }
    }

    triggerHitJuice(x, y, hexColor, dmg) {
      // 짧은 슬로우모션 + 화면 흔들림 + 임팩트 링!
      const engine = this.matter.world.engine;
      engine.timing.timeScale = CFG.juice.slowMoScale;
      if (this.slowMoTimer) this.slowMoTimer.remove(false);
      this.slowMoTimer = this.time.delayedCall(CFG.juice.slowMoMs, () => {
        engine.timing.timeScale = 1.0;
        this.slowMoTimer = null;
      });
      const intensity = Math.min(0.015, CFG.juice.shakeIntensity * (0.7 + dmg / 40));
      this.cameras.main.shake(CFG.juice.shakeDurationMs, intensity);
      this.spawnImpactRing(x, y, Phaser.Display.Color.HexStringToColor(hexColor).color, 34);
    }

    spawnImpactRing(x, y, colorInt, maxR) {
      const ring = this.add.circle(x, y, 8).setDepth(21);
      ring.setStrokeStyle(4, colorInt, 0.95);
      this.tweens.add({
        targets: ring,
        scale: maxR / 8,
        alpha: 0,
        duration: 240,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy(),
      });
    }

    destroyBlock(entry) {
      if (!this.blocks.has(entry.id)) return;
      const bx = entry.body.position.x;
      const by = entry.body.position.y;
      const isTarget = entry.isTarget;
      const matType = entry.type;
      const debrisColor = Phaser.Display.Color.HexStringToColor(entry.mCfg.debrisColor).color;

      this.blocks.delete(entry.id);
      entry.container.destroy();
      this.matter.world.remove(entry.body);

      SFX.breakBlock(matType, isTarget);
      this.cameras.main.shake(CFG.juice.shakeDurationMs, isTarget ? 0.012 : CFG.juice.shakeIntensity);

      // 파편 튀기기!
      for (let i = 0; i < CFG.juice.debrisCount; i += 1) {
        const ang = (i / CFG.juice.debrisCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const spd = 2.0 + Math.random() * 4.5;
        this.debris.push({
          x: bx + (Math.random() - 0.5) * entry.w * 0.5,
          y: by + (Math.random() - 0.5) * entry.h * 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2.2,
          size: 4 + Math.random() * 5,
          color: isTarget && i % 3 === 0 ? 0xfacc15 : debrisColor,
          alpha: 1,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
        });
      }

      if (isTarget) {
        this.spawnImpactRing(bx, by, 0xfacc15, 58);
      }
      this.emitHudUpdate();
      this.checkWinCondition();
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

      // 갇힌 우리 해제 + 꼬룡이 펄쩍펄쩍 환호 + 색종이 폭발!
      if (this.cageGroup) {
        this.tweens.add({
          targets: this.cageGroup,
          scale: 1.5,
          alpha: 0,
          duration: 320,
          onComplete: () => {
            if (this.cageGroup) {
              this.cageGroup.destroy();
              this.cageGroup = null;
            }
          },
        });
      }
      if (this.dragonSprite) {
        this.tweens.killTweensOf(this.dragonSprite);
        const baseY = this.stageCfg.dragonPos.y;
        this.tweens.add({
          targets: this.dragonSprite,
          y: baseY - 38,
          scaleX: 1.18,
          scaleY: 1.18,
          duration: 240,
          yoyo: true,
          repeat: 3,
          ease: "Quad.easeOut",
        });
      }

      // 70개 색종이 폭포!
      const confettiCols = [0xfef08a, 0x34d399, 0x38bdf8, 0xf472b6, 0xf97316, 0xa855f7];
      for (let i = 0; i < CFG.juice.confettiCount; i += 1) {
        this.confetti.push({
          x: Math.random() * CFG.viewport.width,
          y: -20 - Math.random() * 180,
          vx: (Math.random() - 0.5) * 2.4,
          vy: 2.2 + Math.random() * 3.8,
          w: 6 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          color: confettiCols[i % confettiCols.length],
        });
      }

      // 별 1~3개 판정 (config 기준!)
      const stStars = this.stageCfg.stars;
      const earnedStars = this.shotsFired <= stStars.threeMaxShots
        ? 3
        : this.shotsFired <= stStars.twoMaxShots
          ? 2
          : 1;

      SFX.rescueSuccess(earnedStars);
      this.emitHudUpdate();

      this.time.delayedCall(820, () => {
        if (typeof window.onRescueStageWin === "function") {
          window.onRescueStageWin({
            stageId: this.stageCfg.id,
            dragonId: this.stageCfg.dragonId,
            shotsFired: this.shotsFired,
            stars: earnedStars,
          });
        }
      });
    }

    triggerLoss() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "lost";
      SFX.stageFail();
      this.emitHudUpdate();
      if (typeof window.onRescueStageFail === "function") {
        window.onRescueStageFail({
          stageId: this.stageCfg.id,
          remainingTargets: this.getRemainingTargetCount(),
        });
      }
    }

    emitHudUpdate() {
      if (typeof window.onRescueHudUpdate === "function" && this.stageCfg) {
        window.onRescueHudUpdate({
          stage: this.stageCfg,
          currentFruitId: this.currentFruitId,
          ammoQueue: this.ammoQueue.slice(),
          shotsFired: this.shotsFired,
          remainingTargets: this.getRemainingTargetCount(),
          phase: this.phase,
        });
      }
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 0.05);

      // 블록 그래픽을 Matter.js 물리 위치/각도에 동기화
      this.blocks.forEach((b) => {
        b.container.setPosition(b.body.position.x, b.body.position.y);
        b.container.setRotation(b.body.angle);
        // 화면 아래/밖으로 떨어져 사라진 블록도 파괴 처리
        if (b.body.position.y > CFG.viewport.height + 80 || b.body.position.x > CFG.viewport.width + 120 || b.body.position.x < -120) {
          this.destroyBlock(b);
        }
      });

      // 비행 중인 과일 동기화 + 하늘 비행 궤적 점선 기록 & 정지 판정
      let anyMoving = false;
      let trailUpdated = false;
      const trailSpacing = CFG.physics.flightTrailSpacing || 22;
      for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
        const p = this.projectiles[i];
        const pos = p.body.position;
        p.sprite.setPosition(pos.x, pos.y);
        p.sprite.setRotation(p.body.angle);

        // 첫 충돌 전까지 하늘에 뽕·뽕·뽕 비행 궤적 점 남기기!
        if (!p.hitSomething && this.flightTrail.length < 90) {
          const td = Math.hypot(pos.x - p.lastTrailX, pos.y - p.lastTrailY);
          if (td >= trailSpacing) {
            p.lastTrailX = pos.x;
            p.lastTrailY = pos.y;
            this.flightTrail.push({
              x: pos.x,
              y: pos.y,
              r: p.hasSplit ? 3.4 : (this.flightTrail.length % 2 === 0 ? 4.8 : 3.5),
              color: p.fruitId === "grape" && p.hasSplit ? 0xe9d5ff : 0xffffff,
            });
            trailUpdated = true;
          }
        }

        const outOfBounds = pos.x > CFG.viewport.width + 80 || pos.x < -80 || pos.y > CFG.viewport.height + 80;
        if (outOfBounds) {
          p.sprite.destroy();
          this.matter.world.remove(p.body);
          this.projectiles.splice(i, 1);
          continue;
        }
        const spd = Math.hypot(p.body.velocity.x, p.body.velocity.y);
        if (spd > CFG.physics.settleSpeedThreshold) anyMoving = true;
      }
      if (trailUpdated) this.redrawFlightTrails();

      if (this.phase === "flying") {
        const elapsed = time - this.flightStartAt;
        if (!anyMoving || this.projectiles.length === 0) {
          if (!this.settleSince) this.settleSince = time;
        } else {
          this.settleSince = 0;
        }

        const settled = this.settleSince && (time - this.settleSince >= CFG.physics.settleWaitMs);
        if (settled || elapsed >= CFG.physics.maxFlightMs) {
          // 오래된 과일 정리
          this.projectiles.forEach((p) => {
            p.sprite.destroy();
            this.matter.world.remove(p.body);
          });
          this.projectiles = [];

          if (this.getRemainingTargetCount() === 0) {
            this.checkWinCondition();
          } else if (this.ammoQueue.length > 0) {
            this.loadNextFruit();
          } else {
            this.triggerLoss();
          }
        }
      }

      // 파편 & 색종이 렌더링
      this.fxGraphics.clear();
      for (let i = this.debris.length - 1; i >= 0; i -= 1) {
        const d = this.debris[i];
        d.life += dt;
        if (d.life >= d.maxLife) {
          this.debris.splice(i, 1);
          continue;
        }
        d.vy += 9.5 * dt;
        d.x += d.vx;
        d.y += d.vy;
        const alpha = Math.max(0, 1 - d.life / d.maxLife);
        this.fxGraphics.fillStyle(d.color, alpha);
        this.fxGraphics.fillRect(d.x - d.size * 0.5, d.y - d.size * 0.5, d.size, d.size);
      }

      for (const c of this.confetti) {
        c.y += c.vy;
        c.x += c.vx + Math.sin(c.rot) * 0.8;
        c.rot += c.vRot;
        if (c.y > CFG.viewport.height + 20) {
          c.y = -15;
          c.x = Math.random() * CFG.viewport.width;
        }
        this.fxGraphics.fillStyle(c.color, 0.95);
        this.fxGraphics.fillRect(c.x - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h);
      }
    }
  }

  window.RescueSceneClass = RescueScene;
})();
