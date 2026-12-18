(() => {
  "use strict";

  // ===== PURE ZERO-FILE WEB AUDIO STUDIO ENGINE (Suika Pitch-Rising "Ppong♪" + Luxury Hooks) =====
  // Zero external MP3s! Unlocks automatically on first pointerdown/touchstart/click/keydown.
  const SOUND_KEY = "kkoryong_suika_3d_sound_v1";
  let enabled = true;
  try {
    if (localStorage.getItem(SOUND_KEY) === "0") enabled = false;
  } catch (_) {}

  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let sparkleEQ = null;
  let noiseBuf = null;
  const lastMs = new Map();

  // 11-Tier Ascending Pentatonic/Major Scale (Cherry C5 -> Watermelon G6!)
  const TIER_FREQS = [
    0,
    523.25,  // 1: C5  🍒
    587.33,  // 2: D5  🍓
    659.25,  // 3: E5  🍇
    739.99,  // 4: F#5 🍊
    783.99,  // 5: G5  🍩
    880.00,  // 6: A5  🍎
    987.77,  // 7: B5  💛 나룡이
    1046.50, // 8: C6  🩷 뚱룡이
    1174.66, // 9: D6  💙 귀룡이
    1318.51, // 10: E6 💚 꼬룡이
    1567.98, // 11: G6 🍉👑 수박왕관
  ];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      sparkleEQ = ctx.createBiquadFilter();
      sparkleEQ.type = "highshelf";
      sparkleEQ.frequency.value = 3800;
      sparkleEQ.gain.value = 3.2;

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 14;
      compressor.ratio.value = 4.5;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.12;

      masterGain = ctx.createGain();
      masterGain.gain.value = enabled ? 0.92 : 0.0;

      sparkleEQ.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Reusable short white-noise buffer for crisp pops, ice shatter & fireworks
      const len = Math.floor(ctx.sampleRate * 0.35);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    ensureCtx();
  }

  ["pointerdown", "touchstart", "click", "keydown"].forEach((ev) => {
    window.addEventListener(ev, unlock, { passive: true });
  });

  function rateLimit(key, ms) {
    const now = performance.now();
    const prev = lastMs.get(key) || 0;
    if (now - prev < ms) return false;
    lastMs.set(key, now);
    return true;
  }

  function playTone(freq, dur, opts = {}) {
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + (opts.delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (opts.midFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.midFreq), t0 + dur * (opts.midAt || 0.32));
    }
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endFreq), t0 + dur);
    }

    const vol = Math.min(0.85, Math.max(0.001, opts.vol || 0.22));
    const attack = opts.attack || 0.008;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(g);
    g.connect(sparkleEQ);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playNoiseBurst(dur, opts = {}) {
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac || !noiseBuf) return;
    const t0 = ac.currentTime + (opts.delay || 0);
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ac.createBiquadFilter();
    filt.type = opts.filterType || "bandpass";
    filt.frequency.setValueAtTime(opts.freq || 1800, t0);
    if (opts.endFreq) filt.frequency.exponentialRampToValueAtTime(opts.endFreq, t0 + dur);
    filt.Q.value = opts.q || 1.8;

    const g = ac.createGain();
    g.gain.setValueAtTime(opts.vol || 0.16, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filt);
    filt.connect(g);
    g.connect(sparkleEQ);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // ===== 1) THE ADDICTIVE SUIKA CORE: "뽕♪뽕♪뽕♬" PITCH-RISING MERGE POP! =====
  function merge(tierLevel = 2, combo = 1, isLucky = false) {
    if (!enabled) return;
    const lv = Math.max(1, Math.min(11, tierLevel));
    // Pitch rises cleanly with BOTH tier level AND combo chain!
    const comboMult = Math.pow(1.059463, Math.min(7, Math.max(0, combo - 1)));
    const f = TIER_FREQS[lv] * comboMult;
    // Volume grows crisply on higher combos so cascades feel exhilarating!
    const volBoost = Math.min(1.55, 1 + Math.max(0, combo - 1) * 0.14 + lv * 0.025);

    // Layer A: Juicy rubbery "뽕♪" bubble pop pitch-bend!
    playTone(f * 0.56, 0.17, {
      type: "sine",
      midFreq: f * 1.04,
      midAt: 0.28,
      endFreq: f * 1.16,
      vol: 0.26 * volBoost,
      attack: 0.005,
    });
    // Layer B: Warm woody marimba body harmonic
    playTone(f, 0.22, {
      type: "triangle",
      endFreq: f * 1.03,
      vol: 0.15 * volBoost,
      delay: 0.012,
    });
    // Layer C: Sparkling crystal overtone ding on Lv.4+ or combos!
    if (lv >= 4 || combo >= 2) {
      playTone(f * 1.5, 0.24, {
        type: "sine",
        endFreq: f * 1.54,
        vol: 0.09 * volBoost,
        delay: 0.028,
      });
    }
    // Extra golden chime shimmer on Lucky 2x merge!
    if (isLucky) {
      [f * 1.25, f * 1.5, f * 2.0].forEach((nf, i) => {
        playTone(nf, 0.24, { type: "sine", vol: 0.13, delay: 0.04 + i * 0.045 });
      });
    }
  }

  // ===== 2) LIGHT TACTILE "톡!" DROP & LANDING =====
  function drop(lv = 1) {
    if (!rateLimit("drop", 50)) return;
    const f = 360 + lv * 28;
    playTone(f, 0.075, { type: "sine", endFreq: f * 0.62, vol: 0.14, attack: 0.004 });
  }

  function land(lv = 1, speed = 4) {
    if (!rateLimit("land", 75)) return;
    const f = Math.max(120, 260 - lv * 14);
    const v = Math.min(0.16, 0.05 + speed * 0.014);
    playTone(f, 0.065, { type: "triangle", endFreq: f * 0.65, vol: v, attack: 0.003 });
  }

  // ===== 3) DRAGON AWAKENING "반짝✨챠임" (T7..T11) =====
  function awaken(lv = 7) {
    const base = lv >= 11 ? 783.99 : lv >= 9 ? 659.25 : 523.25;
    [1, 1.25, 1.5, 2.0, 2.5].forEach((mult, i) => {
      playTone(base * mult, 0.34, { type: "sine", vol: 0.15, delay: i * 0.052 });
      playTone(base * mult * 0.5, 0.22, { type: "triangle", vol: 0.07, delay: i * 0.052 });
    });
  }

  // ===== 4) STAGE CLEAR "빠밤! 팡파레" + STAR DINGS + FIREWORK POPS =====
  function firework(delay = 0) {
    playNoiseBurst(0.24, { freq: 1400 + Math.random() * 800, endFreq: 450, vol: 0.16, delay });
    [1318.5, 1760, 2093].forEach((f, i) => {
      playTone(f, 0.18, { type: "sine", vol: 0.07, delay: delay + 0.04 + i * 0.04 });
    });
  }

  function stageClear(stars = 3) {
    // Crisp joyful "따-다-단~ 빠밤!!" brass + marimba fanfare!
    const notes = [
      { f: 523.25, t: 0.00, d: 0.13 }, // C5
      { f: 659.25, t: 0.10, d: 0.13 }, // E5
      { f: 783.99, t: 0.20, d: 0.13 }, // G5
      { f: 1046.5, t: 0.31, d: 0.24 }, // C6!
      { f: 783.99, t: 0.52, d: 0.12 }, // G5
      { f: 1046.5, t: 0.64, d: 0.55 }, // C6!! (빠밤!)
    ];
    for (const n of notes) {
      playTone(n.f, n.d, { type: "triangle", vol: 0.22, delay: n.t });
      playTone(n.f * 0.5, n.d, { type: "sawtooth", vol: 0.075, delay: n.t });
      playTone(n.f * 2.0, n.d * 0.7, { type: "sine", vol: 0.06, delay: n.t + 0.01 });
    }
    // Star slam sparkle chimes!
    for (let s = 0; s < stars; s += 1) {
      playTone(1046.5 * Math.pow(1.122, s * 2), 0.26, { type: "sine", vol: 0.14, delay: 0.12 + s * 0.17 });
    }
    firework(0.22);
    firework(0.68);
    firework(1.15);
  }

  function doubleWatermelon() {
    awaken(11);
    firework(0.12);
    firework(0.45);
    firework(0.82);
  }

  // ===== 5) DANGER LINE TENSION WARNING (Heartbeat + Urgent Beep!) =====
  function dangerWarning(intensity = 0.6) {
    if (!rateLimit("danger", 460)) return;
    // Deep heart thump "두근!"
    playTone(92, 0.11, { type: "sine", endFreq: 48, vol: 0.20 + intensity * 0.12 });
    playTone(82, 0.10, { type: "sine", endFreq: 44, vol: 0.15 + intensity * 0.10, delay: 0.13 });
    // Crisp high tension warning pip when overflowing!
    if (intensity >= 0.85) {
      playTone(880, 0.09, { type: "triangle", endFreq: 740, vol: 0.13, delay: 0.02 });
    }
  }

  function shotTick(remainSec = 2) {
    if (!rateLimit("shotTick", 280)) return;
    const f = remainSec <= 1 ? 987.77 : 783.99;
    playTone(f, 0.07, { type: "triangle", vol: 0.14 });
  }

  // ===== 6) FEVER OVERDRIVE IGNITION =====
  function feverStart() {
    playTone(320, 0.36, { type: "sawtooth", endFreq: 1320, vol: 0.11 });
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      playTone(f, 0.26, { type: "triangle", vol: 0.16, delay: i * 0.045 });
    });
  }

  // ===== 7) BOOSTERS & STAGE GIMMICKS =====
  function shake() {
    playNoiseBurst(0.24, { freq: 520, endFreq: 220, vol: 0.18, q: 1.0 });
    playTone(160, 0.18, { type: "triangle", endFreq: 95, vol: 0.18 });
  }
  function hammer() {
    playTone(540, 0.11, { type: "triangle", endFreq: 190, vol: 0.24 });
    playNoiseBurst(0.10, { freq: 2200, endFreq: 800, vol: 0.16, delay: 0.02 });
  }
  function swap() {
    playTone(460, 0.08, { type: "sine", endFreq: 760, vol: 0.14 });
    playTone(680, 0.09, { type: "sine", endFreq: 960, vol: 0.11, delay: 0.04 });
  }
  function iceCrack() {
    playNoiseBurst(0.16, { filterType: "highpass", freq: 3400, vol: 0.18 });
    playTone(1760, 0.14, { type: "sine", endFreq: 2349, vol: 0.12 });
    playTone(2093, 0.16, { type: "triangle", vol: 0.10, delay: 0.04 });
  }
  function bombDefuse() {
    [659.25, 880, 1318.5].forEach((f, i) => playTone(f, 0.16, { type: "sine", vol: 0.15, delay: i * 0.05 }));
  }
  function bombExplode() {
    playNoiseBurst(0.32, { filterType: "lowpass", freq: 900, endFreq: 120, vol: 0.30, q: 0.8 });
    playTone(140, 0.30, { type: "sawtooth", endFreq: 38, vol: 0.24 });
  }
  function bumperHit() {
    if (!rateLimit("bumper", 70)) return;
    playTone(620, 0.12, { type: "triangle", endFreq: 1120, vol: 0.18 });
  }
  function trampolineBounce() {
    if (!rateLimit("tramp", 90)) return;
    playTone(220, 0.22, { type: "sine", midFreq: 480, endFreq: 780, vol: 0.22 });
  }
  function gameOver() {
    [440, 392, 349.23, 293.66].forEach((f, i) => {
      playTone(f, 0.24, { type: "triangle", vol: 0.15, delay: i * 0.12 });
    });
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    try { localStorage.setItem(SOUND_KEY, enabled ? "1" : "0"); } catch (_) {}
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(enabled ? 0.92 : 0.0, ctx.currentTime, 0.02);
    }
  }

  window.SUIKA_SFX = {
    unlock,
    setEnabled,
    isEnabled: () => enabled,
    getState: () => ({ enabled, ctxState: ctx ? ctx.state : "uninitialized" }),
    merge,
    drop,
    land,
    awaken,
    stageClear,
    firework,
    doubleWatermelon,
    dangerWarning,
    shotTick,
    feverStart,
    shake,
    hammer,
    swap,
    iceCrack,
    bombDefuse,
    bombExplode,
    bumperHit,
    trampolineBounce,
    gameOver,
  };
})();
