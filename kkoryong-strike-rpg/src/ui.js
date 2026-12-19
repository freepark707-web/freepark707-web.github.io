(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;
  const STORAGE = window.STRIKE_STORAGE;
  const SFX = window.STRIKE_SFX;

  const hudStageName = document.getElementById("hud-stage-name");
  const hudShots = document.getElementById("hud-shots");
  const hudAgitCount = document.getElementById("hud-agit-count");
  const hudAlert = document.getElementById("hud-alert");
  const hudCombo = document.getElementById("hud-combo");

  const turnPill = document.getElementById("turn-pill");
  const turnHeroImg = document.getElementById("turn-hero-img");
  const turnHeroText = document.getElementById("turn-hero-text");
  const superPill = document.getElementById("super-pill");
  const superPillText = document.getElementById("super-pill-text");

  const btnOpenAgit = document.getElementById("btn-open-agit");
  const btnCloseAgit = document.getElementById("btn-close-agit");
  const btnAgitPlay = document.getElementById("btn-agit-play");
  const agitModal = document.getElementById("agit-modal");
  const agitProgressTxt = document.getElementById("agit-progress-txt");
  const agitTotalStars = document.getElementById("agit-total-stars");
  const agitDecorRow = document.getElementById("agit-decor-row");
  const agitHeroesRow = document.getElementById("agit-heroes-row");
  const agitDecorList = document.getElementById("agit-decor-list");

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
  const chestZone = document.getElementById("chest-zone");
  const btnTapChest = document.getElementById("btn-tap-chest");
  const chestEmoji = document.getElementById("chest-emoji");
  const chestLabel = document.getElementById("chest-label");
  const decorRewardBox = document.getElementById("decor-reward-box");
  const resultActions = document.getElementById("result-actions");

  const loaded = STORAGE.load();
  let saveState = loaded.state;
  let activeStageId = Math.min(saveState.unlockedStage, CFG.stages.length);
  let sceneRef = null;
  let chestTapStep = 0;
  let chestStageRef = null;
  let chestOpened = false;

  function refreshAgitBadge() {
    const ownedCount = CFG.agitDecorations.filter((d) => saveState.decorations && saveState.decorations[d.id]).length;
    hudAgitCount.textContent = `${ownedCount}/${CFG.agitDecorations.length}`;
  }

  function closeAllModals() {
    agitModal.hidden = true;
    mapModal.hidden = true;
    resultModal.hidden = true;
  }

  window.onStrikeHudUpdate = (info) => {
    hudStageName.textContent = info.stage.name;
    hudShots.textContent = info.shotsLeft;
    refreshAgitBadge();

    hudAlert.hidden = info.phase !== "enemy_turn";
    if (info.turnCombo >= 2 && info.phase === "striking") {
      hudCombo.hidden = false;
      hudCombo.textContent = info.turnCombo >= 4 ? `⚡ ${info.turnCombo} COMBO FEVER!!` : `🔥 ${info.turnCombo} COMBO!`;
    } else {
      hudCombo.hidden = true;
    }

    if (info.activeHero) {
      turnHeroImg.src = info.activeHero.imagePath;
      turnHeroImg.alt = info.activeHero.name;
      if (info.canTapAirSkill) {
        turnPill.classList.add("is-tap-ready");
        turnHeroText.textContent = `👆 지금 화면 탭! ${info.activeHero.airSkillName}`;
      } else {
        turnPill.classList.remove("is-tap-ready");
        turnHeroText.textContent = `${info.activeHero.name} · ${info.activeHero.trait}`;
      }
    }

    const pct = Math.min(100, Math.round(info.superCharge || 0));
    if (info.superReady) {
      superPill.classList.add("is-super-ready");
      superPillText.textContent = "⚡ SUPER READY!!";
    } else {
      superPill.classList.remove("is-super-ready");
      superPillText.textContent = `⚡ SUPER ${pct}%`;
    }
  };

  function handleChestTap() {
    if (chestOpened || !chestStageRef) return;
    SFX.unlock();
    chestTapStep += 1;

    if (chestTapStep < 3) {
      SFX.capsuleTap(chestTapStep);
      const tier = CFG.chestTiers[Math.min(chestTapStep, CFG.chestTiers.length - 1)];
      btnTapChest.className = "chest-btn" + (chestTapStep === 1 ? " tier-epic" : " tier-legend");
      chestEmoji.textContent = chestTapStep === 1 ? "💜🎁" : "🌟🎁🌟";
      chestLabel.textContent = `✨ ${tier.name} 등급업! 한 번 더 톡! (${chestTapStep}/3)`;
      return;
    }

    // 3번째 탭 -> 전설 상자 팡!! 개봉!
    chestOpened = true;
    SFX.capsuleOpen(3);
    const tier = CFG.chestTiers[2];
    STORAGE.addBonusStars(saveState, tier.bonusStars);
    refreshAgitBadge();

    chestZone.hidden = true;
    const dec = CFG.agitDecorations.find((d) => d.id === chestStageRef.decorId);
    decorRewardBox.hidden = false;
    decorRewardBox.innerHTML = dec
      ? `🎉 전설 상자 개봉! 보너스 ⭐+${tier.bonusStars}개!<br/>🏠 아지트에 <b>${dec.icon} ${dec.name}</b> 설치 완료!`
      : `🎉 전설 상자 개봉! 보너스 ⭐+${tier.bonusStars}개 획득!`;
    resultActions.hidden = false;
  }

  btnTapChest.addEventListener("click", handleChestTap);

  window.onStrikeBattleEnd = (res) => {
    const { won, stage, stars } = res;
    closeAllModals();
    decorRewardBox.hidden = true;

    if (won) {
      STORAGE.recordRescue(saveState, stage.id, stage.rescueId, stage.decorId, stars || 1);
      refreshAgitBadge();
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

      // 브롤스타즈식 3탭 별 상자 먼저 세팅!
      chestTapStep = 0;
      chestOpened = false;
      chestStageRef = stage;
      btnTapChest.className = "chest-btn";
      chestEmoji.textContent = "🎁";
      chestLabel.textContent = "⭐ 별 상자 3번 톡톡! (0/3)";
      chestZone.hidden = false;

      resultActions.innerHTML = "";
      if (stage.id < CFG.stages.length) {
        const bNext = document.createElement("button");
        bNext.type = "button";
        bNext.className = "btn-primary";
        bNext.textContent = `🚀 ${stage.id + 1}탄 구출 출발!`;
        bNext.addEventListener("click", () => startStage(stage.id + 1));
        resultActions.appendChild(bNext);
      }

      const bAgit = document.createElement("button");
      bAgit.type = "button";
      bAgit.textContent = "🏠 아지트 구경";
      bAgit.addEventListener("click", () => openAgitModal());
      resultActions.appendChild(bAgit);

      resultActions.hidden = true;
      resultModal.hidden = false;
      return;
    }

    chestZone.hidden = true;
    resultBadge.textContent = "🎯 샷을 다 썼어요!";
    resultStars.textContent = "💪";
    resultPortraitWrap.innerHTML = `<span class="result-portrait-emoji">🔒</span>`;
    resultTitle.textContent = "조금만 더 치면 감옥이 깨져요!";
    resultSub.textContent = "🔥 날아갈 때 화면을 탭하면 공중 스킬이 터져요! 💣폭탄도 노려보세요!";
    resultActions.innerHTML = "";
    const bRetry = document.createElement("button");
    bRetry.type = "button";
    bRetry.className = "btn-primary";
    bRetry.textContent = "🔄 바로 다시 구출하기!";
    bRetry.addEventListener("click", () => startStage(stage.id));
    resultActions.appendChild(bRetry);
    resultActions.hidden = false;
    resultModal.hidden = false;
  };

  // ===== 🏠 꼬룡이 4형제 아지트 파티룸 렌더링 =====
  function openAgitModal() {
    closeAllModals();
    const ownedCount = CFG.agitDecorations.filter((d) => saveState.decorations && saveState.decorations[d.id]).length;
    agitProgressTxt.textContent = `${ownedCount}/${CFG.agitDecorations.length}`;
    agitTotalStars.textContent = STORAGE.getTotalStars(saveState);

    agitDecorRow.innerHTML = "";
    CFG.agitDecorations.forEach((d) => {
      const owned = !!(saveState.decorations && saveState.decorations[d.id]);
      const el = document.createElement("div");
      el.className = "agit-prop" + (owned ? "" : " is-locked");
      el.innerHTML = `${d.icon}<span>${owned ? d.name.split(" ")[0] : `${d.stageId}탄`}</span>`;
      agitDecorRow.appendChild(el);
    });

    agitHeroesRow.innerHTML = "";
    CFG.heroes.forEach((h) => {
      const rescued = !!(saveState.rescued && saveState.rescued[h.id]);
      const actor = document.createElement("div");
      actor.className = "agit-hero-actor" + (rescued ? "" : " is-missing");
      actor.innerHTML = `
        <div class="agit-bubble">${rescued ? h.agitLine : "🔒 아직 갇혀 있어요!"}</div>
        <img src="${h.imagePath}" alt="${h.name}" />
      `;
      agitHeroesRow.appendChild(actor);
    });

    agitDecorList.innerHTML = "";
    CFG.agitDecorations.forEach((d) => {
      const owned = !!(saveState.decorations && saveState.decorations[d.id]);
      const item = document.createElement("div");
      item.className = "decor-item" + (owned ? " is-owned" : "");
      item.innerHTML = `
        <div class="decor-item-ico">${d.icon}</div>
        <div>
          <div class="decor-item-name">${owned ? `✅ ${d.name}` : `🔒 ${d.name} (${d.stageId}탄)`}</div>
          <div class="decor-item-desc">${d.desc}</div>
        </div>
      `;
      agitDecorList.appendChild(item);
    });

    agitModal.hidden = false;
  }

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

  // 하단 알약 클릭으로도 공중 스킬 발동 가능!
  turnPill.addEventListener("click", () => {
    if (sceneRef && sceneRef.phase === "striking") sceneRef.activateAirSkill();
  });

  btnOpenAgit.addEventListener("click", () => { SFX.unlock(); openAgitModal(); });
  btnCloseAgit.addEventListener("click", closeAllModals);
  btnAgitPlay.addEventListener("click", () => { closeAllModals(); startStage(Math.min(saveState.unlockedStage, CFG.stages.length)); });

  btnOpenMap.addEventListener("click", () => { SFX.unlock(); openMapModal(); });
  btnCloseMap.addEventListener("click", closeAllModals);
  btnRetry.addEventListener("click", () => { SFX.unlock(); startStage(activeStageId); });
  btnSfx.addEventListener("click", () => { btnSfx.textContent = SFX.toggleMute() ? "🔇" : "🔊"; });
  btnResetSave.addEventListener("click", () => {
    saveState = STORAGE.reset();
    activeStageId = 1;
    refreshAgitBadge();
    closeAllModals();
    startStage(1);
  });

  window.onStrikeSceneReady = (sc) => {
    sceneRef = sc;
    refreshAgitBadge();
    startStage(activeStageId);
  };

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-stage",
    width: window.innerWidth || CFG.viewport.width,
    height: window.innerHeight || CFG.viewport.height,
    transparent: false,
    backgroundColor: "#0f766e",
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
      superCharge: sceneRef ? sceneRef.superCharge : 0,
      turnCombo: sceneRef ? sceneRef.turnCombo : 0,
      airSkillsUsedTotal: sceneRef ? sceneRef.airSkillsUsedTotal : 0,
      enemyActionsTriggered: sceneRef ? sceneRef.enemyActionsTriggered : 0,
      gimmicksTriggered: sceneRef ? sceneRef.gimmicksTriggered : 0,
      activeHeroId: sceneRef ? sceneRef.getActiveHeroCfg().id : null,
      teamCount: sceneRef ? sceneRef.teamCfgs.length : 0,
      chestOpened,
    }),
    startStage,
    launch: (dx, dy) => (sceneRef ? sceneRef.launchBall(dx, dy) : false),
    tapSkill: () => (sceneRef ? sceneRef.activateAirSkill() : false),
    tapChest: handleChestTap,
    openAgit: openAgitModal,
    openMap: openMapModal,
    closeModals: closeAllModals,
    resetSave: () => {
      saveState = STORAGE.reset();
      activeStageId = 1;
      refreshAgitBadge();
      closeAllModals();
      startStage(1);
    },
  };
})();
