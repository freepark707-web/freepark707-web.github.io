(() => {
  "use strict";

  // 132BPM 쿠키런 스타일 경쾌 신스 BGM + 젤리 도레미파솔라시도 도파민 SFX!
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let jellyScaleIdx = 0;
  let lastJellyAt = 0;

  const JELLY_SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
  const BGM_LEAD = [
    523, 659, 784, 1046,  880, 784, 659, 784,
    587, 698, 880, 987,   1046, 880, 784, 659,
  ];
  const BGM_BASS = [
    261, 0, 261, 196,  220, 0, 220, 196,
    174, 0, 196, 0,    261, 196, 261, 0,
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

  function tone(freq, dur, type = "sine", vol = 0.2, delay = 0, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.2, delay = 0, cutoff = 1600) {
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

  function startBgm() {
    if (bgmTimer || muted) return;
    const c = ensureCtx();
    if (!c) return;
    // 132 BPM 8th note = ~227ms
    bgmTimer = window.setInterval(() => {
      if (muted || !ctx || ctx.state !== "running") return;
      const l = BGM_LEAD[bgmStep % BGM_LEAD.length];
      const b = BGM_BASS[bgmStep % BGM_BASS.length];
      if (l > 0) tone(l, 0.12, "triangle", 0.04, 0);
      if (b > 0) tone(b, 0.14, "sine", 0.045, 0);
      bgmStep += 1;
    }, 227);
  }

  function stopBgm() {
    if (bgmTimer) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  window.RUN_SFX = {
    unlock() {
      ensureCtx();
      startBgm();
    },
    toggleMute() {
      muted = !muted;
      if (muted) stopBgm();
      else startBgm();
      return muted;
    },
    jump(isDouble) {
      if (isDouble) {
        tone(420, 0.13, "triangle", 0.22, 0, 920);
        tone(660, 0.11, "sine", 0.16, 0.04, 1180);
      } else {
        tone(300, 0.12, "triangle", 0.22, 0, 640);
      }
    },
    slide() {
      noise(0.11, 0.16, 0, 2200);
      tone(280, 0.09, "sine", 0.12, 0, 160);
    },
    jelly(isBear) {
      const now = performance.now();
      if (now - lastJellyAt > 360) jellyScaleIdx = 0;
      else jellyScaleIdx = (jellyScaleIdx + 1) % JELLY_SCALE.length;
      lastJellyAt = now;
      const f = JELLY_SCALE[jellyScaleIdx] * (isBear ? 1.25 : 1);
      tone(f, isBear ? 0.11 : 0.07, isBear ? "triangle" : "sine", isBear ? 0.2 : 0.15, 0, f * 1.15);
    },
    coin() {
      tone(987, 0.06, "sine", 0.15, 0);
      tone(1318, 0.11, "sine", 0.16, 0.05);
    },
    potion() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, "sine", 0.2, i * 0.045));
    },
    itemBlast() {
      tone(260, 0.34, "sawtooth", 0.24, 0, 1240);
      noise(0.24, 0.22, 0, 3200);
    },
    itemGiant() {
      tone(180, 0.28, "triangle", 0.28, 0, 460);
      tone(360, 0.22, "sine", 0.2, 0.08, 720);
    },
    itemMagnet() {
      [440, 660, 880].forEach((f, i) => tone(f, 0.12, "triangle", 0.2, i * 0.05));
    },
    bonusLetter() {
      [659, 880, 1318].forEach((f, i) => tone(f, 0.14, "triangle", 0.22, i * 0.05));
    },
    bonusTimeStart() {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.18, "triangle", 0.24, i * 0.06));
    },
    smash() {
      tone(160, 0.16, "sawtooth", 0.26, 0, 55);
      noise(0.16, 0.26, 0, 1500);
    },
    skill() {
      [587, 784, 1046, 1318].forEach((f, i) => tone(f, 0.15, "triangle", 0.22, i * 0.05));
    },
    relay() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, "triangle", 0.25, i * 0.07));
    },
    hit() {
      tone(200, 0.22, "sawtooth", 0.26, 0, 70);
      noise(0.2, 0.26, 0, 950);
    },
    gameOver() {
      [440, 392, 349, 261].forEach((f, i) => tone(f, 0.22, "triangle", 0.2, i * 0.12));
    },
  };
})();
