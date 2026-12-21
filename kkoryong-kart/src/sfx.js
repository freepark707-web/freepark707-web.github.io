(() => {
  "use strict";

  class KartSFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.engineOsc = null;
      this.engineGain = null;
    }

    unlock() {
      if (this.muted) return;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
        }
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
      } catch (_) {}
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.muted && this.engineGain && this.ctx) {
        try { this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); } catch (_) {}
      }
    }

    _tone(freq, dur, type = "sine", vol = 0.14, freqEnd = null, delay = 0) {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (freqEnd !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
        }
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_) {}
    }

    updateEngine(speedRatio, isDrifting, isBoosting) {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      try {
        if (!this.engineOsc) {
          const osc = this.ctx.createOscillator();
          const filt = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();
          osc.type = "sawtooth";
          filt.type = "lowpass";
          filt.frequency.value = 340;
          gain.gain.value = 0.0;
          osc.connect(filt);
          filt.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start();
          this.engineOsc = osc;
          this.engineGain = gain;
        }
        const now = this.ctx.currentTime;
        const baseFreq = 68 + Math.min(1.5, Math.max(0, speedRatio)) * 96 + (isBoosting ? 42 : 0) + (isDrifting ? 14 : 0);
        this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
        const targetVol = speedRatio > 0.05 ? (isBoosting ? 0.052 : 0.032) : 0.0;
        this.engineGain.gain.setTargetAtTime(targetVol, now, 0.08);
      } catch (_) {}
    }

    stopEngine() {
      if (this.engineGain && this.ctx) {
        try { this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06); } catch (_) {}
      }
    }

    playCountdown(isGo) {
      if (isGo) {
        this._tone(587.3, 0.14, "triangle", 0.22, 880, 0);
        this._tone(880, 0.28, "triangle", 0.24, 1174.6, 0.08);
      } else {
        this._tone(440, 0.16, "triangle", 0.18, 392);
      }
    }

    playHop() {
      this._tone(240, 0.11, "sine", 0.14, 460);
    }

    playDriftLevel(lv) {
      const f = lv === 1 ? 523 : lv === 2 ? 698 : 932;
      this._tone(f, 0.14, "triangle", 0.18, f * 1.32);
    }

    playBoost(strong = false) {
      this._tone(strong ? 260 : 210, strong ? 0.34 : 0.24, "sawtooth", strong ? 0.17 : 0.13, strong ? 780 : 560);
      this._tone(strong ? 520 : 420, 0.22, "triangle", 0.14, strong ? 1040 : 780, 0.04);
    }

    playItemBox() {
      this._tone(523.25, 0.08, "sine", 0.16, 659.25, 0);
      this._tone(659.25, 0.08, "sine", 0.16, 783.99, 0.07);
      this._tone(783.99, 0.14, "triangle", 0.18, 1046.5, 0.14);
    }

    playItemUse(cat) {
      if (cat === "boost") { this.playBoost(true); return; }
      if (cat === "defense") {
        this._tone(587, 0.15, "sine", 0.16, 880, 0);
        this._tone(880, 0.22, "sine", 0.14, 1174, 0.08);
        return;
      }
      if (cat === "disrupt") {
        this._tone(310, 0.16, "triangle", 0.16, 140);
        return;
      }
      // attack projectile
      this._tone(620, 0.16, "sawtooth", 0.14, 260);
    }

    playHit() {
      this._tone(190, 0.22, "sawtooth", 0.20, 62);
      this._tone(380, 0.16, "square", 0.12, 120, 0.03);
    }

    playShieldBlock() {
      this._tone(740, 0.14, "sine", 0.20, 1240);
      this._tone(988, 0.18, "triangle", 0.16, 1480, 0.06);
    }

    playMudSplat() {
      this._tone(155, 0.22, "triangle", 0.18, 72);
    }

    playThunder() {
      this._tone(820, 0.08, "sawtooth", 0.16, 220, 0);
      this._tone(160, 0.30, "sawtooth", 0.18, 52, 0.06);
    }

    playInkSplash() {
      this._tone(260, 0.12, "sine", 0.16, 110, 0);
      this._tone(190, 0.16, "triangle", 0.14, 78, 0.07);
    }

    playScooterHonk() {
      this._tone(520, 0.09, "square", 0.12, 540, 0);
      this._tone(520, 0.11, "square", 0.12, 540, 0.12);
    }

    playLap(isFinal) {
      if (isFinal) {
        this._tone(523, 0.12, "triangle", 0.20, null, 0);
        this._tone(659, 0.12, "triangle", 0.20, null, 0.11);
        this._tone(784, 0.12, "triangle", 0.20, null, 0.22);
        this._tone(1046, 0.34, "triangle", 0.24, null, 0.33);
      } else {
        this._tone(587, 0.11, "triangle", 0.17, null, 0);
        this._tone(784, 0.20, "triangle", 0.19, null, 0.1);
      }
    }

    playFinish(rank) {
      const notes = rank === 1 ? [523, 659, 784, 1046, 1318] : [440, 523, 659, 784];
      notes.forEach((n, i) => this._tone(n, i === notes.length - 1 ? 0.42 : 0.13, "triangle", 0.22, null, i * 0.12));
    }
  }

  window.KartSFX = KartSFX;
})();
