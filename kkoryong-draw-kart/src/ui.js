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
  const barBounce = document.getElementById("bar-bounce");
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
  const btnRotateLobby = document.getElementById("btn-rotate-lobby");
  const btnRotateHud = document.getElementById("btn-rotate-hud");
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
      hudVehicleBadge.textContent = info.swapFxOn
        ? `🔄 ${info.shapeIcon} ${info.shapeName}`
        : `${info.shapeIcon} ${info.shapeName}`;
      hudVehicleBadge.classList.toggle("is-swapped", !!info.swapFxOn);
      hudSpeed.textContent = String(info.speedKmh);
      if (info.inWater) {
        hudOffroad.hidden = false;
        hudOffroad.textContent = "🏊 어푸어푸 수영 중!";
        hudOffroad.classList.add("is-water");
      } else {
        hudOffroad.hidden = !info.isOffroad;
        hudOffroad.textContent = "🌿 이탈 감속";
        hudOffroad.classList.remove("is-water");
      }
      hudShield.hidden = !info.shieldOn;
      if (hudComic) {
        if (info.swapFxOn) {
          hudComic.hidden = false;
          hudComic.textContent = "🔄 차 바꿔탐!";
        } else if (info.fallState === "falling") {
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
        SFX.unlock();
        engine.setSelectedRacer(btn.dataset.racer);
        renderRacerSelector();
        SFX.uiClick(1.08);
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
    if (btnMute) {
      btnMute.textContent = SFX.muted ? "🔇" : "🔊";
    }
  }
  if (envPills) {
    envPills.querySelectorAll(".env-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SFX.unlock();
        engine.setEnvironmentPreset(btn.dataset.env);
        syncHeaderToggles();
        SFX.uiClick(1.0);
      });
    });
  }
  if (gfxPills) {
    gfxPills.querySelectorAll(".gfx-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SFX.unlock();
        engine.setLowSpecMode(btn.dataset.gfx === "low");
        syncHeaderToggles();
        SFX.uiClick(0.95);
      });
    });
  }
  diffPills.querySelectorAll(".diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      SFX.unlock();
      engine.setDifficulty(btn.dataset.diff);
      syncHeaderToggles();
      SFX.uiClick(1.05);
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
    if (barBounce) barBounce.style.width = `${typeof sc.statBars.bounce === "number" ? sc.statBars.bounce : 20}%`;
    const qPct = Math.round((analysis.quality || 0.7) * 100);
    vcQuality.textContent = sc.perkLabel
      ? `${sc.perkLabel} · 완성도 ${qPct}%`
      : `🎨 탈것 완성도: ${qPct}% (${qPct >= 75 ? "훌륭한 균형 보너스!" : "자유롭게 더 그려도 좋아요!"})`;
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
    if (isRotatedLandscape()) {
      // 90° 시계방향 회전 상태: 로컬 +X = 화면 아래(+cy), 로컬 +Y = 화면 왼쪽(rect.right - cx)
      const u = (cy - rect.top) / Math.max(1, rect.height);
      const v = (rect.right - cx) / Math.max(1, rect.width);
      return {
        x: Math.max(0, Math.min(drawPad.width, u * drawPad.width)),
        y: Math.max(0, Math.min(drawPad.height, v * drawPad.height)),
      };
    }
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
      if (activeStroke.length % 5 === 1) SFX.drawStroke();
    }
  }
  function onPadUp() {
    if (!activeStroke) return;
    activeStroke = null;
    updateVehicleAnalysis(null);
    SFX.shapeReady();
  }

  drawPad.addEventListener("pointerdown", (ev) => {
    try { if (typeof drawPad.setPointerCapture === "function") drawPad.setPointerCapture(ev.pointerId); } catch (_err) {}
    onPadDown(ev);
  });
  window.addEventListener("pointermove", onPadMove);
  window.addEventListener("pointerup", onPadUp);
  window.addEventListener("pointercancel", onPadUp);

  btnClearDraw.addEventListener("click", () => {
    SFX.unlock();
    drawnStrokes = [];
    activePresetId = null;
    presetRow.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("is-active"));
    redrawPad();
    SFX.uiClick(0.85);
  });

  presetRow.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      SFX.unlock();
      applyPreset(btn.dataset.preset);
    });
  });

  btnStartRace.addEventListener("click", () => {
    SFX.unlock();
    SFX.uiClick(1.22);
    if (!drawnStrokes.length) applyPreset("wheel");
    engine.startRace();
  });
  btnRematch.addEventListener("click", () => {
    SFX.unlock();
    SFX.uiClick(1.15);
    engine.startRace();
  });
  btnNewDraw.addEventListener("click", () => {
    SFX.unlock();
    SFX.uiClick(0.95);
    engine.returnToDrawPad();
  });
  btnRedraw.addEventListener("click", () => {
    SFX.unlock();
    SFX.uiClick(0.95);
    engine.returnToDrawPad();
  });
  btnMute.addEventListener("click", () => {
    SFX.unlock();
    SFX.setMuted(!SFX.muted);
    btnMute.textContent = SFX.muted ? "🔇" : "🔊";
    engine._savePrefs();
    if (!SFX.muted) SFX.uiClick(1.1);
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

  // ===== 📱 아이폰 가로모드 · 세로잠금/인앱브라우저 90° 자동 회전 · visualViewport 동기화 =====
  let forcedLandscape = false;
  let userChosePortrait = false;

  function isIosDevice() {
    const ua = navigator.userAgent || "";
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function isInAppBrowser() {
    const ua = navigator.userAgent || "";
    if (/Zalo|KAKAOTALK|NAVER|Line\/|FBAN|FBAV|Instagram|Slack|MicroMessenger/i.test(ua)) return true;
    if (isIosDevice() && !/Safari\//i.test(ua)) return true;
    return false;
  }
  function isRotatedLandscape() {
    return document.documentElement.classList.contains("is-rotated-landscape");
  }
  function syncRotateUi() {
    const rotated = isRotatedLandscape();
    if (btnRotateLobby) {
      btnRotateLobby.textContent = rotated ? "📱 세로" : "🔄 가로";
      btnRotateLobby.classList.toggle("is-active", rotated);
    }
    if (btnRotateHud) {
      btnRotateHud.textContent = rotated ? "📱" : "🔄";
      btnRotateHud.classList.toggle("is-active", rotated);
    }
  }
  function syncViewportMetrics() {
    const vv = window.visualViewport;
    const rawW = Math.max(240, Math.round((vv && vv.width) || window.innerWidth || 390));
    const rawH = Math.max(200, Math.round((vv && vv.height) || window.innerHeight || 844));

    // 아이폰 Safari(세로잠금 포함) / Zalo·카톡·슬랙 인앱 브라우저에서 세로 진입 시 자동으로 90° 가로 와이드 전환!
    // 사용자가 아이폰을 실제로 가로로 눕혀 rawW > rawH가 되면 shouldRotate=false가 되어 이중 회전 0%!
    if (rawH > rawW && !forcedLandscape && !userChosePortrait && (isIosDevice() || isInAppBrowser())) {
      forcedLandscape = true;
    }

    const shouldRotate = forcedLandscape && rawH > rawW;
    const w = shouldRotate ? rawH : rawW;
    const h = shouldRotate ? rawW : rawH;
    const isCompactLandscape = w > h && h <= 500;

    document.documentElement.style.setProperty("--raw-w", `${rawW}px`);
    document.documentElement.style.setProperty("--raw-h", `${rawH}px`);
    document.documentElement.style.setProperty("--app-w", `${w}px`);
    document.documentElement.style.setProperty("--app-h", `${h}px`);
    document.documentElement.classList.toggle("is-rotated-landscape", shouldRotate);
    document.documentElement.classList.toggle("is-compact-landscape", isCompactLandscape);

    syncRotateUi();
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      try { window.scrollTo(0, 0); } catch (_err) {}
    }
    if (engine && engine.renderer3d) engine.renderer3d.resize();
  }
  function toggleRotateLandscape(forceVal) {
    const next = typeof forceVal === "boolean" ? forceVal : !forcedLandscape;
    forcedLandscape = next;
    userChosePortrait = !next;
    syncViewportMetrics();
    return isRotatedLandscape();
  }

  if (btnRotateLobby) {
    btnRotateLobby.addEventListener("click", () => {
      SFX.unlock();
      SFX.uiClick(1.0);
      toggleRotateLandscape();
    });
  }
  if (btnRotateHud) {
    btnRotateHud.addEventListener("click", () => {
      SFX.unlock();
      SFX.uiClick(1.0);
      toggleRotateLandscape();
    });
  }

  // 폰을 가로로 눕힐 때(세로 잠금 상태여도 기울기 센서로 가로모드 자동 복귀)
  if (typeof window.DeviceOrientationEvent !== "undefined") {
    window.addEventListener("deviceorientation", (ev) => {
      if (typeof ev.gamma !== "number") return;
      const rawW = window.innerWidth || 390;
      const rawH = window.innerHeight || 844;
      if (rawH > rawW && !forcedLandscape && Math.abs(ev.gamma) > 48) {
        toggleRotateLandscape(true);
      }
    }, { passive: true });
  }

  window.addEventListener("resize", syncViewportMetrics);
  window.addEventListener("orientationchange", () => {
    syncViewportMetrics();
    setTimeout(syncViewportMetrics, 140);
    setTimeout(syncViewportMetrics, 380);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncViewportMetrics);
    window.visualViewport.addEventListener("scroll", syncViewportMetrics);
  }
  // 초기 화면 크기·회전 상태 즉시 적용
  syncViewportMetrics();

  // 초기 화면 구성 (저장된 선택·난이도·환경·그래픽 품질 동기화)
  renderRacerSelector();
  syncHeaderToggles();
  applyPreset("wheel");

  // QA & 테스트 디버그 API 노출
  window.KKORYONG_DRAW_KART = {
    engine,
    applyPreset,
    syncViewportMetrics,
    toggleRotateLandscape,
    isRotatedLandscape,
    setEnvironment: (preset) => { engine.setEnvironmentPreset(preset); syncHeaderToggles(); },
    setLowSpecMode: (on) => { engine.setLowSpecMode(on); syncHeaderToggles(); },
    setGraphicsDetail: (level) => { engine.setGraphicsDetail(level); syncHeaderToggles(); },
    setLightingPreset: (preset) => engine.setLightingPreset(preset),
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
    setMuted: (on) => {
      SFX.setMuted(on);
      syncHeaderToggles();
      engine._savePrefs();
      return SFX.muted;
    },
    setMasterVolume: (vol) => SFX.setMasterVolume(vol),
    setCategoryVolume: (cat, vol) => SFX.setCategoryVolume(cat, vol),
    setBgmEnabled: (on) => SFX.setBgmEnabled(on),
    getAudioStats: () => SFX.getStats(),
    getState: () => engine.getState(),
  };
})();
