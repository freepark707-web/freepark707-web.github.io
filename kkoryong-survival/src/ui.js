(() => {
  "use strict";

  const CFG = window.SURV_CONFIG;
  const STORAGE = window.SURV_STORAGE;
  const SFX = window.SURV_SFX;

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
  const skillSlots = document.getElementById("skill-slots");
  const hudExpFill = document.getElementById("hud-exp-fill");
  const hudExpTxt = document.getElementById("hud-exp-txt");

  const btnSfx = document.getElementById("btn-sfx");
  const btnLobbyBack = document.getElementById("btn-lobby-back");
  const joyZone = document.getElementById("joystick-zone");
  const joyKnob = document.getElementById("joy-knob");
  const btnDash = document.getElementById("btn-dash");
  const btnFire = document.getElementById("btn-fire");

  const lobbyModal = document.getElementById("lobby-modal");
  const recKills = document.getElementById("rec-kills");
  const recTime = document.getElementById("rec-time");
  const recLv = document.getElementById("rec-lv");
  const heroGrid = document.getElementById("hero-grid");
  const heroDesc = document.getElementById("hero-desc");
  const btnStart = document.getElementById("btn-start");

  const levelupModal = document.getElementById("levelup-modal");
  const lvupTitle = document.getElementById("lvup-title");
  const lvupChoices = document.getElementById("lvup-choices");

  const gameoverModal = document.getElementById("gameover-modal");
  const goBestBadge = document.getElementById("go-best-badge");
  const goKills = document.getElementById("go-kills");
  const goTime = document.getElementById("go-time");
  const goLv = document.getElementById("go-lv");
  const goWave = document.getElementById("go-wave");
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

  function onHudUpdate(info) {
    hudHeroImg.src = info.hero.imagePath;
    hudLvBadge.textContent = `Lv.${info.level}`;
    const hpPct = Math.max(0, Math.min(100, (info.hp / Math.max(1, info.maxHp)) * 100));
    hudHpFill.style.width = `${hpPct}%`;
    hudHpTxt.textContent = `${info.hp} / ${info.maxHp}`;
    hudEnFill.style.width = `${Math.max(0, Math.min(100, info.energy))}%`;
    hudWave.textContent = `WAVE ${info.wave}`;
    hudTime.textContent = fmtTime(info.elapsed);
    hudKills.textContent = info.kills;

    const expPct = Math.min(100, Math.round((info.exp / Math.max(1, info.expNeed)) * 100));
    hudExpFill.style.width = `${expPct}%`;
    hudExpTxt.textContent = `Lv.${info.level} (${expPct}%)`;

    const sig = info.activeSlots.map((s) => `${s.id}:${s.lv}`).join("|");
    if (sig !== lastSlotsSig) {
      lastSlotsSig = sig;
      skillSlots.innerHTML = "";
      info.activeSlots.forEach((s) => {
        const el = document.createElement("div");
        el.className = "skill-slot";
        el.innerHTML = `<span class="skill-slot-ico">${s.icon}</span><span class="skill-slot-lv">Lv.${s.lv}</span>`;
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
      btn.className = "lvup-choice";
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

  function onGameOver(res) {
    saveState = res.saveState;
    hudLayer.hidden = true;
    levelupModal.hidden = true;
    goBestBadge.hidden = !res.isNewBest;
    goKills.textContent = `${res.kills}마리`;
    goTime.textContent = fmtTime(res.timeSec);
    goLv.textContent = `Lv.${res.level}`;
    goWave.textContent = `WAVE ${res.wave}`;
    gameoverModal.hidden = false;
  }

  const engine = new window.KkoryongSurvivalEngine(survCanvas, radarCanvas, {
    onHudUpdate,
    onLevelUp,
    onGameOver,
  });

  function refreshLobby() {
    recKills.textContent = saveState.bestKills;
    recTime.textContent = fmtTime(saveState.bestTimeSec);
    recLv.textContent = saveState.bestLevel;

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
  }

  function startBattle() {
    lobbyModal.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    hudLayer.hidden = false;
    engine.startGame();
  }

  function openLobby() {
    engine.mode = "lobby";
    hudLayer.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    lobbyModal.hidden = false;
    refreshLobby();
  }

  btnStart.addEventListener("click", startBattle);
  btnRetry.addEventListener("click", startBattle);
  btnChangeHero.addEventListener("click", openLobby);
  btnLobbyBack.addEventListener("click", openLobby);
  btnSfx.addEventListener("click", () => {
    btnSfx.textContent = SFX.toggleMute() ? "🔇" : "🔊";
  });

  // ===== 360° 가상 조이스틱 멀티터치 바인딩 =====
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

  // ===== 🎯 사격 오버드라이브 & 🏃 대시 버튼 =====
  btnFire.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    SFX.unlock();
    btnFire.classList.add("is-pressed");
    engine.fireHeld = true;
  });
  const endFire = () => {
    btnFire.classList.remove("is-pressed");
    engine.fireHeld = false;
  };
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

  // PC 키보드 지원 (WASD / 방향키 + Space 오버드라이브 + Shift 대시)
  window.addEventListener("keydown", (e) => {
    engine.keys[e.code] = true;
    if (e.code === "Space") { e.preventDefault(); engine.fireHeld = true; }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") { e.preventDefault(); engine.triggerDash(); }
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
    grantExp: (n) => engine.grantExp(n),
    spawnBoss: () => engine.spawnWaveEnemy(true),
    setMove: (x, y) => { engine.moveVec = { x, y }; },
    setFire: (on) => { engine.fireHeld = !!on; },
    getState: () => engine.getState(),
  };
})();
