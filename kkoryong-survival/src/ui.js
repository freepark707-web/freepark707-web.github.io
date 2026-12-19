(() => {
  "use strict";

  const CFG = window.SURV_CONFIG;
  const STORAGE = window.SURV_STORAGE;
  const SFX = window.SURV_SFX;

  const surv3dCanvas = document.getElementById("surv-3d-canvas");
  const survCanvas = document.getElementById("surv-canvas");
  const radarCanvas = document.getElementById("radar-canvas");
  const hudLayer = document.getElementById("hud-layer");
  const hudHeroImg = document.getElementById("hud-hero-img");
  const hudLvBadge = document.getElementById("hud-lv-badge");
  const hudHpFill = document.getElementById("hud-hp-fill");
  const hudHpTxt = document.getElementById("hud-hp-txt");
  const hudEnFill = document.getElementById("hud-en-fill");
  const hudWave = document.getElementById("hud-wave");
  const hudTime = document.getElementById("hud-time");
  const hudKills = document.getElementById("hud-kills");
  const hudGold = document.getElementById("hud-gold");
  const skillSlots = document.getElementById("skill-slots");
  const hudExpFill = document.getElementById("hud-exp-fill");
  const hudExpTxt = document.getElementById("hud-exp-txt");

  const missionHud = document.getElementById("mission-hud");
  const missionBadge = document.getElementById("mission-badge");
  const missionText = document.getElementById("mission-text");

  const bossBarWrap = document.getElementById("boss-bar-wrap");
  const bossBarName = document.getElementById("boss-bar-name");
  const bossBarFill = document.getElementById("boss-bar-fill");
  const bossBarTxt = document.getElementById("boss-bar-txt");

  const btnCamMode = document.getElementById("btn-cam-mode");
  const btnSfx = document.getElementById("btn-sfx");
  const btnLobbyBack = document.getElementById("btn-lobby-back");
  const stageGrid = document.getElementById("stage-grid");
  const stageDesc = document.getElementById("stage-desc");
  const camOptVamp = document.getElementById("cam-opt-vamp");
  const camOptTps = document.getElementById("cam-opt-tps");
  const camOptTop = document.getElementById("cam-opt-top");
  const joyZone = document.getElementById("joystick-zone");
  const joyKnob = document.getElementById("joy-knob");
  const btnUlt = document.getElementById("btn-ult");
  const btnDash = document.getElementById("btn-dash");
  const btnFire = document.getElementById("btn-fire");

  const lobbyModal = document.getElementById("lobby-modal");
  const recKills = document.getElementById("rec-kills");
  const recTime = document.getElementById("rec-time");
  const recLv = document.getElementById("rec-lv");
  const recGold = document.getElementById("rec-gold");
  const recStamps = document.getElementById("rec-stamps");
  const heroGrid = document.getElementById("hero-grid");
  const heroDesc = document.getElementById("hero-desc");
  const lobbyArmory = document.getElementById("lobby-armory");
  const btnStart = document.getElementById("btn-start");

  const stageclearModal = document.getElementById("stageclear-modal");
  const scTitle = document.getElementById("sc-title");
  const scStamp = document.getElementById("sc-stamp");
  const scPostcard = document.getElementById("sc-postcard");
  const scBonus = document.getElementById("sc-bonus");
  const scKills = document.getElementById("sc-kills");
  const scTime = document.getElementById("sc-time");
  const scTotalGold = document.getElementById("sc-total-gold");
  const btnNextStage = document.getElementById("btn-next-stage");
  const btnEndless = document.getElementById("btn-endless");
  const btnScLobby = document.getElementById("btn-sc-lobby");

  const levelupModal = document.getElementById("levelup-modal");
  const lvupTitle = document.getElementById("lvup-title");
  const lvupChoices = document.getElementById("lvup-choices");

  const gameoverModal = document.getElementById("gameover-modal");
  const goBestBadge = document.getElementById("go-best-badge");
  const goKills = document.getElementById("go-kills");
  const goTime = document.getElementById("go-time");
  const goLv = document.getElementById("go-lv");
  const goGold = document.getElementById("go-gold");
  const goTotalGold = document.getElementById("go-total-gold");
  const gameoverArmory = document.getElementById("gameover-armory");
  const btnRetry = document.getElementById("btn-retry");
  const btnChangeHero = document.getElementById("btn-change-hero");

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  let saveState = STORAGE.load();
  let lastSlotsSig = "";

  function renderArmory(container) {
    container.innerHTML = "";
    CFG.permUpgrades.forEach((u) => {
      const lv = (saveState.permUpgrades && saveState.permUpgrades[u.id]) || 0;
      const isMax = lv >= u.maxLv;
      const cost = STORAGE.getUpgradeCost(u, lv);
      const canBuy = !isMax && saveState.gold >= cost;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "armory-btn" + (canBuy ? " can-buy" : "");
      btn.disabled = !canBuy;
      btn.innerHTML = `
        <span class="armory-ico">${u.icon}</span>
        <span class="armory-name">${u.name}</span>
        <span class="armory-lv">Lv.${lv}</span>
        <span class="armory-cost">${isMax ? "MAX" : `🪙${cost}`}</span>
      `;
      btn.addEventListener("click", () => {
        SFX.unlock();
        if (STORAGE.buyPermUpgrade(saveState, u.id)) {
          SFX.upgrade();
          refreshLobby();
          goTotalGold.textContent = saveState.gold;
          renderArmory(gameoverArmory);
        }
      });
      container.appendChild(btn);
    });
  }

  function onHudUpdate(info) {
    hudHeroImg.src = info.hero.imagePath;
    hudLvBadge.textContent = `Lv.${info.level}`;
    const hpPct = Math.max(0, Math.min(100, (info.hp / Math.max(1, info.maxHp)) * 100));
    hudHpFill.style.width = `${hpPct}%`;
    hudHpTxt.textContent = `${info.hp} / ${info.maxHp}`;

    const enPct = Math.max(0, Math.min(100, info.energy));
    hudEnFill.style.width = `${enPct}%`;
    hudEnFill.classList.toggle("is-full", enPct >= 100);
    btnUlt.classList.toggle("is-ready", !!info.ultReady);

    hudWave.textContent = `WAVE ${info.wave}`;
    hudTime.textContent = fmtTime(info.elapsed);
    hudKills.textContent = info.kills;
    hudGold.textContent = `${info.runGold}G`;
    if (btnCamMode && info.cameraMode) {
      btnCamMode.textContent = info.cameraMode === "vamp3d" ? "⚔️" : info.cameraMode === "tps3d" ? "🚶" : "🗺️";
    }

    if (info.mission && missionHud) {
      missionHud.classList.toggle("is-boss", info.mission.phase === "boss");
      missionHud.classList.toggle("is-portal", info.mission.phase === "portal");
      if (missionBadge) missionBadge.textContent = info.mission.badge;
      if (missionText) missionText.textContent = info.mission.title;
    }

    if (info.boss) {
      bossBarWrap.hidden = false;
      bossBarName.textContent = info.boss.name;
      const bPct = Math.max(0, Math.min(100, (info.boss.hp / Math.max(1, info.boss.maxHp)) * 100));
      bossBarFill.style.width = `${bPct}%`;
      bossBarTxt.textContent = `${info.boss.hp} / ${info.boss.maxHp}`;
    } else {
      bossBarWrap.hidden = true;
    }

    const expPct = Math.min(100, Math.round((info.exp / Math.max(1, info.expNeed)) * 100));
    hudExpFill.style.width = `${expPct}%`;
    hudExpTxt.textContent = `Lv.${info.level} (${expPct}%)`;

    const sig = info.activeSlots.map((s) => `${s.id}:${s.lv}:${s.evolved ? 1 : 0}`).join("|");
    if (sig !== lastSlotsSig) {
      lastSlotsSig = sig;
      skillSlots.innerHTML = "";
      info.activeSlots.forEach((s) => {
        const el = document.createElement("div");
        el.className = "skill-slot" + (s.evolved ? " is-evo" : "");
        el.innerHTML = `<span class="skill-slot-ico">${s.icon}</span><span class="skill-slot-lv">${s.evolved ? "★MAX" : `Lv.${s.lv}`}</span>`;
        skillSlots.appendChild(el);
      });
    }
  }

  function onLevelUp(level, picks) {
    lvupTitle.textContent = `Lv.${level} 달성! 강화할 스킬을 선택하세요!`;
    lvupChoices.innerHTML = "";
    picks.forEach((pk) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lvup-choice" + (pk.isEvo ? " is-evo" : "");
      btn.innerHTML = `
        <span class="lvup-ico">${pk.icon}</span>
        <div>
          <div class="lvup-name">${pk.name} (Lv.${pk.nextLv})</div>
          <div class="lvup-desc">${pk.desc}</div>
        </div>
      `;
      btn.addEventListener("click", () => {
        levelupModal.hidden = true;
        engine.applySkillChoice(pk.id);
      });
      lvupChoices.appendChild(btn);
    });
    levelupModal.hidden = false;
  }

  let nextStageToLaunch = "hotungmau";

  function onStageClear(res) {
    saveState = res.saveState;
    levelupModal.hidden = true;
    const st = res.stage || {};
    nextStageToLaunch = st.nextStageId || "goldmark";
    const nextCfg = (CFG.stages || []).find((x) => x.id === nextStageToLaunch);
    if (scTitle) scTitle.textContent = `${st.icon || "🏙️"} ${st.name || "지역"} 해방 완료!`;
    if (scStamp) scStamp.textContent = `🛂 ${st.stampLabel || "STAMPED"} · CLEAR!`;
    if (scPostcard) scPostcard.textContent = st.postcard || st.desc || "";
    if (scBonus) scBonus.textContent = `+${res.bonusGold}G`;
    if (scKills) scKills.textContent = `${res.kills}마리`;
    if (scTime) scTime.textContent = fmtTime(res.timeSec);
    if (scTotalGold) scTotalGold.textContent = `${saveState.gold}G`;
    if (btnNextStage) {
      btnNextStage.textContent = nextCfg
        ? `🚀 다음 지역 출격! (${nextCfg.shortName})`
        : "🚀 다음 지역 출격!";
    }
    if (stageclearModal) stageclearModal.hidden = false;
  }

  function onGameOver(res) {
    saveState = res.saveState;
    hudLayer.hidden = true;
    levelupModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    goBestBadge.hidden = !res.isNewBest;
    goKills.textContent = `${res.kills}마리`;
    goTime.textContent = fmtTime(res.timeSec);
    goLv.textContent = `Lv.${res.level}`;
    goGold.textContent = `+${res.earnedGold}G`;
    goTotalGold.textContent = saveState.gold;
    renderArmory(gameoverArmory);
    gameoverModal.hidden = false;
  }

  const engine = new window.KkoryongSurvivalEngine(survCanvas, radarCanvas, {
    onHudUpdate,
    onLevelUp,
    onStageClear,
    onGameOver,
  }, surv3dCanvas);

  function syncCameraButtons() {
    const m = engine.cameraMode;
    if (camOptVamp) camOptVamp.classList.toggle("is-active", m === "vamp3d");
    if (camOptTps) camOptTps.classList.toggle("is-active", m === "tps3d");
    if (camOptTop) camOptTop.classList.toggle("is-active", m === "top");
    if (btnCamMode) btnCamMode.textContent = m === "vamp3d" ? "⚔️" : m === "tps3d" ? "🚶" : "🗺️";
  }

  function renderStageSelector() {
    if (!stageGrid) return;
    const stages = CFG.stages || [];
    const cleared = (saveState && saveState.clearedStages) || {};
    const curId = engine.stageId || "goldmark";
    stageGrid.innerHTML = "";
    stages.forEach((st) => {
      const isCle = !!cleared[st.id];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = `stage-opt-${st.id}`;
      btn.className = "stage-opt-btn" + (st.id === curId ? " is-active" : "") + (isCle ? " is-cleared" : "");
      btn.innerHTML = `<span>${st.shortName}</span><small>${isCle ? "🛂 스탬프 획득!" : `🪙보상 ${st.rewardMult}x`}</small>`;
      btn.addEventListener("click", () => {
        SFX.unlock();
        engine.setStage(st.id);
        saveState.stageId = st.id;
        renderStageSelector();
      });
      stageGrid.appendChild(btn);
    });
    const curSt = stages.find((s) => s.id === curId) || stages[0];
    if (stageDesc && curSt) {
      stageDesc.textContent = `${curSt.country} · ${curSt.desc}`;
    }
    if (recStamps) {
      const cnt = stages.filter((s) => cleared[s.id]).length;
      recStamps.textContent = `${cnt}/${stages.length}`;
    }
  }

  function refreshLobby() {
    recKills.textContent = saveState.bestKills;
    recTime.textContent = fmtTime(saveState.bestTimeSec);
    recLv.textContent = saveState.bestLevel;
    recGold.textContent = `${saveState.gold}G`;

    heroGrid.innerHTML = "";
    CFG.heroes.forEach((h) => {
      const sel = h.id === saveState.heroId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hero-pick" + (sel ? " is-selected" : "");
      btn.innerHTML = `
        <img src="${h.imagePath}" alt="${h.name}" />
        <span class="hero-pick-name">${h.icon} ${h.name}</span>
        <span class="hero-pick-wp">${h.weaponName.split(" ")[0]}</span>
      `;
      btn.addEventListener("click", () => {
        SFX.unlock();
        saveState.heroId = h.id;
        engine.selectHero(h.id);
        refreshLobby();
      });
      heroGrid.appendChild(btn);
    });

    const cur = CFG.heroes.find((h) => h.id === saveState.heroId) || CFG.heroes[0];
    heroDesc.textContent = `${cur.icon} ${cur.name} [${cur.weaponName}] — ${cur.desc}`;
    renderStageSelector();
    syncCameraButtons();
    renderArmory(lobbyArmory);
  }

  function startBattle() {
    lobbyModal.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    hudLayer.hidden = false;
    engine.startGame(saveState);
  }

  function openLobby() {
    engine.mode = "lobby";
    hudLayer.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    lobbyModal.hidden = false;
    refreshLobby();
  }

  btnStart.addEventListener("click", startBattle);
  btnRetry.addEventListener("click", startBattle);
  btnChangeHero.addEventListener("click", openLobby);
  btnLobbyBack.addEventListener("click", openLobby);
  if (btnNextStage) {
    btnNextStage.addEventListener("click", () => {
      SFX.unlock();
      engine.setStage(nextStageToLaunch);
      saveState.stageId = nextStageToLaunch;
      startBattle();
    });
  }
  if (btnEndless) {
    btnEndless.addEventListener("click", () => {
      SFX.unlock();
      if (stageclearModal) stageclearModal.hidden = true;
      engine.continueEndless();
    });
  }
  if (btnScLobby) {
    btnScLobby.addEventListener("click", openLobby);
  }
  btnSfx.addEventListener("click", () => {
    btnSfx.textContent = SFX.toggleMute() ? "🔇" : "🔊";
  });
  if (btnCamMode) {
    btnCamMode.addEventListener("click", () => {
      SFX.unlock();
      engine.cycleCameraMode();
      syncCameraButtons();
    });
  }
  if (camOptVamp) {
    camOptVamp.addEventListener("click", () => {
      SFX.unlock();
      engine.setCameraMode("vamp3d");
      syncCameraButtons();
    });
  }
  if (camOptTps) {
    camOptTps.addEventListener("click", () => {
      SFX.unlock();
      engine.setCameraMode("tps3d");
      syncCameraButtons();
    });
  }
  if (camOptTop) {
    camOptTop.addEventListener("click", () => {
      SFX.unlock();
      engine.setCameraMode("top");
      syncCameraButtons();
    });
  }

  // 3D 모드: 화면 드래그(스와이프)로 자유롭게 360° 시점 회전 + 마우스 휠로 줌 조절!
  let lookPointerId = null;
  let lookLastX = 0;
  survCanvas.addEventListener("pointerdown", (e) => {
    if (engine.mode !== "playing" || !engine.is3DMode()) return;
    lookPointerId = e.pointerId;
    lookLastX = e.clientX;
  });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerId !== lookPointerId) return;
    const dx = e.clientX - lookLastX;
    lookLastX = e.clientX;
    engine.rotateCamera(-dx * 0.0065);
  });
  const endLook = (e) => { if (e.pointerId === lookPointerId) lookPointerId = null; };
  window.addEventListener("pointerup", endLook);
  window.addEventListener("pointercancel", endLook);
  window.addEventListener("wheel", (e) => {
    if (engine.mode !== "playing" || !engine.is3DMode()) return;
    engine.adjustZoom(e.deltaY > 0 ? 0.07 : -0.07);
  }, { passive: true });

  // 360° 가상 조이스틱
  let joyPointerId = null;
  function updateJoy(clientX, clientY) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine.moveVec = { x: dx / maxR, y: dy / maxR };
  }

  joyZone.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    SFX.unlock();
    joyPointerId = e.pointerId;
    joyZone.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== joyPointerId) return;
    updateJoy(e.clientX, e.clientY);
  });
  const resetJoy = (e) => {
    if (e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    joyKnob.style.transform = "translate(0px, 0px)";
    engine.moveVec = { x: 0, y: 0 };
  };
  joyZone.addEventListener("pointerup", resetJoy);
  joyZone.addEventListener("pointercancel", resetJoy);

  // 🎯 사격 / 🏃 대시 / 🐉 4형제 합동 궁극기 버튼
  btnFire.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    SFX.unlock();
    btnFire.classList.add("is-pressed");
    engine.fireHeld = true;
  });
  const endFire = () => { btnFire.classList.remove("is-pressed"); engine.fireHeld = false; };
  btnFire.addEventListener("pointerup", endFire);
  btnFire.addEventListener("pointercancel", endFire);
  btnFire.addEventListener("pointerleave", endFire);

  btnDash.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btnDash.classList.add("is-pressed");
    engine.triggerDash();
  });
  btnDash.addEventListener("pointerup", () => btnDash.classList.remove("is-pressed"));
  btnDash.addEventListener("pointercancel", () => btnDash.classList.remove("is-pressed"));

  btnUlt.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btnUlt.classList.add("is-pressed");
    engine.triggerUltimate();
  });
  btnUlt.addEventListener("pointerup", () => btnUlt.classList.remove("is-pressed"));
  btnUlt.addEventListener("pointercancel", () => btnUlt.classList.remove("is-pressed"));

  window.addEventListener("keydown", (e) => {
    engine.keys[e.code] = true;
    if (e.code === "Space") { e.preventDefault(); engine.fireHeld = true; }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") { e.preventDefault(); engine.triggerDash(); }
    if (e.code === "KeyE" || e.code === "KeyQ") { e.preventDefault(); engine.triggerUltimate(); }
    if (e.code === "KeyV") { e.preventDefault(); engine.cycleCameraMode(); syncCameraButtons(); }
  });
  window.addEventListener("keyup", (e) => {
    engine.keys[e.code] = false;
    if (e.code === "Space") engine.fireHeld = false;
  });

  refreshLobby();

  window.KKORYONG_SURVIVAL = {
    engine,
    startBattle,
    openLobby,
    dash: () => engine.triggerDash(),
    ultimate: () => engine.triggerUltimate(),
    grantExp: (n) => engine.grantExp(n),
    spawnEnemy: (kind) => engine.spawnWaveEnemy(kind),
    spawnBoss: () => engine.spawnWaveEnemy("boss", "👑 프로스트 예티 킹"),
    evolveMain: () => { engine.skillLevels.main_up = 4; engine.applySkillChoice("main_up"); },
    setMove: (x, y) => { engine.moveVec = { x, y }; },
    setFire: (on) => { engine.fireHeld = !!on; },
    setCamera: (mode) => { const m = engine.setCameraMode(mode); syncCameraButtons(); return m; },
    setStage: (id) => { const s = engine.setStage(id); saveState.stageId = s; renderStageSelector(); syncCameraButtons(); return s; },
    getState: () => engine.getState(),
  };
})();
