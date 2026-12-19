(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;
  const STORAGE = window.STRIKE_STORAGE;
  const SFX = window.STRIKE_SFX;

  const hudStageName = document.getElementById("hud-stage-name");
  const hudHpNum = document.getElementById("hud-hp-num");
  const hudHpFill = document.getElementById("hud-hp-fill");
  const hudComboBadge = document.getElementById("hud-combo-badge");
  const hudHint = document.getElementById("hud-hint");

  const resCoins = document.getElementById("res-coins");
  const resStars = document.getElementById("res-stars");
  const powerupDot = document.getElementById("powerup-dot");

  const partyDock = document.getElementById("party-dock");
  const btnStrikeShot = document.getElementById("btn-strike-shot");
  const ssBtnLabel = document.getElementById("ss-btn-label");

  const btnOpenPowerup = document.getElementById("btn-open-powerup");
  const btnOpenMap = document.getElementById("btn-open-map");
  const btnRetry = document.getElementById("btn-retry");
  const btnSfx = document.getElementById("btn-sfx");

  const powerupModal = document.getElementById("powerup-modal");
  const btnClosePowerup = document.getElementById("btn-close-powerup");
  const puCoins = document.getElementById("pu-coins");
  const puStars = document.getElementById("pu-stars");
  const puFeedback = document.getElementById("powerup-feedback");
  const puGrid = document.getElementById("powerup-grid");

  const mapModal = document.getElementById("map-modal");
  const btnCloseMap = document.getElementById("btn-close-map");
  const mapStageList = document.getElementById("map-stage-list");
  const btnResetSave = document.getElementById("btn-reset-save");

  const resultModal = document.getElementById("result-modal");
  const resultBadge = document.getElementById("result-badge");
  const resultTitle = document.getElementById("result-title");
  const resultSub = document.getElementById("result-sub");
  const resultRewards = document.getElementById("result-rewards");
  const resultActions = document.getElementById("result-actions");

  const loaded = STORAGE.load();
  let saveState = loaded.state;
  let activeStageId = Math.min(saveState.unlockedStage, CFG.stages.length);
  let sceneRef = null;
  let lastHud = null;

  function closeAllModals() {
    powerupModal.hidden = true;
    mapModal.hidden = true;
    resultModal.hidden = true;
  }

  function canAnyPowerup() {
    for (const h of CFG.heroes) {
      const c = STORAGE.getLevelUpCost(saveState, h.id);
      if (c !== null && saveState.coins >= c) return true;
      const nextEvo = CFG.evolutions[(saveState.heroes[h.id]?.evo || 0) + 1];
      if (nextEvo && saveState.stars >= nextEvo.starsNeeded) return true;
    }
    return false;
  }

  function updateHeader() {
    const liveCoins = saveState.coins + (lastHud ? lastHud.battleCoinsEarned || 0 : 0);
    resCoins.textContent = liveCoins.toLocaleString();
    resStars.textContent = saveState.stars;
    powerupDot.hidden = !canAnyPowerup();
    puCoins.textContent = saveState.coins.toLocaleString();
    puStars.textContent = saveState.stars;
  }

  function renderPartyDock(info) {
    partyDock.innerHTML = "";
    const spMap = {};
    (info.heroesSp || []).forEach((x) => { spMap[x.id] = x.sp; });

    CFG.heroes.forEach((h) => {
      const st = STORAGE.getHeroStats(saveState, h.id);
      const el = CFG.elements[h.element];
      const isTurn = info.activeHeroId === h.id;
      const sp = Math.round(spMap[h.id] || 0);

      const div = document.createElement("div");
      div.className = "hero-slot" + (isTurn ? " is-turn" : "");
      div.innerHTML = `
        <span class="hero-lvl-pill">${st.isLegend ? "👑" : ""}Lv.${st.level}</span>
        <img src="${h.imagePath}" alt="${h.name}" />
        <div class="hero-slot-meta">
          <span class="hero-slot-name">${el.icon}${h.name}</span>
          <div class="sp-mini-track"><div class="sp-mini-fill" style="width:${sp}%"></div></div>
        </div>
      `;
      partyDock.appendChild(div);
    });
  }

  window.onStrikeHudUpdate = (info) => {
    lastHud = info;
    hudStageName.textContent = info.stage.name;
    hudHpNum.textContent = `${Math.max(0, info.partyHp)}/${info.partyMaxHp}`;
    hudHpFill.style.width = `${Math.max(0, Math.min(100, (info.partyHp / Math.max(1, info.partyMaxHp)) * 100))}%`;

    if (info.comboCount >= 2) {
      hudComboBadge.hidden = false;
      hudComboBadge.textContent = `✨ ${info.comboCount} 콤보!`;
    } else {
      hudComboBadge.hidden = true;
    }

    const actCfg = CFG.heroes.find((h) => h.id === info.activeHeroId);
    if (info.phase === "striking" && actCfg) {
      hudHint.textContent = `🚀 ${actCfg.name} 슝~! 친구 꼬룡이에 부딪혀 반짝 합동기 팡팡!`;
    } else if (actCfg) {
      hudHint.textContent = `${actCfg.name} 차례! 화면 아무 곳이나 당겼다 놓아보세요!`;
    } else {
      hudHint.textContent = info.stage.hint;
    }

    btnStrikeShot.classList.remove("is-ready", "is-armed");
    const sp = Math.round(info.activeSp || 0);
    if (info.phase === "idle" && sp >= 100) {
      btnStrikeShot.disabled = false;
      if (info.ssArmed) {
        btnStrikeShot.classList.add("is-armed");
        ssBtnLabel.textContent = "⚡ 준비 완료! 지금 쏘세요!!";
      } else {
        btnStrikeShot.classList.add("is-ready");
        ssBtnLabel.textContent = "🔥 필살기 켜기! (100%)";
      }
    } else {
      btnStrikeShot.disabled = true;
      ssBtnLabel.textContent = `✨ 필살기 (${sp}%)`;
    }

    updateHeader();
    renderPartyDock(info);
  };

  window.onStrikeBattleEnd = (res) => {
    const { won, stage, battleCoins } = res;
    if (won) {
      const totalCoins = stage.rewards.coins + (battleCoins || 0);
      const totalStars = stage.rewards.stars;
      saveState.coins += totalCoins;
      saveState.stars += totalStars;
      saveState.totalClears += 1;
      saveState.clearedStages[stage.id] = (saveState.clearedStages[stage.id] || 0) + 1;
      if (stage.id >= saveState.unlockedStage && stage.id < CFG.stages.length) {
        saveState.unlockedStage = stage.id + 1;
      }
      STORAGE.save(saveState);
      updateHeader();

      resultBadge.textContent = "🎉 와! 해냈어요!!";
      resultTitle.textContent = `${stage.name} 클리어!`;
      resultSub.textContent = "장난꾸러기 젤리들에게서 간식을 되찾았어요!";
      resultRewards.innerHTML = `
        <span class="reward-chip">💰 +${totalCoins} 코인</span>
        <span class="reward-chip">⭐ +${totalStars} 별</span>
      `;
      resultActions.innerHTML = "";
      const b1 = document.createElement("button");
      b1.type = "button";
      b1.className = "btn-primary";
      b1.textContent = "⭐ 꼬룡이 파워업!";
      b1.addEventListener("click", () => { closeAllModals(); openPowerupModal(); });
      resultActions.appendChild(b1);

      if (stage.id < CFG.stages.length) {
        const bNext = document.createElement("button");
        bNext.type = "button";
        bNext.textContent = `🚀 ${stage.id + 1}탄 놀러가기`;
        bNext.addEventListener("click", () => startStage(stage.id + 1));
        resultActions.appendChild(bNext);
      } else {
        const bAgain = document.createElement("button");
        bAgain.type = "button";
        bAgain.textContent = "🔄 한 판 더 놀기!";
        bAgain.addEventListener("click", () => startStage(stage.id));
        resultActions.appendChild(bAgain);
      }
      resultModal.hidden = false;
      return;
    }

    const consolation = Math.max(30, (battleCoins || 0) + 25);
    saveState.coins += consolation;
    STORAGE.save(saveState);
    updateHeader();

    resultBadge.textContent = "💪 조금만 더 힘내자!";
    resultTitle.textContent = "아깝다! 파워업하고 다시 해볼까요?";
    resultSub.textContent = "모은 코인으로 꼬룡이를 레벨업하면 훨씬 세져요!";
    resultRewards.innerHTML = `<span class="reward-chip">💰 +${consolation} 코인 획득!</span>`;
    resultActions.innerHTML = "";
    const b1 = document.createElement("button");
    b1.type = "button";
    b1.className = "btn-primary";
    b1.textContent = "⭐ 파워업 하러 가기";
    b1.addEventListener("click", () => { closeAllModals(); openPowerupModal(); });
    const b2 = document.createElement("button");
    b2.type = "button";
    b2.textContent = "🔄 바로 다시하기";
    b2.addEventListener("click", () => startStage(stage.id));
    resultActions.appendChild(b1);
    resultActions.appendChild(b2);
    resultModal.hidden = false;
  };

  function openPowerupModal(msg = "💰 코인으로 [레벨업!], ⭐ 별로 [진화!]를 눌러 꼬룡이를 강하게 키워요!") {
    closeAllModals();
    puFeedback.textContent = msg;
    renderPowerupGrid();
    powerupModal.hidden = false;
  }

  function renderPowerupGrid() {
    updateHeader();
    puGrid.innerHTML = "";

    CFG.heroes.forEach((h) => {
      const st = STORAGE.getHeroStats(saveState, h.id);
      const el = CFG.elements[h.element];
      const lvlCost = STORAGE.getLevelUpCost(saveState, h.id);
      const nextEvo = CFG.evolutions[st.evo + 1];

      const card = document.createElement("div");
      card.className = "pu-card";
      card.style.borderColor = st.evoCfg.color;
      card.innerHTML = `
        <div class="pu-head">
          <img src="${h.imagePath}" alt="${h.name}" />
          <div>
            <div class="pu-name">${el.icon} ${h.name} <span style="color:${st.evoCfg.color}">[${st.evoCfg.name}]</span> Lv.${st.level}</div>
            <div class="pu-sub">파워 <b>${st.atk}</b> · 하트 <b>${st.hp}</b><br>${h.comboName}</div>
          </div>
        </div>
        <div class="pu-btns">
          <button class="pu-btn btn-lvl" type="button"></button>
          <button class="pu-btn btn-evo" type="button"></button>
        </div>
      `;

      const btnLvl = card.querySelector(".btn-lvl");
      if (lvlCost === null) {
        btnLvl.disabled = true;
        btnLvl.textContent = "🌟 최고 레벨!";
      } else {
        btnLvl.disabled = saveState.coins < lvlCost;
        btnLvl.textContent = `⬆️ 레벨업 (${lvlCost}💰)`;
        btnLvl.addEventListener("click", () => {
          SFX.unlock();
          const r = STORAGE.levelUpHero(saveState, h.id);
          if (r.ok) {
            SFX.enchantSuccess(r.newLevel);
            puFeedback.textContent = `✨ 야호! ${h.name} Lv.${r.newLevel} 달성! 파워가 쑥쑥 올랐어요!`;
            if (sceneRef) sceneRef.refreshHeroVisuals(saveState);
            renderPowerupGrid();
          }
        });
      }

      const btnEvo = card.querySelector(".btn-evo");
      if (!nextEvo) {
        btnEvo.disabled = true;
        btnEvo.textContent = "👑 전설 완성!";
      } else {
        btnEvo.disabled = saveState.stars < nextEvo.starsNeeded;
        btnEvo.textContent = `👑 ${nextEvo.name} (${nextEvo.starsNeeded}⭐)`;
        btnEvo.addEventListener("click", () => {
          SFX.unlock();
          const r = STORAGE.evolveHero(saveState, h.id);
          if (r.ok) {
            SFX.promote();
            puFeedback.textContent = `👑 와아! ${h.name}가 [${r.evoCfg.name}]으로 진화했어요!! (${r.evoCfg.note})`;
            if (sceneRef) sceneRef.refreshHeroVisuals(saveState);
            renderPowerupGrid();
          }
        });
      }

      puGrid.appendChild(card);
    });
  }

  function openMapModal() {
    closeAllModals();
    mapStageList.innerHTML = "";
    CFG.stages.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const clears = saveState.clearedStages[st.id] || 0;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "stage-card" + (!unlocked ? " is-locked" : "") + (st.id === activeStageId ? " is-active" : "");
      card.disabled = !unlocked;
      card.innerHTML = `
        <div>
          <div class="pu-name">${unlocked ? st.name : `🔒 ${st.name}`}</div>
          <div class="pu-sub">보상: 💰${st.rewards.coins} + ⭐${st.rewards.stars}</div>
        </div>
        <span style="font-size:12px;font-weight:900;color:${clears > 0 ? "#d97706" : "#059669"}">
          ${clears > 0 ? `⭐ ${clears}회 클리어` : unlocked ? "출발!" : "잠김"}
        </span>
      `;
      card.addEventListener("click", () => startStage(st.id));
      mapStageList.appendChild(card);
    });
    mapModal.hidden = false;
  }

  function startStage(id) {
    if (id > saveState.unlockedStage) return false;
    activeStageId = id;
    closeAllModals();
    if (sceneRef) sceneRef.loadStage(id, saveState);
    return true;
  }

  btnStrikeShot.addEventListener("click", () => { SFX.unlock(); if (sceneRef) sceneRef.toggleStrikeShot(); });
  btnOpenPowerup.addEventListener("click", () => { SFX.unlock(); openPowerupModal(); });
  btnClosePowerup.addEventListener("click", closeAllModals);
  btnOpenMap.addEventListener("click", () => { SFX.unlock(); openMapModal(); });
  btnCloseMap.addEventListener("click", closeAllModals);
  btnRetry.addEventListener("click", () => { SFX.unlock(); startStage(activeStageId); });
  btnSfx.addEventListener("click", () => { btnSfx.textContent = SFX.toggleMute() ? "🔇" : "🔊"; });
  btnResetSave.addEventListener("click", () => { saveState = STORAGE.reset(); activeStageId = 1; closeAllModals(); if (sceneRef) sceneRef.loadStage(1, saveState); });

  window.onStrikeSceneReady = (sc) => {
    sceneRef = sc;
    startStage(activeStageId);
  };

  // Matter.js 제거 -> 순수 60fps 결정론적 탄성 물리 (더 가볍고 멈춤 버그 0%!)
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-stage",
    width: window.innerWidth || CFG.viewport.width,
    height: window.innerHeight || CFG.viewport.height,
    transparent: false,
    backgroundColor: "#38bdf8",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [window.StrikeArenaSceneClass],
  });

  window.KKORYONG_STRIKE = {
    game,
    getState: () => ({
      activeStageId,
      saveState: JSON.parse(JSON.stringify(saveState)),
      phase: sceneRef ? sceneRef.phase : "booting",
      turnIndex: sceneRef ? sceneRef.turnIndex : 0,
      turnCount: sceneRef ? sceneRef.turnCount : 0,
      comboCount: sceneRef ? sceneRef.comboCount : 0,
      partyHp: sceneRef ? sceneRef.partyHp : 0,
      aliveEnemies: sceneRef ? sceneRef.enemies.filter((e) => !e.dead).length : 0,
      activeHeroId: sceneRef && sceneRef.getActiveHero() ? sceneRef.getActiveHero().id : null,
    }),
    startStage,
    launch: (dx, dy) => (sceneRef ? sceneRef.launchActiveHero(dx, dy) : false),
    toggleSS: () => (sceneRef ? sceneRef.toggleStrikeShot() : false),
    openPowerup: openPowerupModal,
    closeModals: closeAllModals,
    levelUp: (hid) => {
      const r = STORAGE.levelUpHero(saveState, hid);
      if (r.ok && sceneRef) sceneRef.refreshHeroVisuals(saveState);
      return r;
    },
    evolve: (hid) => {
      const r = STORAGE.evolveHero(saveState, hid);
      if (r.ok && sceneRef) sceneRef.refreshHeroVisuals(saveState);
      return r;
    },
    resetSave: () => { saveState = STORAGE.reset(); activeStageId = 1; closeAllModals(); if (sceneRef) sceneRef.loadStage(1, saveState); },
  };
})();
