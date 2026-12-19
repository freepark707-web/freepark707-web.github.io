(() => {
  "use strict";

  // ===== V9 CINEMATIC ARCADE WEB AUDIO STUDIO ENGINE (Zero-File, Tier-Scaled Punch & Drama!) =====
  // Smaller fruits = crisp light "ppong♪" | Bigger fruits = LOUDER + Sub-Bass Boom + Chords
  // Dragon Awakenings (Lv.7..10) & Watermelon Crown (Lv.11) = Dramatic Cinematic Impact & Fanfare!
  const SOUND_KEY = "kkoryong_suika_3d_sound_v1";
  let enabled = true;
  try {
    if (localStorage.getItem(SOUND_KEY) === "0") enabled = false;
  } catch (_) {}

  let ctx = null;
  let masterGain = null;
  let limiter = null;
  let warmthShaper = null;
  let bassEQ = null;
  let presenceEQ = null;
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

  // Clear dramatic loudness curve: small fruits stay crisp & light, large fruits & dragons ROAR!
  const TIER_VOL_SCALE = [
    0.50, // 0
    0.50, // 1
    0.58, // 2: 🍓 light & cute
    0.70, // 3: 🍇
    0.86, // 4: 🍊 noticeable bump
    1.04, // 5: 🍩 punchy medium
    1.22, // 6: 🍎 weighty pop
    1.42, // 7: 💛 나룡이 awakening!
    1.56, // 8: 🩷 뚱룡이!
    1.70, // 9: 💙 귀룡이!
    1.85, // 10: 💚 꼬룡이!
    2.00, // 11: 🍉👑 LEGENDARY!
  ];

  function makeSoftClipCurve(amount = 2.4) {
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    return curve;
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      // Studio Mastering Chain: Warm Sub-Bass Boost -> Presence Bite -> Sparkle Air -> Soft Saturation -> Brickwall Limiter
      bassEQ = ctx.createBiquadFilter();
      bassEQ.type = "lowshelf";
      bassEQ.frequency.value = 155;
      bassEQ.gain.value = 4.5;

      presenceEQ = ctx.createBiquadFilter();
      presenceEQ.type = "peaking";
      presenceEQ.frequency.value = 2100;
      presenceEQ.Q.value = 1.1;
      presenceEQ.gain.value = 2.8;

      sparkleEQ = ctx.createBiquadFilter();
      sparkleEQ.type = "highshelf";
      sparkleEQ.frequency.value = 4600;
      sparkleEQ.gain.value = 3.6;

      warmthShaper = ctx.createWaveShaper();
      warmthShaper.curve = makeSoftClipCurve(1.65);
      warmthShaper.oversample = "2x";

      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -5.5;
      limiter.knee.value = 6;
      limiter.ratio.value = 10;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.09;

      masterGain = ctx.createGain();
      masterGain.gain.value = enabled ? 1.0 : 0.0;

      bassEQ.connect(presenceEQ);
      presenceEQ.connect(sparkleEQ);
      sparkleEQ.connect(warmthShaper);
      warmthShaper.connect(limiter);
      limiter.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Reusable 0.55s crisp white-noise buffer for impact transients, bursts, ice & fireworks
      const len = Math.floor(ctx.sampleRate * 0.55);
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
    if (opts.detune) osc.detune.setValueAtTime(opts.detune, t0);
    osc.frequency.setValueAtTime(Math.max(32, freq), t0);
    if (opts.midFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(32, opts.midFreq), t0 + dur * (opts.midAt || 0.28));
    }
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(32, opts.endFreq), t0 + dur);
    }

    const vol = Math.min(1.15, Math.max(0.001, opts.vol || 0.28));
    const attack = opts.attack || 0.006;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    if (opts.sustainAt && opts.sustainVol) {
      g.gain.linearRampToValueAtTime(Math.min(1.15, opts.sustainVol), t0 + dur * opts.sustainAt);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    if (opts.lowpass) {
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(opts.lowpass, t0);
      if (opts.lowpassEnd) lp.frequency.exponentialRampToValueAtTime(opts.lowpassEnd, t0 + dur);
      osc.connect(lp);
      lp.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(bassEQ);
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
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
    if (opts.endFreq) filt.frequency.exponentialRampToValueAtTime(Math.max(60, opts.endFreq), t0 + dur);
    filt.Q.value = opts.q || 1.6;

    const g = ac.createGain();
    const vol = Math.min(1.0, opts.vol || 0.22);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + (opts.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filt);
    filt.connect(g);
    g.connect(bassEQ);
    src.start(t0);
    src.stop(t0 + dur + 0.025);
  }

  // Deep tactile Sub-Bass Impact Thump ("둥!!" / "쾅!!") scaled by size!
  function playImpactBoom(strength = 1.0, delay = 0) {
    const s = Math.max(0.3, Math.min(2.2, strength));
    // Sub punch sweep (gives real physical weight on speakers & headphones!)
    playTone(135 + s * 22, 0.16 + s * 0.09, {
      type: "sine",
      midFreq: 68,
      midAt: 0.25,
      endFreq: 34,
      vol: Math.min(0.95, 0.34 * s),
      attack: 0.003,
      delay,
    });
    // Mid-bass chest knock so phone speakers hear the weight clearly!
    playTone(210 + s * 25, 0.11 + s * 0.04, {
      type: "triangle",
      endFreq: 72,
      vol: Math.min(0.68, 0.24 * s),
      attack: 0.003,
      delay,
    });
    // Crisp percussive burst transient
    playNoiseBurst(0.075 + s * 0.035, {
      filterType: "bandpass",
      freq: 1400 + s * 500,
      endFreq: 380,
      q: 1.1,
      vol: Math.min(0.42, 0.14 * s),
      delay,
    });
  }

  // ===== 1) THE ADDICTIVE SUIKA CORE: TIER-SCALED LOUDNESS + PITCH-RISING "뽕♪ -> 쾅뽕♬!!" =====
  function merge(tierLevel = 2, combo = 1, isLucky = false) {
    if (!enabled) return;
    const lv = Math.max(1, Math.min(11, tierLevel));
    const tierScale = TIER_VOL_SCALE[lv] || 1.0;
    const comboBoost = Math.min(1.55, 1 + Math.max(0, combo - 1) * 0.16);
    const totalPower = tierScale * comboBoost;

    // Pitch rises cleanly with BOTH tier level AND combo chain!
    const comboMult = Math.pow(1.059463, Math.min(8, Math.max(0, combo - 1)));
    const f = TIER_FREQS[lv] * comboMult;

    // Layer A: Signature juicy rubbery "뽕♪" bubble pop pitch-bend (scales from light pop -> giant BOOM-POP!)
    const popDur = 0.15 + lv * 0.015;
    playTone(f * 0.50, popDur, {
      type: "sine",
      midFreq: f * 1.05,
      midAt: 0.25,
      endFreq: f * 1.18,
      vol: Math.min(0.95, 0.34 * totalPower),
      attack: 0.004,
    });

    // Layer B: Rich marimba/bell body harmonic (stronger & fuller as fruit gets bigger!)
    playTone(f, popDur + 0.08, {
      type: "triangle",
      endFreq: f * 1.03,
      vol: Math.min(0.75, 0.22 * totalPower),
      attack: 0.006,
      delay: 0.01,
    });

    // Layer C: Crisp juice-burst pop transient on Lv.3+ so every merge has snappy tactile bite!
    if (lv >= 3 || combo >= 2) {
      playNoiseBurst(0.055 + lv * 0.006, {
        filterType: "bandpass",
        freq: 1800 + lv * 180,
        endFreq: 750,
        q: 1.5,
        vol: Math.min(0.35, 0.09 * totalPower),
      });
    }

    // Layer D: Weighty Sub-Bass Impact Kick starting at Lv.4+ (grows MASSIVE on Lv.7..11!)
    if (lv >= 4 || combo >= 3) {
      const boomPower = lv >= 10 ? 1.85 : lv >= 8 ? 1.45 : lv >= 7 ? 1.20 : 0.55 + (lv - 4) * 0.18 + Math.max(0, combo - 2) * 0.2;
      playImpactBoom(boomPower, 0);
    }

    // Layer E: Lush Harmonic Chord / Octave Shimmer on Lv.5+ or 2x+ combos!
    if (lv >= 5 || combo >= 2) {
      playTone(f * 1.5, 0.28 + lv * 0.018, {
        type: "sine",
        endFreq: f * 1.52,
        vol: Math.min(0.52, 0.15 * totalPower),
        delay: 0.022,
      });
    }
    if (lv >= 6 || combo >= 3) {
      // Bright celebratory major 3rd + octave sparkle!
      playTone(f * 1.25, 0.32, {
        type: "triangle",
        vol: Math.min(0.45, 0.14 * totalPower),
        delay: 0.032,
      });
      playTone(f * 2.0, 0.34, {
        type: "sine",
        vol: Math.min(0.36, 0.11 * totalPower),
        delay: 0.042,
      });
    }

    // Layer F: High Combo Dramatic Energy Sweep (3x+ chain cascades feel electric!)
    if (combo >= 3) {
      playTone(f * 0.5, 0.22, {
        type: "sawtooth",
        endFreq: f * 2.0,
        vol: Math.min(0.28, 0.12 + combo * 0.03),
        lowpass: 2400,
        lowpassEnd: 6000,
      });
    }

    // Extra golden jackpot arpeggio on Lucky 2x merge!
    if (isLucky) {
      [f * 1.25, f * 1.5, f * 2.0, f * 2.5].forEach((nf, i) => {
        playTone(nf, 0.30, { type: "sine", vol: 0.26, delay: 0.035 + i * 0.042 });
        playTone(nf * 0.5, 0.22, { type: "triangle", vol: 0.14, delay: 0.035 + i * 0.042 });
      });
    }
  }

  // ===== 2) CRISP TACTILE "톡!" DROP & WEIGHTED LANDING =====
  function drop(lv = 1) {
    if (!rateLimit("drop", 45)) return;
    const f = 390 + lv * 26;
    playTone(f, 0.085, { type: "sine", endFreq: f * 0.56, vol: 0.22, attack: 0.003 });
    playTone(f * 1.4, 0.045, { type: "triangle", endFreq: f * 0.9, vol: 0.10, attack: 0.002 });
  }

  function land(lv = 1, speed = 4) {
    if (!rateLimit("land", 65)) return;
    const f = Math.max(105, 250 - lv * 14);
    const v = Math.min(0.34, 0.09 + speed * 0.022 + lv * 0.015);
    playTone(f, 0.08, { type: "triangle", endFreq: f * 0.58, vol: v, attack: 0.003 });
  }

  // ===== 3) DRAMATIC DRAGON AWAKENING "쾅!! 반짝✨ 웅장한 각성 팡파레!" (T7..T11) =====
  function awaken(lv = 7) {
    const isLegend = lv >= 11;
    const isHeroMax = lv >= 10;
    const intensity = isLegend ? 1.8 : isHeroMax ? 1.45 : 1.0 + (lv - 7) * 0.14;
    const base = isLegend ? 783.99 : lv >= 9 ? 659.25 : lv >= 8 ? 587.33 : 523.25;

    // 1) Cinematic sub-bass impact boom + golden brass power chord swell!
    playImpactBoom(1.25 * intensity, 0.0);
    [base * 0.5, base * 0.75, base].forEach((bf) => {
      playTone(bf, 0.58 * intensity * 0.75, {
        type: "sawtooth",
        vol: Math.min(0.30, 0.14 * intensity),
        attack: 0.025,
        lowpass: 1400,
        lowpassEnd: 3800,
        delay: 0.02,
      });
    });

    // 2) Glittering harp/crystal chime ascending cascade!
    const steps = isLegend ? [1, 1.25, 1.5, 2.0, 2.5, 3.0] : [1, 1.25, 1.5, 2.0, 2.5];
    steps.forEach((mult, i) => {
      const t = 0.03 + i * 0.048;
      playTone(base * mult, 0.44, { type: "sine", vol: Math.min(0.45, 0.24 * intensity), delay: t });
      playTone(base * mult * 0.5, 0.30, { type: "triangle", vol: Math.min(0.28, 0.14 * intensity), delay: t });
    });

    // 3) Legendary Watermelon Crown (Lv.11) gets triumph fireworks & extra brass blast!
    if (isLegend) {
      firework(0.18);
      firework(0.52);
    }
  }

  // ===== 4) STAGE CLEAR "빠-바-바-밤!! 🎺✨" GRAND FANFARE + STAR SLAMS + FIREWORKS =====
  function firework(delay = 0) {
    // Launch whoosh + loud sky-crack boom + glittering crackle!
    playImpactBoom(0.85, delay);
    playNoiseBurst(0.32, {
      filterType: "bandpass",
      freq: 1700 + Math.random() * 900,
      endFreq: 420,
      q: 1.2,
      vol: 0.32,
      delay,
    });
    [1318.5, 1760, 2093, 2637].forEach((f, i) => {
      playTone(f, 0.22, { type: "sine", vol: 0.14, delay: delay + 0.03 + i * 0.035 });
    });
  }

  function stageClear(stars = 3) {
    // Opening timpani boom + bright triumph brass & marimba fanfare!
    playImpactBoom(1.35, 0.0);
    const notes = [
      { f: 523.25, t: 0.00, d: 0.14, boom: false }, // C5
      { f: 659.25, t: 0.10, d: 0.14, boom: false }, // E5
      { f: 783.99, t: 0.20, d: 0.15, boom: false }, // G5
      { f: 1046.5, t: 0.31, d: 0.26, boom: true },  // C6!
      { f: 783.99, t: 0.52, d: 0.13, boom: false }, // G5
      { f: 1046.5, t: 0.64, d: 0.68, boom: true },  // C6!! (빠밤!!)
    ];
    for (const n of notes) {
      if (n.boom) playImpactBoom(1.4, n.t);
      playTone(n.f, n.d, { type: "triangle", vol: 0.38, delay: n.t });
      playTone(n.f * 0.5, n.d, { type: "sawtooth", vol: 0.18, lowpass: 2400, delay: n.t });
      playTone(n.f * 1.5, n.d * 0.8, { type: "sine", vol: 0.14, delay: n.t + 0.01 });
      playTone(n.f * 2.0, n.d * 0.72, { type: "sine", vol: 0.12, delay: n.t + 0.015 });
    }
    // Sequential slamming star bells (1..3 stars)
    for (let s = 0; s < stars; s += 1) {
      const st = 0.14 + s * 0.18;
      playTone(1046.5 * Math.pow(1.122, s * 2), 0.34, { type: "sine", vol: 0.28, delay: st });
      playTone(523.25 * Math.pow(1.122, s * 2), 0.22, { type: "triangle", vol: 0.18, delay: st });
    }
    firework(0.24);
    firework(0.68);
    firework(1.16);
  }

  function doubleWatermelon() {
    playImpactBoom(2.1, 0);
    awaken(11);
    firework(0.10);
    firework(0.42);
    firework(0.78);
    firework(1.12);
  }

  // ===== 5) DANGER LINE TENSION WARNING (Deep Heartbeat "두근! 두근!" + Urgent Siren!) =====
  function dangerWarning(intensity = 0.6) {
    if (!rateLimit("danger", 440)) return;
    const p = Math.max(0.4, Math.min(1.2, intensity));
    // Heavy chest-thumping heartbeat "두근! 두근!"
    playTone(105, 0.13, { type: "sine", endFreq: 42, vol: 0.38 + p * 0.22, attack: 0.004 });
    playTone(92, 0.12, { type: "sine", endFreq: 38, vol: 0.30 + p * 0.18, attack: 0.004, delay: 0.135 });
    // Urgent high-tension alarm pip when near/over the danger line!
    if (intensity >= 0.75) {
      playTone(980, 0.11, { type: "triangle", endFreq: 740, vol: 0.24 + p * 0.10, delay: 0.015 });
    }
  }

  function shotTick(remainSec = 2) {
    if (!rateLimit("shotTick", 260)) return;
    const urgent = remainSec <= 1;
    const f = urgent ? 1046.5 : 830.6;
    playTone(f, 0.085, { type: "triangle", vol: urgent ? 0.30 : 0.22 });
    playTone(f * 0.5, 0.06, { type: "sine", vol: 0.14 });
  }

  // ===== 6) DRAMATIC FEVER OVERDRIVE IGNITION ("슈우웅-쾅!! 🔥") =====
  function feverStart() {
    // Rising turbo power sweep + heavy impact boom + electric power arpeggio!
    playImpactBoom(1.6, 0.08);
    playTone(220, 0.42, { type: "sawtooth", endFreq: 1760, vol: 0.24, lowpass: 1200, lowpassEnd: 5500 });
    playNoiseBurst(0.28, { filterType: "bandpass", freq: 900, endFreq: 4200, q: 1.4, vol: 0.22 });
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      playTone(f, 0.34, { type: "triangle", vol: 0.30, delay: 0.04 + i * 0.042 });
      playTone(f * 0.5, 0.28, { type: "sawtooth", vol: 0.14, lowpass: 2200, delay: 0.04 + i * 0.042 });
    });
  }

  // ===== 7) PUNCHY BOOSTERS & STAGE GIMMICKS =====
  function shake() {
    playImpactBoom(1.35, 0);
    playNoiseBurst(0.32, { filterType: "lowpass", freq: 720, endFreq: 180, vol: 0.34, q: 0.9 });
    playTone(150, 0.26, { type: "sawtooth", endFreq: 55, vol: 0.28, lowpass: 650 });
  }
  function hammer() {
    playImpactBoom(1.25, 0);
    playTone(620, 0.14, { type: "triangle", endFreq: 165, vol: 0.42 });
    playNoiseBurst(0.14, { freq: 2400, endFreq: 680, vol: 0.30, delay: 0.015 });
  }
  function swap() {
    playTone(480, 0.09, { type: "sine", endFreq: 820, vol: 0.24 });
    playTone(720, 0.11, { type: "triangle", endFreq: 1080, vol: 0.20, delay: 0.04 });
  }
  function iceCrack() {
    playNoiseBurst(0.22, { filterType: "highpass", freq: 3200, vol: 0.34 });
    playTone(1760, 0.18, { type: "sine", endFreq: 2637, vol: 0.24 });
    playTone(2349, 0.20, { type: "triangle", vol: 0.20, delay: 0.035 });
    playTone(3136, 0.18, { type: "sine", vol: 0.14, delay: 0.07 });
  }
  function bombDefuse() {
    [659.25, 880, 1318.5, 1760].forEach((f, i) => {
      playTone(f, 0.20, { type: "sine", vol: 0.26, delay: i * 0.045 });
    });
  }
  function bombExplode() {
    playImpactBoom(2.0, 0);
    playNoiseBurst(0.42, { filterType: "lowpass", freq: 1100, endFreq: 95, vol: 0.50, q: 0.7 });
    playTone(150, 0.38, { type: "sawtooth", endFreq: 32, vol: 0.38, lowpass: 800 });
  }
  function bumperHit() {
    if (!rateLimit("bumper", 65)) return;
    playTone(640, 0.14, { type: "triangle", endFreq: 1240, vol: 0.32 });
    playTone(960, 0.10, { type: "sine", endFreq: 1560, vol: 0.16, delay: 0.015 });
  }
  function trampolineBounce() {
    if (!rateLimit("tramp", 85)) return;
    playTone(200, 0.26, { type: "sine", midFreq: 520, endFreq: 880, vol: 0.38 });
    playTone(400, 0.18, { type: "triangle", endFreq: 960, vol: 0.18, delay: 0.03 });
  }
  function gameOver() {
    playImpactBoom(1.1, 0);
    [440, 392, 349.23, 261.63].forEach((f, i) => {
      playTone(f, 0.30, { type: "triangle", vol: 0.28, delay: i * 0.13 });
      playTone(f * 0.5, 0.28, { type: "sawtooth", vol: 0.12, lowpass: 1000, delay: i * 0.13 });
    });
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    try { localStorage.setItem(SOUND_KEY, enabled ? "1" : "0"); } catch (_) {}
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(enabled ? 1.0 : 0.0, ctx.currentTime, 0.02);
    }
  }

  window.SUIKA_SFX = {
    unlock,
    setEnabled,
    isEnabled: () => enabled,
    getState: () => ({ enabled, ctxState: ctx ? ctx.state : "uninitialized", version: 9, tierVolScale: TIER_VOL_SCALE.slice() }),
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
