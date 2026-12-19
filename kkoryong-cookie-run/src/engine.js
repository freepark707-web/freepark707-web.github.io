(() => {
  "use strict";

  const CFG = window.RUN_CONFIG;
  const SFX = window.RUN_SFX;
  const W = CFG.world.width;
  const H = CFG.world.height;
  const GROUND_Y = CFG.world.groundY;
  const PLAYER_X = CFG.world.playerX;

  class KkoryongRunEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.cb = callbacks || {};

      this.images = {};
      CFG.runners.forEach((r) => {
        const img = new Image();
        img.src = r.imagePath;
        this.images[r.id] = img;
      });

      this.mode = "lobby"; // lobby | running | paused | gameover
      this.saveState = window.RUN_STORAGE.load();

      // 러너 / 이어달리기 상태
      this.relayOrder = [];
      this.relayIdx = 0;
      this.runner = CFG.runners[0];
      this.hp = 100;
      this.maxHp = 100;

      // 물리 & 조작 상태
      this.py = GROUND_Y;
      this.vy = 0;
      this.jumpsLeft = 2;
      this.isSliding = false;
      this.jumpHeld = false;
      this.spinAngle = 0;
      this.runAnimTime = 0;
      this.invulnTimer = 0;
      this.shieldActive = false;

      // 쿠키런 핵심 버프 & 보너스타임
      this.blastTimer = 0;
      this.giantTimer = 0;
      this.magnetTimer = 0;
      this.bearPartyTimer = 0;
      this.skillTimer = 0;

      this.bonusCollected = [false, false, false, false, false];
      this.inBonusTime = false;
      this.bonusTimer = 0;
      this.bonusCount = 0;

      // 점수 & 통계
      this.score = 0;
      this.coins = 0;
      this.jelliesEaten = 0;
      this.distance = 0;
      this.speed = CFG.world.baseSpeed;
      this.biomeIdx = 0;
      this.shakeTimer = 0;
      this.flashAlpha = 0;

      // 월드 엔티티
      this.scrollX = 0;
      this.nextSpawnX = W + 120;
      this.chunkCounter = 0;
      this.jellies = [];
      this.obstacles = [];
      this.platforms = [];
      this.pits = [];
      this.particles = [];
      this.floatTexts = [];
      this.bannerText = "";
      this.bannerTimer = 0;
      this.bannerColor = "#facc15";

      this.lastFrameAt = performance.now();
      this.hudAccum = 0;
      this.rafId = null;

      this.resizeCanvas();
      window.addEventListener("resize", () => this.resizeCanvas());
      this.loop = this.loop.bind(this);
      this.rafId = requestAnimationFrame(this.loop);
    }

    resizeCanvas() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const vw = window.innerWidth || W;
      const vh = window.innerHeight || H;
      this.canvas.width = Math.round(vw * dpr);
      this.canvas.height = Math.round(vh * dpr);
      this.viewW = vw;
      this.viewH = vh;
      this.dpr = dpr;
    }

    buildRelayOrder(starterId) {
      const start = CFG.runners.find((r) => r.id === starterId) || CFG.runners[0];
      const others = CFG.runners.filter((r) => r.id !== start.id);
      return [start, ...others];
    }

    getUpgradeBonus() {
      const u = (this.saveState && this.saveState.upgrades) || { hp: 0, jelly: 0, item: 0 };
      return {
        hpBonus: (u.hp || 0) * 14,
        jellyMult: 1 + (u.jelly || 0) * 0.18,
        itemBonusSec: (u.item || 0) * 0.6,
      };
    }

    startRun(saveState) {
      if (saveState) this.saveState = saveState;
      SFX.unlock();

      this.relayOrder = this.buildRelayOrder(this.saveState.starterId);
      this.relayIdx = 0;
      this.setActiveRunner(this.relayOrder[0], false);

      this.mode = "running";
      this.py = GROUND_Y;
      this.vy = 0;
      this.jumpsLeft = 2;
      this.isSliding = false;
      this.jumpHeld = false;
      this.spinAngle = 0;
      this.invulnTimer = 0;
      this.shieldActive = false;

      this.blastTimer = 0;
      this.giantTimer = 0;
      this.magnetTimer = 0;
      this.bearPartyTimer = 0;
      this.bonusCollected = [false, false, false, false, false];
      this.inBonusTime = false;
      this.bonusTimer = 0;
      this.bonusCount = 0;

      this.score = 0;
      this.coins = 0;
      this.jelliesEaten = 0;
      this.distance = 0;
      this.speed = CFG.world.baseSpeed;
      this.biomeIdx = 0;
      this.shakeTimer = 0;
      this.flashAlpha = 0;

      this.jellies = [];
      this.obstacles = [];
      this.platforms = [];
      this.pits = [];
      this.particles = [];
      this.floatTexts = [];
      this.chunkCounter = 0;

      // 출발 즉시 앞에 반짝이는 환영 젤리 줄 배치 (0.1초 만에 먹는 쾌감!)
      for (let i = 0; i < 8; i += 1) {
        this.jellies.push({
          x: PLAYER_X + 160 + i * 52,
          y: GROUND_Y - 38,
          kind: i % 3 === 2 ? "bear_yellow" : "basic",
          collected: false,
        });
      }
      this.nextSpawnX = PLAYER_X + 640;
      this.showBanner(`🏃 ${this.runner.name} 출발! ${this.runner.cheerLine}`, "#facc15", 2.2);
      this.emitHud();
    }

    setActiveRunner(runnerCfg, isRelay) {
      const { hpBonus } = this.getUpgradeBonus();
      this.runner = runnerCfg;
      this.maxHp = runnerCfg.baseHp + hpBonus;
      this.hp = this.maxHp;
      this.skillTimer = runnerCfg.skillCooldown * 0.65;
      if (isRelay) {
        this.invulnTimer = 2.0;
        this.blastTimer = Math.max(this.blastTimer, 1.5);
        SFX.relay();
        this.spawnBurst(PLAYER_X, this.py - 45, "#facc15", 26);
        this.showBanner(`🏃 ${this.relayIdx + 1}번 주자 ${runnerCfg.name} 이어달리기!!`, "#34d399", 2.4);
      }
    }

    showBanner(text, color = "#facc15", dur = 2.0) {
      this.bannerText = text;
      this.bannerColor = color;
      this.bannerTimer = dur;
    }

    togglePause() {
      if (this.mode === "running") {
        this.mode = "paused";
        this.emitHud();
        return true;
      }
      if (this.mode === "paused") {
        this.mode = "running";
        this.lastFrameAt = performance.now();
        this.emitHud();
        return false;
      }
      return false;
    }

    // ===== 쿠키런 정통 점프 (2단 회전 점프 + 보너스타임 하늘 비행!) =====
    pressJump() {
      SFX.unlock();
      if (this.mode !== "running") return false;
      this.jumpHeld = true;
      this.isSliding = false;

      if (this.inBonusTime) {
        this.vy = Math.min(this.vy, -6.2);
        SFX.jump(false);
        return true;
      }

      if (this.jumpsLeft > 0) {
        const isDouble = this.jumpsLeft === 1;
        this.vy = isDouble ? CFG.world.doubleJumpVel : CFG.world.jumpVel;
        this.jumpsLeft -= 1;
        if (isDouble) {
          this.spinAngle = 0.01;
          this.spawnBurst(PLAYER_X, this.py - 25, "#fef08a", 12);
        } else {
          this.spawnBurst(PLAYER_X - 10, this.py, "#ffffff", 7);
        }
        SFX.jump(isDouble);
        return true;
      }
      return false;
    }

    releaseJump() {
      this.jumpHeld = false;
    }

    // ===== 쿠키런 정통 슬라이드 (바닥 납작 엎드림 + 공중 급강하!) =====
    pressSlide() {
      SFX.unlock();
      if (this.mode !== "running") return false;
      this.isSliding = true;
      if (!this.inBonusTime && this.py < GROUND_Y - 6 && !this.getSupportingPlatformY()) {
        this.vy = Math.max(this.vy, CFG.world.fastFallVel);
      }
      SFX.slide();
      return true;
    }

    releaseSlide() {
      this.isSliding = false;
    }

    // ===== 수동/자동 이어달리기 =====
    triggerNextRelay() {
      if (this.relayIdx + 1 < this.relayOrder.length) {
        this.relayIdx += 1;
        this.setActiveRunner(this.relayOrder[this.relayIdx], true);
        this.emitHud();
        return true;
      }
      return false;
    }

    // ===== 🌈 B-O-N-U-S 5글자 완성 -> 하늘 구름 보너스타임! =====
    startBonusTime() {
      if (this.inBonusTime) return;
      this.inBonusTime = true;
      this.bonusTimer = CFG.world.bonusTimeSec;
      this.bonusCount += 1;
      this.bonusCollected = [false, false, false, false, false];
      this.obstacles = [];
      this.platforms = [];
      this.pits = [];
      this.jellies = [];
      this.py = 260;
      this.vy = -4;
      this.isSliding = false;
      this.invulnTimer = 1.5;

      SFX.bonusTimeStart();
      this.spawnBurst(PLAYER_X, this.py, "#facc15", 32);
      this.showBanner("🌈 BONUS TIME!! 점프를 눌러 하늘을 날며 젤리를 먹어요!!", "#fef08a", 2.8);

      // 하늘 황금 곰젤리 & 코인 파도 웨이브 생성!
      for (let i = 0; i < 42; i += 1) {
        const bx = W + 60 + i * 62;
        const waveY = 230 + Math.sin(i * 0.45) * 110;
        this.jellies.push({
          x: bx,
          y: waveY,
          kind: i % 4 === 0 ? "king_bear" : i % 2 === 0 ? "bear_pink" : "coin_gold",
          collected: false,
        });
        if (i % 3 === 0) {
          this.jellies.push({
            x: bx,
            y: waveY - 56,
            kind: "bear_yellow",
            collected: false,
          });
        }
      }
      this.emitHud();
    }

    endBonusTime() {
      this.inBonusTime = false;
      this.bonusTimer = 0;
      this.jellies = [];
      this.obstacles = [];
      this.pits = [];
      this.platforms = [];
      this.py = 140;
      this.vy = 0;
      this.jumpsLeft = 2;
      this.invulnTimer = 2.0;
      this.nextSpawnX = W + 240;
      this.showBanner("✨ 보너스타임 완료! 다시 지상으로 착지!!", "#38bdf8", 1.8);
    }

    // ===== 꼬룡이 4형제 고유 자동 발동 스킬 (Rule 16 성격 100% 반영!) =====
    triggerRunnerSkill() {
      const r = this.runner;
      SFX.skill();
      this.showBanner(`${r.skillName}`, r.accent, 2.0);
      this.spawnBurst(PLAYER_X, this.py - 45, r.accent, 22);

      if (r.id === "kkoryong") {
        // 불꽃 장난 대시: 앞 장애물 불태워 곰젤리 변환 + 짧은 광속
        this.blastTimer = Math.max(this.blastTimer, 1.8);
        this.obstacles.forEach((o) => {
          if (!o.smashed && o.x > PLAYER_X && o.x < W + 100) {
            o.smashed = true;
            this.spawnBurst(o.x + o.w * 0.5, o.y + o.h * 0.5, "#f97316", 14);
            this.jellies.push({ x: o.x + o.w * 0.5, y: GROUND_Y - 52, kind: "bear_pink", collected: false });
          }
        });
      } else if (r.id === "gwiryeong") {
        // 거울 윙크: 화면 젤리 전부 핑크 왕곰젤리로 변환 + 2.8초 자석!
        this.magnetTimer = Math.max(this.magnetTimer, 2.8);
        this.jellies.forEach((j) => {
          if (!j.collected && j.kind === "basic") j.kind = "bear_pink";
        });
      } else if (r.id === "naryong") {
        // 꾸벅 구름 보호막 + 소량 체력 회복
        this.shieldActive = true;
        this.hp = Math.min(this.maxHp, this.hp + 12);
        this.addFloatText(PLAYER_X, this.py - 90, "☁️ 구름 보호막 + HP!", "#bbf7d0");
      } else if (r.id === "ttungryong") {
        // 먹보 도넛 타임: 체력 +18 회복 + 보너스 점수 +1200!
        this.hp = Math.min(this.maxHp, this.hp + 18);
        this.score += 1200;
        this.addFloatText(PLAYER_X, this.py - 90, "🍩 도넛 냠냠 +1200!", "#fbcfe8");
      }
    }

    // ===== 10종 쿠키런 정통 젤리-가이드 청크 제너레이터! =====
    spawnNextChunk() {
      this.chunkCounter += 1;
      const sx = this.nextSpawnX;
      const needPotion = this.hp < this.maxHp * 0.62 || this.chunkCounter % 6 === 0;
      const nextLetterIdx = this.bonusCollected.findIndex((b) => !b);

      // 1) 아이템 / 물약 / 알파벳 특수 청크 우선 배분
      if (needPotion && this.chunkCounter % 3 === 0) {
        // 생명 물약 + 젤리 아치 청크
        this.obstacles.push({ kind: "low_fork", x: sx + 170, y: GROUND_Y - 58, w: 42, h: 58, smashed: false });
        for (let i = 0; i < 7; i += 1) {
          const t = i / 6;
          this.jellies.push({
            x: sx + 60 + i * 44,
            y: GROUND_Y - 40 - Math.sin(t * Math.PI) * 98,
            kind: i === 3 ? "potion_big" : "bear_yellow",
            collected: false,
          });
        }
        this.nextSpawnX = sx + 430;
        return;
      }

      const pool = this.biomeIdx === 0
        ? [0, 1, 0, 2, 4, 6, 1, 3, 8, 7]
        : [0, 1, 2, 3, 4, 5, 6, 7, 8, 3, 2, 5];
      const pat = pool[this.chunkCounter % pool.length];

      if (pat === 0) {
        // 기본 점프 아치 (젤리가 점프 포물선 완벽 안내!)
        this.obstacles.push({ kind: "low_fork", x: sx + 165, y: GROUND_Y - 58, w: 44, h: 58, smashed: false });
        for (let i = 0; i < 7; i += 1) {
          const t = i / 6;
          this.jellies.push({
            x: sx + 55 + i * 44,
            y: GROUND_Y - 38 - Math.sin(t * Math.PI) * 95,
            kind: i === 3 ? "bear_yellow" : "basic",
            collected: false,
          });
        }
        if (nextLetterIdx >= 0 && this.chunkCounter % 2 === 1) {
          this.jellies.push({ x: sx + 187, y: GROUND_Y - 172, kind: "bonus_letter", letterIdx: nextLetterIdx, collected: false });
        }
        this.nextSpawnX = sx + 420;
      } else if (pat === 1) {
        // 슬라이드 초코 샹들리에 터널!
        this.obstacles.push({ kind: "high_bar", x: sx + 100, y: 0, w: 220, h: GROUND_Y - 62, smashed: false });
        for (let i = 0; i < 7; i += 1) {
          this.jellies.push({
            x: sx + 65 + i * 46,
            y: GROUND_Y - 28,
            kind: i % 2 === 0 ? "coin_gold" : "bear_yellow",
            collected: false,
          });
        }
        this.nextSpawnX = sx + 440;
      } else if (pat === 2) {
        // 2단 점프 하이 와플 타워!
        this.obstacles.push({ kind: "tall_tower", x: sx + 195, y: GROUND_Y - 118, w: 50, h: 118, smashed: false });
        for (let i = 0; i < 9; i += 1) {
          const t = i / 8;
          this.jellies.push({
            x: sx + 55 + i * 42,
            y: GROUND_Y - 40 - Math.sin(t * Math.PI) * 165,
            kind: i === 4 ? "bear_pink" : "basic",
            collected: false,
          });
        }
        this.nextSpawnX = sx + 475;
      } else if (pat === 3) {
        // 쿠키런 정통 점프 → 슬라이드 리듬 콤보!
        this.obstacles.push({ kind: "low_fork", x: sx + 125, y: GROUND_Y - 58, w: 42, h: 58, smashed: false });
        for (let i = 0; i < 5; i += 1) {
          const t = i / 4;
          this.jellies.push({
            x: sx + 55 + i * 42,
            y: GROUND_Y - 38 - Math.sin(t * Math.PI) * 90,
            kind: "basic",
            collected: false,
          });
        }
        this.obstacles.push({ kind: "high_bar", x: sx + 320, y: 0, w: 180, h: GROUND_Y - 62, smashed: false });
        for (let i = 0; i < 5; i += 1) {
          this.jellies.push({ x: sx + 310 + i * 44, y: GROUND_Y - 28, kind: "bear_yellow", collected: false });
        }
        this.nextSpawnX = sx + 590;
      } else if (pat === 4) {
        // 2층 쿠키 발판 (윗길 보너스 왕곰젤리 + 알파벳 vs 아랫길 코인!)
        this.platforms.push({ x: sx + 110, y: GROUND_Y - 122, w: 260, h: 22 });
        for (let i = 0; i < 6; i += 1) {
          this.jellies.push({
            x: sx + 135 + i * 42,
            y: GROUND_Y - 156,
            kind: i === 3 && nextLetterIdx >= 0 ? "bonus_letter" : "bear_pink",
            letterIdx: nextLetterIdx,
            collected: false,
          });
          this.jellies.push({ x: sx + 135 + i * 42, y: GROUND_Y - 34, kind: "coin_gold", collected: false });
        }
        this.nextSpawnX = sx + 460;
      } else if (pat === 5) {
        // 와플 절벽(구멍) 점프 다리!
        this.pits.push({ x: sx + 150, w: 138 });
        for (let i = 0; i < 6; i += 1) {
          const t = i / 5;
          this.jellies.push({
            x: sx + 110 + i * 44,
            y: GROUND_Y - 46 - Math.sin(t * Math.PI) * 92,
            kind: i === 2 || i === 3 ? "bear_pink" : "basic",
            collected: false,
          });
        }
        this.nextSpawnX = sx + 430;
      } else if (pat === 6) {
        // ⚡ 광속질주(Blast) + 장애물 파괴 쾌감 레인!
        this.jellies.push({ x: sx + 90, y: GROUND_Y - 56, kind: "item_blast", collected: false });
        for (let i = 0; i < 3; i += 1) {
          this.obstacles.push({ kind: "low_fork", x: sx + 220 + i * 115, y: GROUND_Y - 62, w: 44, h: 62, smashed: false });
          this.jellies.push({ x: sx + 242 + i * 115, y: GROUND_Y - 108, kind: "bear_pink", collected: false });
        }
        this.nextSpawnX = sx + 620;
      } else if (pat === 7) {
        // 🦖 거대화(Giant) + 장애물 쿵쿵 박살 레인!
        this.jellies.push({ x: sx + 90, y: GROUND_Y - 56, kind: "item_giant", collected: false });
        for (let i = 0; i < 3; i += 1) {
          this.obstacles.push({ kind: "tall_tower", x: sx + 220 + i * 120, y: GROUND_Y - 96, w: 46, h: 96, smashed: false });
          this.jellies.push({ x: sx + 243 + i * 120, y: GROUND_Y - 46, kind: "coin_gold", collected: false });
        }
        this.nextSpawnX = sx + 640;
      } else {
        // 🧲 자석 또는 🌈 곰젤리 파티 + 다이아몬드 젤리 웨이브!
        const itemKind = this.chunkCounter % 2 === 0 ? "item_magnet" : "item_party";
        this.jellies.push({ x: sx + 85, y: GROUND_Y - 58, kind: itemKind, collected: false });
        for (let col = 0; col < 6; col += 1) {
          for (let row = 0; row < 3; row += 1) {
            this.jellies.push({
              x: sx + 190 + col * 48,
              y: GROUND_Y - 48 - row * 48,
              kind: row === 2 ? "bear_yellow" : "basic",
              collected: false,
            });
          }
        }
        if (nextLetterIdx >= 0) {
          this.jellies.push({ x: sx + 340, y: GROUND_Y - 205, kind: "bonus_letter", letterIdx: nextLetterIdx, collected: false });
        }
        this.nextSpawnX = sx + 550;
      }
    }

    getSupportingPlatformY() {
      for (const p of this.platforms) {
        if (PLAYER_X + 18 >= p.x && PLAYER_X - 18 <= p.x + p.w) {
          if (this.py <= p.y + 16 && this.py + this.vy >= p.y - 4) {
            return p.y;
          }
        }
      }
      return null;
    }

    isOverPit() {
      for (const pit of this.pits) {
        if (PLAYER_X > pit.x + 14 && PLAYER_X < pit.x + pit.w - 14) return true;
      }
      return false;
    }

    collectJelly(j) {
      if (j.collected) return;
      j.collected = true;
      this.jelliesEaten += 1;

      const { jellyMult, itemBonusSec } = this.getUpgradeBonus();
      const runnerMult = this.runner.id === "ttungryong" ? 1.3 : 1.0;
      const mult = jellyMult * runnerMult;

      let kind = j.kind;
      if (this.bearPartyTimer > 0 && kind === "basic") kind = "king_bear";

      if (kind === "basic") {
        const pts = Math.round(120 * mult);
        this.score += pts;
        SFX.jelly(false);
        this.spawnBurst(j.x, j.y, "#38bdf8", 5);
      } else if (kind === "bear_yellow") {
        const pts = Math.round(280 * mult);
        this.score += pts;
        SFX.jelly(true);
        this.spawnBurst(j.x, j.y, "#facc15", 8);
      } else if (kind === "bear_pink") {
        const pts = Math.round(450 * mult);
        this.score += pts;
        SFX.jelly(true);
        this.spawnBurst(j.x, j.y, "#f472b6", 10);
      } else if (kind === "king_bear") {
        const pts = Math.round(900 * mult);
        this.score += pts;
        SFX.jelly(true);
        this.spawnBurst(j.x, j.y, "#fde047", 14);
        this.addFloatText(j.x, j.y - 16, `+${pts}`, "#fef08a");
      } else if (kind === "coin_gold") {
        this.coins += 5;
        this.score += Math.round(150 * mult);
        SFX.coin();
        this.spawnBurst(j.x, j.y, "#f59e0b", 7);
      } else if (kind === "potion_big") {
        this.hp = Math.min(this.maxHp, this.hp + 34);
        this.score += 500;
        SFX.potion();
        this.spawnBurst(j.x, j.y, "#4ade80", 16);
        this.addFloatText(j.x, j.y - 24, "🧪 체력 +34!", "#86efac");
      } else if (kind === "item_blast") {
        this.blastTimer = 3.8 + itemBonusSec;
        SFX.itemBlast();
        this.spawnBurst(j.x, j.y, "#f97316", 18);
        this.showBanner("⚡ 광속 질주!! 다 날려버려!!", "#fb923c", 1.8);
      } else if (kind === "item_giant") {
        this.giantTimer = 5.5 + itemBonusSec;
        SFX.itemGiant();
        this.spawnBurst(j.x, j.y, "#a855f7", 18);
        this.showBanner("🦖 거대화!! 쿵! 쿵! 장애물 박살!!", "#c084fc", 1.8);
      } else if (kind === "item_magnet") {
        this.magnetTimer = 6.0 + itemBonusSec;
        SFX.itemMagnet();
        this.spawnBurst(j.x, j.y, "#38bdf8", 16);
        this.showBanner("🧲 젤리 자석!! 쫙~ 끌어당겨요!!", "#38bdf8", 1.8);
      } else if (kind === "item_party") {
        this.bearPartyTimer = 5.5 + itemBonusSec;
        SFX.bonusLetter();
        this.spawnBurst(j.x, j.y, "#facc15", 20);
        this.showBanner("🌈 왕곰젤리 파티!!", "#fef08a", 1.8);
      } else if (kind === "bonus_letter") {
        const idx = typeof j.letterIdx === "number" ? j.letterIdx : this.bonusCollected.findIndex((b) => !b);
        if (idx >= 0 && idx < this.bonusCollected.length) {
          this.bonusCollected[idx] = true;
          this.score += 600;
          SFX.bonusLetter();
          this.spawnBurst(j.x, j.y, "#facc15", 16);
          this.addFloatText(j.x, j.y - 24, `🌈 ${CFG.bonusWord[idx]}!`, "#fef08a");
          if (this.bonusCollected.every(Boolean)) {
            this.startBonusTime();
          }
        }
      }
    }

    damagePlayer(amount, msg = "아야!") {
      if (this.invulnTimer > 0 || this.blastTimer > 0) return;
      if (this.shieldActive) {
        this.shieldActive = false;
        this.invulnTimer = 1.2;
        SFX.smash();
        this.spawnBurst(PLAYER_X, this.py - 45, "#86efac", 18);
        this.addFloatText(PLAYER_X, this.py - 88, "☁️ 구름막 방어!", "#bbf7d0");
        return;
      }

      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = 1.45;
      this.shakeTimer = 0.28;
      this.flashAlpha = 0.45;
      SFX.hit();
      this.spawnBurst(PLAYER_X, this.py - 40, "#ef4444", 16);
      this.addFloatText(PLAYER_X, this.py - 84, `💥 ${msg} -${amount}`, "#fca5a5");

      if (this.hp <= 0) {
        if (!this.triggerNextRelay()) {
          this.finishRun();
        }
      }
    }

    finishRun() {
      if (this.mode === "gameover") return;
      this.mode = "gameover";
      SFX.gameOver();
      const distInt = Math.floor(this.distance);
      const { isNewBest } = window.RUN_STORAGE.recordRun(this.saveState, this.score, distInt, this.coins);
      this.emitHud();
      if (typeof this.cb.onGameOver === "function") {
        this.cb.onGameOver({
          score: this.score,
          dist: distInt,
          coins: this.coins,
          jellies: this.jelliesEaten,
          bonusCount: this.bonusCount,
          runnersUsed: this.relayIdx + 1,
          isNewBest,
          saveState: this.saveState,
        });
      }
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const spd = 1.8 + Math.random() * 5.2;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 1.5,
          size: 3.5 + Math.random() * 4.5,
          color,
          life: 1,
        });
      }
    }

    addFloatText(x, y, text, color = "#fef08a") {
      this.floatTexts.push({ x, y, text, color, life: 1 });
    }

    update(dtSec) {
      const dt60 = dtSec * 60;
      this.runAnimTime += dtSec;

      // 로비 배경 라이브 데모 달리기!
      if (this.mode === "lobby") {
        this.scrollX += CFG.world.baseSpeed * 0.65 * dt60;
        this.py = GROUND_Y;
        return;
      }
      if (this.mode !== "running") return;

      // 1) 타이머 감소
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dtSec);
      if (this.blastTimer > 0) this.blastTimer = Math.max(0, this.blastTimer - dtSec);
      if (this.giantTimer > 0) this.giantTimer = Math.max(0, this.giantTimer - dtSec);
      if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dtSec);
      if (this.bearPartyTimer > 0) this.bearPartyTimer = Math.max(0, this.bearPartyTimer - dtSec);
      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dtSec);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dtSec);
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dtSec * 1.6);

      // 2) 속도 & 거리 & 스테이지(바이옴) 진행
      const targetSpeed = Math.min(CFG.world.maxSpeed, CFG.world.baseSpeed + this.distance * 0.0018);
      const effSpeed = this.inBonusTime
        ? targetSpeed * 1.35
        : this.blastTimer > 0
          ? targetSpeed * CFG.world.blastSpeedMult
          : targetSpeed;
      this.speed = effSpeed;
      const moveX = effSpeed * dt60;
      this.scrollX += moveX;
      this.distance += moveX * 0.042;
      this.score += Math.round(moveX * 0.6);

      // 바이옴 전환 체크
      if (!this.inBonusTime) {
        let newBiome = 0;
        for (let i = CFG.biomes.length - 1; i >= 0; i -= 1) {
          if (this.distance >= CFG.biomes[i].minDist) { newBiome = i; break; }
        }
        if (newBiome !== this.biomeIdx) {
          this.biomeIdx = newBiome;
          this.showBanner(`✨ STAGE ${newBiome + 1} · ${CFG.biomes[newBiome].name}!`, "#fef08a", 2.4);
          SFX.bonusLetter();
        }
      }

      // 3) 보너스타임 또는 체력 자연 감소 & 형제 고유 스킬 타이머
      if (this.inBonusTime) {
        this.bonusTimer -= dtSec;
        if (this.bonusTimer <= 0) {
          this.endBonusTime();
        }
      } else {
        this.hp = Math.max(0, this.hp - this.runner.drainRate * dtSec);
        if (this.hp <= 0) {
          if (!this.triggerNextRelay()) {
            this.finishRun();
            return;
          }
        }
        this.skillTimer -= dtSec;
        if (this.skillTimer <= 0) {
          this.skillTimer = this.runner.skillCooldown;
          this.triggerRunnerSkill();
        }
      }

      // 4) 플레이어 수직 물리 (보너스타임 하늘 비행 vs 지상 점프/2단점프/슬라이드)
      if (this.inBonusTime) {
        const accel = this.jumpHeld ? -0.58 : 0.44;
        this.vy = Math.max(-7.5, Math.min(7.5, this.vy + accel * dt60));
        this.py = Math.max(96, Math.min(H - 86, this.py + this.vy * dt60));
        this.spinAngle = 0;
      } else {
        const prevY = this.py;
        this.vy += CFG.world.gravity * dt60;
        this.py += this.vy * dt60;

        // 2층 발판 착지 판정
        const platY = this.vy >= 0 ? this.getSupportingPlatformY() : null;
        if (platY !== null && prevY <= platY + 14) {
          this.py = platY;
          this.vy = 0;
          this.jumpsLeft = 2;
          this.spinAngle = 0;
        } else if (!this.isOverPit() && this.py >= GROUND_Y) {
          this.py = GROUND_Y;
          this.vy = 0;
          this.jumpsLeft = 2;
          this.spinAngle = 0;
        } else if (this.py > H + 65) {
          // 구멍 낙하 -> 캔디 풍선 구조 점프! (즉사 스트레스 방지 + 체력 페널티!)
          this.py = GROUND_Y - 120;
          this.vy = -12;
          this.jumpsLeft = 1;
          this.damagePlayer(20, "구멍 퐁당!");
        }

        if (this.spinAngle > 0) {
          this.spinAngle += 0.28 * dt60;
          if (this.spinAngle >= Math.PI * 2) this.spinAngle = 0;
        }

        // 달리기·슬라이드 발밑 먼지 파티클
        if (this.py >= GROUND_Y - 2 && Math.random() < (this.isSliding ? 0.55 : 0.25)) {
          this.particles.push({
            x: PLAYER_X - 24,
            y: this.py - 6,
            vx: -2.2 - Math.random() * 1.8,
            vy: -0.6 - Math.random() * 1.4,
            size: this.isSliding ? 6 : 4,
            color: this.blastTimer > 0 ? "#facc15" : "rgba(255,255,255,0.85)",
            life: 0.7,
          });
        }
      }

      // 5) 청크 스폰
      if (!this.inBonusTime) {
        this.nextSpawnX -= moveX;
        while (this.nextSpawnX < W + 240) {
          this.spawnNextChunk();
        }
      }

      // 6) 엔티티 이동 & 충돌 판정
      const scaleGiant = this.giantTimer > 0 ? 1.8 : 1.0;
      const pH = (this.isSliding ? 42 : 76) * scaleGiant;
      const pW = 54 * scaleGiant;
      const pLeft = PLAYER_X - pW * 0.42;
      const pRight = PLAYER_X + pW * 0.42;
      const pTop = this.py - pH;
      const pBot = this.py - 4;
      const pCenterY = (pTop + pBot) * 0.5;

      // 플랫폼 & 구멍 이동
      for (let i = this.platforms.length - 1; i >= 0; i -= 1) {
        this.platforms[i].x -= moveX;
        if (this.platforms[i].x + this.platforms[i].w < -80) this.platforms.splice(i, 1);
      }
      for (let i = this.pits.length - 1; i >= 0; i -= 1) {
        this.pits[i].x -= moveX;
        if (this.pits[i].x + this.pits[i].w < -80) this.pits.splice(i, 1);
      }

      // 젤리·아이템 이동 + 자석 흡입 + 수집
      const magnetActive = this.magnetTimer > 0 || this.blastTimer > 0 || this.inBonusTime;
      for (let i = this.jellies.length - 1; i >= 0; i -= 1) {
        const j = this.jellies[i];
        j.x -= moveX;
        if (!j.collected && magnetActive) {
          const dx = PLAYER_X - j.x;
          const dy = pCenterY - j.y;
          const d = Math.hypot(dx, dy);
          if (d < 260 && d > 1) {
            j.x += (dx / d) * 15 * dt60;
            j.y += (dy / d) * 15 * dt60;
          }
        }
        const collectR = 38 * scaleGiant;
        if (!j.collected && Math.hypot(j.x - PLAYER_X, j.y - pCenterY) < collectR) {
          this.collectJelly(j);
        }
        if (j.collected || j.x < -80) this.jellies.splice(i, 1);
      }

      // 장애물 이동 & 충돌 (거대화·광속질주 시 시원하게 박살!)
      for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
        const o = this.obstacles[i];
        if (o.smashed) {
          o.x += (o.svx || 12) * dt60;
          o.y += (o.svy || -10) * dt60;
          o.svy = (o.svy || -10) + 0.65 * dt60;
          if (o.y > H + 120 || o.x > W + 200) this.obstacles.splice(i, 1);
          continue;
        }
        o.x -= moveX;
        const pad = 7;
        const hit = pRight > o.x + pad && pLeft < o.x + o.w - pad && pBot > o.y + pad && pTop < o.y + o.h - pad;
        if (hit) {
          if (this.giantTimer > 0 || this.blastTimer > 0) {
            o.smashed = true;
            o.svx = 13 + Math.random() * 5;
            o.svy = -11 - Math.random() * 4;
            this.score += 350;
            this.shakeTimer = 0.14;
            SFX.smash();
            this.spawnBurst(o.x + o.w * 0.5, o.y + o.h * 0.5, "#facc15", 16);
            this.addFloatText(o.x + 10, o.y, "💥 +350!", "#fef08a");
          } else {
            this.damagePlayer(18, "충돌!");
          }
        }
        if (o.x + o.w < -100) this.obstacles.splice(i, 1);
      }

      // 파티클 & 플로팅 텍스트
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt60;
        pt.y += pt.vy * dt60;
        pt.life -= 0.036 * dt60;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i -= 1) {
        const ft = this.floatTexts[i];
        ft.y -= 1.3 * dt60;
        ft.life -= 0.024 * dt60;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      this.hudAccum += dtSec;
      if (this.hudAccum >= 0.06) {
        this.hudAccum = 0;
        this.emitHud();
      }
    }

    // ===== 화려한 쿠키런 디저트 월드 60FPS 렌더링 =====
    render() {
      const ctx = this.ctx;
      const vw = this.viewW;
      const vh = this.viewH;
      const dpr = this.dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 화면 중앙 16:9 레터박스 없이 꽉 차게 커버 + 안전 영역 매핑
      const scale = Math.min(vw / W, vh / H);
      const ox = (vw - W * scale) * 0.5;
      const oy = (vh - H * scale) * 0.5;

      const biome = CFG.biomes[this.biomeIdx] || CFG.biomes[0];

      // 전체 배경 하늘 채우기 (세로/초광폭 화면도 100% 빈틈 ZERO!)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
      if (this.inBonusTime) {
        skyGrad.addColorStop(0, "#fb7185");
        skyGrad.addColorStop(0.5, "#facc15");
        skyGrad.addColorStop(1, "#38bdf8");
      } else {
        skyGrad.addColorStop(0, biome.skyTop);
        skyGrad.addColorStop(1, biome.skyBot);
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, vw, vh);

      // 세로 화면 하단 바닥 연장 채우기
      if (oy > 0 && !this.inBonusTime) {
        ctx.fillStyle = biome.groundFill;
        ctx.fillRect(0, oy + GROUND_Y * scale, vw, vh - (oy + GROUND_Y * scale));
      }

      ctx.save();
      let sx = 0;
      let sy = 0;
      if (this.shakeTimer > 0) {
        sx = (Math.random() - 0.5) * 10;
        sy = (Math.random() - 0.5) * 10;
      }
      ctx.translate(ox + sx * scale, oy + sy * scale);
      ctx.scale(scale, scale);

      // 1) 패럴랙스 뭉게구름
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      for (let i = 0; i < 6; i += 1) {
        const cx = ((i * 220 - (this.scrollX * 0.14) % 1320) + 1320) % 1320 - 140;
        const cy = 78 + (i % 3) * 44;
        ctx.beginPath();
        ctx.arc(cx, cy, 28, 0, Math.PI * 2);
        ctx.arc(cx + 26, cy - 8, 34, 0, Math.PI * 2);
        ctx.arc(cx + 56, cy, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!this.inBonusTime) {
        // 2) 원경 디저트 언덕
        ctx.fillStyle = biome.hillFar;
        const offFar = (this.scrollX * 0.22) % 320;
        ctx.beginPath();
        ctx.moveTo(-320, GROUND_Y);
        for (let x = -320; x <= W + 320; x += 160) {
          ctx.quadraticCurveTo(x - offFar + 80, GROUND_Y - 155, x - offFar + 160, GROUND_Y);
        }
        ctx.lineTo(W + 320, H);
        ctx.lineTo(-320, H);
        ctx.fill();

        // 3) 근경 크림 언덕 + 캔디 막대 울타리
        ctx.fillStyle = biome.hillNear;
        const offNear = (this.scrollX * 0.42) % 240;
        ctx.beginPath();
        ctx.moveTo(-240, GROUND_Y);
        for (let x = -240; x <= W + 240; x += 120) {
          ctx.quadraticCurveTo(x - offNear + 60, GROUND_Y - 82, x - offNear + 120, GROUND_Y);
        }
        ctx.lineTo(W + 240, H);
        ctx.lineTo(-240, H);
        ctx.fill();

        // 4) 크림 토핑 초코 와플 바닥 (구멍 제외!)
        this.drawGroundWithPits(ctx, biome);

        // 5) 2층 쿠키 발판
        for (const p of this.platforms) {
          ctx.fillStyle = "#b45309";
          this.roundRect(ctx, p.x, p.y, p.w, p.h, 10);
          ctx.fill();
          ctx.fillStyle = "#fef08a";
          this.roundRect(ctx, p.x + 2, p.y, p.w - 4, 8, 6);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          this.roundRect(ctx, p.x, p.y, p.w, p.h, 10);
          ctx.stroke();
        }
      } else {
        // 보너스타임 하단 무지개 구름 바다
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        const offC = (this.scrollX * 0.5) % 180;
        for (let x = -180; x <= W + 180; x += 90) {
          ctx.beginPath();
          ctx.arc(x - offC, H - 18, 56, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6) 장애물 (초코 포크 / 높은 와플 타워 / 매달린 샹들리에)
      for (const o of this.obstacles) {
        this.drawObstacle(ctx, o);
      }

      // 7) 젤리·곰젤리·코인·아이템·알파벳!
      for (const j of this.jellies) {
        if (!j.collected) this.drawJelly(ctx, j);
      }

      // 8) 광속질주 무지개 잔상 + 꼬룡이 캐릭터 (100% 오리지널 마스터 PNG!)
      this.drawRunner(ctx);

      // 9) 파티클 & 플로팅 점수
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * pt.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.textAlign = "center";
      for (const ft of this.floatTexts) {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.font = "900 18px Pretendard, sans-serif";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      // 10) 상단 연출 배너 (스킬 / 보너스타임 / 스테이지 전환 / 이어달리기!)
      if (this.bannerTimer > 0 && this.bannerText) {
        const a = Math.min(1, this.bannerTimer * 2);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = "900 20px Pretendard, sans-serif";
        const tw = Math.min(W - 80, ctx.measureText(this.bannerText).width + 44);
        ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
        this.roundRect(ctx, W * 0.5 - tw * 0.5, 92, tw, 40, 20);
        ctx.fill();
        ctx.strokeStyle = this.bannerColor;
        ctx.lineWidth = 3;
        this.roundRect(ctx, W * 0.5 - tw * 0.5, 92, tw, 40, 20);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(this.bannerText, W * 0.5, 119);
        ctx.restore();
      }

      // 피격 빨간 플래시
      if (this.flashAlpha > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${this.flashAlpha})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }

    drawGroundWithPits(ctx, biome) {
      const sortedPits = [...this.pits].sort((a, b) => a.x - b.x);
      let cursor = -40;
      const segs = [];
      for (const pit of sortedPits) {
        if (pit.x > cursor) segs.push({ x: cursor, w: pit.x - cursor });
        cursor = Math.max(cursor, pit.x + pit.w);
      }
      if (cursor < W + 40) segs.push({ x: cursor, w: W + 40 - cursor });

      const stripeOff = this.scrollX % 48;
      for (const seg of segs) {
        // 와플 본체
        ctx.fillStyle = biome.groundFill;
        ctx.fillRect(seg.x, GROUND_Y, seg.w, H - GROUND_Y + 20);

        // 대각선 와플 격자
        ctx.save();
        ctx.beginPath();
        ctx.rect(seg.x, GROUND_Y + 14, seg.w, H - GROUND_Y);
        ctx.clip();
        ctx.fillStyle = biome.groundStripe;
        for (let sx = -96; sx < W + 96; sx += 48) {
          ctx.fillRect(sx - stripeOff, GROUND_Y + 18, 22, H - GROUND_Y);
        }
        ctx.restore();

        // 상단 달콤한 생크림 토핑 테두리
        ctx.fillStyle = biome.groundTop;
        ctx.fillRect(seg.x, GROUND_Y, seg.w, 16);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(seg.x, GROUND_Y, seg.w, 4);
      }
    }

    drawObstacle(ctx, o) {
      ctx.save();
      if (o.smashed) {
        ctx.translate(o.x + o.w * 0.5, o.y + o.h * 0.5);
        ctx.rotate(this.runAnimTime * 12);
        ctx.translate(-(o.x + o.w * 0.5), -(o.y + o.h * 0.5));
      }
      if (o.kind === "high_bar") {
        // 위에서 매달린 초코 롤리팝 슬라이드 장애물 (세로 화면에서도 하늘 꼭대기까지 자연스럽게 연결!)
        ctx.fillStyle = "#7c2d12";
        ctx.fillRect(o.x + 14, -700, o.w - 28, o.h + 686);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(o.x + 24, -700, 14, o.h + 686);
        ctx.fillStyle = "#ec4899";
        this.roundRect(ctx, o.x, o.h - 32, o.w, 32, 12);
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3;
        this.roundRect(ctx, o.x, o.h - 32, o.w, 32, 12);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 13px Pretendard, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⬇️ SLIDE!", o.x + o.w * 0.5, o.h - 11);
      } else {
        // 초코 가시/와플 타워 (점프 장애물)
        const grad = ctx.createLinearGradient(o.x, o.y, o.x, o.y + o.h);
        grad.addColorStop(0, o.kind === "tall_tower" ? "#9333ea" : "#ef4444");
        grad.addColorStop(1, o.kind === "tall_tower" ? "#581c87" : "#991b1b");
        ctx.fillStyle = grad;
        this.roundRect(ctx, o.x, o.y, o.w, o.h, 12);
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3;
        this.roundRect(ctx, o.x, o.y, o.w, o.h, 12);
        ctx.stroke();

        // 사탕 줄무늬 & 표정
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(o.x + 8, o.y + 8, 8, o.h - 16);
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(o.kind === "tall_tower" ? "🌵" : "🍴", o.x + o.w * 0.5, o.y + o.h * 0.5 + 8);
      }
      ctx.restore();
    }

    drawJelly(ctx, j) {
      let kind = j.kind;
      if (this.bearPartyTimer > 0 && kind === "basic") kind = "king_bear";
      const bob = Math.sin(this.runAnimTime * 6 + j.x * 0.03) * 3;
      const x = j.x;
      const y = j.y + bob;

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (kind === "basic") {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(x, y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.beginPath();
        ctx.arc(x - 4, y - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "bear_yellow" || kind === "bear_pink" || kind === "king_bear") {
        const col = kind === "king_bear" ? "#facc15" : kind === "bear_pink" ? "#f472b6" : "#fde047";
        const rad = kind === "king_bear" ? 19 : 14.5;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.fillStyle = col;
        // 귀 먼저 깔끔히 그리기
        [-rad * 0.62, rad * 0.62].forEach((ex) => {
          ctx.beginPath();
          ctx.arc(x + ex, y - rad * 0.65, rad * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        // 얼굴 본체
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 광택 & 귀여운 눈·입
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.beginPath();
        ctx.arc(x - rad * 0.35, y - rad * 0.35, rad * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(x - 4, y - 1, 2, 0, Math.PI * 2);
        ctx.arc(x + 4, y - 1, 2, 0, Math.PI * 2);
        ctx.fill();
        if (kind === "king_bear") {
          ctx.font = "14px sans-serif";
          ctx.fillText("👑", x, y - rad - 8);
        }
      } else if (kind === "coin_gold") {
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.font = "900 13px Pretendard, sans-serif";
        ctx.fillText("₩", x, y + 1);
      } else if (kind === "bonus_letter") {
        const ch = CFG.bonusWord[j.letterIdx] || "B";
        ctx.fillStyle = "#7c3aed";
        ctx.beginPath();
        ctx.arc(x, y, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.font = "900 20px Pretendard, sans-serif";
        ctx.fillText(ch, x, y + 1);
      } else {
        // 아이템 / 물약 (반짝이는 오라 원 + 큰 이모지!)
        const map = {
          potion_big: { bg: "#22c55e", ico: "🧪" },
          item_blast: { bg: "#f97316", ico: "⚡" },
          item_giant: { bg: "#a855f7", ico: "🦖" },
          item_magnet: { bg: "#0ea5e9", ico: "🧲" },
          item_party: { bg: "#eab308", ico: "🌈" },
        };
        const info = map[kind] || { bg: "#f59e0b", ico: "⭐" };
        ctx.fillStyle = info.bg;
        ctx.beginPath();
        ctx.arc(x, y, 23, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.font = "23px sans-serif";
        ctx.fillText(info.ico, x, y + 1);
      }
      ctx.restore();
    }

    drawRunner(ctx) {
      const img = this.images[this.runner.id];
      const giantScale = this.giantTimer > 0 ? 1.8 : 1.0;
      const baseSize = 84 * giantScale;

      // 무적 깜빡임
      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) return;

      ctx.save();

      // 광속질주 무지개 꼬리!
      if (this.blastTimer > 0) {
        const cols = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#38bdf8", "#a855f7"];
        cols.forEach((c, idx) => {
          ctx.fillStyle = c;
          ctx.globalAlpha = 0.72;
          ctx.fillRect(PLAYER_X - 150, this.py - baseSize * 0.85 + idx * (baseSize * 0.13), 145, baseSize * 0.13);
        });
        ctx.globalAlpha = 1;
      }

      // 바닥 그림자
      if (!this.inBonusTime) {
        const heightAbove = Math.max(0, GROUND_Y - this.py);
        const shScale = Math.max(0.35, 1 - heightAbove / 260);
        ctx.fillStyle = "rgba(15,23,42,0.26)";
        ctx.beginPath();
        ctx.ellipse(PLAYER_X, GROUND_Y + 4, 30 * giantScale * shScale, 8 * shScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const bounce = this.py >= GROUND_Y - 2 && !this.isSliding && !this.inBonusTime
        ? Math.abs(Math.sin(this.runAnimTime * 16)) * 9
        : 0;
      const cy = this.py - (this.isSliding ? baseSize * 0.3 : baseSize * 0.5) - bounce;

      ctx.translate(PLAYER_X, cy);

      // 2단 점프 360도 공중 회전!
      if (this.spinAngle > 0) {
        ctx.rotate(this.spinAngle);
      } else if (this.isSliding) {
        ctx.rotate(-0.18);
      } else if (this.inBonusTime) {
        ctx.rotate(this.vy * 0.04);
      } else if (this.py >= GROUND_Y - 2) {
        ctx.rotate(Math.sin(this.runAnimTime * 16) * 0.09);
      }

      const sx = this.isSliding ? 1.24 : 1 + Math.sin(this.runAnimTime * 16) * 0.05;
      const sy = this.isSliding ? 0.58 : 1 - Math.sin(this.runAnimTime * 16) * 0.05;
      ctx.scale(sx, sy);

      // 오리지널 마스터 PNG 원형 그대로 출력!
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -baseSize * 0.5, -baseSize * 0.5, baseSize, baseSize);
      } else {
        ctx.fillStyle = this.runner.color;
        ctx.beginPath();
        ctx.arc(0, 0, baseSize * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 자석/보호막/거대화 오라 링
      if (this.shieldActive) {
        ctx.save();
        ctx.strokeStyle = "#4ade80";
        ctx.fillStyle = "rgba(74, 222, 128, 0.18)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(PLAYER_X, cy, baseSize * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (this.magnetTimer > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(PLAYER_X, cy, baseSize * 0.72 + Math.sin(this.runAnimTime * 10) * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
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
        hp: this.hp,
        maxHp: this.maxHp,
        score: this.score,
        coins: this.coins,
        distance: Math.floor(this.distance),
        jellies: this.jelliesEaten,
        runner: this.runner,
        relayOrder: this.relayOrder,
        relayIdx: this.relayIdx,
        biome: CFG.biomes[this.biomeIdx] || CFG.biomes[0],
        bonusCollected: [...this.bonusCollected],
        inBonusTime: this.inBonusTime,
        bonusTimer: this.bonusTimer,
        blastTimer: this.blastTimer,
        giantTimer: this.giantTimer,
        magnetTimer: this.magnetTimer,
        shieldActive: this.shieldActive,
      });
    }

    loop(now) {
      const dtSec = Math.min(0.05, Math.max(0.004, (now - this.lastFrameAt) / 1000));
      this.lastFrameAt = now;
      this.update(dtSec);
      this.render();
      this.rafId = requestAnimationFrame(this.loop);
    }

    getState() {
      return {
        mode: this.mode,
        runnerId: this.runner.id,
        relayIdx: this.relayIdx,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        score: this.score,
        coins: this.coins,
        distance: Math.floor(this.distance),
        jelliesEaten: this.jelliesEaten,
        biomeIdx: this.biomeIdx,
        inBonusTime: this.inBonusTime,
        bonusCount: this.bonusCount,
        isSliding: this.isSliding,
        jumpsLeft: this.jumpsLeft,
        py: Math.round(this.py),
        blastTimer: Number(this.blastTimer.toFixed(2)),
        giantTimer: Number(this.giantTimer.toFixed(2)),
        magnetTimer: Number(this.magnetTimer.toFixed(2)),
        saveState: JSON.parse(JSON.stringify(this.saveState)),
      };
    }
  }

  window.KkoryongRunEngine = KkoryongRunEngine;
})();
