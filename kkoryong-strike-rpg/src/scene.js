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

    // 부드러운 원형 그림자
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 2, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15,23,42,0.38)";
    ctx.fill();
    ctx.restore();

    // 원형 클립 안에 원본 픽사 3D 이미지 배치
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

    // 밝고 깔끔한 2중 메달 테두리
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
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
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
      this.phase = "idle"; // idle | aiming | striking | won | lost

      this.heroes = [];
      this.enemies = [];
      this.subProjectiles = [];
      this.hearts = [];
      this.particles = [];
      this.beams = [];
      this.trailPoints = [];
      this.confetti = [];

      this.turnIndex = 0;
      this.turnCount = 0;
      this.ssArmed = false;
      this.comboCount = 0;
      this.partyMaxHp = 1160;
      this.partyHp = 1160;
      this.battleCoinsEarned = 0;

      this.isDragging = false;
      this.dragStart = { x: 0, y: 0 };
      this.dragCur = { x: 0, y: 0 };
      this.strikeStartAt = 0;
      this.endDelayTimer = null;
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
      // 밝은 풀블리드 배경 (20:9 폰 좌우 여백도 화사한 초원/구름으로 가득!)
      this.bgFill = this.add.rectangle(480, 270, 3200, 1800, 0x38bdf8).setDepth(0);
      this.arenaOverscanImg = this.add.image(480, 270, "arena_meadow").setDepth(0.5).setAlpha(0.55);
      this.arenaOverscanImg.setDisplaySize(CFG.viewport.width * 1.7, CFG.viewport.height * 1.4);
      this.arenaBgImg = this.add.image(480, 270, "arena_meadow").setDepth(1);
      this.arenaBgImg.setDisplaySize(CFG.viewport.width, CFG.viewport.height);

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
    }

    clearArena() {
      if (this.endDelayTimer) { this.endDelayTimer.remove(false); this.endDelayTimer = null; }

      this.heroes.forEach((h) => { if (h.container) h.container.destroy(); });
      this.heroes = [];

      this.enemies.forEach((e) => { if (e.container) e.container.destroy(); });
      this.enemies = [];

      this.subProjectiles.forEach((sp) => { if (sp.gfx) sp.gfx.destroy(); });
      this.subProjectiles = [];
      this.hearts.forEach((ht) => { if (ht.container) ht.container.destroy(); });
      this.hearts = [];

      this.particles = [];
      this.beams = [];
      this.trailPoints = [];
      this.confetti = [];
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
      this.battleCoinsEarned = 0;
      this.partyMaxHp = STORAGE.getTotalPartyHp(this.saveState);
      this.partyHp = this.partyMaxHp;

      const bgKey = `arena_${stCfg.arenaKey}`;
      if (this.textures.exists(bgKey)) {
        this.arenaBgImg.setTexture(bgKey);
        this.arenaBgImg.setDisplaySize(CFG.viewport.width, CFG.viewport.height);
        this.arenaOverscanImg.setTexture(bgKey);
        this.arenaOverscanImg.setDisplaySize(CFG.viewport.width * 1.7, CFG.viewport.height * 1.4);
      }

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

    spawnHeroDisc(hCfg, idx) {
      const stats = STORAGE.getHeroStats(this.saveState, hCfg.id);
      const r = hCfg.radius;
      const cont = this.add.container(hCfg.spawnPos.x, hCfg.spawnPos.y).setDepth(12);

      const auraGfx = this.add.graphics();
      cont.add(auraGfx);

      const tokKey = createCircularTokenTexture(this, `hero_raw_${hCfg.id}`, `hero_tok2_${hCfg.id}`, 96, hCfg.ringHex, false);
      if (tokKey) {
        const img = this.add.image(0, 0, tokKey);
        img.setDisplaySize(r * 2.25, r * 2.25);
        cont.add(img);
      } else {
        cont.add(this.add.circle(0, 0, r, hCfg.ringHex));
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

      const elIcon = CFG.elements[hCfg.element].icon;
      const nameTag = this.add.text(0, r + 11, `${elIcon}${hCfg.name}`, {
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

      // 귀여운 보스 반짝 별 약점 ⭐ (직격 1.7배!)
      let weakMarker = null;
      const weakAngle = Math.PI * 0.5;
      if (isBoss) {
        weakMarker = this.add.text(Math.cos(weakAngle) * (r + 3), Math.sin(weakAngle) * (r + 3), "⭐", {
          fontSize: "20px",
        }).setOrigin(0.5);
        cont.add(weakMarker);
      }

      // 턴 카운트다운 (둥글고 친근한 배지)
      const cdBg = this.add.circle(r * 0.78, r * 0.68, 12, 0xffffff, 0.96).setStrokeStyle(2.5, 0xf97316);
      const cdTxt = this.add.text(r * 0.78, r * 0.68, `${eDef.cd}`, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ea580c",
      }).setOrigin(0.5);
      cont.add(cdBg);
      cont.add(cdTxt);

      const hpGfx = this.add.graphics();
      cont.add(hpGfx);
      const nameTxt = this.add.text(0, -r - 22, `${elCfg.icon}${eDef.name}`, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: isBoss ? "11.5px" : "10px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#0f172a",
        strokeThickness: 3.5,
      }).setOrigin(0.5);
      cont.add(nameTxt);

      // 귀여운 통통 아이들 바운스!
      this.tweens.add({
        targets: cont,
        scaleY: 1.04,
        scaleX: 0.97,
        duration: 620 + idx * 90,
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
        container: cont,
        hpGfx,
        cdTxt,
        weakMarker,
        weakAngle,
        radius: r,
        maxHp: eDef.hp,
        hp: eDef.hp,
        cd: eDef.cd,
        dead: false,
        lastHitAt: 0,
      };
      this.redrawEnemyHp(entry);
      this.enemies.push(entry);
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

    getActiveHero() {
      return this.heroes[this.turnIndex % this.heroes.length] || null;
    }

    highlightActiveHero() {
      const act = this.getActiveHero();
      this.heroes.forEach((h) => {
        const isAct = act && h.id === act.id;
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
      if (dist < CFG.physics.minPullToFire) return;

      const powerRatio = Math.min(1, dist / CFG.physics.maxPullRadius);
      let vx = -dx / dist;
      let vy = -dy / dist;
      let x = act.x;
      let y = act.y;
      const ar = CFG.viewport.arena;
      const r = act.radius;

      // 뒤쪽 당김 화살표
      g.lineStyle(4, 0xfacc15, 0.72);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (dx / dist) * Math.min(dist, 72), y + (dy / dist) * Math.min(dist, 72));
      g.strokePath();

      // 전방 반사 궤적 점선!
      const totalSteps = Math.round(14 + powerRatio * 14);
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
      this.trailPoints = [];
      this.strikeStartAt = this.time.now;
      this.heroes.forEach((h) => { h.bumpedThisTurn = false; });

      act.isUsingSS = usingSS;
      act.vx = (-pullDx / dist) * speed;
      act.vy = (-pullDy / dist) * speed;

      if (usingSS) {
        act.sp = 0;
        this.ssArmed = false;
        this.spawnRingWave(act.x, act.y, 130, 0xfacc15);
        this.spawnFloatingText(act.x, act.y - 36, act.cfg.ssName, "#fef08a", 20);
        this.cameras.main.shake(170, 0.01);
      }

      SFX.launch(usingSS);
      this.emitHudUpdate();
      return true;
    }

    // ===== 순수 결정론적 2D 원형 탄성 물리 (100% 멈춤 없음!) =====
    stepHeroPhysics(act, dtScale) {
      const ar = CFG.viewport.arena;
      const subSteps = 4;
      const step = dtScale / subSteps;
      const r = act.radius;

      for (let s = 0; s < subSteps; s += 1) {
        act.x += act.vx * step;
        act.y += act.vy * step;

        // 1) 사방 벽 탄성 반사 (터널링 0%)
        let wallHit = false;
        if (act.x < ar.left + r) { act.x = ar.left + r; act.vx = Math.abs(act.vx) * 0.96; wallHit = true; }
        else if (act.x > ar.right - r) { act.x = ar.right - r; act.vx = -Math.abs(act.vx) * 0.96; wallHit = true; }
        if (act.y < ar.top + r) { act.y = ar.top + r; act.vy = Math.abs(act.vy) * 0.96; wallHit = true; }
        else if (act.y > ar.bottom - r) { act.y = ar.bottom - r; act.vy = -Math.abs(act.vy) * 0.96; wallHit = true; }
        if (wallHit) {
          SFX.wallBounce();
          this.spawnParticles(act.x, act.y, 0xfacc15, 5);
        }

        // 2) 적/보스 원형 탄성 충돌 + 타격!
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
            this.applyDirectHeroHit(act, e);
          }
        }

        // 3) 아군 꼬룡이 부딪힘 -> 우정 합동기 폭발!!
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

      // 부드러운 마찰 감속
      const damp = Math.pow(CFG.physics.dampingPerFrame, dtScale);
      act.vx *= damp;
      act.vy *= damp;

      // 아레나 경계 안전 클램프
      act.x = Phaser.Math.Clamp(act.x, ar.left + r, ar.right - r);
      act.y = Phaser.Math.Clamp(act.y, ar.top + r, ar.bottom - r);
    }

    applyDirectHeroHit(act, enemy) {
      const now = this.time.now;
      if (now - enemy.lastHitAt < 95) return;
      enemy.lastHitAt = now;

      this.comboCount += 1;
      act.sp = Math.min(100, act.sp + 15);

      const { mult: elMult } = STORAGE.getElementMultiplier(act.cfg.element, enemy.cfg.element);
      const ssMult = act.isUsingSS ? 1.9 : 1.0;
      const comboBonus = 1 + (this.comboCount - 1) * CFG.physics.comboDmgStep;

      let isWeak = false;
      if (enemy.isBoss) {
        const wx = enemy.x + Math.cos(enemy.weakAngle) * enemy.radius;
        const wy = enemy.y + Math.sin(enemy.weakAngle) * enemy.radius;
        if (Math.hypot(act.x - wx, act.y - wy) <= act.radius + 32) isWeak = true;
      }
      const weakMult = isWeak ? CFG.physics.weakpointMult : 1.0;
      const bossMult = enemy.isBoss ? act.stats.bossBonusMult : 1.0;

      const dmg = Math.max(20, Math.round(act.stats.atk * elMult * ssMult * comboBonus * weakMult * bossMult));
      const pop = CFG.comicPops[Math.floor(Math.random() * CFG.comicPops.length)];
      const label = isWeak ? `⭐대박! ${dmg}` : `${pop} ${dmg}`;
      const col = isWeak ? "#fde047" : "#ffffff";

      this.damageEnemy(enemy, dmg, isWeak, label, col);
    }

    triggerFriendshipCombo(ally, ssBoost) {
      SFX.friendshipCombo(ally.cfg.comboId);
      const ax = ally.x;
      const ay = ally.y;
      const st = ally.stats;
      const baseDmg = st.atk * 0.9 * st.comboMult * ssBoost;

      this.spawnRingWave(ax, ay, 86, ally.cfg.ringHex);
      this.spawnFloatingText(ax, ay - 30, ally.cfg.comboName, "#fef08a", 16);
      this.cameras.main.shake(120, 0.007);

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
              const { mult } = STORAGE.getElementMultiplier(ally.cfg.element, e.cfg.element);
              this.damageEnemy(e, Math.round(baseDmg * 1.15 * mult), false, `🔥${Math.round(baseDmg * 1.15 * mult)}`, "#fb923c");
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
            const { mult } = STORAGE.getElementMultiplier(ally.cfg.element, e.cfg.element);
            this.damageEnemy(e, Math.round(baseDmg * 1.22 * mult), false, `🌿${Math.round(baseDmg * 1.22 * mult)}`, "#86efac");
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
      this.spawnParticles(enemy.x, enemy.y, isBig ? 0xfacc15 : 0xf472b6, isBig ? 16 : 9);
      this.spawnFloatingText(enemy.x + (Math.random() - 0.5) * 24, enemy.y - 24, label, color, isBig ? 18 : 14);
      if (isBig) this.cameras.main.shake(130, 0.008);

      const cont = enemy.container;
      this.tweens.add({ targets: cont, scaleX: 1.24, scaleY: 0.78, duration: 80, yoyo: true });

      if (enemy.hp <= 0) {
        enemy.dead = true;
        SFX.enemyKill();
        const coin = enemy.isBoss ? 50 : 18;
        this.battleCoinsEarned += coin;
        this.spawnFloatingText(enemy.x, enemy.y - 8, `+${coin}💰`, "#facc15", 14);
        this.spawnRingWave(enemy.x, enemy.y, enemy.isBoss ? 120 : 72, 0xfacc15);
        this.spawnParticles(enemy.x, enemy.y, 0xfacc15, enemy.isBoss ? 24 : 14);

        this.tweens.add({
          targets: cont,
          scale: 1.45,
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

    finishPlayerStrike() {
      if (this.phase !== "striking") return;
      const act = this.getActiveHero();
      if (act) {
        act.vx = 0;
        act.vy = 0;
        act.isUsingSS = false;
      }
      this.trailPoints = [];
      this.trailGfx.clear();

      if (this.enemies.every((e) => e.dead)) return;

      this.turnCount += 1;
      let totalDmg = 0;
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
          totalDmg += e.cfg.atk;
          this.spawnRingWave(e.x, e.y, 72, 0xf43f5e);
          this.spawnFloatingText(e.x, e.y - 30, `통! -${e.cfg.atk}`, "#fda4af", 15);
        }
        e.cdTxt.setText(`${e.cd}`);
      });

      if (totalDmg > 0) {
        SFX.enemyAttack();
        this.partyHp = Math.max(0, this.partyHp - totalDmg);
        this.cameras.main.shake(130, 0.008);
      }

      if (this.turnCount % 2 === 0 && this.hearts.length < 2) {
        this.spawnHeartOrb();
      }

      if (this.partyHp <= 0) {
        this.triggerDefeat();
        return;
      }

      this.turnIndex = (this.turnIndex + 1) % this.heroes.length;
      const nextAct = this.getActiveHero();
      if (nextAct) nextAct.sp = Math.min(100, nextAct.sp + 22);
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
      cont.add(this.add.text(0, 0, "❤️", { fontSize: "18px" }).setOrigin(0.5));
      this.tweens.add({ targets: cont, scale: 1.15, duration: 520, yoyo: true, repeat: -1 });
      this.hearts.push({ x: hx, y: hy, container: cont });
    }

    triggerVictory() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "won";
      SFX.victory("legend");

      const cols = [0xfef08a, 0x34d399, 0x38bdf8, 0xf472b6, 0xc084fc, 0xf97316];
      for (let i = 0; i < 70; i += 1) {
        this.confetti.push({
          x: Math.random() * CFG.viewport.width,
          y: -20 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 2.5,
          vy: 2.2 + Math.random() * 3.8,
          w: 7 + Math.random() * 5,
          h: 5 + Math.random() * 4,
          color: cols[i % cols.length],
        });
      }

      const capStage = this.stageCfg;
      const capCoins = this.battleCoinsEarned;
      this.endDelayTimer = this.time.delayedCall(780, () => {
        this.endDelayTimer = null;
        if (this.phase !== "won") return;
        if (typeof window.onStrikeBattleEnd === "function") {
          window.onStrikeBattleEnd({ won: true, stage: capStage, battleCoins: capCoins });
        }
      });
    }

    triggerDefeat() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "lost";
      SFX.defeat();
      const capStage = this.stageCfg;
      const capCoins = this.battleCoinsEarned;
      this.endDelayTimer = this.time.delayedCall(450, () => {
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
        const spd = 2 + Math.random() * 5;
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
        duration: 320,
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
      }).setOrigin(0.5).setDepth(25);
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
      const act = this.getActiveHero();
      window.onStrikeHudUpdate({
        stage: this.stageCfg,
        phase: this.phase,
        activeHeroId: act ? act.id : null,
        activeSp: act ? act.sp : 0,
        ssArmed: this.ssArmed,
        comboCount: this.comboCount,
        partyHp: this.partyHp,
        partyMaxHp: this.partyMaxHp,
        aliveEnemies: this.enemies.filter((e) => !e.dead).length,
        battleCoinsEarned: this.battleCoinsEarned,
        heroesSp: this.heroes.map((h) => ({ id: h.id, sp: h.sp })),
      });
    }

    update(_time, delta) {
      const dtScale = Math.min(2.2, Math.max(0.4, (delta || 16.67) / 16.67));
      const act = this.getActiveHero();

      if (this.phase === "striking" && act) {
        this.stepHeroPhysics(act, dtScale);

        const trailCol = act.isUsingSS ? 0xfacc15 : (act.stats.auraHex || act.cfg.ringHex);
        this.trailPoints.push({ x: act.x, y: act.y, color: trailCol, r: act.isUsingSS ? 11 : 7.5, life: 1 });
        if (this.trailPoints.length > 30) this.trailPoints.shift();

        // 회복 하트 획득 체크
        for (let i = this.hearts.length - 1; i >= 0; i -= 1) {
          const ht = this.hearts[i];
          if (Math.hypot(act.x - ht.x, act.y - ht.y) <= act.radius + 20) {
            const healAmt = Math.round(this.partyMaxHp * 0.28);
            this.partyHp = Math.min(this.partyMaxHp, this.partyHp + healAmt);
            SFX.heal();
            this.spawnFloatingText(ht.x, ht.y - 16, `❤️ +${healAmt}!`, "#fb7185", 16);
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

      // 영웅 위치 동기화
      this.heroes.forEach((h) => {
        if (h.container) h.container.setPosition(h.x, h.y);
      });

      // 궤적 렌더링
      this.trailGfx.clear();
      for (let i = this.trailPoints.length - 1; i >= 0; i -= 1) {
        const pt = this.trailPoints[i];
        pt.life -= 0.055 * dtScale;
        if (pt.life <= 0) { this.trailPoints.splice(i, 1); continue; }
        this.trailGfx.fillStyle(pt.color, pt.life * 0.62);
        this.trailGfx.fillCircle(pt.x, pt.y, pt.r * pt.life);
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

      // 십자 불꽃 빔 렌더링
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
