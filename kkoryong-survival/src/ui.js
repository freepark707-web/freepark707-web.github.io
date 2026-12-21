(() => {
  "use strict";

  const CFG = window.SURV_CONFIG;
  const STORAGE = window.SURV_STORAGE;
  const SFX = window.SURV_SFX;

  const surv3dCanvas = document.getElementById("surv-3d-canvas");
  const survCanvas = document.getElementById("surv-canvas");
  const radarCanvas = document.getElementById("radar-canvas");
  const bootLoader = document.getElementById("boot-loader");
  const bootLoaderTitle = document.getElementById("boot-loader-title");
  const bootLoaderSub = document.getElementById("boot-loader-sub");
  const bootLoaderFill = document.getElementById("boot-loader-fill");
  const bootLoaderPct = document.getElementById("boot-loader-pct");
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

  const arcHud = document.getElementById("arc-hud");
  const arcActBadge = document.getElementById("arc-act-badge");
  const arcDiffPill = document.getElementById("arc-diff-pill");
  const arcFill = document.getElementById("arc-fill");
  const arcMarkers = document.getElementById("arc-markers");
  const arcNextTxt = document.getElementById("arc-next-txt");

  const bossBarWrap = document.getElementById("boss-bar-wrap");
  const bossBarName = document.getElementById("boss-bar-name");
  const bossBarFill = document.getElementById("boss-bar-fill");
  const bossBarTxt = document.getElementById("boss-bar-txt");

  const btnRotateHud = document.getElementById("btn-rotate-hud");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const btnCamMode = document.getElementById("btn-cam-mode");
  const btnQuickSave = document.getElementById("btn-quick-save");
  const btnSfx = document.getElementById("btn-sfx");
  const btnLobbyBack = document.getElementById("btn-lobby-back");
  const btnLobbyRotate = document.getElementById("btn-lobby-rotate");
  const btnLobbyFullscreen = document.getElementById("btn-lobby-fullscreen");
  const kakaoOpenBanner = document.getElementById("kakao-open-banner");
  const btnOpenExternal = document.getElementById("btn-open-external");
  const zaloRotateBanner = document.getElementById("zalo-rotate-banner");
  const btnZaloRotate = document.getElementById("btn-zalo-rotate");
  const stageGrid = document.getElementById("stage-grid");
  const stageDesc = document.getElementById("stage-desc");
  const diffGrid = document.getElementById("diff-grid");
  const diffDesc = document.getElementById("diff-desc");
  const introDiffGrid = document.getElementById("intro-diff-grid");
  const introDiffDesc = document.getElementById("intro-diff-desc");
  const camOptVamp = document.getElementById("cam-opt-vamp");
  const camOptTps = document.getElementById("cam-opt-tps");
  const camOptTop = document.getElementById("cam-opt-top");
  const joyZone = document.getElementById("joystick-zone");
  const joyKnob = document.getElementById("joy-knob");
  const btnUlt = document.getElementById("btn-ult");
  const btnDash = document.getElementById("btn-dash");
  const btnFire = document.getElementById("btn-fire");

  const lobbyModal = document.getElementById("lobby-modal");
  const lobbyTag = document.getElementById("lobby-tag");
  const langBar = document.getElementById("lang-bar");
  const lobbyTitle = document.getElementById("lobby-title");
  const lblRecRank = document.getElementById("lbl-rec-rank");
  const lblRecKills = document.getElementById("lbl-rec-kills");
  const lblRecTime = document.getElementById("lbl-rec-time");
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
  const armoryTitleLobby = document.getElementById("armory-title-lobby");
  const lobbyArmory = document.getElementById("lobby-armory");
  const btnStart = document.getElementById("btn-start");
  const resumeBox = document.getElementById("resume-box");
  const btnResume = document.getElementById("btn-resume");
  const resumeMainTxt = document.getElementById("resume-main-txt");
  const resumeMeta = document.getElementById("resume-meta");
  const btnDiscardRun = document.getElementById("btn-discard-run");
  const lobbySaveTime = document.getElementById("lobby-save-time");
  const btnOpenQuests = document.getElementById("btn-open-quests");
  const btnOpenQuestsTxt = document.getElementById("btn-open-quests-txt");
  const questBadge = document.getElementById("quest-badge");
  const btnOpenSave = document.getElementById("btn-open-save");
  const btnLobbyReset = document.getElementById("btn-lobby-reset");

  const questModal = document.getElementById("quest-modal");
  const questList = document.getElementById("quest-list");
  const btnCloseQuests = document.getElementById("btn-close-quests");

  const btnOpenPets = document.getElementById("btn-open-pets");
  const petEquippedBadge = document.getElementById("pet-equipped-badge");
  const petModal = document.getElementById("pet-modal");
  const petSlotInfo = document.getElementById("pet-slot-info");
  const btnExpandPetSlot = document.getElementById("btn-expand-pet-slot");
  const petGoldInfo = document.getElementById("pet-gold-info");
  const petList = document.getElementById("pet-list");
  const btnClosePets = document.getElementById("btn-close-pets");

  const relicModal = document.getElementById("relic-modal");
  const relicChoices = document.getElementById("relic-choices");
  const btnRelicAuto = document.getElementById("btn-relic-auto");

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
  const lvupMyStats = document.getElementById("lvup-my-stats");
  const lvupChoices = document.getElementById("lvup-choices");
  const btnLvupAuto = document.getElementById("btn-lvup-auto");

  const eventCardHud = document.getElementById("event-card-hud");
  const eventCardIco = document.getElementById("event-card-ico");
  const eventCardTitle = document.getElementById("event-card-title");
  const eventCardMeta = document.getElementById("event-card-meta");
  const eventCardDesc = document.getElementById("event-card-desc");
  const eventCardReward = document.getElementById("event-card-reward");
  const eventCardFill = document.getElementById("event-card-fill");

  const tutorialHud = document.getElementById("tutorial-hud");
  const tutCharName = document.getElementById("tut-char-name");
  const tutDots = document.getElementById("tut-dots");
  const tutIcon = document.getElementById("tut-icon");
  const tutTitle = document.getElementById("tut-title");
  const tutDesc = document.getElementById("tut-desc");
  const tutSubVi = document.getElementById("tut-sub-vi");
  const tutFill = document.getElementById("tut-fill");
  const btnTutNext = document.getElementById("btn-tut-next");
  const btnTutSkip = document.getElementById("btn-tut-skip");
  const tutPointer = document.getElementById("tut-pointer");
  const tutPointerTxt = document.getElementById("tut-pointer-txt");
  const lvupTutGuide = document.getElementById("lvup-tut-guide");
  const lvupTutTitle = document.getElementById("lvup-tut-title");
  const lvupTutDesc = document.getElementById("lvup-tut-desc");
  const lvupTutVi = document.getElementById("lvup-tut-vi");
  const btnLvupTutSkip = document.getElementById("btn-lvup-tut-skip");
  const btnLobbyTutorial = document.getElementById("btn-lobby-tutorial");

  const btnBuildInfo = document.getElementById("btn-build-info");
  const buildModal = document.getElementById("build-modal");
  const buildStatsGrid = document.getElementById("build-stats-grid");
  const buildSkillsList = document.getElementById("build-skills-list");
  const buildExtrasBar = document.getElementById("build-extras-bar");
  const btnCloseBuild = document.getElementById("btn-close-build");

  const stageIntroModal = document.getElementById("stage-intro-modal");
  const eduTag = document.getElementById("edu-tag");
  const eduArenaImg = document.getElementById("edu-arena-img");
  const eduBossImg = document.getElementById("edu-boss-img");
  const eduTitleKo = document.getElementById("edu-title-ko");
  const eduTitleVi = document.getElementById("edu-title-vi");
  const eduFactKo = document.getElementById("edu-fact-ko");
  const eduFactVi = document.getElementById("edu-fact-vi");
  const eduWordLbl = document.getElementById("edu-word-lbl");
  const eduViWord = document.getElementById("edu-vi-word");
  const eduViPron = document.getElementById("edu-vi-pron");
  const eduKoMean = document.getElementById("edu-ko-mean");
  const btnEduSpeak = document.getElementById("btn-edu-speak");
  const eduBossLbl = document.getElementById("edu-boss-lbl");
  const eduBossHint = document.getElementById("edu-boss-hint");
  const btnEduGo = document.getElementById("btn-edu-go");

  const gameoverModal = document.getElementById("gameover-modal");
  const goBestBadge = document.getElementById("go-best-badge");
  const goTitleTxt = document.getElementById("go-title-txt");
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
  let lastArcMarkersSig = "";
  let lobbyResetArmed = false;
  let lobbyResetTimer = null;
  let joyPointerId = null;
  let lookPointerId = null;
  let lookLastX = 0;
  let lookLastY = 0;
  let forcedLandscape = false;
  let currentEduWord = "Xin chào";

  // 🛡️ 모달 오픈/클로즈 시 조이스틱 포인터캡처·입력 꼬임 100% 강제 해제 (화면 멈춤·터치 먹통 완전 차단!)
  function releaseAllInputs(modalOpen) {
    if (joyPointerId !== null && joyZone) {
      try { joyZone.releasePointerCapture(joyPointerId); } catch (_e) {}
    }
    joyPointerId = null;
    lookPointerId = null;
    if (joyKnob) joyKnob.style.transform = "translate(0px, 0px)";
    if (btnFire) btnFire.classList.remove("is-pressed");
    if (btnDash) btnDash.classList.remove("is-pressed");
    if (btnUlt) btnUlt.classList.remove("is-pressed");
    if (typeof engine !== "undefined" && engine) {
      engine.moveVec = { x: 0, y: 0 };
      engine.fireHeld = false;
      engine.keys = {};
    }
    if (typeof modalOpen === "boolean") {
      document.body.classList.toggle("is-modal-open", modalOpen);
    }
  }

  // 📱 모바일 웹뷰/크롬에서 합성 click이 씹혀도 pointerup으로 100% 즉시 반응하는 안전 탭 바인더!
  function bindModalTap(el, onSelect, openedAt) {
    if (!el) return;
    let downX = 0;
    let downY = 0;
    let moved = false;
    let lastFireAt = 0;
    const safeRun = () => {
      const nowTs = performance.now();
      if (nowTs - lastFireAt < 260) return;
      lastFireAt = nowTs;
      onSelect();
    };
    el.addEventListener("pointerdown", (e) => {
      downX = e.clientX;
      downY = e.clientY;
      moved = false;
    });
    el.addEventListener("pointermove", (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 22) moved = true;
    });
    el.addEventListener("pointerup", (e) => {
      if (moved) return;
      if (performance.now() - openedAt < 140) return;
      e.preventDefault();
      safeRun();
    });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      safeRun();
    });
  }

  // ===== 🌐 3개 국어 다국어 헬퍼 (한국어 / Tiếng Việt / English) =====
  function getLang() {
    const l = saveState && saveState.lang;
    return (l === "vi" || l === "en") ? l : "ko";
  }

  function getDict() {
    const lang = getLang();
    return (CFG.i18n && CFG.i18n[lang]) || (CFG.i18n && CFG.i18n.ko) || {};
  }

  function t(key, vars) {
    const d = getDict();
    let str = (d && d[key] !== undefined) ? d[key] : ((CFG.i18n && CFG.i18n.ko && CFG.i18n.ko[key]) || key);
    if (typeof str === "string" && vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(vars[k]));
      });
    }
    return str;
  }

  function getStageShort(st) {
    const d = getDict();
    return (d.stageShort && st && d.stageShort[st.id]) || (st && st.shortName) || "";
  }

  function getHeroName(h) {
    const d = getDict();
    return (d.heroNames && h && d.heroNames[h.id]) || (h && h.name) || "";
  }

  function applyLanguage() {
    const lang = getLang();
    document.documentElement.lang = lang;
    if (langBar) {
      langBar.querySelectorAll(".lang-btn").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.lang === lang);
      });
    }
    if (lobbyTag) lobbyTag.textContent = t("lobbyTag");
    if (lobbyTitle) lobbyTitle.textContent = t("lobbyTitle");
    if (lblRecRank) lblRecRank.textContent = t("recRank");
    if (lblRecKills) lblRecKills.textContent = t("recKills");
    if (lblRecTime) lblRecTime.textContent = t("recTime");
    if (camOptVamp) camOptVamp.textContent = t("camVamp");
    if (camOptTps) camOptTps.textContent = t("camTps");
    if (camOptTop) camOptTop.textContent = t("camTop");
    if (armoryTitleLobby) armoryTitleLobby.textContent = t("armoryTitle");
    if (btnStart) btnStart.textContent = t("btnStart");
    if (resumeMainTxt) resumeMainTxt.textContent = t("btnResume");
    if (btnOpenQuestsTxt) btnOpenQuestsTxt.textContent = t("btnQuests");
    if (btnOpenSave) btnOpenSave.textContent = t("btnBackup");
    if (btnOpenExternal) btnOpenExternal.textContent = t("kakaoOpen");
    if (goTitleTxt) goTitleTxt.textContent = t("goTitle");
    if (btnRetry) btnRetry.textContent = t("btnRetry");
    if (btnChangeHero) btnChangeHero.textContent = t("btnChangeHero");
    if (btnEndless) btnEndless.textContent = t("btnEndless");
    if (btnScLobby) btnScLobby.textContent = t("btnLobby");
    if (btnLobbyReset && !lobbyResetArmed) {
      btnLobbyReset.textContent = t("btnReset");
    }
    if (eduTag) eduTag.textContent = t("eduTag");
    if (eduWordLbl) eduWordLbl.textContent = t("eduWordLbl");
    if (eduBossLbl) eduBossLbl.textContent = t("eduBossLbl");
    if (btnEduGo) btnEduGo.textContent = t("eduStartBtn");
    if (btnZaloRotate) btnZaloRotate.textContent = t("zaloRotateTip");
    syncRotateUi();
    syncFullscreenUi();
  }

  function renderArmory(container) {
    container.innerHTML = "";
    const dict = getDict();
    CFG.permUpgrades.forEach((u) => {
      const lv = (saveState.permUpgrades && saveState.permUpgrades[u.id]) || 0;
      const isMax = lv >= u.maxLv;
      const cost = STORAGE.getUpgradeCost(u, lv);
      const canBuy = !isMax && saveState.gold >= cost;
      const dispName = (dict.armoryNames && dict.armoryNames[u.id]) || u.name;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "armory-btn" + (canBuy ? " can-buy" : "");
      btn.disabled = !canBuy;
      btn.innerHTML = `
        <span class="armory-ico">${u.icon}</span>
        <span class="armory-name">${dispName}</span>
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

    const diffBadge = (info.difficulty && info.difficulty.shortName) ? ` · ${info.difficulty.shortName}` : "";
    hudWave.textContent = `ST.${info.stageNum || 1} · W${info.wave}${diffBadge}`;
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

    if (info.arc && arcHud) {
      const hnUi = (CFG && CFG.hudNotices) || {};
      const showArc = !hnUi.minimalMode || !!hnUi.showArcBarInGame;
      arcHud.style.display = showArc ? "" : "none";
      if (showArc) {
        arcHud.classList.toggle("is-boss", !!info.arc.stageBossSpawned && !info.arc.portalOpen);
        arcHud.classList.toggle("is-portal", !!info.arc.portalOpen);
        if (arcActBadge) arcActBadge.textContent = info.arc.actBadge;
        if (arcDiffPill) arcDiffPill.textContent = `⚡난이도 ${info.arc.diffTier}`;
        if (arcFill) arcFill.style.width = `${info.arc.progressPct}%`;
        if (arcNextTxt) arcNextTxt.textContent = info.arc.nextLabel;
      }
      if (arcMarkers) {
        const sched = info.arc.miniBossScheduleSec || [];
        const spawned = info.arc.spawnedMiniBosses || [];
        const finalSec = Math.max(1, info.arc.finalBossTimeSec || 165);
        const mSig = `${sched.join(",")}|${spawned.join(",")}|${info.arc.stageBossSpawned ? 1 : 0}`;
        if (mSig !== lastArcMarkersSig) {
          lastArcMarkersSig = mSig;
          let html = "";
          sched.forEach((sec, idx) => {
            const leftPct = Math.max(6, Math.min(92, Math.round((sec / finalSec) * 100)));
            const done = spawned.includes(idx);
            html += `<span class="arc-dot${done ? " is-done" : ""}" style="left:${leftPct}%">${done ? "✓" : "🛡"}</span>`;
          });
          html += `<span class="arc-dot is-final${info.arc.portalOpen ? " is-done" : ""}" style="left:99%">👑</span>`;
          arcMarkers.innerHTML = html;
        }
      }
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

    // 🚨 저체력 HUD 펄스 경고 동기화
    const heroBoxEl = document.querySelector(".hud-hero-box");
    if (heroBoxEl) heroBoxEl.classList.toggle("is-low-hp", !!info.isLowHp);

    // 🎉 돌발 이벤트 전용 HUD 카드 실시간 동기화! (컴팩트 1줄 모드 & 튜토리얼 겹침 차단!)
    if (eventCardHud) {
      const ev = info.activeEvent;
      const tutOpen = !!(info.tutorial && info.tutorial.active && info.tutorial.visible);
      if (ev && ev.timer > 0 && !tutOpen) {
        eventCardHud.hidden = false;
        eventCardHud.classList.toggle("is-compact", info.eventCardCompact !== false);
        eventCardHud.style.borderColor = ev.color || "#facc15";
        if (eventCardIco) eventCardIco.textContent = ev.icon || "🎉";
        if (eventCardTitle) eventCardTitle.textContent = ev.title || "돌발 이벤트!";
        if (eventCardDesc) eventCardDesc.textContent = ev.desc || "";
        if (eventCardReward) eventCardReward.textContent = ev.rewardText || "";
        if (eventCardMeta) {
          const secTxt = `⏱️ ${Math.ceil(ev.timer)}s`;
          if (ev.kind === "supply") eventCardMeta.textContent = `${secTxt} · 📍 ${ev.distM || 0}m`;
          else if (ev.targetCount) eventCardMeta.textContent = `${secTxt} · 🎯 ${ev.killedCount || 0}/${ev.targetCount}`;
          else eventCardMeta.textContent = secTxt;
        }
        if (eventCardFill) {
          const pct = Math.max(0, Math.min(100, (ev.timer / Math.max(1, ev.maxTimer || 1)) * 100));
          eventCardFill.style.width = `${pct}%`;
        }
      } else {
        eventCardHud.hidden = true;
      }
    }

    // 📖 첫 플레이 인터랙티브 가이드 / 튜토리얼 HUD 실시간 동기화!
    renderTutorialHud(info.tutorial);

    const expPct = Math.min(100, Math.round((info.exp / Math.max(1, info.expNeed)) * 100));
    hudExpFill.style.width = `${expPct}%`;
    hudExpTxt.textContent = `ST.${info.stageNum || 1} · Lv.${info.level} (${expPct}%)`;

    const sig = info.activeSlots.map((s) => `${s.id}:${s.lv}:${s.evolved ? 1 : 0}:${s.manual ? 1 : 0}`).join("|");
    if (sig !== lastSlotsSig) {
      lastSlotsSig = sig;
      skillSlots.innerHTML = "";
      let keyNum = 1;
      info.activeSlots.forEach((s) => {
        if (s.manual) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.dataset.skillId = s.id;
          btn.dataset.hotkey = String(keyNum);
          keyNum += 1;
          btn.className = "skill-slot is-manual" + (s.evolved ? " is-evo" : "") + (s.ready ? " is-ready" : "");
          btn.title = `${s.name} — 눌러서 발사!`;
          btn.innerHTML = `
            <span class="skill-slot-cd" style="height:0%"></span>
            <span class="skill-slot-ico">${s.icon}</span>
            <span class="skill-slot-lv">${s.evolved ? "★MAX" : `Lv.${s.lv}`}</span>
            <span class="skill-slot-tap">발사!</span>
          `;
          let lastTapTs = 0;
          const fireManual = (e) => {
            if (e) {
              e.preventDefault();
              e.stopPropagation();
            }
            const nowTs = performance.now();
            if (nowTs - lastTapTs < 90) return;
            lastTapTs = nowTs;
            SFX.unlock();
            const fired = engine.triggerActiveWeapon(s.id);
            if (fired) {
              btn.classList.remove("is-fired");
              void btn.offsetWidth;
              btn.classList.add("is-fired");
            }
          };
          btn.addEventListener("pointerdown", fireManual);
          btn.addEventListener("click", fireManual);
          skillSlots.appendChild(btn);
        } else {
          const el = document.createElement("div");
          el.dataset.skillId = s.id;
          el.className = "skill-slot" + (s.evolved ? " is-evo" : "");
          el.innerHTML = `<span class="skill-slot-ico">${s.icon}</span><span class="skill-slot-lv">${s.evolved ? "★MAX" : `Lv.${s.lv}`}</span>`;
          skillSlots.appendChild(el);
        }
      });
    }

    // 🔫 수동 발사 무기 버튼 쿨타임 / 준비 반짝임 실시간 동기화 (DOM 재생성 없이 부드럽게!)
    info.activeSlots.forEach((s) => {
      if (!s.manual) return;
      const btn = skillSlots.querySelector(`[data-skill-id="${s.id}"]`);
      if (!btn) return;
      btn.classList.toggle("is-ready", !!s.ready);
      btn.classList.toggle("is-burst", !!s.burstActive);
      const cdEl = btn.querySelector(".skill-slot-cd");
      const tapEl = btn.querySelector(".skill-slot-tap");
      if (cdEl) {
        const pct = s.ready ? 0 : Math.min(100, Math.max(0, Math.round((s.cd / Math.max(0.1, s.maxCd)) * 100)));
        cdEl.style.height = `${pct}%`;
      }
      if (tapEl) {
        if (s.burstActive) tapEl.textContent = "ON!";
        else if (s.ready) tapEl.textContent = "발사!";
        else tapEl.textContent = `${s.cd.toFixed(1)}s`;
      }
    });
  }

  let lvupAutoAction = null;
  let relicAutoAction = null;
  if (btnLvupAuto) {
    bindModalTap(btnLvupAuto, () => { if (lvupAutoAction) lvupAutoAction(); }, 0);
  }
  if (btnRelicAuto) {
    bindModalTap(btnRelicAuto, () => { if (relicAutoAction) relicAutoAction(); }, 0);
  }

  function onLevelUp(level, picks) {
    releaseAllInputs(true);
    if (relicModal) relicModal.hidden = true;
    if (buildModal) buildModal.hidden = true;
    lvupTitle.textContent = t("lvupTitle", { lv: level });
    if (lvupMyStats && engine.getPlayerStatSnapshot) {
      const snap = engine.getPlayerStatSnapshot();
      lvupMyStats.innerHTML = `
        <span class="lvup-stat-chip">⚔️ 공격 ${snap.atkPct}%</span>
        <span class="lvup-stat-chip">⏩ 공속 ${snap.fireRatePct}%</span>
        <span class="lvup-stat-chip">💨 이속 ${snap.moveSpdPct}%</span>
        <span class="lvup-stat-chip">💥 치명 ${snap.critPct}%</span>
        <span class="lvup-stat-chip">🧲 자석 ${snap.pickupPx}px</span>
      `;
    }
    lvupChoices.innerHTML = "";
    const openedAt = performance.now();
    let chosen = false;
    const chooseSkill = (pk) => {
      if (chosen) return;
      chosen = true;
      SFX.unlock();
      if (!pk.isEvo && !pk.isSynergy) SFX.upgrade();
      levelupModal.hidden = true;
      releaseAllInputs(false);
      engine.applySkillChoice(pk.id);
    };
    picks.forEach((pk, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const catClass = pk.category === "evolution" ? " is-evo is-super-evo" : pk.isEvo ? " is-evo" : pk.category === "weapon" ? " is-weapon" : " is-passive";
      btn.className = "lvup-choice" + catClass;
      btn.style.animationDelay = `${idx * 45}ms`;
      const catTag = pk.category === "evolution"
        ? "🌟 슈퍼 진화!"
        : pk.category === "weapon"
          ? "⚔️ 무기"
          : "✨ 패시브";
      const lvTag = pk.isSynergy
        ? "★SUPER"
        : (pk.curLv || 0) === 0
          ? "NEW · Lv.1"
          : (pk.nextLv >= (pk.maxLv || 5))
            ? `Lv.${pk.curLv} → ★MAX`
            : `Lv.${pk.curLv} → Lv.${pk.nextLv}`;
      const trigHtml = pk.triggerLabel ? `<span class="lvup-trig-pill">${pk.triggerLabel}</span>` : "";
      let changesHtml = "";
      if (Array.isArray(pk.changes) && pk.changes.length > 0) {
        const rows = pk.changes.slice(0, 3).map((ch) => `
          <div class="lvup-change-row">
            <span class="lvup-ch-lbl">${ch.label}</span>
            <span class="lvup-ch-val">${ch.before} → <b>${ch.after}</b> ${ch.delta ? `<span class="lvup-ch-delta">${ch.delta}</span>` : ""}</span>
          </div>
        `).join("");
        changesHtml = `<div class="lvup-changes-box">${rows}</div>`;
      } else if (pk.valSummary) {
        changesHtml = `<div class="lvup-changes-box"><div class="lvup-change-row"><span class="lvup-ch-lbl">변화</span><span class="lvup-ch-val">${pk.valSummary}</span></div></div>`;
      }
      const hintHtml = pk.evoHint ? `<div class="lvup-evo-hint">${pk.evoHint}</div>` : "";
      btn.innerHTML = `
        <span class="lvup-ico">${pk.icon}</span>
        <div class="lvup-body">
          <div class="lvup-head-row">
            <span class="lvup-cat-pill">${catTag}</span>
            <span class="lvup-lv-pill">${lvTag}</span>
            ${trigHtml}
          </div>
          <div class="lvup-name">${pk.name}</div>
          <div class="lvup-desc">${pk.desc}</div>
          ${changesHtml}
          ${hintHtml}
        </div>
      `;
      bindModalTap(btn, () => chooseSkill(pk), openedAt);
      lvupChoices.appendChild(btn);
    });
    lvupAutoAction = picks.length > 0 ? () => chooseSkill(picks[0]) : null;
    levelupModal.hidden = false;
  }

  let buildPrevMode = "playing";
  function openBuildModal() {
    if (!buildModal || !engine.getPlayerStatSnapshot) return;
    if (engine.mode !== "playing" && engine.mode !== "paused") return;
    buildPrevMode = engine.mode === "playing" ? "playing" : buildPrevMode;
    engine.mode = "paused";
    releaseAllInputs(true);
    const snap = engine.getPlayerStatSnapshot();
    if (buildStatsGrid) {
      buildStatsGrid.innerHTML = `
        <div class="build-stat-cell"><span>❤️ 체력</span><b>${snap.hp} / ${snap.maxHp}</b></div>
        <div class="build-stat-cell"><span>⚔️ 총 공격력</span><b>${snap.atkPct}%</b></div>
        <div class="build-stat-cell"><span>⏩ 공속·쿨감</span><b>${snap.fireRatePct}%</b></div>
        <div class="build-stat-cell"><span>💨 이동속도</span><b>${snap.moveSpdPct}%</b></div>
        <div class="build-stat-cell"><span>💥 치명타</span><b>${snap.critPct}%</b></div>
        <div class="build-stat-cell"><span>🧲 자석 반경</span><b>${snap.pickupPx}px</b></div>
        <div class="build-stat-cell"><span>➕ 추가 투사체</span><b>+${snap.extraProj}발 · ${snap.extraPierce}관통</b></div>
        <div class="build-stat-cell"><span>💚 초당 재생</span><b>+${snap.regenPerSec}HP/s</b></div>
      `;
    }
    if (buildSkillsList) {
      buildSkillsList.innerHTML = "";
      snap.ownedSkills.forEach((sk) => {
        const el = document.createElement("div");
        el.className = "build-skill-item";
        const nextRow = (sk.nextChanges && sk.nextChanges.length > 0)
          ? `<div class="build-skill-next">⬆️ 다음 Lv.${sk.lv + 1}: ${sk.nextChanges.slice(0, 2).map((c) => `${c.label} ${c.before}→${c.after}`).join(" · ")}</div>`
          : `<div class="build-skill-next">🌟 MAX 도달!</div>`;
        el.innerHTML = `
          <div class="build-skill-head">
            <span>${sk.icon} ${sk.name} <small style="color:#fde047;">Lv.${sk.lv}/${sk.maxLv}</small></span>
            <span class="lvup-trig-pill">${sk.triggerLabel}</span>
          </div>
          <div class="build-skill-desc">${sk.desc}</div>
          <div class="build-skill-now">현재 효과: ${sk.curValues || "활성"}</div>
          ${nextRow}
        `;
        buildSkillsList.appendChild(el);
      });
    }
    if (buildExtrasBar) {
      const parts = [];
      if (snap.ownedEvos.length) parts.push(`🌟 진화: ${snap.ownedEvos.map((e) => `${e.icon}${e.name}`).join(", ")}`);
      if (snap.ownedRelics.length) parts.push(`🎲 유물: ${snap.ownedRelics.map((r) => `${r.icon}${r.name}`).join(", ")}`);
      if (snap.activePets.length) parts.push(`🐾 동행 펫: ${snap.activePets.map((p) => `${p.icon}${p.name} Lv.${p.lv}`).join(", ")}`);
      if (parts.length) {
        buildExtrasBar.hidden = false;
        buildExtrasBar.innerHTML = parts.join("<br/>");
      } else {
        buildExtrasBar.hidden = true;
      }
    }
    buildModal.hidden = false;
  }

  function closeBuildModal() {
    if (!buildModal) return;
    buildModal.hidden = true;
    releaseAllInputs(false);
    if (engine.mode === "paused") {
      engine.mode = buildPrevMode || "playing";
      engine.lastAt = performance.now();
    }
    const tutNow = engine.getTutorialSnapshot ? engine.getTutorialSnapshot() : null;
    if (tutNow && tutNow.active && tutNow.step && tutNow.step.goalType === "confirm") {
      engine.finishTutorial(false);
    }
  }

  function onRelicPick(picks) {
    if (!relicModal || !relicChoices) return;
    releaseAllInputs(true);
    levelupModal.hidden = true;
    relicChoices.innerHTML = "";
    const openedAt = performance.now();
    let chosen = false;
    const chooseRelic = (rk) => {
      if (chosen) return;
      chosen = true;
      SFX.unlock();
      relicModal.hidden = true;
      releaseAllInputs(false);
      engine.applyRelicChoice(rk.id);
    };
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
      bindModalTap(btn, () => chooseRelic(rk), openedAt);
      relicChoices.appendChild(btn);
    });
    relicAutoAction = picks.length > 0 ? () => chooseRelic(picks[0]) : null;
    relicModal.hidden = false;
  }

  let nextStageToLaunch = "hotungmau";

  function onStageClear(res) {
    releaseAllInputs(true);
    saveState = res.saveState;
    levelupModal.hidden = true;
    if (relicModal) relicModal.hidden = true;
    const st = res.stage || {};
    nextStageToLaunch = st.nextStageId || "goldmark";
    const nextCfg = (CFG.stages || []).find((x) => x.id === nextStageToLaunch);
    const nextUnlocked = nextCfg ? STORAGE.isStageUnlocked(saveState, nextCfg) : true;
    const effLv = STORAGE.getEffectiveLevel(saveState);
    const diffObj = res.difficulty || engine.getDifficultyConfig();
    const diffTag = diffObj ? ` [${diffObj.shortName}]` : "";
    if (scTitle) scTitle.textContent = `${st.icon || "🏙️"} ${st.name || "지역"}${diffTag} 해방 완료!`;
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
    releaseAllInputs(true);
    saveState = res.saveState;
    hudLayer.hidden = true;
    levelupModal.hidden = true;
    if (relicModal) relicModal.hidden = true;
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
      engine.saveState = saveState;
      updateSaveTimeLabel();
    },
  }, surv3dCanvas);
  engine.saveState = saveState;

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
    const goalLv = CFG.worldMapGoalLv || 80;
    const nextLocked = STORAGE.getNextLockedStage(saveState);
    if (recRank) recRank.textContent = `Lv.${effLv}`;
    if (rankLvTxt) rankLvTxt.textContent = `⭐ Lv.${effLv} / ${goalLv} (${pct}%)`;
    if (rankNextTxt) {
      if (effLv >= goalLv && !nextLocked) {
        rankNextTxt.textContent = t("worldMasterDone");
      } else if (nextLocked) {
        rankNextTxt.textContent = t("nextStageLbl", { name: getStageShort(nextLocked), lv: nextLocked.unlockLv });
      } else {
        rankNextTxt.textContent = t("worldMasterNext", { lv: effLv });
      }
    }
    if (rankFill) rankFill.style.width = `${Math.min(100, Math.round((effLv / goalLv) * 100))}%`;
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
      const dispShort = getStageShort(st);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = `stage-opt-${st.id}`;
      btn.className = "stage-opt-btn"
        + (st.id === curId ? " is-active" : "")
        + (isCle ? " is-cleared" : "")
        + (!unlocked ? " is-locked" : "");
      const lvPill = unlocked
        ? `<span class="stage-lv-tag">${st.levelBand || `Lv.${st.unlockLv || 1}+`}</span>`
        : `<span class="stage-lv-tag">🔒 Lv.${st.unlockLv}</span>`;
      const subTxt = !unlocked
        ? `${st.levelBand} · 🪙${st.rewardMult}x`
        : isCle
          ? t("stamped")
          : `${t("bossReq", { lv: st.bossReqLv || 5 })} · 🪙${st.rewardMult}x`;
      const mobThumb = st.mobImg
        ? `<img class="stage-mob-ico" src="${st.mobImg}" loading="lazy" decoding="async" alt="${st.mobName || st.name}" />`
        : "";
      btn.innerHTML = `<div class="stage-top-row">${lvPill}${mobThumb}</div><span>${dispShort}</span><small>${subTxt}</small>`;
      btn.addEventListener("click", () => {
        SFX.unlock();
        if (!unlocked) {
          if (SFX.dashWarn) SFX.dashWarn();
          if (stageDesc) {
            stageDesc.classList.add("is-locked-warn");
            stageDesc.textContent = t("lockedWarn", { lv: st.unlockLv, name: dispShort, cur: effLv });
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
      stageDesc.textContent = `${curSt.country} · [${curSt.levelBand}] · ${t("bossReq", { lv: curSt.bossReqLv || 5 })} — ${curSt.desc}`;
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
      lobbySaveTime.textContent = t("saveAuto");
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

  // ===== 🐾 동물 친구 펫 도감 (돼지·박쥐·벌) · 영입 · 강화 · 슬롯 확장 · 장착 UI =====
  function makePetAvatarSvg(species) {
    if (species === "pig") {
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="16" cy="18" rx="8" ry="10" transform="rotate(-24 16 18)" fill="#f472b6" stroke="#be185d" stroke-width="2"/>
        <ellipse cx="48" cy="18" rx="8" ry="10" transform="rotate(24 48 18)" fill="#f472b6" stroke="#be185d" stroke-width="2"/>
        <circle cx="32" cy="35" r="22" fill="#f9a8d4" stroke="#db2777" stroke-width="2.2"/>
        <circle cx="22" cy="31" r="4.2" fill="#1e293b"/><circle cx="20.8" cy="29.5" r="1.5" fill="#fff"/>
        <circle cx="42" cy="31" r="4.2" fill="#1e293b"/><circle cx="40.8" cy="29.5" r="1.5" fill="#fff"/>
        <ellipse cx="15" cy="38" rx="4.2" ry="2.6" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="49" cy="38" rx="4.2" ry="2.6" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="32" cy="40" rx="10" ry="7.2" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.8"/>
        <ellipse cx="28.5" cy="40" rx="2.1" ry="3.1" fill="#be185d"/>
        <ellipse cx="35.5" cy="40" rx="2.1" ry="3.1" fill="#be185d"/>
        <path d="M26 50 Q32 54 38 50" fill="none" stroke="#be185d" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`;
    }
    if (species === "bat") {
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M4 33 Q12 18 22 28 Q16 38 14 43 Q10 38 4 33 Z" fill="#9333ea" stroke="#581c87" stroke-width="1.8"/>
        <path d="M60 33 Q52 18 42 28 Q48 38 50 43 Q54 38 60 33 Z" fill="#9333ea" stroke="#581c87" stroke-width="1.8"/>
        <polygon points="18,22 22,9 29,20" fill="#a855f7" stroke="#581c87" stroke-width="1.8"/>
        <polygon points="46,22 42,9 35,20" fill="#a855f7" stroke="#581c87" stroke-width="1.8"/>
        <polygon points="20,20 22.5,13 27,20" fill="#f0abfc"/>
        <polygon points="44,20 41.5,13 37,20" fill="#f0abfc"/>
        <circle cx="32" cy="35" r="19" fill="#a855f7" stroke="#581c87" stroke-width="2.2"/>
        <ellipse cx="32" cy="42" rx="11" ry="8" fill="#d8b4fe" opacity="0.72"/>
        <circle cx="24" cy="32" r="4.8" fill="#fef08a"/><circle cx="24" cy="32" r="2.6" fill="#1e1b4b"/><circle cx="22.8" cy="30.6" r="1.2" fill="#fff"/>
        <circle cx="40" cy="32" r="4.8" fill="#fef08a"/><circle cx="40" cy="32" r="2.6" fill="#1e1b4b"/><circle cx="38.8" cy="30.6" r="1.2" fill="#fff"/>
        <ellipse cx="18" cy="38" rx="3.2" ry="2" fill="#f472b6" opacity="0.65"/>
        <ellipse cx="46" cy="38" rx="3.2" ry="2" fill="#f472b6" opacity="0.65"/>
        <path d="M26 42 Q32 46 38 42" fill="none" stroke="#3b0764" stroke-width="2" stroke-linecap="round"/>
        <polygon points="28,43 29.5,46.5 31,43.5" fill="#fff"/>
        <polygon points="36,43 34.5,46.5 33,43.5" fill="#fff"/>
      </svg>`;
    }
    // bee
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="22" cy="18" rx="10" ry="7" transform="rotate(-22 22 18)" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.8" opacity="0.92"/>
      <ellipse cx="42" cy="18" rx="10" ry="7" transform="rotate(22 42 18)" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.8" opacity="0.92"/>
      <path d="M26 16 Q23 8 19 10" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
      <path d="M38 16 Q41 8 45 10" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
      <circle cx="19" cy="10" r="2.2" fill="#f59e0b"/>
      <circle cx="45" cy="10" r="2.2" fill="#f59e0b"/>
      <ellipse cx="32" cy="37" rx="21" ry="18" fill="#facc15" stroke="#a16207" stroke-width="2.2"/>
      <path d="M13 38 Q32 42 51 38" fill="none" stroke="#1e293b" stroke-width="4.6" stroke-linecap="round"/>
      <path d="M16 46 Q32 50 48 46" fill="none" stroke="#1e293b" stroke-width="4.2" stroke-linecap="round"/>
      <circle cx="24" cy="31" r="4" fill="#1e293b"/><circle cx="22.8" cy="29.6" r="1.4" fill="#fff"/>
      <circle cx="40" cy="31" r="4" fill="#1e293b"/><circle cx="38.8" cy="29.6" r="1.4" fill="#fff"/>
      <ellipse cx="18" cy="34.5" rx="3.4" ry="2.1" fill="#fb7185" opacity="0.72"/>
      <ellipse cx="46" cy="34.5" rx="3.4" ry="2.1" fill="#fb7185" opacity="0.72"/>
      <path d="M28 34.5 Q32 37.5 36 34.5" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }

  function renderPetBadge() {
    const petsRoot = (CFG && CFG.pets) || {};
    const defaultSlots = Math.max(1, Number(petsRoot.defaultEquipSlots) || 1);
    const curSlots = (saveState && saveState.pets && Number(saveState.pets.equipSlots)) || defaultSlots;
    const eqCnt = (saveState && saveState.pets && Array.isArray(saveState.pets.equipped))
      ? saveState.pets.equipped.length
      : 0;
    if (petEquippedBadge) {
      petEquippedBadge.textContent = `${eqCnt}/${curSlots}`;
    }
  }

  function renderPetModal() {
    if (!petList) return;
    const petsRoot = (CFG && CFG.pets) || {};
    const list = Array.isArray(petsRoot.list) ? petsRoot.list : [];
    const defaultSlots = Math.max(1, Number(petsRoot.defaultEquipSlots) || 1);
    const maxSlots = Math.max(defaultSlots, Number(petsRoot.maxEquipSlots) || 2);
    const expandCost = Math.max(0, Number(petsRoot.slotExpandCost) || 220);
    const stPets = (saveState && saveState.pets) || { unlocked: [], levels: {}, equipped: [], equipSlots: defaultSlots };
    const curSlots = Math.max(1, Math.min(maxSlots, Number(stPets.equipSlots) || defaultSlots));

    if (petSlotInfo) {
      petSlotInfo.textContent = `🐾 장착: ${stPets.equipped.length} / ${curSlots}마리 (도감 ${stPets.unlocked.length}/${list.length})`;
    }
    if (petGoldInfo) {
      petGoldInfo.textContent = `🪙 ${saveState.gold || 0}G`;
    }
    if (btnExpandPetSlot) {
      if (curSlots < maxSlots) {
        btnExpandPetSlot.hidden = false;
        btnExpandPetSlot.textContent = `🔓 ${curSlots + 1}번 슬롯 확장 (🪙 ${expandCost}G)`;
        btnExpandPetSlot.disabled = (saveState.gold || 0) < expandCost;
      } else {
        btnExpandPetSlot.hidden = true;
      }
    }

    petList.innerHTML = "";
    list.forEach((p) => {
      const unlocked = stPets.unlocked.includes(p.id);
      const equipped = stPets.equipped.includes(p.id);
      const lv = unlocked ? Math.max(1, Number(stPets.levels[p.id]) || 1) : 1;
      const maxLv = Math.max(1, Number(p.maxLv) || 5);
      const stats = engine.getPetEffectiveStats ? engine.getPetEffectiveStats(p, lv) : null;

      let statText = "";
      if (stats) {
        if (p.role === "collector") {
          statText = `🐷 탐색 ${stats.collectRadius}px · 자석 ${stats.magnetPullRadius}px · 골드+${Math.round(stats.goldBonus * 100)}%`;
        } else if (p.role === "vampire") {
          statText = `🦇 데미지 ${stats.damage} · 명중 회복 +${stats.healOnHit}HP · 공속 ${stats.attackInterval}s`;
        } else {
          statText = `🐝 연사 ${stats.attackInterval}s · 데미지 ${stats.damage} · 사거리 ${stats.attackRange}px`;
        }
      }

      const card = document.createElement("div");
      card.className = `pet-item${equipped ? " is-equipped" : ""}${!unlocked ? " is-locked" : ""}`;
      card.innerHTML = `
        <div class="pet-item-head">
          <div class="pet-svg-avatar" style="border-color:${p.auraColor || "#facc15"}">${makePetAvatarSvg(p.species)}</div>
          <div class="pet-meta">
            <div class="pet-name-row">
              <span>${p.icon || "🐾"} ${p.name}</span>
              <span class="pet-lv-tag">${unlocked ? `Lv.${lv}/${maxLv}` : "🔒 미보유"}</span>
            </div>
            <div class="pet-role-title">${p.title || ""}</div>
          </div>
        </div>
        <div class="pet-desc">${p.desc || ""}</div>
        <div class="pet-stats-box">${statText}</div>
        <div class="pet-actions"></div>
      `;

      const actWrap = card.querySelector(".pet-actions");
      if (!unlocked) {
        const unlockCost = Math.max(0, Number(p.unlockCost) || 0);
        const btnBuy = document.createElement("button");
        btnBuy.type = "button";
        btnBuy.className = "pet-act-btn is-gold";
        btnBuy.textContent = `🪙 ${unlockCost}G 영입하기`;
        btnBuy.disabled = (saveState.gold || 0) < unlockCost;
        btnBuy.addEventListener("click", () => {
          SFX.unlock();
          const res = STORAGE.unlockPet(saveState, p.id);
          if (res.ok) {
            SFX.levelUp();
            engine.saveState = saveState;
            refreshLobby();
            renderPetModal();
          }
        });
        actWrap.appendChild(btnBuy);
      } else {
        const btnEq = document.createElement("button");
        btnEq.type = "button";
        btnEq.className = `pet-act-btn ${equipped ? "is-equipped" : "is-equip"}`;
        const isFull = !equipped && stPets.equipped.length >= curSlots;
        btnEq.textContent = equipped ? "✅ 장착 중" : isFull ? "🔄 교체 장착" : "➕ 장착하기";
        btnEq.addEventListener("click", () => {
          SFX.unlock();
          const res = STORAGE.toggleEquipPet(saveState, p.id);
          if (res.ok) {
            SFX.gem();
            engine.saveState = saveState;
            refreshLobby();
            renderPetModal();
          }
        });
        actWrap.appendChild(btnEq);

        const upCost = STORAGE.getPetUpgradeCost(p, lv);
        const btnUp = document.createElement("button");
        btnUp.type = "button";
        btnUp.className = "pet-act-btn is-gold";
        if (lv >= maxLv) {
          btnUp.textContent = "🌟 MAX";
          btnUp.disabled = true;
        } else {
          btnUp.textContent = `⬆️ 강화 (${upCost}G)`;
          btnUp.disabled = (saveState.gold || 0) < upCost;
          btnUp.addEventListener("click", () => {
            SFX.unlock();
            const res = STORAGE.upgradePet(saveState, p.id);
            if (res.ok) {
              SFX.levelUp();
              engine.saveState = saveState;
              refreshLobby();
              renderPetModal();
            }
          });
        }
        actWrap.appendChild(btnUp);
      }

      petList.appendChild(card);
    });
  }

  function openPetModal() {
    const fresh = STORAGE.load();
    if (fresh && fresh.savedAt >= (saveState.savedAt || 0)) {
      saveState = fresh;
      engine.saveState = saveState;
    }
    renderPetModal();
    if (petModal) petModal.hidden = false;
  }

  let lastTutHighlightKey = "";
  let lastTutStepKey = "";

  function pickTutText(val, lang) {
    if (!val) return "";
    if (typeof val === "string") return val;
    const l = lang || (saveState && saveState.lang) || "ko";
    return val[l] || val.ko || val.en || "";
  }

  function clearTutorialHighlights() {
    document.querySelectorAll(".tut-highlight").forEach((el) => el.classList.remove("tut-highlight"));
    lastTutHighlightKey = "";
    if (tutPointer) tutPointer.hidden = true;
  }

  function positionTutorialPointer(targetId, labelText) {
    if (!tutPointer || !hudLayer) return;
    if (!targetId) {
      tutPointer.hidden = true;
      return;
    }
    const el = document.getElementById(targetId);
    if (!el || el.hidden) {
      tutPointer.hidden = true;
      return;
    }
    const hudRect = hudLayer.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (hudRect.width < 10 || r.width < 4) {
      tutPointer.hidden = true;
      return;
    }
    const cx = Math.max(76, Math.min(hudRect.width - 76, (r.left - hudRect.left) + r.width * 0.5));
    const topY = Math.max(44, (r.top - hudRect.top) - 6);
    tutPointer.style.left = `${Math.round(cx)}px`;
    tutPointer.style.top = `${Math.round(topY)}px`;
    if (tutPointerTxt) tutPointerTxt.textContent = labelText || "👇 여기!";
    tutPointer.hidden = false;
  }

  function renderTutorialHud(tut) {
    const lang = (saveState && saveState.lang) || "ko";
    const showVisible = !!(tut && tut.active && tut.visible && tut.step);

    // Step 4 (levelup_pick): 레벨업 모달 내부 전용 말풍선 처리!
    if (lvupTutGuide) {
      if (showVisible && tut.inModal) {
        const st = tut.step;
        lvupTutGuide.hidden = false;
        if (lvupTutTitle) lvupTutTitle.textContent = `${st.icon || "⭐"} ${tut.stepIdx + 1}/${tut.totalSteps} ${pickTutText(st.title, lang)}`;
        if (lvupTutDesc) lvupTutDesc.textContent = pickTutText(st.text, lang);
        if (lvupTutVi) {
          const viSub = (tut.showBilingualSub && lang !== "vi" && st.text && st.text.vi) ? `🇻🇳 ${st.text.vi}` : "";
          lvupTutVi.textContent = viSub;
          lvupTutVi.hidden = !viSub;
        }
      } else {
        lvupTutGuide.hidden = true;
      }
    }

    if (!tutorialHud) return;
    if (!showVisible || tut.inModal) {
      if (!tutorialHud.hidden) tutorialHud.hidden = true;
      if (!showVisible) {
        if (lastTutHighlightKey) clearTutorialHighlights();
        lastTutStepKey = "";
      } else if (tut.inModal) {
        if (tutPointer) tutPointer.hidden = true;
        const hlIds = Array.isArray(tut.step.highlightIds) ? tut.step.highlightIds : [];
        const hlKey = hlIds.join(",");
        if (hlKey !== lastTutHighlightKey) {
          clearTutorialHighlights();
          lastTutHighlightKey = hlKey;
          hlIds.forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.classList.add("tut-highlight");
          });
        }
      }
      return;
    }

    tutorialHud.hidden = false;
    const step = tut.step;
    const stepKey = `${tut.stepIdx}:${tut.totalSteps}:${tut.bonusGold || 0}:${lang}`;
    if (stepKey !== lastTutStepKey) {
      lastTutStepKey = stepKey;
      if (tutCharName && tut.guideCharacter) {
        tutCharName.textContent = pickTutText(tut.guideCharacter.name, lang) || "꿀꿀 가이드";
      }
      if (tutIcon) tutIcon.textContent = step.icon || "📖";
      if (tutTitle) tutTitle.textContent = `${tut.stepIdx + 1}/${tut.totalSteps} ${pickTutText(step.title, lang)}`;
      if (tutDesc) tutDesc.textContent = pickTutText(step.text, lang);
      if (tutSubVi) {
        const sub = (tut.showBilingualSub && lang !== "vi" && step.text && step.text.vi)
          ? `🇻🇳 ${step.text.vi}`
          : (tut.showBilingualSub && lang === "vi" && step.text && step.text.ko ? `🇰🇷 ${step.text.ko}` : "");
        tutSubVi.textContent = sub;
        tutSubVi.hidden = !sub;
      }
      if (tutDots) {
        let html = "";
        for (let i = 0; i < tut.totalSteps; i += 1) {
          const cls = i < tut.stepIdx ? "is-done" : (i === tut.stepIdx ? "is-active" : "");
          html += `<span class="tut-dot ${cls}"></span>`;
        }
        tutDots.innerHTML = html;
      }
      if (btnTutNext) {
        if (tut.isLast) {
          btnTutNext.textContent = tut.bonusGold > 0 ? `🎉 완료! (+${tut.bonusGold}G)` : "🎉 완료!";
        } else {
          btnTutNext.textContent = "다음 ▶";
        }
      }
    }
    if (tutFill) tutFill.style.width = `${Math.max(8, tut.pct || 0)}%`;

    const hlIds = Array.isArray(step.highlightIds) ? step.highlightIds : [];
    const hlKey = hlIds.join(",");
    if (hlKey !== lastTutHighlightKey) {
      clearTutorialHighlights();
      lastTutHighlightKey = hlKey;
      hlIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add("tut-highlight");
      });
    }
    positionTutorialPointer(step.pointerTargetId, pickTutText(step.arrowLabel, lang));
  }

  function renderDifficultyBar(containerEl, descEl) {
    if (!containerEl) return;
    const diffRoot = (CFG && CFG.difficulties) || {};
    const list = Array.isArray(diffRoot.list) ? diffRoot.list : [];
    const curId = STORAGE.sanitizeDifficultyId
      ? STORAGE.sanitizeDifficultyId(saveState.difficultyId)
      : (saveState.difficultyId || diffRoot.defaultId || "easy");
    saveState.difficultyId = curId;
    containerEl.innerHTML = "";
    list.forEach((d) => {
      const active = d.id === curId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.diffId = d.id;
      btn.className = `diff-opt-btn is-${d.id}${active ? " is-active" : ""}`;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.innerHTML = `
        <span class="diff-check">✓</span>
        <span class="diff-ico">${d.icon}</span>
        <span class="diff-name">${d.name}</span>
        <span class="diff-stars">${d.stars || ""}</span>
      `;
      btn.addEventListener("click", () => {
        SFX.unlock();
        SFX.gem();
        saveState.difficultyId = d.id;
        engine.setDifficulty(d.id);
        renderDifficultySelector();
      });
      containerEl.appendChild(btn);
    });
    if (descEl) {
      const curD = list.find((d) => d.id === curId) || list[0];
      if (curD) {
        const spP = Math.round((curD.spawnSpeedMult || 1) * 100);
        const mxP = Math.round((curD.maxEnemiesMult || 1) * 100);
        const hpP = Math.round((curD.enemyHpMult || 1) * 100);
        const dmgP = Math.round((curD.enemyDmgMult || 1) * 100);
        descEl.innerHTML = `
          <div>${curD.icon} <b>${curD.name} (${curD.subLabel || ""})</b> — ${curD.desc}</div>
          <div class="diff-stat-tags">
            <span class="diff-stat-pill">⚡ 스폰 ${spP}%</span>
            <span class="diff-stat-pill">👾 적 수 ${mxP}%</span>
            <span class="diff-stat-pill">❤️ 적 체력 ${hpP}%</span>
            <span class="diff-stat-pill">💥 적 공격 ${dmgP}%</span>
          </div>
        `;
      }
    }
  }

  function renderDifficultySelector() {
    renderDifficultyBar(diffGrid, diffDesc);
    renderDifficultyBar(introDiffGrid, introDiffDesc);
  }

  function refreshLobby() {
    applyLanguage();
    recKills.textContent = saveState.bestKills;
    recTime.textContent = fmtTime(saveState.bestTimeSec);
    recGold.textContent = `${saveState.gold}G`;

    heroGrid.innerHTML = "";
    CFG.heroes.forEach((h) => {
      const sel = h.id === saveState.heroId;
      const hName = getHeroName(h);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hero-pick" + (sel ? " is-selected" : "");
      btn.innerHTML = `
        <img src="${h.imagePath}" alt="${hName}" />
        <span class="hero-pick-name">${h.icon} ${hName}</span>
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
    const effLv = STORAGE.getEffectiveLevel(saveState);
    const tierCfg = STORAGE.getHeroTier ? STORAGE.getHeroTier(effLv) : null;
    const lang = getLang();
    const tierLabel = tierCfg ? ((tierCfg.name && tierCfg.name[lang]) || (tierCfg.name && tierCfg.name.ko) || "") : "";
    const tierBadgeHtml = tierCfg
      ? `<span class="hero-tier-badge" style="border-color:${tierCfg.color};color:${tierCfg.color}">${t("tierLbl")} T${tierCfg.tier}: ${tierLabel}</span>`
      : "";
    heroDesc.innerHTML = `${cur.icon} <b>${getHeroName(cur)}</b> [${cur.weaponName}] ${tierBadgeHtml}<br/>${cur.desc}`;
    renderStageSelector();
    renderDifficultySelector();
    syncCameraButtons();
    renderArmory(lobbyArmory);
    renderResumeBox();
    updateSaveTimeLabel();
    renderQuestBadge();
    renderPetBadge();
  }

  let userChosePortrait = false;

  // ===== 📱 모바일 실제 가시 뷰포트 동기화 + 전체화면(주소창/하단바 숨김) + 아이폰 Zalo 90° 자동 가로모드 =====
  function isKakaoInApp() {
    return /KAKAOTALK/i.test(navigator.userAgent || "");
  }

  function isZaloInApp() {
    return /Zalo/i.test(navigator.userAgent || "");
  }

  function isIosDevice() {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return true;
    return navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1;
  }

  function isInAppBrowser() {
    const ua = navigator.userAgent || "";
    if (/Zalo|KAKAOTALK|FBAN|FBAV|Instagram|Line|MicroMessenger|WebView|\bwv\b/i.test(ua)) return true;
    // 아이폰 Zalo 등 iOS WKWebView 인앱 브라우저는 UA에 'Zalo'를 빼고 'Safari/'도 누락되는 경우가 많음!
    if (isIosDevice() && !/Safari\//i.test(ua)) return true;
    return false;
  }

  function isRotatedLandscape() {
    return document.documentElement.classList.contains("is-rotated-landscape");
  }

  function syncRotateUi() {
    const active = !!forcedLandscape;
    if (btnLobbyRotate) {
      btnLobbyRotate.textContent = active ? t("btnRotateOn") : t("btnRotate");
      btnLobbyRotate.classList.toggle("is-active", active);
    }
    if (btnRotateHud) {
      btnRotateHud.classList.toggle("is-active", active);
      btnRotateHud.textContent = active ? "📱" : "🔄";
    }
  }

  function toggleRotateLandscape(forceVal) {
    const next = typeof forceVal === "boolean" ? forceVal : !forcedLandscape;
    forcedLandscape = next;
    userChosePortrait = !next;
    syncRotateUi();
    syncViewportMetrics();
    return forcedLandscape;
  }

  function isTouchMobile() {
    return ("ontouchstart" in window) || (navigator.maxTouchPoints > 0) || window.innerWidth <= 960;
  }

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function openInExternalBrowser() {
    const curUrl = window.location.href;
    if (isKakaoInApp()) {
      window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(curUrl)}`;
      return true;
    }
    return false;
  }

  function syncFullscreenUi() {
    const isFs = !!getFullscreenElement();
    if (btnFullscreen) {
      btnFullscreen.textContent = isFs ? "🗗" : "⛶";
      btnFullscreen.classList.toggle("is-active", isFs);
      btnFullscreen.title = isFs ? "전체화면 종료" : "전체화면 전환 (주소창 숨기기)";
    }
    if (btnLobbyFullscreen) {
      btnLobbyFullscreen.textContent = isFs ? t("btnFsOn") : t("btnFs");
      btnLobbyFullscreen.classList.toggle("is-active", isFs);
    }
  }

  async function requestAppFullscreen() {
    const el = document.documentElement;
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: "hide" });
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      } else if (isKakaoInApp()) {
        openInExternalBrowser();
        return false;
      } else {
        return false;
      }
      if (screen.orientation && screen.orientation.lock && window.innerWidth > window.innerHeight) {
        screen.orientation.lock("landscape").catch(() => {});
      }
      syncFullscreenUi();
      setTimeout(syncViewportMetrics, 120);
      return true;
    } catch (_err) {
      if (isKakaoInApp()) openInExternalBrowser();
      return false;
    }
  }

  async function toggleFullscreen() {
    try {
      if (getFullscreenElement()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        await requestAppFullscreen();
      }
    } catch (_err) {
      // 일부 인앱 브라우저 제한 무시
    }
    syncFullscreenUi();
    setTimeout(syncViewportMetrics, 120);
  }

  function tryAutoFullscreen() {
    const vpCfg = (CFG && CFG.viewport) || {};
    if (!vpCfg.autoFullscreenOnStart) return;
    if (!isTouchMobile() || isKakaoInApp() || getFullscreenElement()) return;
    requestAppFullscreen();
  }

  function syncViewportMetrics() {
    const vv = window.visualViewport;
    const rawW = Math.max(240, Math.round((vv && vv.width) || window.innerWidth || 420));
    const rawH = Math.max(240, Math.round((vv && vv.height) || window.innerHeight || 840));

    // 📱 아이폰 Zalo / 카톡 / iOS 세로 고정 인앱 브라우저에서는 접속 즉시 자동으로 90° 가로화면 진입!
    if (rawH > rawW && !forcedLandscape && !userChosePortrait && (isZaloInApp() || isInAppBrowser() || isIosDevice())) {
      forcedLandscape = true;
      syncRotateUi();
    }

    const shouldRotate = forcedLandscape && rawH > rawW;
    const w = shouldRotate ? rawH : rawW;
    const h = shouldRotate ? rawW : rawH;
    const vpCfg = (CFG && CFG.viewport) || {};
    const maxCompactH = vpCfg.compactLandscapeMaxHeight || 520;
    const isCompactLandscape = w > h && h <= maxCompactH;

    document.documentElement.style.setProperty("--raw-w", `${rawW}px`);
    document.documentElement.style.setProperty("--raw-h", `${rawH}px`);
    document.documentElement.style.setProperty("--app-w", `${w}px`);
    document.documentElement.style.setProperty("--app-h", `${h}px`);
    document.documentElement.classList.toggle("is-rotated-landscape", shouldRotate);
    document.documentElement.classList.toggle("is-compact-landscape", isCompactLandscape);
    document.documentElement.classList.toggle("is-fullscreen", !!getFullscreenElement());

    if (zaloRotateBanner) {
      zaloRotateBanner.hidden = !(rawH > rawW && !shouldRotate && (isZaloInApp() || isInAppBrowser() || isIosDevice()));
    }

    if (typeof engine !== "undefined" && engine && engine.resize) {
      engine.resize();
    }
  }

  // 📱 폰을 가로로 눕힐 때(기울기 센서 지원 환경) 자동으로 90° 가로모드 복귀!
  if (typeof window.DeviceOrientationEvent !== "undefined") {
    window.addEventListener("deviceorientation", (ev) => {
      if (typeof ev.gamma !== "number") return;
      const rawW = window.innerWidth || 420;
      const rawH = window.innerHeight || 840;
      if (rawH > rawW && !forcedLandscape && Math.abs(ev.gamma) > 48) {
        toggleRotateLandscape(true);
      }
    }, { passive: true });
  }

  if (kakaoOpenBanner && isKakaoInApp()) {
    kakaoOpenBanner.hidden = false;
  }
  if (btnOpenExternal) {
    btnOpenExternal.addEventListener("click", () => {
      openInExternalBrowser();
    });
  }
  if (btnZaloRotate) {
    bindModalTap(btnZaloRotate, () => {
      SFX.unlock();
      toggleRotateLandscape(true);
    }, 0);
  }
  if (btnLobbyRotate) {
    bindModalTap(btnLobbyRotate, () => {
      SFX.unlock();
      toggleRotateLandscape();
    }, 0);
  }
  if (btnRotateHud) {
    bindModalTap(btnRotateHud, () => {
      SFX.unlock();
      toggleRotateLandscape();
    }, 0);
  }
  if (btnFullscreen) {
    btnFullscreen.addEventListener("click", () => {
      SFX.unlock();
      toggleFullscreen();
    });
  }
  if (btnLobbyFullscreen) {
    btnLobbyFullscreen.addEventListener("click", () => {
      SFX.unlock();
      toggleFullscreen();
    });
  }
  window.addEventListener("resize", syncViewportMetrics);
  window.addEventListener("orientationchange", () => setTimeout(syncViewportMetrics, 140));
  document.addEventListener("fullscreenchange", () => { syncFullscreenUi(); syncViewportMetrics(); });
  document.addEventListener("webkitfullscreenchange", () => { syncFullscreenUi(); syncViewportMetrics(); });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncViewportMetrics);
    window.visualViewport.addEventListener("scroll", syncViewportMetrics);
  }

  // ===== ⏳ 에셋 선로딩 스플래시 제어 (바닥·캐릭터·적 텍스처 100% 준비 후에만 씬 노출!) =====
  let bootLoaderHidden = false;
  let bootPreloadInFlight = null;

  function showBootLoader(titleText, subText) {
    if (!bootLoader) return;
    bootLoaderHidden = false;
    bootLoader.hidden = false;
    bootLoader.classList.remove("is-fadeout");
    if (bootLoaderTitle && titleText) bootLoaderTitle.textContent = titleText;
    if (bootLoaderSub && subText) bootLoaderSub.textContent = subText;
    if (bootLoaderFill) bootLoaderFill.style.width = "14%";
    if (bootLoaderPct) bootLoaderPct.textContent = "14%";
  }

  function updateBootLoaderProgress(done, total) {
    const ratio = total > 0 ? Math.max(0.12, Math.min(1, done / total)) : 1;
    const pct = Math.round(ratio * 100);
    if (bootLoaderFill) bootLoaderFill.style.width = `${pct}%`;
    if (bootLoaderPct) bootLoaderPct.textContent = `${pct}%`;
  }

  function hideBootLoader() {
    if (!bootLoader || bootLoaderHidden) return;
    bootLoaderHidden = true;
    if (bootLoaderFill) bootLoaderFill.style.width = "100%";
    if (bootLoaderPct) bootLoaderPct.textContent = "100%";
    bootLoader.classList.add("is-fadeout");
    setTimeout(() => {
      if (bootLoaderHidden && bootLoader) bootLoader.hidden = true;
    }, 240);
  }

  function runAssetPreloadGate(stageId, heroId, titleText, onReady) {
    const preCfg = (CFG && CFG.preloader) || {};
    if (preCfg.enabled === false) {
      engine.assetsReady = true;
      engine.prewarmRender();
      hideBootLoader();
      if (typeof onReady === "function") onReady();
      return Promise.resolve();
    }
    const targetStage = stageId || engine.stageId;
    const targetHero = heroId || (engine.hero && engine.hero.id) || "kkoryong";
    if (engine.assetsReady && engine.areEssentialAssetsReady(targetStage, targetHero)) {
      hideBootLoader();
      if (typeof onReady === "function") onReady();
      return Promise.resolve();
    }
    const startedAt = performance.now();
    const minMs = Math.max(0, Number(preCfg.minDisplayMs) || 140);
    showBootLoader(titleText || "꼬룡이 출격 준비 중…", "바닥·캐릭터·스테이지 불러오는 중");
    const task = engine.preloadEssentialAssets(targetStage, targetHero, (done, total) => {
      updateBootLoaderProgress(done, total);
    }).then((rep) => {
      const elapsed = performance.now() - startedAt;
      const waitMore = Math.max(0, minMs - elapsed);
      return new Promise((resolve) => {
        setTimeout(() => {
          syncViewportMetrics();
          engine.prewarmRender();
          if (typeof onReady === "function") onReady(rep);
          // 1프레임 렌더 보장 후 스플래시 페이드아웃 (검정 프레임 0%)
          requestAnimationFrame(() => {
            hideBootLoader();
            resolve(rep);
          });
        }, waitMore);
      });
    });
    bootPreloadInFlight = task;
    return task;
  }

  function _startBattleImmediate() {
    releaseAllInputs(false);
    tryAutoFullscreen();
    lobbyModal.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageIntroModal) stageIntroModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    if (saveModal) saveModal.hidden = true;
    if (questModal) questModal.hidden = true;
    if (petModal) petModal.hidden = true;
    if (relicModal) relicModal.hidden = true;
    hudLayer.hidden = false;
    engine.startGame(saveState);
    syncViewportMetrics();
    engine.prewarmRender();
  }

  function launchBattleNow() {
    const targetStage = engine.stageId;
    const targetHero = (engine.hero && engine.hero.id) || "kkoryong";
    if (!engine.assetsReady || !engine.areEssentialAssetsReady(targetStage, targetHero)) {
      return runAssetPreloadGate(targetStage, targetHero, "스테이지 불러오는 중…", () => {
        _startBattleImmediate();
      });
    }
    _startBattleImmediate();
    return Promise.resolve();
  }

  function openStageIntroModal() {
    const stCfg = engine.getStageConfig ? engine.getStageConfig() : (CFG.stages && CFG.stages[0]);
    const edu = stCfg && stCfg.eduIntro;
    if (!stageIntroModal || !edu) {
      launchBattleNow();
      return;
    }
    releaseAllInputs(true);
    lobbyModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    if (eduArenaImg && stCfg.arenaImg) eduArenaImg.src = stCfg.arenaImg;
    if (eduBossImg && stCfg.bossImg) eduBossImg.src = stCfg.bossImg;
    if (eduTitleKo) eduTitleKo.textContent = `${stCfg.icon || "🗺️"} ${edu.titleKo || stCfg.name}`;
    if (eduTitleVi) eduTitleVi.textContent = edu.titleVi || "";
    if (eduFactKo) eduFactKo.textContent = `🇰🇷 ${edu.ko || stCfg.postcard || ""}`;
    if (eduFactVi) eduFactVi.textContent = `🇻🇳 ${edu.vi || ""}`;
    currentEduWord = edu.viWord || "Xin chào";
    if (eduViWord) eduViWord.textContent = currentEduWord;
    if (eduViPron) eduViPron.textContent = edu.viPron ? `(${edu.viPron})` : "";
    if (eduKoMean) eduKoMean.textContent = edu.koMeaning || "";
    if (eduBossHint) eduBossHint.textContent = stCfg.bossPatternHint || stCfg.bossName || "";
    renderDifficultySelector();
    stageIntroModal.hidden = false;
  }

  if (btnEduGo) {
    bindModalTap(btnEduGo, () => {
      SFX.unlock();
      launchBattleNow();
    }, 0);
  }
  if (btnEduSpeak) {
    bindModalTap(btnEduSpeak, () => {
      SFX.unlock();
      try {
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(currentEduWord);
          u.lang = "vi-VN";
          u.rate = 0.88;
          window.speechSynthesis.speak(u);
        }
      } catch (_e) {}
    }, 0);
  }

  function startBattle() {
    openStageIntroModal();
  }

  function _resumeBattleImmediate() {
    releaseAllInputs(false);
    tryAutoFullscreen();
    lobbyModal.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageIntroModal) stageIntroModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    if (saveModal) saveModal.hidden = true;
    if (questModal) questModal.hidden = true;
    if (petModal) petModal.hidden = true;
    if (relicModal) relicModal.hidden = true;
    hudLayer.hidden = false;
    engine.resumeGame(saveState);
    syncCameraButtons();
    syncViewportMetrics();
    engine.prewarmRender();
  }

  function resumeBattle() {
    if (!saveState || !saveState.activeRun) {
      startBattle();
      return;
    }
    const run = saveState.activeRun;
    const targetStage = (run && run.stageId) || engine.stageId;
    const targetHero = (run && run.heroId) || (engine.hero && engine.hero.id) || "kkoryong";
    if (!engine.assetsReady || !engine.areEssentialAssetsReady(targetStage, targetHero)) {
      return runAssetPreloadGate(targetStage, targetHero, "저장된 모험 불러오는 중…", () => {
        _resumeBattleImmediate();
      });
    }
    _resumeBattleImmediate();
    return Promise.resolve();
  }

  function openLobby() {
    releaseAllInputs(true);
    // 전투 중 로비로 돌아갈 때는 진행 상황을 안전하게 자동 저장!
    if (engine.mode === "playing" || engine.mode === "levelup" || engine.mode === "relic" || engine.mode === "paused") {
      engine.saveCurrentRun(false);
    }
    engine.mode = "lobby";
    hudLayer.hidden = true;
    levelupModal.hidden = true;
    gameoverModal.hidden = true;
    if (stageIntroModal) stageIntroModal.hidden = true;
    if (stageclearModal) stageclearModal.hidden = true;
    if (saveModal) saveModal.hidden = true;
    if (questModal) questModal.hidden = true;
    if (petModal) petModal.hidden = true;
    if (relicModal) relicModal.hidden = true;
    if (buildModal) buildModal.hidden = true;
    if (eventCardHud) eventCardHud.hidden = true;
    if (tutorialHud) tutorialHud.hidden = true;
    if (lvupTutGuide) lvupTutGuide.hidden = true;
    clearTutorialHighlights();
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
    engine.setDifficulty(saveState.difficultyId);
    engine.setCameraMode(saveState.cameraMode);
    if (SFX.saveOk) SFX.saveOk();
    refreshLobby();
    renderSaveModalSummary();
    showSaveStatus(`✅ ${sourceLabel} 불러오기 완료! (🪙 ${saveState.gold}G · 최고 처치 ${saveState.bestKills})`, false);
  }

  function setLang(code) {
    const valid = (code === "vi" || code === "en") ? code : "ko";
    saveState.lang = valid;
    engine.saveState = saveState;
    STORAGE.save(saveState);
    refreshLobby();
    return valid;
  }

  function disarmLobbyReset() {
    lobbyResetArmed = false;
    if (lobbyResetTimer) {
      clearTimeout(lobbyResetTimer);
      lobbyResetTimer = null;
    }
    if (btnLobbyReset) {
      btnLobbyReset.classList.remove("is-armed");
      btnLobbyReset.textContent = t("btnReset");
    }
  }

  function performFullReset() {
    disarmLobbyReset();
    const keepLang = getLang();
    saveState = STORAGE.reset();
    saveState.lang = keepLang;
    STORAGE.save(saveState);
    engine.saveState = saveState;
    engine.selectHero(saveState.heroId);
    engine.setStage(saveState.stageId, true);
    refreshLobby();
    if (lobbySaveTime) lobbySaveTime.textContent = t("btnResetDone");
    return saveState;
  }

  if (langBar) {
    langBar.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SFX.unlock();
        setLang(btn.dataset.lang);
      });
    });
  }

  if (btnLobbyReset) {
    btnLobbyReset.addEventListener("click", () => {
      SFX.unlock();
      if (!lobbyResetArmed) {
        lobbyResetArmed = true;
        btnLobbyReset.classList.add("is-armed");
        btnLobbyReset.textContent = t("btnResetConfirm");
        if (lobbyResetTimer) clearTimeout(lobbyResetTimer);
        lobbyResetTimer = setTimeout(disarmLobbyReset, 5000);
        return;
      }
      performFullReset();
    });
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
  btnRetry.addEventListener("click", launchBattleNow);
  btnChangeHero.addEventListener("click", openLobby);
  btnLobbyBack.addEventListener("click", openLobby);
  if (btnTutNext) {
    btnTutNext.addEventListener("click", (e) => {
      e.stopPropagation();
      SFX.unlock();
      engine.advanceTutorialStep();
    });
  }
  if (btnTutSkip) {
    btnTutSkip.addEventListener("click", (e) => {
      e.stopPropagation();
      SFX.unlock();
      engine.finishTutorial(true);
    });
  }
  if (btnLvupTutSkip) {
    btnLvupTutSkip.addEventListener("click", (e) => {
      e.stopPropagation();
      SFX.unlock();
      engine.finishTutorial(true);
    });
  }
  if (btnLobbyTutorial) {
    btnLobbyTutorial.addEventListener("click", () => {
      SFX.unlock();
      engine.requestTutorialReplay();
      launchBattleNow();
    });
  }

  if (btnBuildInfo) {
    btnBuildInfo.addEventListener("click", () => {
      SFX.unlock();
      openBuildModal();
    });
  }
  if (btnCloseBuild) {
    bindModalTap(btnCloseBuild, () => {
      SFX.unlock();
      closeBuildModal();
    }, 0);
  }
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
  if (btnOpenPets) btnOpenPets.addEventListener("click", openPetModal);
  if (btnExpandPetSlot) {
    btnExpandPetSlot.addEventListener("click", () => {
      SFX.unlock();
      const res = STORAGE.expandPetSlot(saveState);
      if (res.ok) {
        SFX.levelUp();
        engine.saveState = saveState;
        refreshLobby();
        renderPetModal();
      }
    });
  }
  if (btnClosePets) {
    btnClosePets.addEventListener("click", () => {
      if (petModal) petModal.hidden = true;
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
      engine.setDifficulty(saveState.difficultyId);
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
      releaseAllInputs(false);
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

  // 3D 모드: 화면 드래그(스와이프)로 자유롭게 360° 시점 회전 + 마우스 휠로 줌 조절! (90° 강제 가로모드 좌표 자동 보정!)
  survCanvas.addEventListener("pointerdown", (e) => {
    if (engine.mode !== "playing" || !engine.is3DMode()) return;
    lookPointerId = e.pointerId;
    lookLastX = e.clientX;
    lookLastY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerId !== lookPointerId) return;
    const dx = isRotatedLandscape() ? (e.clientY - lookLastY) : (e.clientX - lookLastX);
    lookLastX = e.clientX;
    lookLastY = e.clientY;
    engine.rotateCamera(-dx * 0.0065);
  });
  const endLook = (e) => { if (e.pointerId === lookPointerId) lookPointerId = null; };
  window.addEventListener("pointerup", endLook);
  window.addEventListener("pointercancel", endLook);
  window.addEventListener("wheel", (e) => {
    if (engine.mode !== "playing" || !engine.is3DMode()) return;
    engine.adjustZoom(e.deltaY > 0 ? 0.07 : -0.07);
  }, { passive: true });

  // 360° 가상 조이스틱 (아이폰 Zalo 90° 강제 가로회전 시 터치 좌표 완벽 회전 보정!)
  function updateJoy(clientX, clientY) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.min(rect.width, rect.height) * 0.36;
    const sdx = clientX - cx;
    const sdy = clientY - cy;
    let dx = isRotatedLandscape() ? sdy : sdx;
    let dy = isRotatedLandscape() ? -sdx : sdy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine.moveVec = { x: dx / maxR, y: dy / maxR };
  }

  joyZone.addEventListener("pointerdown", (e) => {
    if (engine.mode !== "playing") return;
    e.preventDefault();
    SFX.unlock();
    joyPointerId = e.pointerId;
    try { joyZone.setPointerCapture(e.pointerId); } catch (_err) {}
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
    if (e.code >= "Digit1" && e.code <= "Digit5") {
      const idx = Number(e.code.replace("Digit", "")) - 1;
      const manuals = (engine.activeSlots || []).filter((id) => ["scatter", "nova", "ice_ring", "missile", "orbit"].includes(id));
      if (manuals[idx]) {
        e.preventDefault();
        SFX.unlock();
        engine.triggerActiveWeapon(manuals[idx]);
      }
    }
    if (e.code === "KeyV") { e.preventDefault(); engine.cycleCameraMode(); syncCameraButtons(); }
  });
  window.addEventListener("keyup", (e) => {
    engine.keys[e.code] = false;
    if (e.code === "Space") engine.fireHeld = false;
  });

  syncViewportMetrics();
  syncFullscreenUi();
  refreshLobby();
  // ★ 초기 부팅 시 필수 텍스처(현재 스테이지 바닥·영웅·적·보스) 선로딩 완료 전까지 스플래시 유지
  runAssetPreloadGate(engine.stageId, engine.hero && engine.hero.id, "꼬룡이 출격 준비 중…");

  window.KKORYONG_SURVIVAL = {
    engine,
    waitAssetsReady: () => bootPreloadInFlight || engine.preloadEssentialAssets(engine.stageId, engine.hero && engine.hero.id),
    startBattle,
    launchBattleNow,
    resumeBattle,
    openLobby,
    openSaveModal,
    openQuestModal,
    openPetModal,
    openBuildModal,
    closeBuildModal,
    toggleFullscreen,
    toggleRotateLandscape,
    getViewportInfo: () => ({
      w: engine.vw,
      h: engine.vh,
      isCompactLandscape: document.documentElement.classList.contains("is-compact-landscape"),
      isFullscreen: !!getFullscreenElement(),
      isKakaoInApp: isKakaoInApp(),
    }),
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
    grantExp: (n, bypassCd = true) => engine.grantExp(n, bypassCd),
    spawnEnemy: (kind) => engine.spawnWaveEnemy(kind),
    spawnBoss: () => engine.spawnWaveEnemy("boss", "👑 프로스트 예티 킹"),
    evolveMain: () => { engine.skillLevels.main_up = 4; engine.applySkillChoice("main_up"); },
    setMove: (x, y) => { engine.moveVec = { x, y }; },
    setFire: (on) => { engine.fireHeld = !!on; },
    setCamera: (mode) => { const m = engine.setCameraMode(mode); syncCameraButtons(); return m; },
    setStage: (id, force = false) => { const s = engine.setStage(id, force); saveState.stageId = s; renderStageSelector(); syncCameraButtons(); return s; },
    setDifficulty: (id) => { const d = engine.setDifficulty(id); saveState.difficultyId = d.id; renderDifficultySelector(); return d; },
    startTutorial: (isReplay = true) => engine.startTutorial(isReplay),
    advanceTutorial: () => engine.advanceTutorialStep(),
    skipTutorial: () => engine.finishTutorial(true),
    setLang,
    resetAll: performFullReset,
    getState: () => engine.getState(),
  };
})();
