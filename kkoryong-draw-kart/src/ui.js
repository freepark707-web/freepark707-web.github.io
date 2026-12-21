(() => {
  "use strict";

  const CFG = window.DRAW_KART_CONFIG;
  const CLF = window.DRAW_CLASSIFIER;
  const SFX = window.DRAW_KART_SFX;

  const raceCanvas = document.getElementById("race-canvas");
  const minimapCanvas = document.getElementById("minimap-canvas");
  const drawLobby = document.getElementById("draw-lobby");
  const raceHud = document.getElementById("race-hud");
  const finishModal = document.getElementById("finish-modal");

  const racerGrid = document.getElementById("racer-grid");
  const envPills = document.getElementById("env-pills");
  const gfxPills = document.getElementById("gfx-pills");
  const diffPills = document.getElementById("diff-pills");
  const drawPad = document.getElementById("draw-pad");
  const dctx = drawPad.getContext("2d");
  const drawHint = document.getElementById("draw-hint");
  const btnClearDraw = document.getElementById("btn-clear-draw");
  const presetRow = document.getElementById("preset-row");
  const btnStartRace = document.getElementById("btn-start-race");

  const vcIcon = document.getElementById("vc-icon");
  const vcName = document.getElementById("vc-name");
  const vcBadge = document.getElementById("vc-badge");
  const vcDesc = document.getElementById("vc-desc");
  const barSpeed = document.getElementById("bar-speed");
  const barStab = document.getElementById("bar-stab");
  const barFunny = document.getElementById("bar-funny");
  const vcQuality = document.getElementById("vc-quality");

  const hudRank = document.getElementById("hud-rank");
  const hudRankTotal = document.getElementById("hud-rank-total");
  const hudLap = document.getElementById("hud-lap");
  const hudVehicleBadge = document.getElementById("hud-vehicle-badge");
  const hudSpeed = document.getElementById("hud-speed");
  const hudOffroad = document.getElementById("hud-offroad");
  const hudShield = document.getElementById("hud-shield");
  const hudComic = document.getElementById("hud-comic");
  const osmBadge = document.getElementById("osm-badge");
  const hudCountdown = document.getElementById("hud-countdown");
  const hudCallout = document.getElementById("hud-callout");

  const btnMute = document.getElementById("btn-mute");
  const btnRedraw = document.getElementById("btn-redraw");
  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");
  const btnDrift = document.getElementById("btn-drift");
  const driftGaugeTrack = document.getElementById("drift-gauge-track");
  const driftGaugeFill = document.getElementById("drift-gauge-fill");
  const btnItem = document.getElementById("btn-item");
  const itemIco = document.getElementById("item-ico");
  const itemLbl = document.getElementById("item-lbl");

  const finBadge = document.getElementById("fin-badge");
  const finTitle = document.getElementById("fin-title");
  const finList = document.getElementById("fin-list");
  const btnRematch = document.getElementById("btn-rematch");
  const btnNewDraw = document.getElementById("btn-new-draw");

  // 그림판 상태
  let drawnStrokes = [];
  let activeStroke = null;
  let activePresetId = "wheel";

  const engine = new window.DrawKartEngine(raceCanvas, minimapCanvas, {
    onHud(info) {
      if (info.mode === "lobby") {
        drawLobby.hidden = false;
        raceHud.hidden = true;
        finishModal.hidden = true;
        return;
      }
      drawLobby.hidden = true;
      raceHud.hidden = info.mode === "finished";

      hudRank.textContent = String(info.rank);
      hudRankTotal.textContent = `/ ${info.totalRacers}위`;
      hudLap.textContent = `LAP ${info.lap}/${info.totalLaps}`;
      hudVehicleBadge.textContent = `${info.shapeIcon} ${info.shapeName}`;
      hudSpeed.textContent = String(info.speedKmh);
      hudOffroad.hidden = !info.isOffroad;
      hudShield.hidden = !info.shieldOn;
      if (hudComic) {
        if (info.fallState === "falling") {
          hudComic.hidden = false;
          hudComic.textContent = "🤪 우당탕! 데굴!";
        } else if (info.fallState === "climbing") {
          hudComic.hidden = false;
          hudComic.textContent = "💪 다시 탑승 중!";
        } else if (info.isDizzy) {
          hudComic.hidden = false;
          hudComic.textContent = "💫 뱅글뱅글";
        } else {
          hudComic.hidden = true;
        }
      }
      if (osmBadge) {
        osmBadge.hidden = !info.showOsmBadge;
        if (info.osmAttribution) osmBadge.textContent = info.osmAttribution;
      }

      if (info.mode === "countdown" && info.countdown > 0) {
        hudCountdown.hidden = false;
        hudCountdown.textContent = String(info.countdown);
      } else {
        hudCountdown.hidden = true;
      }

      if (info.callout) {
        hudCallout.hidden = false;
        hudCallout.textContent = info.callout;
      } else {
        hudCallout.hidden = true;
      }

      driftGaugeTrack.hidden = !info.drifting;
      if (info.drifting) {
        driftGaugeFill.style.width = `${Math.round(info.driftGauge * 100)}%`;
      }

      if (info.heldItem) {
        btnItem.classList.add("has-item");
        itemIco.textContent = info.itemRolling ? "🎲" : info.heldItem.icon;
        itemLbl.textContent = info.itemRolling ? "뽑는 중" : info.heldItem.name;
      } else {
        btnItem.classList.remove("has-item");
        itemIco.textContent = "🎁";
        itemLbl.textContent = "아이템";
      }
    },
    onFinish(results) {
      raceHud.hidden = true;
      finishModal.hidden = false;
      const pl = results.find((r) => r.isPlayer) || results[0];
      finBadge.textContent = pl.rank === 1 ? "🏆 1등 대우승!!" : pl.rank === 2 ? "🥈 멋진 2등!" : `🎉 ${pl.rank}등 완주!`;
      finTitle.textContent = `${pl.shapeIcon} ${pl.shapeName} 탈것으로 ${pl.finishTime.toFixed(1)}초 완주!`;
      finList.innerHTML = results.map((r) => `
        <div class="fin-row${r.isPlayer ? " is-player" : ""}">
          <div class="fin-row-left">
            <b>${r.rank}위</b>
            <img src="${r.imagePath}" alt="${r.name}" />
            <span>${r.name} ${r.isPlayer ? "(나)" : ""} · ${r.shapeIcon} ${r.shapeName}</span>
          </div>
          <span>${r.finishTime.toFixed(1)}s · 🤪${r.tumbleCount}</span>
        </div>
      `).join("");
    },
  });

  // 1) 꼬룡이 4형제 선택 UI
  function renderRacerSelector() {
    racerGrid.innerHTML = CFG.racers.map((r) => `
      <button type="button" class="racer-btn${r.id === engine.selectedRacerId ? " is-selected" : ""}" data-racer="${r.id}">
        <img src="${r.imagePath}" alt="${r.name}" />
        <span>${r.icon} ${r.name}</span>
      </button>
    `).join("");
    racerGrid.querySelectorAll(".racer-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        engine.setSelectedRacer(btn.dataset.racer);
        renderRacerSelector();
        SFX.drawStroke();
      });
    });
  }

  // 2) 배경 환경 · 그래픽 품질(저사양 토글) · 난이도 선택
  function syncHeaderToggles() {
    if (envPills) {
      const curEnv = (CFG.environment && CFG.environment.preset) || "hanoi_hoan_kiem";
      envPills.querySelectorAll(".env-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.env === curEnv));
    }
    if (gfxPills) {
      const curGfx = (CFG.graphics && CFG.graphics.lowSpecMode) ? "low" : "high";
      gfxPills.querySelectorAll(".gfx-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.gfx === curGfx));
    }
    if (diffPills) {
      diffPills.querySelectorAll(".diff-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.diff === engine.aiDifficulty));
    }
  }
  if (envPills) {
    envPills.querySelectorAll(".env-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        engine.setEnvironmentPreset(btn.dataset.env);
        syncHeaderToggles();
        SFX.drawStroke();
      });
    });
  }
  if (gfxPills) {
    gfxPills.querySelectorAll(".gfx-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        engine.setLowSpecMode(btn.dataset.gfx === "low");
        syncHeaderToggles();
        SFX.drawStroke();
      });
    });
  }
  diffPills.querySelectorAll(".diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      engine.setDifficulty(btn.dataset.diff);
      syncHeaderToggles();
      SFX.drawStroke();
    });
  });

  // 3) 그림판 렌더링 & 실시간 모양 분석
  function redrawPad() {
    const w = drawPad.width;
    const h = drawPad.height;
    dctx.clearRect(0, 0, w, h);

    // 연한 모눈 가이드 + 중앙 축 점
    dctx.strokeStyle = "#e2e8f0";
    dctx.lineWidth = 1;
    for (let x = 24; x < w; x += 24) {
      dctx.beginPath(); dctx.moveTo(x, 0); dctx.lineTo(x, h); dctx.stroke();
    }
    for (let y = 24; y < h; y += 24) {
      dctx.beginPath(); dctx.moveTo(0, y); dctx.lineTo(w, y); dctx.stroke();
    }
    dctx.fillStyle = "rgba(14, 165, 233, 0.25)";
    dctx.beginPath(); dctx.arc(w * 0.5, h * 0.5, 6, 0, Math.PI * 2); dctx.fill();

    const curShape = (CFG.shapes && CFG.shapes[engine.playerDrawing.shapeId]) || CFG.shapes.wheel;
    dctx.strokeStyle = curShape.color || "#0ea5e9";
    dctx.lineWidth = 7;
    dctx.lineCap = "round";
    dctx.lineJoin = "round";

    for (const s of drawnStrokes) {
      if (s.length < 2) continue;
      dctx.beginPath();
      dctx.moveTo(s[0].x, s[0].y);
      for (let i = 1; i < s.length; i += 1) dctx.lineTo(s[i].x, s[i].y);
      dctx.stroke();
    }
    drawHint.hidden = drawnStrokes.length > 0;
  }

  function updateVehicleAnalysis(forcedShapeId = null) {
    const analysis = CLF.classifyStrokes(drawnStrokes, forcedShapeId);
    engine.setPlayerDrawing(analysis);
    const sc = (CFG.shapes && CFG.shapes[analysis.shapeId]) || CFG.shapes.wheel;
    vcIcon.textContent = sc.icon;
    vcName.textContent = sc.name;
    vcBadge.textContent = sc.badge;
    vcDesc.textContent = sc.desc;
    barSpeed.style.width = `${sc.statBars.speed}%`;
    barStab.style.width = `${sc.statBars.stability}%`;
    barFunny.style.width = `${sc.statBars.funny}%`;
    const qPct = Math.round((analysis.quality || 0.7) * 100);
    vcQuality.textContent = `🎨 탈것 완성도: ${qPct}% (${qPct >= 75 ? "훌륭한 균형 보너스!" : "자유롭게 더 그려도 좋아요!"})`;
    redrawPad();
  }

  function applyPreset(shapeId) {
    activePresetId = shapeId;
    const preset = CLF.getPresetDrawing(shapeId);
    drawnStrokes = preset.strokes.map((s) => s.map((p) => ({ ...p })));
    presetRow.querySelectorAll(".preset-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.preset === shapeId));
    updateVehicleAnalysis(shapeId);
    SFX.shapeReady();
  }

  function getPadPos(ev) {
    const rect = drawPad.getBoundingClientRect();
    const cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
    return {
      x: ((cx - rect.left) / Math.max(1, rect.width)) * drawPad.width,
      y: ((cy - rect.top) / Math.max(1, rect.height)) * drawPad.height,
    };
  }

  function onPadDown(ev) {
    ev.preventDefault();
    SFX.unlock();
    if (activePresetId) {
      // 프리셋 상태에서 새로 그리기 시작하면 깔끔히 비우고 자유 드로잉 시작!
      drawnStrokes = [];
      activePresetId = null;
      presetRow.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("is-active"));
    }
    const pt = getPadPos(ev);
    activeStroke = [pt];
    drawnStrokes.push(activeStroke);
    redrawPad();
  }
  function onPadMove(ev) {
    if (!activeStroke) return;
    ev.preventDefault();
    const pt = getPadPos(ev);
    const prev = activeStroke[activeStroke.length - 1];
    if (Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 3) {
      activeStroke.push(pt);
      redrawPad();
    }
  }
  function onPadUp() {
    if (!activeStroke) return;
    activeStroke = null;
    updateVehicleAnalysis(null);
    SFX.shapeReady();
  }

  drawPad.addEventListener("pointerdown", onPadDown);
  window.addEventListener("pointermove", onPadMove);
  window.addEventListener("pointerup", onPadUp);

  btnClearDraw.addEventListener("click", () => {
    drawnStrokes = [];
    activePresetId = null;
    presetRow.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("is-active"));
    redrawPad();
    SFX.drawStroke();
  });

  presetRow.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });

  btnStartRace.addEventListener("click", () => {
    if (!drawnStrokes.length) applyPreset("wheel");
    engine.startRace();
  });
  btnRematch.addEventListener("click", () => engine.startRace());
  btnNewDraw.addEventListener("click", () => engine.returnToDrawPad());
  btnRedraw.addEventListener("click", () => engine.returnToDrawPad());
  btnMute.addEventListener("click", () => {
    SFX.muted = !SFX.muted;
    btnMute.textContent = SFX.muted ? "🔇" : "🔊";
  });

  // 4) 터치/마우스 조작 버튼 바인딩 (setPointerCapture + 멀티터치 독립 pointerId로 손가락 미세 이탈 시에도 조향 유지!)
  function bindHold(el, key) {
    let activePointerId = null;
    const setVal = (on) => {
      engine.input[key] = on;
      el.classList.toggle("is-pressed", on);
    };
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      SFX.unlock();
      activePointerId = e.pointerId;
      try { if (typeof el.setPointerCapture === "function") el.setPointerCapture(e.pointerId); } catch (_err) {}
      setVal(true);
    });
    const endHold = (e) => {
      if (activePointerId !== null && e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      activePointerId = null;
      setVal(false);
    };
    el.addEventListener("pointerup", endHold);
    el.addEventListener("pointercancel", endHold);
    el.addEventListener("lostpointercapture", endHold);
  }
  bindHold(btnLeft, "left");
  bindHold(btnRight, "right");
  bindHold(btnDrift, "drift");
  btnItem.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    SFX.unlock();
    engine.usePlayerItem();
  });

  // 키보드 조작 (←/→ 또는 A/D 조향, Shift 선택 드리프트, Space/E 아이템)
  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") engine.input.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") engine.input.right = true;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") engine.input.drift = true;
    if (e.code === "Space" || e.code === "KeyE") {
      if (engine.mode === "racing") { e.preventDefault(); engine.usePlayerItem(); }
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") engine.input.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") engine.input.right = false;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") engine.input.drift = false;
  });

  window.addEventListener("resize", () => engine.renderer3d.resize());

  // 초기 화면 구성 (저장된 선택·난이도·환경·그래픽 품질 동기화)
  renderRacerSelector();
  syncHeaderToggles();
  applyPreset("wheel");

  // QA & 테스트 디버그 API 노출
  window.KKORYONG_DRAW_KART = {
    engine,
    applyPreset,
    setEnvironment: (preset) => { engine.setEnvironmentPreset(preset); syncHeaderToggles(); },
    setLowSpecMode: (on) => { engine.setLowSpecMode(on); syncHeaderToggles(); },
    setGraphicsDetail: (level) => { engine.setGraphicsDetail(level); syncHeaderToggles(); },
    setLightingPreset: (preset) => engine.setLightingPreset(preset),
    setPostFx: (patch = {}) => {
      if (!window.DRAW_KART_CONFIG.graphics.postfx) window.DRAW_KART_CONFIG.graphics.postfx = {};
      Object.assign(window.DRAW_KART_CONFIG.graphics.postfx, patch);
      if (engine.renderer3d) engine.renderer3d.applyGraphicsSettings(false);
    },
    setPaletteTone: (tone) => {
      if (!window.DRAW_KART_CONFIG.graphics.palette) window.DRAW_KART_CONFIG.graphics.palette = {};
      window.DRAW_KART_CONFIG.graphics.palette.tone = tone || "warm_sunlit";
      if (engine.renderer3d) engine.renderer3d.applyGraphicsSettings(false);
    },
    getPostFxStatus: () => (engine.renderer3d && engine.renderer3d.postfx ? engine.renderer3d.postfx.getActiveFlags() : { active: false }),
    setDifficulty: (diff) => { engine.setDifficulty(diff); syncHeaderToggles(); },
    setSteer: (dir) => {
      engine.input.left = dir === "left";
      engine.input.right = dir === "right";
    },
    setDrift: (on) => { engine.input.drift = !!on; },
    triggerFall: (msg) => engine.triggerRagdollFall(engine.player, msg || "어어어~ 우당탕! 💫", true),
    drawStrokes(strokes) {
      activePresetId = null;
      presetRow.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("is-active"));
      drawnStrokes = strokes;
      updateVehicleAnalysis(null);
      return engine.playerDrawing;
    },
    startRace: () => engine.startRace(),
    useItem: () => engine.usePlayerItem(),
    getState: () => engine.getState(),
  };
})();
