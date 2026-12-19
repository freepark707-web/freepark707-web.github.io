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

  const resTreasures = document.getElementById("res-treasures");
  const resCoins = document.getElementById("res-coins");
  const resStars = document.getElementById("res-stars");
  const powerupDot = document.getElementById("powerup-dot");

  const storyBanner = document.getElementById("story-banner");
  const storySpeaker = document.getElementById("story-speaker");
  const storyMain = document.getElementById("story-main");
  const storyVillain = document.getElementById("story-villain");
  const btnStoryOk = document.getElementById("btn-story-ok");

  const partyDock = document.getElementById("party-dock");
  const btnStrikeShot = document.getElementById("btn-strike-shot");
  const ssBtnLabel = document.getElementById("ss-btn-label");

  const btnOpenTreasure = document.getElementById("btn-open-treasure");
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
  const treasureShelf = document.getElementById("treasure-shelf");
  const mapStageList = document.getElementById("map-stage-list");
  const btnResetSave = document.getElementById("btn-reset-save");

  const resultModal = document.getElementById("result-modal");
  const resultBadge = document.getElementById("result-badge");
  const resultStars = document.getElementById("result-stars");
  const resultTitle = document.getElementById("result-title");
  const resultSub = document.getElementById("result-sub");
  const capsuleZone = document.getElementById("capsule-zone");
  const btnCapsuleTap = document.getElementById("btn-capsule-tap");
  const capsuleEmoji = document.getElementById("capsule-emoji");
  const capsuleTier = document.getElementById("capsule-tier");
  const capsulePrompt = document.getElementById("capsule-prompt");
  const resultRewards = document.getElementById("result-rewards");
  const resultActions = document.getElementById("result-actions");

  const loaded = STORAGE.load();
  let saveState = loaded.state;
  let activeStageId = Math.min(saveState.unlockedStage, CFG.stages.length);
  let sceneRef = null;
  let lastHud = null;
  let storyTimer = null;
  let pendingCapsule = null;

  function dismissStoryBanner() {
    if (storyTimer) { window.clearTimeout(storyTimer); storyTimer = null; }
    storyBanner.hidden = true;
  }
  window.dismissStoryBanner = dismissStoryBanner;

  function showStoryBanner(stage) {
    dismissStoryBanner();
    if (!stage || !stage.story) return;
    storySpeaker.textContent = stage.story.speaker;
    storyMain.textContent = stage.story.line;
    storyVillain.textContent = stage.story.villainLine;
    storyBanner.hidden = false;
    storyTimer = window.setTimeout(() => {
      dismissStoryBanner();
    }, 4400);
  }

  function closeAllModals() {
    powerupModal.hidden = true;
    mapModal.hidden = true;
    resultModal.hidden = true;
    pendingCapsule = null;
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
    const tCount = STORAGE.getTreasureCount(saveState);
    resTreasures.textContent = `${tCount}/${CFG.treasures.length}`;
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
      const isTurn = info.activeHeroId === h.id && info.phase !== "enemy_turn";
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

    hudComboBadge.classList.toggle("is-fever", !!info.feverActive);
    if (info.comboCount >= 2) {
      hudComboBadge.hidden = false;
      hudComboBadge.textContent = info.feverActive
        ? `🔥 ${info.comboCount} 콤보 피버!!`
        : `✨ ${info.comboCount} 콤보!`;
    } else {
      hudComboBadge.hidden = true;
    }

    hudHint.classList.toggle("is-danger", info.phase === "enemy_turn");
    const actCfg = CFG.heroes.find((h) => h.id === info.activeHeroId);
    if (info.phase === "enemy_turn") {
      hudHint.textContent = "⚡ 악당 반격 중!! 젤리 탄환과 보스 공격을 조심해요!";
    } else if (info.phase === "striking" && actCfg) {
      hudHint.textContent = `🚀 ${actCfg.name} 슝~! 💣폭탄·🍪벽돌을 깨고 친구와 합동기 팡팡!`;
    } else if (actCfg) {
      hudHint.textContent = `${actCfg.name} 차례! 빨간 경고(!) 악당부터 튕겨서 혼내주세요!`;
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

  // ===== 🎁 브롤스타즈 스타드롭 감성! 별 캡슐 3회 톡!톡! 터뜨리기 =====
  function renderCapsuleOrb() {
    if (!pendingCapsule) return;
    const tier = CFG.capsuleTiers[pendingCapsule.tierIdx];
    const emojis = ["🎁", "💙", "💜", "👑"];
    capsuleEmoji.textContent = emojis[pendingCapsule.tierIdx] || "🎁";
    capsuleTier.textContent = tier.name;
    btnCapsuleTap.style.borderColor = tier.color;
    const rem = 3 - pendingCapsule.taps;
    capsulePrompt.textContent = `손가락으로 톡! 터뜨려요! (${pendingCapsule.taps}/3 · ${rem}번 남음!)`;
  }

  function tapCapsule() {
    if (!pendingCapsule || pendingCapsule.opened) return false;
    SFX.unlock();
    pendingCapsule.taps += 1;

    // 톡! 할 때마다 일정 확률로 등급 업! (브롤스타즈 스타드롭 도파민!)
    if (pendingCapsule.taps < 3) {
      const roll = Math.random();
      if (roll < 0.65 && pendingCapsule.tierIdx < CFG.capsuleTiers.length - 1) {
        pendingCapsule.tierIdx += 1;
      }
      SFX.capsuleTap(pendingCapsule.taps + pendingCapsule.tierIdx);
      btnCapsuleTap.classList.add("is-pop");
      window.setTimeout(() => btnCapsuleTap.classList.remove("is-pop"), 120);
      renderCapsuleOrb();
      return true;
    }

    // 3번째 탭 -> 펑!! 오픈!!
    if (Math.random() < 0.4 && pendingCapsule.tierIdx < CFG.capsuleTiers.length - 1) {
      pendingCapsule.tierIdx += 1;
    }
    pendingCapsule.opened = true;
    const tier = CFG.capsuleTiers[pendingCapsule.tierIdx];
    SFX.capsuleOpen(pendingCapsule.tierIdx);

    saveState.coins += tier.bonusCoins;
    saveState.stars += tier.bonusStars;
    STORAGE.save(saveState);
    updateHeader();

    capsuleZone.hidden = true;

    const { stage, baseCoins, baseStars, treasureCfg, isNewTreasure } = pendingCapsule;
    const totalCoins = baseCoins + tier.bonusCoins;
    const totalStars = baseStars + tier.bonusStars;

    resultBadge.textContent = `${tier.name} 오픈!!`;
    resultSub.textContent = isNewTreasure && treasureCfg
      ? `🎉 [${treasureCfg.icon} ${treasureCfg.name}] 되찾기 성공! (${treasureCfg.buffDesc})`
      : `${tier.name}에서 보너스 간식 보상이 쏟아졌어요!`;

    const chips = [
      `<span class="reward-chip">💰 +${totalCoins} 코인</span>`,
      `<span class="reward-chip">⭐ +${totalStars} 별</span>`,
    ];
    if (treasureCfg) {
      chips.unshift(`<span class="reward-chip">${treasureCfg.icon} ${treasureCfg.name} ${isNewTreasure ? "NEW!" : "보유중"}</span>`);
    }
    resultRewards.innerHTML = chips.join("");
    renderVictoryActions(stage);
    return true;
  }

  function renderVictoryActions(stage) {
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
      bNext.textContent = `🚀 ${stage.id + 1}탄 모험 출발!`;
      bNext.addEventListener("click", () => startStage(stage.id + 1));
      resultActions.appendChild(bNext);
    } else {
      const bAgain = document.createElement("button");
      bAgain.type = "button";
      bAgain.textContent = "🏆 보물함 보러가기";
      bAgain.addEventListener("click", () => { closeAllModals(); openMapModal(); });
      resultActions.appendChild(bAgain);
    }
  }

  window.onStrikeBattleEnd = (res) => {
    const { won, stage, battleCoins, earnedStars } = res;
    dismissStoryBanner();

    if (won) {
      const tb = STORAGE.getTreasureBonuses(saveState);
      const baseCoins = Math.round((stage.rewards.coins + (battleCoins || 0)) * (1 + tb.coins));
      const newStarBonus = STORAGE.recordStageStars(saveState, stage.id, earnedStars || 1);
      const baseStars = stage.rewards.stars + newStarBonus;

      const treasureCfg = CFG.treasures.find((t) => t.id === stage.treasureId) || null;
      const isNewTreasure = treasureCfg ? STORAGE.unlockTreasure(saveState, treasureCfg.id) : false;

      saveState.coins += baseCoins;
      saveState.stars += baseStars;
      saveState.totalClears += 1;
      saveState.clearedStages[stage.id] = (saveState.clearedStages[stage.id] || 0) + 1;
      if (stage.id >= saveState.unlockedStage && stage.id < CFG.stages.length) {
        saveState.unlockedStage = stage.id + 1;
      }
      STORAGE.save(saveState);
      updateHeader();

      const starCount = earnedStars || 1;
      resultStars.textContent = "⭐".repeat(starCount) + "☆".repeat(3 - starCount);
      resultBadge.textContent = STORAGE.getTreasureCount(saveState) >= CFG.treasures.length && stage.id === CFG.stages.length
        ? "👑 5보물 대완성!! 황금 도넛 대잔치!!"
        : "🎉 스테이지 클리어!!";
      resultTitle.textContent = `${stage.name} 성공!`;
      resultSub.textContent = treasureCfg
        ? `${treasureCfg.icon} [${treasureCfg.name}]을 되찾았어요! 이제 보너스 별 캡슐을 터뜨려요!`
        : "보너스 별 캡슐을 3번 톡!톡! 터뜨려요!";

      pendingCapsule = {
        stage,
        baseCoins,
        baseStars,
        treasureCfg,
        isNewTreasure,
        taps: 0,
        tierIdx: starCount >= 3 ? 1 : 0, // 3별 클리어는 희귀 캡슐부터 시작!
        opened: false,
      };
      capsuleZone.hidden = false;
      renderCapsuleOrb();
      resultRewards.innerHTML = "";
      resultActions.innerHTML = "";
      resultModal.hidden = false;
      return;
    }

    const consolation = Math.max(35, (battleCoins || 0) + 25);
    saveState.coins += consolation;
    STORAGE.save(saveState);
    updateHeader();

    pendingCapsule = null;
    capsuleZone.hidden = true;
    resultStars.textContent = "💪";
    resultBadge.textContent = "조금만 더 힘내자!";
    resultTitle.textContent = "악당 반격에 당했어요! 파워업하고 복수하자!";
    resultSub.textContent = "모은 코인으로 꼬룡이를 레벨업하고, 빨간 경고(!) 악당부터 튕겨보세요!";
    resultRewards.innerHTML = `<span class="reward-chip">💰 +${consolation} 응원 코인!</span>`;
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

    // 🏆 뚱룡이 간식 5보물 진열장 렌더
    treasureShelf.innerHTML = "";
    CFG.treasures.forEach((tr) => {
      const owned = !!(saveState.treasures && saveState.treasures[tr.id]);
      const slot = document.createElement("div");
      slot.className = "treasure-slot" + (owned ? " is-owned" : "");
      slot.innerHTML = `
        <div class="treasure-icon">${owned ? tr.icon : "🔒"}</div>
        <div class="treasure-name">${tr.name}</div>
        <div class="treasure-buff">${owned ? tr.buffDesc : `${tr.stageId}탄 클리어 시 회수`}</div>
      `;
      treasureShelf.appendChild(slot);
    });

    // 🗺️ 5스테이지 목록 (보물 아이콘 + ⭐⭐⭐ 표시!)
    mapStageList.innerHTML = "";
    CFG.stages.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const bestStars = (saveState.stageStars && saveState.stageStars[st.id]) || 0;
      const tr = CFG.treasures.find((t) => t.id === st.treasureId);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "stage-card" + (!unlocked ? " is-locked" : "") + (st.id === activeStageId ? " is-active" : "");
      card.disabled = !unlocked;
      card.innerHTML = `
        <div>
          <div class="pu-name">${unlocked ? `${tr ? tr.icon : ""} ${st.name}` : `🔒 ${st.name}`}</div>
          <div class="pu-sub">보상: 💰${st.rewards.coins} + ⭐${st.rewards.stars} + 🎁캡슐</div>
        </div>
        <span style="font-size:12px;font-weight:900;color:${bestStars > 0 ? "#d97706" : "#059669"}">
          ${bestStars > 0 ? "⭐".repeat(bestStars) + "☆".repeat(3 - bestStars) : unlocked ? "출발!" : "잠김"}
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
    const stCfg = CFG.stages.find((s) => s.id === id);
    if (sceneRef) sceneRef.loadStage(id, saveState);
    if (stCfg) showStoryBanner(stCfg);
    return true;
  }

  btnStoryOk.addEventListener("click", () => { SFX.unlock(); dismissStoryBanner(); });
  btnCapsuleTap.addEventListener("click", tapCapsule);
  btnStrikeShot.addEventListener("click", () => { SFX.unlock(); if (sceneRef) sceneRef.toggleStrikeShot(); });
  btnOpenTreasure.addEventListener("click", () => { SFX.unlock(); openMapModal(); });
  btnOpenPowerup.addEventListener("click", () => { SFX.unlock(); openPowerupModal(); });
  btnClosePowerup.addEventListener("click", closeAllModals);
  btnOpenMap.addEventListener("click", () => { SFX.unlock(); openMapModal(); });
  btnCloseMap.addEventListener("click", closeAllModals);
  btnRetry.addEventListener("click", () => { SFX.unlock(); startStage(activeStageId); });
  btnSfx.addEventListener("click", () => { btnSfx.textContent = SFX.toggleMute() ? "🔇" : "🔊"; });
  btnResetSave.addEventListener("click", () => { saveState = STORAGE.reset(); activeStageId = 1; closeAllModals(); startStage(1); });

  window.onStrikeSceneReady = (sc) => {
    sceneRef = sc;
    startStage(activeStageId);
  };

  // Matter.js 제거 -> 순수 60fps 결정론적 탄성 물리 (멈춤 버그 0%!)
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
      feverActive: sceneRef ? sceneRef.feverActive : false,
      partyHp: sceneRef ? sceneRef.partyHp : 0,
      partyMaxHp: sceneRef ? sceneRef.partyMaxHp : 0,
      aliveEnemies: sceneRef ? sceneRef.enemies.filter((e) => !e.dead).length : 0,
      enemyAttacksTriggered: sceneRef ? sceneRef.enemyAttacksTriggered : 0,
      gimmicksTriggered: sceneRef ? sceneRef.gimmicksTriggered : 0,
      treasuresCount: STORAGE.getTreasureCount(saveState),
      activeHeroId: sceneRef && sceneRef.getActiveHero() ? sceneRef.getActiveHero().id : null,
      capsuleOpenPending: !!(pendingCapsule && !pendingCapsule.opened),
    }),
    startStage,
    launch: (dx, dy) => (sceneRef ? sceneRef.launchActiveHero(dx, dy) : false),
    toggleSS: () => (sceneRef ? sceneRef.toggleStrikeShot() : false),
    tapCapsule,
    openPowerup: openPowerupModal,
    openMap: openMapModal,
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
    resetSave: () => { saveState = STORAGE.reset(); activeStageId = 1; closeAllModals(); startStage(1); },
  };
})();
