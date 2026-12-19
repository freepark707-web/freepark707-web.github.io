(() => {
  "use strict";

  const CFG = window.SURV_CONFIG;
  const SFX = window.SURV_SFX;
  const TILE_W = 760;
  const TILE_H = 1351;
  const WORLD_W = TILE_W * 3;
  const WORLD_H = TILE_H * 2;

  // snow_village_arena.jpg (756x1344)의 실제 건물·울타리·나무·상자 픽셀 좌표 100% 정밀 매핑!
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

  function buildAllWorldColliders() {
    const out = [];
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        // col=1, row=0 타일이 원본 그대로(우상단 오두막!)가 되도록 미러 패리티 정렬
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
    constructor(canvas, radarCanvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.radarCanvas = radarCanvas;
      this.rctx = radarCanvas ? radarCanvas.getContext("2d") : null;
      this.cb = callbacks || {};

      this.worldColliders = buildAllWorldColliders();
      this.crates = [];
      this.wallBumpCd = 0;

      this.imgs = {};
      this.loadImage("arena", "assets/art/snow_village_arena.jpg");
      this.loadImage("duck", "assets/art/enemy_snow_duck.png");
      this.loadImage("boss", "assets/art/enemy_frost_boss.png");
      CFG.heroes.forEach((h) => this.loadImage(`hero_${h.id}`, h.imagePath));

      this.mode = "lobby"; // lobby | playing | levelup | paused | gameover
      this.saveState = window.SURV_STORAGE.load();
      this.hero = CFG.heroes.find((h) => h.id === this.saveState.heroId) || CFG.heroes[0];

      // 플레이어 상태 (중앙 타일 col=1, row=0의 눈길 중앙 개활지에 배치!)
      this.px = TILE_W * 1.5;
      this.py = TILE_H * 0.5;
      this.facingAngle = 0;
      this.facingLeft = false;
      this.hp = this.hero.maxHp;
      this.maxHp = this.hero.maxHp;
      this.energy = 100;
      this.maxEnergy = 100;
      this.level = 1;
      this.exp = 0;
      this.expNeed = 90;
      this.kills = 0;
      this.elapsed = 0;
      this.waveIdx = 0;
      this.bossSpawnedWave = {};

      // 조작 상태
      this.moveVec = { x: 0, y: 0 };
      this.keys = {};
      this.fireHeld = false;
      this.dashTimer = 0;
      this.dashDir = { x: 1, y: 0 };
      this.invulnTimer = 0;
      this.walkPhase = 0;

      // 무기 & 로그라이크 스킬 상태
      this.skillLevels = { main_up: 1 };
      this.activeSlots = ["main_up"];
      this.mainCd = 0;
      this.scatterCd = 0;
      this.novaCd = 0;
      this.missileCd = 0;
      this.orbitAngle = 0;
      this.flameActive = false;
      this.flameSoundCd = 0;

      // 월드 엔티티
      this.enemies = [];
      this.bullets = [];
      this.gems = [];
      this.particles = [];
      this.lightningArcs = [];
      this.floatTexts = [];
      this.ghosts = [];
      this.snowflakes = [];
      this.spawnTimer = 0;
      this.shakeTimer = 0;
      this.hitFlash = 0;
      this.bannerText = "";
      this.bannerTimer = 0;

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
      this.lastAt = performance.now();
      this.hudAccum = 0;
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }

    loadImage(key, src) {
      const im = new Image();
      im.src = src;
      this.imgs[key] = im;
    }

    resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.vw = window.innerWidth || 420;
      this.vh = window.innerHeight || 840;
      this.dpr = dpr;
      this.canvas.width = Math.round(this.vw * dpr);
      this.canvas.height = Math.round(this.vh * dpr);
    }

    selectHero(heroId) {
      const found = CFG.heroes.find((h) => h.id === heroId);
      if (found) {
        this.hero = found;
        this.saveState.heroId = heroId;
        window.SURV_STORAGE.save(this.saveState);
      }
    }

    isPointBlocked(x, y, pad = 26) {
      if (x < 60 || x > WORLD_W - 60 || y < 60 || y > WORLD_H - 60) return true;
      for (const c of this.worldColliders) {
        if (x + pad > c.x && x - pad < c.x + c.w && y + pad > c.y && y - pad < c.y + c.h) {
          return true;
        }
      }
      return false;
    }

    // 원(캐릭터/적) vs 사각형(오두막·울타리·나무·상자) 부드러운 슬라이딩 충돌 해결!
    resolveCircleVsColliders(ent, radius, includeCrates = true) {
      let collided = false;
      for (const c of this.worldColliders) {
        const closestX = Math.max(c.x, Math.min(ent.x, c.x + c.w));
        const closestY = Math.max(c.y, Math.min(ent.y, c.y + c.h));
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
            // 중심이 사각형 내부에 들어갔을 때 가장 가까운 벽 밖으로 밀어냄
            const dl = Math.abs(ent.x - c.x);
            const dr = Math.abs(c.x + c.w - ent.x);
            const dt = Math.abs(ent.y - c.y);
            const db = Math.abs(c.y + c.h - ent.y);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) ent.x = c.x - radius;
            else if (m === dr) ent.x = c.x + c.w + radius;
            else if (m === dt) ent.y = c.y - radius;
            else ent.y = c.y + c.h + radius;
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
      while (this.crates.length < 14 && tries < 220) {
        tries += 1;
        const cx = 140 + Math.random() * (WORLD_W - 280);
        const cy = 140 + Math.random() * (WORLD_H - 280);
        if (Math.hypot(cx - this.px, cy - this.py) < 170) continue;
        if (this.isPointBlocked(cx, cy, 42)) continue;
        if (this.crates.some((o) => Math.hypot(o.x - cx, o.y - cy) < 150)) continue;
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
        const r = Math.random();
        if (r < 0.48) {
          this.gems.push({ kind: "medkit", x: cr.x, y: cr.y, val: Math.round(this.maxHp * 0.25) });
        } else if (r < 0.72) {
          this.gems.push({ kind: "magnet", x: cr.x, y: cr.y, val: 1 });
        } else {
          for (let i = 0; i < 3; i += 1) {
            this.gems.push({ kind: "exp", x: cr.x + (i - 1) * 16, y: cr.y, val: 38 });
          }
        }
        this.floatTexts.push({ x: cr.x, y: cr.y - 26, text: "📦 보급 상자 파괴!", color: "#fef08a", life: 1.0 });
      }
    }

    startGame() {
      SFX.unlock();
      this.mode = "playing";
      this.px = TILE_W * 1.5;
      this.py = TILE_H * 0.5;
      this.facingAngle = 0.25;
      this.facingLeft = false;
      this.maxHp = this.hero.maxHp;
      this.hp = this.maxHp;
      this.energy = 100;
      this.level = 1;
      this.exp = 0;
      this.expNeed = 85;
      this.kills = 0;
      this.elapsed = 0;
      this.waveIdx = 0;
      this.bossSpawnedWave = {};

      this.skillLevels = { main_up: 1 };
      this.activeSlots = ["main_up"];
      this.mainCd = 0;
      this.scatterCd = 0.6;
      this.novaCd = 1.0;
      this.missileCd = 1.2;
      this.dashTimer = 0;
      this.invulnTimer = 0.8;
      this.shakeTimer = 0;
      this.hitFlash = 0;

      this.enemies = [];
      this.bullets = [];
      this.gems = [];
      this.particles = [];
      this.lightningArcs = [];
      this.floatTexts = [];
      this.ghosts = [];
      this.spawnTimer = 0.1;

      this.spawnSupplyCrates();

      // 시작하자마자 개활지 사방에서 좀비 오리 10마리가 몰려오며 바로 화염방사 액션 시작!!
      let spawned = 0;
      for (let i = 0; i < 24 && spawned < 10; i += 1) {
        const ang = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.35;
        const dist = 195 + Math.random() * 110;
        const ex = this.px + Math.cos(ang) * dist;
        const ey = this.py + Math.sin(ang) * dist;
        if (!this.isPointBlocked(ex, ey, 30)) {
          this.spawnEnemyAt(ex, ey, false);
          spawned += 1;
        }
      }

      this.showBanner(`🔥 ${this.hero.name} 출격! 몰려오는 오리 군단을 쓸어버려라!`, 2.6);
      this.emitHud();
    }

    showBanner(text, dur = 2.4) {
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
      if (Math.hypot(mv.x, mv.y) > 0.1) {
        this.dashDir = { x: mv.x, y: mv.y };
      } else {
        this.dashDir = { x: Math.cos(this.facingAngle), y: Math.sin(this.facingAngle) };
      }
      SFX.dash();
      this.spawnBurst(this.px, this.py, "#38bdf8", 14);
      return true;
    }

    getMoveDirection() {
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

    spawnEnemyAt(x, y, isBoss) {
      const wCfg = CFG.waves[this.waveIdx] || CFG.waves[0];
      const ent = {
        x: Math.max(70, Math.min(WORLD_W - 70, x)),
        y: Math.max(70, Math.min(WORLD_H - 70, y)),
      };
      const radius = isBoss ? 46 : 24;
      this.resolveCircleVsColliders(ent, radius + 6, true);
      const baseHp = isBoss ? 2400 : 120;
      const hp = Math.round(baseHp * wCfg.hpMult);
      this.enemies.push({
        x: ent.x,
        y: ent.y,
        isBoss,
        radius,
        hp,
        maxHp: hp,
        speed: (isBoss ? 1.85 : 1.7 + Math.random() * 0.55) * wCfg.spdMult,
        damage: isBoss ? 420 : 165,
        hitCd: 0,
        slowTimer: 0,
        hurtFlash: 0,
        wobble: Math.random() * Math.PI * 2,
      });
    }

    spawnWaveEnemy(isBoss) {
      const rad = Math.max(this.vw, this.vh) * 0.54 + 65;
      let sx = this.px + rad;
      let sy = this.py;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const ang = Math.random() * Math.PI * 2;
        const cx = this.px + Math.cos(ang) * rad;
        const cy = this.py + Math.sin(ang) * rad;
        if (!this.isPointBlocked(cx, cy, isBoss ? 52 : 28)) {
          sx = cx;
          sy = cy;
          break;
        }
      }
      this.spawnEnemyAt(sx, sy, isBoss);
      if (isBoss) {
        SFX.bossWarn();
        this.shakeTimer = 0.4;
        this.showBanner("⚠️ 거대 프로스트 예티 보스 출현!!", 3.0);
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

    damageEnemy(e, dmg, knockX = 0, knockY = 0, chill = false) {
      if (e.hp <= 0) return;
      e.hp -= dmg;
      e.hurtFlash = 0.12;
      if (chill) e.slowTimer = 1.6;
      const kScale = e.isBoss ? 0.25 : 1.0;
      e.x += knockX * kScale;
      e.y += knockY * kScale;

      if (e.hp <= 0) {
        this.kills += 1;
        SFX.kill();
        this.spawnBurst(e.x, e.y, e.isBoss ? "#facc15" : "#86efac", e.isBoss ? 30 : 10);

        // 경험치 보석 & 가끔 회복 팩/자석 드롭!
        const gemCount = e.isBoss ? 10 : 1;
        for (let i = 0; i < gemCount; i += 1) {
          this.gems.push({
            kind: "exp",
            x: e.x + (Math.random() - 0.5) * (e.isBoss ? 70 : 12),
            y: e.y + (Math.random() - 0.5) * (e.isBoss ? 70 : 12),
            val: e.isBoss ? 48 : 26,
          });
        }
        if (e.isBoss || Math.random() < 0.065) {
          this.gems.push({ kind: "medkit", x: e.x, y: e.y, val: Math.round(this.maxHp * 0.22) });
        } else if (Math.random() < 0.03) {
          this.gems.push({ kind: "magnet", x: e.x, y: e.y, val: 1 });
        }
      }
    }

    grantExp(amount) {
      this.exp += amount;
      if (this.exp >= this.expNeed) {
        this.exp -= this.expNeed;
        this.level += 1;
        this.expNeed = Math.round(this.expNeed * 1.24 + 30);
        SFX.levelUp();
        this.openLevelUpChoices();
      }
    }

    openLevelUpChoices() {
      this.mode = "levelup";
      const pool = CFG.skills.filter((s) => (this.skillLevels[s.id] || 0) < s.maxLv);
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const picks = shuffled.slice(0, 3).map((s) => ({
        ...s,
        nextLv: (this.skillLevels[s.id] || 0) + 1,
      }));
      this.emitHud();
      if (typeof this.cb.onLevelUp === "function") {
        this.cb.onLevelUp(this.level, picks);
      }
    }

    applySkillChoice(skillId) {
      const cur = this.skillLevels[skillId] || 0;
      this.skillLevels[skillId] = cur + 1;
      if (!this.activeSlots.includes(skillId) && skillId !== "heal" && skillId !== "haste") {
        if (this.activeSlots.length < 3) this.activeSlots.push(skillId);
      }
      if (skillId === "heal") {
        this.maxHp += 600;
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.4));
        SFX.heal();
        this.floatTexts.push({ x: this.px, y: this.py - 56, text: "❤️ HP 대폭 회복!", color: "#86efac", life: 1.1 });
      }
      this.mode = "playing";
      this.lastAt = performance.now();
      this.invulnTimer = Math.max(this.invulnTimer, 0.7);
      this.emitHud();
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 4.8;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 3 + Math.random() * 4.5,
          color,
          life: 1,
        });
      }
    }

    update(dtSec) {
      const dt60 = dtSec * 60;

      // 눈발은 로비에서도 계속 우아하게 내림!
      for (const sf of this.snowflakes) {
        sf.x += sf.vx * dt60;
        sf.y += sf.vy * dt60;
        if (sf.y > this.vh + 20) { sf.y = -15; sf.x = Math.random() * (this.vw + 120); }
        if (sf.x < -20) sf.x = this.vw + 20;
      }

      if (this.mode !== "playing") return;

      this.elapsed += dtSec;
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dtSec);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dtSec);
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dtSec * 2.2);
      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dtSec);

      // 에너지 자동 회복
      const hasteLv = this.skillLevels.haste || 0;
      this.energy = Math.min(this.maxEnergy, this.energy + CFG.world.energyRegen * (1 + hasteLv * 0.25) * dtSec);

      // 웨이브 진행 체크
      for (let i = CFG.waves.length - 1; i >= 0; i -= 1) {
        if (this.elapsed >= CFG.waves[i].startSec) {
          if (i !== this.waveIdx) {
            this.waveIdx = i;
            const w = CFG.waves[i];
            this.showBanner(w.title, 2.8);
            if (w.spawnBoss && !this.bossSpawnedWave[w.wave]) {
              this.bossSpawnedWave[w.wave] = true;
              this.spawnWaveEnemy(true);
            }
          }
          break;
        }
      }

      // 1) 플레이어 360° 이동 / 대시 + 건물·울타리·나무·상자 실물 충돌!
      if (this.wallBumpCd > 0) this.wallBumpCd -= dtSec;
      const mv = this.getMoveDirection();
      const playerEnt = { x: this.px, y: this.py };
      if (this.dashTimer > 0) {
        this.dashTimer = Math.max(0, this.dashTimer - dtSec);
        playerEnt.x += this.dashDir.x * CFG.world.dashSpeed * dt60;
        playerEnt.y += this.dashDir.y * CFG.world.dashSpeed * dt60;
        this.ghosts.push({ x: this.px, y: this.py, left: this.facingLeft, life: 0.65 });
      } else if (Math.hypot(mv.x, mv.y) > 0.05) {
        const spd = this.hero.speed * (1 + hasteLv * 0.12);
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

      // 2) 자동 타겟팅 & 시그니처 주무기 (스샷의 그 네온 화염방사기!!)
      const nearest = this.findNearestEnemy(480);
      if (nearest) {
        this.facingAngle = Math.atan2(nearest.y - this.py, nearest.x - this.px);
        this.facingLeft = Math.cos(this.facingAngle) < -0.1;
      } else if (Math.hypot(mv.x, mv.y) > 0.1) {
        this.facingAngle = Math.atan2(mv.y, mv.x);
      }

      const mainLv = this.skillLevels.main_up || 1;
      const overdrive = this.fireHeld ? 1.38 : 1.0;
      this.flameActive = false;

      if (this.hero.weaponType === "flamethrower") {
        // 🔥 네온 화염방사기 (근처 적 있거나 사격 버튼 꾹 누르면 실시간 방사!)
        if (nearest || this.fireHeld) {
          this.flameActive = true;
          this.mainCd -= dtSec;
          this.flameSoundCd -= dtSec;
          if (this.flameSoundCd <= 0) {
            this.flameSoundCd = 0.16;
            SFX.flame();
          }
          const range = (220 + mainLv * 24) * (this.fireHeld ? 1.18 : 1.0);
          const halfArc = 0.44 + mainLv * 0.04;
          // 실시간 화염 연기 파티클
          if (Math.random() < 0.85) {
            const ang = this.facingAngle + (Math.random() - 0.5) * halfArc * 1.6;
            const spd = 6.5 + Math.random() * 5.5;
            this.particles.push({
              x: this.px + Math.cos(this.facingAngle) * 24,
              y: this.py - 8 + Math.sin(this.facingAngle) * 24,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              r: 7 + Math.random() * 9,
              color: Math.random() < 0.35 ? "#fef08a" : "#4ade80",
              life: 0.72,
              isFlame: true,
            });
          }
          if (this.mainCd <= 0) {
            this.mainCd = 0.13 / overdrive;
            const dmg = Math.round((38 + mainLv * 16) * overdrive);
            for (const e of this.enemies) {
              const dx = e.x - this.px;
              const dy = e.y - this.py;
              const d = Math.hypot(dx, dy);
              if (d <= range + e.radius) {
                let diff = Math.atan2(dy, dx) - this.facingAngle;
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
                let diff = Math.atan2(dy, dx) - this.facingAngle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                if (Math.abs(diff) <= halfArc) this.damageCrate(cr, dmg);
              }
            }
          }
        }
      } else {
        this.mainCd -= dtSec;
        if (this.mainCd <= 0 && (nearest || this.fireHeld)) {
          if (this.hero.weaponType === "shotgun") {
            this.mainCd = 0.48 / overdrive;
            SFX.shoot();
            const pellets = 4 + Math.min(3, mainLv);
            const dmg = Math.round((46 + mainLv * 18) * overdrive);
            for (let i = 0; i < pellets; i += 1) {
              const spread = ((i / (pellets - 1)) - 0.5) * 0.65;
              const a = this.facingAngle + spread;
              this.bullets.push({
                kind: "ice", x: this.px, y: this.py - 8,
                vx: Math.cos(a) * 12, vy: Math.sin(a) * 12,
                r: 8, dmg, chill: true, life: 0.65,
              });
            }
          } else if (this.hero.weaponType === "lightning") {
            this.mainCd = 0.56 / overdrive;
            SFX.shoot();
            const dmg = Math.round((78 + mainLv * 28) * overdrive);
            const targets = [...this.enemies]
              .sort((a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py))
              .slice(0, 2 + mainLv);
            targets.forEach((t) => {
              if (Math.hypot(t.x - this.px, t.y - this.py) < 360) {
                this.damageEnemy(t, dmg, 0, 0, false);
                this.lightningArcs.push({ x1: this.px, y1: this.py - 16, x2: t.x, y2: t.y - 12, life: 0.24 });
              }
            });
          } else {
            // bazooka (뚱룡이 도넛 로켓!)
            this.mainCd = 0.68 / overdrive;
            SFX.shoot();
            const dmg = Math.round((115 + mainLv * 38) * overdrive);
            this.bullets.push({
              kind: "donut", x: this.px, y: this.py - 8,
              vx: Math.cos(this.facingAngle) * 10.5, vy: Math.sin(this.facingAngle) * 10.5,
              r: 14, dmg, splash: 115 + mainLv * 12, life: 1.1,
            });
          }
        }
      }

      // 3) 로그라이크 보조 스킬 (산탄포 / 회전 오브 / 연쇄 벼락 / 유도 미사일)
      const scatterLv = this.skillLevels.scatter || 0;
      if (scatterLv > 0) {
        this.scatterCd -= dtSec;
        if (this.scatterCd <= 0 && nearest) {
          this.scatterCd = Math.max(0.45, 1.05 - scatterLv * 0.11);
          const a0 = Math.atan2(nearest.y - this.py, nearest.x - this.px);
          for (let i = -1; i <= 1; i += 1) {
            const a = a0 + i * 0.24;
            this.bullets.push({
              kind: "gold", x: this.px, y: this.py - 8,
              vx: Math.cos(a) * 13, vy: Math.sin(a) * 13,
              r: 7, dmg: 55 + scatterLv * 22, life: 0.75,
            });
          }
        }
      }

      const orbitLv = this.skillLevels.orbit || 0;
      if (orbitLv > 0) {
        this.orbitAngle += (3.2 + orbitLv * 0.35) * dtSec;
        const count = 1 + orbitLv;
        const orbR = 92;
        for (let i = 0; i < count; i += 1) {
          const a = this.orbitAngle + (Math.PI * 2 * i) / count;
          const ox = this.px + Math.cos(a) * orbR;
          const oy = this.py - 8 + Math.sin(a) * orbR;
          for (const e of this.enemies) {
            if (e.hitCd <= 0 && Math.hypot(e.x - ox, e.y - oy) < e.radius + 16) {
              e.hitCd = 0.28;
              this.damageEnemy(e, 65 + orbitLv * 24, (e.x - ox) * 0.3, (e.y - oy) * 0.3, false);
            }
          }
        }
      }

      const novaLv = this.skillLevels.nova || 0;
      if (novaLv > 0) {
        this.novaCd -= dtSec;
        if (this.novaCd <= 0 && this.enemies.length > 0) {
          this.novaCd = Math.max(1.2, 2.5 - novaLv * 0.24);
          const targets = [...this.enemies].sort(() => Math.random() - 0.5).slice(0, 2 + novaLv);
          targets.forEach((t) => {
            if (Math.hypot(t.x - this.px, t.y - this.py) < 420) {
              this.damageEnemy(t, 120 + novaLv * 45, 0, 0, false);
              this.lightningArcs.push({ x1: this.px, y1: this.py - 20, x2: t.x, y2: t.y - 10, life: 0.3 });
            }
          });
        }
      }

      const missileLv = this.skillLevels.missile || 0;
      if (missileLv > 0) {
        this.missileCd -= dtSec;
        if (this.missileCd <= 0 && nearest) {
          this.missileCd = Math.max(0.85, 1.9 - missileLv * 0.18);
          const a = Math.atan2(nearest.y - this.py, nearest.x - this.px);
          this.bullets.push({
            kind: "donut", x: this.px, y: this.py - 12,
            vx: Math.cos(a) * 10, vy: Math.sin(a) * 10,
            r: 12, dmg: 135 + missileLv * 45, splash: 110, life: 1.2,
          });
        }
      }

      // 4) 적 웨이브 지속 스폰
      const wCfg = CFG.waves[this.waveIdx] || CFG.waves[0];
      this.spawnTimer -= dtSec;
      if (this.spawnTimer <= 0 && this.enemies.length < wCfg.maxAlive) {
        this.spawnTimer = wCfg.spawnInterval;
        this.spawnWaveEnemy(false);
      }

      // 5) 탄환 이동 & 건물·보급상자·적 충돌
      for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
        const b = this.bullets[i];
        b.life -= dtSec;
        b.x += b.vx * dt60;
        b.y += b.vy * dt60;

        let hit = false;
        // 건물/나무 벽에 부딪히면 눈보라 파편 튀며 멈춤!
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
            if (e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.r) {
              if (b.splash) {
                SFX.boom();
                this.spawnBurst(b.x, b.y, "#f472b6", 18);
                for (const other of this.enemies) {
                  if (other.hp > 0 && Math.hypot(other.x - b.x, other.y - b.y) <= b.splash + other.radius) {
                    this.damageEnemy(other, b.dmg, 0, 0, false);
                  }
                }
              } else {
                this.damageEnemy(e, b.dmg, b.vx * 0.4, b.vy * 0.4, !!b.chill);
              }
              hit = true;
              break;
            }
          }
        }
        if (hit || b.life <= 0) this.bullets.splice(i, 1);
      }

      // 파괴된 보급 상자 정리 & 피격 플래시 감소
      for (let i = this.crates.length - 1; i >= 0; i -= 1) {
        if (this.crates[i].hp <= 0) { this.crates.splice(i, 1); continue; }
        if (this.crates[i].hurtFlash > 0) this.crates[i].hurtFlash -= dtSec;
      }

      // 6) 적 AI 이동 & 건물·울타리 우회 충돌 & 군집 분리 & 플레이어 충돌
      for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
        const e = this.enemies[i];
        if (e.hp <= 0) { this.enemies.splice(i, 1); continue; }
        if (e.hitCd > 0) e.hitCd -= dtSec;
        if (e.hurtFlash > 0) e.hurtFlash -= dtSec;
        if (e.slowTimer > 0) e.slowTimer -= dtSec;
        e.wobble += dtSec * (e.isBoss ? 6 : 9.5);

        const dx = this.px - e.x;
        const dy = this.py - e.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const spd = e.speed * (e.slowTimer > 0 ? 0.5 : 1.0);
        e.x += (dx / dist) * spd * dt60;
        e.y += (dy / dist) * spd * dt60;

        // 적도 오두막·울타리·나무에 막혀 자연스럽게 벽 타고 돌아옴!
        this.resolveCircleVsColliders(e, e.radius, true);

        // 적끼리 가볍게 밀어내기 (떼거지 입체감!)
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

        // 플레이어 피격
        const postDist = Math.hypot(this.px - e.x, this.py - e.y);
        if (postDist < e.radius + 22 && this.invulnTimer <= 0) {
          this.hp = Math.max(0, this.hp - e.damage);
          this.invulnTimer = 0.55;
          this.hitFlash = 0.45;
          this.shakeTimer = 0.2;
          SFX.hit();
          this.floatTexts.push({ x: this.px, y: this.py - 52, text: `-${e.damage}`, color: "#fca5a5", life: 0.9 });
          if (this.hp <= 0) {
            this.triggerGameOver();
            return;
          }
        }
      }

      // 7) 보석 / 구급상자 / 자석 흡입
      for (let i = this.gems.length - 1; i >= 0; i -= 1) {
        const g = this.gems[i];
        const dx = this.px - g.x;
        const dy = this.py - g.y;
        const d = Math.hypot(dx, dy);
        if (d < CFG.world.pickupRadius || g.magnetPull) {
          const pullSpd = g.magnetPull ? 15 : 10;
          g.x += (dx / Math.max(1, d)) * pullSpd * dt60;
          g.y += (dy / Math.max(1, d)) * pullSpd * dt60;
        }
        if (d < 30) {
          if (g.kind === "exp") {
            SFX.gem();
            this.grantExp(g.val);
          } else if (g.kind === "medkit") {
            this.hp = Math.min(this.maxHp, this.hp + g.val);
            SFX.heal();
            this.floatTexts.push({ x: this.px, y: this.py - 50, text: `➕ +${g.val}`, color: "#86efac", life: 1.0 });
          } else if (g.kind === "magnet") {
            SFX.levelUp();
            this.gems.forEach((x) => { if (x.kind === "exp") x.magnetPull = true; });
            this.floatTexts.push({ x: this.px, y: this.py - 50, text: "🧲 전체 보석 흡입!!", color: "#38bdf8", life: 1.1 });
          }
          this.gems.splice(i, 1);
          if (this.mode !== "playing") return;
        }
      }

      // 8) 파티클 / 잔상 / 번개 / 텍스트 감소
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx * dt60;
        p.y += p.vy * dt60;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.life -= (p.isFlame ? 0.055 : 0.04) * dt60;
        if (p.life <= 0) this.particles.splice(i, 1);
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
        ft.y -= 1.2 * dt60;
        ft.life -= dtSec * 1.1;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      this.hudAccum += dtSec;
      if (this.hudAccum >= 0.07) {
        this.hudAccum = 0;
        this.emitHud();
      }
    }

    triggerGameOver() {
      if (this.mode === "gameover") return;
      this.mode = "gameover";
      SFX.gameOver();
      const timeInt = Math.floor(this.elapsed);
      const { isNewBest } = window.SURV_STORAGE.recordResult(this.saveState, this.kills, timeInt, this.level);
      this.emitHud();
      if (typeof this.cb.onGameOver === "function") {
        this.cb.onGameOver({
          kills: this.kills,
          timeSec: timeInt,
          level: this.level,
          wave: this.waveIdx + 1,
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

      // 카메라 추적 + 미세 흔들림
      const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 : 0;
      const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 : 0;
      const camX = this.px - vw * 0.5 + shakeX;
      const camY = this.py - vh * 0.5 + shakeY;

      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      ctx.translate(-camX, -camY);

      // 1) 3D 눈 덮인 숲 마을 맵 (col=1, row=0 원본 정렬 + 미러 Ping-Pong 타일링!)
      const arena = this.imgs.arena;
      if (arena && arena.complete && arena.naturalWidth > 0) {
        const tw = TILE_W;
        const th = TILE_H;
        const colStart = Math.floor(camX / tw) - 1;
        const colEnd = Math.floor((camX + vw) / tw) + 1;
        const rowStart = Math.floor(camY / th) - 1;
        const rowEnd = Math.floor((camY + vh) / th) + 1;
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

      // 월드 외곽 경계 눈 울타리 표시
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 8;
      ctx.strokeRect(40, 40, WORLD_W - 80, WORLD_H - 80);

      // 2) 바닥 드롭 아이템 (EXP 보석 / 구급상자 / 자석)
      for (const g of this.gems) {
        if (g.x < camX - 40 || g.x > camX + vw + 40 || g.y < camY - 40 || g.y > camY + vh + 40) continue;
        const bob = Math.sin(this.elapsed * 7 + g.x * 0.05) * 3;
        ctx.save();
        if (g.kind === "exp") {
          ctx.fillStyle = "rgba(56,189,248,0.35)";
          ctx.beginPath();
          ctx.arc(g.x, g.y + bob, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.moveTo(g.x, g.y - 9 + bob);
          ctx.lineTo(g.x + 7, g.y + bob);
          ctx.lineTo(g.x, g.y + 9 + bob);
          ctx.lineTo(g.x - 7, g.y + bob);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else {
          ctx.fillStyle = g.kind === "medkit" ? "#22c55e" : "#3b82f6";
          ctx.beginPath();
          ctx.arc(g.x, g.y + bob, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.font = "15px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(g.kind === "medkit" ? "➕" : "🧲", g.x, g.y + bob + 1);
        }
        ctx.restore();
      }

      // 3) 스샷 시그니처: 유기적 뭉게뭉게 네온 화염방사 플라즈마 빔 (Additive Glow!)
      if (this.flameActive && this.mode === "playing") {
        const mainLv = this.skillLevels.main_up || 1;
        const range = (225 + mainLv * 24) * (this.fireHeld ? 1.18 : 1.0);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.translate(this.px, this.py - 12);
        ctx.rotate(this.facingAngle);

        // 7개의 부드러운 발광 플라즈마 구름을 사거리 따라 겹쳐 진짜 화염방사 질감 구현!
        for (let step = 1; step <= 7; step += 1) {
          const t = step / 7;
          const dist = 18 + t * (range - 26);
          const sway = Math.sin(this.elapsed * 22 - step * 1.1) * (5 + t * 14);
          const rad = 16 + t * (46 + mainLv * 4);
          const grad = ctx.createRadialGradient(dist, sway, 2, dist, sway, rad);
          grad.addColorStop(0, t < 0.45 ? "rgba(254, 249, 195, 0.85)" : "rgba(187, 247, 208, 0.72)");
          grad.addColorStop(0.5, "rgba(74, 222, 128, 0.42)");
          grad.addColorStop(1, "rgba(34, 197, 94, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(dist, sway, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4) 대시 잔상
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

      // 5) Y좌표 깊이 정렬 렌더링 (플레이어 + 좀비 오리 + 보스 + 파괴 가능한 보급 상자!)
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

      // 6) 회전 플라즈마 오브
      const orbitLv = this.skillLevels.orbit || 0;
      if (orbitLv > 0 && this.mode === "playing") {
        const count = 1 + orbitLv;
        for (let i = 0; i < count; i += 1) {
          const a = this.orbitAngle + (Math.PI * 2 * i) / count;
          const ox = this.px + Math.cos(a) * 92;
          const oy = this.py - 8 + Math.sin(a) * 92;
          ctx.save();
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.arc(ox, oy, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 7) 탄환 & 번개
      for (const b of this.bullets) {
        ctx.save();
        ctx.fillStyle = b.kind === "ice" ? "#38bdf8" : b.kind === "donut" ? "#f472b6" : "#facc15";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
      for (const arc of this.lightningArcs) {
        ctx.save();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        ctx.lineTo((arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 24, (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 24);
        ctx.lineTo(arc.x2, arc.y2);
        ctx.stroke();
        ctx.restore();
      }

      // 8) 화염/폭발 파티클
      for (const p of this.particles) {
        ctx.save();
        if (p.isFlame) ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 9) 데미지 / 알림 텍스트
      ctx.textAlign = "center";
      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.font = "900 16px Pretendard, sans-serif";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();

      // 10) 스크린 스페이스 눈보라 + 비네팅 + 배너 + 피격 플래시
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      for (const sf of this.snowflakes) {
        ctx.beginPath();
        ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.bannerTimer > 0 && this.bannerText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.bannerTimer * 1.8);
        ctx.font = "900 14px Pretendard, sans-serif";
        const tw = Math.min(vw - 28, ctx.measureText(this.bannerText).width + 30);
        const bx = vw * 0.5 - tw * 0.5;
        const by = vh < 500 ? 54 : 138;
        ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
        this.roundRect(ctx, bx, by, tw, 32, 16);
        ctx.fill();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        this.roundRect(ctx, bx, by, tw, 32, 16);
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.textAlign = "center";
        ctx.fillText(this.bannerText, vw * 0.5, by + 21);
        ctx.restore();
      }

      if (this.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${this.hitFlash})`;
        ctx.fillRect(0, 0, vw, vh);
      }

      // 11) 우상단 실시간 레이더 미니맵 렌더링 (스샷 핵심 시그니처!)
      this.renderRadar();
    }

    drawCrate(ctx, cr) {
      const r = cr.radius;
      ctx.save();
      ctx.fillStyle = "rgba(15,23,42,0.36)";
      ctx.beginPath();
      ctx.ellipse(cr.x, cr.y + r * 0.65, r * 1.05, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cr.hurtFlash > 0 ? "#fef08a" : "#b45309";
      this.roundRect(ctx, cr.x - r, cr.y - r * 1.15, r * 2, r * 1.9, 8);
      ctx.fill();
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, cr.x - r, cr.y - r * 1.15, r * 2, r * 1.9, 8);
      ctx.stroke();

      // 상자 대각선 나무결 + 눈 덮개
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      this.roundRect(ctx, cr.x - r + 2, cr.y - r * 1.15, r * 2 - 4, 8, 5);
      ctx.fill();
      ctx.font = "18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("📦", cr.x, cr.y - 2);
      ctx.restore();
    }

    drawPlayer(ctx) {
      const heroImg = this.imgs[`hero_${this.hero.id}`];
      const bob = Math.abs(Math.sin(this.walkPhase)) * 5;

      // 입체 바닥 그림자
      ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 8, 28, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // 발밑 조준 방향 표시 링
      ctx.save();
      ctx.strokeStyle = this.hero.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 6, 32, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(this.px, this.py - 26 - bob);
      if (this.facingLeft) ctx.scale(-1, 1);
      ctx.rotate(Math.sin(this.walkPhase) * 0.08);
      if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
        ctx.drawImage(heroImg, -38, -38, 76, 76);
      } else {
        ctx.fillStyle = this.hero.color;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawEnemy(ctx, e) {
      const sprite = this.imgs[e.isBoss ? "boss" : "duck"];
      const size = e.isBoss ? 116 : 62;
      const bob = Math.abs(Math.sin(e.wobble)) * (e.isBoss ? 6 : 4);
      const tilt = Math.sin(e.wobble) * 0.1;
      const faceLeft = this.px < e.x;

      // 바닥 그림자
      ctx.fillStyle = "rgba(15, 23, 42, 0.36)";
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + (e.isBoss ? 12 : 6), e.radius * 0.95, e.radius * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(e.x, e.y - size * 0.42 - bob);
      if (!faceLeft) ctx.scale(-1, 1);
      ctx.rotate(tilt);
      if (e.hurtFlash > 0) ctx.filter = "brightness(2.2)";
      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        const aspect = sprite.naturalWidth / sprite.naturalHeight;
        const dh = size;
        const dw = dh * aspect;
        ctx.drawImage(sprite, -dw * 0.5, -dh * 0.5, dw, dh);
      } else {
        ctx.fillStyle = e.isBoss ? "#38bdf8" : "#f8fafc";
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 적 체력바 (보스는 항상 표시, 일반 몹은 피격 시 표시)
      if (e.isBoss || e.hp < e.maxHp) {
        const bw = e.isBoss ? 78 : 34;
        const bh = e.isBoss ? 7 : 4.5;
        const bx = e.x - bw * 0.5;
        const by = e.y - size - 8;
        ctx.fillStyle = "rgba(15,23,42,0.78)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = e.isBoss ? "#f97316" : "#ef4444";
        ctx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), bh - 2);
      }
    }

    renderRadar() {
      const rctx = this.rctx;
      if (!rctx) return;
      const s = this.radarCanvas.width;
      const c = s * 0.5;
      const r = c - 4;
      rctx.clearRect(0, 0, s, s);

      // 반투명 다크 레이더 원
      rctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      rctx.beginPath();
      rctx.arc(c, c, r, 0, Math.PI * 2);
      rctx.fill();

      // 레이더 격자선
      rctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      rctx.lineWidth = 1;
      rctx.beginPath();
      rctx.arc(c, c, r * 0.52, 0, Math.PI * 2);
      rctx.moveTo(c - r, c); rctx.lineTo(c + r, c);
      rctx.moveTo(c, c - r); rctx.lineTo(c, c + r);
      rctx.stroke();

      // 사방의 적들 빨간 점 표시!
      const radarRange = 540;
      for (const e of this.enemies) {
        const rx = ((e.x - this.px) / radarRange) * (r - 6);
        const ry = ((e.y - this.py) / radarRange) * (r - 6);
        const d = Math.hypot(rx, ry);
        const clamp = d > r - 6 ? (r - 6) / d : 1;
        rctx.fillStyle = e.isBoss ? "#facc15" : "#ef4444";
        rctx.beginPath();
        rctx.arc(c + rx * clamp, c + ry * clamp, e.isBoss ? 4.5 : 2.6, 0, Math.PI * 2);
        rctx.fill();
      }

      // 중앙 내 노란 방향 화살표!
      rctx.save();
      rctx.translate(c, c);
      rctx.rotate(this.facingAngle + Math.PI * 0.5);
      rctx.fillStyle = "#facc15";
      rctx.beginPath();
      rctx.moveTo(0, -7);
      rctx.lineTo(5, 5);
      rctx.lineTo(0, 2);
      rctx.lineTo(-5, 5);
      rctx.closePath();
      rctx.fill();
      rctx.restore();

      // 외곽 메탈 테두리
      rctx.strokeStyle = "rgba(226, 232, 240, 0.75)";
      rctx.lineWidth = 2.5;
      rctx.beginPath();
      rctx.arc(c, c, r, 0, Math.PI * 2);
      rctx.stroke();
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

    emitHud() {
      if (typeof this.cb.onHudUpdate !== "function") return;
      this.cb.onHudUpdate({
        mode: this.mode,
        hero: this.hero,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        energy: Math.round(this.energy),
        level: this.level,
        exp: this.exp,
        expNeed: this.expNeed,
        kills: this.kills,
        elapsed: Math.floor(this.elapsed),
        wave: this.waveIdx + 1,
        activeSlots: this.activeSlots.map((id) => {
          const s = CFG.skills.find((x) => x.id === id) || CFG.skills[0];
          return { ...s, lv: this.skillLevels[id] || 1 };
        }),
      });
    }

    loop(now) {
      const dtSec = Math.min(0.05, Math.max(0.004, (now - this.lastAt) / 1000));
      this.lastAt = now;
      this.update(dtSec);
      this.render();
      requestAnimationFrame(this.loop);
    }

    getState() {
      return {
        mode: this.mode,
        heroId: this.hero.id,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        energy: Math.round(this.energy),
        level: this.level,
        exp: this.exp,
        expNeed: this.expNeed,
        kills: this.kills,
        enemiesAlive: this.enemies.length,
        wave: this.waveIdx + 1,
        elapsed: Math.floor(this.elapsed),
        px: Math.round(this.px),
        py: Math.round(this.py),
        flameActive: this.flameActive,
        skillLevels: { ...this.skillLevels },
      };
    }
  }

  window.KkoryongSurvivalEngine = KkoryongSurvivalEngine;
})();
