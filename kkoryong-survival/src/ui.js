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
  const hudFvFill = document.getElementById("hud-fv-fill");
  const hudFvTxt = document.getElementById("hud-fv-txt");
  const hudRelics = document.getElementById("hud-relics");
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
  const btnQuickSave = document.getElementById("btn-quick-save");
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
  const recRank = document.getElementById("rec-rank");
  const recKills = document.getElementById("rec-kills");
  const recTime = document.getElementById("rec-time");
  const recGold = document.getElementById("rec-gold");
  const recStamps = document.getElementById("rec-stamps");
  const rankLvTxt = document.getElementById("rank-lv-txt");
  const rankNextTxt = document.getElementById("rank-next-txt");
  const rankFill = document.getElementById("rank-fill");
  const heroGrid = document.getElementById("hero-grid");
  const heroDesc = document.getElementById("hero-desc");
  const lobbyArmory = document.getElementById("lobby-armory");
  const btnStart = document.getElementById("btn-start");
  const resumeBox = document.getElementById("resume-box");
  const btnResume = document.getElementById("btn-resume");
  const resumeMeta = document.getElementById("resume-meta");
  const btnDiscardRun = document.getElementById("btn-discard-run");
  const lobbySaveTime = document.getElementById("lobby-save-time");
  const btnOpenQuests = document.getElementById("btn-open-quests");
  const questBadge = document.getElementById("quest-badge");
  const btnOpenSave = document.getElementById("btn-open-save");

  const questModal = document.getElementById("quest-modal");
  const questList = document.getElementById("quest-list");
  const btnCloseQuests = document.getElementById("btn-close-quests");

  const relicModal = document.getElementById("relic-modal");
  const relicChoices = document.getElementById("relic-choices");

  const saveModal = document.getElementById("save-modal");
  const saveSummary = document.getElementById("save-summary");
  const btnSaveNow = document.getElementById("btn-save-now");
  const btnCopyCode = document.getElementById("btn-copy-code");
  const btnExportJson = document.getElementById("btn-export-json");
  const btnImportJson = document.getElementById("btn-import-json");
  const fileImportJson = document.getElementById("file-import-json");
  const saveCodeInput = document.getElementById("save-code-input");
  const btnImportCode = document.getElementById("btn-import-code");
  const saveStatusMsg = document.getElementById("save-status-msg");
  const btnResetSave = document.getElementById("btn-reset-save");
  const btnCloseSave = document.getElementById("btn-close-save");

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
  let lastRelicsSig = "";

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

    if (hudFvFill && hudFvTxt) {
      const isFv = (info.feverTimer || 0) > 0;
      const fvPct = isFv ? Math.min(100, (info.feverTimer / 8.0) * 100) : Math.max(0, Math.min(100, info.fever || 0));
      hudFvFill.style.width = `${fvPct}%`;
      hudFvFill.classList.toggle("is-fever", isFv);
      const comboTxt = (info.streakCount || 0) >= 3 ? ` · ${info.streakCount} COMBO!` : "";
      hudFvTxt.textContent = isFv
        ? `🔥 FEVER x2! (${info.feverTimer}s)${comboTxt}`
        : `FEVER ${info.fever || 0}%${comboTxt}`;
    }

    if (hudRelics && Array.isArray(info.relics)) {
      const rSig = info.relics.map((r) => r.id).join("|");
      if (rSig !== lastRelicsSig) {
        lastRelicsSig = rSig;
        if (info.relics.length > 0) {
          hudRelics.hidden = false;
          hudRelics.innerHTML = info.relics.map((r) => `<span class="relic-chip" title="${r.name}: ${r.desc}">${r.icon} ${r.name.split(" ")[0]}</span>`).join("");
        } else {
          hudRelics.hidden = true;
          hudRelics.innerHTML = "";
        }
      }
    }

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
          <div class="lvup-name">${pk.name}${pk.isSynergy ? "" : ` (Lv.${pk.nextLv})`}</div>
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

  function onRelicPick(picks) {
    if (!relicModal || !relicChoices) return;
    levelupModal.hidden = true;
    relicChoices.innerHTML = "";
    picks.forEach((rk) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lvup-choice is-evo";
      btn.innerHTML = `
        <span class="lvup-ico">${rk.icon}</span>
        <div>
          <div class="lvup-name">🎲 ${rk.name}</div>
          <div class="lvup-desc">${rk.desc}</div>
        </div>
      `;
      btn.addEventListener("click", () => {
        relicModal.hidden = true;
        engine.applyRelicChoice(rk.id);
      });
      relicChoices.appendChild(btn);
    });
    relicModal.hidden = false;
  }

  let nextStageToLaunch = "hotungmau";

  function onStageClear(res) {
    saveState = res.saveState;
    levelupModal.hidden = true;
    const st = res.stage || {};
    nextStageToLaunch = st.nextStageId || "goldmark";
    const nextCfg = (CFG.stages || []).find((x) => x.id === nextStageToLaunch);
    const nextUnlocked = nextCfg ? STORAGE.isStageUnlocked(saveState, nextCfg) : true;
    const effLv = STORAGE.getEffectiveLevel(saveState);
    if (scTitle) scTitle.textContent = `${st.icon || "🏙️"} ${st.name || "지역"} 해방 완료!`;
    if (scStamp) scStamp.textContent = `🛂 ${st.stampLabel || "STAMPED"} · CLEAR!`;
    if (scPostcard) {
      const unlockLine = (res.unlockedStages && res.unlockedStages.length > 0)
        ? `🔓 NEW STAGE 해금!! [${res.unlockedStages.map((s) => s.shortName).join(", ")}] 오픈!\n`
        : "";
      scPostcard.textContent = `${unlockLine}${st.postcard || st.desc || ""}`;
    }
    if (scBonus) scBonus.textContent = `+${res.bonusGold}G (⭐Lv.${effLv})`;
    if (scKills) scKills.textContent = `${res.kills}마리`;
    if (scTime) scTime.textContent = fmtTime(res.timeSec);
    if (scTotalGold) scTotalGold.textContent = `${saveState.gold}G`;
    if (btnNextStage) {
      if (nextCfg && !nextUnlocked) {
        btnNextStage.textContent = `🔒 ${nextCfg.shortName} (Lv.${nextCfg.unlockLv} 필요 · 현재 Lv.${effLv} · 다시 출격!)`;
      } else {
        btnNextStage.textContent = nextCfg
          ? `🚀 다음 지역 출격! (${nextCfg.shortName} · ${nextCfg.levelBand})`
          : "🚀 다음 지역 출격!";
      }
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
    onRelicPick,
    onStageClear,
    onGameOver,
    onSaveUpdated: (st) => {
      saveState = st;
      updateSaveTimeLabel();
    },
  }, surv3dCanvas);

  function syncCameraButtons() {
    const m = engine.cameraMode;
    if (camOptVamp) camOptVamp.classList.toggle("is-active", m === "vamp3d");
    if (camOptTps) camOptTps.classList.toggle("is-active", m === "tps3d");
    if (camOptTop) camOptTop.classList.toggle("is-active", m === "top");
    if (btnCamMode) btnCamMode.textContent = m === "vamp3d" ? "⚔️" : m === "tps3d" ? "🚶" : "🗺️";
  }

  function renderRankBar() {
    const effLv = STORAGE.getEffectiveLevel(saveState);
    const expNeed = STORAGE.getAccountExpNeed(saveState.playerLevel || 1);
    const pct = Math.min(100, Math.round(((saveState.playerExp || 0) / Math.max(1, expNeed)) * 100));
    const nextLocked = STORAGE.getNextLockedStage(saveState);
    if (recRank) recRank.textContent = `Lv.${effLv}`;
    if (rankLvTxt) rankLvTxt.textContent = `⭐ 탐험가 Lv.${effLv} (${pct}%)`;
    if (rankNextTxt) {
      rankNextTxt.textContent = nextLocked
        ? `🔒 다음 스테이지: ${nextLocked.shortName} (Lv.${nextLocked.unlockLv} 해금)`
        : "🏆 모든 레벨 스테이지 해금 완료!";
    }
    if (rankFill) rankFill.style.width = `${pct}%`;
  }

  function renderStageSelector() {
    if (!stageGrid) return;
    const stages = CFG.stages || [];
    const cleared = (saveState && saveState.clearedStages) || {};
    const effLv = STORAGE.getEffectiveLevel(saveState);
    if (!STORAGE.isStageUnlocked(saveState, engine.stageId)) {
      engine.setStage("goldmark", true);
      saveState.stageId = "goldmark";
    }
    const curId = engine.stageId || "goldmark";
    stageGrid.innerHTML = "";
    stages.forEach((st) => {
      const isCle = !!cleared[st.id];
      const unlocked = STORAGE.isStageUnlocked(saveState, st);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = `stage-opt-${st.id}`;
      btn.className = "stage-opt-btn"
        + (st.id === curId ? " is-active" : "")
        + (isCle ? " is-cleared" : "")
        + (!unlocked ? " is-locked" : "");
      const lvPill = unlocked
        ? `<span class="stage-lv-tag">${st.levelBand || `Lv.${st.unlockLv || 1}+`}</span>`
        : `<span class="stage-lv-tag">🔒 Lv.${st.unlockLv} 해금</span>`;
      const subTxt = !unlocked
        ? `${st.levelBand} · 🪙${st.rewardMult}x`
        : isCle
          ? "🛂 스탬프 획득!"
          : `보스 Lv.${st.bossReqLv || 3} · 🪙${st.rewardMult}x`;
      btn.innerHTML = `${lvPill}<span>${st.shortName}</span><small>${subTxt}</small>`;
      btn.addEventListener("click", () => {
        SFX.unlock();
        if (!unlocked) {
          if (SFX.dashWarn) SFX.dashWarn();
          if (stageDesc) {
            stageDesc.classList.add("is-locked-warn");
            stageDesc.textContent = `🔒 탐험가 Lv.${st.unlockLv} 달성 시 [${st.name}] 스테이지가 해금됩니다! (현재 Lv.${effLv} — 앞 지역에서 사냥·미션 해결로 레벨업하세요!)`;
          }
          return;
        }
        engine.setStage(st.id);
        saveState.stageId = st.id;
        renderStageSelector();
      });
      stageGrid.appendChild(btn);
    });
    const curSt = stages.find((s) => s.id === curId) || stages[0];
    if (stageDesc && curSt) {
      stageDesc.classList.remove("is-locked-warn");
      stageDesc.textContent = `${curSt.country} · [${curSt.levelBand}] · 목표 보스 Lv.${curSt.bossReqLv || 3} — ${curSt.desc}`;
    }
    if (recStamps) {
      const cnt = stages.filter((s) => cleared[s.id]).length;
      recStamps.textContent = `${cnt}/${stages.length}`;
    }
    renderRankBar();
  }

  function updateSaveTimeLabel() {
    if (!lobbySaveTime) return;
    if (saveState && saveState.savedAt > 0) {
      const full = STORAGE.formatSavedAt(saveState.savedAt);
      const shortT = full.split(" ")[1] || full;
      lobbySaveTime.textContent = `💾 마지막 저장: ${shortT}`;
    } else {
      lobbySaveTime.textContent = "💾 자동저장 ON (10초)";
    }
  }

  function renderResumeBox() {
    if (!resumeBox) return;
    const run = saveState && saveState.activeRun;
    if (!run) {
      resumeBox.hidden = true;
      return;
    }
    const stCfg = (CFG.stages || []).find((s) => s.id === run.stageId) || { shortName: run.stageId };
    const hCfg = (CFG.heroes || []).find((h) => h.id === run.heroId) || CFG.heroes[0];
    const doneCnt = Array.isArray(run.missions) ? run.missions.filter((m) => m.done).length : 0;
    const totCnt = Array.isArray(run.missions) && run.missions.length ? run.missions.length : 3;
    const phaseTxt = run.stagePhase === "endless"
      ? "🔥무한파밍"
      : (run.exitPortal && run.exitPortal.open)
        ? "🚪게이트 오픈"
        : run.stagePhase === "boss"
          ? "👑보스전"
          : `🧭미션 ${doneCnt}/${totCnt}`;
    if (resumeMeta) {
      resumeMeta.textContent = `${stCfg.shortName} · ${hCfg.icon}${hCfg.name} Lv.${run.level} · ${phaseTxt} · 🪙${run.runGold}G`;
    }
    resumeBox.hidden = false;
  }

  function renderQuestBadge() {
    const cnt = STORAGE.getClaimableQuestCount ? STORAGE.getClaimableQuestCount(saveState) : 0;
    if (questBadge) {
      questBadge.textContent = String(cnt);
      questBadge.hidden = cnt <= 0;
    }
    if (btnOpenQuests) {
      btnOpenQuests.classList.toggle("has-claim", cnt > 0);
    }
  }

  function renderQuestModal() {
    if (!questList) return;
    const qs = CFG.quests || [];
    const stats = (saveState && saveState.stats) || {};
    const claimed = (saveState && saveState.claimedQuests) || {};
    const sorted = [...qs].sort((a, b) => {
      const aC = !!claimed[a.id];
      const bC = !!claimed[b.id];
      const aR = !aC && (Number(stats[a.stat]) || 0) >= a.target;
      const bR = !bC && (Number(stats[b.stat]) || 0) >= b.target;
      if (aR !== bR) return aR ? -1 : 1;
      if (aC !== bC) return aC ? 1 : -1;
      return 0;
    });
    questList.innerHTML = "";
    sorted.forEach((q) => {
      const cur = Math.min(q.target, Number(stats[q.stat]) || 0);
      const isClaimed = !!claimed[q.id];
      const isReady = !isClaimed && cur >= q.target;
      const pct = Math.min(100, Math.round((cur / Math.max(1, q.target)) * 100));
      const row = document.createElement("div");
      row.className = "quest-row" + (isReady ? " is-ready" : "") + (isClaimed ? " is-claimed" : "");
      row.innerHTML = `
        <div class="quest-info">
          <div class="quest-name">${q.icon} ${q.name} <small style="color:#94a3b8;">(${cur}/${q.target})</small></div>
          <div class="quest-desc">${q.desc} · 보상 🪙+${q.rewardGold}G · ⭐+${q.rewardExp}EXP</div>
          <div class="quest-prog-track"><div class="quest-prog-fill" style="width:${pct}%"></div></div>
        </div>
        <button type="button" class="btn-claim-quest" ${isReady ? "" : "disabled"}>
          ${isClaimed ? "✅ 완료" : isReady ? "🎁 수령!" : `${pct}%`}
        </button>
      `;
      const cBtn = row.querySelector(".btn-claim-quest");
      if (isReady && cBtn) {
        cBtn.addEventListener("click", () => {
          SFX.unlock();
          const res = STORAGE.claimQuest(saveState, q.id);
          if (res.ok) {
            if (SFX.stageClear) SFX.stageClear();
            else SFX.upgrade();
            refreshLobby();
            renderQuestModal();
          }
        });
      }
      questList.appendChild(row);
    });
  }

  function openQuestModal() {
    const fresh = STORAGE.load();
    if (fresh && fresh.savedAt >= (saveState.savedAt || 0)) {
      saveState = fresh;
      engine.saveState = saveState;
    }
    renderQuestModal();
    if (questModal) questModal.hidden = false;
  }

  function refreshLobby() {
    recKills.textContent = saveState.bestKills;
    recTime.textContent = fmtTime(saveState.bestTimeSec);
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
    renderResumeBox();
    updateSaveTimeLabel();
    renderQuestBadge();
  }

  function startBattle() {
    lobbyModal.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    if (saveModal) saveModal.hidden = true;
    if (questModal) questModal.hidden = true;
    if (relicModal) relicModal.hidden = true;
    hudLayer.hidden = false;
    engine.startGame(saveState);
  }

  function resumeBattle() {
    if (!saveState || !saveState.activeRun) {
      startBattle();
      return;
    }
    lobbyModal.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    if (saveModal) saveModal.hidden = true;
    if (questModal) questModal.hidden = true;
    if (relicModal) relicModal.hidden = true;
    hudLayer.hidden = false;
    engine.resumeGame(saveState);
    syncCameraButtons();
  }

  function openLobby() {
    // 전투 중 로비로 돌아갈 때는 진행 상황을 안전하게 자동 저장!
    if (engine.mode === "playing" || engine.mode === "levelup" || engine.mode === "relic") {
      engine.saveCurrentRun(false);
    }
    engine.mode = "lobby";
    hudLayer.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    if (saveModal) saveModal.hidden = true;
    if (questModal) questModal.hidden = true;
    if (relicModal) relicModal.hidden = true;
    lobbyModal.hidden = false;
    refreshLobby();
  }

  let resetConfirmArmed = false;

  function showSaveStatus(msg, isError = false) {
    if (!saveStatusMsg) return;
    saveStatusMsg.textContent = msg;
    saveStatusMsg.className = "save-status-msg " + (isError ? "is-err" : "is-ok");
    saveStatusMsg.hidden = false;
  }

  function renderSaveModalSummary() {
    if (!saveSummary) return;
    const pu = saveState.permUpgrades || {};
    const totalUp = (pu.atk || 0) + (pu.hp || 0) + (pu.crit || 0) + (pu.magnet || 0);
    const stamps = (CFG.stages || []).filter((s) => saveState.clearedStages && saveState.clearedStages[s.id]).length;
    const run = saveState.activeRun;
    const runTxt = run
      ? `있음 (${run.stageId} · Lv.${run.level} · 🪙${run.runGold}G)`
      : "없음";
    const effLv = STORAGE.getEffectiveLevel(saveState);
    saveSummary.innerHTML = `
      <div>⭐ 탐험가: <b>Lv.${effLv}</b> · 🪙 골드: <b>${saveState.gold}G</b> · 🛠️ 강화: <b>+${totalUp}</b> · 🛂 도장: <b>${stamps}/${(CFG.stages || []).length}</b></div>
      <div>🏆 최고 기록: 처치 <b>${saveState.bestKills}</b> · 생존 <b>${fmtTime(saveState.bestTimeSec)}</b> · 최고 Lv.<b>${saveState.bestLevel}</b></div>
      <div>▶️ 이어하기 슬롯: <b>${runTxt}</b></div>
      <div>🕒 마지막 저장: <b>${STORAGE.formatSavedAt(saveState.savedAt)}</b></div>
    `;
  }

  function openSaveModal() {
    const fresh = STORAGE.load();
    if (fresh && fresh.savedAt >= (saveState.savedAt || 0)) {
      saveState = fresh;
      engine.saveState = saveState;
    }
    resetConfirmArmed = false;
    if (btnResetSave) btnResetSave.textContent = "🗑️ 데이터 초기화";
    if (saveStatusMsg) saveStatusMsg.hidden = true;
    if (saveCodeInput) saveCodeInput.value = "";
    renderSaveModalSummary();
    if (saveModal) saveModal.hidden = false;
  }

  function applyImportedState(imported, sourceLabel) {
    STORAGE.save(imported);
    saveState = STORAGE.load();
    engine.saveState = saveState;
    engine.selectHero(saveState.heroId);
    engine.setStage(saveState.stageId);
    engine.setCameraMode(saveState.cameraMode);
    if (SFX.saveOk) SFX.saveOk();
    refreshLobby();
    renderSaveModalSummary();
    showSaveStatus(`✅ ${sourceLabel} 불러오기 완료! (🪙 ${saveState.gold}G · 최고 처치 ${saveState.bestKills})`, false);
  }

  btnStart.addEventListener("click", startBattle);
  if (btnResume) btnResume.addEventListener("click", resumeBattle);
  if (btnDiscardRun) {
    btnDiscardRun.addEventListener("click", () => {
      SFX.unlock();
      STORAGE.clearActiveRun(saveState);
      refreshLobby();
    });
  }
  btnRetry.addEventListener("click", startBattle);
  btnChangeHero.addEventListener("click", openLobby);
  btnLobbyBack.addEventListener("click", openLobby);
  if (btnQuickSave) {
    btnQuickSave.addEventListener("click", () => {
      SFX.unlock();
      engine.saveCurrentRun(true);
    });
  }
  if (btnOpenQuests) btnOpenQuests.addEventListener("click", openQuestModal);
  if (btnCloseQuests) {
    btnCloseQuests.addEventListener("click", () => {
      if (questModal) questModal.hidden = true;
    });
  }
  if (btnOpenSave) btnOpenSave.addEventListener("click", openSaveModal);
  if (btnCloseSave) {
    btnCloseSave.addEventListener("click", () => {
      if (saveModal) saveModal.hidden = true;
    });
  }
  if (btnSaveNow) {
    btnSaveNow.addEventListener("click", () => {
      SFX.unlock();
      const ok = STORAGE.save(saveState);
      if (ok) {
        if (SFX.saveOk) SFX.saveOk();
        renderSaveModalSummary();
        updateSaveTimeLabel();
        showSaveStatus(`✅ 브라우저에 안전하게 저장되었습니다! (${STORAGE.formatSavedAt(saveState.savedAt)})`, false);
      } else {
        showSaveStatus("⚠️ 브라우저 저장 공간(localStorage)이 차단되어 있습니다.", true);
      }
    });
  }
  if (btnCopyCode) {
    btnCopyCode.addEventListener("click", async () => {
      SFX.unlock();
      try {
        const code = STORAGE.encodeSaveCode(saveState);
        if (saveCodeInput) saveCodeInput.value = code;
        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(code);
            copied = true;
          } catch (_clipErr) {
            copied = false;
          }
        }
        if (!copied && saveCodeInput) {
          try {
            saveCodeInput.focus();
            saveCodeInput.select();
            copied = document.execCommand("copy");
          } catch (_execErr) {
            copied = false;
          }
        }
        if (SFX.saveOk) SFX.saveOk();
        showSaveStatus(
          copied
            ? "📋 세이브 코드 복사 완료! 카톡·메모장에 붙여넣어 다른 PC/폰에서 이어하세요."
            : "📋 세이브 코드가 아래 입력창에 생성되었습니다. 전체 선택해 복사해 주세요.",
          false,
        );
      } catch (_e) {
        showSaveStatus("⚠️ 코드 생성 중 오류가 발생했습니다.", true);
      }
    });
  }
  if (btnExportJson) {
    btnExportJson.addEventListener("click", () => {
      SFX.unlock();
      try {
        const json = STORAGE.exportJsonString(saveState);
        const blob = new Blob([json], { type: "application/json;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        a.href = url;
        a.download = `kkoryong_survival_save_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (SFX.saveOk) SFX.saveOk();
        showSaveStatus("⬇️ 백업 JSON 파일이 다운로드되었습니다!", false);
      } catch (_e) {
        showSaveStatus("⚠️ 파일 저장 중 오류가 발생했습니다.", true);
      }
    });
  }
  if (btnImportJson && fileImportJson) {
    btnImportJson.addEventListener("click", () => { fileImportJson.value = ""; fileImportJson.click(); });
    fileImportJson.addEventListener("change", () => {
      const file = fileImportJson.files && fileImportJson.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = STORAGE.importJsonString(String(reader.result || ""));
          applyImportedState(imported, "백업 JSON 파일");
        } catch (err) {
          showSaveStatus(`⚠️ 불러오기 실패: ${err.message || "올바른 JSON 파일이 아닙니다."}`, true);
        }
      };
      reader.readAsText(file, "utf-8");
    });
  }
  if (btnImportCode) {
    btnImportCode.addEventListener("click", () => {
      SFX.unlock();
      try {
        const raw = saveCodeInput ? saveCodeInput.value : "";
        const imported = STORAGE.decodeSaveCode(raw);
        applyImportedState(imported, "세이브 코드");
      } catch (err) {
        showSaveStatus(`⚠️ ${err.message || "세이브 코드를 인식할 수 없습니다."}`, true);
      }
    });
  }
  if (btnResetSave) {
    btnResetSave.addEventListener("click", () => {
      if (!resetConfirmArmed) {
        resetConfirmArmed = true;
        btnResetSave.textContent = "⚠️ 정말 초기화? 한 번 더 클릭!";
        showSaveStatus("⚠️ 모든 골드·강화·여권 도장·이어하기가 초기화됩니다. 한 번 더 누르면 확정됩니다.", true);
        return;
      }
      resetConfirmArmed = false;
      btnResetSave.textContent = "🗑️ 데이터 초기화";
      saveState = STORAGE.reset();
      engine.saveState = saveState;
      engine.selectHero(saveState.heroId);
      engine.setStage(saveState.stageId);
      refreshLobby();
      renderSaveModalSummary();
      showSaveStatus("🗑️ 세이브 데이터가 초기화되었습니다.", false);
    });
  }

  // 탭 닫기 / 새로고침 / 모바일 백그라운드 전환 시 진행 중 판 자동 보호 저장!
  const autoSaveBeforeLeave = () => {
    if (engine.mode === "playing" || engine.mode === "levelup") {
      engine.saveCurrentRun(false);
    }
  };
  window.addEventListener("beforeunload", autoSaveBeforeLeave);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") autoSaveBeforeLeave();
  });
  if (btnNextStage) {
    btnNextStage.addEventListener("click", () => {
      SFX.unlock();
      if (STORAGE.isStageUnlocked(saveState, nextStageToLaunch)) {
        engine.setStage(nextStageToLaunch);
        saveState.stageId = nextStageToLaunch;
      }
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
    const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
    if (tag === "TEXTAREA" || tag === "INPUT") return;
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
    resumeBattle,
    openLobby,
    openSaveModal,
    openQuestModal,
    triggerEvent: (kind) => engine.triggerFieldEvent(kind),
    activateFever: () => engine.activateFever(),
    openRelics: () => engine.openRelicChoices(),
    saveNow: () => engine.saveCurrentRun(true),
    exportCode: () => STORAGE.encodeSaveCode(saveState),
    importCode: (code) => {
      const imp = STORAGE.decodeSaveCode(code);
      applyImportedState(imp, "세이브 코드");
      return saveState;
    },
    dash: () => engine.triggerDash(),
    ultimate: () => engine.triggerUltimate(),
    grantExp: (n) => engine.grantExp(n),
    spawnEnemy: (kind) => engine.spawnWaveEnemy(kind),
    spawnBoss: () => engine.spawnWaveEnemy("boss", "👑 프로스트 예티 킹"),
    evolveMain: () => { engine.skillLevels.main_up = 4; engine.applySkillChoice("main_up"); },
    setMove: (x, y) => { engine.moveVec = { x, y }; },
    setFire: (on) => { engine.fireHeld = !!on; },
    setCamera: (mode) => { const m = engine.setCameraMode(mode); syncCameraButtons(); return m; },
    setStage: (id, force = false) => { const s = engine.setStage(id, force); saveState.stageId = s; renderStageSelector(); syncCameraButtons(); return s; },
    getState: () => engine.getState(),
  };
})();
