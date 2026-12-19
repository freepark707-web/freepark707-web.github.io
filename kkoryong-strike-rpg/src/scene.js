(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;
  const STORAGE = window.STRIKE_STORAGE;
  const SFX = window.STRIKE_SFX;

  // 원형 초상화 토큰(Canvas 기반 고화질 원형 마스킹 — 도형 느낌 0%!)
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

    // 외곽 그림자 + 메탈릭 링
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fill();
    ctx.restore();

    // 원형 클립 내부에 원본 3D 캐릭터/몬스터 풀 프레임 크롭!
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    // 배경 그라데이션
    const grad = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r);
    grad.addColorStop(0, isBoss ? "#451a03" : "#0f172a");
    grad.addColorStop(1, "#020617");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const iw = srcImg.width || size;
    const ih = srcImg.height || size;
    const scale = Math.max((r * 2) / iw, (r * 2) / ih) * (isBoss ? 1.06 : 1.02);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(srcImg, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
    ctx.restore();

    // 상용 RPG 메탈릭 골드/속성 테두리 베벨
    const hexStr = "#" + borderHex.toString(16).padStart(6, "0");
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = isBoss ? 5.5 : 4;
    ctx.strokeStyle = hexStr;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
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

      this.heroes = [];       // 4형제 아레나 디스크 객체
      this.enemies = [];      // 적 & 보스 토큰 객체
      this.subProjectiles = []; // 유도탄 / 8방향 도넛 폭탄
      this.hearts = [];       // 회복 하트 구슬
      this.particles = [];
      this.beams = [];
      this.trailPoints = [];
      this.confetti = [];
      this.lootBeam = null;

      this.turnIndex = 0;     // 0..3 순환 출전
      this.turnCount = 0;
      this.ssArmed = false;
      this.comboCount = 0;
      this.partyMaxHp = 1000;
      this.partyHp = 1000;
      this.battleGoldEarned = 0;

      this.isDragging = false;
      this.dragStart = { x: 0, y: 0 };
      this.dragCur = { x: 0, y: 0 };
      this.strikeStartAt = 0;
      this.slowMoTimer = null;
      this.endDelayTimer = null;
      this.arenaBgImg = null;
    }

    preload() {
      // 아레나 일러스트 배경 로드
      Object.entries(CFG.assets.arenas).forEach(([k, path]) => {
        this.load.image(`arena_${k}`, path);
      });
      // 3D 몬스터/보스 초상화 로드
      Object.entries(CFG.assets.monsters).forEach(([k, path]) => {
        this.load.image(`mon_raw_${k}`, path);
      });
      // 오리지널 꼬룡이 4형제 마스터 PNG 로드
      CFG.heroes.forEach((h) => {
        this.load.image(`hero_raw_${h.id}`, h.imagePath);
      });
    }

    create() {
      // 초광폭 폰(20:9) 좌우 여백까지 자연스럽게 채우는 풀블리드 외곽 배경 + 중앙 고화질 16:9 아레나!
      this.bgFill = this.add.rectangle(480, 270, 3200, 1800, 0x050b14).setDepth(0);
      this.arenaOverscanImg = this.add.image(480, 270, "arena_forest").setDepth(0.5).setAlpha(0.36);
      this.arenaOverscanImg.setDisplaySize(CFG.viewport.width * 1.65, CFG.viewport.height * 1.35);
      this.arenaBgImg = this.add.image(480, 270, "arena_forest").setDepth(1);
      this.arenaBgImg.setDisplaySize(CFG.viewport.width, CFG.viewport.height);

      this.aimGfx = this.add.graphics().setDepth(8);
      this.trailGfx = this.add.graphics().setDepth(9);
      this.beamGfx = this.add.graphics().setDepth(19);
      this.fxGfx = this.add.graphics().setDepth(22);

      // 사방 물리 벽(일러스트 성벽 안쪽과 100% 일치!)
      const ar = CFG.viewport.arena;
      const wallThick = 48;
      const wallOpts = {
        isStatic: true,
        restitution: CFG.physics.wallRestitution,
        friction: 0,
        label: "wall",
      };
      this.walls = [
        this.matter.add.rectangle((ar.left + ar.right) * 0.5, ar.top - wallThick * 0.5, ar.right - ar.left + 120, wallThick, wallOpts),
        this.matter.add.rectangle((ar.left + ar.right) * 0.5, ar.bottom + wallThick * 0.5, ar.right - ar.left + 120, wallThick, wallOpts),
        this.matter.add.rectangle(ar.left - wallThick * 0.5, (ar.top + ar.bottom) * 0.5, wallThick, ar.bottom - ar.top + 120, wallOpts),
        this.matter.add.rectangle(ar.right + wallThick * 0.5, (ar.top + ar.bottom) * 0.5, wallThick, ar.bottom - ar.top + 120, wallOpts),
      ];

      this.matter.world.on("collisionstart", (event) => {
        if (this.phase !== "striking") return;
        for (const pair of event.pairs) {
          this.handleStrikeCollision(pair.bodyA, pair.bodyB);
        }
      });

      this.input.on("pointerdown", (p) => this.onPointerDown(p));
      this.input.on("pointermove", (p) => this.onPointerMove(p));
      this.input.on("pointerup", () => this.onPointerUp());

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
      // 화면 꽉 차게 + 아레나 사방 벽이 한눈에 다 들어오게 최적 줌!
      const zoom = Math.min(viewW / worldW, viewH / worldH);
      const cam = this.cameras.main;
      cam.setZoom(zoom);
      cam.centerOn(worldW * 0.5, worldH * 0.5);
    }

    clearArena() {
      if (this.slowMoTimer) { this.slowMoTimer.remove(false); this.slowMoTimer = null; }
      if (this.endDelayTimer) { this.endDelayTimer.remove(false); this.endDelayTimer = null; }
      this.matter.world.engine.timing.timeScale = 1.0;

      this.heroes.forEach((h) => {
        if (h.container) h.container.destroy();
        if (h.body) this.matter.world.remove(h.body);
      });
      this.heroes = [];

      this.enemies.forEach((e) => {
        if (e.container) e.container.destroy();
        if (e.body) this.matter.world.remove(e.body);
      });
      this.enemies = [];

      this.subProjectiles.forEach((sp) => { if (sp.gfx) sp.gfx.destroy(); });
      this.subProjectiles = [];
      this.hearts.forEach((ht) => { if (ht.container) ht.container.destroy(); });
      this.hearts = [];

      this.particles = [];
      this.beams = [];
      this.trailPoints = [];
      this.confetti = [];
      this.lootBeam = null;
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
      this.turnIndex = 0;
      this.turnCount = 0;
      this.ssArmed = false;
      this.comboCount = 0;
      this.battleGoldEarned = 0;
      this.partyMaxHp = STORAGE.getTotalPartyHp(this.saveState);
      this.partyHp = this.partyMaxHp;

      const bgKey = `arena_${stCfg.arenaKey}`;
      if (this.textures.exists(bgKey)) {
        this.arenaBgImg.setTexture(bgKey);
        this.arenaBgImg.setDisplaySize(CFG.viewport.width, CFG.viewport.height);
        if (this.arenaOverscanImg) {
          this.arenaOverscanImg.setTexture(bgKey);
          this.arenaOverscanImg.setDisplaySize(CFG.viewport.width * 1.65, CFG.viewport.height * 1.35);
        }
      }

      // 4형제 파티 아레나 배치!
      CFG.heroes.forEach((hCfg, idx) => this.spawnHeroDisc(hCfg, idx));
      // 웨이브 적 + 보스 배치!
      stCfg.enemies.forEach((eDef, idx) => this.spawnEnemyToken(eDef, idx));

      this.highlightActiveHero();
      this.emitHudUpdate();
      return true;
    }

    refreshHeroVisuals(saveState) {
      this.saveState = saveState;
      const oldRatio = this.partyHp / Math.max(1, this.partyMaxHp);
      this.partyMaxHp = STORAGE.getTotalPartyHp(this.saveState);
      this.partyHp = Math.min(this.partyMaxHp, Math.max(1, Math.round(this.partyMaxHp * oldRatio)));
      this.heroes.forEach((h) => {
        h.stats = STORAGE.getHeroStats(this.saveState, h.cfg.id);
        this.redrawHeroOverlay(h);
      });
      this.emitHudUpdate();
    }

    spawnHeroDisc(hCfg, idx) {
      const stats = STORAGE.getHeroStats(this.saveState, hCfg.id);
      const r = hCfg.radius;
      const body = this.matter.add.circle(hCfg.spawnPos.x, hCfg.spawnPos.y, r, {
        isStatic: true, // 대기 중인 아군은 튼튼하게 자리 유지(발사되는 주자만 동적 전환!)
        restitution: CFG.physics.heroRestitution,
        friction: 0,
        frictionAir: CFG.physics.frictionAir,
        label: `hero_${hCfg.id}`,
      });

      const cont = this.add.container(hCfg.spawnPos.x, hCfg.spawnPos.y).setDepth(12);
      const auraGfx = this.add.graphics();
      cont.add(auraGfx);

      const tokKey = createCircularTokenTexture(this, `hero_raw_${hCfg.id}`, `hero_tok_${hCfg.id}`, 96, hCfg.ringHex, false);
      if (tokKey) {
        const img = this.add.image(0, 0, tokKey);
        img.setDisplaySize(r * 2.25, r * 2.25);
        cont.add(img);
      } else {
        cont.add(this.add.circle(0, 0, r, hCfg.ringHex));
      }

      const activeRing = this.add.circle(0, 0, r + 8).setStrokeStyle(3.5, 0xfacc15, 0);
      cont.add(activeRing);

      const badgeTxt = this.add.text(r * 0.72, -r * 0.76, "", {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#fef08a",
        backgroundColor: "#064e3b",
        padding: { x: 3, y: 1 },
      }).setOrigin(0.5);
      cont.add(badgeTxt);

      const elIcon = CFG.elements[hCfg.element].icon;
      const nameTag = this.add.text(0, r + 10, `${elIcon}${hCfg.name}`, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#020617",
        strokeThickness: 3,
      }).setOrigin(0.5);
      cont.add(nameTag);

      const entry = {
        idx,
        id: hCfg.id,
        cfg: hCfg,
        stats,
        body,
        container: cont,
        auraGfx,
        activeRing,
        badgeTxt,
        radius: r,
        sp: 50, // 시작 SP 50% -> 빠르게 필살기 체험!
        bumpedThisTurn: false,
      };
      this.redrawHeroOverlay(entry);
      this.heroes.push(entry);
    }

    redrawHeroOverlay(h) {
      const { auraGfx, badgeTxt, radius, stats } = h;
      auraGfx.clear();
      if (stats.aura) {
        auraGfx.fillStyle(stats.aura.glowHex, stats.enchant >= 7 ? 0.32 : 0.2);
        auraGfx.fillCircle(0, 0, radius + (stats.enchant >= 7 ? 11 : 6));
        auraGfx.lineStyle(stats.enchant >= 7 ? 3 : 2, stats.aura.glowHex, 0.92);
        auraGfx.strokeCircle(0, 0, radius + 4);
      }
      if (stats.enchant > 0 || stats.rank >= 2) {
        const crown = stats.rank >= 3 ? "👑" : stats.rank >= 2 ? "✦" : "";
        badgeTxt.setText(`${crown}${stats.enchant > 0 ? `+${stats.enchant}` : ""}`);
        badgeTxt.setVisible(true);
      } else {
        badgeTxt.setVisible(false);
      }
    }

    spawnEnemyToken(eDef, idx) {
      const r = eDef.radius;
      const isBoss = eDef.type === "boss";
      const elCfg = CFG.elements[eDef.element] || CFG.elements.fire;

      const body = this.matter.add.circle(eDef.x, eDef.y, r, {
        isStatic: true,
        restitution: 0.92,
        friction: 0,
        label: `enemy_${idx}`,
      });

      const cont = this.add.container(eDef.x, eDef.y).setDepth(11);
      const glow = this.add.circle(0, 0, r + (isBoss ? 10 : 5), elCfg.hex, isBoss ? 0.25 : 0.16);
      cont.add(glow);

      const tokKey = createCircularTokenTexture(
        this,
        `mon_raw_${eDef.art}`,
        `mon_tok_${eDef.art}_${isBoss ? "b" : "m"}`,
        isBoss ? 140 : 96,
        isBoss ? 0xfacc15 : elCfg.hex,
        isBoss
      );
      if (tokKey) {
        const img = this.add.image(0, 0, tokKey);
        img.setDisplaySize(r * 2.25, r * 2.25);
        cont.add(img);
      } else {
        // Fallback high-contrast RPG crest if an image fails to load
        const fb = this.add.circle(0, 0, r, elCfg.hex, 0.92).setStrokeStyle(isBoss ? 4 : 3, 0xfacc15);
        cont.add(fb);
        cont.add(this.add.text(0, 0, isBoss ? "👹" : "👾", { fontSize: `${Math.round(r * 0.9)}px` }).setOrigin(0.5));
      }

      // 보스 회전 약점 마커 🎯 (직격 시 1.8배 크리티컬!)
      let weakMarker = null;
      const weakAngle = Math.PI * 0.5; // 기본 아래쪽 정면 약점
      if (isBoss) {
        weakMarker = this.add.text(Math.cos(weakAngle) * (r + 2), Math.sin(weakAngle) * (r + 2), "🎯", {
          fontSize: "19px",
        }).setOrigin(0.5);
        cont.add(weakMarker);
      }

      // 턴 카운트다운 배지 (우측 하단)
      const cdBg = this.add.circle(r * 0.78, r * 0.68, 12, 0x0f172a, 0.95).setStrokeStyle(2, 0xf97316);
      const cdTxt = this.add.text(r * 0.78, r * 0.68, `${eDef.cd}`, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#fef08a",
      }).setOrigin(0.5);
      cont.add(cdBg);
      cont.add(cdTxt);

      // 머리 위 HP 바 + 이름
      const hpGfx = this.add.graphics();
      cont.add(hpGfx);
      const nameTxt = this.add.text(0, -r - 22, `${elCfg.icon}${eDef.name}`, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: isBoss ? "11px" : "9.5px",
        fontStyle: "bold",
        color: isBoss ? "#fef08a" : "#f8fafc",
        stroke: "#020617",
        strokeThickness: 3,
      }).setOrigin(0.5);
      cont.add(nameTxt);

      const entry = {
        idx,
        cfg: eDef,
        isBoss,
        body,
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
      const w = isBoss ? 88 : 54;
      const h = isBoss ? 9 : 7;
      const y = -radius - 13;
      const ratio = Math.max(0, Math.min(1, hp / maxHp));
      hpGfx.fillStyle(0x020617, 0.9);
      hpGfx.fillRoundedRect(-w * 0.5, y, w, h, 3);
      if (ratio > 0) {
        const col = isBoss ? 0xef4444 : 0xf97316;
        hpGfx.fillStyle(col, 1);
        hpGfx.fillRoundedRect(-w * 0.5 + 1, y + 1, Math.max(3, (w - 2) * ratio), h - 2, 2);
      }
      hpGfx.lineStyle(1.2, isBoss ? 0xfacc15 : 0x94a3b8, 0.85);
      hpGfx.strokeRoundedRect(-w * 0.5, y, w, h, 3);
    }

    getActiveHero() {
      return this.heroes[this.turnIndex % this.heroes.length] || null;
    }

    highlightActiveHero() {
      const act = this.getActiveHero();
      this.heroes.forEach((h) => {
        const isAct = act && h.id === act.id;
        h.activeRing.setStrokeStyle(3.5, this.ssArmed && isAct ? 0xf97316 : 0xfacc15, isAct ? 0.98 : 0);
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
        this.spawnFloatingText(act.body.position.x, act.body.position.y - 34, `🔥 ${act.cfg.ssName}`, "#facc15", 16);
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
      if (!this.isDragging || this.phase !== "aiming") return;
      this.isDragging = false;
      this.aimGfx.clear();

      const dx = this.dragCur.x - this.dragStart.x;
      const dy = this.dragCur.y - this.dragStart.y;
      if (Math.hypot(dx, dy) < CFG.physics.minPullToFire) {
        this.phase = "idle";
        return;
      }
      this.launchActiveHero(dx, dy);
    }

    // 당구 반사 예측 조준선 (벽 1회 반사까지 깔끔하게 표시!)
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
      let x = act.body.position.x;
      let y = act.body.position.y;
      const ar = CFG.viewport.arena;
      const r = act.radius;

      // 뒤로 당김 고무줄 표시
      g.lineStyle(3, 0xfacc15, 0.55);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (dx / dist) * Math.min(dist, 75), y + (dy / dist) * Math.min(dist, 75));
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

        const alpha = Math.max(0.18, 0.96 - (i / totalSteps) * 0.74);
        const rad = Math.max(3, 6.2 - i * 0.14);
        g.fillStyle(col, alpha);
        g.fillCircle(x, y, rad);
        g.lineStyle(1.4, 0x020617, alpha * 0.7);
        g.strokeCircle(x, y, rad);
      }
    }

    // 실제 발사 (터치 드래그 + QA 결정론적 호출 겸용!)
    launchActiveHero(pullDx, pullDy) {
      if (this.phase !== "idle" && this.phase !== "aiming") return false;
      const act = this.getActiveHero();
      if (!act) return false;

      const dist = Math.hypot(pullDx, pullDy);
      if (dist < 4) return false;
      const clamped = Math.min(dist, CFG.physics.maxPullRadius);
      const speed = Math.min(
        CFG.physics.maxLaunchSpeed * (this.ssArmed ? 1.28 : 1.0),
        clamped * CFG.physics.launchSpeedScale * (this.ssArmed ? 1.25 : 1.0)
      );
      const vx = (-pullDx / dist) * speed;
      const vy = (-pullDy / dist) * speed;

      this.phase = "striking";
      this.comboCount = 0;
      this.trailPoints = [];
      this.strikeStartAt = this.time.now;
      this.heroes.forEach((h) => { h.bumpedThisTurn = false; });

      const usingSS = this.ssArmed && act.sp >= 100;
      act.isUsingSS = usingSS;
      if (usingSS) {
        act.sp = 0;
        this.ssArmed = false;
        this.spawnRingWave(act.body.position.x, act.body.position.y, 130, 0xfacc15);
        this.spawnFloatingText(act.body.position.x, act.body.position.y - 36, `⚡ ${act.cfg.ssName}`, "#fef08a", 20);
        this.cameras.main.shake(180, 0.011);
      }

      // 발사 주자만 동적 핀볼 바디로 전환!
      this.matter.body.setStatic(act.body, false);
      this.matter.body.setVelocity(act.body, { x: vx, y: vy });
      SFX.launch(usingSS);
      this.emitHudUpdate();
      return true;
    }

    handleStrikeCollision(bodyA, bodyB) {
      const act = this.getActiveHero();
      if (!act) return;
      const other = bodyA === act.body ? bodyB : bodyB === act.body ? bodyA : null;
      if (!other) return;

      // 1) 벽 반사
      if (other.label === "wall") {
        SFX.wallBounce();
        this.spawnParticles(act.body.position.x, act.body.position.y, 0xfacc15, 6);
        return;
      }

      // 2) 아군 꼬룡이 부딪힘 -> 우정 합동기 폭발!! (몬스터 스트라이크 핵심 도파민!)
      if (other.label && other.label.startsWith("hero_")) {
        const ally = this.heroes.find((h) => h.body === other && h.id !== act.id);
        if (ally && !ally.bumpedThisTurn) {
          ally.bumpedThisTurn = true;
          this.triggerFriendshipCombo(ally, act.isUsingSS ? 1.45 : 1.0);
        }
        return;
      }

      // 3) 적/보스 직격 타격!!
      if (other.label && other.label.startsWith("enemy_")) {
        const enemy = this.enemies.find((e) => e.body === other && !e.dead);
        if (enemy) {
          this.applyDirectHeroHit(act, enemy);
        }
      }
    }

    applyDirectHeroHit(act, enemy) {
      const now = this.time.now;
      if (now - enemy.lastHitAt < 95) return;
      enemy.lastHitAt = now;

      this.comboCount += 1;
      act.sp = Math.min(100, act.sp + 14);

      const { mult: elMult, tag: elTag } = STORAGE.getElementMultiplier(act.cfg.element, enemy.cfg.element);
      const isCrit = Math.random() < act.stats.critRate;
      const critMult = isCrit ? act.stats.critMult : 1.0;
      const ssMult = act.isUsingSS ? 2.0 : 1.0;
      const comboBonus = 1 + (this.comboCount - 1) * CFG.physics.comboDmgStep;

      // 보스 약점(🎯) 직격 체크!
      let isWeak = false;
      if (enemy.isBoss) {
        const wx = enemy.body.position.x + Math.cos(enemy.weakAngle) * enemy.radius;
        const wy = enemy.body.position.y + Math.sin(enemy.weakAngle) * enemy.radius;
        if (Math.hypot(act.body.position.x - wx, act.body.position.y - wy) <= act.radius + 30) {
          isWeak = true;
        }
      }
      const weakMult = isWeak ? CFG.physics.weakpointMult : 1.0;
      const bossRankMult = enemy.isBoss ? act.stats.bossBonusMult : 1.0;

      const dmg = Math.max(18, Math.round(act.stats.atk * elMult * critMult * ssMult * comboBonus * weakMult * bossRankMult));
      const tag = isWeak ? "🎯약점!" : isCrit ? "CRIT!" : elTag;
      const col = isWeak ? "#facc15" : isCrit ? "#fde047" : elMult > 1 ? "#4ade80" : "#ffffff";

      this.damageEnemy(enemy, dmg, isCrit, isWeak, `${dmg}${tag ? " " + tag : ""}`, col);
    }

    // ===== 4인 4색 우정 합동기 (화면이 터지는 몬스터 스트라이크 손맛!) =====
    triggerFriendshipCombo(ally, ssBoost) {
      SFX.friendshipCombo(ally.cfg.comboId);
      const ax = ally.body.position.x;
      const ay = ally.body.position.y;
      const st = ally.stats;
      const baseDmg = st.atk * 0.92 * st.comboMult * ssBoost;

      this.spawnRingWave(ax, ay, 86, ally.cfg.ringHex);
      this.spawnFloatingText(ax, ay - 30, ally.cfg.comboName, "#fef08a", 16);
      this.cameras.main.shake(140, 0.008);

      if (ally.cfg.comboId === "cross_laser") {
        // 🔥 꼬룡이: 화면 전체 십자 화염 레이저 (영웅 각성 시 8방향 X자 추가!)
        const angles = st.isHeroEvo
          ? [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]
          : [0, Math.PI * 0.5];
        angles.forEach((ang) => {
          this.beams.push({ x: ax, y: ay, angle: ang, color: 0xf97316, life: 1, width: st.isHeroEvo ? 26 : 20 });
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);
          this.enemies.forEach((e) => {
            if (e.dead) return;
            // 점과 직선 사이 거리로 레이저 관통 판정!
            const perp = Math.abs((e.body.position.x - ax) * (-sin) + (e.body.position.y - ay) * cos);
            if (perp <= e.radius + 22) {
              this.comboCount += 1;
              const { mult } = STORAGE.getElementMultiplier(ally.cfg.element, e.cfg.element);
              const dmg = Math.round(baseDmg * 1.18 * mult);
              this.damageEnemy(e, dmg, mult > 1, false, `🔥${dmg}`, "#fb923c");
            }
          });
        });
      } else if (ally.cfg.comboId === "homing_orbs") {
        // 💧 귀룡이: 5발 (영웅 시 8발) 유도 워터 미사일!
        const count = st.isHeroEvo ? 8 : 5;
        const alive = this.enemies.filter((e) => !e.dead);
        for (let i = 0; i < count; i += 1) {
          const target = alive.length ? alive[i % alive.length] : null;
          const ang = (Math.PI * 2 * i) / count;
          const gfx = this.add.circle(ax, ay, 7.5, 0x38bdf8, 0.95).setStrokeStyle(2, 0xffffff).setDepth(18);
          this.subProjectiles.push({
            kind: "homing",
            gfx,
            x: ax,
            y: ay,
            vx: Math.cos(ang) * 7,
            vy: Math.sin(ang) * 7,
            target,
            dmg: Math.round(baseDmg * 0.42),
            element: ally.cfg.element,
            life: 110,
          });
        }
      } else if (ally.cfg.comboId === "quake_ring") {
        // 🌿 나룡이: 초대형 대지진 링 폭발!
        const rad = st.isHeroEvo ? 305 : 225;
        this.spawnRingWave(ax, ay, rad, 0x22c55e);
        this.spawnParticles(ax, ay, 0x4ade80, 22);
        this.cameras.main.shake(210, 0.012);
        this.enemies.forEach((e) => {
          if (e.dead) return;
          if (Math.hypot(e.body.position.x - ax, e.body.position.y - ay) <= rad + e.radius) {
            this.comboCount += 1;
            const { mult } = STORAGE.getElementMultiplier(ally.cfg.element, e.cfg.element);
            const dmg = Math.round(baseDmg * 1.25 * mult);
            this.damageEnemy(e, dmg, mult > 1, false, `🌿${dmg}`, "#86efac");
          }
        });
      } else if (ally.cfg.comboId === "donut_burst") {
        // 🍩 뚱룡이: 8방향 (영웅 시 12방향) 도넛 폭탄 탄막!
        const count = st.isHeroEvo ? 12 : 8;
        for (let i = 0; i < count; i += 1) {
          const ang = (Math.PI * 2 * i) / count;
          const gfx = this.add.circle(ax, ay, 9, 0xf472b6, 0.95).setStrokeStyle(2.5, 0xfef08a).setDepth(18);
          this.subProjectiles.push({
            kind: "linear",
            gfx,
            x: ax,
            y: ay,
            vx: Math.cos(ang) * 11.5,
            vy: Math.sin(ang) * 11.5,
            dmg: Math.round(baseDmg * 0.65),
            element: ally.cfg.element,
            life: 75,
          });
        }
      }

      this.emitHudUpdate();
    }

    damageEnemy(enemy, dmg, isCrit, isWeak, label, color) {
      if (enemy.dead) return;
      enemy.hp = Math.max(0, enemy.hp - dmg);
      this.redrawEnemyHp(enemy);

      SFX.hitEnemy(this.comboCount, isCrit, isWeak);
      this.spawnParticles(enemy.body.position.x, enemy.body.position.y, isWeak || isCrit ? 0xfacc15 : 0xf97316, isWeak ? 16 : 9);
      this.spawnFloatingText(enemy.body.position.x + (Math.random() - 0.5) * 24, enemy.body.position.y - 24, label, color, isWeak || isCrit ? 18 : 14);
      if (isWeak || isCrit) {
        this.cameras.main.shake(150, 0.01);
        this.triggerSlowMo(75);
      }

      const cont = enemy.container;
      this.tweens.add({ targets: cont, scaleX: 1.18, scaleY: 0.85, duration: 70, yoyo: true });

      if (enemy.hp <= 0) {
        enemy.dead = true;
        SFX.enemyKill();
        const ex = enemy.body.position.x;
        const ey = enemy.body.position.y;
        const gold = enemy.isBoss ? 65 : 22;
        this.battleGoldEarned += gold;
        this.spawnFloatingText(ex, ey - 10, `+${gold}G`, "#facc15", 13);
        this.spawnRingWave(ex, ey, enemy.isBoss ? 120 : 72, 0xfacc15);
        this.spawnParticles(ex, ey, 0xfacc15, enemy.isBoss ? 26 : 14);

        this.matter.world.remove(enemy.body);
        this.tweens.add({
          targets: cont,
          scale: 1.45,
          alpha: 0,
          duration: 280,
          onComplete: () => { if (cont && cont.active) cont.destroy(); },
        });

        // 전멸 체크 -> 승리!
        if (this.enemies.every((e) => e.dead)) {
          this.triggerVictory(ex, ey);
        }
      }
      this.emitHudUpdate();
    }

    finishPlayerStrike() {
      if (this.phase !== "striking") return;
      const act = this.getActiveHero();
      if (act) {
        this.matter.body.setVelocity(act.body, { x: 0, y: 0 });
        this.matter.body.setStatic(act.body, true);
        act.isUsingSS = false;
      }
      this.trailPoints = [];
      this.trailGfx.clear();

      if (this.enemies.every((e) => e.dead)) return;

      // 적 턴 카운트다운 처리!
      this.phase = "enemy_turn";
      this.turnCount += 1;
      let totalEnemyDmg = 0;

      this.enemies.forEach((e) => {
        if (e.dead) return;
        e.cd -= 1;
        if (e.isBoss) {
          // 보스 약점 위치 회전!
          e.weakAngle += Math.PI * 0.5;
          if (e.weakMarker) {
            e.weakMarker.setPosition(Math.cos(e.weakAngle) * (e.radius + 2), Math.sin(e.weakAngle) * (e.radius + 2));
          }
        }
        if (e.cd <= 0) {
          e.cd = e.cfg.cd;
          totalEnemyDmg += e.cfg.atk;
          this.spawnRingWave(e.body.position.x, e.body.position.y, 76, 0xef4444);
          this.spawnFloatingText(e.body.position.x, e.body.position.y - 32, `⚔️ -${e.cfg.atk}!`, "#fca5a5", 16);
        }
        e.cdTxt.setText(`${e.cd}`);
      });

      if (totalEnemyDmg > 0) {
        SFX.enemyAttack();
        this.partyHp = Math.max(0, this.partyHp - totalEnemyDmg);
        this.cameras.main.shake(160, 0.01);
      }

      // 2턴마다 회복 ❤️ 하트 스폰 (전략적 회복 루트!)
      if (this.turnCount % 2 === 0 && this.hearts.length < 2) {
        this.spawnHeartOrb();
      }

      this.emitHudUpdate();

      if (this.partyHp <= 0) {
        this.triggerDefeat();
        return;
      }

      // 다음 꼬룡이 턴!
      this.turnIndex = (this.turnIndex + 1) % this.heroes.length;
      const nextAct = this.getActiveHero();
      if (nextAct) nextAct.sp = Math.min(100, nextAct.sp + 20);
      this.phase = "idle";
      this.highlightActiveHero();
      this.emitHudUpdate();
    }

    spawnHeartOrb() {
      const ar = CFG.viewport.arena;
      const hx = ar.left + 90 + Math.random() * (ar.right - ar.left - 180);
      const hy = ar.top + 80 + Math.random() * (ar.bottom - ar.top - 160);
      const cont = this.add.container(hx, hy).setDepth(10);
      cont.add(this.add.circle(0, 0, 15, 0xf43f5e, 0.28).setStrokeStyle(2, 0xfda4af));
      cont.add(this.add.text(0, 0, "❤️", { fontSize: "17px" }).setOrigin(0.5));
      this.tweens.add({ targets: cont, scale: 1.15, duration: 520, yoyo: true, repeat: -1 });
      this.hearts.push({ x: hx, y: hy, container: cont });
    }

    triggerVictory(bx, by) {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "won";
      this.matter.world.engine.timing.timeScale = 1.0;

      const lootTier = STORAGE.rollLootTier();
      this.lootBeam = { x: bx, y: by + 26, colorHex: lootTier.hex, width: 62 };
      this.spawnFloatingText(bx, by - 58, `✨ ${lootTier.name}`, lootTier.color, 20);
      SFX.victory(lootTier.id);

      const cols = [0xfef08a, 0x34d399, 0x38bdf8, 0xf472b6, 0xc084fc, 0xf97316];
      for (let i = 0; i < 65; i += 1) {
        this.confetti.push({
          x: Math.random() * CFG.viewport.width,
          y: -20 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 2.4,
          vy: 2.2 + Math.random() * 3.6,
          w: 6 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          color: cols[i % cols.length],
        });
      }

      const capStage = this.stageCfg;
      const capGold = this.battleGoldEarned;
      this.endDelayTimer = this.time.delayedCall(900, () => {
        this.endDelayTimer = null;
        if (this.phase !== "won") return;
        if (typeof window.onStrikeBattleEnd === "function") {
          window.onStrikeBattleEnd({ won: true, stage: capStage, lootTier, battleGold: capGold });
        }
      });
    }

    triggerDefeat() {
      if (this.phase === "won" || this.phase === "lost") return;
      this.phase = "lost";
      SFX.defeat();
      const capStage = this.stageCfg;
      const capGold = this.battleGoldEarned;
      this.endDelayTimer = this.time.delayedCall(500, () => {
        this.endDelayTimer = null;
        if (this.phase !== "lost") return;
        if (typeof window.onStrikeBattleEnd === "function") {
          window.onStrikeBattleEnd({ won: false, stage: capStage, battleGold: capGold });
        }
      });
    }

    triggerSlowMo(ms) {
      if (this.slowMoTimer) this.slowMoTimer.remove(false);
      this.matter.world.engine.timing.timeScale = 0.45;
      this.slowMoTimer = this.time.delayedCall(ms, () => {
        this.matter.world.engine.timing.timeScale = 1.0;
        this.slowMoTimer = null;
      });
    }

    spawnParticles(x, y, hex, count) {
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 5.2;
        this.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: 3 + Math.random() * 4.5, life: 1, color: hex });
      }
    }

    spawnRingWave(x, y, maxR, hex) {
      const ring = this.add.circle(x, y, 12).setDepth(20);
      ring.setStrokeStyle(4, hex, 0.95);
      ring.setFillStyle(hex, 0.14);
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

    spawnFloatingText(x, y, text, color = "#fef08a", size = 15) {
      const t = this.add.text(x, y, text, {
        fontFamily: "Pretendard, sans-serif",
        fontSize: `${size}px`,
        fontStyle: "bold",
        color,
        stroke: "#020617",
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
        battleGoldEarned: this.battleGoldEarned,
        heroesSp: this.heroes.map((h) => ({ id: h.id, sp: h.sp })),
      });
    }

    update() {
      // 1) 영웅 위치 동기화 & 궤적 + 회복 하트 획득 체크
      const act = this.getActiveHero();
      this.heroes.forEach((h) => {
        if (h.body && h.container) {
          h.container.setPosition(h.body.position.x, h.body.position.y);
        }
      });

      if (this.phase === "striking" && act && act.body) {
        const ax = act.body.position.x;
        const ay = act.body.position.y;
        const trailCol = act.isUsingSS ? 0xfacc15 : (act.stats.aura ? act.stats.aura.glowHex : act.cfg.ringHex);
        this.trailPoints.push({ x: ax, y: ay, color: trailCol, r: act.isUsingSS ? 11 : 7, life: 1 });
        if (this.trailPoints.length > 32) this.trailPoints.shift();

        // 회복 하트 접촉 체크
        for (let i = this.hearts.length - 1; i >= 0; i -= 1) {
          const ht = this.hearts[i];
          if (Math.hypot(ax - ht.x, ay - ht.y) <= act.radius + 18) {
            const healAmt = Math.round(this.partyMaxHp * 0.24);
            this.partyHp = Math.min(this.partyMaxHp, this.partyHp + healAmt);
            SFX.heal();
            this.spawnFloatingText(ht.x, ht.y - 16, `❤️ +${healAmt} HP!`, "#fda4af", 15);
            ht.container.destroy();
            this.hearts.splice(i, 1);
            this.emitHudUpdate();
          }
        }

        // 멈춤 판정 -> 턴 종료
        const spd = Math.hypot(act.body.velocity.x, act.body.velocity.y);
        const elapsed = this.time.now - this.strikeStartAt;
        if ((elapsed > 380 && spd < CFG.physics.stopSpeedThreshold) || elapsed > CFG.physics.maxTurnMs) {
          this.finishPlayerStrike();
        }
      }

      // 2) 궤적 렌더링
      this.trailGfx.clear();
      for (let i = this.trailPoints.length - 1; i >= 0; i -= 1) {
        const pt = this.trailPoints[i];
        pt.life -= 0.055;
        if (pt.life <= 0) { this.trailPoints.splice(i, 1); continue; }
        this.trailGfx.fillStyle(pt.color, pt.life * 0.55);
        this.trailGfx.fillCircle(pt.x, pt.y, pt.r * pt.life);
      }

      // 3) 우정 콤보 탄막(유도탄 / 8방향 도넛) 이동 & 명중!
      for (let i = this.subProjectiles.length - 1; i >= 0; i -= 1) {
        const sp = this.subProjectiles[i];
        sp.life -= 1;
        if (sp.kind === "homing" && sp.target && !sp.target.dead) {
          const dx = sp.target.body.position.x - sp.x;
          const dy = sp.target.body.position.y - sp.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          sp.vx = sp.vx * 0.84 + (dx / d) * 3.1;
          sp.vy = sp.vy * 0.84 + (dy / d) * 3.1;
        }
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.gfx.setPosition(sp.x, sp.y);

        let hit = false;
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.body.position.x - sp.x, e.body.position.y - sp.y) <= e.radius + 11) {
            this.comboCount += 1;
            const { mult } = STORAGE.getElementMultiplier(sp.element, e.cfg.element);
            const dmg = Math.round(sp.dmg * mult);
            this.damageEnemy(e, dmg, false, false, `${sp.kind === "homing" ? "💧" : "🍩"}${dmg}`, sp.kind === "homing" ? "#7dd3fc" : "#f9a8d4");
            hit = true;
            break;
          }
        }
        const ar = CFG.viewport.arena;
        const out = sp.x < ar.left - 10 || sp.x > ar.right + 10 || sp.y < ar.top - 10 || sp.y > ar.bottom + 10;
        if (hit || out || sp.life <= 0) {
          sp.gfx.destroy();
          this.subProjectiles.splice(i, 1);
        }
      }

      // 4) 레이저 빔 렌더링
      this.beamGfx.clear();
      for (let i = this.beams.length - 1; i >= 0; i -= 1) {
        const b = this.beams[i];
        b.life -= 0.055;
        if (b.life <= 0) { this.beams.splice(i, 1); continue; }
        const len = 980;
        const dx = Math.cos(b.angle) * len;
        const dy = Math.sin(b.angle) * len;
        this.beamGfx.lineStyle(b.width * b.life, b.color, b.life * 0.52);
        this.beamGfx.beginPath();
        this.beamGfx.moveTo(b.x - dx, b.y - dy);
        this.beamGfx.lineTo(b.x + dx, b.y + dy);
        this.beamGfx.strokePath();

        this.beamGfx.lineStyle(b.width * 0.42 * b.life, 0xfef9c3, b.life * 0.95);
        this.beamGfx.beginPath();
        this.beamGfx.moveTo(b.x - dx, b.y - dy);
        this.beamGfx.lineTo(b.x + dx, b.y + dy);
        this.beamGfx.strokePath();
      }

      // 5) 파티클 / 빛기둥 / 색종이
      this.fxGfx.clear();
      if (this.lootBeam) {
        const lb = this.lootBeam;
        this.fxGfx.fillStyle(lb.colorHex, 0.25);
        this.fxGfx.fillRect(lb.x - lb.width * 0.75, 0, lb.width * 1.5, lb.y);
        this.fxGfx.fillStyle(lb.colorHex, 0.56);
        this.fxGfx.fillRect(lb.x - lb.width * 0.3, 0, lb.width * 0.6, lb.y);
        this.fxGfx.fillStyle(0xffffff, 0.78);
        this.fxGfx.fillRect(lb.x - 6, 0, 12, lb.y);
      }
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= 0.04;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        this.fxGfx.fillStyle(p.color, p.life);
        this.fxGfx.fillCircle(p.x, p.y, p.size * p.life);
      }
      for (let i = this.confetti.length - 1; i >= 0; i -= 1) {
        const c = this.confetti[i];
        c.x += c.vx;
        c.y += c.vy;
        if (c.y > CFG.viewport.height + 40) { this.confetti.splice(i, 1); continue; }
        this.fxGfx.fillStyle(c.color, 0.95);
        this.fxGfx.fillRect(c.x - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h);
      }
    }
  }

  window.StrikeArenaSceneClass = StrikeArenaScene;
})();
