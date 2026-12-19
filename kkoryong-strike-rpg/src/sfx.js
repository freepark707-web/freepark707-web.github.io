(() => {
  "use strict";

  // Zero-File Web Audio 몬스터스트라이크급 타격·우정콤보·리니지 강화 사운드!
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = "sine", vol = 0.22, delay = 0, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.22, delay = 0, cutoff = 1400) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(cutoff, t0);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start(t0);
  }

  window.STRIKE_SFX = {
    unlock() { ensureCtx(); },
    toggleMute() { muted = !muted; return muted; },
    launch(isSS) {
      tone(isSS ? 320 : 220, 0.2, "sawtooth", isSS ? 0.3 : 0.22, 0, isSS ? 980 : 560);
      noise(0.12, isSS ? 0.26 : 0.14, 0, 2200);
    },
    wallBounce() {
      tone(340, 0.06, "triangle", 0.16, 0, 190);
    },
    hitEnemy(combo, isCrit, isWeak) {
      const base = Math.min(920, 260 + combo * 28);
      if (isWeak || isCrit) {
        tone(base * 1.4, 0.12, "sawtooth", 0.28, 0, base * 2.1);
        tone(120, 0.22, "triangle", 0.32, 0, 48);
        noise(0.16, 0.26, 0, 2600);
      } else {
        tone(base, 0.09, "triangle", 0.22, 0, base * 0.65);
        noise(0.08, 0.14, 0, 1500);
      }
    },
    friendshipCombo(comboId) {
      if (comboId === "cross_laser") {
        tone(520, 0.28, "sawtooth", 0.25, 0, 1320);
        noise(0.26, 0.26, 0.02, 3200);
      } else if (comboId === "homing_orbs") {
        [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.1, "sine", 0.2, i * 0.04, f * 1.3));
      } else if (comboId === "quake_ring") {
        tone(110, 0.36, "sawtooth", 0.32, 0, 36);
        noise(0.32, 0.32, 0, 720);
      } else {
        [320, 480, 640].forEach((f, i) => tone(f, 0.12, "triangle", 0.22, i * 0.05, f * 1.4));
      }
    },
    enemyKill() {
      tone(523, 0.12, "triangle", 0.24, 0, 784);
      tone(1046, 0.22, "sine", 0.24, 0.08, 1568);
      noise(0.18, 0.22, 0, 2400);
    },
    enemyAttack() {
      tone(180, 0.2, "sawtooth", 0.24, 0, 75);
      noise(0.15, 0.22, 0, 900);
    },
    heal() {
      tone(587, 0.12, "sine", 0.2, 0, 880);
      tone(880, 0.18, "sine", 0.22, 0.08, 1174);
    },
    enchantSuccess(lvl) {
      const b = 440 + Math.min(lvl, 10) * 35;
      tone(b, 0.12, "triangle", 0.25, 0);
      tone(b * 1.25, 0.14, "triangle", 0.26, 0.08);
      tone(b * 1.5, 0.18, "sine", 0.28, 0.16);
      tone(b * 2.0, 0.34, "sine", 0.3, 0.24);
    },
    enchantFail() {
      tone(220, 0.18, "sawtooth", 0.22, 0, 120);
      tone(145, 0.26, "sawtooth", 0.22, 0.12, 82);
    },
    promote() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, "triangle", 0.26, i * 0.08));
    },
    victory(tierId) {
      const notes = tierId === "legend" ? [523, 659, 784, 1046, 1318, 1568] : [523, 659, 784, 1046];
      notes.forEach((f, i) => tone(f, 0.24, "triangle", 0.28, i * 0.09));
    },
    defeat() {
      tone(310, 0.18, "triangle", 0.22, 0, 220);
      tone(220, 0.28, "triangle", 0.22, 0.16, 150);
    },
  };
})();
