(() => {
  "use strict";

  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let gemIdx = 0;
  let lastGemAt = 0;

  const GEM_NOTES = [587, 659, 740, 880, 988, 1175, 1319, 1480];
  const BASS = [146, 146, 220, 146, 174, 174, 196, 164];
  const LEAD = [587, 0, 698, 659, 587, 523, 587, 880];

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

  function tone(freq, dur, type = "sine", vol = 0.18, delay = 0, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.18, delay = 0, cutoff = 1800) {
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
    bgmTimer = window.setInterval(() => {
      if (muted || !ctx || ctx.state !== "running") return;
      const b = BASS[bgmStep % BASS.length];
      const l = LEAD[bgmStep % LEAD.length];
      if (b > 0) tone(b, 0.12, "sawtooth", 0.032, 0);
      if (l > 0) tone(l, 0.1, "triangle", 0.036, 0);
      bgmStep += 1;
    }, 220);
  }

  function stopBgm() {
    if (bgmTimer) { window.clearInterval(bgmTimer); bgmTimer = null; }
  }

  window.SURV_SFX = {
    unlock() { ensureCtx(); startBgm(); },
    toggleMute() { muted = !muted; if (muted) stopBgm(); else startBgm(); return muted; },
    flame() { noise(0.08, 0.09, 0, 1400); },
    shoot() { tone(520, 0.07, "triangle", 0.14, 0, 220); },
    crit() { tone(1180, 0.09, "sawtooth", 0.17, 0, 1760); },
    boom() { tone(140, 0.24, "sawtooth", 0.24, 0, 42); noise(0.22, 0.22, 0, 950); },
    dash() { noise(0.14, 0.18, 0, 2800); tone(360, 0.14, "sine", 0.16, 0, 880); },
    dashWarn() { tone(620, 0.09, "square", 0.11, 0, 460); },
    snowball() { tone(360, 0.08, "sine", 0.12, 0, 210); },
    ultSquad() {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.22, "sawtooth", 0.18, i * 0.055));
      noise(0.28, 0.2, 0.05, 2400);
    },
    chestOpen() {
      [659, 880, 1046, 1318, 1760].forEach((f, i) => tone(f, 0.2, "triangle", 0.24, i * 0.06));
    },
    upgrade() {
      [587, 784, 1175].forEach((f, i) => tone(f, 0.14, "triangle", 0.2, i * 0.05));
    },
    kill() { tone(440, 0.06, "triangle", 0.14, 0, 740); },
    gem() {
      const now = performance.now();
      if (now - lastGemAt > 320) gemIdx = 0;
      else gemIdx = (gemIdx + 1) % GEM_NOTES.length;
      lastGemAt = now;
      tone(GEM_NOTES[gemIdx], 0.07, "sine", 0.14, 0, GEM_NOTES[gemIdx] * 1.15);
    },
    levelUp() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.18, "triangle", 0.22, i * 0.055));
    },
    bossWarn() {
      [220, 180, 220, 180].forEach((f, i) => tone(f, 0.18, "sawtooth", 0.22, i * 0.18, f * 0.8));
    },
    hit() { tone(170, 0.16, "sawtooth", 0.22, 0, 65); noise(0.14, 0.2, 0, 1000); },
    dangerPing(urgent = false) {
      // 두근두근 긴박한 심장박동 + 근접 경보음!
      tone(urgent ? 92 : 76, 0.09, "sine", urgent ? 0.18 : 0.12, 0, 48);
      tone(urgent ? 110 : 88, 0.08, "sine", urgent ? 0.14 : 0.09, 0.11, 52);
      if (urgent) tone(840, 0.055, "triangle", 0.08, 0.02, 620);
    },
    justDodge() {
      [784, 1046, 1568].forEach((f, i) => tone(f, 0.11, "triangle", 0.19, i * 0.035));
    },
    captureTick(progress = 0.5) {
      const f = 440 + Math.round(progress * 480);
      tone(f, 0.055, "sine", 0.11, 0, f * 1.08);
    },
    missionComplete() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, "triangle", 0.22, i * 0.06));
    },
    portalOpen() {
      [392, 523, 659, 784, 1046, 1568].forEach((f, i) => tone(f, 0.22, "sine", 0.2, i * 0.07));
    },
    stageClear() {
      [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.24, "triangle", 0.24, i * 0.065));
    },
    saveOk() {
      [659, 988].forEach((f, i) => tone(f, 0.12, "sine", 0.16, i * 0.06));
    },
    feverStart() {
      [440, 554, 659, 880, 1108, 1318, 1760].forEach((f, i) => tone(f, 0.19, "sawtooth", 0.16, i * 0.04));
      noise(0.22, 0.16, 0.04, 2600);
    },
    supplyDrop() {
      tone(980, 0.24, "sine", 0.14, 0, 390);
      [587, 880, 1175].forEach((f, i) => tone(f, 0.15, "triangle", 0.18, 0.22 + i * 0.06));
    },
    synergyEvo() {
      [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.24, "sawtooth", 0.15, i * 0.05));
    },
    heal() { [587, 880, 1175].forEach((f, i) => tone(f, 0.14, "sine", 0.18, i * 0.05)); },
    gameOver() { [392, 349, 311, 261].forEach((f, i) => tone(f, 0.24, "triangle", 0.2, i * 0.12)); },
  };
})();
