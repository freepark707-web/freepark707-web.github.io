(() => {
  "use strict";

  // ===== 포켓몬 감성 Zero-File Web Audio 효과음 엔진 (첫 터치 자동 언락) =====
  let ctx = null;
  let enabled = true;
  const KEY = "kkoryong_rpg_sfx_v1";
  try {
    if (localStorage.getItem(KEY) === "0") enabled = false;
  } catch (_) {}

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  ["pointerdown", "touchstart", "click", "keydown"].forEach((ev) => {
    window.addEventListener(ev, () => ensureCtx(), { passive: true });
  });

  function tone(freq, dur, opts = {}) {
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + (opts.delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = opts.type || "triangle";
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (opts.endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endFreq), t0 + dur);
    const v = Math.min(0.75, opts.vol || 0.24);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + (opts.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function click() {
    tone(740, 0.055, { type: "sine", endFreq: 980, vol: 0.16 });
  }

  function hit(relation = "neutral") {
    if (relation === "advantage") {
      // 효과 굉장해! 묵직한 타격 + 크리티컬 팡!
      tone(150, 0.20, { type: "sine", endFreq: 42, vol: 0.50 });
      tone(520, 0.14, { type: "sawtooth", endFreq: 1040, vol: 0.24, delay: 0.02 });
      tone(1046.5, 0.22, { type: "triangle", vol: 0.28, delay: 0.06 });
    } else if (relation === "disadvantage") {
      // 효과 별로... 둔탁한 소리
      tone(190, 0.14, { type: "triangle", endFreq: 110, vol: 0.22 });
    } else {
      tone(220, 0.14, { type: "triangle", endFreq: 85, vol: 0.34 });
      tone(440, 0.09, { type: "square", endFreq: 260, vol: 0.12 });
    }
  }

  function throwBall() {
    // 몬스터볼 휙~ -> 딸깍! 딸깍! -> 띠리링!(포획 성공!)
    tone(360, 0.16, { type: "sine", endFreq: 880, vol: 0.22 });
    tone(260, 0.08, { type: "triangle", endFreq: 190, vol: 0.24, delay: 0.28 });
    tone(280, 0.08, { type: "triangle", endFreq: 210, vol: 0.24, delay: 0.56 });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.22, { type: "triangle", vol: 0.26, delay: 0.80 + i * 0.07 });
    });
  }

  function victory() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone(f, i === 4 ? 0.42 : 0.13, { type: "triangle", vol: 0.28, delay: i * 0.09 });
    });
  }

  function levelUp() {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      tone(f, 0.22, { type: "sine", vol: 0.26, delay: i * 0.07 });
    });
  }

  function evolve() {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      tone(f, i >= 6 ? 0.45 : 0.14, { type: "triangle", vol: 0.30, delay: i * 0.085 });
    });
  }

  function defeat() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) => {
      tone(f, 0.24, { type: "triangle", vol: 0.22, delay: i * 0.13 });
    });
  }

  window.RPG_SFX = {
    click,
    hit,
    throwBall,
    victory,
    levelUp,
    evolve,
    defeat,
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      try { localStorage.setItem(KEY, enabled ? "1" : "0"); } catch (_) {}
      return enabled;
    },
  };
})();
