(() => {
  "use strict";

  const CFG = window.RUN_CONFIG;
  const STORAGE = window.RUN_STORAGE;
  const SFX = window.RUN_SFX;

  const canvas = document.getElementById("run-canvas");
  const gameHud = document.getElementById("game-hud");
  const hpFill = document.getElementById("hp-fill");
  const bonusSlots = Array.from(document.querySelectorAll("#bonus-slots .b-char"));
  const relayStrip = document.getElementById("relay-strip");
  const hudScore = document.getElementById("hud-score");
  const hudCoins = document.getElementById("hud-coins");
  const hudDist = document.getElementById("hud-dist");
  const btnPause = document.getElementById("btn-pause");
  const btnSfx = document.getElementById("btn-sfx");

  const touchControls = document.getElementById("touch-controls");
  const btnJump = document.getElementById("btn-jump");
  const btnSlide = document.getElementById("btn-slide");

  const lobbyOverlay = document.getElementById("lobby-overlay");
  const lobbyBest = document.getElementById("lobby-best");
  const lobbyDist = document.getElementById("lobby-dist");
  const lobbyCoins = document.getElementById("lobby-coins");
  const runnerGrid = document.getElementById("runner-grid");
  const runnerDesc = document.getElementById("runner-desc");
  const lobbyUpgrades = document.getElementById("lobby-upgrades");
  const btnStartRun = document.getElementById("btn-start-run");

  const pauseOverlay = document.getElementById("pause-overlay");
  const btnResume = document.getElementById("btn-resume");
  const btnPauseLobby = document.getElementById("btn-pause-lobby");

  const resultOverlay = document.getElementById("result-overlay");
  const resBestBadge = document.getElementById("res-best-badge");
  const resScore = document.getElementById("res-score");
  const resDist = document.getElementById("res-dist");
  const resJellies = document.getElementById("res-jellies");
  const resCoins = document.getElementById("res-coins");
  const resBonus = document.getElementById("res-bonus");
  const resTotalCoins = document.getElementById("res-total-coins");
  const resultUpgrades = document.getElementById("result-upgrades");
  const btnRetryRun = document.getElementById("btn-retry-run");
  const btnToLobby = document.getElementById("btn-to-lobby");

  let saveState = STORAGE.load();

  function renderUpgradeRow(container) {
    container.innerHTML = "";
    CFG.upgrades.forEach((u) => {
      const lv = (saveState.upgrades && saveState.upgrades[u.id]) || 0;
      const isMax = lv >= u.maxLv;
      const cost = STORAGE.getUpgradeCost(u, lv);
      const canBuy = !isMax && saveState.coins >= cost;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "upg-btn" + (canBuy ? " can-buy" : "");
      btn.disabled = !canBuy;
      btn.innerHTML = `
        <span class="upg-name">${u.name}</span>
        <span class="upg-lv">Lv.${lv}${isMax ? " MAX" : ""}</span>
        <span class="upg-cost">${isMax ? "완료!" : `🪙 ${cost}`}</span>
      `;
      btn.addEventListener("click", () => {
        SFX.unlock();
        if (STORAGE.buyUpgrade(saveState, u.id)) {
          SFX.coin();
          refreshLobby();
          resTotalCoins.textContent = saveState.coins.toLocaleString();
          renderUpgradeRow(resultUpgrades);
        }
      });
      container.appendChild(btn);
    });
  }

  function refreshLobby() {
    lobbyBest.textContent = saveState.bestScore.toLocaleString();
    lobbyDist.textContent = saveState.bestDist.toLocaleString();
    lobbyCoins.textContent = saveState.coins.toLocaleString();

    runnerGrid.innerHTML = "";
    CFG.runners.forEach((r) => {
      const selected = r.id === saveState.starterId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "runner-card" + (selected ? " is-selected" : "");
      btn.innerHTML = `
        <img src="${r.imagePath}" alt="${r.name}" />
        <div class="runner-card-name">${r.icon} ${r.name}</div>
        <div class="runner-card-tag">${selected ? "1번 주자 ✔" : "이어달리기"}</div>
      `;
      btn.addEventListener("click", () => {
        SFX.unlock();
        saveState.starterId = r.id;
        STORAGE.save(saveState);
        engine.runner = r;
        refreshLobby();
      });
      runnerGrid.appendChild(btn);
    });

    const cur = CFG.runners.find((r) => r.id === saveState.starterId) || CFG.runners[0];
    runnerDesc.textContent = `${cur.icon} ${cur.name} · ${cur.desc}`;
    renderUpgradeRow(lobbyUpgrades);
  }

  function showLobby() {
    engine.mode = "lobby";
    gameHud.hidden = true;
    touchControls.hidden = true;
    pauseOverlay.hidden = true;
    resultOverlay.hidden = true;
    lobbyOverlay.hidden = false;
    refreshLobby();
  }

  function beginRun() {
    lobbyOverlay.hidden = true;
    pauseOverlay.hidden = true;
    resultOverlay.hidden = true;
    gameHud.hidden = false;
    touchControls.hidden = false;
    engine.startRun(saveState);
  }

  let lastRelaySignature = "";
  function onHudUpdate(info) {
    const hpPct = Math.max(0, Math.min(100, (info.hp / Math.max(1, info.maxHp)) * 100));
    hpFill.style.width = `${hpPct}%`;
    hpFill.classList.toggle("is-low", hpPct < 28);

    hudScore.textContent = info.score.toLocaleString();
    hudCoins.textContent = info.coins.toLocaleString();
    hudDist.textContent = info.distance.toLocaleString();

    bonusSlots.forEach((el, idx) => {
      el.classList.toggle("is-on", !!(info.bonusCollected && info.bonusCollected[idx]));
    });

    const sig = `${info.relayIdx}_${(info.relayOrder || []).map((r) => r.id).join(",")}`;
    if (sig !== lastRelaySignature && info.relayOrder && info.relayOrder.length) {
      lastRelaySignature = sig;
      relayStrip.innerHTML = "";
      info.relayOrder.forEach((r, idx) => {
        const img = document.createElement("img");
        img.src = r.imagePath;
        img.alt = r.name;
        img.className = "relay-dot" + (idx === info.relayIdx ? " is-active" : idx < info.relayIdx ? " is-done" : "");
        relayStrip.appendChild(img);
      });
    }
  }

  function onGameOver(res) {
    saveState = res.saveState;
    gameHud.hidden = true;
    touchControls.hidden = true;
    pauseOverlay.hidden = true;

    resBestBadge.hidden = !res.isNewBest;
    resScore.textContent = res.score.toLocaleString();
    resDist.textContent = `${res.dist.toLocaleString()}m`;
    resJellies.textContent = `${res.jellies.toLocaleString()}개`;
    resCoins.textContent = `+${res.coins.toLocaleString()}`;
    resBonus.textContent = `${res.bonusCount}회`;
    resTotalCoins.textContent = saveState.coins.toLocaleString();
    renderUpgradeRow(resultUpgrades);
    resultOverlay.hidden = false;
  }

  const engine = new window.KkoryongRunEngine(canvas, {
    onHudUpdate,
    onGameOver,
  });

  // 버튼 이벤트
  btnStartRun.addEventListener("click", beginRun);
  btnRetryRun.addEventListener("click", beginRun);
  btnToLobby.addEventListener("click", showLobby);
  btnPause.addEventListener("click", () => {
    const paused = engine.togglePause();
    pauseOverlay.hidden = !paused;
  });
  btnResume.addEventListener("click", () => {
    engine.togglePause();
    pauseOverlay.hidden = true;
  });
  btnPauseLobby.addEventListener("click", showLobby);
  btnSfx.addEventListener("click", () => {
    btnSfx.textContent = SFX.toggleMute() ? "🔇" : "🔊";
  });

  // 멀티터치 안전한 JUMP / SLIDE 버튼 바인딩
  btnJump.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btnJump.classList.add("is-pressed");
    engine.pressJump();
  });
  const endJump = () => {
    btnJump.classList.remove("is-pressed");
    engine.releaseJump();
  };
  btnJump.addEventListener("pointerup", endJump);
  btnJump.addEventListener("pointercancel", endJump);
  btnJump.addEventListener("pointerleave", endJump);

  btnSlide.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btnSlide.classList.add("is-pressed");
    engine.pressSlide();
  });
  const endSlide = () => {
    btnSlide.classList.remove("is-pressed");
    engine.releaseSlide();
  };
  btnSlide.addEventListener("pointerup", endSlide);
  btnSlide.addEventListener("pointercancel", endSlide);
  btnSlide.addEventListener("pointerleave", endSlide);

  // PC 키보드 조작 (Space / ArrowUp / W = JUMP, ArrowDown / S = SLIDE)
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      if (engine.mode === "lobby") beginRun();
      else engine.pressJump();
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      e.preventDefault();
      engine.pressSlide();
    } else if (e.code === "Escape") {
      if (engine.mode === "running" || engine.mode === "paused") {
        const paused = engine.togglePause();
        pauseOverlay.hidden = !paused;
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      engine.releaseJump();
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      engine.releaseSlide();
    }
  });

  refreshLobby();

  window.KKORYONG_RUN = {
    engine,
    startRun: beginRun,
    showLobby,
    jump: () => engine.pressJump(),
    releaseJump: () => engine.releaseJump(),
    slideStart: () => engine.pressSlide(),
    slideEnd: () => engine.releaseSlide(),
    triggerBonusTime: () => engine.startBonusTime(),
    triggerRelay: () => engine.triggerNextRelay(),
    finishRun: () => engine.finishRun(),
    getState: () => engine.getState(),
    resetSave: () => {
      saveState = STORAGE.reset();
      engine.saveState = saveState;
      refreshLobby();
    },
  };
})();
