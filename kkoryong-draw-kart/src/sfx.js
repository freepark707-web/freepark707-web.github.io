(() => {
  "use strict";

  /**
   * 🏎️🔊 꼬룡이 그림레이스 카트라이더급 스튜디오 오디오 엔진 (V17)
   * - 100% 자체 생성 상용급 MP3 (Google Lyria 2 BGM 2곡 + ElevenLabs SFX v2 19종 · 총 ~1.0MB · 저작권 100% 클린!)
   * - 카트라이더 사운드 공식 100% 벤치마킹:
   *   1) 속도 연동 연속 카트 엔진 루프 (playbackRate 0.78 → 1.48 실시간 피치 변조)
   *   2) 타이어 드리프트 마찰 스키드 루프 + 드리프트 게이지 충전 피치 상승 큐
   *   3) 로비(118 BPM) ↔ 레이스(134 BPM) 듀얼 BGM + 파이널 랩 1.06x 가속 + SFX 자동 덕킹(-5dB)
   *   4) MasterGain + DynamicsCompressorNode 소프트 리미터 + 우선순위 보이스 풀링 (겹쳐도 절대 안 터짐!)
   *   5) 미디코딩 순간에도 무음/에러 없는 경량 WebAudio 폴백
   */
  class DrawKartSFX {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.limiter = null;
      this.bgmDuckGain = null;
      this._muted = false;
      this._unlocked = false;

      // 샘플 프리페치 & AudioBuffer 캐시
      this._rawCache = new Map();
      this._buffers = new Map();
      this._decoding = new Set();
      this._preloadStarted = false;

      // 동시재생 보이스 풀링 & 통계
      this.activeVoices = 0;
      this.peakActiveVoices = 0;
      this.droppedByPool = 0;
      this.samplePlayCount = 0;
      this.synthFallbackCount = 0;
      this._keyLastAt = new Map();
      this._keyActive = new Map();
      this.playCounts = {};
      this.lastPlayed = null;
      this.lastCrowdSfx = null;
      this.crowdSfxCount = { cheer: 0, boo: 0 };

      // 듀얼 BGM (bgm_lobby / bgm_race) 상태
      this._bgmMode = "lobby";
      this._bgmFinalLap = false;
      this._bgmSrc = null;
      this._bgmGain = null;
      this._bgmTrackKey = null;
      this.bgmPlaying = false;

      // 연속 주행 루프 (엔진음 + 드리프트 타이어 스키드)
      this._engSrc = null;
      this._engGain = null;
      this._driftSrc = null;
      this._driftGain = null;
      this.engineLoopActive = false;
      this.driftLoopActive = false;

      const aCfg = this._audioCfg();
      if (aCfg && aCfg.muted) this._muted = true;

      // 페이지 로드 직후 ArrayBuffer 백그라운드 프리페치 (첫 터치 즉시 0ms 디코딩 준비!)
      if (typeof window !== "undefined") {
        setTimeout(() => this.prefetchAll(), 120);
      }
    }

    get muted() { return this._muted; }
    set muted(val) { this.setMuted(val); }

    _audioCfg() {
      return (window.DRAW_KART_CONFIG && window.DRAW_KART_CONFIG.audio) || {};
    }

    _masterVol() {
      const a = this._audioCfg();
      if (a.enabled === false) return 0;
      const v = typeof a.masterVolume === "number" ? a.masterVolume : 0.90;
      return Math.max(0, Math.min(1.5, v));
    }

    _catGain(category) {
      const a = this._audioCfg();
      if (a.enabled === false) return 0;
      const cats = a.categories || {};
      const c = cats[category];
      if (c && c.enabled === false) return 0;
      let vol = c && typeof c.volume === "number" ? Math.max(0, Math.min(1.5, c.volume)) : 0.9;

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

    prefetchAll() {
      if (this._preloadStarted) return;
      this._preloadStarted = true;
      const samples = (this._audioCfg().samples) || {};
      for (const [key, url] of Object.entries(samples)) {
        if (!url || this._rawCache.has(key)) continue;
        fetch(url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((ab) => {
            if (!ab) return;
            this._rawCache.set(key, ab);
            if (this.ctx && this._unlocked) this._decodeKey(key);
          })
          .catch(() => {});
      }
    }

    _decodeKey(key) {
      if (!this.ctx || this._buffers.has(key) || this._decoding.has(key)) return;
      const raw = this._rawCache.get(key);
      if (!raw) return;
      this._decoding.add(key);
      // slice(0)으로 detach 방지
      const copy = raw.slice(0);
      this.ctx.decodeAudioData(
        copy,
        (audioBuf) => {
          this._decoding.delete(key);
          this._buffers.set(key, audioBuf);
          if (key === "bgm_lobby" || key === "bgm_race") {
            this.syncBgm();
          }
        },
        () => {
          this._decoding.delete(key);
        }
      );
    }

    _decodeAllCached() {
      for (const key of this._rawCache.keys()) {
        this._decodeKey(key);
      }
    }

    _ensureGraph() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
      }
      if (!this.masterGain) {
        this.masterGain = this.ctx.createGain();
        this.bgmDuckGain = this.ctx.createGain();
        this.bgmDuckGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
        this.bgmDuckGain.connect(this.masterGain);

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

    _duckBgm(holdSec = 0.95, depth = 0.56) {
      const a = this._audioCfg();
      if (!this.bgmDuckGain || !this.ctx || a.duckingEnabled === false || !this.bgmPlaying) return;
      const now = this.ctx.currentTime;
      try {
        this.bgmDuckGain.gain.cancelScheduledValues(now);
        this.bgmDuckGain.gain.setTargetAtTime(depth, now, 0.04);
        this.bgmDuckGain.gain.setTargetAtTime(1.0, now + Math.max(0.25, holdSec), 0.22);
      } catch (_err) {}
    }

    _outNode() {
      if (!this._ensureGraph()) return null;
      return this.masterGain || this.ctx.destination;
    }

    unlock() {
      this._unlocked = true;
      this.prefetchAll();
      try {
        if (!this._ensureGraph()) return;
        this._syncMasterGain();
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        this._decodeAllCached();
        this.syncBgm();
      } catch (_err) {}
    }

    setMuted(flag) {
      this._muted = !!flag;
      const a = this._audioCfg();
      if (a && typeof a === "object") a.muted = this._muted;
      this._syncMasterGain();
      if (this._muted) {
        this.stopBgm();
        this.stopDrivingLoops();
      } else {
        this.syncBgm();
      }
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

    // ===== 🎵 카트라이더 스타일 듀얼 BGM (로비 118 BPM ↔ 레이스 134 BPM + 파이널랩 1.06x) =====
    setBgmEnabled(enabled) {
      const a = this._audioCfg();
      if (!a.bgm) a.bgm = { enabled: true, volume: 0.38, lobbyVolume: 0.32, finalLapRate: 1.06 };
      a.bgm.enabled = !!enabled;
      this.syncBgm();
      return a.bgm.enabled;
    }

    setBgmMode(mode = "lobby", isFinalLap = false) {
      const prevMode = this._bgmMode;
      const prevFinal = this._bgmFinalLap;
      this._bgmMode = mode;
      this._bgmFinalLap = !!isFinalLap;
      if (prevMode !== mode || prevFinal !== this._bgmFinalLap || !this.bgmPlaying) {
        this.syncBgm();
      }
    }

    syncBgm() {
      const a = this._audioCfg();
      const bgmCfg = a.bgm || {};
      const want = a.enabled !== false && bgmCfg.enabled !== false && !this._muted && this._unlocked;
      if (!want) {
        this.stopBgm();
        return;
      }
      if (!this._ensureGraph() || !this.ctx) return;

      const wantKey = (this._bgmMode === "racing" || this._bgmMode === "countdown") ? "bgm_race" : "bgm_lobby";
      const baseVol = wantKey === "bgm_lobby"
        ? (typeof bgmCfg.lobbyVolume === "number" ? bgmCfg.lobbyVolume : 0.32)
        : (typeof bgmCfg.volume === "number" ? bgmCfg.volume : 0.38);
      const targetVol = this._bgmMode === "finished" ? baseVol * 0.28 : baseVol;
      const targetRate = (wantKey === "bgm_race" && this._bgmFinalLap)
        ? (Number(bgmCfg.finalLapRate) || 1.06)
        : 1.0;

      // 이미 같은 트랙 재생 중이면 볼륨/속도만 부드럽게 갱신!
      if (this._bgmSrc && this._bgmTrackKey === wantKey && this._bgmGain) {
        const now = this.ctx.currentTime;
        try {
          this._bgmGain.gain.setTargetAtTime(Math.max(0.0001, targetVol), now, 0.18);
          this._bgmSrc.playbackRate.setTargetAtTime(targetRate, now, 0.25);
        } catch (_err) {}
        this.bgmPlaying = true;
        return;
      }

      const buf = this._buffers.get(wantKey);
      if (!buf) {
        this._decodeKey(wantKey);
        return;
      }

      // 기존 트랙 부드럽게 교체
      this.stopBgm();
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.setValueAtTime(targetRate, this.ctx.currentTime);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        g.gain.linearRampToValueAtTime(Math.max(0.001, targetVol), this.ctx.currentTime + 0.35);
        src.connect(g);
        g.connect(this.bgmDuckGain || this.masterGain);
        src.start(0);
        this._bgmSrc = src;
        this._bgmGain = g;
        this._bgmTrackKey = wantKey;
        this.bgmPlaying = true;
      } catch (_err) {
        this.bgmPlaying = false;
      }
    }

    stopBgm() {
      if (this._bgmSrc) {
        try { this._bgmSrc.stop(); } catch (_err) {}
        try { this._bgmSrc.disconnect(); } catch (_err) {}
        this._bgmSrc = null;
      }
      if (this._bgmGain) {
        try { this._bgmGain.disconnect(); } catch (_err) {}
        this._bgmGain = null;
      }
      this._bgmTrackKey = null;
      this.bgmPlaying = false;
    }

    // ===== 🏎️ 카트라이더 속도 연동 연속 엔진음 + 드리프트 스키드 루프 =====
    updateDrivingLoops(opts = {}) {
      const driveGain = this._catGain("drive");
      const active = !!opts.active && !this._muted && this._unlocked && driveGain > 0.001;
      if (!active) {
        this._fadeDrivingLoopsDown();
        return;
      }
      if (!this._ensureGraph() || !this.ctx) return;

      const dCfg = (this._audioCfg().categories && this._audioCfg().categories.drive) || {};
      const engBase = (typeof dCfg.engineLoopVolume === "number" ? dCfg.engineLoopVolume : 0.34) * driveGain;
      const driftBase = (typeof dCfg.driftLoopVolume === "number" ? dCfg.driftLoopVolume : 0.42) * driveGain;
      const now = this.ctx.currentTime;
      const spd = Math.max(0, Math.min(1.4, Number(opts.speedRatio) || 0));
      const onLandRiding = !opts.inWater && opts.fallState === "riding";

      // 1) 연속 카트 엔진음 (engine_kart_loop.mp3 — 속도에 맞춰 피치 0.78 → 1.46 변조!)
      const engBuf = this._buffers.get("engine_kart_loop");
      if (engBuf) {
        if (!this._engSrc) {
          try {
            const src = this.ctx.createBufferSource();
            src.buffer = engBuf;
            src.loop = true;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            src.connect(g);
            g.connect(this.masterGain);
            src.start(0);
            this._engSrc = src;
            this._engGain = g;
            this.engineLoopActive = true;
          } catch (_err) {}
        }
        if (this._engSrc && this._engGain) {
          const targetVol = onLandRiding ? Math.max(0.02, engBase * (0.35 + spd * 0.65)) : 0.0001;
          const shapeShift = opts.shapeId === "legs" || opts.shapeId === "spider" ? -0.08
            : (opts.shapeId === "square" ? -0.10 : (opts.shapeId === "spring" ? 0.06 : 0));
          const targetRate = Math.max(0.65, Math.min(1.65, 0.78 + spd * 0.50 + (opts.boosting ? 0.18 : 0) + shapeShift));
          try {
            this._engGain.gain.setTargetAtTime(targetVol, now, 0.06);
            this._engSrc.playbackRate.setTargetAtTime(targetRate, now, 0.07);
          } catch (_err) {}
        }
      } else {
        this._decodeKey("engine_kart_loop");
      }

      // 2) 드리프트 타이어 스키드 루프 (drift_screech_loop.mp3 — 드리프트 게이지 충전과 함께 피치 상승!)
      const driftBuf = this._buffers.get("drift_screech_loop");
      const wantDrift = onLandRiding && !!opts.drifting && spd > 0.25;
      if (driftBuf) {
        if (!this._driftSrc && wantDrift) {
          try {
            const src = this.ctx.createBufferSource();
            src.buffer = driftBuf;
            src.loop = true;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            src.connect(g);
            g.connect(this.masterGain);
            src.start(0);
            this._driftSrc = src;
            this._driftGain = g;
            this.driftLoopActive = true;
          } catch (_err) {}
        }
        if (this._driftSrc && this._driftGain) {
          const gauge = Math.max(0, Math.min(1, Number(opts.driftGauge) || 0));
          const targetVol = wantDrift ? Math.max(0.01, driftBase * (0.75 + gauge * 0.35)) : 0.0001;
          const targetRate = 0.94 + gauge * 0.28;
          try {
            this._driftGain.gain.setTargetAtTime(targetVol, now, wantDrift ? 0.035 : 0.07);
            this._driftSrc.playbackRate.setTargetAtTime(targetRate, now, 0.06);
          } catch (_err) {}
        }
      } else if (wantDrift) {
        this._decodeKey("drift_screech_loop");
      }
    }

    _fadeDrivingLoopsDown() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this._engGain) {
        try { this._engGain.gain.setTargetAtTime(0.0001, now, 0.08); } catch (_err) {}
      }
      if (this._driftGain) {
        try { this._driftGain.gain.setTargetAtTime(0.0001, now, 0.06); } catch (_err) {}
      }
    }

    stopDrivingLoops() {
      for (const pair of [["_engSrc", "_engGain"], ["_driftSrc", "_driftGain"]]) {
        if (this[pair[0]]) {
          try { this[pair[0]].stop(); } catch (_err) {}
          try { this[pair[0]].disconnect(); } catch (_err) {}
          this[pair[0]] = null;
        }
        if (this[pair[1]]) {
          try { this[pair[1]].disconnect(); } catch (_err) {}
          this[pair[1]] = null;
        }
      }
      this.engineLoopActive = false;
      this.driftLoopActive = false;
    }

    // ===== ★ 우선순위 보이스 풀링 & MP3 샘플 재생 =====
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
      setTimeout(release, Math.max(60, Math.round((fallbackDurSec + 0.12) * 1000)));
    }

    // 실제 스튜디오 MP3 버퍼 재생 (성공 시 true, 아직 미디코딩이면 false → 폴백 실행)
    _playSampleBuf(sampleKey, poolKey, vol = 0.85, rate = 1.0, jitter = 0.03, duckSec = 0) {
      if (this._muted || !this._unlocked || vol <= 0.001) return true;
      const out = this._outNode();
      if (!out || !this.ctx) return false;
      const buf = this._buffers.get(sampleKey);
      if (!buf) {
        this._decodeKey(sampleKey);
        return false;
      }
      const maxGlobal = Math.max(8, Number(this._audioCfg().maxActiveVoices) || 32);
      if (this.activeVoices >= maxGlobal) { this.droppedByPool += 1; return true; }

      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const r = Math.max(0.55, Math.min(1.85, rate * (1 + (Math.random() * 2 - 1) * jitter)));
        src.playbackRate.setValueAtTime(r, this.ctx.currentTime);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(Math.min(1.25, vol), this.ctx.currentTime);
        src.connect(g);
        g.connect(out);
        this._trackNode(src, poolKey, buf.duration / r);
        src.start(0);
        this.samplePlayCount += 1;
        if (duckSec > 0) this._duckBgm(duckSec);
        return true;
      } catch (_err) {
        return false;
      }
    }

    // 경량 WebAudio 폴백 신스 (샘플 디코딩 전 첫 0.1초 무음 방지 & 모양별 리듬 Foley 보조)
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
      g.gain.linearRampToValueAtTime(Math.min(0.42, vol), now + Math.min(0.014, dur * 0.25));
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
      g.gain.setValueAtTime(Math.min(0.42, vol), t0);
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
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(centerFreq, t0);
      f.Q.setValueAtTime(q, t0);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.min(0.42, vol), t0 + Math.min(0.08, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(out);
      this._trackNode(src, key, delay + dur);
      src.start(t0);
    }

    // ===== 7) UI 효과음 =====
    uiClick(pitchMult = 1.0) {
      const v = this._acquire("ui_click", "ui", 45, 3);
      if (!v) return false;
      if (!this._playSampleBuf("ui_click", "ui_click", 0.72 * v, pitchMult, 0.03)) {
        this.synthFallbackCount += 1;
        this._tone(540 * pitchMult, 720 * pitchMult, 0.05, "triangle", 0.10 * v, 0, "ui_click");
      }
      return true;
    }

    drawStroke() {
      const v = this._acquire("draw_stroke", "ui", 55, 2);
      if (!v) return false;
      this._tone(440, 660, 0.045, "sine", 0.065 * v, 0, "draw_stroke");
      return true;
    }

    shapeReady() {
      const v = this._acquire("shape_ready", "ui", 90, 2);
      if (!v) return false;
      if (!this._playSampleBuf("draw_done", "shape_ready", 0.80 * v, 1.0, 0.02)) {
        this.synthFallbackCount += 1;
        this._tone(523, 659, 0.08, "triangle", 0.12 * v, 0, "shape_ready");
        this._tone(659, 880, 0.10, "triangle", 0.12 * v, 0.06, "shape_ready");
      }
      return true;
    }

    // ===== 6) 레이스 흐름 (출발 · 추월 · 1위 등극 팡파레 · 랩 · 결승) =====
    countdown(go = false) {
      const key = go ? "race_go" : "race_count";
      const v = this._acquire(key, "race", 120, 2);
      if (!v) return false;
      const sample = go ? "countdown_go" : "countdown_beep";
      if (!this._playSampleBuf(sample, key, (go ? 0.95 : 0.82) * v, 1.0, 0.01, go ? 0.9 : 0)) {
        this.synthFallbackCount += 1;
        if (go) {
          this._tone(587, 880, 0.16, "triangle", 0.16 * v, 0, key);
          this._tone(880, 1175, 0.24, "sine", 0.17 * v, 0.08, key);
        } else {
          this._tone(440, 420, 0.11, "triangle", 0.14 * v, 0, key);
        }
      }
      return true;
    }

    overtake(newRank = 2) {
      const v = this._acquire("race_overtake", "race", 850, 2);
      if (!v) return false;
      const rate = newRank <= 2 ? 1.08 : 0.98;
      if (!this._playSampleBuf("overtake_whoosh", "race_overtake", 0.88 * v, rate, 0.03)) {
        this.synthFallbackCount += 1;
        this._bandNoise(0.16, 0.09 * v, 0, 1750, 1.5, "race_overtake");
        this._tone(600, 960, 0.12, "triangle", 0.12 * v, 0.02, "race_overtake");
      }
      return true;
    }

    takeFirst() {
      const v = this._acquire("race_first", "race", 2400, 2);
      if (!v) return false;
      if (!this._playSampleBuf("first_fanfare", "race_first", 0.94 * v, 1.0, 0.01, 1.35)) {
        this.synthFallbackCount += 1;
        [523, 659, 784, 1046].forEach((f, i) => this._tone(f, f * 1.02, 0.14, "triangle", 0.14 * v, i * 0.08, "race_first"));
      }
      return true;
    }

    lap() {
      const v = this._acquire("race_lap", "race", 600, 2);
      if (!v) return false;
      if (!this._playSampleBuf("first_fanfare", "race_lap", 0.78 * v, 1.14, 0.01, 0.85)) {
        this.synthFallbackCount += 1;
        this._tone(523, 784, 0.12, "triangle", 0.14 * v, 0, "race_lap");
        this._tone(784, 1046, 0.18, "triangle", 0.15 * v, 0.10, "race_lap");
      }
      return true;
    }

    finish(rank = 1) {
      const v = this._acquire("race_finish", "race", 800, 2);
      if (!v) return false;
      const rate = rank === 1 ? 1.0 : 0.92;
      if (!this._playSampleBuf("finish_win", "race_finish", 1.0 * v, rate, 0.01, 2.4)) {
        this.synthFallbackCount += 1;
        [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, f * 1.03, 0.20, "triangle", 0.15 * v, i * 0.09, "race_finish"));
      }
      return true;
    }

    // ===== 5) 주행 사운드 (연속 엔진 루프 위 + 모양별 개성 리듬 Foley + 부스터 슈웅!) =====
    driveRoll(shapeId = "wheel", speedRatio = 0.7, isOffroad = false, isDrifting = false) {
      // 동그라미 바퀴는 카트라이더 연속 엔진 루프(`engine_kart_loop.mp3`)가 매끈하게 전담!
      // 단, 네모/세모/발다리/스프링/낙서는 특유의 덜컹·뽀짝·띠용 촉각 리듬음을 살짝 얹어 재미 극대화!
      const spd = Math.max(0.15, Math.min(1.4, speedRatio));
      const minGap = shapeId === "wheel" ? 320 : (shapeId === "legs" || shapeId === "spider" ? 185 : 210);
      const v = this._acquire("drive_roll", "drive", minGap, 2);
      if (!v) return false;
      const gain = v * (0.40 + spd * 0.50);

      if (shapeId === "square") {
        this._tone(148, 86, 0.068, "triangle", 0.11 * gain, 0, "drive_roll");
        this._noise(0.045, 0.06 * gain, 0, 620, "drive_roll");
      } else if (shapeId === "triangle") {
        const hi = (this.playCounts.drive_roll || 0) % 2 === 0;
        this._tone(hi ? 260 : 195, hi ? 140 : 110, 0.055, "triangle", 0.10 * gain, 0, "drive_roll");
      } else if (shapeId === "legs" || shapeId === "spider") {
        const leftStep = (this.playCounts.drive_roll || 0) % 2 === 0;
        this._tone(leftStep ? 240 : 295, leftStep ? 390 : 470, 0.06, "sine", 0.10 * gain, 0, "drive_roll");
      } else if (shapeId === "spring") {
        this._tone(195, 440, 0.09, "sine", 0.095 * gain, 0, "drive_roll");
      } else if (shapeId === "chaos") {
        const f = 175 + ((this.playCounts.drive_roll || 0) * 67) % 190;
        this._tone(f, f * 0.68, 0.065, "triangle", 0.075 * gain, 0, "drive_roll");
      } else if (isOffroad) {
        this._bandNoise(0.08, 0.05 * gain, 0, 820, 1.3, "drive_roll");
      }
      return true;
    }

    boing() {
      const v = this._acquire("drive_boing", "drive", 220, 2);
      if (!v) return false;
      this._tone(210, 540, 0.14, "sine", 0.10 * v, 0, "drive_boing");
      return true;
    }

    boost(level = 1) {
      const v = this._acquire("drive_boost", "drive", 260, 2);
      if (!v) return false;
      const rate = level >= 2 ? 1.12 : 1.0;
      if (!this._playSampleBuf("boost_nitro", "drive_boost", 0.92 * v, rate, 0.03, 0.55)) {
        this.synthFallbackCount += 1;
        this._bandNoise(0.26, 0.12 * v, 0, 1800, 1.3, "drive_boost");
        this._tone(380, 920, 0.22, "sawtooth", 0.09 * v, 0, "drive_boost");
      }
      return true;
    }

    driftHop() {
      const v = this._acquire("drive_drift", "drive", 180, 2);
      if (!v) return false;
      if (!this._playSampleBuf("ui_click", "drive_drift", 0.55 * v, 0.78, 0.04)) {
        this.synthFallbackCount += 1;
        this._tone(280, 460, 0.07, "triangle", 0.09 * v, 0, "drive_drift");
      }
      return true;
    }

    // ===== 3) 충돌·넘어짐 + 코믹 "삑!" + 차 바꿔타기 스왑음 =====
    uhOh() {
      const v = this._acquire("crash_uhoh", "crash", 1100, 2);
      if (!v) return false;
      this._tone(420, 540, 0.08, "triangle", 0.09 * v, 0, "crash_uhoh");
      this._tone(540, 340, 0.12, "triangle", 0.10 * v, 0.08, "crash_uhoh");
      return true;
    }

    kartBump() {
      const v = this._acquire("crash_bump", "crash", 200, 2);
      if (!v) return false;
      if (!this._playSampleBuf("crash_comic", "crash_bump", 0.88 * v, 1.08, 0.05, 0.45)) {
        this.synthFallbackCount += 1;
        this._tone(160, 58, 0.14, "sine", 0.18 * v, 0, "crash_bump");
        this._tone(920, 1580, 0.055, "sine", 0.12 * v, 0.04, "crash_bump");
      }
      return true;
    }

    crashTumble() {
      const v = this._acquire("crash_tumble", "crash", 240, 2);
      if (!v) return false;
      if (!this._playSampleBuf("crash_comic", "crash_tumble", 0.96 * v, 0.96, 0.04, 0.75)) {
        this.synthFallbackCount += 1;
        this._noise(0.18, 0.16 * v, 0, 1400, "crash_tumble");
        this._tone(580, 150, 0.18, "sawtooth", 0.10 * v, 0, "crash_tumble");
      }
      return true;
    }

    aigu() {
      const v = this._acquire("crash_aigu", "crash", 160, 2);
      if (!v) return false;
      this._tone(520, 240, 0.15, "sine", 0.10 * v, 0, "crash_aigu");
      return true;
    }

    pyongMount() {
      const v = this._acquire("crash_pyong", "crash", 180, 2);
      if (!v) return false;
      if (!this._playSampleBuf("kart_swap", "crash_pyong", 0.65 * v, 1.24, 0.04)) {
        this.synthFallbackCount += 1;
        this._tone(290, 920, 0.15, "sine", 0.13 * v, 0, "crash_pyong");
      }
      return true;
    }

    dizzyStars() {
      const v = this._acquire("crash_dizzy", "crash", 350, 2);
      if (!v) return false;
      [880, 1046, 784, 1175].forEach((f, i) => this._tone(f, f * 1.04, 0.07, "sine", 0.06 * v, i * 0.065, "crash_dizzy"));
      return true;
    }

    kartSwap() {
      const v = this._acquire("crash_swap", "crash", 400, 2);
      if (!v) return false;
      if (!this._playSampleBuf("kart_swap", "crash_swap", 0.96 * v, 1.0, 0.03, 0.85)) {
        this.synthFallbackCount += 1;
        this._tone(330, 760, 0.12, "triangle", 0.15 * v, 0, "crash_swap");
        this._tone(587, 1175, 0.16, "sine", 0.15 * v, 0.18, "crash_swap");
      }
      return true;
    }

    tumble() { return this.crashTumble(); }
    recoverHop() { return this.pyongMount(); }
    hitSpin() { return this.crashTumble(); }

    // ===== 4) 호수 효과음 (풍덩 + 어푸어푸 물장구 + 탈출) =====
    waterSplash() {
      const v = this._acquire("lake_splash", "lake", 260, 2);
      if (!v) return false;
      if (!this._playSampleBuf("lake_splash", "lake_splash", 0.96 * v, 1.0, 0.04, 0.65)) {
        this.synthFallbackCount += 1;
        this._noise(0.30, 0.18 * v, 0, 1200, "lake_splash");
        this._tone(240, 92, 0.18, "sine", 0.15 * v, 0, "lake_splash");
      }
      return true;
    }

    waterPaddle() {
      const v = this._acquire("lake_paddle", "lake", 260, 2);
      if (!v) return false;
      if (!this._playSampleBuf("lake_swim", "lake_paddle", 0.82 * v, 1.0, 0.08)) {
        this.synthFallbackCount += 1;
        this._bandNoise(0.14, 0.10 * v, 0, 1350, 1.3, "lake_paddle");
      }
      return true;
    }

    waterExit() {
      const v = this._acquire("lake_exit", "lake", 260, 2);
      if (!v) return false;
      if (!this._playSampleBuf("lake_swim", "lake_exit", 0.88 * v, 1.28, 0.03)) {
        this.synthFallbackCount += 1;
        this._tone(360, 820, 0.15, "triangle", 0.13 * v, 0, "lake_exit");
      }
      return true;
    }

    // ===== 2) 아이템 효과음 (아이템 박스 + 아이템별 스튜디오 샘플) =====
    itemBox() {
      const v = this._acquire("item_box", "items", 150, 2);
      if (!v) return false;
      if (!this._playSampleBuf("item_box", "item_box", 0.86 * v, 1.0, 0.03)) {
        this.synthFallbackCount += 1;
        this._tone(523, 659, 0.08, "triangle", 0.13 * v, 0, "item_box");
        this._tone(784, 1046, 0.12, "sine", 0.13 * v, 0.07, "item_box");
      }
      return true;
    }

    itemUse(itemId = "") {
      const key = itemId ? `item_${itemId}` : "item_use";
      const v = this._acquire(key, "items", 120, 2);
      if (!v) return false;

      if (itemId === "rocket_boost") {
        if (this._playSampleBuf("boost_nitro", key, 0.96 * v, 1.12, 0.02, 0.65)) return true;
      } else if (itemId === "bubble_shield") {
        if (this._playSampleBuf("item_shield", key, 0.90 * v, 1.0, 0.02)) return true;
      } else if (itemId === "fruit_bomb") {
        if (this._playSampleBuf("item_bomb", key, 0.88 * v, 1.18, 0.04)) return true;
      } else if (itemId === "homing_ember" || itemId === "coconut_sniper") {
        if (this._playSampleBuf("overtake_whoosh", key, 0.86 * v, itemId === "coconut_sniper" ? 1.15 : 0.95, 0.04)) return true;
      } else if (itemId === "storm_lightning") {
        if (this._playSampleBuf("item_bomb", key, 0.92 * v, 0.72, 0.03, 0.55)) return true;
      } else if (itemId === "sticky_mud") {
        if (this._playSampleBuf("lake_splash", key, 0.78 * v, 1.32, 0.04)) return true;
      } else if (itemId === "durian_trap" || itemId === "scooter_swarm") {
        if (this._playSampleBuf("kart_swap", key, 0.78 * v, itemId === "scooter_swarm" ? 0.85 : 1.12, 0.04)) return true;
      }

      // 폴백
      this.synthFallbackCount += 1;
      this._tone(440, 880, 0.14, "triangle", 0.13 * v, 0, key);
      return true;
    }

    itemHit(kind = "bomb") {
      const key = `item_hit_${kind}`;
      const v = this._acquire(key, "items", 180, 2);
      if (!v) return false;
      const sample = kind === "mud" ? "lake_splash" : "item_bomb";
      if (!this._playSampleBuf(sample, key, 0.92 * v, kind === "mud" ? 1.25 : 0.95, 0.04)) {
        this.synthFallbackCount += 1;
        this._noise(0.18, 0.16 * v, 0, 1100, key);
      }
      return true;
    }

    shieldBlock() {
      const v = this._acquire("item_shield_block", "items", 180, 2);
      if (!v) return false;
      if (!this._playSampleBuf("item_shield", "item_shield_block", 0.92 * v, 1.22, 0.03)) {
        this.synthFallbackCount += 1;
        this._tone(740, 1280, 0.14, "sine", 0.13 * v, 0, "item_shield_block");
      }
      return true;
    }

    // ===== 1) 관객 효과음 (진짜 관중석 환호 / 코믹 야유) =====
    crowdCheer(intensity = 1.0) {
      const v = this._acquire("crowd_cheer", "crowd", 450, 2);
      if (!v) return false;
      const g = v * Math.max(0.35, Math.min(1.3, intensity));
      this.lastCrowdSfx = { type: "cheer", at: performance.now() };
      this.crowdSfxCount.cheer += 1;
      if (!this._playSampleBuf("crowd_cheer", "crowd_cheer", 0.92 * g, 1.0, 0.04, 0.95)) {
        this.synthFallbackCount += 1;
        this._bandNoise(0.55, 0.15 * g, 0, 1450, 1.4, "crowd_cheer");
      }
      return true;
    }

    crowdBoo(intensity = 1.0) {
      const v = this._acquire("crowd_boo", "crowd", 450, 2);
      if (!v) return false;
      const g = v * Math.max(0.35, Math.min(1.3, intensity));
      this.lastCrowdSfx = { type: "boo", at: performance.now() };
      this.crowdSfxCount.boo += 1;
      if (!this._playSampleBuf("crowd_boo", "crowd_boo", 0.90 * g, 1.0, 0.04, 0.85)) {
        this.synthFallbackCount += 1;
        this._tone(370, 220, 0.35, "triangle", 0.11 * g, 0, "crowd_boo");
      }
      return true;
    }

    getStats() {
      const a = this._audioCfg();
      const totalSamples = Object.keys((a && a.samples) || {}).length;
      return {
        unlocked: this._unlocked,
        muted: this._muted,
        masterVolume: this._masterVol(),
        limiterActive: !!this.limiter,
        samplesTotal: totalSamples,
        samplesFetched: this._rawCache.size,
        samplesDecoded: this._buffers.size,
        samplePlayCount: this.samplePlayCount,
        synthFallbackCount: this.synthFallbackCount,
        activeVoices: this.activeVoices,
        peakActiveVoices: this.peakActiveVoices,
        droppedByPool: this.droppedByPool,
        bgmEnabled: !!(a.bgm && a.bgm.enabled !== false),
        bgmPlaying: this.bgmPlaying,
        bgmTrack: this._bgmTrackKey,
        engineLoopActive: this.engineLoopActive,
        driftLoopActive: this.driftLoopActive,
        crowdSfxCount: { ...this.crowdSfxCount },
        playCounts: { ...this.playCounts },
        lastPlayed: this.lastPlayed,
      };
    }
  }

  window.DRAW_KART_SFX = new DrawKartSFX();
})();
