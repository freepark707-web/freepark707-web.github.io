(() => {
  "use strict";

  /**
   * 🔊 꼬룡이 그림레이스 통합 코믹 WebAudio SFX 엔진 (V16 전체 패스)
   * - 100% WebAudio 프로시저럴 신스 (저작권 100% 클린 · 추가 파일 0KB · 지연 0ms)
   * - 첫 사용자 터치/클릭 후 AudioContext 언락 (기존 패턴 유지)
   * - MasterGain + DynamicsCompressorNode 소프트 리미터 + 키별/전역 동시재생 보이스 풀링 (겹쳐도 안 터짐!)
   * - 마스터 볼륨 + 7개 카테고리별(crowd/items/crash/lake/drive/race/ui) 볼륨 & 선택 BGM 토글 전부 config 노출
   */
  class DrawKartSFX {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.limiter = null;
      this._muted = false;
      this._unlocked = false;

      // 동시재생 보이스 풀링 & 쿨다운 상태
      this.activeVoices = 0;
      this.peakActiveVoices = 0;
      this.droppedByPool = 0;
      this._keyLastAt = new Map();
      this._keyActive = new Map();
      this.playCounts = {};
      this.lastPlayed = null;
      this.lastCrowdSfx = null;
      this.crowdSfxCount = { cheer: 0, boo: 0 };

      // 선택 BGM 루프 상태 (기본 config.audio.bgm.enabled = false)
      this._bgmTimer = null;
      this._bgmStep = 0;
      this.bgmPlaying = false;

      // 초기 config.audio.muted 반영
      const aCfg = this._audioCfg();
      if (aCfg && aCfg.muted) this._muted = true;
    }

    get muted() {
      return this._muted;
    }
    set muted(val) {
      this.setMuted(val);
    }

    _audioCfg() {
      return (window.DRAW_KART_CONFIG && window.DRAW_KART_CONFIG.audio) || {};
    }

    _masterVol() {
      const a = this._audioCfg();
      if (a.enabled === false) return 0;
      const v = typeof a.masterVolume === "number" ? a.masterVolume : 0.88;
      return Math.max(0, Math.min(1.5, v));
    }

    _catGain(category) {
      const a = this._audioCfg();
      if (a.enabled === false) return 0;
      const cats = a.categories || {};
      const c = cats[category];
      if (c && c.enabled === false) return 0;
      let vol = c && typeof c.volume === "number" ? Math.max(0, Math.min(1.5, c.volume)) : 0.9;

      // 하위 호환: 기존 comedy.soundsEnabled / crowd.sfxEnabled·sfxVolume도 존중!
      if (category === "crash") {
        const com = window.DRAW_KART_CONFIG && window.DRAW_KART_CONFIG.comedy;
        if (com && com.soundsEnabled === false) return 0;
      } else if (category === "crowd") {
        const cr = window.DRAW_KART_CONFIG && window.DRAW_KART_CONFIG.crowd;
        if (cr && (cr.enabled === false || cr.sfxEnabled === false)) return 0;
        if (cr && typeof cr.sfxVolume === "number") {
          vol *= Math.max(0, Math.min(1.5, cr.sfxVolume));
        }
      }
      return vol;
    }

    _ensureGraph() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
      }
      if (!this.masterGain) {
        this.masterGain = this.ctx.createGain();
        this._syncMasterGain();
        const a = this._audioCfg();
        if (a.limiterEnabled !== false && typeof this.ctx.createDynamicsCompressor === "function") {
          this.limiter = this.ctx.createDynamicsCompressor();
          this.limiter.threshold.setValueAtTime(-10, this.ctx.currentTime);
          this.limiter.knee.setValueAtTime(14, this.ctx.currentTime);
          this.limiter.ratio.setValueAtTime(8, this.ctx.currentTime);
          this.limiter.attack.setValueAtTime(0.004, this.ctx.currentTime);
          this.limiter.release.setValueAtTime(0.14, this.ctx.currentTime);
          this.masterGain.connect(this.limiter);
          this.limiter.connect(this.ctx.destination);
        } else {
          this.masterGain.connect(this.ctx.destination);
        }
      }
      return true;
    }

    _syncMasterGain() {
      if (!this.masterGain || !this.ctx) return;
      const target = this._muted ? 0.00001 : Math.max(0.00001, this._masterVol());
      try {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
      } catch (_err) {
        this.masterGain.gain.value = this._muted ? 0 : this._masterVol();
      }
    }

    _outNode() {
      if (!this._ensureGraph()) return null;
      return this.masterGain || this.ctx.destination;
    }

    unlock() {
      this._unlocked = true;
      try {
        if (!this._ensureGraph()) return;
        this._syncMasterGain();
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        this.syncBgm();
      } catch (_err) {}
    }

    setMuted(flag) {
      this._muted = !!flag;
      const a = this._audioCfg();
      if (a && typeof a === "object") a.muted = this._muted;
      this._syncMasterGain();
      if (this._muted) this.stopBgm();
      else this.syncBgm();
      return this._muted;
    }

    setMasterVolume(vol) {
      const a = this._audioCfg();
      const clamped = Math.max(0, Math.min(1.5, Number(vol) || 0));
      if (a && typeof a === "object") a.masterVolume = clamped;
      this._syncMasterGain();
      return clamped;
    }

    setCategoryVolume(category, vol) {
      const a = this._audioCfg();
      const clamped = Math.max(0, Math.min(1.5, Number(vol) || 0));
      if (a && a.categories && a.categories[category]) {
        a.categories[category].volume = clamped;
      }
      return clamped;
    }

    // ★ 키별 쿨다운 + 키별/전역 동시 보이스 풀링 (겹쳐도 절대 안 터짐!)
    _acquire(key, category, minGapMs = 60, maxPerKey = 3) {
      const gain = this._catGain(category);
      if (gain <= 0.001) return 0;

      const now = performance.now();
      const last = this._keyLastAt.get(key) || 0;
      if (minGapMs > 0 && (now - last) < minGapMs) {
        this.droppedByPool += 1;
        return 0;
      }

      const maxGlobal = Math.max(8, Number(this._audioCfg().maxActiveVoices) || 32);
      const isLowPriority = category === "drive" || category === "bgm";
      const limitForCat = isLowPriority ? Math.floor(maxGlobal * 0.65) : maxGlobal;
      const curKey = this._keyActive.get(key) || 0;
      if (this.activeVoices >= limitForCat || curKey >= maxPerKey) {
        this.droppedByPool += 1;
        return 0;
      }

      this._keyLastAt.set(key, now);
      this.playCounts[key] = (this.playCounts[key] || 0) + 1;
      this.lastPlayed = { key, category, at: Math.round(now) };
      return gain;
    }

    _trackNode(node, key, fallbackDurSec) {
      this.activeVoices += 1;
      if (this.activeVoices > this.peakActiveVoices) this.peakActiveVoices = this.activeVoices;
      this._keyActive.set(key, (this._keyActive.get(key) || 0) + 1);
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        const kCnt = Math.max(0, (this._keyActive.get(key) || 1) - 1);
        if (kCnt === 0) this._keyActive.delete(key);
        else this._keyActive.set(key, kCnt);
      };
      try { node.onended = release; } catch (_err) {}
      setTimeout(release, Math.max(60, Math.round((fallbackDurSec + 0.08) * 1000)));
    }

    _tone(freq, endFreq, dur, type = "sine", vol = 0.14, delay = 0, key = "tone") {
      if (this._muted || !this._unlocked || vol <= 0.0005) return;
      const out = this._outNode();
      if (!out || !this.ctx) return;
      const maxGlobal = Math.max(8, Number(this._audioCfg().maxActiveVoices) || 32);
      if (this.activeVoices >= maxGlobal) { this.droppedByPool += 1; return; }

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + Math.max(0.015, dur));
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(Math.min(0.45, vol), now + Math.min(0.014, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(out);
      this._trackNode(osc, key, delay + dur);
      osc.start(now);
      osc.stop(now + dur + 0.025);
    }

    _noise(dur, vol = 0.12, delay = 0, cutoff = 1600, key = "noise") {
      if (this._muted || !this._unlocked || vol <= 0.0005) return;
      const out = this._outNode();
      if (!out || !this.ctx) return;
      const maxGlobal = Math.max(8, Number(this._audioCfg().maxActiveVoices) || 32);
      if (this.activeVoices >= maxGlobal) { this.droppedByPool += 1; return; }

      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(cutoff, t0);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(Math.min(0.45, vol), t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(out);
      this._trackNode(src, key, delay + dur);
      src.start(t0);
    }

    _bandNoise(dur, vol = 0.10, delay = 0, centerFreq = 1200, q = 1.6, key = "bnoise") {
      if (this._muted || !this._unlocked || vol <= 0.0005) return;
      const out = this._outNode();
      if (!out || !this.ctx) return;
      const maxGlobal = Math.max(8, Number(this._audioCfg().maxActiveVoices) || 32);
      if (this.activeVoices >= maxGlobal) { this.droppedByPool += 1; return; }

      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        const env = Math.sin((i / len) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(centerFreq, t0);
      f.Q.setValueAtTime(q, t0);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.min(0.45, vol), t0 + Math.min(0.08, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(out);
      this._trackNode(src, key, delay + dur);
      src.start(t0);
    }

    // ===== 7) UI 효과음 (그리기 획 · 그리기 완료 · 버튼 클릭) =====
    uiClick(pitchMult = 1.0) {
      const v = this._acquire("ui_click", "ui", 45, 3);
      if (!v) return false;
      const f = 540 * Math.max(0.7, Math.min(1.5, pitchMult));
      this._tone(f, f * 1.32, 0.055, "triangle", 0.10 * v, 0, "ui_click");
      return true;
    }

    drawStroke() {
      const v = this._acquire("draw_stroke", "ui", 55, 2);
      if (!v) return false;
      this._tone(420, 620, 0.055, "sine", 0.075 * v, 0, "draw_stroke");
      return true;
    }

    shapeReady() {
      const v = this._acquire("shape_ready", "ui", 90, 2);
      if (!v) return false;
      this._tone(523, 659, 0.085, "triangle", 0.12 * v, 0.00, "shape_ready");
      this._tone(659, 880, 0.10, "triangle", 0.12 * v, 0.06, "shape_ready");
      this._tone(880, 1046, 0.13, "sine", 0.11 * v, 0.12, "shape_ready");
      return true;
    }

    // ===== 6) 레이스 흐름 (출발 신호 · 추월 · 1위 등극 팡파레 · 랩 · 결승) =====
    countdown(go = false) {
      const key = go ? "race_go" : "race_count";
      const v = this._acquire(key, "race", 120, 2);
      if (!v) return false;
      if (go) {
        this._tone(587, 880, 0.15, "triangle", 0.17 * v, 0.00, key);
        this._tone(880, 1175, 0.24, "sine", 0.18 * v, 0.08, key);
        this._tone(1175, 1318, 0.22, "triangle", 0.13 * v, 0.14, key);
      } else {
        this._tone(440, 415, 0.11, "triangle", 0.14 * v, 0.00, key);
      }
      return true;
    }

    overtake(newRank = 2) {
      const v = this._acquire("race_overtake", "race", 850, 2);
      if (!v) return false;
      // 💨 슉! 추월 스우시 + 경쾌한 상승 띠링!
      this._bandNoise(0.16, 0.09 * v, 0.00, 1750, 1.5, "race_overtake");
      const base = newRank <= 2 ? 660 : 540;
      this._tone(base, base * 1.48, 0.11, "triangle", 0.13 * v, 0.02, "race_overtake");
      this._tone(base * 1.48, base * 1.85, 0.13, "sine", 0.11 * v, 0.10, "race_overtake");
      return true;
    }

    takeFirst() {
      const v = this._acquire("race_first", "race", 2400, 2);
      if (!v) return false;
      // 🏆 1위 등극!! "빠-바-밤~!!" 코믹 브라스/트라이앵글 팡파레!
      this._tone(523, 528, 0.09, "triangle", 0.14 * v, 0.00, "race_first");
      this._tone(659, 665, 0.09, "triangle", 0.14 * v, 0.08, "race_first");
      this._tone(784, 792, 0.10, "triangle", 0.15 * v, 0.16, "race_first");
      this._tone(1046, 1080, 0.28, "triangle", 0.17 * v, 0.24, "race_first");
      this._tone(1318, 1340, 0.24, "sine", 0.11 * v, 0.26, "race_first");
      return true;
    }

    lap() {
      const v = this._acquire("race_lap", "race", 600, 2);
      if (!v) return false;
      this._tone(523, 659, 0.11, "triangle", 0.15 * v, 0.00, "race_lap");
      this._tone(659, 784, 0.11, "triangle", 0.15 * v, 0.09, "race_lap");
      this._tone(784, 1046, 0.18, "triangle", 0.16 * v, 0.18, "race_lap");
      return true;
    }

    finish(rank = 1) {
      const v = this._acquire("race_finish", "race", 800, 2);
      if (!v) return false;
      if (rank === 1) {
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this._tone(f, f * 1.04, 0.22, "triangle", 0.16 * v, i * 0.085, "race_finish");
        });
        this._bandNoise(0.55, 0.12 * v, 0.18, 1600, 1.4, "race_finish");
      } else {
        [440, 523, 659, 784].forEach((f, i) => {
          this._tone(f, f * 1.02, 0.18, "sine", 0.14 * v, i * 0.095, "race_finish");
        });
      }
      return true;
    }

    // ===== 5) 주행 사운드 (모양별 바퀴 구르는 소리 차별화 + 부스트 슈웅 + 드리프트) =====
    driveRoll(shapeId = "wheel", speedRatio = 0.7, isOffroad = false, isDrifting = false) {
      const spd = Math.max(0.15, Math.min(1.4, speedRatio));
      const minGap = shapeId === "wheel" ? 210 : (shapeId === "legs" || shapeId === "spider" ? 175 : 190);
      const v = this._acquire("drive_roll", "drive", minGap, 2);
      if (!v) return false;
      const gain = v * (0.45 + spd * 0.55);

      if (shapeId === "square") {
        // 🔲 네모: 각진 "덜컹! 덜컹!" 묵직한 타격음
        this._tone(165, 92, 0.075, "triangle", 0.13 * gain, 0.00, "drive_roll");
        this._noise(0.055, 0.075 * gain, 0.00, 720, "drive_roll");
      } else if (shapeId === "triangle") {
        // △ 세모: 불규칙 "톡-탁!" 톡톡 튀는 엇박자음
        const hi = (this.playCounts.drive_roll || 0) % 2 === 0;
        this._tone(hi ? 290 : 210, hi ? 150 : 120, 0.065, "triangle", 0.12 * gain, 0.00, "drive_roll");
        this._tone(hi ? 440 : 320, 260, 0.045, "sine", 0.07 * gain, 0.045, "drive_roll");
      } else if (shapeId === "legs" || shapeId === "spider") {
        // 🦵 발·다리: 좌우 뒤뚱 "뽀짝! 뽀짝!" 귀여운 걸음 소리!
        const leftStep = (this.playCounts.drive_roll || 0) % 2 === 0;
        this._tone(leftStep ? 250 : 310, leftStep ? 430 : 510, 0.07, "sine", 0.12 * gain, 0.00, "drive_roll");
        this._noise(0.035, 0.05 * gain, 0.01, 1400, "drive_roll");
      } else if (shapeId === "spring") {
        // 🌀 스프링: "통~ 띠용!" 탄성 바운스음
        this._tone(200, 480, 0.10, "sine", 0.11 * gain, 0.00, "drive_roll");
      } else if (shapeId === "chaos") {
        // 💥 낙서: 엉뚱 삐걱덜컹!
        const f = 180 + ((this.playCounts.drive_roll || 0) * 73) % 240;
        this._tone(f, f * 0.65, 0.075, "sawtooth", 0.065 * gain, 0.00, "drive_roll");
      } else if (shapeId === "star") {
        // ⭐ 별바퀴: 경쾌한 톱니 "착착!"
        this._tone(230 + spd * 90, 175 + spd * 60, 0.055, "triangle", 0.08 * gain, 0.00, "drive_roll");
      } else {
        // 🛞 동그라미: 비단처럼 부드럽고 쾌적한 타이어 험/쉬이잉~
        this._tone(120 + spd * 75, 132 + spd * 80, 0.12, "sine", 0.055 * gain, 0.00, "drive_roll");
        this._bandNoise(0.11, 0.035 * gain, 0.00, 520 + spd * 320, 1.8, "drive_roll");
      }

      if (isOffroad) {
        this._bandNoise(0.08, 0.045 * gain, 0.00, 950, 1.2, "drive_roll");
      }
      if (isDrifting) {
        this._bandNoise(0.10, 0.075 * gain, 0.00, 2400, 2.2, "drive_roll");
      }
      return true;
    }

    boing() {
      const v = this._acquire("drive_boing", "drive", 220, 2);
      if (!v) return false;
      this._tone(210, 560, 0.15, "sine", 0.11 * v, 0, "drive_boing");
      return true;
    }

    boost(level = 1) {
      const v = this._acquire("drive_boost", "drive", 260, 2);
      if (!v) return false;
      // 🚀 슈우우웅!! 부스트 가속음 + 바람 노이즈!
      const base = 360 + level * 110;
      this._bandNoise(0.28, 0.12 * v, 0.00, 1800, 1.3, "drive_boost");
      this._tone(base, base * 2.15, 0.24, "sawtooth", 0.095 * v, 0.00, "drive_boost");
      this._tone(base * 1.45, base * 2.45, 0.22, "triangle", 0.105 * v, 0.04, "drive_boost");
      return true;
    }

    driftHop() {
      const v = this._acquire("drive_drift", "drive", 180, 2);
      if (!v) return false;
      this._tone(280, 470, 0.08, "triangle", 0.10 * v, 0, "drive_drift");
      return true;
    }

    // ===== 3) 충돌·넘어짐 + 코믹 "삑!" + 차 바꿔타기 스왑음 =====
    uhOh() {
      const v = this._acquire("crash_uhoh", "crash", 1100, 2);
      if (!v) return false;
      this._tone(420, 540, 0.09, "triangle", 0.10 * v, 0.00, "crash_uhoh");
      this._tone(540, 340, 0.13, "triangle", 0.11 * v, 0.09, "crash_uhoh");
      return true;
    }

    kartBump() {
      const v = this._acquire("crash_bump", "crash", 180, 2);
      if (!v) return false;
      // 💥 쿵!! + 코믹 "삑!" (고무오리 스퀴크!)
      this._tone(160, 58, 0.14, "sine", 0.19 * v, 0.00, "crash_bump");
      this._noise(0.11, 0.15 * v, 0.00, 1100, "crash_bump");
      this._tone(920, 1620, 0.055, "sine", 0.13 * v, 0.04, "crash_bump");
      this._tone(1620, 740, 0.075, "sine", 0.11 * v, 0.095, "crash_bump");
      return true;
    }

    crashTumble() {
      const v = this._acquire("crash_tumble", "crash", 240, 2);
      if (!v) return false;
      // 💥 쿵! 와장창! + 코믹 "삑!" + 에구~ + 통! 바운스!
      this._tone(150, 52, 0.16, "sine", 0.18 * v, 0.00, "crash_tumble");
      this._noise(0.20, 0.17 * v, 0.00, 1500, "crash_tumble");
      this._tone(580, 150, 0.19, "sawtooth", 0.10 * v, 0.00, "crash_tumble");
      // 코믹 "삑!" 고무 스퀴크 포인트
      this._tone(960, 1580, 0.055, "sine", 0.12 * v, 0.07, "crash_tumble");
      this._tone(1580, 780, 0.07, "sine", 0.10 * v, 0.125, "crash_tumble");
      // 에구~ 통!
      this._tone(340, 190, 0.13, "sine", 0.11 * v, 0.21, "crash_tumble");
      this._tone(220, 460, 0.11, "triangle", 0.10 * v, 0.34, "crash_tumble");
      return true;
    }

    aigu() {
      const v = this._acquire("crash_aigu", "crash", 160, 2);
      if (!v) return false;
      this._tone(520, 240, 0.17, "sine", 0.11 * v, 0.00, "crash_aigu");
      this._tone(980, 1320, 0.085, "sine", 0.08 * v, 0.13, "crash_aigu");
      return true;
    }

    pyongMount() {
      const v = this._acquire("crash_pyong", "crash", 180, 2);
      if (!v) return false;
      this._tone(290, 920, 0.16, "sine", 0.14 * v, 0.00, "crash_pyong");
      this._tone(660, 1180, 0.12, "triangle", 0.11 * v, 0.08, "crash_pyong");
      return true;
    }

    dizzyStars() {
      const v = this._acquire("crash_dizzy", "crash", 350, 2);
      if (!v) return false;
      [880, 1046, 784, 1175].forEach((f, i) => {
        this._tone(f, f * 1.04, 0.075, "sine", 0.065 * v, i * 0.068, "crash_dizzy");
      });
      return true;
    }

    kartSwap() {
      const v = this._acquire("crash_swap", "crash", 400, 2);
      if (!v) return false;
      // 🔄 "띠요옹~ 뿅! 띠링!" 차 바꿔타기 코믹 스왑음!
      this._tone(330, 760, 0.12, "triangle", 0.15 * v, 0.00, "crash_swap");
      this._tone(760, 410, 0.11, "triangle", 0.14 * v, 0.11, "crash_swap");
      this._tone(587, 1175, 0.16, "sine", 0.16 * v, 0.21, "crash_swap");
      this._tone(1046, 1318, 0.12, "sine", 0.11 * v, 0.34, "crash_swap");
      return true;
    }

    tumble() { return this.crashTumble(); }
    recoverHop() { return this.pyongMount(); }
    hitSpin() { return this.crashTumble(); }

    // ===== 4) 호수 효과음 (풍덩 + 어푸어푸 허우적 + 육지 탈출) =====
    waterSplash() {
      const v = this._acquire("lake_splash", "lake", 260, 2);
      if (!v) return false;
      // 💦 풍덩!! 물보라 + 뽀글뽀글
      this._noise(0.32, 0.20 * v, 0.00, 1200, "lake_splash");
      this._tone(240, 92, 0.18, "sine", 0.16 * v, 0.00, "lake_splash");
      this._tone(320, 620, 0.10, "sine", 0.10 * v, 0.14, "lake_splash");
      this._tone(440, 780, 0.10, "sine", 0.09 * v, 0.23, "lake_splash");
      return true;
    }

    waterPaddle() {
      const v = this._acquire("lake_paddle", "lake", 240, 2);
      if (!v) return false;
      // 🏊 어푸어푸 허우적 물장구 소리
      this._bandNoise(0.14, 0.11 * v, 0.00, 1350, 1.3, "lake_paddle");
      this._tone(280, 480, 0.09, "sine", 0.09 * v, 0.02, "lake_paddle");
      return true;
    }

    waterExit() {
      const v = this._acquire("lake_exit", "lake", 260, 2);
      if (!v) return false;
      // 🌊 푸하! 육지 탈출 + 물 털고 점프
      this._noise(0.16, 0.12 * v, 0.00, 2200, "lake_exit");
      this._tone(360, 820, 0.15, "triangle", 0.14 * v, 0.02, "lake_exit");
      this._tone(660, 1080, 0.14, "sine", 0.13 * v, 0.11, "lake_exit");
      return true;
    }

    // ===== 2) 아이템 효과음 (박스 획득 + 아이템별 차별화 발동음 + 적중음 + 쉴드 방어) =====
    itemBox() {
      const v = this._acquire("item_box", "items", 150, 2);
      if (!v) return false;
      this._tone(523, 659, 0.08, "triangle", 0.13 * v, 0.00, "item_box");
      this._tone(784, 1046, 0.12, "sine", 0.13 * v, 0.07, "item_box");
      return true;
    }

    itemUse(itemId = "") {
      const key = itemId ? `item_${itemId}` : "item_use";
      const v = this._acquire(key, "items", 120, 2);
      if (!v) return false;

      if (itemId === "rocket_boost") {
        // 🚀 터보 슈우웅!!
        this._bandNoise(0.32, 0.14 * v, 0.00, 1900, 1.2, key);
        this._tone(320, 980, 0.26, "sawtooth", 0.11 * v, 0.00, key);
        this._tone(540, 1320, 0.24, "triangle", 0.12 * v, 0.05, key);
      } else if (itemId === "bubble_shield") {
        // 🫧 실드 반짝반짝!!
        [660, 880, 1175, 1568].forEach((f, i) => {
          this._tone(f, f * 1.12, 0.11, "sine", 0.11 * v, i * 0.045, key);
        });
      } else if (itemId === "fruit_bomb") {
        // 🍉 과일 폭탄: 퐁! 발사 + 펑! 탄력감
        this._tone(260, 680, 0.09, "sine", 0.15 * v, 0.00, key);
        this._tone(520, 190, 0.11, "triangle", 0.11 * v, 0.07, key);
      } else if (itemId === "homing_ember") {
        // 🔥 유도 불씨: 슈욱-파직!
        this._bandNoise(0.18, 0.10 * v, 0.00, 2300, 1.8, key);
        this._tone(480, 1080, 0.14, "sawtooth", 0.09 * v, 0.02, key);
      } else if (itemId === "coconut_sniper") {
        // 🥥 코코넛 저격: 푱~! 조준 발사!
        this._tone(420, 1180, 0.14, "triangle", 0.14 * v, 0.00, key);
        this._tone(920, 640, 0.10, "sine", 0.10 * v, 0.11, key);
      } else if (itemId === "storm_lightning") {
        // ⛈️ 먹구름 번개: 우르릉-찌지직!
        this._noise(0.28, 0.17 * v, 0.00, 900, key);
        this._tone(880, 240, 0.14, "sawtooth", 0.10 * v, 0.02, key);
        this._tone(1240, 320, 0.11, "square", 0.065 * v, 0.10, key);
      } else if (itemId === "sticky_mud") {
        // 🟤 끈끈이 진흙: 철퍽!
        this._noise(0.16, 0.13 * v, 0.00, 750, key);
        this._tone(240, 110, 0.13, "sine", 0.14 * v, 0.00, key);
      } else if (itemId === "durian_trap") {
        // 🌵 두리안 함정: 톡! 투하!
        this._tone(460, 260, 0.09, "triangle", 0.13 * v, 0.00, key);
        this._tone(310, 420, 0.07, "sine", 0.09 * v, 0.07, key);
      } else if (itemId === "scooter_swarm") {
        // 🛵 스쿠터 떼: 붕붕-부릉!
        this._tone(180, 310, 0.09, "sawtooth", 0.08 * v, 0.00, key);
        this._tone(220, 390, 0.11, "sawtooth", 0.08 * v, 0.10, key);
      } else {
        this._tone(440, 880, 0.14, "triangle", 0.14 * v, 0.00, key);
      }
      return true;
    }

    itemHit(kind = "bomb") {
      const key = `item_hit_${kind}`;
      const v = this._acquire(key, "items", 180, 2);
      if (!v) return false;
      if (kind === "mud") {
        // 🟤 진흙 철퍽!
        this._noise(0.16, 0.13 * v, 0.00, 680, key);
        this._tone(210, 95, 0.14, "sine", 0.13 * v, 0.00, key);
      } else {
        // 🍉 과일 폭탄 펑!!
        this._noise(0.22, 0.18 * v, 0.00, 1200, key);
        this._tone(280, 75, 0.16, "triangle", 0.16 * v, 0.00, key);
        this._tone(740, 1180, 0.08, "sine", 0.09 * v, 0.05, key);
      }
      return true;
    }

    shieldBlock() {
      const v = this._acquire("item_shield_block", "items", 180, 2);
      if (!v) return false;
      this._tone(740, 1280, 0.14, "sine", 0.14 * v, 0.00, "item_shield_block");
      this._tone(1180, 1680, 0.12, "triangle", 0.10 * v, 0.06, "item_shield_block");
      return true;
    }

    // ===== 1) 관객 효과음 (1등 환호 "와~" / 꼴등 야유) =====
    crowdCheer(intensity = 1.0) {
      const v = this._acquire("crowd_cheer", "crowd", 450, 2);
      if (!v) return false;
      const g = v * Math.max(0.3, Math.min(1.4, intensity));
      this.lastCrowdSfx = { type: "cheer", at: performance.now() };
      this.crowdSfxCount.cheer += 1;
      // 와아아~ 군중 함성 2겹 + 짝짝 박수 3연타 + 밝은 팡파르
      this._bandNoise(0.62, 0.16 * g, 0.00, 1350, 1.4, "crowd_cheer");
      this._bandNoise(0.55, 0.11 * g, 0.08, 2250, 1.8, "crowd_cheer");
      this._bandNoise(0.07, 0.11 * g, 0.04, 1900, 1.2, "crowd_cheer");
      this._bandNoise(0.07, 0.12 * g, 0.17, 2100, 1.2, "crowd_cheer");
      this._bandNoise(0.08, 0.11 * g, 0.30, 1950, 1.2, "crowd_cheer");
      this._tone(523, 587, 0.11, "triangle", 0.09 * g, 0.00, "crowd_cheer");
      this._tone(659, 784, 0.13, "triangle", 0.10 * g, 0.07, "crowd_cheer");
      this._tone(784, 1046, 0.18, "sine", 0.11 * g, 0.14, "crowd_cheer");
      return true;
    }

    crowdBoo(intensity = 1.0) {
      const v = this._acquire("crowd_boo", "crowd", 450, 2);
      if (!v) return false;
      const g = v * Math.max(0.3, Math.min(1.4, intensity));
      this.lastCrowdSfx = { type: "boo", at: performance.now() };
      this.crowdSfxCount.boo += 1;
      // 우우우~ 군중 야유 + 코믹 하강 트롬본("삐~ 뿟~")
      this._bandNoise(0.56, 0.14 * g, 0.00, 520, 2.4, "crowd_boo");
      this._bandNoise(0.45, 0.09 * g, 0.10, 780, 2.2, "crowd_boo");
      this._tone(370, 315, 0.17, "triangle", 0.12 * g, 0.00, "crowd_boo");
      this._tone(315, 255, 0.18, "triangle", 0.12 * g, 0.16, "crowd_boo");
      this._tone(255, 198, 0.24, "sawtooth", 0.07 * g, 0.32, "crowd_boo");
      return true;
    }

    // ===== 선택: 가벼운 코믹 BGM 루프 (config.audio.bgm.enabled로 on/off, 기본 off) =====
    setBgmEnabled(enabled) {
      const a = this._audioCfg();
      if (!a.bgm) a.bgm = { enabled: false, volume: 0.28, tempoBpm: 132 };
      a.bgm.enabled = !!enabled;
      this.syncBgm();
      return a.bgm.enabled;
    }

    syncBgm() {
      const a = this._audioCfg();
      const want = a.enabled !== false && a.bgm && a.bgm.enabled === true && !this._muted && this._unlocked;
      if (want && !this._bgmTimer) {
        this._startBgm();
      } else if (!want && this._bgmTimer) {
        this.stopBgm();
      }
    }

    _startBgm() {
      this.stopBgm();
      const a = this._audioCfg();
      const bpm = Math.max(90, Math.min(170, Number(a.bgm && a.bgm.tempoBpm) || 132));
      const stepMs = Math.round((60 / bpm / 2) * 1000); // 8분음표
      // 오리지널 경쾌한 코믹 레이싱 마림바 16스텝 멜로디 (저작권 100% 자체 작곡!)
      const melody = [523, 0, 659, 784, 880, 0, 784, 659, 587, 0, 659, 784, 659, 523, 587, 0];
      const bass = [261, 0, 196, 0, 220, 0, 196, 0, 174, 0, 196, 0, 261, 0, 196, 0];
      this.bgmPlaying = true;
      this._bgmTimer = setInterval(() => {
        const curCfg = this._audioCfg();
        if (this._muted || !this._unlocked || !curCfg.bgm || !curCfg.bgm.enabled || curCfg.enabled === false) {
          this.stopBgm();
          return;
        }
        const bv = Math.max(0, Math.min(1.0, Number(curCfg.bgm.volume) || 0.28));
        const idx = this._bgmStep % melody.length;
        this._bgmStep += 1;
        const m = melody[idx];
        const b = bass[idx];
        if (m > 0) this._tone(m, m * 1.005, 0.13, "triangle", 0.085 * bv, 0, "bgm_mel");
        if (b > 0) this._tone(b, b * 0.995, 0.16, "sine", 0.095 * bv, 0, "bgm_bass");
      }, stepMs);
    }

    stopBgm() {
      if (this._bgmTimer) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
      this.bgmPlaying = false;
    }

    getStats() {
      const a = this._audioCfg();
      return {
        unlocked: this._unlocked,
        muted: this._muted,
        masterVolume: this._masterVol(),
        limiterActive: !!this.limiter,
        activeVoices: this.activeVoices,
        peakActiveVoices: this.peakActiveVoices,
        droppedByPool: this.droppedByPool,
        bgmEnabled: !!(a.bgm && a.bgm.enabled),
        bgmPlaying: this.bgmPlaying,
        crowdSfxCount: { ...this.crowdSfxCount },
        playCounts: { ...this.playCounts },
        lastPlayed: this.lastPlayed,
      };
    }
  }

  window.DRAW_KART_SFX = new DrawKartSFX();
})();
