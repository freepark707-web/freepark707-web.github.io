(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;
  const STORAGE = window.STRIKE_STORAGE;
  const SFX = window.STRIKE_SFX;

  // 밝고 화사한 원형 3D 캐릭터/악당 토큰 텍스처 생성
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
    ctx.fillStyle = "rgba(15,23,42,0.36)";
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
      this.saveState = null;
      this.phase = "idle"; // idle | aiming | striking | enemy_turn | won | lost

      this.heroes = [];
      this.enemies = [];
      this.gimmicks = [];
      this.subProjectiles = [];
      this.enemyProjectiles = [];
      this.hearts = [];
      this.particles = [];
      this.beams = [];
      this.trailPoints = [];
      this.confetti = [];

      this.turnIndex = 0;
      this.turnCount = 0;
      this.ssArmed = false;
      this.comboCount = 0;
      this.feverActive = false;
      this.partyMaxHp = 1200;
      this.partyHp = 1200;
      this.battleCoinsEarned = 0;
      this.enemyAttacksTriggered = 0;
      this.gimmicksTriggered = 0;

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

      // 브롤스타즈식 빨간 예고 장판 그래픽스 레이어
      this.telegraphGfx = this.add.graphics().setDepth(6);
      this.aimGfx = this.add.graphics().setDepth(8);
      this.trailGfx = this.add.graphics().setDepth(9);
      this.beamGfx = this.add.graphics().setDepth(19);
      this.fxGfx = this.add.graphics().setDepth(22);

      // 멈춤 원천 차단: Phaser + window 전역 pointerup/pointercancel 동시 바인딩!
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

      this.heroes.forEach((h) => { if (h.container) h.container.destroy(); });
      this.heroes = [];

      this.enemies.forEach((e) => { if (e.container) e.container.destroy(); });
      this.enemies = [];

      this.gimmicks.forEach((g) => { if (g.container) g.container.destroy(); });
      this.gimmicks = [];

      this.subProjectiles.forEach((sp) => { if (sp.gfx) sp.gfx.destroy(); });
      this.subProjectiles = [];

      this.enemyProjectiles.forEach((ep) => { if (ep.gfx) ep.gfx.destroy(); });
      this.enemyProjectiles = [];

      this.hearts.forEach((ht) => { if (ht.container) ht.container.destroy(); });
      this.hearts = [];

      this.particles = [];
      this.beams = [];
      this.trailPoints = [];
      this.confetti = [];
      this.telegraphGfx.clear();
      this.aimGfx.clear();
      this.trailGfx.clear();
      this.beamGfx.clear();
      this.fxGfx.clear();
    }

    loadStage(stageId, saveState) {
      const stCfg = CFG.stages.find((s) => s.id === stageId);
      if (!stCfg) return false;
      this.saveState = saveState || this.saveState || STORAGE.load().state;
      this.clearArena();

      this.stageCfg = stCfg;
      this.phase = "idle";
      this.isDragging = false;
      this.turnIndex = 0;
      this.turnCount = 0;
      this.ssArmed = false;
      this.comboCount = 0;
      this.feverActive = false;
      this.hitStopUntil = 0;
      this.battleCoinsEarned = 0;
      this.enemyAttacksTriggered = 0;
      this.gimmicksTriggered = 0;
      this.partyMaxHp = STORAGE.getTotalPartyHp(this.saveState);
      this.partyHp = this.partyMaxHp;

      const bgKey = `arena_${stCfg.arenaKey}`;
      if (this.textures.exists(bgKey)) {
        this.arenaBgImg.setTexture(bgKey);
        this.arenaBgImg.setDisplaySize(CFG.viewport.width, CFG.viewport.height);
        this.arenaOverscanImg.setTexture(bgKey);
        this.arenaOverscanImg.setDisplaySize(CFG.viewport.width * 2.2, CFG.viewport.height * 2.8);
      }

      // 앵그리버드 × 브롤스타즈 맵 기믹 (쿠키 벽돌 / 사탕 TNT / 무지개 범퍼)
      (stCfg.gimmicks || []).forEach((gDef, idx) => this.spawnGimmick(gDef, idx));

      CFG.heroes.forEach((hCfg, idx) => this.spawnHeroDisc(hCfg, idx));
      stCfg.enemies.forEach((eDef, idx) => this.spawnEnemyToken(eDef, idx));

      this.highlightActiveHero();
      this.emitHudUpdate();
      return true;
    }

    refreshHeroVisuals(saveState) {
      this.saveState = saveState;
      const ratio = this.partyHp / Math.max(1, this.partyMaxHp);
      this.partyMaxHp = STORAGE.getTotalPartyHp(this.saveState);
      this.partyHp = Math.min(this.partyMaxHp, Math.max(1, Math.round(this.partyMaxHp * ratio)));
      this.heroes.forEach((h) => {
        h.stats = STORAGE.getHeroStats(this.saveState, h.cfg.id);
        this.redrawHeroOverlay(h);
      });
      this.emitHudUpdate();
    }

    // ===== 앵그리버드식 맵 기믹 생성 (쿠키 벽돌 / 캔디 TNT / 무지개 범퍼) =====
    spawnGimmick(gDef, idx) {
      const cont = this.add.container(gDef.x, gDef.y).setDepth(10);
      const gfx = this.add.graphics();
      cont.add(gfx);

      let radius = 23;
      let label = null;
      if (gDef.type === "cookie_block") {
        radius = 24;
        label = this.add.text(0, 1, "🍪", { fontSize: "20px" }).setOrigin(0.5);
        cont.add(label);
      } else if (gDef.type === "candy_tnt") {
        radius = 24;
        label = this.add.text(0, -2, "💣", { fontSize: "20px" }).setOrigin(0.5);
        const sub = this.add.text(0, 14, "TNT", {
          fontFamily: "Pretendard, sans-serif",
          fontSize: "9px",
          fontStyle: "bold",
          color: "#fef08a",
          stroke: "#7f1d1d",
          strokeThickness: 3,
        }).setOrigin(0.5);
        cont.add(label);
        cont.add(sub);
        this.tweens.add({ targets: cont, scale: 1.07, duration: 540 + idx * 60, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      } else if (gDef.type === "bumper") {
        radius = 22;
        label = this.add.text(0, 0, "🌈", { fontSize: "20px" }).setOrigin(0.5);
        cont.add(label);
        this.tweens.add({ targets: cont, scale: 1.09, duration: 480 + idx * 50, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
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
        label,
      };
      this.redrawGimmick(entry);
      this.gimmicks.push(entry);
    }

    redrawGimmick(g) {
      const gfx = g.gfx;
      gfx.clear();
      const r = g.radius;
      if (g.type === "cookie_block") {
        // 바삭한 초코칩 쿠키 성벽
        gfx.fillStyle(0x78350f, 0.35);
        gfx.fillRoundedRect(-r + 2, -r + 4, r * 2, r * 2, 10);
        gfx.fillStyle(g.hp === 1 ? 0xd97706 : 0xf59e0b, 1);
        gfx.fillRoundedRect(-r, -r, r * 2, r * 2, 10);
        gfx.lineStyle(3, 0xfef3c7, 0.95);
        gfx.strokeRoundedRect(-r, -r, r * 2, r * 2, 10);
        // 금간 표시 (HP 1일 때!)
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
        gfx.lineStyle(2, 0xf472b6, 0.95);
        gfx.strokeCircle(0, 0, r - 4);
      }
    }

    spawnHeroDisc(hCfg, idx) {
      const stats = STORAGE.getHeroStats(this.saveState, hCfg.id);
      const r = hCfg.radius;
      const cont = this.add.container(hCfg.spawnPos.x, hCfg.spawnPos.y).setDepth(12);

      const auraGfx = this.add.graphics();
      cont.add(auraGfx);

      const tokKey = createCircularTokenTexture(this, `hero_raw_${hCfg.id}`, `hero_tok2_${hCfg.id}`, 96, hCfg.ringHex, false);
      let spriteNode = null;
      if (tokKey) {
        spriteNode = this.add.image(0, 0, tokKey);
        spriteNode.setDisplaySize(r * 2.25, r * 2.25);
        cont.add(spriteNode);
      } else {
        spriteNode = this.add.circle(0, 0, r, hCfg.ringHex);
        cont.add(spriteNode);
      }

      const activeRing = this.add.circle(0, 0, r + 7).setStrokeStyle(4, 0xfacc15, 0);
      cont.add(activeRing);

      const badgeTxt = this.add.text(r * 0.72, -r * 0.76, "", {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#059669",
        padding: { x: 4, y: 1 },
      }).setOrigin(0.5);
      cont.add(badgeTxt);

      const nameTag = this.add.text(0, r + 11, hCfg.name, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "10.5px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#0f172a",
        strokeThickness: 3.5,
      }).setOrigin(0.5);
      cont.add(nameTag);

      const entry = {
        idx,
        id: hCfg.id,
        cfg: hCfg,
        stats,
        x: hCfg.spawnPos.x,
        y: hCfg.spawnPos.y,
        vx: 0,
        vy: 0,
        container: cont,
        spriteNode,
        auraGfx,
        activeRing,
        badgeTxt,
        radius: r,
        sp: 55,
        isUsingSS: false,
        bumpedThisTurn: false,
      };
      this.redrawHeroOverlay(entry);
      this.heroes.push(entry);
    }

    redrawHeroOverlay(h) {
      const { auraGfx, badgeTxt, radius, stats } = h;
      auraGfx.clear();
      if (stats.auraHex) {
        auraGfx.fillStyle(stats.auraHex, 0.28);
        auraGfx.fillCircle(0, 0, radius + 9);
        auraGfx.lineStyle(3, stats.auraHex, 0.95);
        auraGfx.strokeCircle(0, 0, radius + 4);
      }
      const crown = stats.isLegend ? "👑" : stats.isSuperEvo ? "⭐" : "";
      if (stats.level > 1 || crown) {
        badgeTxt.setText(`${crown}Lv.${stats.level}`);
        badgeTxt.setVisible(true);
      } else {
        badgeTxt.setVisible(false);
      }
    }

    spawnEnemyToken(eDef, idx) {
      const r = eDef.radius;
      const isBoss = eDef.type === "boss";
      const elCfg = CFG.elements[eDef.element] || CFG.elements.grass;
      const cont = this.add.container(eDef.x, eDef.y).setDepth(11);

      const glow = this.add.circle(0, 0, r + (isBoss ? 9 : 4), isBoss ? 0xfacc15 : elCfg.hex, isBoss ? 0.28 : 0.16);
      cont.add(glow);

      const tokKey = createCircularTokenTexture(
        this,
        `vil_raw_${eDef.art}`,
        `vil_tok_${eDef.art}_${isBoss ? "b" : "m"}`,
        isBoss ? 140 : 96,
        isBoss ? 0xf59e0b : elCfg.hex,
        isBoss
      );
      if (tokKey) {
        const img = this.add.image(0, 0, tokKey);
        img.setDisplaySize(r * 2.25, r * 2.25);
        cont.add(img);
      } else {
        cont.add(this.add.circle(0, 0, r, elCfg.hex));
      }

      // 보스 반짝 ⭐ 약점 (직격 1.75배!)
      let weakMarker = null;
      const weakAngle = Math.PI * 0.5;
      if (isBoss) {
        weakMarker = this.add.text(Math.cos(weakAngle) * (r + 3), Math.sin(weakAngle) * (r + 3), "⭐", {
          fontSize: "20px",
        }).setOrigin(0.5);
        cont.add(weakMarker);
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
      const nameTxt = this.add.text(0, -r - 22, eDef.name, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: isBoss ? "11.5px" : "10px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#0f172a",
        strokeThickness: 3.5,
      }).setOrigin(0.5);
      cont.add(nameTxt);

      this.tweens.add({
        targets: cont,
        scaleY: 1.05,
        scaleX: 0.96,
        duration: 580 + idx * 80,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      const entry = {
        idx,
        cfg: eDef,
        isBoss,
        x: eDef.x,
        y: eDef.y,
        homeX: eDef.x,
        homeY: eDef.y,
        container: cont,
        hpGfx,
        cdBg,
        cdTxt,
        weakMarker,
        weakAngle,
        radius: r,
        maxHp: eDef.hp,
        hp: eDef.hp,
        cd: initCd,
        dead: false,
        lastHitAt: 0,
      };
      this.redrawEnemyHp(entry);
      this.enemies.push(entry);
    }

    refreshEnemyCdBadge(e) {
      if (!e.cdBg || !e.cdTxt) return;
      const danger = e.cd <= 1;
      e.cdBg.setFillStyle(danger ? 0xef4444 : 0xffffff, 0.98);
      e.cdBg.setStrokeStyle(2.5, danger ? 0xfef08a : 0xf97316);
      e.cdTxt.setText(danger ? "!" : `${e.cd}`);
      e.cdTxt.setColor(danger ? "#ffffff" : "#ea580c");
    }

    redrawEnemyHp(e) {
      const { hpGfx, hp, maxHp, radius, isBoss } = e;
      hpGfx.clear();
      const w = isBoss ? 86 : 54;
      const h = isBoss ? 9 : 7;
      const y = -radius - 13;
      const ratio = Math.max(0, Math.min(1, hp / maxHp));
      hpGfx.fillStyle(0x0f172a, 0.82);
      hpGfx.fillRoundedRect(-w * 0.5, y, w, h, 4);
      if (ratio > 0) {
        hpGfx.fillStyle(isBoss ? 0xf97316 : 0xf43f5e, 1);
        hpGfx.fillRoundedRect(-w * 0.5 + 1, y + 1, Math.max(3, (w - 2) * ratio), h - 2, 3);
      }
      hpGfx.lineStyle(1.4, 0xffffff, 0.9);
      hpGfx.strokeRoundedRect(-w * 0.5, y, w, h, 4);
    }

    getNearestHero(x, y) {
      let best = this.heroes[0] || null;
      let bestD = Infinity;
      for (const h of this.heroes) {
        const d = Math.hypot(h.x - x, h.y - y);
        if (d < bestD) { bestD = d; best = h; }
      }
      return best;
    }

    // ===== 브롤스타즈식 빨간 예고 장판 (다음 턴 공격할 악당을 한눈에!) =====
    drawEnemyTelegraphs(timeNow) {
      const g = this.telegraphGfx;
      g.clear();
      if (this.phase === "won" || this.phase === "lost") return;
      const pulse = 0.45 + 0.35 * Math.sin((timeNow || 0) * 0.01);

      for (const e of this.enemies) {
        if (e.dead || e.cd > 1) continue;
        // 악당 발밑 빨간 위험 링!
        g.lineStyle(3.5, 0xef4444, pulse + 0.15);
        g.strokeCircle(e.x, e.y, e.radius + 11 + pulse * 4);

        const kind = e.cfg.attackKind || "spit";
        if (kind === "slam") {
          // 푸딩 도넛 대왕: 깔끔한 점프 충격파 예고 원 (아레나 안쪽 유지!)
          g.fillStyle(0xef4444, 0.1 + pulse * 0.06);
          g.fillCircle(e.x, e.y, 118);
          g.lineStyle(2.5, 0xef4444, pulse);
          g.strokeCircle(e.x, e.y, 118);
        } else if (kind === "beam") {
          // 딸기 케이크 로봇: X자 크림 레이저 예고선!
          const len = 340;
          [Math.PI * 0.25, Math.PI * 0.75].forEach((ang) => {
            const dx = Math.cos(ang) * len;
            const dy = Math.sin(ang) * len;
            g.lineStyle(14, 0xef4444, 0.14 + pulse * 0.1);
            g.beginPath();
            g.moveTo(e.x - dx, e.y - dy);
            g.lineTo(e.x + dx, e.y + dy);
            g.strokePath();
          });
        } else {
          // 말랑 젤리: 가장 가까운 꼬룡이에게 젤리 탄환 조준선!
          const target = this.getNearestHero(e.x, e.y);
          if (target) {
            g.lineStyle(2.5, 0xef4444, 0.55 + pulse * 0.25);
            const steps = 10;
            for (let i = 1; i < steps; i += 2) {
              const t0 = i / steps;
              const t1 = Math.min(1, (i + 1) / steps);
              g.beginPath();
              g.moveTo(e.x + (target.x - e.x) * t0, e.y + (target.y - e.y) * t0);
              g.lineTo(e.x + (target.x - e.x) * t1, e.y + (target.y - e.y) * t1);
              g.strokePath();
            }
            g.lineStyle(2.5, 0xef4444, pulse + 0.15);
            g.strokeCircle(target.x, target.y, target.radius + 9);
          }
        }
      }
    }

    getActiveHero() {
      return this.heroes[this.turnIndex % this.heroes.length] || null;
    }

    highlightActiveHero() {
      const act = this.getActiveHero();
      this.heroes.forEach((h) => {
        const isAct = act && h.id === act.id && this.phase !== "enemy_turn";
        h.activeRing.setStrokeStyle(4, this.ssArmed && isAct ? 0xf97316 : 0xfacc15, isAct ? 1 : 0);
        h.container.setDepth(isAct ? 15 : 12);
      });
    }

    toggleStrikeShot() {
      if (this.phase !== "idle") return false;
      const act = this.getActiveHero();
      if (!act || act.sp < 100) return false;
      this.ssArmed = !this.ssArmed;
      this.highlightActiveHero();
      if (this.ssArmed) {
        SFX.enchantSuccess(8);
        this.spawnFloatingText(act.x, act.y - 34, act.cfg.ssName, "#facc15", 17);
      }
      this.emitHudUpdate();
      return this.ssArmed;
    }

    onPointerDown(pointer) {
      SFX.unlock();
      if (typeof window.dismissStoryBanner === "function") window.dismissStoryBanner();
      if (this.phase !== "idle") return;
      this.isDragging = true;
      this.phase = "aiming";
      this.dragStart = { x: pointer.worldX, y: pointer.worldY };
      this.dragCur = { x: pointer.worldX, y: pointer.worldY };
    }

    onPointerMove(pointer) {
      if (!this.isDragging || this.phase !== "aiming") return;
      this.dragCur = { x: pointer.worldX, y: pointer.worldY };
      this.drawBilliardAim();
    }

    onPointerUp() {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.aimGfx.clear();
      const act = this.getActiveHero();
      if (act && act.container) act.container.setScale(1, 1);
      if (this.phase !== "aiming") return;

      const dx = this.dragCur.x - this.dragStart.x;
      const dy = this.dragCur.y - this.dragStart.y;
      if (Math.hypot(dx, dy) < CFG.physics.minPullToFire) {
        this.phase = "idle";
        return;
      }
      this.launchActiveHero(dx, dy);
    }

    drawBilliardAim() {
      const g = this.aimGfx;
      g.clear();
      const act = this.getActiveHero();
      if (!act) return;
      const dx = this.dragCur.x - this.dragStart.x;
      const dy = this.dragCur.y - this.dragStart.y;
      const dist = Math.hypot(dx, dy);
      if (dist < CFG.physics.minPullToFire) {
        if (act.container) act.container.setScale(1, 1);
        return;
      }

      const powerRatio = Math.min(1, dist / CFG.physics.maxPullRadius);
      // 앵그리버드 × 브롤스타즈 쫀득한 Squash & Stretch (당길수록 찌그러짐!)
      if (act.container) {
        act.container.setScale(1 + powerRatio * 0.22, 1 - powerRatio * 0.16);
      }

      let vx = -dx / dist;
      let vy = -dy / dist;
      let x = act.x;
      let y = act.y;
      const ar = CFG.viewport.arena;
      const r = act.radius;

      // 뒤쪽 당김 고무줄 화살표
      g.lineStyle(4.5, 0xfacc15, 0.8);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (dx / dist) * Math.min(dist, 72), y + (dy / dist) * Math.min(dist, 72));
      g.strokePath();

      // 전방 반사 궤적 점선!
      const totalSteps = Math.round(14 + powerRatio * 15);
      const stepDist = 18;
      const col = this.ssArmed ? 0xf97316 : act.cfg.ringHex;
      for (let i = 1; i <= totalSteps; i += 1) {
        x += vx * stepDist;
        y += vy * stepDist;
        if (x < ar.left + r) { x = ar.left + r; vx = Math.abs(vx); }
        if (x > ar.right - r) { x = ar.right - r; vx = -Math.abs(vx); }
        if (y < ar.top + r) { y = ar.top + r; vy = Math.abs(vy); }
        if (y > ar.bottom - r) { y = ar.bottom - r; vy = -Math.abs(vy); }

        const alpha = Math.max(0.24, 0.96 - (i / totalSteps) * 0.7);
        const rad = Math.max(3.4, 6.6 - i * 0.14);
        g.fillStyle(col, alpha);
        g.fillCircle(x, y, rad);
        g.lineStyle(1.6, 0xffffff, alpha * 0.9);
        g.strokeCircle(x, y, rad);
      }
    }

    launchActiveHero(pullDx, pullDy) {
      if (this.phase !== "idle" && this.phase !== "aiming") return false;
      const act = this.getActiveHero();
      if (!act) return false;

      const dist = Math.hypot(pullDx, pullDy);
      if (dist < 4) return false;
      const clamped = Math.min(dist, CFG.physics.maxPullRadius);
      const usingSS = this.ssArmed && act.sp >= 100;
      const speed = Math.min(
        CFG.physics.maxLaunchSpeed * (usingSS ? 1.24 : 1.0),
        clamped * CFG.physics.launchSpeedScale * (usingSS ? 1.22 : 1.0)
      );

      this.phase = "striking";
      this.isDragging = false;
      this.comboCount = 0;
      this.feverActive = false;
      this.trailPoints = [];
      this.strikeStartAt = this.time.now;
      this.heroes.forEach((h) => { h.bumpedThisTurn = false; });

      act.isUsingSS = usingSS;
      act.vx = (-pullDx / dist) * speed;
      act.vy = (-pullDy / dist) * speed;
      if (act.container) act.container.setScale(1, 1);

      if (usingSS) {
        act.sp = 0;
        this.ssArmed = false;
        this.spawnRingWave(act.x, act.y, 138, 0xfacc15);
        this.spawnFloatingText(act.x, act.y - 36, act.cfg.ssName, "#fef08a", 19);
        this.cameras.main.shake(170, 0.01);
      }

      SFX.launch(usingSS);
      this.emitHudUpdate();
      return true;
    }

    checkFeverTrigger(x, y) {
      if (!this.feverActive && this.comboCount >= CFG.physics.feverThreshold) {
        this.feverActive = true;
        SFX.feverStart();
        this.spawnRingWave(x, y, 130, 0xfacc15);
      }
    }

    // ===== 💣 캔디 TNT 연쇄 폭발 (앵그리버드 핵심 쾌감!) =====
    explodeTnt(g) {
      if (g.broken) return;
      g.broken = true;
      this.gimmicksTriggered += 1;
      SFX.tntBoom();
      this.hitStopUntil = this.time.now + 55;
      this.cameras.main.shake(220, 0.014);
      this.spawnRingWave(g.x, g.y, CFG.physics.tntRadius, 0xf97316);
      this.spawnRingWave(g.x, g.y, CFG.physics.tntRadius * 0.65, 0xfef08a);
      this.spawnParticles(g.x, g.y, 0xf97316, 26);
      this.spawnParticles(g.x, g.y, 0xfacc15, 18);
      this.spawnFloatingText(g.x, g.y - 24, "💥 캔디 쾅!!", "#fef08a", 22);

      if (g.container && g.container.active) g.container.destroy();

      const act = this.getActiveHero();
      const baseBlast = act ? Math.round(act.stats.atk * 2.15) : 185;

      // 반경 내 모든 적 광역 피해 + 넉백!
      this.enemies.forEach((e) => {
        if (e.dead) return;
        const d = Math.hypot(e.x - g.x, e.y - g.y);
        if (d <= CFG.physics.tntRadius + e.radius) {
          this.comboCount += 1;
          this.checkFeverTrigger(e.x, e.y);
          this.knockbackEnemy(e, e.x - g.x, e.y - g.y, 16);
          this.damageEnemy(e, baseBlast, true, `💥쾅! ${baseBlast}`, "#fde047");
        }
      });

      // 반경 내 쿠키 벽돌 파괴 + 다른 TNT 연쇄 폭발!!
      this.gimmicks.forEach((other) => {
        if (other.broken || other === g) return;
        const d = Math.hypot(other.x - g.x, other.y - g.y);
        if (d <= CFG.physics.tntRadius + other.radius) {
          if (other.type === "candy_tnt") {
            this.time.delayedCall(90, () => this.explodeTnt(other));
          } else if (other.type === "cookie_block") {
            this.hitCookieBlock(other, 2);
          }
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
        const coin = 14;
        this.battleCoinsEarned += coin;
        this.spawnParticles(g.x, g.y, 0xd97706, 18);
        this.spawnParticles(g.x, g.y, 0xfef3c7, 10);
        this.spawnFloatingText(g.x, g.y - 18, `🍪 와장창! +${coin}💰`, "#fde047", 15);
        if (g.container && g.container.active) g.container.destroy();
        this.emitHudUpdate();
      } else {
        SFX.cookieCrack();
        this.redrawGimmick(g);
        this.spawnParticles(g.x, g.y, 0xd97706, 8);
        this.spawnFloatingText(g.x, g.y - 16, "🍪 바삭!", "#fef3c7", 13);
        this.tweens.add({ targets: g.container, scaleX: 1.2, scaleY: 0.82, duration: 80, yoyo: true });
      }
    }

    knockbackEnemy(e, dx, dy, mag = 12) {
      if (!e.container || !e.container.active || e.dead) return;
      const d = Math.max(1, Math.hypot(dx, dy));
      const ox = (dx / d) * mag;
      const oy = (dy / d) * mag;
      this.tweens.add({
        targets: e.container,
        x: e.homeX + ox,
        y: e.homeY + oy,
        duration: 75,
        yoyo: true,
        ease: "Quad.easeOut",
        onComplete: () => {
          if (e.container && e.container.active && !e.dead) {
            e.container.setPosition(e.homeX, e.homeY);
          }
        },
      });
    }

    // ===== 순수 결정론적 2D 원형 탄성 물리 (100% 멈춤 없음!) =====
    stepHeroPhysics(act, dtScale) {
      const ar = CFG.viewport.arena;
      const subSteps = 4;
      const step = dtScale / subSteps;
      const r = act.radius;
      const now = this.time.now;

      for (let s = 0; s < subSteps; s += 1) {
        act.x += act.vx * step;
        act.y += act.vy * step;

        // 1) 사방 벽 탄성 반사
        let wallHit = false;
        if (act.x < ar.left + r) { act.x = ar.left + r; act.vx = Math.abs(act.vx) * 0.96; wallHit = true; }
        else if (act.x > ar.right - r) { act.x = ar.right - r; act.vx = -Math.abs(act.vx) * 0.96; wallHit = true; }
        if (act.y < ar.top + r) { act.y = ar.top + r; act.vy = Math.abs(act.vy) * 0.96; wallHit = true; }
        else if (act.y > ar.bottom - r) { act.y = ar.bottom - r; act.vy = -Math.abs(act.vy) * 0.96; wallHit = true; }
        if (wallHit) {
          SFX.wallBounce();
          this.spawnParticles(act.x, act.y, 0xfacc15, 5);
        }

        // 2) 맵 기믹 충돌 (🍪 쿠키 벽돌 / 💣 캔디 TNT / 🌈 무지개 범퍼!)
        for (const g of this.gimmicks) {
          if (g.broken) continue;
          const dx = act.x - g.x;
          const dy = act.y - g.y;
          const dist = Math.hypot(dx, dy);
          const minDist = r + g.radius;
          if (dist < minDist) {
            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : 1;
            const overlap = minDist - dist + 0.6;
            act.x += nx * overlap;
            act.y += ny * overlap;

            const dot = act.vx * nx + act.vy * ny;
            if (g.type === "candy_tnt") {
              if (dot < 0) { act.vx -= 1.8 * dot * nx; act.vy -= 1.8 * dot * ny; }
              this.explodeTnt(g);
            } else if (g.type === "cookie_block") {
              if (dot < 0) { act.vx = (act.vx - 2 * dot * nx) * 0.94; act.vy = (act.vy - 2 * dot * ny) * 0.94; }
              if (now - g.lastHitAt > 110) {
                g.lastHitAt = now;
                this.hitCookieBlock(g, 1);
              }
            } else if (g.type === "bumper") {
              const curSpd = Math.hypot(act.vx, act.vy);
              const newSpd = Math.min(CFG.physics.maxLaunchSpeed * 1.35, Math.max(12, curSpd * CFG.physics.bumperBoost));
              act.vx = nx * newSpd;
              act.vy = ny * newSpd;
              if (now - g.lastHitAt > 120) {
                g.lastHitAt = now;
                this.gimmicksTriggered += 1;
                this.comboCount += 1;
                this.checkFeverTrigger(g.x, g.y);
                SFX.bumperBoing();
                this.spawnRingWave(g.x, g.y, 70, 0x38bdf8);
                this.spawnFloatingText(g.x, g.y - 20, "🌈 초가속 뿅!!", "#38bdf8", 15);
                this.tweens.add({ targets: g.container, scale: 1.42, duration: 90, yoyo: true });
                this.emitHudUpdate();
              }
            }
          }
        }

        // 3) 적/보스 원형 탄성 충돌 + 타격 + 넉백!
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dx = act.x - e.x;
          const dy = act.y - e.y;
          const dist = Math.hypot(dx, dy);
          const minDist = r + e.radius;
          if (dist < minDist) {
            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : 1;
            const overlap = minDist - dist + 0.5;
            act.x += nx * overlap;
            act.y += ny * overlap;

            const dot = act.vx * nx + act.vy * ny;
            if (dot < 0) {
              act.vx = (act.vx - 2 * dot * nx) * 0.95;
              act.vy = (act.vy - 2 * dot * ny) * 0.95;
            }
            this.knockbackEnemy(e, -nx, -ny, e.isBoss ? 9 : 14);
            this.applyDirectHeroHit(act, e);
          }
        }

        // 4) 아군 꼬룡이 부딪힘 -> 우정 합동기 폭발!!
        for (const ally of this.heroes) {
          if (ally.id === act.id) continue;
          const dx = act.x - ally.x;
          const dy = act.y - ally.y;
          const dist = Math.hypot(dx, dy);
          const minDist = r + ally.radius;
          if (dist < minDist) {
            const nx = dist > 0.001 ? dx / dist : 1;
            const ny = dist > 0.001 ? dy / dist : 0;
            const overlap = minDist - dist + 0.5;
            act.x += nx * overlap;
            act.y += ny * overlap;

            const dot = act.vx * nx + act.vy * ny;
            if (dot < 0) {
              act.vx = (act.vx - 1.85 * dot * nx) * 0.98;
              act.vy = (act.vy - 1.85 * dot * ny) * 0.98;
            }
            if (!ally.bumpedThisTurn) {
              ally.bumpedThisTurn = true;
              this.triggerFriendshipCombo(ally, act.isUsingSS ? 1.45 : 1.0);
            }
          }
        }
      }

      const damp = Math.pow(CFG.physics.dampingPerFrame, dtScale);
      act.vx *= damp;
      act.vy *= damp;

      act.x = Phaser.Math.Clamp(act.x, ar.left + r, ar.right - r);
      act.y = Phaser.Math.Clamp(act.y, ar.top + r, ar.bottom - r);

      // 속도 비례 Squash & Stretch (살아 움직이는 탄력!)
      const spd = Math.hypot(act.vx, act.vy);
      if (act.container) {
        const stretch = Math.min(0.22, spd * 0.011);
        act.container.setScale(1 + stretch, 1 - stretch * 0.65);
      }
    }

    applyDirectHeroHit(act, enemy) {
      const now = this.time.now;
      if (now - enemy.lastHitAt < 95) return;
      enemy.lastHitAt = now;

      this.comboCount += 1;
      this.checkFeverTrigger(enemy.x, enemy.y);
      act.sp = Math.min(100, act.sp + Math.round(16 * (act.stats.spGainMult || 1)));

      const { mult: elMult } = STORAGE.getElementMultiplier(act.cfg.element, enemy.cfg.element);
      const ssMult = act.isUsingSS ? 1.9 : 1.0;
      const feverMult = this.feverActive ? (CFG.physics.feverMult + (act.stats.feverBonus || 0)) : 1.0;
      const comboBonus = 1 + (this.comboCount - 1) * CFG.physics.comboDmgStep;

      let isWeak = false;
      if (enemy.isBoss) {
        const wx = enemy.x + Math.cos(enemy.weakAngle) * enemy.radius;
        const wy = enemy.y + Math.sin(enemy.weakAngle) * enemy.radius;
        if (Math.hypot(act.x - wx, act.y - wy) <= act.radius + 32) isWeak = true;
      }
      const weakMult = isWeak ? CFG.physics.weakpointMult : 1.0;
      const bossMult = enemy.isBoss ? act.stats.bossBonusMult : 1.0;

      const dmg = Math.max(20, Math.round(act.stats.atk * elMult * ssMult * feverMult * comboBonus * weakMult * bossMult));
      const label = isWeak ? `⭐ ${dmg}` : `${dmg}`;
      const col = isWeak ? "#fde047" : "#ffffff";

      if (isWeak || act.isUsingSS) {
        this.hitStopUntil = now + 45; // 쫀득한 45ms 히트스톱!
      }
      this.damageEnemy(enemy, dmg, isWeak || act.isUsingSS, label, col);
    }

    triggerFriendshipCombo(ally, ssBoost) {
      SFX.friendshipCombo(ally.cfg.comboId);
      const ax = ally.x;
      const ay = ally.y;
      const st = ally.stats;
      const feverMult = this.feverActive ? CFG.physics.feverMult : 1.0;
      const baseDmg = st.atk * 0.9 * st.comboMult * ssBoost * feverMult;

      this.spawnRingWave(ax, ay, 88, ally.cfg.ringHex);
      this.spawnFloatingText(ax, ay - 30, ally.cfg.comboName, "#fef08a", 16);
      this.cameras.main.shake(110, 0.006);
      this.tweens.add({ targets: ally.container, scale: 1.28, duration: 95, yoyo: true });

      if (ally.cfg.comboId === "cross_laser") {
        const angles = st.isSuperEvo
          ? [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]
          : [0, Math.PI * 0.5];
        angles.forEach((ang) => {
          this.beams.push({ x: ax, y: ay, angle: ang, color: 0xf97316, life: 1, width: st.isSuperEvo ? 24 : 18 });
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);
          this.enemies.forEach((e) => {
            if (e.dead) return;
            const perp = Math.abs((e.x - ax) * (-sin) + (e.y - ay) * cos);
            if (perp <= e.radius + 22) {
              this.comboCount += 1;
              this.checkFeverTrigger(e.x, e.y);
              const { mult } = STORAGE.getElementMultiplier(ally.cfg.element, e.cfg.element);
              const d = Math.round(baseDmg * 1.15 * mult);
              this.damageEnemy(e, d, false, `🔥${d}`, "#fb923c");
            }
          });
        });
      } else if (ally.cfg.comboId === "homing_orbs") {
        const count = st.isSuperEvo ? 8 : 5;
        const alive = this.enemies.filter((e) => !e.dead);
        for (let i = 0; i < count; i += 1) {
          const target = alive.length ? alive[i % alive.length] : null;
          const ang = (Math.PI * 2 * i) / count;
          const gfx = this.add.circle(ax, ay, 8, 0x38bdf8, 0.95).setStrokeStyle(2.5, 0xffffff).setDepth(18);
          this.subProjectiles.push({
            kind: "homing", gfx, x: ax, y: ay,
            vx: Math.cos(ang) * 7, vy: Math.sin(ang) * 7,
            target, dmg: Math.round(baseDmg * 0.44), element: ally.cfg.element, life: 105,
          });
        }
      } else if (ally.cfg.comboId === "quake_ring") {
        const rad = st.isSuperEvo ? 305 : 225;
        this.spawnRingWave(ax, ay, rad, 0x22c55e);
        this.spawnParticles(ax, ay, 0x4ade80, 20);
        this.enemies.forEach((e) => {
          if (e.dead) return;
          if (Math.hypot(e.x - ax, e.y - ay) <= rad + e.radius) {
            this.comboCount += 1;
            this.checkFeverTrigger(e.x, e.y);
            const { mult } = STORAGE.getElementMultiplier(ally.cfg.element, e.cfg.element);
            const d = Math.round(baseDmg * 1.22 * mult);
            this.damageEnemy(e, d, false, `🌿${d}`, "#86efac");
          }
        });
      } else if (ally.cfg.comboId === "donut_burst") {
        const count = st.isSuperEvo ? 12 : 8;
        for (let i = 0; i < count; i += 1) {
          const ang = (Math.PI * 2 * i) / count;
          const gfx = this.add.circle(ax, ay, 9, 0xf472b6, 0.95).setStrokeStyle(2.5, 0xfef08a).setDepth(18);
          this.subProjectiles.push({
            kind: "linear", gfx, x: ax, y: ay,
            vx: Math.cos(ang) * 11, vy: Math.sin(ang) * 11,
            dmg: Math.round(baseDmg * 0.65), element: ally.cfg.element, life: 72,
          });
        }
      }
      this.emitHudUpdate();
    }

    damageEnemy(enemy, dmg, isBig, label, color) {
      if (enemy.dead) return;
      enemy.hp = Math.max(0, enemy.hp - dmg);
      this.redrawEnemyHp(enemy);

      SFX.hitEnemy(this.comboCount, isBig, isBig);
      this.spawnParticles(enemy.x, enemy.y, isBig ? 0xfacc15 : 0xf472b6, isBig ? 14 : 7);
      const nowPop = this.time.now;
      if (isBig || !enemy.lastPopupAt || nowPop - enemy.lastPopupAt >= 150) {
        enemy.lastPopupAt = nowPop;
        this.spawnFloatingText(enemy.x + (Math.random() - 0.5) * 18, enemy.y - 24, label, color, isBig ? 18 : 14);
      }
      if (isBig) this.cameras.main.shake(120, 0.007);

      const cont = enemy.container;
      this.tweens.add({ targets: cont, scaleX: 1.26, scaleY: 0.76, duration: 80, yoyo: true });

      if (enemy.hp <= 0) {
        enemy.dead = true;
        SFX.enemyKill();
        const tb = STORAGE.getTreasureBonuses(this.saveState);
        const coin = Math.round((enemy.isBoss ? 52 : 20) * (1 + tb.coins));
        this.battleCoinsEarned += coin;
        this.spawnFloatingText(enemy.x, enemy.y - 8, `+${coin}💰`, "#facc15", 15);
        this.spawnRingWave(enemy.x, enemy.y, enemy.isBoss ? 128 : 74, 0xfacc15);
        this.spawnParticles(enemy.x, enemy.y, 0xfacc15, enemy.isBoss ? 26 : 15);

        this.tweens.add({
          targets: cont,
          scale: 1.5,
          alpha: 0,
          duration: 280,
          onComplete: () => { if (cont && cont.active) cont.destroy(); },
        });

        if (this.enemies.every((e) => e.dead)) {
          this.triggerVictory();
        }
      }
      this.emitHudUpdate();
    }

    // ===== 플레이어 턴 종료 -> 진짜 눈에 보이는 [⚡ 악당 반격!] 페이즈 실행! =====
    finishPlayerStrike() {
      if (this.phase !== "striking") return;
      const act = this.getActiveHero();
      if (act) {
        act.vx = 0;
        act.vy = 0;
        act.isUsingSS = false;
        if (act.container) act.container.setScale(1, 1);
      }
      this.trailPoints = [];
      this.trailGfx.clear();

      if (this.enemies.every((e) => e.dead)) return;

      this.turnCount += 1;
      const attackers = [];

      this.enemies.forEach((e) => {
        if (e.dead) return;
        e.cd -= 1;
        if (e.isBoss) {
          e.weakAngle += Math.PI * 0.5;
          if (e.weakMarker) {
            e.weakMarker.setPosition(Math.cos(e.weakAngle) * (e.radius + 3), Math.sin(e.weakAngle) * (e.radius + 3));
          }
        }
        if (e.cd <= 0) {
          e.cd = e.cfg.cd;
          attackers.push(e);
        }
        this.refreshEnemyCdBadge(e);
      });

      if (attackers.length > 0) {
        this.runEnemyCounterTurn(attackers);
      } else {
        this.advanceToNextHeroTurn();
      }
    }

    // ===== ⚡ 브롤스타즈식 박진감 악당 반격 연출 (젤리 발사 / 도넛 대왕 점프 쿵! / 케이크 크림 빔!) =====
    runEnemyCounterTurn(attackers) {
      this.phase = "enemy_turn";
      this.enemyTurnStartAt = this.time.now;
      this.enemyAttacksTriggered += attackers.length;
      this.highlightActiveHero();
      this.emitHudUpdate();

      SFX.enemyWarn();
      this.spawnFloatingText(480, 128, "⚡ 악당 반격!!", "#fda4af", 22);

      attackers.forEach((e, idx) => {
        const delay = 140 + idx * 170;
        this.time.delayedCall(delay, () => {
          if (this.phase !== "enemy_turn" || e.dead) return;
          const kind = e.cfg.attackKind || "spit";
          const target = this.getNearestHero(e.x, e.y);

          if (kind === "slam") {
            // 푸딩 도넛 대왕: 하늘로 붕~ 점프했다가 쿵! 충격파!
            this.tweens.add({
              targets: e.container,
              y: e.homeY - 38,
              scaleX: 1.25,
              scaleY: 1.25,
              duration: 180,
              ease: "Quad.easeOut",
              yoyo: true,
              onYoyo: () => {
                if (this.phase !== "enemy_turn" || e.dead) return;
                SFX.enemyAttack();
                this.spawnRingWave(e.x, e.y, 185, 0xef4444);
                this.spawnParticles(e.x, e.y, 0xf97316, 18);
                this.spawnFloatingText(e.x, e.y - 36, "🍩 도넛 쿵!!", "#fda4af", 17);
                this.applyEnemyDamageToParty(e.cfg.atk, target);
              },
            });
          } else if (kind === "beam") {
            // 딸기 케이크 로봇: X자 휘핑크림 빔 발사!
            SFX.enemyAttack();
            this.tweens.add({ targets: e.container, scale: 1.22, duration: 110, yoyo: true });
            [Math.PI * 0.25, Math.PI * 0.75].forEach((ang) => {
              this.beams.push({ x: e.x, y: e.y, angle: ang, color: 0xf43f5e, life: 1, width: 20 });
            });
            this.spawnFloatingText(e.x, e.y - 38, "🎂 크림 빔!!", "#fda4af", 17);
            this.applyEnemyDamageToParty(e.cfg.atk, target);
          } else {
            // 말랑 젤리: 앞으로 휙 돌진하며 보라색 젤리 탄환 퉤! 발사!
            if (target) {
              const dx = target.x - e.x;
              const dy = target.y - e.y;
              const d = Math.max(1, Math.hypot(dx, dy));
              this.tweens.add({
                targets: e.container,
                x: e.homeX + (dx / d) * 18,
                y: e.homeY + (dy / d) * 18,
                duration: 110,
                yoyo: true,
              });
              const gfx = this.add.circle(e.x, e.y, 11, 0xc026d3, 0.96).setStrokeStyle(3, 0xfef08a).setDepth(20);
              this.enemyProjectiles.push({
                gfx,
                x: e.x,
                y: e.y,
                vx: (dx / d) * 14.5,
                vy: (dy / d) * 14.5,
                target,
                dmg: e.cfg.atk,
                life: 48,
              });
            }
          }
        });
      });

      // 안전 종료 타이머 (모든 반격 연출 후 100% 다음 턴 복귀!)
      const totalWait = Math.min(CFG.physics.maxEnemyTurnMs - 200, 760 + attackers.length * 165);
      this.enemyTurnTimer = this.time.delayedCall(totalWait, () => {
        this.enemyTurnTimer = null;
        if (this.phase === "enemy_turn") {
          this.advanceToNextHeroTurn();
        }
      });
    }

    applyEnemyDamageToParty(dmg, targetHero) {
      if (this.phase === "won" || this.phase === "lost") return;
      SFX.enemyAttack();
      this.partyHp = Math.max(0, this.partyHp - dmg);
      this.cameras.main.shake(150, 0.009);

      if (targetHero && targetHero.container && targetHero.container.active) {
        this.spawnParticles(targetHero.x, targetHero.y, 0xef4444, 10);
        this.spawnFloatingText(targetHero.x, targetHero.y - 30, `-${dmg}`, "#fca5a5", 17);
        this.tweens.add({ targets: targetHero.container, scaleX: 1.24, scaleY: 0.78, duration: 90, yoyo: true });
      }

      this.emitHudUpdate();
      if (this.partyHp <= 0) {
        if (this.enemyTurnTimer) { this.enemyTurnTimer.remove(false); this.enemyTurnTimer = null; }
        this.triggerDefeat();
      }
    }

    advanceToNextHeroTurn() {
      if (this.phase === "won" || this.phase === "lost") return;
      if (this.partyHp <= 0) {
        this.triggerDefeat();
        return;
      }

      if (this.turnCount % 2 === 0 && this.hearts.length < 2) {
        this.spawnHeartOrb();
      }

      this.turnIndex = (this.turnIndex + 1) % this.heroes.length;
      const nextAct = this.getActiveHero();
      if (nextAct) {
        nextAct.sp = Math.min(100, nextAct.sp + Math.round(22 * (nextAct.stats.spGainMult || 1)));
      }
      this.phase = "idle";
      this.highlightActiveHero();
      this.emitHudUpdate();
    }

    spawnHeartOrb() {
      const ar = CFG.viewport.arena;
      const hx = ar.left + 90 + Math.random() * (ar.right - ar.left - 180);
      const hy = ar.top + 80 + Math.random() * (ar.bottom - ar.top - 160);
      const cont = this.add.container(hx, hy).setDepth(10);
      cont.add(this.add.circle(0, 0, 16, 0xf43f5e, 0.25).setStrokeStyle(2.5, 0xffffff));
      cont.add(this.add.text(0, 0, "🍓", { fontSize: "18px" }).setOrigin(0.5));
      this.tweens.add({ targets: cont, scale: 1.16, duration: 520, yoyo: true, repeat: -1 });
      this.hearts.push({ x: hx, y: hy, container: cont });
    }

    triggerVictory() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "won";
      if (this.enemyTurnTimer) { this.enemyTurnTimer.remove(false); this.enemyTurnTimer = null; }
      this.telegraphGfx.clear();
      SFX.victory("legend");

      const cols = [0xfef08a, 0x34d399, 0x38bdf8, 0xf472b6, 0xc084fc, 0xf97316];
      for (let i = 0; i < 80; i += 1) {
        this.confetti.push({
          x: Math.random() * CFG.viewport.width,
          y: -20 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 2.8,
          vy: 2.2 + Math.random() * 4.0,
          w: 7 + Math.random() * 5,
          h: 5 + Math.random() * 4,
          color: cols[i % cols.length],
        });
      }

      const hpRatio = this.partyHp / Math.max(1, this.partyMaxHp);
      const turnLimit = this.stageCfg.starTurnLimit || 7;
      let earnedStars = 1;
      if (hpRatio >= 0.5) earnedStars = 2;
      if (hpRatio >= 0.5 && this.turnCount <= turnLimit) earnedStars = 3;

      const capStage = this.stageCfg;
      const capCoins = this.battleCoinsEarned;
      const capTurns = this.turnCount;

      this.endDelayTimer = this.time.delayedCall(760, () => {
        this.endDelayTimer = null;
        if (this.phase !== "won") return;
        if (typeof window.onStrikeBattleEnd === "function") {
          window.onStrikeBattleEnd({
            won: true,
            stage: capStage,
            battleCoins: capCoins,
            turnCount: capTurns,
            hpRatio,
            earnedStars,
          });
        }
      });
    }

    triggerDefeat() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "lost";
      this.telegraphGfx.clear();
      SFX.defeat();
      const capStage = this.stageCfg;
      const capCoins = this.battleCoinsEarned;
      this.endDelayTimer = this.time.delayedCall(480, () => {
        this.endDelayTimer = null;
        if (this.phase !== "lost") return;
        if (typeof window.onStrikeBattleEnd === "function") {
          window.onStrikeBattleEnd({ won: false, stage: capStage, battleCoins: capCoins });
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
        y: y - 42,
        alpha: 0,
        duration: 780,
        ease: "Cubic.easeOut",
        onComplete: () => { if (t && t.active) t.destroy(); },
      });
    }

    emitHudUpdate() {
      if (typeof window.onStrikeHudUpdate !== "function" || !this.stageCfg) return;
      const act = this.getActiveHero();
      window.onStrikeHudUpdate({
        stage: this.stageCfg,
        phase: this.phase,
        activeHeroId: act ? act.id : null,
        activeSp: act ? act.sp : 0,
        ssArmed: this.ssArmed,
        comboCount: this.comboCount,
        feverActive: this.feverActive,
        partyHp: this.partyHp,
        partyMaxHp: this.partyMaxHp,
        aliveEnemies: this.enemies.filter((e) => !e.dead).length,
        battleCoinsEarned: this.battleCoinsEarned,
        heroesSp: this.heroes.map((h) => ({ id: h.id, sp: h.sp })),
      });
    }

    update(time, delta) {
      const dtScale = Math.min(2.2, Math.max(0.4, (delta || 16.67) / 16.67));
      const act = this.getActiveHero();

      // 브롤스타즈식 빨간 예고 장판 실시간 갱신!
      this.drawEnemyTelegraphs(time);

      // 악당 반격 안전 타임아웃 가드 (절대 멈춤 0%!)
      if (this.phase === "enemy_turn" && this.time.now - this.enemyTurnStartAt > CFG.physics.maxEnemyTurnMs) {
        this.advanceToNextHeroTurn();
      }

      // 히트스톱 (45ms 딱 멈추는 묵직한 타격감!)
      const inHitStop = this.time.now < this.hitStopUntil;

      if (this.phase === "striking" && act && !inHitStop) {
        this.stepHeroPhysics(act, dtScale);

        const rainbowCols = [0xf97316, 0xfacc15, 0x34d399, 0x38bdf8, 0xc084fc, 0xf472b6];
        const trailCol = this.feverActive
          ? rainbowCols[Math.floor((time || 0) / 40) % rainbowCols.length]
          : (act.isUsingSS ? 0xfacc15 : (act.stats.auraHex || act.cfg.ringHex));
        this.trailPoints.push({ x: act.x, y: act.y, color: trailCol, r: this.feverActive || act.isUsingSS ? 11.5 : 7.5, life: 1 });
        if (this.trailPoints.length > 32) this.trailPoints.shift();

        // 회복 딸기 획득 체크
        for (let i = this.hearts.length - 1; i >= 0; i -= 1) {
          const ht = this.hearts[i];
          if (Math.hypot(act.x - ht.x, act.y - ht.y) <= act.radius + 20) {
            const healAmt = Math.round(this.partyMaxHp * 0.28);
            this.partyHp = Math.min(this.partyMaxHp, this.partyHp + healAmt);
            SFX.heal();
            this.spawnFloatingText(ht.x, ht.y - 16, `🍓 회복 +${healAmt}!`, "#fb7185", 16);
            ht.container.destroy();
            this.hearts.splice(i, 1);
            this.emitHudUpdate();
          }
        }

        const spd = Math.hypot(act.vx, act.vy);
        const elapsed = this.time.now - this.strikeStartAt;
        if ((elapsed > 320 && spd < CFG.physics.stopSpeedThreshold) || elapsed > CFG.physics.maxTurnMs) {
          this.finishPlayerStrike();
        }
      }

      // 영웅 위치 동기화 + 사라짐(NaN/이탈/숨김) 원천 차단 가드!
      const arSafe = CFG.viewport.arena;
      this.heroes.forEach((h) => {
        if (!Number.isFinite(h.x) || !Number.isFinite(h.y)) {
          h.x = h.cfg.spawnPos.x;
          h.y = h.cfg.spawnPos.y;
          h.vx = 0;
          h.vy = 0;
        }
        h.x = Phaser.Math.Clamp(h.x, arSafe.left + h.radius, arSafe.right - h.radius);
        h.y = Phaser.Math.Clamp(h.y, arSafe.top + h.radius, arSafe.bottom - h.radius);
        if (h.container && h.container.active) {
          h.container.setPosition(h.x, h.y);
          if (!h.container.visible) h.container.setVisible(true);
          if (h.container.alpha < 1) h.container.setAlpha(1);
        }
      });

      // 궤적 렌더링
      this.trailGfx.clear();
      for (let i = this.trailPoints.length - 1; i >= 0; i -= 1) {
        const pt = this.trailPoints[i];
        pt.life -= 0.055 * dtScale;
        if (pt.life <= 0) { this.trailPoints.splice(i, 1); continue; }
        this.trailGfx.fillStyle(pt.color, pt.life * 0.68);
        this.trailGfx.fillCircle(pt.x, pt.y, pt.r * pt.life);
      }

      // 악당 젤리 탄환 이동 & 우리 꼬룡이 명중!
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i -= 1) {
        const ep = this.enemyProjectiles[i];
        ep.life -= dtScale;
        ep.x += ep.vx * dtScale;
        ep.y += ep.vy * dtScale;
        ep.gfx.setPosition(ep.x, ep.y);

        let hit = false;
        if (ep.target && Math.hypot(ep.target.x - ep.x, ep.target.y - ep.y) <= ep.target.radius + 14) {
          this.applyEnemyDamageToParty(ep.dmg, ep.target);
          hit = true;
        }
        if (hit || ep.life <= 0) {
          ep.gfx.destroy();
          this.enemyProjectiles.splice(i, 1);
        }
      }

      // 우정 콤보 탄막(물방울 / 도넛) 이동 & 명중
      for (let i = this.subProjectiles.length - 1; i >= 0; i -= 1) {
        const sp = this.subProjectiles[i];
        sp.life -= dtScale;
        if (sp.kind === "homing" && sp.target && !sp.target.dead) {
          const dx = sp.target.x - sp.x;
          const dy = sp.target.y - sp.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          sp.vx = sp.vx * 0.84 + (dx / d) * 3.1;
          sp.vy = sp.vy * 0.84 + (dy / d) * 3.1;
        }
        sp.x += sp.vx * dtScale;
        sp.y += sp.vy * dtScale;
        sp.gfx.setPosition(sp.x, sp.y);

        let hit = false;
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - sp.x, e.y - sp.y) <= e.radius + 12) {
            this.comboCount += 1;
            this.checkFeverTrigger(e.x, e.y);
            const { mult } = STORAGE.getElementMultiplier(sp.element, e.cfg.element);
            const dmg = Math.round(sp.dmg * mult);
            this.damageEnemy(e, dmg, false, `${sp.kind === "homing" ? "💧" : "🍩"}${dmg}`, sp.kind === "homing" ? "#38bdf8" : "#f472b6");
            hit = true;
            break;
          }
        }
        const ar = CFG.viewport.arena;
        const out = sp.x < ar.left - 12 || sp.x > ar.right + 12 || sp.y < ar.top - 12 || sp.y > ar.bottom + 12;
        if (hit || out || sp.life <= 0) {
          sp.gfx.destroy();
          this.subProjectiles.splice(i, 1);
        }
      }

      // 빔 렌더링 (아군 불꽃 빔 & 보스 크림 빔)
      this.beamGfx.clear();
      for (let i = this.beams.length - 1; i >= 0; i -= 1) {
        const b = this.beams[i];
        b.life -= 0.055 * dtScale;
        if (b.life <= 0) { this.beams.splice(i, 1); continue; }
        const len = 980;
        const dx = Math.cos(b.angle) * len;
        const dy = Math.sin(b.angle) * len;
        this.beamGfx.lineStyle(b.width * b.life, b.color, b.life * 0.56);
        this.beamGfx.beginPath();
        this.beamGfx.moveTo(b.x - dx, b.y - dy);
        this.beamGfx.lineTo(b.x + dx, b.y + dy);
        this.beamGfx.strokePath();

        this.beamGfx.lineStyle(b.width * 0.44 * b.life, 0xfef9c3, b.life * 0.96);
        this.beamGfx.beginPath();
        this.beamGfx.moveTo(b.x - dx, b.y - dy);
        this.beamGfx.lineTo(b.x + dx, b.y + dy);
        this.beamGfx.strokePath();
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
