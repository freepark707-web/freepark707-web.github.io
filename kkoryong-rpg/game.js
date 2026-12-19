(() => {
  "use strict";

  const B = window.BALANCE;
  const TYPES = window.TYPES;
  const KKORYONGS = window.KKORYONGS;
  const STAGES = window.STAGES;
  const STORAGE = window.RPG_STORAGE;
  const SFX = window.RPG_SFX || {
    click: () => {}, hit: () => {}, throwBall: () => {},
    victory: () => {}, levelUp: () => {}, evolve: () => {}, defeat: () => {},
    isEnabled: () => true, toggle: () => true,
  };

  // ===== DOM 참조 =====
  const saveIndicator = document.getElementById("save-indicator");
  const btnSfx = document.getElementById("btn-sfx");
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
  const mapHintRibbon = document.getElementById("map-hint-ribbon");
  const btnResetSave = document.getElementById("btn-reset-save");

  // Battle DOM
  const battleStageEl = document.getElementById("battle-stage");
  const btnBattleBack = document.getElementById("btn-battle-back");
  const battleStageNameEl = document.getElementById("battle-stage-name");
  const battleTurnBadgeEl = document.getElementById("battle-turn-badge");
  const enemyNameEl = document.getElementById("enemy-name");
  const enemyTypeBadgeEl = document.getElementById("enemy-type-badge");
  const enemyLevelEl = document.getElementById("enemy-level");
  const enemyHpFillEl = document.getElementById("enemy-hp-fill");
  const enemyHpTextEl = document.getElementById("enemy-hp-text");
  const enemyAtkTextEl = document.getElementById("enemy-atk-text");
  const enemyAvatarEl = document.getElementById("enemy-avatar");
  const enemyVfxLayer = document.getElementById("enemy-vfx-layer");
  const enemyDmgLayer = document.getElementById("enemy-dmg-layer");

  const crystalFxEl = document.getElementById("crystal-fx");
  const battleMatchupPill = document.getElementById("battle-matchup-pill");
  const battleLogEl = document.getElementById("battle-log");

  const playerNameEl = document.getElementById("player-name");
  const playerTypeBadgeEl = document.getElementById("player-type-badge");
  const playerLevelEl = document.getElementById("player-level");
  const playerHpFillEl = document.getElementById("player-hp-fill");
  const playerHpTextEl = document.getElementById("player-hp-text");
  const playerAtkTextEl = document.getElementById("player-atk-text");
  const battlePlayerExpFillEl = document.getElementById("battle-player-exp-fill");
  const playerAvatarEl = document.getElementById("player-avatar");
  const playerVfxLayer = document.getElementById("player-vfx-layer");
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
  let currentView = "map";
  let battle = null;
  let pendingTimer = null;

  // ===== 밸런스 계산 (전부 BALANCE config 참조!) =====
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

  function persist(toastText = "💾 저장됨") {
    STORAGE.save(saveState);
    if (saveIndicator) saveIndicator.textContent = toastText;
  }

  // ===== 단일 오리지널 꼬룡이 스프라이트 로더 =====
  function renderKkoryongAvatar(container, speciesId, opts = {}) {
    if (!container) return;
    const sp = KKORYONGS.get(speciesId);
    const typeInfo = TYPES.get(sp.type);
    const silhouette = Boolean(opts.silhouette);

    container.innerHTML = "";
    container.dataset.speciesId = sp.id;
    container.dataset.imagePath = sp.imagePath || "";
    container.classList.toggle("is-awakened", Boolean(sp.isAwakened && !silhouette));

    const buildFallback = () => {
      container.innerHTML = "";
      const circle = document.createElement("div");
      circle.style.cssText = `width:100%;height:100%;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:${silhouette ? "#334155" : sp.placeholderColor};color:#fff;font-weight:900;font-size:11px;`;
      circle.textContent = silhouette ? "?" : `${typeInfo.icon} ${sp.name}`;
      container.appendChild(circle);
    };

    if (B.assets && B.assets.useImageFiles && sp.imagePath) {
      const img = document.createElement("img");
      img.className = "sprite-img" + (silhouette ? " is-silhouette" : "");
      img.alt = silhouette ? "미수집 꼬룡이" : sp.name;
      img.src = sp.imagePath;
      img.onerror = buildFallback;
      container.appendChild(img);

      // 각성 황금꼬룡이 전용 황금 왕관 (원본 이미지 위 UI 장식!)
      if (sp.isAwakened && !silhouette) {
        const crown = document.createElement("span");
        crown.className = "awakened-crown";
        crown.textContent = "👑";
        container.appendChild(crown);
      }
    } else {
      buildFallback();
    }
  }

  function applyTypeBadge(el, typeId) {
    if (!el) return;
    const t = TYPES.get(typeId);
    el.textContent = `${t.icon} ${t.name}`;
    el.style.background = t.bgColor;
    el.style.color = t.color;
  }

  function setHpBarClass(fillEl, pct) {
    if (!fillEl) return;
    fillEl.style.width = `${pct}%`;
    fillEl.classList.toggle("is-mid", pct <= 50 && pct > 25);
    fillEl.classList.toggle("is-low", pct <= 25);
  }

  // ===== 화면 전환 =====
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
    if (crystalFxEl) crystalFxEl.hidden = true;

    tabMap.classList.toggle("is-active", nextView === "map");
    tabDex.classList.toggle("is-active", nextView === "dex");
    tabDexCount.textContent = `${saveState.dex.length}/${KKORYONGS.list.length}`;

    if (nextView === "map") renderMapView();
    if (nextView === "dex") renderDexView();
  }

  // ===== 화면 1: 포켓몬 어드벤처 2D 월드맵 렌더링 =====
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
    } else {
      activeEvolveHintEl.textContent = sp.isAwakened ? "👑 전설 각성체" : "⭐ 성장 파트너";
    }

    if (needExp > 0) {
      const pct = Math.min(100, Math.round((unit.exp / needExp) * 100));
      activeExpFillEl.style.width = `${pct}%`;
      activeExpTextEl.textContent = `EXP ${unit.exp}/${needExp}`;
    } else {
      activeExpFillEl.style.width = "100%";
      activeExpTextEl.textContent = "MAX LV";
    }

    // 보유 꼬룡이 파티 교체 바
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
      av.className = "sprite-box sprite-sm";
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
        SFX.click();
        saveState.activeUid = r.uid;
        persist();
        renderMapView();
      });
      partyRosterList.appendChild(chip);
    });

    // 2D 모험 섬 지형 위 5개 스테이지 노드 배치
    worldTitleEl.textContent = `🌍 ${STAGES.worldTitle}`;
    worldProgressEl.textContent = `해금 ${saveState.unlockedStage} / ${STAGES.list.length}`;
    stageListEl.innerHTML = "";

    const focusStage = STAGES.get(saveState.unlockedStage) || STAGES.list[0];
    if (mapHintRibbon && focusStage) {
      mapHintRibbon.textContent = `💡 ${focusStage.name}: ${focusStage.hint}`;
    }

    STAGES.list.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const cleared = saveState.clearedStages.includes(st.id);
      const isCurrent = unlocked && st.id === saveState.unlockedStage && !cleared;
      const enemySp = KKORYONGS.get(st.enemyId);
      const enemyType = TYPES.get(enemySp.type);

      const node = document.createElement("button");
      node.type = "button";
      node.className = "map-node stage-card"
        + (isCurrent ? " is-current" : "")
        + (cleared ? " is-cleared" : "")
        + (st.isBoss ? " is-boss" : "")
        + (!unlocked ? " is-locked" : "");
      node.disabled = !unlocked;
      node.dataset.stageId = String(st.id);
      node.style.left = `${st.mapPos.x}%`;
      node.style.top = `${st.mapPos.y}%`;

      const disc = document.createElement("div");
      disc.className = "node-disc";
      if (unlocked) {
        const img = document.createElement("img");
        img.className = "node-sprite";
        img.src = enemySp.imagePath;
        img.alt = enemySp.name;
        disc.appendChild(img);
        if (cleared) {
          const chk = document.createElement("span");
          chk.className = "node-clear-badge";
          chk.textContent = "✓";
          disc.appendChild(chk);
        }
      } else {
        const lock = document.createElement("span");
        lock.className = "node-lock-ico";
        lock.textContent = "🔒";
        disc.appendChild(lock);
      }

      const lbl = document.createElement("span");
      lbl.className = "node-label";
      lbl.textContent = unlocked
        ? `${st.id}. ${st.shortName} ${enemyType.icon}Lv.${st.enemyLevel}`
        : `🔒 ${st.id}. ${st.shortName}`;

      node.appendChild(disc);
      node.appendChild(lbl);
      node.addEventListener("click", () => {
        SFX.click();
        startStageBattle(st.id);
      });
      stageListEl.appendChild(node);
    });

    tabDexCount.textContent = `${saveState.dex.length}/${KKORYONGS.list.length}`;
  }

  // ===== 화면 2: 정통 포켓몬 턴제 배틀 =====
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

      turn: "player",
      turnCount: 1,
      caught: false,
      catching: false,
      outcome: null,
      rewardSummary: null,
    };

    switchView("battle");
    enemyAvatarEl.classList.remove("is-captured");
    if (battleStageEl) battleStageEl.dataset.theme = stage.bgTheme || "meadow";
    renderBattleUI(`숲속에서 야생 ${KKORYONGS.get(stage.enemyId).name}(Lv.${stage.enemyLevel})를 만났다! 출격, ${KKORYONGS.get(unit.speciesId).name}!`);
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

  function spawnSkillVfx(vfxLayer, skillType) {
    if (!vfxLayer) return;
    const fx = document.createElement("div");
    fx.className = `skill-burst is-${skillType || "normal"}`;
    vfxLayer.appendChild(fx);
    setTimeout(() => fx.remove(), 460);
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
    setTimeout(() => pop.remove(), 940);
  }

  function playCombatAnim(attackerEl, defenderEl, isPlayerAttack) {
    const lungeCls = isPlayerAttack ? "is-lunge-player" : "is-lunge-enemy";
    if (attackerEl) {
      attackerEl.classList.remove("is-lunge-player", "is-lunge-enemy", "is-hit");
      void attackerEl.offsetWidth;
      attackerEl.classList.add(lungeCls);
      setTimeout(() => attackerEl.classList.remove(lungeCls), 350);
    }
    if (defenderEl) {
      defenderEl.classList.remove("is-hit");
      void defenderEl.offsetWidth;
      defenderEl.classList.add("is-hit");
      setTimeout(() => defenderEl.classList.remove("is-hit"), 360);
    }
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

    // 상대 플레이트 & 스프라이트
    if (enemyAvatarEl.dataset.speciesId !== battle.enemySpeciesId) {
      renderKkoryongAvatar(enemyAvatarEl, battle.enemySpeciesId);
    }
    enemyNameEl.textContent = eSp.name;
    applyTypeBadge(enemyTypeBadgeEl, eSp.type);
    enemyLevelEl.textContent = `Lv.${battle.enemyLevel}`;
    const ePct = Math.max(0, Math.round((battle.enemyHp / battle.enemyMaxHp) * 100));
    setHpBarClass(enemyHpFillEl, ePct);
    enemyHpTextEl.textContent = `${battle.enemyHp} / ${battle.enemyMaxHp}`;
    enemyAtkTextEl.textContent = `ATK ${battle.enemyAtk}`;

    // 내 플레이트 & 스프라이트
    if (playerAvatarEl.dataset.speciesId !== battle.playerSpeciesId) {
      renderKkoryongAvatar(playerAvatarEl, battle.playerSpeciesId);
    }
    playerNameEl.textContent = pSp.name;
    applyTypeBadge(playerTypeBadgeEl, pSp.type);
    playerLevelEl.textContent = `Lv.${battle.playerLevel}`;
    const pPct = Math.max(0, Math.round((battle.playerHp / battle.playerMaxHp) * 100));
    setHpBarClass(playerHpFillEl, pPct);
    playerHpTextEl.textContent = `${battle.playerHp} / ${battle.playerMaxHp}`;
    playerAtkTextEl.textContent = `ATK ${battle.playerAtk}`;

    const unit = getActiveUnit();
    const needExp = getExpNeeded(unit.level);
    if (battlePlayerExpFillEl) {
      const expPct = needExp > 0 ? Math.min(100, Math.round((unit.exp / needExp) * 100)) : 100;
      battlePlayerExpFillEl.style.width = `${expPct}%`;
    }

    // 상성 배지
    const matchup = TYPES.getMultiplier(pSp.type, eSp.type);
    battleMatchupPill.className = "matchup-tag"
      + (matchup.relation === "advantage" ? " is-advantage" : matchup.relation === "disadvantage" ? " is-disadvantage" : "");
    if (matchup.relation === "advantage") {
      battleMatchupPill.textContent = `${pType.icon} ${pType.name} > ${eType.icon} ${eType.name} · 속성스킬 1.5배 유리!`;
    } else if (matchup.relation === "disadvantage") {
      battleMatchupPill.textContent = `${pType.icon} ${pType.name} < ${eType.icon} ${eType.name} · 상성 불리 (일반공격 유리!)`;
    } else {
      battleMatchupPill.textContent = `${pType.icon} ${pType.name} vs ${eType.icon} ${eType.name} · 동등 상성 (1.0배)`;
    }

    if (logText) battleLogEl.textContent = logText;

    // 2개 스킬 버튼 (속성 컬러 3D 입체 게임 버튼!)
    pSp.skills.forEach((sk, idx) => {
      const btn = skillBtns[idx];
      const stype = TYPES.get(sk.type);
      const eff = TYPES.getMultiplier(sk.type, eSp.type);
      const cd = battle.playerCooldowns[idx] || 0;

      btn.dataset.type = sk.type;
      skillNameEls[idx].textContent = sk.name;
      if (cd > 0) {
        skillTagEls[idx].textContent = `⏳ 쿨타임 ${cd}턴`;
      } else if (eff.relation === "advantage") {
        skillTagEls[idx].textContent = `${stype.icon} ${stype.name} · 1.5배 유리!!`;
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

    SFX.hit(eff.relation);
    playCombatAnim(playerAvatarEl, enemyAvatarEl, true);
    spawnSkillVfx(enemyVfxLayer, skill.type);
    spawnDamagePopup(enemyDmgLayer, dmg, eff.relation);

    const effNote = eff.label ? ` ${eff.label}` : "";
    const msg = `${pSp.name}의 [${skill.name}]! ${eSp.name}에게 ${dmg} 데미지!${effNote}`;

    if (battle.enemyHp <= 0) {
      battle.turn = "done";
      battle.outcome = "win";
      renderBattleUI(`${msg} 야생 ${eSp.name}가 쓰러졌다!`);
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

    const canUseElem = (battle.enemyCooldowns[1] || 0) === 0;
    const chosenIdx = (canUseElem && Math.random() < B.combat.enemySkillChance) ? 1 : 0;
    const skill = eSp.skills[chosenIdx];

    const { dmg, eff } = calcDamage(battle.enemyAtk, skill, pSp.type);
    battle.playerHp = Math.max(0, battle.playerHp - dmg);

    decrementCooldowns(battle.enemyCooldowns);
    if (skill.cooldown > 0) battle.enemyCooldowns[chosenIdx] = skill.cooldown;

    SFX.hit(eff.relation);
    playCombatAnim(enemyAvatarEl, playerAvatarEl, false);
    spawnSkillVfx(playerVfxLayer, skill.type);
    spawnDamagePopup(playerDmgLayer, dmg, eff.relation);

    const effNote = eff.label ? ` ${eff.label}` : "";
    const msg = `야생 ${eSp.name}의 [${skill.name}]! ${pSp.name}에게 ${dmg} 데미지!${effNote}`;

    if (battle.playerHp <= 0) {
      battle.turn = "done";
      battle.outcome = "lose";
      renderBattleUI(`${msg} ${pSp.name}가 지쳐 쓰러졌다...`);
      pendingTimer = setTimeout(() => showDefeatModal(), B.combat.resultDelayMs);
      return;
    }

    battle.turnCount += 1;
    battle.turn = "player";
    renderBattleUI(msg);
  }

  // ===== 승리 / 경험치 / 레벨업 / 진화 / 드래곤볼 포획 =====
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

    battle.rewardSummary = { expGain, growth, unlockedNewStage };
    if (growth.evolvedTo) SFX.evolve();
    else if (growth.leveledUp) SFX.levelUp();
    else SFX.victory();

    persist("💾 승리 저장!");
    showVictoryModal();
  }

  function catchWildKkoryong() {
    if (!battle || battle.outcome !== "win" || battle.caught || battle.catching) return false;
    battle.catching = true;
    resultModal.hidden = true;

    // 오리지널 꼬룡이 크리스탈 영입 애니메이션!
    SFX.throwBall();
    const enemySp = KKORYONGS.get(battle.enemySpeciesId);
    battleLogEl.textContent = `반짝이는 꼬룡이 알 크리스탈 발사! ${enemySp.name}와 친구가 되는 중...`;
    if (crystalFxEl) {
      crystalFxEl.hidden = false;
      const orb = crystalFxEl.querySelector(".dragon-crystal-orb");
      if (orb) {
        orb.style.animation = "none";
        void orb.offsetWidth;
        orb.style.animation = "";
      }
    }
    setTimeout(() => {
      if (enemyAvatarEl) enemyAvatarEl.classList.add("is-captured");
    }, 360);

    // 실제 포획 상태 즉시 반영 (새로고침해도 유실 ZERO!)
    battle.caught = true;
    const enemyId = battle.enemySpeciesId;
    const isNewDex = !saveState.dex.includes(enemyId);
    if (isNewDex) saveState.dex.push(enemyId);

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
    persist("💾 영입 완료!");
    tabDexCount.textContent = `${saveState.dex.length}/${KKORYONGS.list.length}`;

    pendingTimer = setTimeout(() => {
      battle.catching = false;
      if (crystalFxEl) crystalFxEl.hidden = true;
      showVictoryModal();
    }, B.combat.catchAnimMs || 900);
    return true;
  }

  function showVictoryModal() {
    if (!battle || !battle.rewardSummary) return;
    const { expGain, growth, unlockedNewStage } = battle.rewardSummary;
    const enemySp = KKORYONGS.get(battle.enemySpeciesId);
    const activeSp = KKORYONGS.get(getActiveUnit().speciesId);

    resultBadgeEl.textContent = battle.caught ? `✨ ${enemySp.name} 영입 성공!!` : "🎉 야생 배틀 승리!";
    renderKkoryongAvatar(resultAvatarEl, growth.evolvedTo && battle.caught ? growth.evolvedTo : battle.enemySpeciesId);

    if (!battle.caught) {
      resultSummaryEl.textContent = `야생 ${enemySp.name}(Lv.${battle.enemyLevel})를 이겼습니다! 꼬룡이 알 크리스탈로 친구가 되어 도감에 등록하세요.`;
    } else {
      const cr = battle.catchResult;
      resultSummaryEl.textContent = cr.isNewDex
        ? `📖 NEW! ${enemySp.name}가 꼬룡이 도감과 내 파티에 등록되었습니다!`
        : `✨ ${enemySp.name}를 영입했습니다! 모험맵 하단에서 출전 교체할 수 있어요.`;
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
      addPill(`👑 각성 진화!! ${fromSp.name} → ${toSp.name} (도감 등록!)`, "is-evolve");
    }
    if (unlockedNewStage) {
      const nextSt = STAGES.get(unlockedNewStage);
      addPill(`🔓 새 지역 해금: ${nextSt ? nextSt.name : `스테이지 ${unlockedNewStage}`}`, "is-highlight");
    }

    resultActionsEl.innerHTML = "";
    if (!battle.caught) {
      const catchBtn = document.createElement("button");
      catchBtn.type = "button";
      catchBtn.id = "btn-catch-wild";
      catchBtn.className = "action-btn is-catch";
      catchBtn.textContent = `🥚 꼬룡이 크리스탈로 ${enemySp.name} 잡기!`;
      catchBtn.addEventListener("click", catchWildKkoryong);
      resultActionsEl.appendChild(catchBtn);
    } else {
      const nextId = battle.stage.id + 1;
      if (nextId <= STAGES.list.length && nextId <= saveState.unlockedStage) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.id = "btn-next-stage";
        nextBtn.className = "action-btn is-primary";
        nextBtn.textContent = `⚔️ 다음 스테이지 (${nextId}) 도전!`;
        nextBtn.addEventListener("click", () => {
          SFX.click();
          startStageBattle(nextId);
        });
        resultActionsEl.appendChild(nextBtn);
      }
      const mapBtn = document.createElement("button");
      mapBtn.type = "button";
      mapBtn.id = "btn-result-map";
      mapBtn.className = "action-btn is-secondary";
      mapBtn.textContent = "🗺️ 모험맵으로 (파티 교체)";
      mapBtn.addEventListener("click", () => {
        SFX.click();
        switchView("map");
      });
      resultActionsEl.appendChild(mapBtn);
    }

    resultModal.hidden = false;
  }

  function showDefeatModal() {
    if (!battle) return;
    SFX.defeat();
    const pSp = KKORYONGS.get(battle.playerSpeciesId);
    resultBadgeEl.textContent = "💥 아쉽다! 패배...";
    renderKkoryongAvatar(resultAvatarEl, battle.playerSpeciesId);
    resultSummaryEl.textContent = `${pSp.name}가 쓰러졌습니다. 이전 스테이지에서 레벨업하거나 상성 유리한 4형제로 교체해 도전해 보세요!`;
    resultRewardsEl.innerHTML = "";
    resultActionsEl.innerHTML = "";

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.id = "btn-retry-stage";
    retryBtn.className = "action-btn is-primary";
    retryBtn.textContent = "🔄 다시 도전하기";
    retryBtn.addEventListener("click", () => {
      SFX.click();
      startStageBattle(battle.stage.id);
    });
    resultActionsEl.appendChild(retryBtn);

    const mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.id = "btn-defeat-map";
    mapBtn.className = "action-btn is-secondary";
    mapBtn.textContent = "🗺️ 모험맵으로 돌아가기";
    mapBtn.addEventListener("click", () => {
      SFX.click();
      switchView("map");
    });
    resultActionsEl.appendChild(mapBtn);

    resultModal.hidden = false;
  }

  // ===== 화면 3: 빨간 포켓몬 도감 =====
  function renderDexView() {
    const total = KKORYONGS.list.length;
    const ownedCount = saveState.dex.length;
    dexProgressText.textContent = `수집 ${ownedCount} / ${total}`;
    dexBarFill.style.width = `${Math.round((ownedCount / total) * 100)}%`;
    dexGrid.innerHTML = "";

    KKORYONGS.list.forEach((sp) => {
      const collected = saveState.dex.includes(sp.id);

      const card = document.createElement("article");
      card.className = "dex-card" + (collected ? "" : " is-locked");
      card.dataset.speciesId = sp.id;
      card.dataset.collected = collected ? "1" : "0";

      const noEl = document.createElement("span");
      noEl.className = "dex-no";
      noEl.textContent = `No.${String(sp.dexNo).padStart(2, "0")}`;

      const av = document.createElement("div");
      av.className = "sprite-box sprite-md";
      renderKkoryongAvatar(av, sp.id, { silhouette: !collected });

      const nameEl = document.createElement("div");
      nameEl.className = "dex-name";
      nameEl.textContent = collected ? sp.name : "???";

      card.appendChild(noEl);
      card.appendChild(av);
      card.appendChild(nameEl);

      if (collected) {
        const badge = document.createElement("span");
        badge.className = "type-pill";
        applyTypeBadge(badge, sp.type);

        const statsEl = document.createElement("div");
        statsEl.className = "dex-stats";
        statsEl.textContent = `HP ${sp.baseHp} · 공격 ${sp.baseAtk}`;

        const evoEl = document.createElement("div");
        evoEl.className = "dex-evo";
        if (sp.evolveTo && sp.evolveLevel) {
          evoEl.textContent = `✨ Lv.${sp.evolveLevel} → ${KKORYONGS.get(sp.evolveTo).name}`;
        } else {
          evoEl.textContent = sp.isAwakened ? "👑 전설 각성체" : "⭐ 오리지널 4형제";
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
        lockDesc.textContent = "야생 포획 또는 각성 진화로 발견!";
        card.appendChild(lockDesc);
      }

      dexGrid.appendChild(card);
    });
  }

  // ===== 이벤트 연결 =====
  tabMap.addEventListener("click", () => { SFX.click(); switchView("map"); });
  tabDex.addEventListener("click", () => { SFX.click(); switchView("dex"); });
  btnBattleBack.addEventListener("click", () => { SFX.click(); switchView("map"); });
  skillBtns[0].addEventListener("click", () => usePlayerSkill(0));
  skillBtns[1].addEventListener("click", () => usePlayerSkill(1));

  if (btnSfx) {
    btnSfx.textContent = SFX.isEnabled() ? "🔊" : "🔇";
    btnSfx.addEventListener("click", () => {
      const on = SFX.toggle();
      btnSfx.textContent = on ? "🔊" : "🔇";
      if (on) SFX.click();
    });
  }

  btnResetSave.addEventListener("click", () => {
    if (window.confirm("진행도·보유 꼬룡이·도감을 모두 초기화하고 처음부터 시작할까요?")) {
      SFX.click();
      saveState = STORAGE.reset();
      switchView("map");
    }
  });

  // ===== QA 핸들 =====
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

  if (loaded.resumed && saveIndicator) {
    saveIndicator.textContent = "💾 이어하기";
  }
  switchView("map");
})();
