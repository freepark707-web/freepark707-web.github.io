(() => {
  "use strict";

  // WebAudio 코믹 뒤뚱 + 통통 점프 + 꽈당 + 드리프트/아이템 사운드 (외부 파일 의존 0%)
  class DrawKartSFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this._lastBoing = 0;
    }

    unlock() {
      if (this.muted) return;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
      } catch (_) {}
    }

    _tone(freq, endFreq, dur, type = "sine", vol = 0.14, delay = 0) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    drawStroke() { this._tone(420, 620, 0.06, "sine", 0.08); }
    shapeReady() {
      this._tone(523, 659, 0.09, "triangle", 0.13, 0);
      this._tone(659, 880, 0.12, "triangle", 0.13, 0.07);
    }
    countdown(go = false) {
      if (go) {
        this._tone(587, 880, 0.16, "triangle", 0.18, 0);
        this._tone(880, 1175, 0.24, "sine", 0.18, 0.08);
      } else {
        this._tone(440, 420, 0.11, "triangle", 0.14);
      }
    }
    boing() {
      const now = performance.now();
      if (now - this._lastBoing < 240) return;
      this._lastBoing = now;
      this._tone(210, 560, 0.16, "sine", 0.11);
    }
    tumble() {
      // 코믹 만화 "미끄덩~ 띠용!" 사운드
      this._tone(520, 160, 0.18, "sine", 0.15, 0);
      this._tone(180, 440, 0.16, "triangle", 0.12, 0.16);
    }
    recoverHop() {
      this._tone(320, 740, 0.14, "triangle", 0.12);
    }
    boost(level = 1) {
      const base = 360 + level * 120;
      this._tone(base, base * 2.1, 0.24, "sawtooth", 0.11);
      this._tone(base * 1.5, base * 2.4, 0.20, "triangle", 0.11, 0.04);
    }
    driftHop() { this._tone(280, 460, 0.08, "triangle", 0.10); }
    itemBox() {
      this._tone(523, 659, 0.08, "triangle", 0.14, 0);
      this._tone(784, 1046, 0.12, "sine", 0.14, 0.07);
    }
    itemUse() {
      this._tone(440, 880, 0.14, "triangle", 0.14);
    }
    hitSpin() {
      this._tone(360, 120, 0.24, "sawtooth", 0.14, 0);
      this._tone(260, 95, 0.20, "square", 0.08, 0.08);
    }
    shieldBlock() {
      this._tone(740, 1180, 0.15, "sine", 0.15);
    }
    lap() {
      this._tone(523, 659, 0.11, "triangle", 0.16, 0);
      this._tone(659, 784, 0.11, "triangle", 0.16, 0.09);
      this._tone(784, 1046, 0.18, "triangle", 0.16, 0.18);
    }
    finish(rank = 1) {
      if (rank === 1) {
        [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, f * 1.04, 0.22, "triangle", 0.16, i * 0.09));
      } else {
        [440, 523, 659].forEach((f, i) => this._tone(f, f * 1.02, 0.18, "sine", 0.14, i * 0.10));
      }
    }
  }

  window.DRAW_KART_SFX = new DrawKartSFX();
})();
