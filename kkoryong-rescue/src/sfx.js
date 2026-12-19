(() => {
  "use strict";

  // ===== Zero-File Web Audio 물리 손맛 효과음 엔진 (첫 터치 자동 언락) =====
  // 퍽(나무) / 와장창(얼음) / 쿵(돌) / 파바박(포도 3분열) / 빠밤(구출 성공!)
  const KEY = "kkoryong_rescue_sfx_v1";
  let enabled = true;
  try {
    if (localStorage.getItem(KEY) === "0") enabled = false;
  } catch (_) {}

  let ctx = null;
  let noiseBuf = null;
  const lastMs = new Map();

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 0.45);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  ["pointerdown", "touchstart", "click", "keydown"].forEach((ev) => {
    window.addEventListener(ev, () => ensureCtx(), { passive: true });
  });

  function rateLimit(tag, ms) {
    const now = performance.now();
    if (now - (lastMs.get(tag) || 0) < ms) return false;
    lastMs.set(tag, now);
    return true;
  }

  function tone(freq, dur, opts = {}) {
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + (opts.delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = opts.type || "triangle";
    osc.frequency.setValueAtTime(Math.max(35, freq), t0);
    if (opts.endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(35, opts.endFreq), t0 + dur);
    const v = Math.min(0.85, opts.vol || 0.28);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + (opts.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, opts = {}) {
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac || !noiseBuf) return;
    const t0 = ac.currentTime + (opts.delay || 0);
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ac.createBiquadFilter();
    filt.type = opts.filterType || "bandpass";
    filt.frequency.setValueAtTime(opts.freq || 1400, t0);
    if (opts.endFreq) filt.frequency.exponentialRampToValueAtTime(Math.max(80, opts.endFreq), t0 + dur);
    filt.Q.value = opts.q || 1.4;
    const g = ac.createGain();
    g.gain.setValueAtTime(opts.vol || 0.26, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  function pullStretch() {
    if (!rateLimit("stretch", 140)) return;
    tone(190, 0.07, { type: "sine", endFreq: 250, vol: 0.14 });
  }

  function launch(fruitId) {
    const base = fruitId === "apple" ? 240 : fruitId === "donut" ? 340 : 420;
    tone(base, 0.17, { type: "sine", endFreq: base * 2.1, vol: 0.30 });
    noise(0.12, { filterType: "bandpass", freq: 900, endFreq: 2400, vol: 0.16 });
  }

  function grapeSplit() {
    // 파바박! 3갈래 산탄 분열음
    [520, 740, 1020].forEach((f, i) => {
      tone(f, 0.11, { type: "triangle", endFreq: f * 1.45, vol: 0.28, delay: i * 0.032 });
    });
    noise(0.11, { filterType: "highpass", freq: 2400, vol: 0.22 });
  }

  function hitMaterial(matType, strength = 1) {
    if (!rateLimit(`hit_${matType}`, 55)) return;
    const s = Math.max(0.4, Math.min(1.6, strength));
    if (matType === "stone") {
      // 쿵!! 묵직한 돌 타격
      tone(125, 0.16, { type: "sine", endFreq: 42, vol: 0.45 * s });
      noise(0.09, { filterType: "lowpass", freq: 720, vol: 0.24 * s });
    } else if (matType === "ice") {
      // 챙! 맑은 얼음 충돌
      tone(1680, 0.10, { type: "sine", endFreq: 1200, vol: 0.24 * s });
      noise(0.08, { filterType: "highpass", freq: 3400, vol: 0.18 * s });
    } else {
      // 퍽! 나무 타격
      tone(230, 0.10, { type: "triangle", endFreq: 95, vol: 0.34 * s });
      noise(0.07, { filterType: "bandpass", freq: 1100, endFreq: 450, vol: 0.20 * s });
    }
  }

  function breakBlock(matType, isTarget = false) {
    if (matType === "ice") {
      // 와장창!! 얼음 산산조각
      noise(0.24, { filterType: "highpass", freq: 3200, vol: 0.40 });
      [1760, 2349, 3136].forEach((f, i) => tone(f, 0.14, { type: "sine", vol: 0.24, delay: i * 0.025 }));
    } else if (matType === "stone") {
      // 콰광!! 돌 파괴
      tone(110, 0.26, { type: "sawtooth", endFreq: 35, vol: 0.48 });
      noise(0.26, { filterType: "lowpass", freq: 900, endFreq: 160, vol: 0.44 });
    } else {
      // 퍽-우지직!! 나무 파괴
      tone(185, 0.18, { type: "triangle", endFreq: 64, vol: 0.42 });
      noise(0.18, { filterType: "bandpass", freq: 1400, endFreq: 380, vol: 0.36 });
    }
    if (isTarget) {
      // 목표 자물쇠 해제 쨍그랑-띠링!
      [880, 1174.66, 1567.98].forEach((f, i) => {
        tone(f, 0.20, { type: "sine", vol: 0.28, delay: 0.03 + i * 0.045 });
      });
    }
  }

  function rescueSuccess(stars = 3) {
    // 꼬룡이 구출 성공 빠밤! 팡파레!
    const notes = [
      [523.25, 0.00, 0.13],
      [659.25, 0.10, 0.13],
      [783.99, 0.20, 0.13],
      [1046.5, 0.31, 0.22],
      [783.99, 0.50, 0.11],
      [1046.5, 0.62, 0.55],
    ];
    notes.forEach(([f, d, dur]) => {
      tone(f, dur, { type: "triangle", vol: 0.34, delay: d });
      tone(f * 0.5, dur, { type: "sawtooth", vol: 0.12, delay: d });
    });
    for (let s = 0; s < stars; s += 1) {
      tone(1174.66 * Math.pow(1.12, s * 2), 0.26, { type: "sine", vol: 0.24, delay: 0.18 + s * 0.16 });
    }
  }

  function stageFail() {
    [392, 349.23, 311.13, 246.94].forEach((f, i) => {
      tone(f, 0.24, { type: "triangle", vol: 0.24, delay: i * 0.12 });
    });
  }

  function click() {
    tone(720, 0.05, { type: "sine", endFreq: 960, vol: 0.16 });
  }

  window.RESCUE_SFX = {
    pullStretch,
    launch,
    grapeSplit,
    hitMaterial,
    breakBlock,
    rescueSuccess,
    stageFail,
    click,
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      try { localStorage.setItem(KEY, enabled ? "1" : "0"); } catch (_) {}
      return enabled;
    },
  };
})();
