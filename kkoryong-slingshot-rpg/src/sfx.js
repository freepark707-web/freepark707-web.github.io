(() => {
  "use strict";

  // Zero-File Web Audio RPG + 물리 손맛 + 리니지 강화 사운드 엔진!
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = "sine", vol = 0.22, delay = 0, freqEnd = null) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol = 0.24, delay = 0, cutoff = 1200) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, t0);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  window.SRPG_SFX = {
    unlock() {
      ensureCtx();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    launch(heroId) {
      const pitch = heroId === "naryong" ? 190 : heroId === "gwiryeong" ? 310 : 250;
      tone(pitch, 0.16, "triangle", 0.24, 0, pitch * 2.1);
      noiseBurst(0.09, 0.12, 0, 1800);
    },
    heroSkill(skillId) {
      if (skillId === "fire_dash") {
        // 화염 로켓 돌진!
        tone(220, 0.22, "sawtooth", 0.24, 0, 680);
        noiseBurst(0.24, 0.26, 0.02, 2400);
      } else if (skillId === "mirror_split") {
        // 거울 3/5분신 반짝 챠임!
        tone(660, 0.11, "sine", 0.22, 0, 990);
        tone(880, 0.12, "triangle", 0.22, 0.05, 1320);
        tone(1174, 0.16, "sine", 0.24, 0.10, 1760);
      } else if (skillId === "meteor_nap") {
        // 꾸벅 메테오 수직 낙하!
        tone(520, 0.28, "sawtooth", 0.22, 0, 72);
        tone(130, 0.24, "sine", 0.28, 0.12, 42);
      } else if (skillId === "donut_giant") {
        // 도넛 거대화 뽀잉!
        tone(180, 0.18, "sine", 0.28, 0, 460);
        tone(340, 0.22, "triangle", 0.24, 0.08, 620);
      }
    },
    blockBreak(material) {
      if (material === "ice") {
        tone(1280, 0.12, "triangle", 0.2, 0, 680);
        tone(1680, 0.14, "sine", 0.16, 0.03, 980);
        noiseBurst(0.11, 0.18, 0, 4200);
      } else if (material === "stone") {
        tone(115, 0.22, "sawtooth", 0.28, 0, 44);
        noiseBurst(0.18, 0.28, 0, 750);
      } else {
        tone(240, 0.12, "square", 0.18, 0, 95);
        noiseBurst(0.1, 0.2, 0, 1400);
      }
    },
    bossHit(isCrit) {
      if (isCrit) {
        tone(520, 0.12, "sawtooth", 0.28, 0, 880);
        tone(140, 0.24, "triangle", 0.34, 0, 52);
        noiseBurst(0.18, 0.28, 0, 2200);
      } else {
        tone(180, 0.14, "triangle", 0.26, 0, 82);
        noiseBurst(0.1, 0.18, 0, 1300);
      }
    },
    quake() {
      tone(95, 0.35, "sawtooth", 0.32, 0, 34);
      noiseBurst(0.32, 0.34, 0, 650);
    },
    coin() {
      tone(1046, 0.07, "sine", 0.14, 0, 1568);
    },
    enchantSuccess(level) {
      const base = 440 + Math.min(level, 10) * 35;
      tone(base, 0.12, "triangle", 0.25, 0);
      tone(base * 1.25, 0.14, "triangle", 0.26, 0.08);
      tone(base * 1.5, 0.18, "sine", 0.28, 0.16);
      tone(base * 2.0, 0.34, "sine", 0.3, 0.24);
    },
    enchantFail() {
      tone(220, 0.18, "sawtooth", 0.22, 0, 120);
      tone(145, 0.26, "sawtooth", 0.22, 0.12, 82);
    },
    promote() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => {
        tone(f, 0.22, "triangle", 0.26, i * 0.08);
      });
    },
    bossVictory(tierId) {
      const notes = tierId === "legend"
        ? [523, 659, 784, 1046, 1318, 1568]
        : [523, 659, 784, 1046];
      notes.forEach((f, i) => {
        tone(f, 0.24, "triangle", 0.28, i * 0.09);
      });
    },
    stageFail() {
      tone(310, 0.18, "triangle", 0.22, 0, 220);
      tone(220, 0.28, "triangle", 0.22, 0.16, 150);
    },
  };
})();
