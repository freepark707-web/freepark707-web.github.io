(() => {
  "use strict";

  // WebAudio 코믹 사운드 (우당탕 / 에구 / 어어어 / 뿅 + 뒤뚱/통통/드리프트/아이템 — 첫 터치 후 재생!)
  class DrawKartSFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this._unlocked = false;
      this._lastBoing = 0;
      this._lastUhOh = 0;
    }

    unlock() {
      this._unlocked = true;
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

    _comedySoundsAllowed() {
      const c = window.DRAW_KART_CONFIG && window.DRAW_KART_CONFIG.comedy;
      return !c || c.soundsEnabled !== false;
    }

    _tone(freq, endFreq, dur, type = "sine", vol = 0.14, delay = 0) {
      if (this.muted || !this._unlocked) return;
      if (!this.ctx) this.unlock();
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

    _noise(dur, vol = 0.12, delay = 0, cutoff = 1600) {
      if (this.muted || !this._unlocked || !this.ctx) return;
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(cutoff, t0);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.ctx.destination);
      src.start(t0);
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

    // 🤪 코믹 사운드 4종: 어어어 / 우당탕 / 에구 / 뿅!
    uhOh() {
      if (!this._comedySoundsAllowed()) return;
      const now = performance.now();
      if (now - this._lastUhOh < 1200) return;
      this._lastUhOh = now;
      // 기우뚱 "어어어~" 떨리는 만화 워블
      this._tone(420, 540, 0.09, "triangle", 0.10, 0);
      this._tone(540, 340, 0.13, "triangle", 0.11, 0.09);
    }
    crashTumble() {
      if (!this._comedySoundsAllowed()) return;
      // "우당탕! + 에구~" 코믹 만화 낙상 + 데굴데굴 바운스!
      this._noise(0.18, 0.16, 0, 1400);
      this._tone(580, 150, 0.20, "sawtooth", 0.11, 0);
      this._tone(340, 190, 0.14, "sine", 0.12, 0.18); // 에구~
      this._tone(220, 460, 0.11, "triangle", 0.10, 0.32); // 통! 바운스
    }
    aigu() {
      if (!this._comedySoundsAllowed()) return;
      // 귀여운 "에구~" 슬라이드 + 별 띠링
      this._tone(520, 240, 0.18, "sine", 0.12, 0);
      this._tone(980, 1320, 0.09, "sine", 0.08, 0.14);
    }
    pyongMount() {
      if (!this._comedySoundsAllowed()) return;
      // 다시 안장에 기어올라 탑승하는 유쾌한 "뿅~!"
      this._tone(290, 920, 0.16, "sine", 0.15, 0);
      this._tone(660, 1180, 0.12, "triangle", 0.12, 0.08);
    }
    dizzyStars() {
      if (!this._comedySoundsAllowed()) return;
      [880, 1046, 784, 1175].forEach((f, i) => this._tone(f, f * 1.04, 0.08, "sine", 0.07, i * 0.07));
    }
    kartSwap() {
      if (!this._comedySoundsAllowed()) return;
      // 🤪 "띠요옹~ 뿅! 띠링!" 차 바꿔타기 코믹 스위치 효과음!
      this._tone(330, 740, 0.12, "triangle", 0.15, 0.00);
      this._tone(740, 420, 0.11, "triangle", 0.14, 0.11);
      this._tone(587, 1175, 0.16, "sine", 0.16, 0.21);
      this._tone(1046, 1318, 0.12, "sine", 0.11, 0.34);
    }
    waterSplash() {
      // 💦 풍덩!! 큰 물보라 + 뽀글뽀글 입수 사운드
      this._noise(0.32, 0.20, 0.00, 1200);
      this._tone(240, 95, 0.18, "sine", 0.16, 0.00);
      this._tone(320, 620, 0.10, "sine", 0.10, 0.14);
      this._tone(440, 780, 0.10, "sine", 0.09, 0.23);
    }
    waterPaddle() {
      // 🏊 어푸어푸 물장구 소리
      this._noise(0.14, 0.10, 0.00, 1800);
      this._tone(280, 460, 0.09, "sine", 0.08, 0.02);
    }
    waterExit() {
      // 🌊 푸하! 육지 탈출 + 물 털고 점프 사운드
      this._noise(0.16, 0.12, 0.00, 2200);
      this._tone(360, 820, 0.15, "triangle", 0.14, 0.02);
      this._tone(660, 1080, 0.14, "sine", 0.13, 0.11);
    }

    tumble() { this.crashTumble(); }
    recoverHop() { this.pyongMount(); }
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
    itemUse() { this._tone(440, 880, 0.14, "triangle", 0.14); }
    hitSpin() { this.crashTumble(); }
    shieldBlock() { this._tone(740, 1180, 0.15, "sine", 0.15); }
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
