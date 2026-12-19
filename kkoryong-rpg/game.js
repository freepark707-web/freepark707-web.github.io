(() => {
  "use strict";

  const B = window.BALANCE;
  const TYPES = window.TYPES;
  const KKORYONGS = window.KKORYONGS;
  const STAGES = window.STAGES;
  const STORAGE = window.RPG_STORAGE;

  // ===== DOM 참조 =====
  const saveIndicator = document.getElementById("save-indicator");
  const tabMap = document.getElementById("tab-map");
  const tabDex = document.getElementById("tab-dex");
  const tabDexCount = document.getElementById("tab-dex-count");

  const viewMap = document.getElementById("view-map");
  const viewBattle = document.getElementById("view-battle");
  const viewDex = document.getElementById("view-dex");

  // Map DOM
  const activeAvatarEl = document.getElementById("active-avatar");
  const activeNameEl = document.getElementById("active-name");
  const activeTypeBadgeEl = document.getElementById("active-type-badge");
  const activeLevelEl = document.getElementById("active-level");
  const activeHpEl = document.getElementById("active-hp");
  const activeAtkEl = document.getElementById("active-atk");
  const activeEvolveHintEl = document.getElementById("active-evolve-hint");
  const activeExpFillEl = document.getElementById("active-exp-fill");
  const activeExpTextEl = document.getElementById("active-exp-text");
  const rosterCountLbl = document.getElementById("roster-count-lbl");
  const partyRosterList = document.getElementById("party-roster-list");
  const worldTitleEl = document.getElementById("world-title");
  const worldProgressEl = document.getElementById("world-progress");
  const stageListEl = document.getElementById("stage-list");
  const btnResetSave = document.getElementById("btn-reset-save");

  // Battle DOM
  const btnBattleBack = document.getElementById("btn-battle-back");
  const battleStageNameEl = document.getElementById("battle-stage-name");
  const battleTurnBadgeEl = document.getElementById("battle-turn-badge");
  const enemyCardEl = document.getElementById("enemy-card");
  const enemyNameEl = document.getElementById("enemy-name");
  const enemyTypeBadgeEl = document.getElementById("enemy-type-badge");
  const enemyLevelEl = document.getElementById("enemy-level");
  const enemyHpFillEl = document.getElementById("enemy-hp-fill");
  const enemyHpTextEl = document.getElementById("enemy-hp-text");
  const enemyAtkTextEl = document.getElementById("enemy-atk-text");
  const enemyAvatarEl = document.getElementById("enemy-avatar");
  const enemyDmgLayer = document.getElementById("enemy-dmg-layer");

  const battleMatchupPill = document.getElementById("battle-matchup-pill");
  const battleLogEl = document.getElementById("battle-log");

  const playerCardEl = document.getElementById("player-card");
  const playerNameEl = document.getElementById("player-name");
  const playerTypeBadgeEl = document.getElementById("player-type-badge");
  const playerLevelEl = document.getElementById("player-level");
  const playerHpFillEl = document.getElementById("player-hp-fill");
  const playerHpTextEl = document.getElementById("player-hp-text");
  const playerAtkTextEl = document.getElementById("player-atk-text");
  const playerAvatarEl = document.getElementById("player-avatar");
  const playerDmgLayer = document.getElementById("player-dmg-layer");

  const skillBtns = [
    document.getElementById("btn-skill-0"),
    document.getElementById("btn-skill-1"),
  ];
  const skillNameEls = [
    document.getElementById("skill-0-name"),
    document.getElementById("skill-1-name"),
  ];
  const skillTagEls = [
    document.getElementById("skill-0-tag"),
    document.getElementById("skill-1-tag"),
  ];
  const skillDescEls = [
    document.getElementById("skill-0-desc"),
    document.getElementById("skill-1-desc"),
  ];

  // Result Modal DOM
  const resultModal = document.getElementById("battle-result-modal");
  const resultBadgeEl = document.getElementById("result-badge");
  const resultAvatarEl = document.getElementById("result-avatar");
  const resultSummaryEl = document.getElementById("result-summary");
  const resultRewardsEl = document.getElementById("result-rewards");
  const resultActionsEl = document.getElementById("result-actions");

  // Dex DOM
  const dexProgressText = document.getElementById("dex-progress-text");
  const dexBarFill = document.getElementById("dex-bar-fill");
  const dexGrid = document.getElementById("dex-grid");

  // ===== 게임 상태 =====
  const loaded = STORAGE.load();
  let saveState = loaded.state;
  let currentView = "map"; // "map" | "battle" | "dex"
  let battle = null;
  let pendingTimer = null;

  // ===== 밸런스 계산 헬퍼 (모든 숫자는 BALANCE config 참조!) =====
  function getExpNeeded(level) {
    if (level >= B.maxLevel) return 0;
    if (B.expTable && typeof B.expTable[level] === "number") {
      return B.expTable[level];
    }
    return B.expFallbackBase + level * B.expFallbackStep;
  }

  function calcStats(speciesId, level) {
    const sp = KKORYONGS.get(speciesId);
    const lvOffset = Math.max(0, level - 1);
    return {
      maxHp: sp.baseHp + lvOffset * B.statGrowth.hpPerLevel,
      atk: sp.baseAtk + lvOffset * B.statGrowth.atkPerLevel,
    };
  }

  function getActiveUnit() {
    let unit = saveState.roster.find((r) => r.uid === saveState.activeUid);
    if (!unit) {
      unit = saveState.roster[0];
      saveState.activeUid = unit.uid;
    }
    return unit;
  }

  function persist(toastText = "💾 자동저장됨") {
    STORAGE.save(saveState);
    if (saveIndicator) {
      saveIndicator.textContent = toastText;
    }
  }

  // ===== 단일 아바타 로더 (나중에 AI 이미지 교체 시 여기 1곳에서 일괄 로드!) =====
  function renderKkoryongAvatar(container, speciesId, opts = {}) {
    if (!container) return;
    const sp = KKORYONGS.get(speciesId);
    const typeInfo = TYPES.get(sp.type);
    const silhouette = Boolean(opts.silhouette);

    container.innerHTML = "";
    container.dataset.speciesId = sp.id;
    container.dataset.imagePath = sp.imagePath || "";
    container.classList.toggle("is-silhouette", silhouette);

    if (silhouette) {
      container.style.background = "#334155";
      const q = document.createElement("span");
      q.className = "avatar-placeholder-emoji";
      q.textContent = "?";
      container.appendChild(q);
      return;
    }

    container.style.background = `radial-gradient(circle at 32% 28%, #ffffff55 0%, ${sp.placeholderColor} 48%, ${typeInfo.color} 100%)`;

    const buildPlaceholder = () => {
      container.innerHTML = "";
      const ico = document.createElement("span");
      ico.className = "avatar-placeholder-emoji";
      ico.textContent = typeInfo.icon;
      const nm = document.createElement("span");
      nm.className = "avatar-placeholder-name";
      nm.textContent = sp.name;
      container.appendChild(ico);
      container.appendChild(nm);
    };

    // config(balance.js)에서 useImageFiles=true로 바꾸면 kkoryong.js의 imagePath를 자동 로드!
    if (B.assets && B.assets.useImageFiles && sp.imagePath) {
      const img = document.createElement("img");
      img.className = "avatar-img";
      img.alt = sp.name;
      img.src = sp.imagePath;
      img.onerror = buildPlaceholder;
      container.appendChild(img);
    } else {
      buildPlaceholder();
    }
  }

  function applyTypeBadge(el, typeId) {
    if (!el) return;
    const t = TYPES.get(typeId);
    el.textContent = `${t.icon} ${t.name}`;
    el.style.background = t.bgColor;
    el.style.color = t.color;
  }

  // ===== 화면 전환 (맵 / 배틀 / 도감) =====
  function switchView(nextView) {
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    currentView = nextView;
    viewMap.hidden = nextView !== "map";
    viewBattle.hidden = nextView !== "battle";
    viewDex.hidden = nextView !== "dex";
    resultModal.hidden = true;

    tabMap.classList.toggle("is-active", nextView === "map");
    tabDex.classList.toggle("is-active", nextView === "dex");
    tabDexCount.textContent = `${saveState.dex.length}/${KKORYONGS.list.length}`;

    if (nextView === "map") renderMapView();
    if (nextView === "dex") renderDexView();
  }

  // ===== 화면 1: 스테이지 맵 렌더링 =====
  function renderMapView() {
    const unit = getActiveUnit();
    const sp = KKORYONGS.get(unit.speciesId);
    const stats = calcStats(unit.speciesId, unit.level);
    const needExp = getExpNeeded(unit.level);

    renderKkoryongAvatar(activeAvatarEl, unit.speciesId);
    activeNameEl.textContent = sp.name;
    applyTypeBadge(activeTypeBadgeEl, sp.type);
    activeLevelEl.textContent = `Lv.${unit.level}`;
    activeHpEl.textContent = String(stats.maxHp);
    activeAtkEl.textContent = String(stats.atk);

    if (sp.evolveTo && sp.evolveLevel) {
      const targetSp = KKORYONGS.get(sp.evolveTo);
      activeEvolveHintEl.textContent = `✨ Lv.${sp.evolveLevel} → ${targetSp.name}`;
      activeEvolveHintEl.hidden = false;
    } else {
      activeEvolveHintEl.textContent = "👑 최종 진화체";
      activeEvolveHintEl.hidden = false;
    }

    if (needExp > 0) {
      const pct = Math.min(100, Math.round((unit.exp / needExp) * 100));
      activeExpFillEl.style.width = `${pct}%`;
      activeExpTextEl.textContent = `EXP ${unit.exp} / ${needExp}`;
    } else {
      activeExpFillEl.style.width = "100%";
      activeExpTextEl.textContent = "MAX LEVEL";
    }

    // 보유 꼬룡이 리스트 (터치로 출전 교체)
    rosterCountLbl.textContent = `${saveState.roster.length}마리`;
    partyRosterList.innerHTML = "";
    saveState.roster.forEach((r) => {
      const rsp = KKORYONGS.get(r.speciesId);
      const rt = TYPES.get(rsp.type);
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "roster-chip" + (r.uid === unit.uid ? " is-selected" : "");
      chip.dataset.uid = r.uid;

      const av = document.createElement("div");
      av.className = "avatar-slot avatar-sm";
      renderKkoryongAvatar(av, r.speciesId);

      const meta = document.createElement("div");
      meta.className = "roster-chip-meta";
      meta.innerHTML = `
        <span class="roster-chip-name">${rsp.name}</span>
        <span class="roster-chip-sub">${rt.icon} Lv.${r.level}</span>
      `;
      chip.appendChild(av);
      chip.appendChild(meta);
      chip.addEventListener("click", () => {
        saveState.activeUid = r.uid;
        persist();
        renderMapView();
      });
      partyRosterList.appendChild(chip);
    });

    // 1월드 5스테이지 리스트 (엄격한 순차 해금!)
    worldTitleEl.textContent = STAGES.worldTitle;
    worldProgressEl.textContent = `해금 ${saveState.unlockedStage} / ${STAGES.list.length}`;
    stageListEl.innerHTML = "";

    STAGES.list.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const cleared = saveState.clearedStages.includes(st.id);
      const enemySp = KKORYONGS.get(st.enemyId);
      const enemyType = TYPES.get(enemySp.type);

      const card = document.createElement("button");
      card.type = "button";
      card.className = "stage-card"
        + (cleared ? " is-cleared" : unlocked && st.id === saveState.unlockedStage ? " is-current" : "");
      card.disabled = !unlocked;
      card.dataset.stageId = String(st.id);

      const av = document.createElement("div");
      av.className = "avatar-slot avatar-sm";
      renderKkoryongAvatar(av, st.enemyId, { silhouette: !unlocked });

      const body = document.createElement("div");
      body.className = "stage-card-body";
      const statusTxt = !unlocked ? "🔒 잠김" : cleared ? "✅ 클리어" : "⚔️ 도전!";
      body.innerHTML = `
        <div class="stage-card-top">
          <span class="stage-card-name">${st.name}</span>
          <span class="stage-status">${statusTxt}</span>
        </div>
        <div class="stage-card-sub">
          ${unlocked ? `야생 ${enemySp.name} (${enemyType.icon} ${enemyType.name} · Lv.${st.enemyLevel}) · EXP +${st.expReward}` : "이전 스테이지를 클리어하면 열립니다"}
        </div>
        ${unlocked ? `<div class="stage-card-hint">${st.hint}</div>` : ""}
      `;

      card.appendChild(av);
      card.appendChild(body);
      card.addEventListener("click", () => startStageBattle(st.id));
      stageListEl.appendChild(card);
    });

    tabDexCount.textContent = `${saveState.dex.length}/${KKORYONGS.list.length}`;
  }

  // ===== 화면 2: 턴제 배틀 엔진 =====
  function startStageBattle(stageId) {
    if (stageId > saveState.unlockedStage) return false;
    const stage = STAGES.get(stageId);
    if (!stage) return false;

    const unit = getActiveUnit();
    const pStats = calcStats(unit.speciesId, unit.level);
    const eStats = calcStats(stage.enemyId, stage.enemyLevel);

    battle = {
      stage,
      playerUid: unit.uid,
      playerSpeciesId: unit.speciesId,
      playerLevel: unit.level,
      playerMaxHp: pStats.maxHp,
      playerHp: pStats.maxHp,
      playerAtk: pStats.atk,
      playerCooldowns: [0, 0],

      enemySpeciesId: stage.enemyId,
      enemyLevel: stage.enemyLevel,
      enemyMaxHp: eStats.maxHp,
      enemyHp: eStats.maxHp,
      enemyAtk: eStats.atk,
      enemyCooldowns: [0, 0],

      turn: "player", // "player" | "enemy" | "done"
      turnCount: 1,
      caught: false,
      outcome: null,
      rewardSummary: null,
    };

    switchView("battle");
    renderBattleUI(`야생 ${KKORYONGS.get(stage.enemyId).name}(Lv.${stage.enemyLevel})가 나타났다! 스킬을 선택하세요.`);
    return true;
  }

  function calcDamage(attackerAtk, skill, defenderType) {
    const eff = TYPES.getMultiplier(skill.type, defenderType);
    const minV = B.combat.varianceMin;
    const maxV = B.combat.varianceMax;
    const randFactor = minV + Math.random() * (maxV - minV);
    const dmg = Math.max(B.combat.minDamage, Math.round(attackerAtk * skill.power * eff.mult * randFactor));
    return { dmg, eff };
  }

  function spawnDamagePopup(layerEl, dmg, relation) {
    if (!layerEl) return;
    const pop = document.createElement("div");
    pop.className = "dmg-float"
      + (relation === "advantage" ? " is-advantage" : relation === "disadvantage" ? " is-disadvantage" : "");
    pop.textContent = relation === "advantage"
      ? `-${dmg}!!`
      : relation === "disadvantage"
        ? `-${dmg}...`
        : `-${dmg}`;
    layerEl.appendChild(pop);
    setTimeout(() => pop.remove(), 880);
  }

  function triggerHitShake(cardEl) {
    if (!cardEl) return;
    cardEl.classList.remove("is-hit");
    void cardEl.offsetWidth;
    cardEl.classList.add("is-hit");
  }

  function renderBattleUI(logText) {
    if (!battle) return;
    const pSp = KKORYONGS.get(battle.playerSpeciesId);
    const eSp = KKORYONGS.get(battle.enemySpeciesId);
    const pType = TYPES.get(pSp.type);
    const eType = TYPES.get(eSp.type);

    battleStageNameEl.textContent = battle.stage.name;
    battleTurnBadgeEl.textContent = battle.turn === "player"
      ? `턴 ${battle.turnCount} · 내 턴`
      : battle.turn === "enemy"
        ? `턴 ${battle.turnCount} · 상대 턴`
        : "배틀 종료";
    battleTurnBadgeEl.classList.toggle("is-enemy-turn", battle.turn === "enemy");

    // 상대 카드
    renderKkoryongAvatar(enemyAvatarEl, battle.enemySpeciesId);
    enemyNameEl.textContent = eSp.name;
    applyTypeBadge(enemyTypeBadgeEl, eSp.type);
    enemyLevelEl.textContent = `Lv.${battle.enemyLevel}`;
    const ePct = Math.max(0, Math.round((battle.enemyHp / battle.enemyMaxHp) * 100));
    enemyHpFillEl.style.width = `${ePct}%`;
    enemyHpTextEl.textContent = `HP ${battle.enemyHp} / ${battle.enemyMaxHp}`;
    enemyAtkTextEl.textContent = `ATK ${battle.enemyAtk}`;

    // 내 카드
    renderKkoryongAvatar(playerAvatarEl, battle.playerSpeciesId);
    playerNameEl.textContent = pSp.name;
    applyTypeBadge(playerTypeBadgeEl, pSp.type);
    playerLevelEl.textContent = `Lv.${battle.playerLevel}`;
    const pPct = Math.max(0, Math.round((battle.playerHp / battle.playerMaxHp) * 100));
    playerHpFillEl.style.width = `${pPct}%`;
    playerHpFillEl.classList.toggle("is-low", pPct <= 30);
    playerHpTextEl.textContent = `HP ${battle.playerHp} / ${battle.playerMaxHp}`;
    playerAtkTextEl.textContent = `ATK ${battle.playerAtk}`;

    // 상성 배너
    const matchup = TYPES.getMultiplier(pSp.type, eSp.type);
    battleMatchupPill.className = "matchup-pill"
      + (matchup.relation === "advantage" ? " is-advantage" : matchup.relation === "disadvantage" ? " is-disadvantage" : "");
    if (matchup.relation === "advantage") {
      battleMatchupPill.textContent = `${pType.icon} ${pType.name} > ${eType.icon} ${eType.name} · 속성스킬 1.5배 유리!`;
    } else if (matchup.relation === "disadvantage") {
      battleMatchupPill.textContent = `${pType.icon} ${pType.name} < ${eType.icon} ${eType.name} · 속성 불리 (일반공격 추천!)`;
    } else {
      battleMatchupPill.textContent = `${pType.icon} ${pType.name} vs ${eType.icon} ${eType.name} · 동등한 상성 (1.0배)`;
    }

    if (logText) battleLogEl.textContent = logText;

    // 스킬 버튼 2개 렌더링
    pSp.skills.forEach((sk, idx) => {
      const btn = skillBtns[idx];
      const stype = TYPES.get(sk.type);
      const eff = TYPES.getMultiplier(sk.type, eSp.type);
      const cd = battle.playerCooldowns[idx] || 0;

      skillNameEls[idx].textContent = sk.name;
      if (cd > 0) {
        skillTagEls[idx].textContent = `⏳ 쿨타임 ${cd}턴`;
      } else if (eff.relation === "advantage") {
        skillTagEls[idx].textContent = `${stype.icon} ${stype.name} · 1.5배 유리!`;
      } else if (eff.relation === "disadvantage") {
        skillTagEls[idx].textContent = `${stype.icon} ${stype.name} · 0.5배 불리`;
      } else {
        skillTagEls[idx].textContent = `${stype.icon} ${stype.name} · 위력 ${sk.power}x`;
      }
      skillDescEls[idx].textContent = sk.desc;
      btn.disabled = battle.turn !== "player" || cd > 0;
    });
  }

  function decrementCooldowns(arr) {
    for (let i = 0; i < arr.length; i += 1) {
      if (arr[i] > 0) arr[i] -= 1;
    }
  }

  function usePlayerSkill(skillIdx) {
    if (!battle || battle.turn !== "player") return false;
    const pSp = KKORYONGS.get(battle.playerSpeciesId);
    const eSp = KKORYONGS.get(battle.enemySpeciesId);
    const skill = pSp.skills[skillIdx];
    if (!skill || (battle.playerCooldowns[skillIdx] || 0) > 0) return false;

    const { dmg, eff } = calcDamage(battle.playerAtk, skill, eSp.type);
    battle.enemyHp = Math.max(0, battle.enemyHp - dmg);

    decrementCooldowns(battle.playerCooldowns);
    if (skill.cooldown > 0) battle.playerCooldowns[skillIdx] = skill.cooldown;

    spawnDamagePopup(enemyDmgLayer, dmg, eff.relation);
    triggerHitShake(enemyCardEl);

    const effNote = eff.label ? ` ${eff.label}` : "";
    const msg = `${pSp.name}의 [${skill.name}]! ${eSp.name}에게 ${dmg} 데미지!${effNote}`;

    if (battle.enemyHp <= 0) {
      battle.turn = "done";
      battle.outcome = "win";
      renderBattleUI(`${msg} ${eSp.name} 쓰러졌다!`);
      pendingTimer = setTimeout(() => finalizeVictory(), B.combat.resultDelayMs);
      return true;
    }

    battle.turn = "enemy";
    renderBattleUI(msg);
    pendingTimer = setTimeout(() => executeEnemyTurn(), B.combat.enemyTurnDelayMs);
    return true;
  }

  function executeEnemyTurn() {
    if (!battle || battle.turn !== "enemy") return;
    const pSp = KKORYONGS.get(battle.playerSpeciesId);
    const eSp = KKORYONGS.get(battle.enemySpeciesId);

    // 간단 AI: 속성스킬 쿨타임이 비어 있으면 설정 확률로 속성스킬, 아니면 일반공격
    const canUseElem = (battle.enemyCooldowns[1] || 0) === 0;
    const chosenIdx = (canUseElem && Math.random() < B.combat.enemySkillChance) ? 1 : 0;
    const skill = eSp.skills[chosenIdx];

    const { dmg, eff } = calcDamage(battle.enemyAtk, skill, pSp.type);
    battle.playerHp = Math.max(0, battle.playerHp - dmg);

    decrementCooldowns(battle.enemyCooldowns);
    if (skill.cooldown > 0) battle.enemyCooldowns[chosenIdx] = skill.cooldown;

    spawnDamagePopup(playerDmgLayer, dmg, eff.relation);
    triggerHitShake(playerCardEl);

    const effNote = eff.label ? ` ${eff.label}` : "";
    const msg = `야생 ${eSp.name}의 [${skill.name}]! ${pSp.name}에게 ${dmg} 데미지!${effNote}`;

    if (battle.playerHp <= 0) {
      battle.turn = "done";
      battle.outcome = "lose";
      renderBattleUI(`${msg} ${pSp.name}가 쓰러졌다...`);
      pendingTimer = setTimeout(() => showDefeatModal(), B.combat.resultDelayMs);
      return;
    }

    battle.turnCount += 1;
    battle.turn = "player";
    renderBattleUI(msg);
  }

  // ===== 승리 처리: 경험치 -> 레벨업 -> 진화 -> 다음 스테이지 해금 + 잡기 UI =====
  function applyExpAndEvolution(unit, expGain) {
    const beforeLevel = unit.level;
    const beforeSpecies = unit.speciesId;
    let evolvedFrom = null;
    let evolvedTo = null;

    if (unit.level < B.maxLevel) {
      unit.exp += expGain;
      while (unit.level < B.maxLevel) {
        const need = getExpNeeded(unit.level);
        if (need <= 0 || unit.exp < need) break;
        unit.exp -= need;
        unit.level += 1;

        // 진화 체크!
        const curSp = KKORYONGS.get(unit.speciesId);
        if (curSp.evolveTo && curSp.evolveLevel && unit.level >= curSp.evolveLevel) {
          evolvedFrom = curSp.id;
          unit.speciesId = curSp.evolveTo;
          evolvedTo = curSp.evolveTo;
          if (!saveState.dex.includes(evolvedTo)) {
            saveState.dex.push(evolvedTo);
          }
        }
      }
      if (unit.level >= B.maxLevel) unit.exp = 0;
    }

    return {
      beforeLevel,
      afterLevel: unit.level,
      leveledUp: unit.level > beforeLevel,
      beforeSpecies,
      evolvedFrom,
      evolvedTo,
    };
  }

  function finalizeVictory() {
    if (!battle) return;
    const unit = getActiveUnit();
    const expGain = battle.stage.expReward;
    const growth = applyExpAndEvolution(unit, expGain);

    saveState.totalWins += 1;
    if (!saveState.clearedStages.includes(battle.stage.id)) {
      saveState.clearedStages.push(battle.stage.id);
    }

    let unlockedNewStage = null;
    if (B.capture.autoUnlockNextStage && battle.stage.id >= saveState.unlockedStage && battle.stage.id < STAGES.list.length) {
      saveState.unlockedStage = battle.stage.id + 1;
      unlockedNewStage = saveState.unlockedStage;
    }

    battle.rewardSummary = {
      expGain,
      growth,
      unlockedNewStage,
    };

    persist("💾 승리 저장됨!");
    showVictoryModal();
  }

  function catchWildKkoryong() {
    if (!battle || battle.outcome !== "win" || battle.caught) return false;
    battle.caught = true;

    const enemyId = battle.enemySpeciesId;
    const enemySp = KKORYONGS.get(enemyId);
    const isNewDex = !saveState.dex.includes(enemyId);
    if (isNewDex) {
      saveState.dex.push(enemyId);
    }

    const alreadyOwned = saveState.roster.some((r) => r.speciesId === enemyId);
    let addedToParty = false;
    if ((B.capture.allowDuplicateCatch || !alreadyOwned) && saveState.roster.length < B.capture.maxRosterSize) {
      const uid = `k_${saveState.nextUid++}`;
      saveState.roster.push({
        uid,
        speciesId: enemyId,
        level: battle.enemyLevel,
        exp: 0,
      });
      addedToParty = true;
    }
    saveState.totalCaught += 1;
    battle.catchResult = { enemyName: enemySp.name, isNewDex, addedToParty };

    persist("💾 포획 저장됨!");
    tabDexCount.textContent = `${saveState.dex.length}/${KKORYONGS.list.length}`;
    showVictoryModal();
    return true;
  }

  function showVictoryModal() {
    if (!battle || !battle.rewardSummary) return;
    const { expGain, growth, unlockedNewStage } = battle.rewardSummary;
    const enemySp = KKORYONGS.get(battle.enemySpeciesId);
    const activeSp = KKORYONGS.get(getActiveUnit().speciesId);

    resultBadgeEl.textContent = battle.caught ? `🎯 ${enemySp.name} 잡기 성공!` : "🎉 배틀 승리!";
    renderKkoryongAvatar(resultAvatarEl, growth.evolvedTo && battle.caught ? growth.evolvedTo : battle.enemySpeciesId);

    if (!battle.caught) {
      resultSummaryEl.textContent = `야생 ${enemySp.name}(Lv.${battle.enemyLevel})를 쓰러뜨렸습니다! 잡아서 동료와 도감에 추가하세요.`;
    } else {
      const cr = battle.catchResult;
      resultSummaryEl.textContent = cr.isNewDex
        ? `🎉 ${enemySp.name}를 포획해 도감(NEW!)과 파티에 등록했습니다!`
        : `🎯 ${enemySp.name}를 포획했습니다! (파티에서 출전 교체 가능)`;
    }

    resultRewardsEl.innerHTML = "";
    const addPill = (text, cls = "") => {
      const div = document.createElement("div");
      div.className = "reward-pill" + (cls ? ` ${cls}` : "");
      div.textContent = text;
      resultRewardsEl.appendChild(div);
    };

    addPill(`✨ 경험치 +${expGain} EXP (${activeSp.name} Lv.${growth.afterLevel})`);
    if (growth.leveledUp) {
      addPill(`⬆️ 레벨업! Lv.${growth.beforeLevel} → Lv.${growth.afterLevel}`, "is-highlight");
    }
    if (growth.evolvedTo) {
      const fromSp = KKORYONGS.get(growth.evolvedFrom);
      const toSp = KKORYONGS.get(growth.evolvedTo);
      addPill(`🌟 진화 달성!! ${fromSp.name} → ${toSp.name} (도감 자동 등록!)`, "is-evolve");
    }
    if (unlockedNewStage) {
      const nextSt = STAGES.get(unlockedNewStage);
      addPill(`🔓 다음 스테이지 해금: ${nextSt ? nextSt.name : `스테이지 ${unlockedNewStage}`}`, "is-highlight");
    }

    resultActionsEl.innerHTML = "";
    if (!battle.caught) {
      const catchBtn = document.createElement("button");
      catchBtn.type = "button";
      catchBtn.id = "btn-catch-wild";
      catchBtn.className = "action-btn is-catch";
      catchBtn.textContent = `🎯 야생 ${enemySp.name} 잡기! (도감 등록)`;
      catchBtn.addEventListener("click", catchWildKkoryong);
      resultActionsEl.appendChild(catchBtn);
    } else {
      const nextId = battle.stage.id + 1;
      if (nextId <= STAGES.list.length && nextId <= saveState.unlockedStage) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.id = "btn-next-stage";
        nextBtn.className = "action-btn is-primary";
        nextBtn.textContent = `🚀 다음 스테이지 (${nextId}) 도전!`;
        nextBtn.addEventListener("click", () => startStageBattle(nextId));
        resultActionsEl.appendChild(nextBtn);
      }
      const mapBtn = document.createElement("button");
      mapBtn.type = "button";
      mapBtn.id = "btn-result-map";
      mapBtn.className = "action-btn is-secondary";
      mapBtn.textContent = "🗺️ 스테이지 맵으로";
      mapBtn.addEventListener("click", () => switchView("map"));
      resultActionsEl.appendChild(mapBtn);
    }

    resultModal.hidden = false;
  }

  function showDefeatModal() {
    if (!battle) return;
    const pSp = KKORYONGS.get(battle.playerSpeciesId);
    resultBadgeEl.textContent = "💥 배틀 패배...";
    renderKkoryongAvatar(resultAvatarEl, battle.playerSpeciesId);
    resultSummaryEl.textContent = `${pSp.name}가 쓰러졌습니다. 이전 스테이지에서 레벨업하거나 유리한 속성의 꼬룡이로 교체해 보세요!`;
    resultRewardsEl.innerHTML = "";
    resultActionsEl.innerHTML = "";

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.id = "btn-retry-stage";
    retryBtn.className = "action-btn is-primary";
    retryBtn.textContent = "🔄 이 스테이지 재도전";
    retryBtn.addEventListener("click", () => startStageBattle(battle.stage.id));
    resultActionsEl.appendChild(retryBtn);

    const mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.id = "btn-defeat-map";
    mapBtn.className = "action-btn is-secondary";
    mapBtn.textContent = "🗺️ 맵으로 돌아가기";
    mapBtn.addEventListener("click", () => switchView("map"));
    resultActionsEl.appendChild(mapBtn);

    resultModal.hidden = false;
  }

  // ===== 화면 3: 도감 렌더링 (수집=표시 / 미수집=실루엣) =====
  function renderDexView() {
    const total = KKORYONGS.list.length;
    const ownedCount = saveState.dex.length;
    dexProgressText.textContent = `수집 ${ownedCount} / ${total}`;
    dexBarFill.style.width = `${Math.round((ownedCount / total) * 100)}%`;
    dexGrid.innerHTML = "";

    KKORYONGS.list.forEach((sp) => {
      const collected = saveState.dex.includes(sp.id);
      const t = TYPES.get(sp.type);

      const card = document.createElement("article");
      card.className = "dex-card" + (collected ? "" : " is-locked");
      card.dataset.speciesId = sp.id;
      card.dataset.collected = collected ? "1" : "0";

      const noEl = document.createElement("span");
      noEl.className = "dex-no";
      noEl.textContent = `No.${String(sp.dexNo).padStart(2, "0")}`;

      const av = document.createElement("div");
      av.className = "avatar-slot avatar-md";
      renderKkoryongAvatar(av, sp.id, { silhouette: !collected });

      const nameEl = document.createElement("div");
      nameEl.className = "dex-name";
      nameEl.textContent = collected ? sp.name : "???";

      card.appendChild(noEl);
      card.appendChild(av);
      card.appendChild(nameEl);

      if (collected) {
        const badge = document.createElement("span");
        badge.className = "type-badge";
        applyTypeBadge(badge, sp.type);

        const statsEl = document.createElement("div");
        statsEl.className = "dex-stats";
        statsEl.textContent = `기본 HP ${sp.baseHp} · 공격 ${sp.baseAtk}`;

        const evoEl = document.createElement("div");
        evoEl.className = "dex-evo";
        if (sp.evolveTo && sp.evolveLevel) {
          evoEl.textContent = `✨ Lv.${sp.evolveLevel} → ${KKORYONGS.get(sp.evolveTo).name}`;
        } else {
          evoEl.textContent = "👑 최종 형태";
        }

        const descEl = document.createElement("div");
        descEl.className = "dex-desc";
        descEl.textContent = sp.desc;

        card.appendChild(badge);
        card.appendChild(statsEl);
        card.appendChild(evoEl);
        card.appendChild(descEl);
      } else {
        const lockDesc = document.createElement("div");
        lockDesc.className = "dex-desc";
        lockDesc.textContent = "미수집 (배틀 포획 또는 진화로 획득)";
        card.appendChild(lockDesc);
      }

      dexGrid.appendChild(card);
    });
  }

  // ===== 이벤트 연결 =====
  tabMap.addEventListener("click", () => switchView("map"));
  tabDex.addEventListener("click", () => switchView("dex"));
  btnBattleBack.addEventListener("click", () => switchView("map"));
  skillBtns[0].addEventListener("click", () => usePlayerSkill(0));
  skillBtns[1].addEventListener("click", () => usePlayerSkill(1));

  btnResetSave.addEventListener("click", () => {
    if (window.confirm("진행도·보유 꼬룡이·도감을 모두 초기화하고 처음부터 시작할까요?")) {
      saveState = STORAGE.reset();
      switchView("map");
    }
  });

  // ===== QA 및 외부 디버깅용 핸들 =====
  window.KKORYONG_RPG = {
    getState: () => ({
      currentView,
      saveState: JSON.parse(JSON.stringify(saveState)),
      battle: battle ? JSON.parse(JSON.stringify(battle)) : null,
    }),
    startStage: startStageBattle,
    useSkill: usePlayerSkill,
    catchWild: catchWildKkoryong,
    switchView,
    resetSave: () => {
      saveState = STORAGE.reset();
      switchView("map");
    },
  };

  // 초기 진입 (저장 데이터 자동 이어하기!)
  if (loaded.resumed && saveIndicator) {
    saveIndicator.textContent = "💾 이어하기 완료";
  }
  switchView("map");
})();
