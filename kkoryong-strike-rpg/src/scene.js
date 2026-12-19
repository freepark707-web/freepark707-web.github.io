(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;
  const SFX = window.STRIKE_SFX;

  function createCircularTokenTexture(scene, sourceKey, targetKey, size, borderHex, isBoss) {
    if (scene.textures.exists(targetKey)) return targetKey;
    if (!scene.textures.exists(sourceKey)) return null;
    const srcImg = scene.textures.get(sourceKey).getSourceImage();
    if (!srcImg) return null;

    const canvasTex = scene.textures.createCanvas(targetKey, size, size);
    const ctx = canvasTex.getContext();
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.44;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 2, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15,23,42,0.34)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(1, isBoss ? "#fef3c7" : "#e0f2fe");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const iw = srcImg.width || size;
    const ih = srcImg.height || size;
    const scale = Math.max((r * 2) / iw, (r * 2) / ih) * 1.04;
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(srcImg, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
    ctx.restore();

    const hexStr = "#" + borderHex.toString(16).padStart(6, "0");
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = isBoss ? 5.5 : 4;
    ctx.strokeStyle = hexStr;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "rgba(255,255,255,0.88)";
    ctx.stroke();
    ctx.restore();

    canvasTex.refresh();
    return targetKey;
  }

  class StrikeArenaScene extends Phaser.Scene {
    constructor() {
      super({ key: "StrikeArenaScene" });
      this.stageCfg = null;
      this.phase = "idle"; // idle | aiming | striking | enemy_turn | won | lost

      this.teamCfgs = [];
      this.turnIndex = 0;
      this.shotsLeft = 6;
      this.maxShots = 6;
      this.shotsUsed = 0;

      this.activeBall = null;
      this.queueNodes = [];
      this.cages = [];
      this.enemies = [];
      this.gimmicks = [];
      this.subProjectiles = [];
      this.enemyProjectiles = [];
      this.particles = [];
      this.trailPoints = [];
      this.confetti = [];

      this.enemyActionsTriggered = 0;
      this.gimmicksTriggered = 0;
      this.cagesDamaged = 0;
      this.abilityFiredThisTurn = false;

      this.isDragging = false;
      this.dragStart = { x: 0, y: 0 };
      this.dragCur = { x: 0, y: 0 };
      this.strikeStartAt = 0;
      this.enemyTurnStartAt = 0;
      this.hitStopUntil = 0;
      this.endDelayTimer = null;
      this.enemyTurnTimer = null;
      this.arenaBgImg = null;
      this.arenaOverscanImg = null;
      this.launchPadGfx = null;
      this._boundWindowUp = null;
    }

    preload() {
      Object.entries(CFG.assets.arenas).forEach(([k, path]) => {
        this.load.image(`arena_${k}`, path);
      });
      Object.entries(CFG.assets.villains).forEach(([k, path]) => {
        this.load.image(`vil_raw_${k}`, path);
      });
      CFG.heroes.forEach((h) => {
        this.load.image(`hero_raw_${h.id}`, h.imagePath);
      });
    }

    create() {
      this.bgFill = this.add.rectangle(480, 270, 3200, 3200, 0x38bdf8).setDepth(0);
      this.arenaOverscanImg = this.add.image(480, 270, "arena_meadow").setDepth(0.5).setAlpha(0.55);
      this.arenaOverscanImg.setDisplaySize(CFG.viewport.width * 2.2, CFG.viewport.height * 2.8);
      this.arenaBgImg = this.add.image(480, 270, "arena_meadow").setDepth(1);
      this.arenaBgImg.setDisplaySize(CFG.viewport.width, CFG.viewport.height);

      // 발사대 황금 패드 (앵그리버드 새총 자리 — 한눈에 "여기서 당겨 쏜다!" 직관!)
      this.launchPadGfx = this.add.graphics().setDepth(5);
      this.drawLaunchPad();

      this.telegraphGfx = this.add.graphics().setDepth(6);
      this.aimGfx = this.add.graphics().setDepth(8);
      this.trailGfx = this.add.graphics().setDepth(9);
      this.fxGfx = this.add.graphics().setDepth(24);

      this.input.on("pointerdown", (p) => this.onPointerDown(p));
      this.input.on("pointermove", (p) => this.onPointerMove(p));
      this.input.on("pointerup", () => this.onPointerUp());
      this.input.on("pointerupoutside", () => this.onPointerUp());

      this._boundWindowUp = () => {
        if (this.isDragging) this.onPointerUp();
      };
      window.addEventListener("pointerup", this._boundWindowUp);
      window.addEventListener("pointercancel", this._boundWindowUp);
      window.addEventListener("blur", this._boundWindowUp);

      this.updateCameraFraming(this.scale.width, this.scale.height);
      this.scale.on("resize", (gameSize) => this.updateCameraFraming(gameSize.width, gameSize.height));

      window.STRIKE_SCENE = this;
      if (typeof window.onStrikeSceneReady === "function") {
        window.onStrikeSceneReady(this);
      }
    }

    drawLaunchPad() {
      const g = this.launchPadGfx;
      const { x, y } = CFG.launchSpot;
      g.clear();
      g.fillStyle(0xfef08a, 0.25);
      g.fillCircle(x, y, 42);
      g.lineStyle(3, 0xfacc15, 0.9);
      g.strokeCircle(x, y, 36);
      g.lineStyle(1.5, 0xffffff, 0.85);
      g.strokeCircle(x, y, 30);
    }

    updateCameraFraming(viewW, viewH) {
      if (!this.cameras || !this.cameras.main) return;
      const worldW = CFG.viewport.width;
      const worldH = CFG.viewport.height;
      const zoom = Math.min(viewW / worldW, viewH / worldH);
      const cam = this.cameras.main;
      cam.setZoom(zoom);
      cam.centerOn(worldW * 0.5, worldH * 0.5);
      if (this.arenaOverscanImg) {
        this.arenaOverscanImg.setVisible(viewW >= viewH);
      }
    }

    clearArena() {
      if (this.endDelayTimer) { this.endDelayTimer.remove(false); this.endDelayTimer = null; }
      if (this.enemyTurnTimer) { this.enemyTurnTimer.remove(false); this.enemyTurnTimer = null; }

      if (this.activeBall && this.activeBall.container) this.activeBall.container.destroy();
      this.activeBall = null;

      this.queueNodes.forEach((n) => { if (n && n.active) n.destroy(); });
      this.queueNodes = [];

      this.cages.forEach((c) => { if (c.container) c.container.destroy(); });
      this.cages = [];

      this.enemies.forEach((e) => { if (e.container) e.container.destroy(); });
      this.enemies = [];

      this.gimmicks.forEach((g) => { if (g.container) g.container.destroy(); });
      this.gimmicks = [];

      this.subProjectiles.forEach((sp) => { if (sp.gfx) sp.gfx.destroy(); });
      this.subProjectiles = [];

      this.enemyProjectiles.forEach((ep) => { if (ep.gfx) ep.gfx.destroy(); });
      this.enemyProjectiles = [];

      this.particles = [];
      this.trailPoints = [];
      this.confetti = [];
      this.telegraphGfx.clear();
      this.aimGfx.clear();
      this.trailGfx.clear();
      this.fxGfx.clear();
    }

    loadStage(stageId) {
      const stCfg = CFG.stages.find((s) => s.id === stageId);
      if (!stCfg) return false;
      this.clearArena();

      this.stageCfg = stCfg;
      this.phase = "idle";
      this.isDragging = false;
      this.turnIndex = 0;
      this.shotsLeft = stCfg.shots;
      this.maxShots = stCfg.shots;
      this.shotsUsed = 0;
      this.enemyActionsTriggered = 0;
      this.gimmicksTriggered = 0;
      this.cagesDamaged = 0;
      this.hitStopUntil = 0;

      this.teamCfgs = (stCfg.teamIds || ["kkoryong"])
        .map((id) => CFG.heroes.find((h) => h.id === id))
        .filter(Boolean);

      const bgKey = `arena_${stCfg.arenaKey}`;
      if (this.textures.exists(bgKey)) {
        this.arenaBgImg.setTexture(bgKey);
        this.arenaBgImg.setDisplaySize(CFG.viewport.width, CFG.viewport.height);
        this.arenaOverscanImg.setTexture(bgKey);
        this.arenaOverscanImg.setDisplaySize(CFG.viewport.width * 2.2, CFG.viewport.height * 2.8);
      }

      // 1) 가장 중요한 핵심 목표: 갇힌 동생/황금알 젤리 감옥 배치!
      (stCfg.cages || []).forEach((cDef, idx) => this.spawnCage(cDef, idx));

      // 2) 구조물/장난감 (TNT 폭탄 / 쿠키 벽돌 / 무지개 범퍼)
      (stCfg.gimmicks || []).forEach((gDef, idx) => this.spawnGimmick(gDef, idx));

      // 3) 감옥을 지키는 장난꾸러기 젤리 & 보스들
      (stCfg.enemies || []).forEach((eDef, idx) => this.spawnEnemy(eDef, idx));

      // 4) 발사대에 현재 차례 꼬룡이 + 대기 중인 형제들 배치!
      this.spawnActiveLauncher();
      this.emitHudUpdate();
      return true;
    }

    // ===== 🥚 핵심 목표: 갇힌 동생/황금알 투명 젤리 감옥! =====
    spawnCage(cDef, idx) {
      const r = cDef.radius;
      const cont = this.add.container(cDef.x, cDef.y).setDepth(13);

      // 황금 후광 (시선을 1초 만에 꽂히게!)
      const halo = this.add.circle(0, 0, r + 12, 0xfef08a, 0.25).setStrokeStyle(2.5, 0xfacc15, 0.75);
      cont.add(halo);
      this.tweens.add({ targets: halo, scale: 1.1, alpha: 0.45, duration: 700 + idx * 90, yoyo: true, repeat: -1 });

      // 감옥 안의 실제 구출 대상 (오리지널 귀룡이/나룡이/뚱룡이 PNG 또는 황금알!)
      let captiveNode = null;
      if (cDef.targetType === "hero") {
        const key = `hero_raw_${cDef.targetId}`;
        if (this.textures.exists(key)) {
          captiveNode = this.add.image(0, 3, key).setDisplaySize(r * 1.48, r * 1.48);
        } else {
          captiveNode = this.add.text(0, 2, "🐉", { fontSize: "34px" }).setOrigin(0.5);
        }
      } else if (cDef.targetType === "crown_egg") {
        captiveNode = this.add.text(0, 2, "👑🥚", { fontSize: "30px" }).setOrigin(0.5);
      } else {
        captiveNode = this.add.text(0, 2, "🥚", { fontSize: "36px" }).setOrigin(0.5);
      }
      cont.add(captiveNode);

      // 감옥 안에서 살려달라고 흔들흔들 떨리는 모션!
      this.tweens.add({
        targets: captiveNode,
        angle: 7,
        y: -2,
        duration: 420 + idx * 60,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      // 투명 유리/젤리 감옥 창살 + 금(Crack) 그래픽스
      const cageGfx = this.add.graphics();
      cont.add(cageGfx);

      // 상단 자물쇠 & 남은 내구도 배지 (🔒 3)
      const lockPill = this.add.text(0, r + 13, `🔒 ${cDef.hp}`, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#7c3aed",
        padding: { x: 7, y: 2 },
      }).setOrigin(0.5);
      cont.add(lockPill);

      // "살려줘~!" 귀여운 말풍선 (글자 1초 직관 동기부여!)
      const bubble = this.add.text(0, -r - 16, `💬 ${cDef.label}`, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "11.5px",
        fontStyle: "bold",
        color: "#0f172a",
        backgroundColor: "#ffffff",
        padding: { x: 7, y: 3 },
      }).setOrigin(0.5);
      cont.add(bubble);
      this.tweens.add({ targets: bubble, y: -r - 21, duration: 640, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

      const entry = {
        idx,
        cfg: cDef,
        x: cDef.x,
        y: cDef.y,
        radius: r,
        hp: cDef.hp,
        maxHp: cDef.hp,
        freed: false,
        lastHitAt: 0,
        container: cont,
        captiveNode,
        cageGfx,
        lockPill,
        bubble,
      };
      this.redrawCage(entry);
      this.cages.push(entry);
    }

    redrawCage(c) {
      const g = c.cageGfx;
      g.clear();
      const r = c.radius;

      // 반투명 젤리 유리 돔
      g.fillStyle(0xa855f7, 0.22);
      g.fillRoundedRect(-r, -r, r * 2, r * 2, 16);

      // 세로 유리 감옥 창살 3줄
      g.lineStyle(3.5, 0xe9d5ff, 0.85);
      [-r * 0.45, 0, r * 0.45].forEach((bx) => {
        g.beginPath();
        g.moveTo(bx, -r + 3);
        g.lineTo(bx, r - 3);
        g.strokePath();
      });

      // 두꺼운 감옥 테두리
      g.lineStyle(4, 0x9333ea, 0.96);
      g.strokeRoundedRect(-r, -r, r * 2, r * 2, 16);
      g.lineStyle(1.8, 0xffffff, 0.88);
      g.strokeRoundedRect(-r + 3, -r + 3, (r - 3) * 2, (r - 3) * 2, 13);

      // 손상될수록 유리 금(Crack) 쩍쩍 표시!
      const dmgRatio = 1 - c.hp / Math.max(1, c.maxHp);
      if (dmgRatio > 0.01) {
        g.lineStyle(2.8, 0xffffff, 0.95);
        g.beginPath();
        g.moveTo(-r * 0.6, -r * 0.5);
        g.lineTo(-4, 0);
        g.lineTo(r * 0.55, -r * 0.35);
        g.strokePath();
      }
      if (dmgRatio >= 0.5) {
        g.lineStyle(3, 0xfef08a, 0.96);
        g.beginPath();
        g.moveTo(-4, 0);
        g.lineTo(-r * 0.45, r * 0.65);
        g.moveTo(-4, 0);
        g.lineTo(r * 0.6, r * 0.5);
        g.strokePath();
      }

      if (c.lockPill) c.lockPill.setText(`🔒 ${Math.max(0, c.hp)}`);
    }

    damageCage(c, dmg = 1) {
      if (c.freed) return;
      c.hp = Math.max(0, c.hp - dmg);
      this.cagesDamaged += 1;
      this.redrawCage(c);

      this.tweens.add({ targets: c.container, scaleX: 1.18, scaleY: 0.86, duration: 85, yoyo: true });
      this.spawnParticles(c.x, c.y, 0xe9d5ff, 12);

      if (c.hp <= 0) {
        // 🎉 감옥 와장창 파괴 -> 동생 구출 연출!!
        c.freed = true;
        SFX.cageBreak();
        this.hitStopUntil = this.time.now + 60;
        this.cameras.main.shake(220, 0.014);
        this.spawnRingWave(c.x, c.y, 135, 0xfacc15);
        this.spawnParticles(c.x, c.y, 0xe9d5ff, 26);
        this.spawnParticles(c.x, c.y, 0xfacc15, 22);

        // 창살·자물쇠 제거하고 구출된 동생이 신나게 점프하며 환호!!
        c.cageGfx.clear();
        if (c.lockPill) c.lockPill.setVisible(false);
        if (c.bubble) c.bubble.setText("🎉 고마워!!");
        this.tweens.add({
          targets: c.captiveNode,
          y: -26,
          scale: 1.35,
          duration: 280,
          yoyo: true,
          repeat: 3,
          ease: "Quad.easeOut",
        });

        this.emitHudUpdate();
        if (this.cages.every((x) => x.freed)) {
          this.triggerVictory();
        }
      } else {
        SFX.cageCrack();
        this.spawnFloatingText(c.x, c.y - 26, `쩍! -${dmg}`, "#fef08a", 16);
      }
    }

    // ===== 앵그리버드식 맵 기믹 (TNT 폭탄 / 쿠키 벽돌 / 무지개 범퍼) =====
    spawnGimmick(gDef, idx) {
      const cont = this.add.container(gDef.x, gDef.y).setDepth(10);
      const gfx = this.add.graphics();
      cont.add(gfx);

      let radius = 24;
      if (gDef.type === "cookie_block") {
        cont.add(this.add.text(0, 1, "🍪", { fontSize: "20px" }).setOrigin(0.5));
      } else if (gDef.type === "candy_tnt") {
        cont.add(this.add.text(0, -3, "💣", { fontSize: "21px" }).setOrigin(0.5));
        cont.add(this.add.text(0, 14, "TNT", {
          fontFamily: "Pretendard, sans-serif",
          fontSize: "9px",
          fontStyle: "bold",
          color: "#fef08a",
          stroke: "#7f1d1d",
          strokeThickness: 3,
        }).setOrigin(0.5));
        this.tweens.add({ targets: cont, scale: 1.07, duration: 540 + idx * 60, yoyo: true, repeat: -1 });
      } else if (gDef.type === "bumper") {
        radius = 22;
        cont.add(this.add.text(0, 0, "🌈", { fontSize: "20px" }).setOrigin(0.5));
        this.tweens.add({ targets: cont, scale: 1.09, duration: 480 + idx * 50, yoyo: true, repeat: -1 });
      }

      const entry = {
        idx,
        type: gDef.type,
        x: gDef.x,
        y: gDef.y,
        radius,
        hp: gDef.hp || 1,
        maxHp: gDef.hp || 1,
        broken: false,
        lastHitAt: 0,
        container: cont,
        gfx,
      };
      this.redrawGimmick(entry);
      this.gimmicks.push(entry);
    }

    redrawGimmick(g) {
      const gfx = g.gfx;
      gfx.clear();
      const r = g.radius;
      if (g.type === "cookie_block") {
        gfx.fillStyle(0x78350f, 0.35);
        gfx.fillRoundedRect(-r + 2, -r + 4, r * 2, r * 2, 10);
        gfx.fillStyle(g.hp === 1 ? 0xd97706 : 0xf59e0b, 1);
        gfx.fillRoundedRect(-r, -r, r * 2, r * 2, 10);
        gfx.lineStyle(3, 0xfef3c7, 0.95);
        gfx.strokeRoundedRect(-r, -r, r * 2, r * 2, 10);
        if (g.hp <= 1) {
          gfx.lineStyle(2.5, 0x451a03, 0.9);
          gfx.beginPath();
          gfx.moveTo(-12, -14);
          gfx.lineTo(0, -2);
          gfx.lineTo(11, -9);
          gfx.moveTo(0, -2);
          gfx.lineTo(-6, 13);
          gfx.strokePath();
        }
      } else if (g.type === "candy_tnt") {
        gfx.fillStyle(0x7f1d1d, 0.38);
        gfx.fillRoundedRect(-r + 2, -r + 4, r * 2, r * 2, 11);
        gfx.fillStyle(0xef4444, 1);
        gfx.fillRoundedRect(-r, -r, r * 2, r * 2, 11);
        gfx.lineStyle(3, 0xfde047, 1);
        gfx.strokeRoundedRect(-r, -r, r * 2, r * 2, 11);
      } else if (g.type === "bumper") {
        gfx.fillStyle(0xfacc15, 0.28);
        gfx.fillCircle(0, 0, r + 5);
        gfx.fillStyle(0x38bdf8, 0.95);
        gfx.fillCircle(0, 0, r);
        gfx.lineStyle(3.5, 0xffffff, 0.98);
        gfx.strokeCircle(0, 0, r);
      }
    }

    // ===== 감옥을 지키는 귀여운 악당들 (단순 히트 카운트 + 직관적 방해 예고!) =====
    spawnEnemy(eDef, idx) {
      const r = eDef.radius;
      const isBoss = eDef.type === "boss";
      const cont = this.add.container(eDef.x, eDef.y).setDepth(11);

      const tokKey = createCircularTokenTexture(
        this,
        `vil_raw_${eDef.art}`,
        `vil_res_${eDef.art}_${isBoss ? "b" : "m"}`,
        isBoss ? 132 : 96,
        isBoss ? 0xf59e0b : 0xa855f7,
        isBoss
      );
      if (tokKey) {
        cont.add(this.add.image(0, 0, tokKey).setDisplaySize(r * 2.25, r * 2.25));
      } else {
        cont.add(this.add.circle(0, 0, r, 0xa855f7));
      }

      const initCd = typeof eDef.startCd === "number" ? eDef.startCd : eDef.cd;
      const cdBg = this.add.circle(r * 0.78, r * 0.68, 13, initCd === 1 ? 0xef4444 : 0xffffff, 0.98)
        .setStrokeStyle(2.5, initCd === 1 ? 0xfef08a : 0xf97316);
      const cdTxt = this.add.text(r * 0.78, r * 0.68, initCd === 1 ? "!" : `${initCd}`, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: initCd === 1 ? "#ffffff" : "#ea580c",
      }).setOrigin(0.5);
      cont.add(cdBg);
      cont.add(cdTxt);

      const hpGfx = this.add.graphics();
      cont.add(hpGfx);
      const nameTxt = this.add.text(0, -r - 20, eDef.name, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: isBoss ? "11.5px" : "10px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#0f172a",
        strokeThickness: 3.5,
      }).setOrigin(0.5);
      cont.add(nameTxt);

      this.tweens.add({ targets: cont, scaleY: 1.05, scaleX: 0.96, duration: 580 + idx * 80, yoyo: true, repeat: -1 });

      const entry = {
        idx,
        cfg: eDef,
        isBoss,
        x: eDef.x,
        y: eDef.y,
        homeX: eDef.x,
        homeY: eDef.y,
        radius: r,
        hp: eDef.hp,
        maxHp: eDef.hp,
        cd: initCd,
        dead: false,
        lastHitAt: 0,
        container: cont,
        hpGfx,
        cdBg,
        cdTxt,
      };
      this.redrawEnemyHp(entry);
      this.enemies.push(entry);
    }

    redrawEnemyHp(e) {
      const g = e.hpGfx;
      g.clear();
      const w = e.isBoss ? 78 : 48;
      const h = 7;
      const y = -e.radius - 12;
      const ratio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
      g.fillStyle(0x0f172a, 0.82);
      g.fillRoundedRect(-w * 0.5, y, w, h, 4);
      if (ratio > 0) {
        g.fillStyle(e.isBoss ? 0xf97316 : 0xf43f5e, 1);
        g.fillRoundedRect(-w * 0.5 + 1, y + 1, Math.max(3, (w - 2) * ratio), h - 2, 3);
      }
      g.lineStyle(1.3, 0xffffff, 0.9);
      g.strokeRoundedRect(-w * 0.5, y, w, h, 4);
    }

    refreshEnemyCdBadge(e) {
      const danger = e.cd <= 1;
      e.cdBg.setFillStyle(danger ? 0xef4444 : 0xffffff, 0.98);
      e.cdBg.setStrokeStyle(2.5, danger ? 0xfef08a : 0xf97316);
      e.cdTxt.setText(danger ? "!" : `${e.cd}`);
      e.cdTxt.setColor(danger ? "#ffffff" : "#ea580c");
    }

    // ===== 발사대 위 현재 차례 꼬룡이 + 왼쪽 대기열 형제들 (앵그리버드 스타일!) =====
    getActiveHeroCfg() {
      return this.teamCfgs[this.turnIndex % Math.max(1, this.teamCfgs.length)] || CFG.heroes[0];
    }

    spawnActiveLauncher() {
      if (this.activeBall && this.activeBall.container) this.activeBall.container.destroy();
      this.queueNodes.forEach((n) => { if (n && n.active) n.destroy(); });
      this.queueNodes = [];

      const hCfg = this.getActiveHeroCfg();
      const { x, y } = CFG.launchSpot;
      const r = hCfg.radius;
      const cont = this.add.container(x, y).setDepth(16);

      const activeRing = this.add.circle(0, 0, r + 6).setStrokeStyle(4, 0xfacc15, 1);
      cont.add(activeRing);

      const tokKey = createCircularTokenTexture(this, `hero_raw_${hCfg.id}`, `hero_res_${hCfg.id}`, 96, hCfg.ringHex, false);
      if (tokKey) {
        cont.add(this.add.image(0, 0, tokKey).setDisplaySize(r * 2.25, r * 2.25));
      } else {
        cont.add(this.add.circle(0, 0, r, hCfg.ringHex));
      }

      cont.add(this.add.text(0, r + 11, hCfg.name, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#0f172a",
        strokeThickness: 3.5,
      }).setOrigin(0.5));

      this.activeBall = {
        cfg: hCfg,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: r,
        container: cont,
        activeRing,
      };

      // 왼쪽 대기줄에 구출된 나머지 형제들 표시 (다음 차례 미리 보기!)
      for (let i = 1; i < this.teamCfgs.length; i += 1) {
        const nextCfg = this.teamCfgs[(this.turnIndex + i) % this.teamCfgs.length];
        const qx = x - 78 - (i - 1) * 48;
        const qy = y + 8;
        const qCont = this.add.container(qx, qy).setDepth(12);
        const qKey = createCircularTokenTexture(this, `hero_raw_${nextCfg.id}`, `hero_res_${nextCfg.id}`, 96, nextCfg.ringHex, false);
        if (qKey) {
          qCont.add(this.add.image(0, 0, qKey).setDisplaySize(38, 38).setAlpha(0.9));
        }
        qCont.add(this.add.text(0, 23, nextCfg.name, {
          fontFamily: "Pretendard, sans-serif",
          fontSize: "9.5px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#0f172a",
          strokeThickness: 3,
        }).setOrigin(0.5));
        this.queueNodes.push(qCont);
      }
    }

    // ===== 직관적인 악당 방해 예고선 (감옥 수리 vs 샷 뺏기!) =====
    drawEnemyTelegraphs(timeNow) {
      const g = this.telegraphGfx;
      g.clear();
      if (this.phase === "won" || this.phase === "lost") return;
      const pulse = 0.45 + 0.35 * Math.sin((timeNow || 0) * 0.01);

      for (const e of this.enemies) {
        if (e.dead || e.cd > 1) continue;
        const isHeal = e.cfg.action === "heal_cage";
        const col = isHeal ? 0xa855f7 : 0xef4444;
        g.lineStyle(3.5, col, pulse + 0.15);
        g.strokeCircle(e.x, e.y, e.radius + 9 + pulse * 3);

        const targetPos = isHeal
          ? this.cages.find((c) => !c.freed)
          : CFG.launchSpot;
        if (targetPos) {
          g.lineStyle(2.5, col, 0.55 + pulse * 0.25);
          for (let i = 1; i < 10; i += 2) {
            const t0 = i / 10;
            const t1 = Math.min(1, (i + 1) / 10);
            g.beginPath();
            g.moveTo(e.x + (targetPos.x - e.x) * t0, e.y + (targetPos.y - e.y) * t0);
            g.lineTo(e.x + (targetPos.x - e.x) * t1, e.y + (targetPos.y - e.y) * t1);
            g.strokePath();
          }
        }
      }
    }

    onPointerDown(pointer) {
      SFX.unlock();
      if (this.phase !== "idle" || !this.activeBall) return;
      this.isDragging = true;
      this.phase = "aiming";
      this.dragStart = { x: pointer.worldX, y: pointer.worldY };
      this.dragCur = { x: pointer.worldX, y: pointer.worldY };
    }

    onPointerMove(pointer) {
      if (!this.isDragging || this.phase !== "aiming") return;
      this.dragCur = { x: pointer.worldX, y: pointer.worldY };
      this.drawAimLine();
    }

    onPointerUp() {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.aimGfx.clear();
      if (this.activeBall && this.activeBall.container) this.activeBall.container.setScale(1, 1);
      if (this.phase !== "aiming") return;

      const dx = this.dragCur.x - this.dragStart.x;
      const dy = this.dragCur.y - this.dragStart.y;
      if (Math.hypot(dx, dy) < CFG.physics.minPullToFire) {
        this.phase = "idle";
        return;
      }
      this.launchBall(dx, dy);
    }

    drawAimLine() {
      const g = this.aimGfx;
      g.clear();
      const b = this.activeBall;
      if (!b) return;
      const dx = this.dragCur.x - this.dragStart.x;
      const dy = this.dragCur.y - this.dragStart.y;
      const dist = Math.hypot(dx, dy);
      if (dist < CFG.physics.minPullToFire) {
        b.container.setScale(1, 1);
        return;
      }

      const powerRatio = Math.min(1, dist / CFG.physics.maxPullRadius);
      b.container.setScale(1 + powerRatio * 0.24, 1 - powerRatio * 0.16);

      let vx = -dx / dist;
      let vy = -dy / dist;
      let x = b.x;
      let y = b.y;
      const ar = CFG.viewport.arena;
      const r = b.radius;

      // 뒤쪽 새총 고무줄
      g.lineStyle(5, 0xfacc15, 0.85);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (dx / dist) * Math.min(dist, 72), y + (dy / dist) * Math.min(dist, 72));
      g.strokePath();

      // 전방 반사 점선
      const steps = Math.round(15 + powerRatio * 15);
      for (let i = 1; i <= steps; i += 1) {
        x += vx * 18;
        y += vy * 18;
        if (x < ar.left + r) { x = ar.left + r; vx = Math.abs(vx); }
        if (x > ar.right - r) { x = ar.right - r; vx = -Math.abs(vx); }
        if (y < ar.top + r) { y = ar.top + r; vy = Math.abs(vy); }
        if (y > ar.bottom - r) { y = ar.bottom - r; vy = -Math.abs(vy); }
        const a = Math.max(0.25, 0.96 - (i / steps) * 0.7);
        const rad = Math.max(3.5, 6.8 - i * 0.14);
        g.fillStyle(b.cfg.ringHex, a);
        g.fillCircle(x, y, rad);
        g.lineStyle(1.6, 0xffffff, a);
        g.strokeCircle(x, y, rad);
      }
    }

    launchBall(pullDx, pullDy) {
      if ((this.phase !== "idle" && this.phase !== "aiming") || !this.activeBall) return false;
      const dist = Math.hypot(pullDx, pullDy);
      if (dist < 4) return false;

      const clamped = Math.min(dist, CFG.physics.maxPullRadius);
      const speed = Math.min(CFG.physics.maxLaunchSpeed, clamped * CFG.physics.launchSpeedScale);

      this.phase = "striking";
      this.isDragging = false;
      this.shotsLeft = Math.max(0, this.shotsLeft - 1);
      this.shotsUsed += 1;
      this.abilityFiredThisTurn = false;
      this.trailPoints = [];
      this.strikeStartAt = this.time.now;

      this.activeBall.vx = (-pullDx / dist) * speed;
      this.activeBall.vy = (-pullDy / dist) * speed;
      this.activeBall.container.setScale(1, 1);

      SFX.launch(false);
      this.emitHudUpdate();
      return true;
    }

    // 구출한 동생들의 자동 심플 고유 능력 (버튼 외울 필요 0!)
    maybeFireHeroTrait(x, y) {
      if (this.abilityFiredThisTurn || !this.activeBall) return;
      const hid = this.activeBall.cfg.id;
      if (hid === "gwiryeong") {
        this.abilityFiredThisTurn = true;
        SFX.friendshipCombo("homing_orbs");
        const targets = [...this.cages.filter((c) => !c.freed), ...this.enemies.filter((e) => !e.dead)];
        for (let i = 0; i < 3; i += 1) {
          const ang = -Math.PI * 0.8 + i * 0.4;
          const gfx = this.add.circle(x, y, 8, 0x38bdf8, 0.96).setStrokeStyle(2.5, 0xffffff).setDepth(18);
          this.subProjectiles.push({
            kind: "homing", gfx, x, y,
            vx: Math.cos(ang) * 8, vy: Math.sin(ang) * 8,
            target: targets.length ? targets[i % targets.length] : null,
            life: 95,
          });
        }
      } else if (hid === "ttungryong") {
        this.abilityFiredThisTurn = true;
        SFX.friendshipCombo("donut_burst");
        for (let i = 0; i < 4; i += 1) {
          const ang = (Math.PI * 0.5) * i + Math.PI * 0.25;
          const gfx = this.add.circle(x, y, 9, 0xf472b6, 0.96).setStrokeStyle(2.5, 0xfef08a).setDepth(18);
          this.subProjectiles.push({
            kind: "linear", gfx, x, y,
            vx: Math.cos(ang) * 11, vy: Math.sin(ang) * 11,
            life: 65,
          });
        }
      }
    }

    // ===== 💣 TNT 폭발 -> 감옥·쿠키벽돌·악당 한 방에 시원하게 날려버림! =====
    explodeTnt(g) {
      if (g.broken) return;
      g.broken = true;
      this.gimmicksTriggered += 1;
      SFX.tntBoom();
      this.hitStopUntil = this.time.now + 55;
      this.cameras.main.shake(220, 0.015);
      this.spawnRingWave(g.x, g.y, CFG.physics.tntRadius, 0xf97316);
      this.spawnRingWave(g.x, g.y, CFG.physics.tntRadius * 0.65, 0xfef08a);
      this.spawnParticles(g.x, g.y, 0xf97316, 26);
      this.spawnParticles(g.x, g.y, 0xfacc15, 18);
      this.spawnFloatingText(g.x, g.y - 24, "💥 쾅!!", "#fef08a", 22);
      if (g.container && g.container.active) g.container.destroy();

      this.cages.forEach((c) => {
        if (!c.freed && Math.hypot(c.x - g.x, c.y - g.y) <= CFG.physics.tntRadius + c.radius) {
          this.damageCage(c, 2);
        }
      });
      this.enemies.forEach((e) => {
        if (!e.dead && Math.hypot(e.x - g.x, e.y - g.y) <= CFG.physics.tntRadius + e.radius) {
          this.damageEnemy(e, 3);
        }
      });
      this.gimmicks.forEach((other) => {
        if (other.broken || other === g) return;
        if (Math.hypot(other.x - g.x, other.y - g.y) <= CFG.physics.tntRadius + other.radius) {
          if (other.type === "candy_tnt") this.time.delayedCall(90, () => this.explodeTnt(other));
          else if (other.type === "cookie_block") this.hitCookieBlock(other, 2);
        }
      });
    }

    hitCookieBlock(g, dmg = 1) {
      if (g.broken) return;
      g.hp -= dmg;
      this.gimmicksTriggered += 1;
      if (g.hp <= 0) {
        g.broken = true;
        SFX.cookieBreak();
        this.spawnParticles(g.x, g.y, 0xd97706, 18);
        this.spawnParticles(g.x, g.y, 0xfef3c7, 10);
        if (g.container && g.container.active) g.container.destroy();
      } else {
        SFX.cookieCrack();
        this.redrawGimmick(g);
        this.spawnParticles(g.x, g.y, 0xd97706, 8);
        this.tweens.add({ targets: g.container, scaleX: 1.2, scaleY: 0.82, duration: 80, yoyo: true });
      }
    }

    damageEnemy(e, dmg = 1) {
      if (e.dead) return;
      e.hp = Math.max(0, e.hp - dmg);
      this.redrawEnemyHp(e);
      SFX.hitEnemy(2, dmg >= 2, false);
      this.spawnParticles(e.x, e.y, 0xf472b6, 10);
      this.tweens.add({ targets: e.container, scaleX: 1.24, scaleY: 0.78, duration: 80, yoyo: true });

      if (e.hp <= 0) {
        e.dead = true;
        SFX.enemyKill();
        this.spawnRingWave(e.x, e.y, e.isBoss ? 110 : 68, 0xfacc15);
        this.spawnParticles(e.x, e.y, 0xfacc15, 18);
        this.tweens.add({
          targets: e.container,
          scale: 1.45,
          alpha: 0,
          duration: 240,
          onComplete: () => { if (e.container && e.container.active) e.container.destroy(); },
        });
      }
    }

    // ===== 순수 결정론적 2D 원형 탄성 물리 (멈춤 버그 0%!) =====
    stepBallPhysics(b, dtScale) {
      const ar = CFG.viewport.arena;
      const subSteps = 4;
      const step = dtScale / subSteps;
      const r = b.radius;
      const now = this.time.now;

      for (let s = 0; s < subSteps; s += 1) {
        b.x += b.vx * step;
        b.y += b.vy * step;

        let wallHit = false;
        if (b.x < ar.left + r) { b.x = ar.left + r; b.vx = Math.abs(b.vx) * 0.96; wallHit = true; }
        else if (b.x > ar.right - r) { b.x = ar.right - r; b.vx = -Math.abs(b.vx) * 0.96; wallHit = true; }
        if (b.y < ar.top + r) { b.y = ar.top + r; b.vy = Math.abs(b.vy) * 0.96; wallHit = true; }
        else if (b.y > ar.bottom - r) { b.y = ar.bottom - r; b.vy = -Math.abs(b.vy) * 0.96; wallHit = true; }
        if (wallHit) {
          SFX.wallBounce();
          this.spawnParticles(b.x, b.y, 0xfacc15, 4);
        }

        // 1) 감옥 충돌! (핵심 구출 타격!)
        for (const c of this.cages) {
          if (c.freed) continue;
          const dx = b.x - c.x;
          const dy = b.y - c.y;
          const dist = Math.hypot(dx, dy);
          const minDist = r + c.radius;
          if (dist < minDist) {
            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : 1;
            b.x += nx * (minDist - dist + 0.6);
            b.y += ny * (minDist - dist + 0.6);
            const dot = b.vx * nx + b.vy * ny;
            if (dot < 0) { b.vx = (b.vx - 2 * dot * nx) * 0.94; b.vy = (b.vy - 2 * dot * ny) * 0.94; }
            if (now - c.lastHitAt > 120) {
              c.lastHitAt = now;
              this.damageCage(c, b.cfg.cageDmg || 1);
              this.maybeFireHeroTrait(b.x, b.y);
            }
          }
        }

        // 2) 구조물/기믹 충돌 (TNT / 쿠키 벽돌 / 범퍼)
        for (const g of this.gimmicks) {
          if (g.broken) continue;
          const dx = b.x - g.x;
          const dy = b.y - g.y;
          const dist = Math.hypot(dx, dy);
          const minDist = r + g.radius;
          if (dist < minDist) {
            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : 1;
            b.x += nx * (minDist - dist + 0.6);
            b.y += ny * (minDist - dist + 0.6);
            const dot = b.vx * nx + b.vy * ny;

            if (g.type === "candy_tnt") {
              if (dot < 0) { b.vx -= 1.8 * dot * nx; b.vy -= 1.8 * dot * ny; }
              this.explodeTnt(g);
              this.maybeFireHeroTrait(b.x, b.y);
            } else if (g.type === "cookie_block") {
              if (dot < 0) { b.vx = (b.vx - 2 * dot * nx) * 0.94; b.vy = (b.vy - 2 * dot * ny) * 0.94; }
              if (now - g.lastHitAt > 110) {
                g.lastHitAt = now;
                this.hitCookieBlock(g, b.cfg.cageDmg || 1);
                this.maybeFireHeroTrait(b.x, b.y);
              }
            } else if (g.type === "bumper") {
              const newSpd = Math.min(CFG.physics.maxLaunchSpeed * 1.35, Math.max(13, Math.hypot(b.vx, b.vy) * CFG.physics.bumperBoost));
              b.vx = nx * newSpd;
              b.vy = ny * newSpd;
              if (now - g.lastHitAt > 120) {
                g.lastHitAt = now;
                this.gimmicksTriggered += 1;
                SFX.bumperBoing();
                this.spawnRingWave(g.x, g.y, 68, 0x38bdf8);
                this.tweens.add({ targets: g.container, scale: 1.4, duration: 90, yoyo: true });
              }
            }
          }
        }

        // 3) 적 충돌
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = b.x - e.x;
          const dy = b.y - e.y;
          const dist = Math.hypot(dx, dy);
          const minDist = r + e.radius;
          if (dist < minDist) {
            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : 1;
            b.x += nx * (minDist - dist + 0.6);
            b.y += ny * (minDist - dist + 0.6);
            const dot = b.vx * nx + b.vy * ny;
            if (dot < 0) { b.vx = (b.vx - 2 * dot * nx) * 0.95; b.vy = (b.vy - 2 * dot * ny) * 0.95; }
            if (now - e.lastHitAt > 110) {
              e.lastHitAt = now;
              this.damageEnemy(e, b.cfg.enemyDmg || 1);
              this.maybeFireHeroTrait(b.x, b.y);
            }
          }
        }
      }

      const damp = Math.pow(CFG.physics.dampingPerFrame, dtScale);
      b.vx *= damp;
      b.vy *= damp;
      b.x = Phaser.Math.Clamp(b.x, ar.left + r, ar.right - r);
      b.y = Phaser.Math.Clamp(b.y, ar.top + r, ar.bottom - r);

      const spd = Math.hypot(b.vx, b.vy);
      if (b.container) {
        const stretch = Math.min(0.22, spd * 0.011);
        b.container.setScale(1 + stretch, 1 - stretch * 0.65);
      }
    }

    finishShot() {
      if (this.phase !== "striking") return;
      const b = this.activeBall;
      if (b) {
        b.vx = 0;
        b.vy = 0;
        if (b.container) b.container.setScale(1, 1);

        // 나룡이 고유 능력: 멈출 때 주변 쿵! 지진 충격파!
        if (b.cfg.id === "naryong") {
          SFX.friendshipCombo("quake_ring");
          this.spawnRingWave(b.x, b.y, 185, 0x22c55e);
          this.cages.forEach((c) => {
            if (!c.freed && Math.hypot(c.x - b.x, c.y - b.y) <= 185 + c.radius) this.damageCage(c, 1);
          });
          this.enemies.forEach((e) => {
            if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) <= 185 + e.radius) this.damageEnemy(e, 2);
          });
          this.gimmicks.forEach((g) => {
            if (!g.broken && g.type === "cookie_block" && Math.hypot(g.x - b.x, g.y - b.y) <= 185 + g.radius) this.hitCookieBlock(g, 1);
          });
        }
      }
      this.trailPoints = [];
      this.trailGfx.clear();

      if (this.cages.every((c) => c.freed)) return;

      // 악당 방해 턴 체크!
      const actors = [];
      this.enemies.forEach((e) => {
        if (e.dead) return;
        e.cd -= 1;
        if (e.cd <= 0) {
          e.cd = e.cfg.cd;
          actors.push(e);
        }
        this.refreshEnemyCdBadge(e);
      });

      if (actors.length > 0) {
        this.runEnemySabotageTurn(actors);
      } else {
        this.advanceToNextShot();
      }
    }

    // ===== ⚡ 악당 방해 페이즈 (감옥 수리 +1🔒 또는 샷 뺏기 -1🎯!) =====
    runEnemySabotageTurn(actors) {
      this.phase = "enemy_turn";
      this.enemyTurnStartAt = this.time.now;
      this.enemyActionsTriggered += actors.length;
      this.emitHudUpdate();
      SFX.enemyWarn();

      actors.forEach((e, idx) => {
        this.time.delayedCall(120 + idx * 180, () => {
          if (this.phase !== "enemy_turn" || e.dead) return;
          const isHeal = e.cfg.action === "heal_cage";
          const targetCage = this.cages.find((c) => !c.freed);

          if (isHeal && targetCage && targetCage.hp < targetCage.maxHp) {
            // 감옥 수리 젤리 발사!
            const dx = targetCage.x - e.x;
            const dy = targetCage.y - e.y;
            const d = Math.max(1, Math.hypot(dx, dy));
            const gfx = this.add.circle(e.x, e.y, 10, 0xa855f7, 0.96).setStrokeStyle(3, 0xffffff).setDepth(20);
            this.enemyProjectiles.push({
              kind: "heal_cage", gfx, x: e.x, y: e.y,
              vx: (dx / d) * 14, vy: (dy / d) * 14,
              targetCage, life: 45,
            });
          } else {
            // 발사대로 젤리 탄환 발사 -> 남은 샷 -1 방해!
            const tx = CFG.launchSpot.x;
            const ty = CFG.launchSpot.y;
            const dx = tx - e.x;
            const dy = ty - e.y;
            const d = Math.max(1, Math.hypot(dx, dy));
            this.tweens.add({ targets: e.container, scale: 1.22, duration: 100, yoyo: true });
            const gfx = this.add.circle(e.x, e.y, 11, 0xef4444, 0.96).setStrokeStyle(3, 0xfef08a).setDepth(20);
            this.enemyProjectiles.push({
              kind: "steal_shot", gfx, x: e.x, y: e.y,
              vx: (dx / d) * 15, vy: (dy / d) * 15,
              tx, ty, life: 45,
            });
          }
        });
      });

      const waitMs = Math.min(CFG.physics.maxEnemyTurnMs - 180, 680 + actors.length * 160);
      this.enemyTurnTimer = this.time.delayedCall(waitMs, () => {
        this.enemyTurnTimer = null;
        if (this.phase === "enemy_turn") this.advanceToNextShot();
      });
    }

    advanceToNextShot() {
      if (this.phase === "won" || this.phase === "lost") return;
      if (this.cages.every((c) => c.freed)) {
        this.triggerVictory();
        return;
      }
      if (this.shotsLeft <= 0) {
        this.triggerDefeat();
        return;
      }
      this.turnIndex = (this.turnIndex + 1) % Math.max(1, this.teamCfgs.length);
      this.phase = "idle";
      this.spawnActiveLauncher();
      this.emitHudUpdate();
    }

    triggerVictory() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "won";
      if (this.enemyTurnTimer) { this.enemyTurnTimer.remove(false); this.enemyTurnTimer = null; }
      this.telegraphGfx.clear();
      SFX.victory("legend");

      const cols = [0xfef08a, 0x34d399, 0x38bdf8, 0xf472b6, 0xc084fc, 0xf97316];
      for (let i = 0; i < 85; i += 1) {
        this.confetti.push({
          x: Math.random() * CFG.viewport.width,
          y: -20 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 2.8,
          vy: 2.2 + Math.random() * 4,
          w: 7 + Math.random() * 5,
          h: 5 + Math.random() * 4,
          color: cols[i % cols.length],
        });
      }

      const stars = this.shotsLeft >= (this.stageCfg.star3Remain || 3) ? 3 : this.shotsLeft >= 1 ? 2 : 1;
      const capStage = this.stageCfg;
      const capRemain = this.shotsLeft;
      this.endDelayTimer = this.time.delayedCall(920, () => {
        this.endDelayTimer = null;
        if (this.phase !== "won") return;
        if (typeof window.onStrikeBattleEnd === "function") {
          window.onStrikeBattleEnd({ won: true, stage: capStage, shotsLeft: capRemain, stars });
        }
      });
    }

    triggerDefeat() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "lost";
      this.telegraphGfx.clear();
      SFX.defeat();
      const capStage = this.stageCfg;
      this.endDelayTimer = this.time.delayedCall(420, () => {
        this.endDelayTimer = null;
        if (this.phase !== "lost") return;
        if (typeof window.onStrikeBattleEnd === "function") {
          window.onStrikeBattleEnd({ won: false, stage: capStage, shotsLeft: 0, stars: 0 });
        }
      });
    }

    spawnParticles(x, y, hex, count) {
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 5.2;
        this.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: 3.5 + Math.random() * 4.5, life: 1, color: hex });
      }
    }

    spawnRingWave(x, y, maxR, hex) {
      const ring = this.add.circle(x, y, 12).setDepth(20);
      ring.setStrokeStyle(4, hex, 0.95);
      ring.setFillStyle(hex, 0.16);
      this.tweens.add({
        targets: ring,
        radius: maxR,
        alpha: 0,
        duration: 340,
        ease: "Quad.easeOut",
        onUpdate: () => ring.setScale(ring.radius / 12),
        onComplete: () => { if (ring && ring.active) ring.destroy(); },
      });
    }

    spawnFloatingText(x, y, text, color = "#fef08a", size = 16) {
      const t = this.add.text(x, y, text, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: `${size}px`,
        fontStyle: "bold",
        color,
        stroke: "#0f172a",
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(26);
      this.tweens.add({
        targets: t,
        y: y - 40,
        alpha: 0,
        duration: 740,
        ease: "Cubic.easeOut",
        onComplete: () => { if (t && t.active) t.destroy(); },
      });
    }

    emitHudUpdate() {
      if (typeof window.onStrikeHudUpdate !== "function" || !this.stageCfg) return;
      const actCfg = this.getActiveHeroCfg();
      window.onStrikeHudUpdate({
        stage: this.stageCfg,
        phase: this.phase,
        activeHero: actCfg,
        shotsLeft: this.shotsLeft,
        maxShots: this.maxShots,
        cagesLeft: this.cages.filter((c) => !c.freed).length,
        cagesTotal: this.cages.length,
      });
    }

    update(time, delta) {
      const dtScale = Math.min(2.2, Math.max(0.4, (delta || 16.67) / 16.67));
      this.drawEnemyTelegraphs(time);

      if (this.phase === "enemy_turn" && this.time.now - this.enemyTurnStartAt > CFG.physics.maxEnemyTurnMs) {
        this.advanceToNextShot();
      }

      const inHitStop = this.time.now < this.hitStopUntil;
      const b = this.activeBall;

      if (this.phase === "striking" && b && !inHitStop) {
        this.stepBallPhysics(b, dtScale);
        this.trailPoints.push({ x: b.x, y: b.y, color: b.cfg.ringHex, r: 8, life: 1 });
        if (this.trailPoints.length > 26) this.trailPoints.shift();

        const spd = Math.hypot(b.vx, b.vy);
        const elapsed = this.time.now - this.strikeStartAt;
        if ((elapsed > 320 && spd < CFG.physics.stopSpeedThreshold) || elapsed > CFG.physics.maxTurnMs) {
          this.finishShot();
        }
      }

      if (b && b.container && b.container.active) {
        if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) {
          b.x = CFG.launchSpot.x;
          b.y = CFG.launchSpot.y;
          b.vx = 0;
          b.vy = 0;
        }
        b.container.setPosition(b.x, b.y);
      }

      // 궤적 렌더링
      this.trailGfx.clear();
      for (let i = this.trailPoints.length - 1; i >= 0; i -= 1) {
        const pt = this.trailPoints[i];
        pt.life -= 0.055 * dtScale;
        if (pt.life <= 0) { this.trailPoints.splice(i, 1); continue; }
        this.trailGfx.fillStyle(pt.color, pt.life * 0.65);
        this.trailGfx.fillCircle(pt.x, pt.y, pt.r * pt.life);
      }

      // 악당 방해 탄환 (감옥 수리 +1🔒 / 샷 뺏기 -1🎯)
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i -= 1) {
        const ep = this.enemyProjectiles[i];
        ep.life -= dtScale;
        ep.x += ep.vx * dtScale;
        ep.y += ep.vy * dtScale;
        ep.gfx.setPosition(ep.x, ep.y);

        let hit = false;
        if (ep.kind === "heal_cage" && ep.targetCage && !ep.targetCage.freed) {
          if (Math.hypot(ep.targetCage.x - ep.x, ep.targetCage.y - ep.y) <= ep.targetCage.radius + 14) {
            ep.targetCage.hp = Math.min(ep.targetCage.maxHp, ep.targetCage.hp + 1);
            this.redrawCage(ep.targetCage);
            SFX.enemyAttack();
            this.spawnFloatingText(ep.targetCage.x, ep.targetCage.y - 26, "🔒 감옥 수리 +1!", "#e9d5ff", 15);
            hit = true;
          }
        } else if (ep.kind === "steal_shot") {
          if (Math.hypot(ep.tx - ep.x, ep.ty - ep.y) <= 30) {
            if (this.shotsLeft > 1) {
              this.shotsLeft -= 1;
              this.emitHudUpdate();
            }
            SFX.enemyAttack();
            this.cameras.main.shake(130, 0.008);
            this.spawnFloatingText(ep.tx, ep.ty - 32, "🎯 샷 방해 -1!", "#fca5a5", 16);
            hit = true;
          }
        }
        if (hit || ep.life <= 0) {
          ep.gfx.destroy();
          this.enemyProjectiles.splice(i, 1);
        }
      }

      // 구출 동생 자동 능력 탄막 (귀룡이 물방울 / 뚱룡이 도넛)
      for (let i = this.subProjectiles.length - 1; i >= 0; i -= 1) {
        const sp = this.subProjectiles[i];
        sp.life -= dtScale;
        if (sp.kind === "homing" && sp.target && !sp.target.freed && !sp.target.dead) {
          const dx = sp.target.x - sp.x;
          const dy = sp.target.y - sp.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          sp.vx = sp.vx * 0.84 + (dx / d) * 3.2;
          sp.vy = sp.vy * 0.84 + (dy / d) * 3.2;
        }
        sp.x += sp.vx * dtScale;
        sp.y += sp.vy * dtScale;
        sp.gfx.setPosition(sp.x, sp.y);

        let hit = false;
        for (const c of this.cages) {
          if (!c.freed && Math.hypot(c.x - sp.x, c.y - sp.y) <= c.radius + 10) {
            this.damageCage(c, 1);
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (const e of this.enemies) {
            if (!e.dead && Math.hypot(e.x - sp.x, e.y - sp.y) <= e.radius + 10) {
              this.damageEnemy(e, 1);
              hit = true;
              break;
            }
          }
        }
        const ar = CFG.viewport.arena;
        const out = sp.x < ar.left - 12 || sp.x > ar.right + 12 || sp.y < ar.top - 12 || sp.y > ar.bottom + 12;
        if (hit || out || sp.life <= 0) {
          sp.gfx.destroy();
          this.subProjectiles.splice(i, 1);
        }
      }

      // 파티클 & 색종이
      this.fxGfx.clear();
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx * dtScale;
        p.y += p.vy * dtScale;
        p.vx *= 0.93;
        p.vy *= 0.93;
        p.life -= 0.04 * dtScale;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        this.fxGfx.fillStyle(p.color, p.life);
        this.fxGfx.fillCircle(p.x, p.y, p.size * p.life);
      }
      for (let i = this.confetti.length - 1; i >= 0; i -= 1) {
        const c = this.confetti[i];
        c.x += c.vx * dtScale;
        c.y += c.vy * dtScale;
        if (c.y > CFG.viewport.height + 40) { this.confetti.splice(i, 1); continue; }
        this.fxGfx.fillStyle(c.color, 0.96);
        this.fxGfx.fillRect(c.x - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h);
      }
    }
  }

  window.StrikeArenaSceneClass = StrikeArenaScene;
})();
