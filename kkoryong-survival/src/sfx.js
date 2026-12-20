(() => {
  "use strict";

  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let gemIdx = 0;
  let lastGemAt = 0;
  let lastHitSfxAt = 0;
  let lastCritSfxAt = 0;
  let lastKillSfxAt = 0;
  let customLoadStarted = false;
  const customBuffers = { hit: null, crit: null, kill: null };

  const GEM_NOTES = [587, 659, 740, 880, 988, 1175, 1319, 1480];
  const BASS = [146, 146, 220, 146, 174, 174, 196, 164];
  const LEAD = [587, 0, 698, 659, 587, 523, 587, 880];

  function getJuiceSfxCfg() {
    const j = (window.SURV_CONFIG && window.SURV_CONFIG.juice) || {};
    const s = j.sfx || {};
    return {
      enabled: j.enabled !== false && s.enabled !== false,
      volume: Math.max(0, Math.min(2.0, typeof s.volume === "number" ? s.volume : 1.0)),
      pitchJitter: Math.max(0, Math.min(0.35, typeof s.pitchJitter === "number" ? s.pitchJitter : 0.12)),
      minIntervalMs: Math.max(10, Number(s.minIntervalMs) || 36),
      files: s.files || {},
    };
  }

  function jitterMult(j) {
    return 1 + (Math.random() * 2 - 1) * (j || 0.12);
  }

  function preloadCustomFiles() {
    if (customLoadStarted) return;
    const c = ensureCtx();
    if (!c) return;
    const cfg = getJuiceSfxCfg();
    const files = cfg.files || {};
    customLoadStarted = true;
    ["hit", "crit", "kill"].forEach((key) => {
      const url = files[key];
      if (!url || typeof url !== "string") return;
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((ab) => (ab ? c.decodeAudioData(ab) : null))
        .then((buf) => { if (buf) customBuffers[key] = buf; })
        .catch(() => {});
    });
  }

  function playCustomBuffer(key, volScale = 1.0, rate = 1.0) {
    const buf = customBuffers[key];
    const c = ensureCtx();
    if (!buf || !c) return false;
    const cfg = getJuiceSfxCfg();
    if (!cfg.enabled || cfg.volume <= 0) return true;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(Math.max(0.5, Math.min(2.0, rate)), c.currentTime);
    const g = c.createGain();
    g.gain.setValueAtTime(Math.min(1.5, 0.55 * cfg.volume * volScale), c.currentTime);
    src.connect(g);
    g.connect(c.destination);
    src.start(c.currentTime);
    return true;
  }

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
    unlock() { ensureCtx(); preloadCustomFiles(); startBgm(); },
    reloadCustomFiles() { customLoadStarted = false; preloadCustomFiles(); },
    toggleMute() { muted = !muted; if (muted) stopBgm(); else startBgm(); return muted; },
    flame() { noise(0.08, 0.09, 0, 1400); },
    shoot() { tone(520, 0.07, "triangle", 0.14, 0, 220); },
    hitEnemy() {
      const cfg = getJuiceSfxCfg();
      if (!cfg.enabled || cfg.volume <= 0) return;
      const now = performance.now();
      if (now - lastHitSfxAt < cfg.minIntervalMs) return;
      lastHitSfxAt = now;
      const p = jitterMult(cfg.pitchJitter);
      if (playCustomBuffer("hit", 0.85, p)) return;
      // "퍽/탁!" 짧은 펀치감 타격음 (피치 랜덤으로 반복 지루함 0%)
      tone(195 * p, 0.055, "triangle", 0.15 * cfg.volume, 0, 68 * p);
      noise(0.038, 0.11 * cfg.volume, 0, 1850 * p);
    },
    crit() {
      const cfg = getJuiceSfxCfg();
      if (!cfg.enabled || cfg.volume <= 0) return;
      const now = performance.now();
      if (now - lastCritSfxAt < cfg.minIntervalMs) return;
      lastCritSfxAt = now;
      const p = jitterMult(cfg.pitchJitter * 0.85);
      if (playCustomBuffer("crit", 1.0, p)) return;
      // 묵직한 저음 펀치 + 쨍한 크리스탈 크리티컬 핑 이중 레이어!
      tone(160 * p, 0.085, "triangle", 0.22 * cfg.volume, 0, 48 * p);
      tone(1240 * p, 0.10, "sawtooth", 0.15 * cfg.volume, 0, 1980 * p);
      noise(0.055, 0.14 * cfg.volume, 0, 2600 * p);
    },
    boom() { tone(140, 0.24, "sawtooth", 0.24, 0, 42); noise(0.22, 0.22, 0, 950); },
    killPop(combo = 1) {
      const cfg = getJuiceSfxCfg();
      if (!cfg.enabled || cfg.volume <= 0) return;
      const now = performance.now();
      if (now - lastKillSfxAt < Math.max(24, cfg.minIntervalMs * 0.8)) return;
      lastKillSfxAt = now;
      const step = Math.min(14, Math.max(0, combo - 1));
      const p = jitterMult(cfg.pitchJitter * 0.65);
      if (playCustomBuffer("kill", 1.0, (1 + step * 0.025) * p)) return;
      const baseF = (430 + step * 40) * p;
      tone(baseF, 0.068, "triangle", 0.16 * cfg.volume, 0, baseF * 1.5);
      tone(baseF * 1.5, 0.05, "sine", 0.09 * cfg.volume, 0.015, baseF * 2.05);
      noise(0.04, 0.09 * cfg.volume, 0, 2200 * p);
    },
    bossKill() {
      // 웅장한 슬로모 베이스 드롭 + 황금 팡파르!
      tone(165, 0.45, "sawtooth", 0.28, 0, 34);
      noise(0.38, 0.26, 0, 1200);
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.24, "triangle", 0.21, 0.1 + i * 0.055));
    },
    manualWeapon(kind) {
      if (kind === "scatter") {
        tone(135, 0.13, "sawtooth", 0.25, 0, 44);
        noise(0.11, 0.24, 0, 1800);
      } else if (kind === "nova") {
        tone(1480, 0.16, "sawtooth", 0.18, 0, 240);
        tone(110, 0.2, "triangle", 0.24, 0.02, 42);
        noise(0.16, 0.22, 0, 3200);
      } else if (kind === "ice_ring") {
        [1568, 2093, 2637].forEach((f, i) => tone(f, 0.14, "sine", 0.14, i * 0.025, f * 1.12));
        noise(0.14, 0.16, 0, 3600);
      } else if (kind === "missile") {
        tone(220, 0.18, "sawtooth", 0.22, 0, 740);
        tone(120, 0.16, "triangle", 0.22, 0, 48);
        noise(0.14, 0.18, 0, 1400);
      } else if (kind === "orbit") {
        tone(320, 0.24, "sine", 0.18, 0, 980);
        noise(0.22, 0.16, 0, 2400);
      } else {
        tone(520, 0.09, "triangle", 0.18, 0, 220);
      }
    },
    comboMilestone() {
      [659, 880, 1175, 1568].forEach((f, i) => tone(f, 0.13, "triangle", 0.18, i * 0.04));
    },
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
