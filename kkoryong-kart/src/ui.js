(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "--";
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${rem < 10 ? "0" : ""}${rem.toFixed(1)}`;
  }

  function rankSuffix(r) {
    if (r === 1) return "1st";
    if (r === 2) return "2nd";
    if (r === 3) return "3rd";
    return `${r}th`;
  }

  function loadPrefs(cfg) {
    try {
      const raw = localStorage.getItem(cfg.storageKey);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {};
  }

  function savePrefs(cfg, data) {
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify(data));
    } catch (_) {}
  }

  function boot() {
    const cfg = window.KART_CONFIG;
    if (!cfg) return;

    const track = new window.KartTrack(cfg.track);
    const sfx = new window.KartSFX();
    const engine = new window.KartEngine(cfg, track, sfx);
    const renderer = new window.KartRenderer3D($("kart-3d-canvas"), track, cfg);

    // Apply config-driven button sizes & positions (KART_CONFIG.controls.layout)
    function applyControlLayout() {
      const lay = cfg.controls && cfg.controls.layout;
      if (!lay) return;
      const rootStyle = document.documentElement.style;
      if (lay.steerBtnSizePx) rootStyle.setProperty("--steer-btn-size", `${lay.steerBtnSizePx}px`);
      if (lay.accelBtnSizePx) rootStyle.setProperty("--accel-btn-size", `${lay.accelBtnSizePx}px`);
      if (lay.driftBtnSizePx) rootStyle.setProperty("--drift-btn-size", `${lay.driftBtnSizePx}px`);
      if (lay.itemBtnSizePx) rootStyle.setProperty("--item-btn-size", `${lay.itemBtnSizePx}px`);
      if (lay.buttonGapPx) rootStyle.setProperty("--btn-gap", `${lay.buttonGapPx}px`);
      if (lay.bottomOffsetPx) rootStyle.setProperty("--btn-bottom", `${lay.bottomOffsetPx}px`);
      if (lay.sideOffsetPx) rootStyle.setProperty("--btn-side", `${lay.sideOffsetPx}px`);
    }
    applyControlLayout();

    // Load saved preferences (racerId, aiDifficulty, autoAccel)
    const prefs = loadPrefs(cfg);
    if (prefs.racerId && cfg.racers.some((r) => r.id === prefs.racerId)) {
      engine.selectedRacerId = prefs.racerId;
    }
    if (prefs.aiDifficulty && cfg.race.aiDifficulties[prefs.aiDifficulty]) {
      engine.aiDifficulty = prefs.aiDifficulty;
    }
    if (typeof prefs.autoAccel === "boolean") {
      engine.setAutoAccel(prefs.autoAccel);
    }
    if (prefs.assistMode && cfg.assist && cfg.assist.modes && cfg.assist.modes[prefs.assistMode]) {
      engine.setAssistMode(prefs.assistMode);
    }

    function persistPrefs() {
      savePrefs(cfg, {
        racerId: engine.selectedRacerId,
        aiDifficulty: engine.aiDifficulty,
        autoAccel: engine.autoAccel,
        assistMode: engine.assistMode,
      });
    }

    function syncAssistUI() {
      const aCfg = engine.getAssistCfg();
      const hudBtn = $("btn-hud-assist");
      if (hudBtn) {
        hudBtn.textContent = aCfg.shortLabel || "🛡️쉬움";
        hudBtn.classList.toggle("is-pro", engine.assistMode === "pro");
      }
      const descEl = $("lobby-assist-desc");
      if (descEl) descEl.textContent = aCfg.desc || "";
    }

    function syncAutoAccelUI() {
      const isAuto = !!engine.autoAccel;
      const lobBtn = $("btn-toggle-auto-accel");
      if (lobBtn) {
        lobBtn.textContent = isAuto ? "⚡ 자동가속 ON (쉬움)" : "🦶 수동 액셀 (꾹!)";
        lobBtn.classList.toggle("is-on", isAuto);
        lobBtn.classList.toggle("is-off", !isAuto);
      }
      const hudBtn = $("btn-hud-auto-accel");
      if (hudBtn) {
        hudBtn.textContent = isAuto ? "⚡자동" : "🦶수동";
        hudBtn.classList.toggle("is-manual", !isAuto);
      }
      const accelBtn = $("btn-accel");
      const accelTxt = $("btn-accel-txt");
      if (accelBtn) accelBtn.classList.toggle("is-auto", isAuto);
      if (accelTxt) accelTxt.textContent = isAuto ? "액셀 (자동)" : "액셀 꾹!";
    }

    // ===== Lobby Rendering =====
    function renderLobby() {
      $("lobby-track-sub").textContent = `${cfg.track.subtitle} · ${cfg.race.laps}바퀴`;
      $("lobby-osm-credit").textContent = cfg.track.osmAttribution;
      syncAutoAccelUI();
      syncAssistUI();

      // Assist mode buttons (쉬움 / 일반 / 고수)
      const assistWrap = $("lobby-assist-btns");
      if (assistWrap && cfg.assist && cfg.assist.modes) {
        assistWrap.innerHTML = "";
        for (const [key, def] of Object.entries(cfg.assist.modes)) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "diff-btn" + (engine.assistMode === key ? " is-active" : "");
          btn.textContent = def.label;
          btn.dataset.assist = key;
          btn.addEventListener("click", () => {
            sfx.unlock();
            engine.setAssistMode(key);
            persistPrefs();
            renderLobby();
          });
          assistWrap.appendChild(btn);
        }
      }

      // Difficulty buttons
      const diffWrap = $("lobby-diff-btns");
      diffWrap.innerHTML = "";
      for (const [key, def] of Object.entries(cfg.race.aiDifficulties)) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "diff-btn" + (engine.aiDifficulty === key ? " is-active" : "");
        btn.textContent = def.label;
        btn.dataset.diff = key;
        btn.addEventListener("click", () => {
          sfx.unlock();
          engine.aiDifficulty = key;
          persistPrefs();
          renderLobby();
        });
        diffWrap.appendChild(btn);
      }

      // Racer cards (4 Kkoryong brothers reusing survival PNG assets!)
      const grid = $("racer-grid");
      grid.innerHTML = "";
      for (const rc of cfg.racers) {
        const pInfo = engine.getPassiveForRacer(rc);
        const rawP = pInfo.rawPassive;
        const isActivePassive = !!(rawP && rawP.enabled);

        const card = document.createElement("button");
        card.type = "button";
        card.className = "racer-card" + (engine.selectedRacerId === rc.id ? " is-selected" : "");
        card.dataset.racerId = rc.id;
        card.innerHTML = `
          <img class="racer-avatar" src="${rc.imagePath}" alt="${rc.name}" />
          <div class="racer-name">${rc.icon} ${rc.name}</div>
          <div class="racer-passive ${isActivePassive ? "" : "is-standby"}">
            ${rawP ? `${rawP.icon} ${rawP.name}` : "밸런스형"}${isActivePassive ? "" : " (대기)"}
          </div>
          <div class="racer-desc">${rc.tagline}</div>
        `;
        card.addEventListener("click", () => {
          sfx.unlock();
          engine.selectedRacerId = rc.id;
          persistPrefs();
          renderLobby();
        });
        grid.appendChild(card);
      }

      // Item Pool preview (reads dynamically from KART_CONFIG.items!)
      const preview = $("lobby-items-preview");
      preview.innerHTML = "";
      const activeItems = engine.getEnabledItems();
      const queuedCount = Math.max(0, (cfg.items || []).length - activeItems.length);
      for (const it of activeItems) {
        const chip = document.createElement("span");
        chip.className = "preview-chip";
        chip.textContent = `${it.icon} ${it.name}`;
        preview.appendChild(chip);
      }
      if (queuedCount > 0) {
        const qChip = document.createElement("span");
        qChip.className = "preview-chip is-queued";
        qChip.textContent = `+${queuedCount}종 데이터 대기 (config on/off)`;
        preview.appendChild(qChip);
      }
    }

    // ===== Minimap Rendering (Hoàn Kiếm Lake + Road Loop + Racers) =====
    const miniCanvas = $("minimap-canvas");
    const miniCtx = miniCanvas ? miniCanvas.getContext("2d") : null;

    function renderMinimap(snap) {
      if (!miniCtx || !miniCanvas) return;
      const w = miniCanvas.width;
      const h = miniCanvas.height;
      miniCtx.clearRect(0, 0, w, h);

      const b = track.bounds;
      const pad = 16;
      const sx = (w - pad * 2) / Math.max(1, b.width);
      const sz = (h - pad * 2) / Math.max(1, b.height);
      const sc = Math.min(sx, sz);
      const ox = (w - b.width * sc) * 0.5 - b.minX * sc;
      const oz = (h - b.height * sc) * 0.5 - b.minZ * sc;

      const toX = (x) => x * sc + ox;
      const toY = (z) => z * sc + oz;

      // Lake polygon
      if (track.lakePoly.length >= 3) {
        miniCtx.beginPath();
        track.lakePoly.forEach((pt, idx) => {
          if (idx === 0) miniCtx.moveTo(toX(pt.x), toY(pt.z));
          else miniCtx.lineTo(toX(pt.x), toY(pt.z));
        });
        miniCtx.closePath();
        miniCtx.fillStyle = "rgba(16, 185, 129, 0.55)";
        miniCtx.fill();
      }

      // Track loop
      miniCtx.beginPath();
      track.points.forEach((pt, idx) => {
        if (idx === 0) miniCtx.moveTo(toX(pt.x), toY(pt.z));
        else miniCtx.lineTo(toX(pt.x), toY(pt.z));
      });
      miniCtx.closePath();
      miniCtx.strokeStyle = "#cbd5e1";
      miniCtx.lineWidth = 5;
      miniCtx.stroke();

      // Start/Finish marker
      const sp = track.points[0];
      miniCtx.fillStyle = "#fde047";
      miniCtx.fillRect(toX(sp.x) - 4, toY(sp.z) - 2, 8, 4);

      // Racer dots (draw AI first, player on top)
      const list = snap.standings || [];
      for (const r of list) {
        if (r.isPlayer) continue;
        miniCtx.beginPath();
        miniCtx.arc(toX(r.x), toY(r.z), 4, 0, Math.PI * 2);
        miniCtx.fillStyle = r.kartColor || "#94a3b8";
        miniCtx.fill();
        miniCtx.strokeStyle = "#0f172a";
        miniCtx.lineWidth = 1.5;
        miniCtx.stroke();
      }
      const pl = list.find((r) => r.isPlayer);
      if (pl) {
        miniCtx.beginPath();
        miniCtx.arc(toX(pl.x), toY(pl.z), 5.8, 0, Math.PI * 2);
        miniCtx.fillStyle = "#fde047";
        miniCtx.fill();
        miniCtx.strokeStyle = "#dc2626";
        miniCtx.lineWidth = 2;
        miniCtx.stroke();
      }
    }

    // ===== In-Race HUD Rendering =====
    let uiClock = 0;

    function renderHud(snap, dt) {
      uiClock += dt || 0.016;
      const p = snap.player;
      if (!p) return;

      const enabledItems = engine.getEnabledItems();
      const rollIcons = enabledItems.length > 0 ? enabledItems.map((it) => it.icon) : ["🚀", "🍉", "🌵", "🫧", "🟤", "🔥"];

      $("hud-rank").textContent = rankSuffix(p.rank);
      $("hud-rank-total").textContent = `/ ${p.totalRacers}`;
      $("hud-lap").textContent = `${p.lap} / ${snap.totalLaps}`;
      $("hud-time").textContent = fmtTime(snap.raceTime);
      $("hud-street").textContent = `📍 ${p.streetName}`;
      $("hud-speed").textContent = String(p.speedKmh);

      // Countdown banner
      const cdEl = $("countdown-banner");
      if (snap.phase === "countdown") {
        cdEl.hidden = false;
        cdEl.textContent = String(Math.max(1, snap.countdown));
      } else {
        cdEl.hidden = true;
      }

      // Drift gauge
      const fill = $("hud-drift-fill");
      const lvTag = $("hud-drift-lv");
      if (p.boostTimer > 0) {
        fill.style.width = "100%";
        lvTag.textContent = "🔥 BOOST!!";
      } else {
        fill.style.width = `${Math.round(p.driftGauge * 100)}%`;
        lvTag.textContent = p.driftLevel > 0 ? `LV.${p.driftLevel} 떼면 발사!` : (p.isDrifting ? "충전 중..." : "");
      }

      // Item slots (1 or 2 slots dynamically!)
      const slotsEl = $("hud-item-slots");
      const maxSlots = p.maxItemSlots || 1;
      const isRolling = p.itemRollTimer > 0;
      let html = "";
      for (let i = 0; i < maxSlots; i++) {
        const it = p.itemSlots[i];
        if (it) {
          html += `<div class="item-slot"><span class="slot-ico">${it.icon}</span><span class="slot-name">${it.name}</span></div>`;
        } else if (isRolling && i === p.itemSlots.length) {
          const ico = rollIcons[Math.floor(uiClock * 16) % rollIcons.length];
          html += `<div class="item-slot is-rolling"><span class="slot-ico">${ico}</span><span class="slot-name">추첨 중!</span></div>`;
        } else {
          html += `<div class="item-slot is-empty"><span class="slot-ico">❔</span><span class="slot-name">비어있음</span></div>`;
        }
      }
      slotsEl.innerHTML = html;

      // Update touch Item button icon/label
      const btnItem = $("btn-item-use");
      const activeIt = p.itemSlots[0];
      if (activeIt) {
        btnItem.classList.remove("is-empty");
        btnItem.classList.add("is-ready");
        $("btn-item-ico").textContent = activeIt.icon;
        $("btn-item-txt").textContent = activeIt.name;
      } else {
        btnItem.classList.add("is-empty");
        btnItem.classList.remove("is-ready");
        $("btn-item-ico").textContent = "🎁";
        $("btn-item-txt").textContent = "아이템 (E)";
      }

      // Status chips (Shield / Cloud / Slow / Fog / Reverse / Auto-Drift)
      const chips = [];
      if (p.autoDrifting) chips.push("🛡️ 오토 드리프트!");
      if (p.shieldCharges > 0 && p.shieldTimer > 0) chips.push(`🫧 쉴드 ${p.shieldTimer.toFixed(1)}s`);
      if (p.cloudTimer > 0) chips.push(`⛈️ 먹구름 ${p.cloudTimer.toFixed(1)}s`);
      else if (p.slowTimer > 0) chips.push(`🟤 감속 ${p.slowTimer.toFixed(1)}s`);
      if (p.fogTimer > 0) chips.push(`🦑 먹물 ${p.fogTimer.toFixed(1)}s`);
      if (p.reverseTimer > 0) chips.push(`😵 조작반전 ${p.reverseTimer.toFixed(1)}s`);
      $("hud-status-chips").innerHTML = chips.map((c) => `<span class="status-chip">${c}</span>`).join("");

      // Ink fog overlay
      $("ink-fog-overlay").hidden = !(p.fogTimer > 0);

      // Toasts
      $("hud-toasts").innerHTML = (snap.toasts || [])
        .map((t) => `<div class="toast-pill" style="border-color:${t.color}">${t.text}</div>`)
        .join("");

      renderMinimap(snap);
    }

    // ===== Finish Modal =====
    function showFinishModal(snap) {
      const p = snap.player;
      const titles = {
        1: "🏆 1등 우승!! 호안끼엠 챔피언!",
        2: "🥈 2등 준우승!! 아깝다!",
        3: "🥉 3등 완주!! 한 판 더!",
        4: "🏁 4등 완주! 드리프트로 역전하자!",
      };
      $("fin-title").textContent = titles[p.rank] || `${p.rank}등 완주!`;
      $("fin-time").textContent = fmtTime(p.finishTime || snap.raceTime);
      $("fin-best-lap").textContent = fmtTime(p.bestLapSec);
      $("fin-drifts").textContent = `${p.driftBoostCount}회`;
      $("fin-hits").textContent = `${p.hitsLanded}회`;

      $("fin-standings").innerHTML = snap.standings.map((r) => `
        <div class="fin-row ${r.isPlayer ? "is-player" : ""}">
          <div class="fin-row-left">
            <span class="fin-rank">${rankSuffix(r.rank)}</span>
            <img src="${r.imagePath}" alt="${r.name}" />
            <b>${r.icon} ${r.name}${r.isPlayer ? " (나)" : ""}</b>
          </div>
          <span>${fmtTime(r.finishTime)}</span>
        </div>
      `).join("");

      $("finish-modal").hidden = false;
    }

    engine.onFinish = showFinishModal;

    function startRaceFlow() {
      sfx.unlock();
      $("lobby-screen").hidden = true;
      $("finish-modal").hidden = true;
      $("race-hud").hidden = false;
      engine.startRace(engine.selectedRacerId, engine.aiDifficulty);
      renderer.resize();
    }

    function returnToLobby() {
      engine.phase = "lobby";
      sfx.stopEngine();
      $("finish-modal").hidden = true;
      $("race-hud").hidden = true;
      $("lobby-screen").hidden = false;
      renderLobby();
    }

    // ===== Input Handling (Keyboard + Multi-Touch: Left=Steer, Right=Accel+Drift+Item) =====
    const keys = { left: false, right: false, accel: false, drift: false, brake: false };
    const touchState = { left: false, right: false, accel: false, drift: false };

    function syncInput() {
      const left = keys.left || touchState.left;
      const right = keys.right || touchState.right;
      engine.input.steer = (right ? 1 : 0) - (left ? 1 : 0);
      engine.input.accel = keys.accel || touchState.accel;
      engine.input.drift = keys.drift || touchState.drift;
      engine.input.brake = keys.brake;
      $("btn-steer-left").classList.toggle("is-pressed", left);
      $("btn-steer-right").classList.toggle("is-pressed", right);
      $("btn-accel").classList.toggle("is-pressed", engine.input.accel);
      $("btn-drift").classList.toggle("is-pressed", engine.input.drift);
    }

    window.addEventListener("keydown", (e) => {
      if (e.repeat && (e.code === "KeyE" || e.code === "KeyF" || e.code === "KeyX")) return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") { keys.left = true; syncInput(); }
      if (e.code === "ArrowRight" || e.code === "KeyD") { keys.right = true; syncInput(); }
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        keys.accel = true;
        syncInput();
        if (engine.phase === "racing") e.preventDefault();
      }
      if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
        keys.drift = true;
        syncInput();
        if (engine.phase === "racing") e.preventDefault();
      }
      if (e.code === "ArrowDown" || e.code === "KeyS") { keys.brake = true; syncInput(); }
      if (e.code === "KeyE" || e.code === "KeyF" || e.code === "KeyX") {
        if (engine.phase === "racing") {
          engine.input.useItemPressed = true;
          e.preventDefault();
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") { keys.left = false; syncInput(); }
      if (e.code === "ArrowRight" || e.code === "KeyD") { keys.right = false; syncInput(); }
      if (e.code === "ArrowUp" || e.code === "KeyW") { keys.accel = false; syncInput(); }
      if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") { keys.drift = false; syncInput(); }
      if (e.code === "ArrowDown" || e.code === "KeyS") { keys.brake = false; syncInput(); }
    });

    function bindHoldBtn(el, onChange) {
      if (!el) return;
      const down = (e) => { e.preventDefault(); sfx.unlock(); onChange(true); };
      const up = (e) => { e.preventDefault(); onChange(false); };
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("pointerleave", up);
    }

    bindHoldBtn($("btn-steer-left"), (v) => { touchState.left = v; syncInput(); });
    bindHoldBtn($("btn-steer-right"), (v) => { touchState.right = v; syncInput(); });
    bindHoldBtn($("btn-accel"), (v) => { touchState.accel = v; syncInput(); });
    bindHoldBtn($("btn-drift"), (v) => { touchState.drift = v; syncInput(); });

    $("btn-item-use").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      sfx.unlock();
      if (engine.phase === "racing") engine.input.useItemPressed = true;
    });

    function toggleAutoAccel() {
      sfx.unlock();
      engine.setAutoAccel(!engine.autoAccel);
      persistPrefs();
      syncAutoAccelUI();
    }

    function cycleAssistMode() {
      sfx.unlock();
      const order = ["easy", "normal", "pro"];
      const next = order[(order.indexOf(engine.assistMode) + 1) % order.length];
      engine.setAssistMode(next);
      persistPrefs();
      syncAssistUI();
    }

    $("btn-toggle-auto-accel").addEventListener("click", toggleAutoAccel);
    $("btn-hud-auto-accel").addEventListener("click", toggleAutoAccel);
    $("btn-hud-assist").addEventListener("click", cycleAssistMode);

    $("btn-start-race").addEventListener("click", startRaceFlow);
    $("btn-retry-race").addEventListener("click", startRaceFlow);
    $("btn-fin-lobby").addEventListener("click", returnToLobby);
    $("btn-back-lobby").addEventListener("click", returnToLobby);
    $("btn-mute").addEventListener("click", () => {
      sfx.setMuted(!sfx.muted);
      $("btn-mute").textContent = sfx.muted ? "🔇" : "🔊";
    });

    window.addEventListener("resize", () => renderer.resize());

    // ===== Main Loop =====
    let lastTs = performance.now();
    function frame(ts) {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      engine.update(dt);
      renderer.render(engine, dt);
      if (engine.phase !== "lobby") {
        renderHud(engine.getSnapshot(), dt);
      }
      requestAnimationFrame(frame);
    }

    renderLobby();
    renderer.resize();
    requestAnimationFrame(frame);

    // Expose public API for testing & tuning
    window.KKORYONG_KART = {
      config: cfg,
      track,
      engine,
      renderer,
      sfx,
      startRace: startRaceFlow,
      returnToLobby,
      renderLobby,
      setAutoAccel: (v) => { engine.setAutoAccel(v); persistPrefs(); syncAutoAccelUI(); },
      setAssistMode: (m) => { engine.setAssistMode(m); persistPrefs(); syncAssistUI(); },
      applyControlLayout,
      giveItem: (itemId) => engine.giveItem(engine.getPlayerKart(), itemId),
      useItem: () => engine.usePlayerItem(),
      getSnapshot: () => engine.getSnapshot(),
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
