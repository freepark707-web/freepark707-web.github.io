(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;
  const STORAGE = window.STRIKE_STORAGE;
  const SFX = window.STRIKE_SFX;

  const hudStageName = document.getElementById("hud-stage-name");
  const hudShots = document.getElementById("hud-shots");
  const hudAlert = document.getElementById("hud-alert");
  const turnHeroImg = document.getElementById("turn-hero-img");
  const turnHeroText = document.getElementById("turn-hero-text");

  const btnOpenMap = document.getElementById("btn-open-map");
  const btnRetry = document.getElementById("btn-retry");
  const btnSfx = document.getElementById("btn-sfx");

  const mapModal = document.getElementById("map-modal");
  const btnCloseMap = document.getElementById("btn-close-map");
  const rescueRoster = document.getElementById("rescue-roster");
  const mapStageList = document.getElementById("map-stage-list");
  const btnResetSave = document.getElementById("btn-reset-save");

  const resultModal = document.getElementById("result-modal");
  const resultBadge = document.getElementById("result-badge");
  const resultStars = document.getElementById("result-stars");
  const resultPortraitWrap = document.getElementById("result-portrait-wrap");
  const resultTitle = document.getElementById("result-title");
  const resultSub = document.getElementById("result-sub");
  const resultActions = document.getElementById("result-actions");

  const loaded = STORAGE.load();
  let saveState = loaded.state;
  let activeStageId = Math.min(saveState.unlockedStage, CFG.stages.length);
  let sceneRef = null;

  function closeAllModals() {
    mapModal.hidden = true;
    resultModal.hidden = true;
  }

  window.onStrikeHudUpdate = (info) => {
    hudStageName.textContent = info.stage.name;
    hudShots.textContent = info.shotsLeft;
    hudAlert.hidden = info.phase !== "enemy_turn";

    if (info.activeHero) {
      turnHeroImg.src = info.activeHero.imagePath;
      turnHeroImg.alt = info.activeHero.name;
      turnHeroText.textContent = `${info.activeHero.name} · ${info.activeHero.trait}`;
    }
  };

  window.onStrikeBattleEnd = (res) => {
    const { won, stage, stars } = res;
    closeAllModals();

    if (won) {
      STORAGE.recordRescue(saveState, stage.id, stage.rescueId, stars || 1);
      const rescuedHero = CFG.heroes.find((h) => h.id === stage.rescueId);

      resultBadge.textContent = "🎉 감옥 파괴 · 구출 성공!!";
      resultStars.textContent = "⭐".repeat(stars || 1) + "☆".repeat(3 - (stars || 1));
      if (rescuedHero) {
        resultPortraitWrap.innerHTML = `<img src="${rescuedHero.imagePath}" alt="${rescuedHero.name}" />`;
      } else {
        resultPortraitWrap.innerHTML = `<span class="result-portrait-emoji">${stage.rescueId === "crown_egg" ? "👑🥚" : "🥚🥚"}</span>`;
      }
      resultTitle.textContent = stage.rescueTitle;
      resultSub.textContent = rescuedHero
        ? `"${rescuedHero.rescueLine}"\n${stage.rescueSub}`
        : stage.rescueSub;

      resultActions.innerHTML = "";
      if (stage.id < CFG.stages.length) {
        const bNext = document.createElement("button");
        bNext.type = "button";
        bNext.className = "btn-primary";
        bNext.textContent = `🚀 ${stage.id + 1}탄 구출 출발!`;
        bNext.addEventListener("click", () => startStage(stage.id + 1));
        resultActions.appendChild(bNext);
      } else {
        const bMap = document.createElement("button");
        bMap.type = "button";
        bMap.className = "btn-primary";
        bMap.textContent = "💖 구출한 가족 보기";
        bMap.addEventListener("click", () => { closeAllModals(); openMapModal(); });
        resultActions.appendChild(bMap);
      }

      const bAgain = document.createElement("button");
      bAgain.type = "button";
      bAgain.textContent = "🔄 다시 하기";
      bAgain.addEventListener("click", () => startStage(stage.id));
      resultActions.appendChild(bAgain);

      resultModal.hidden = false;
      return;
    }

    resultBadge.textContent = "🎯 샷을 다 썼어요!";
    resultStars.textContent = "💪";
    resultPortraitWrap.innerHTML = `<span class="result-portrait-emoji">🔒</span>`;
    resultTitle.textContent = "조금만 더 치면 감옥이 깨져요!";
    resultSub.textContent = "💣 폭탄을 맞히거나 벽 반사로 감옥을 노려보세요!";
    resultActions.innerHTML = "";
    const bRetry = document.createElement("button");
    bRetry.type = "button";
    bRetry.className = "btn-primary";
    bRetry.textContent = "🔄 바로 다시 구출하기!";
    bRetry.addEventListener("click", () => startStage(stage.id));
    resultActions.appendChild(bRetry);
    resultModal.hidden = false;
  };

  function openMapModal() {
    closeAllModals();

    const rosterItems = [
      { id: "kkoryong", name: "꼬룡이", img: "assets/kkoryong/kkoryong.png", label: "리더" },
      { id: "gwiryeong", name: "귀룡이", img: "assets/kkoryong/gwiryeong.png", label: "1탄 구출" },
      { id: "naryong", name: "나룡이", img: "assets/kkoryong/naryong.png", label: "2탄 구출" },
      { id: "ttungryong", name: "뚱룡이", img: "assets/kkoryong/ttungryong.png", label: "3탄 구출" },
      { id: "crown_egg", name: "왕관 황금알", emoji: "👑🥚", label: "5탄 구출" },
    ];

    rescueRoster.innerHTML = "";
    rosterItems.forEach((it) => {
      const ok = !!(saveState.rescued && saveState.rescued[it.id]);
      const slot = document.createElement("div");
      slot.className = "roster-slot" + (ok ? " is-rescued" : "");
      slot.innerHTML = `
        ${it.img ? `<img src="${it.img}" alt="${it.name}" />` : `<div class="roster-emoji">${it.emoji}</div>`}
        <div class="roster-name">${it.name}</div>
        <div class="roster-status">${ok ? "💖 합류 완료!" : `🔒 ${it.label}`}</div>
      `;
      rescueRoster.appendChild(slot);
    });

    mapStageList.innerHTML = "";
    CFG.stages.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const bestStars = (saveState.stageStars && saveState.stageStars[st.id]) || 0;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "stage-card" + (!unlocked ? " is-locked" : "") + (st.id === activeStageId ? " is-active" : "");
      card.disabled = !unlocked;
      card.innerHTML = `
        <div>
          <div class="pu-name">${unlocked ? st.name : `🔒 ${st.name}`}</div>
          <div class="pu-sub">🎯 ${st.shots}발 · 출전: ${st.teamIds.length}형제</div>
        </div>
        <span style="font-size:12px;font-weight:900;color:${bestStars > 0 ? "#d97706" : "#7c3aed"}">
          ${bestStars > 0 ? "⭐".repeat(bestStars) + "☆".repeat(3 - bestStars) : unlocked ? "구출!" : "잠김"}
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
    if (sceneRef) sceneRef.loadStage(id);
    return true;
  }

  btnOpenMap.addEventListener("click", () => { SFX.unlock(); openMapModal(); });
  btnCloseMap.addEventListener("click", closeAllModals);
  btnRetry.addEventListener("click", () => { SFX.unlock(); startStage(activeStageId); });
  btnSfx.addEventListener("click", () => { btnSfx.textContent = SFX.toggleMute() ? "🔇" : "🔊"; });
  btnResetSave.addEventListener("click", () => { saveState = STORAGE.reset(); activeStageId = 1; closeAllModals(); startStage(1); });

  window.onStrikeSceneReady = (sc) => {
    sceneRef = sc;
    startStage(activeStageId);
  };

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
      shotsLeft: sceneRef ? sceneRef.shotsLeft : 0,
      shotsUsed: sceneRef ? sceneRef.shotsUsed : 0,
      cagesLeft: sceneRef ? sceneRef.cages.filter((c) => !c.freed).length : 0,
      cagesTotal: sceneRef ? sceneRef.cages.length : 0,
      cagesDamaged: sceneRef ? sceneRef.cagesDamaged : 0,
      enemyActionsTriggered: sceneRef ? sceneRef.enemyActionsTriggered : 0,
      gimmicksTriggered: sceneRef ? sceneRef.gimmicksTriggered : 0,
      activeHeroId: sceneRef ? sceneRef.getActiveHeroCfg().id : null,
      teamCount: sceneRef ? sceneRef.teamCfgs.length : 0,
    }),
    startStage,
    launch: (dx, dy) => (sceneRef ? sceneRef.launchBall(dx, dy) : false),
    openMap: openMapModal,
    closeModals: closeAllModals,
    resetSave: () => { saveState = STORAGE.reset(); activeStageId = 1; closeAllModals(); startStage(1); },
  };
})();
