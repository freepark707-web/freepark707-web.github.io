(() => {
  "use strict";

  // Zero-File Web Audio — 쿠키런 × 브롤스타즈 × 앵그리버드 도파민 사운드 & 128BPM 경쾌 BGM!
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;

  // C 메이저 상승 음계 (콤보 올라갈수록 도→레→미→파→솔→라→시→도!)
  const COMBO_SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
  // 128 BPM 경쾌한 간식 왕국 멜로디 (16스텝 루프)
  const BGM_MELODY = [
    523, 659, 784, 659,  880, 784, 659, 587,
    523, 587, 659, 784,  1046, 880, 784, 659,
  ];
  const BGM_BASS = [
    261, 0, 196, 0,  220, 0, 196, 0,
    174, 0, 196, 0,  261, 0, 196, 0,
  ];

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

  function startBgmLoop() {
    if (bgmTimer || muted) return;
    const c = ensureCtx();
    if (!c) return;
    // 128 BPM 8th-note = ~234ms
    bgmTimer = window.setInterval(() => {
      if (muted || !ctx || ctx.state !== "running") return;
      const mel = BGM_MELODY[bgmStep % BGM_MELODY.length];
      const bas = BGM_BASS[bgmStep % BGM_BASS.length];
      if (mel > 0) tone(mel, 0.14, "triangle", 0.042, 0);
      if (bas > 0) tone(bas, 0.16, "sine", 0.048, 0);
      bgmStep += 1;
    }, 234);
  }

  function stopBgmLoop() {
    if (bgmTimer) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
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
    unlock() {
      ensureCtx();
      startBgmLoop();
    },
    toggleMute() {
      muted = !muted;
      if (muted) stopBgmLoop();
      else startBgmLoop();
      return muted;
    },
    launch(isSS) {
      tone(isSS ? 340 : 240, 0.22, "sawtooth", isSS ? 0.28 : 0.2, 0, isSS ? 1040 : 620);
      noise(0.12, isSS ? 0.24 : 0.12, 0, 2200);
    },
    airSkill(heroId) {
      if (heroId === "kkoryong") {
        tone(380, 0.24, "sawtooth", 0.28, 0, 1280);
        noise(0.18, 0.26, 0, 2800);
      } else if (heroId === "gwiryeong") {
        [660, 880, 1174].forEach((f, i) => tone(f, 0.12, "sine", 0.22, i * 0.04, f * 1.3));
      } else if (heroId === "naryong") {
        tone(125, 0.34, "sawtooth", 0.3, 0, 40);
        noise(0.28, 0.28, 0, 800);
      } else {
        tone(220, 0.2, "triangle", 0.28, 0, 680);
        noise(0.2, 0.24, 0.04, 1800);
      }
    },
    superReady() {
      [523, 659, 784, 1046, 1568].forEach((f, i) => tone(f, 0.16, "triangle", 0.24, i * 0.05));
    },
    wallBounce() {
      tone(380, 0.055, "triangle", 0.14, 0, 210);
    },
    bumperBoing() {
      tone(320, 0.16, "sine", 0.26, 0, 980);
      tone(640, 0.14, "triangle", 0.18, 0.05, 1320);
    },
    cookieCrack() {
      noise(0.09, 0.24, 0, 2600);
      tone(290, 0.07, "square", 0.14, 0, 150);
    },
    cookieBreak() {
      noise(0.18, 0.3, 0, 3200);
      tone(520, 0.1, "triangle", 0.2, 0, 880);
      tone(784, 0.14, "sine", 0.22, 0.05, 1174);
    },
    cageCrack() {
      tone(1280, 0.09, "triangle", 0.22, 0, 740);
      noise(0.1, 0.22, 0, 4200);
    },
    cageBreak() {
      noise(0.24, 0.28, 0, 4800);
      [659, 880, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.2, "triangle", 0.26, i * 0.065));
    },
    tntBoom() {
      tone(140, 0.42, "sawtooth", 0.34, 0, 34);
      noise(0.38, 0.36, 0, 950);
      tone(587, 0.16, "triangle", 0.22, 0.08, 1046);
    },
    feverStart() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, "triangle", 0.22, i * 0.055));
    },
    hitEnemy(combo, isCrit, isWeak) {
      const idx = Math.min(COMBO_SCALE.length - 1, Math.max(0, (combo || 1) - 1));
      const note = COMBO_SCALE[idx];
      if (isWeak || isCrit) {
        tone(note, 0.14, "sawtooth", 0.24, 0, note * 1.5);
        tone(130, 0.2, "triangle", 0.3, 0, 52);
        noise(0.14, 0.22, 0, 2600);
      } else {
        tone(note, 0.095, "triangle", 0.22, 0, note * 1.08);
        noise(0.06, 0.11, 0, 1800);
      }
    },
    friendshipCombo(comboId) {
      if (comboId === "cross_laser") {
        tone(520, 0.28, "sawtooth", 0.24, 0, 1320);
        noise(0.24, 0.22, 0.02, 3200);
      } else if (comboId === "homing_orbs") {
        [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.1, "sine", 0.19, i * 0.04, f * 1.3));
      } else if (comboId === "quake_ring") {
        tone(110, 0.34, "sawtooth", 0.3, 0, 38);
        noise(0.3, 0.28, 0, 720);
      } else {
        [360, 520, 720].forEach((f, i) => tone(f, 0.12, "triangle", 0.2, i * 0.05, f * 1.35));
      }
    },
    enemyKill() {
      tone(523, 0.12, "triangle", 0.24, 0, 784);
      tone(1046, 0.22, "sine", 0.24, 0.08, 1568);
      noise(0.16, 0.2, 0, 2400);
    },
    enemyWarn() {
      tone(440, 0.09, "square", 0.14, 0, 370);
      tone(370, 0.11, "square", 0.14, 0.09, 310);
    },
    enemyAttack() {
      tone(220, 0.22, "sawtooth", 0.26, 0, 72);
      noise(0.18, 0.24, 0, 1000);
    },
    heal() {
      tone(587, 0.12, "sine", 0.2, 0, 880);
      tone(880, 0.18, "sine", 0.22, 0.08, 1174);
    },
    capsuleTap(step) {
      const f = 440 + step * 165;
      tone(f, 0.13, "triangle", 0.26, 0, f * 1.25);
      noise(0.06, 0.14, 0, 2200);
    },
    capsuleOpen(tierIdx) {
      const notes = tierIdx >= 3 ? [523, 659, 784, 1046, 1318, 1568, 2093] : [523, 659, 784, 1046, 1318];
      notes.forEach((f, i) => tone(f, 0.24, "triangle", 0.28, i * 0.075));
      noise(0.24, 0.22, 0, 3000);
    },
    enchantSuccess(lvl) {
      const b = 440 + Math.min(lvl, 10) * 35;
      tone(b, 0.12, "triangle", 0.25, 0);
      tone(b * 1.25, 0.14, "triangle", 0.26, 0.08);
      tone(b * 1.5, 0.18, "sine", 0.28, 0.16);
      tone(b * 2.0, 0.34, "sine", 0.3, 0.24);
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
