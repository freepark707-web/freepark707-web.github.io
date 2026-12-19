(() => {
  "use strict";

  const CFG = window.STRIKE_CONFIG;
  const STORAGE = window.STRIKE_STORAGE;
  const SFX = window.STRIKE_SFX;

  // ===== DOM =====
  const hudStageName = document.getElementById("hud-stage-name");
  const hudHpNum = document.getElementById("hud-hp-num");
  const hudHpFill = document.getElementById("hud-hp-fill");
  const hudComboBadge = document.getElementById("hud-combo-badge");
  const hudHint = document.getElementById("hud-hint");

  const resGold = document.getElementById("res-gold");
  const resScrolls = document.getElementById("res-scrolls");
  const resSouls = document.getElementById("res-souls");
  const resPower = document.getElementById("res-power");
  const forgeDot = document.getElementById("forge-dot");

  const partyDock = document.getElementById("party-dock");
  const btnStrikeShot = document.getElementById("btn-strike-shot");
  const ssBtnLabel = document.getElementById("ss-btn-label");

  const btnOpenForge = document.getElementById("btn-open-forge");
  const btnOpenMap = document.getElementById("btn-open-map");
  const btnOpenCodex = document.getElementById("btn-open-codex");
  const btnRetry = document.getElementById("btn-retry");
  const btnSfx = document.getElementById("btn-sfx");

  const forgeModal = document.getElementById("forge-modal");
  const btnCloseForge = document.getElementById("btn-close-forge");
  const forgeGold = document.getElementById("forge-gold");
  const forgeScrolls = document.getElementById("forge-scrolls");
  const forgeSouls = document.getElementById("forge-souls");
  const forgeLevel = document.getElementById("forge-level");
  const tabStatPts = document.getElementById("tab-stat-pts");
  const forgeHeroList = document.getElementById("forge-hero-list");
  const forgeDetailPane = document.getElementById("forge-detail-pane");
  const forgeTabs = Array.from(document.querySelectorAll(".forge-tab"));

  const mapModal = document.getElementById("map-modal");
  const btnCloseMap = document.getElementById("btn-close-map");
  const mapStageList = document.getElementById("map-stage-list");
  const btnResetSave = document.getElementById("btn-reset-save");

  const codexModal = document.getElementById("codex-modal");
  const btnCloseCodex = document.getElementById("btn-close-codex");
  const codexCount = document.getElementById("codex-count");
  const codexSummary = document.getElementById("codex-summary");
  const codexGrid = document.getElementById("codex-grid");

  const resultModal = document.getElementById("result-modal");
  const resultBeamBadge = document.getElementById("result-beam-badge");
  const resultTitle = document.getElementById("result-title");
  const resultSub = document.getElementById("result-sub");
  const resultRewards = document.getElementById("result-rewards");
  const resultLevelup = document.getElementById("result-levelup");
  const resultActions = document.getElementById("result-actions");

  // ===== 상태 =====
  const loaded = STORAGE.load();
  let saveState = loaded.state;
  let activeStageId = Math.min(saveState.unlockedStage, CFG.stages.length);
  let sceneRef = null;
  let lastHud = null;

  let forgeTab = "enchant";
  let forgeHeroId = CFG.heroes[0].id;
  let forgeFeedback = "";
  let forgeFeedbackFail = false;

  function closeAllModals() {
    forgeModal.hidden = true;
    mapModal.hidden = true;
    codexModal.hidden = true;
    resultModal.hidden = true;
  }

  function canAnyUpgrade() {
    if (saveState.statPoints > 0) return true;
    for (const h of CFG.heroes) {
      const hs = saveState.heroes[h.id];
      const nextE = CFG.enchant.table[hs.enchant];
      if (nextE && saveState.gold >= nextE.gold && saveState.scrolls >= nextE.scrolls) return true;
      const nextR = CFG.ranks[hs.rank + 1];
      if (nextR && saveState.souls >= nextR.souls && saveState.gold >= nextR.gold) return true;
    }
    return false;
  }

  function updateHeader() {
    const liveGold = saveState.gold + (lastHud ? lastHud.battleGoldEarned || 0 : 0);
    resGold.textContent = liveGold.toLocaleString();
    resScrolls.textContent = saveState.scrolls;
    resSouls.textContent = saveState.souls;
    resPower.textContent = STORAGE.getTotalPartyPower(saveState).toLocaleString();
    forgeDot.hidden = !canAnyUpgrade();

    forgeGold.textContent = saveState.gold.toLocaleString();
    forgeScrolls.textContent = saveState.scrolls;
    forgeSouls.textContent = saveState.souls;
    forgeLevel.textContent = saveState.level;
    if (saveState.statPoints > 0) {
      tabStatPts.hidden = false;
      tabStatPts.textContent = `+${saveState.statPoints}`;
    } else {
      tabStatPts.hidden = true;
    }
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
      const enchCls = st.enchant >= 9 ? "mythic" : st.enchant >= 7 ? "gold" : "";

      const div = document.createElement("div");
      div.className = "hero-slot" + (isTurn ? " is-turn" : "");
      div.style.borderColor = isTurn ? "#facc15" : st.rankCfg.color;
      div.innerHTML = `
        ${st.enchant > 0 ? `<span class="hero-ench-pill ${enchCls}">+${st.enchant}</span>` : ""}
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
      hudComboBadge.textContent = `🔥 ${info.comboCount} HIT COMBO!`;
    } else {
      hudComboBadge.hidden = true;
    }

    const actCfg = CFG.heroes.find((h) => h.id === info.activeHeroId);
    if (info.phase === "striking" && actCfg) {
      hudHint.textContent = `⚡ ${actCfg.name} 스트라이크 돌격 중!! 아군에 부딪혀 우정 합동기 연쇄 폭발!!`;
    } else if (actCfg) {
      hudHint.textContent = `${actCfg.name} 차례! 화면 아무 곳이나 당겨 발사 · 아군 합동기(${actCfg.comboName}) 활용!`;
    } else {
      hudHint.textContent = info.stage.hint;
    }

    btnStrikeShot.classList.remove("is-ready", "is-armed");
    const sp = Math.round(info.activeSp || 0);
    if (info.phase === "idle" && sp >= 100) {
      btnStrikeShot.disabled = false;
      if (info.ssArmed) {
        btnStrikeShot.classList.add("is-armed");
        ssBtnLabel.textContent = `⚡ ON! 지금 당겨서 필살 발사!!`;
      } else {
        btnStrikeShot.classList.add("is-ready");
        ssBtnLabel.textContent = `🔥 스트라이크 샷 발동!! (100%)`;
      }
    } else {
      btnStrikeShot.disabled = true;
      ssBtnLabel.textContent = `🔥 스트라이크 샷 (${sp}%)`;
    }

    updateHeader();
    renderPartyDock(info);
  };

  window.onStrikeBattleEnd = (res) => {
    const { won, stage, lootTier, battleGold } = res;
    const col = STORAGE.getCollectionBonuses(saveState);

    if (won) {
      const totalGold = Math.round(stage.rewards.gold * lootTier.goldMult * (1 + col.goldPct)) + (battleGold || 0);
      const totalScrolls = stage.rewards.scrolls + lootTier.bonusScrolls;
      const totalSouls = stage.rewards.souls + lootTier.bonusSouls;
      const totalExp = stage.rewards.exp;

      saveState.gold += totalGold;
      saveState.scrolls += totalScrolls;
      saveState.souls += totalSouls;
      saveState.totalClears += 1;
      saveState.clearedStages[stage.id] = (saveState.clearedStages[stage.id] || 0) + 1;

      const isNewBoss = stage.collectionBoss && !saveState.collectedBosses.includes(stage.collectionBoss.id);
      if (isNewBoss) saveState.collectedBosses.push(stage.collectionBoss.id);
      if (stage.id >= saveState.unlockedStage && stage.id < CFG.stages.length) {
        saveState.unlockedStage = stage.id + 1;
      }
      const expRes = STORAGE.addExp(saveState, totalExp);
      STORAGE.save(saveState);
      updateHeader();

      resultBeamBadge.textContent = `✨ ${lootTier.name}`;
      resultBeamBadge.style.borderColor = lootTier.color;
      resultBeamBadge.style.color = lootTier.color;
      resultTitle.textContent = `🎉 ${stage.name} 완전 제압!!`;
      resultSub.textContent = isNewBoss
        ? `📖 보스 도감 NEW 등록! 영구 버프 [${stage.collectionBoss.buffLabel}] 적용!`
        : `💎 파밍 성공! (누적 ${saveState.clearedStages[stage.id]}회 클리어)`;

      resultRewards.innerHTML = `
        <span class="reward-chip">💰 +${totalGold}G</span>
        <span class="reward-chip">📜 주문서 +${totalScrolls}</span>
        <span class="reward-chip">💎 영혼석 +${totalSouls}</span>
        <span class="reward-chip">✨ EXP +${totalExp}</span>
      `;
      if (expRes.leveledUp > 0) {
        resultLevelup.hidden = false;
        resultLevelup.textContent = `🆙 LEVEL UP! Lv.${expRes.level} (스탯 포인트 +${expRes.leveledUp * CFG.progression.statPointsPerLevel}!)`;
      } else {
        resultLevelup.hidden = true;
      }

      resultActions.innerHTML = "";
      const b1 = document.createElement("button");
      b1.type = "button";
      b1.className = "btn-primary";
      b1.textContent = "🔨 대장간 강화";
      b1.addEventListener("click", () => { closeAllModals(); openForgeModal("enchant"); });
      resultActions.appendChild(b1);

      const b2 = document.createElement("button");
      b2.type = "button";
      b2.textContent = "🔄 파밍 재도전";
      b2.addEventListener("click", () => startStage(stage.id));
      resultActions.appendChild(b2);

      if (stage.id < CFG.stages.length) {
        const b3 = document.createElement("button");
        b3.type = "button";
        b3.textContent = `🚀 ${stage.id + 1}탄 아레나`;
        b3.addEventListener("click", () => startStage(stage.id + 1));
        resultActions.appendChild(b3);
      }
      resultModal.hidden = false;
      return;
    }

    const farmedGold = Math.max(30, (battleGold || 0) + 25);
    const farmedExp = Math.round(stage.rewards.exp * 0.35);
    saveState.gold += farmedGold;
    const expRes = STORAGE.addExp(saveState, farmedExp);
    STORAGE.save(saveState);
    updateHeader();

    resultBeamBadge.textContent = "🛡️ 전술 후퇴 · 파밍 전리품 획득";
    resultBeamBadge.style.borderColor = "#f87171";
    resultBeamBadge.style.color = "#fecaca";
    resultTitle.textContent = "파티 HP 소진! 더 강해져서 복수하자!";
    resultSub.textContent = "대장간에서 강화·각성·스탯을 올리고 다시 도전하세요!";
    resultRewards.innerHTML = `<span class="reward-chip">💰 +${farmedGold}G</span><span class="reward-chip">✨ EXP +${farmedExp}</span>`;
    resultLevelup.hidden = expRes.leveledUp <= 0;
    if (expRes.leveledUp > 0) resultLevelup.textContent = `🆙 LEVEL UP! Lv.${expRes.level}`;
    resultActions.innerHTML = "";
    const b1 = document.createElement("button");
    b1.type = "button";
    b1.className = "btn-primary";
    b1.textContent = "🔨 강화·육성하기";
    b1.addEventListener("click", () => { closeAllModals(); openForgeModal("enchant"); });
    const b2 = document.createElement("button");
    b2.type = "button";
    b2.textContent = "🔄 바로 재도전";
    b2.addEventListener("click", () => startStage(stage.id));
    resultActions.appendChild(b1);
    resultActions.appendChild(b2);
    resultModal.hidden = false;
  };

  // ===== 🔨 리니지 대장간 =====
  function openForgeModal(tab = "enchant") {
    closeAllModals();
    forgeTab = tab;
    forgeFeedback = "";
    forgeFeedbackFail = false;
    renderForge();
    forgeModal.hidden = false;
  }

  function renderForge() {
    updateHeader();
    forgeTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.tab === forgeTab));

    forgeHeroList.innerHTML = "";
    CFG.heroes.forEach((h) => {
      const st = STORAGE.getHeroStats(saveState, h.id);
      const el = CFG.elements[h.element];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "forge-hero-item" + (h.id === forgeHeroId ? " is-selected" : "");
      btn.innerHTML = `
        <img src="${h.imagePath}" alt="${h.name}" />
        <div class="forge-hero-info">
          <span class="forge-hero-title">${el.icon}${h.name} <b style="color:${st.enchant >= 7 ? "#facc15" : "#6ee7b7"}">+${st.enchant}</b></span>
          <span class="forge-hero-sub" style="color:${st.rankCfg.color}">${st.rankCfg.name} · ⚔️${st.atk}</span>
        </div>
      `;
      btn.addEventListener("click", () => { forgeHeroId = h.id; forgeFeedback = ""; renderForge(); });
      forgeHeroList.appendChild(btn);
    });

    const hCfg = CFG.heroes.find((h) => h.id === forgeHeroId) || CFG.heroes[0];
    const st = STORAGE.getHeroStats(saveState, hCfg.id);
    const el = CFG.elements[hCfg.element];

    if (forgeTab === "enchant") {
      const next = CFG.enchant.table[st.enchant];
      const isMax = !next;
      const isSafe = next && next.level <= CFG.enchant.safeLevel;
      const guaranteed = st.blessing >= 100;
      const ratePct = isMax ? 0 : guaranteed ? 100 : Math.round(next.rate * 100);
      const nextAtk = isMax ? st.atk : Math.round(st.atk * (1 + (st.enchant + 1) * CFG.enchant.atkBonusPerLevel) / (1 + st.enchant * CFG.enchant.atkBonusPerLevel));
      const canPay = !isMax && saveState.gold >= next.gold && saveState.scrolls >= next.scrolls;

      forgeDetailPane.innerHTML = `
        <div class="detail-header">
          <span class="detail-hero-name">${el.icon} ${hCfg.name} +${st.enchant}</span>
          <span class="rank-tag" style="color:${st.aura ? st.aura.color : "#94a3b8"}">${st.aura ? st.aura.name : "오라 없음"}</span>
        </div>
        <div class="stat-compare-box">
          <div class="stat-mini"><span>현재 공격력</span><b>⚔️ ${st.atk}</b></div>
          <div class="stat-mini"><span>강화 후</span><b style="color:#6ee7b7">${isMax ? "MAX" : `⚔️ ${nextAtk}`}</b></div>
          <div class="stat-mini"><span>성공 확률</span><b style="color:${isSafe || guaranteed ? "#4ade80" : "#facc15"}">${isMax ? "완료" : `${ratePct}%${isSafe ? " (안전)" : guaranteed ? " (천장!)" : ""}`}</b></div>
        </div>
        <div class="blessing-box">
          <div class="blessing-head"><span>✨ 축복 천장 게이지 (파괴 없음 +25%)</span><b>${st.blessing}% / 100%</b></div>
          <div class="blessing-track"><div class="blessing-fill" style="width:${st.blessing}%"></div></div>
        </div>
        <div class="forge-feedback ${forgeFeedbackFail ? "is-fail" : ""}">${forgeFeedback || "+7 황금 영웅 오라 · +9 전설 번개 오라 아레나 실시간 발현!"}</div>
        <button id="btn-do-enchant" class="forge-action-btn" type="button" ${!canPay ? "disabled" : ""}>
          ${isMax ? "👑 최대 강화 달성 (+10)" : `📜 +${next.level} 강화하기 (💰 ${next.gold}G + 📜 ${next.scrolls}장)`}
        </button>
      `;
      const btn = document.getElementById("btn-do-enchant");
      if (btn && !isMax) {
        btn.addEventListener("click", () => {
          SFX.unlock();
          const r = STORAGE.attemptEnchant(saveState, hCfg.id);
          if (!r.ok) { forgeFeedback = r.reason; forgeFeedbackFail = true; }
          else if (r.success) {
            SFX.enchantSuccess(r.newLevel);
            forgeFeedback = r.newLevel >= 7 ? `⚡ 대성공!! +${r.newLevel} ${r.aura.name} 발현!!` : `✨ 강화 성공! +${r.newLevel} 달성!`;
            forgeFeedbackFail = false;
            if (sceneRef) sceneRef.refreshHeroVisuals(saveState);
          } else {
            SFX.enchantFail();
            forgeFeedback = `💨 실패! (장비 안전 보존 · 축복 게이지 ${r.blessing}%)`;
            forgeFeedbackFail = true;
          }
          renderForge();
        });
      }
      return;
    }

    if (forgeTab === "promote") {
      const next = CFG.ranks[st.rank + 1];
      const canPay = next && saveState.souls >= next.souls && saveState.gold >= next.gold;
      forgeDetailPane.innerHTML = `
        <div class="detail-header">
          <span class="detail-hero-name">${el.icon} ${hCfg.name} 변신 · 각성</span>
          <span class="rank-tag" style="color:${st.rankCfg.color}">${st.rankCfg.name}</span>
        </div>
        <div class="stat-compare-box">
          <div class="stat-mini"><span>현재 등급</span><b style="color:${st.rankCfg.color}">${st.rankCfg.name} (x${st.rankCfg.atkMult})</b></div>
          <div class="stat-mini"><span>다음 등급</span><b style="color:${next ? next.color : "#facc15"}">${next ? `${next.name} (x${next.atkMult})` : "전설 MAX"}</b></div>
          <div class="stat-mini"><span>우정 합동기</span><b>${hCfg.comboName}</b></div>
        </div>
        <div class="blessing-box">
          <div class="blessing-head"><span>⚡ 합동기 효과</span><b style="color:#c084fc">${st.isHeroEvo ? "영웅 각성 활성!" : "영웅 승급 시 각성"}</b></div>
          <div style="color:#fef9c3;font-weight:700">${hCfg.comboDesc}</div>
        </div>
        <div class="forge-feedback ${forgeFeedbackFail ? "is-fail" : ""}">${forgeFeedback || (next ? next.note : "👑 최고 전설 등급!")}</div>
        <button id="btn-do-promote" class="forge-action-btn btn-purple" type="button" ${!canPay ? "disabled" : ""}>
          ${next ? `👑 [${next.name}] 각성 승급 (💎 ${next.souls}개 + 💰 ${next.gold}G)` : "👑 전설 각성 완료"}
        </button>
      `;
      const btn = document.getElementById("btn-do-promote");
      if (btn && next) {
        btn.addEventListener("click", () => {
          SFX.unlock();
          const r = STORAGE.attemptPromote(saveState, hCfg.id);
          if (r.ok) {
            SFX.promote();
            forgeFeedback = `👑 [${r.rankCfg.name}] 각성 성공!! 공격력과 우정 합동기가 대폭 진화했습니다!`;
            forgeFeedbackFail = false;
            if (sceneRef) sceneRef.refreshHeroVisuals(saveState);
          } else { forgeFeedback = r.reason; forgeFeedbackFail = true; }
          renderForge();
        });
      }
      return;
    }

    const expNeed = STORAGE.getExpNeeded(saveState.level);
    const pts = saveState.statPoints;
    forgeDetailPane.innerHTML = `
      <div class="detail-header">
        <span class="detail-hero-name">📊 계정 Lv.${saveState.level} 스탯 분배</span>
        <span class="rank-tag" style="color:${pts > 0 ? "#facc15" : "#94a3b8"}">잔여 포인트: ${pts}</span>
      </div>
      <div class="blessing-box">
        <div class="blessing-head"><span>경험치 (레벨업 시 +3 스탯)</span><b>${saveState.exp} / ${expNeed}</b></div>
        <div class="blessing-track"><div class="blessing-fill" style="width:${Math.min(100, Math.round(saveState.exp / expNeed * 100))}%"></div></div>
      </div>
      <div class="stat-alloc-row">
        <div class="stat-alloc-info"><b>💪 힘 (STR) : ${saveState.stats.str}</b><p>파티 공격력 +${saveState.stats.str * 6}%</p></div>
        <button class="stat-plus-btn" data-stat="str" type="button" ${pts <= 0 ? "disabled" : ""}>+1</button>
      </div>
      <div class="stat-alloc-row">
        <div class="stat-alloc-info"><b>🎯 치명 (DEX) : ${saveState.stats.dex}</b><p>치명타 확률 +${(saveState.stats.dex * 2.5).toFixed(1)}% · 치명 피해 +${saveState.stats.dex * 8}%</p></div>
        <button class="stat-plus-btn" data-stat="dex" type="button" ${pts <= 0 ? "disabled" : ""}>+1</button>
      </div>
      <div class="stat-alloc-row">
        <div class="stat-alloc-info"><b>⚡ 합동 (INT) : ${saveState.stats.int}</b><p>우정 합동기 위력 +${saveState.stats.int * 8}%</p></div>
        <button class="stat-plus-btn" data-stat="int" type="button" ${pts <= 0 ? "disabled" : ""}>+1</button>
      </div>
    `;
    forgeDetailPane.querySelectorAll(".stat-plus-btn").forEach((b) => {
      b.addEventListener("click", () => {
        if (STORAGE.allocateStat(saveState, b.dataset.stat)) {
          if (sceneRef) sceneRef.refreshHeroVisuals(saveState);
          renderForge();
        }
      });
    });
  }

  function openMapModal() {
    closeAllModals();
    mapStageList.innerHTML = "";
    const myPow = STORAGE.getTotalPartyPower(saveState);
    CFG.stages.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const clears = saveState.clearedStages[st.id] || 0;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "stage-card" + (!unlocked ? " is-locked" : "") + (st.id === activeStageId ? " is-active" : "");
      card.disabled = !unlocked;
      card.innerHTML = `
        <div>
          <div class="stage-card-title">${unlocked ? st.name : `🔒 ${st.name}`}</div>
          <div class="stage-card-sub">보스: ${st.collectionBoss.name} · 권장 ⚔️${st.recommendedPower}</div>
        </div>
        <span style="font-size:11px;font-weight:900;color:${clears > 0 ? "#facc15" : myPow >= st.recommendedPower ? "#6ee7b7" : "#fca5a5"}">
          ${clears > 0 ? `✅ ${clears}회 파밍` : unlocked ? "도전" : "잠김"}
        </span>
      `;
      card.addEventListener("click", () => startStage(st.id));
      mapStageList.appendChild(card);
    });
    mapModal.hidden = false;
  }

  function openCodexModal() {
    closeAllModals();
    const owned = new Set(saveState.collectedBosses || []);
    const col = STORAGE.getCollectionBonuses(saveState);
    codexCount.textContent = `${owned.size}/${CFG.stages.length}`;
    codexSummary.textContent = `영구 버프: 공격력 +${Math.round(col.atkPct * 100)}% · 치명타 +${Math.round(col.critRate * 100)}% · 골드 +${Math.round(col.goldPct * 100)}% · 합동기 +${Math.round(col.comboPct * 100)}%`;
    codexGrid.innerHTML = "";
    CFG.stages.forEach((st) => {
      const has = owned.has(st.collectionBoss.id);
      const div = document.createElement("div");
      div.className = "codex-card " + (has ? "is-owned" : "is-missing");
      div.innerHTML = `
        <div>
          <div class="stage-card-title">${has ? `🏆 ${st.collectionBoss.name}` : "❓ 미격파 보스"}</div>
          <div class="stage-card-sub">영구 버프: <b>${st.collectionBoss.buffLabel}</b></div>
        </div>
        <span style="font-size:11px;font-weight:900;color:${has ? "#4ade80" : "#94a3b8"}">${has ? "활성" : "잠김"}</span>
      `;
      codexGrid.appendChild(div);
    });
    codexModal.hidden = false;
  }

  function startStage(id) {
    if (id > saveState.unlockedStage) return false;
    activeStageId = id;
    closeAllModals();
    if (sceneRef) sceneRef.loadStage(id, saveState);
    return true;
  }

  btnStrikeShot.addEventListener("click", () => {
    SFX.unlock();
    if (sceneRef) sceneRef.toggleStrikeShot();
  });
  btnOpenForge.addEventListener("click", () => { SFX.unlock(); openForgeModal("enchant"); });
  btnCloseForge.addEventListener("click", closeAllModals);
  forgeTabs.forEach((b) => b.addEventListener("click", () => { forgeTab = b.dataset.tab; forgeFeedback = ""; renderForge(); }));
  btnOpenMap.addEventListener("click", () => { SFX.unlock(); openMapModal(); });
  btnCloseMap.addEventListener("click", closeAllModals);
  btnOpenCodex.addEventListener("click", () => { SFX.unlock(); openCodexModal(); });
  btnCloseCodex.addEventListener("click", closeAllModals);
  btnRetry.addEventListener("click", () => { SFX.unlock(); startStage(activeStageId); });
  btnSfx.addEventListener("click", () => { btnSfx.textContent = SFX.toggleMute() ? "🔇" : "🔊"; });
  btnResetSave.addEventListener("click", () => { saveState = STORAGE.reset(); activeStageId = 1; closeAllModals(); if (sceneRef) sceneRef.loadStage(1, saveState); });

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
    backgroundColor: "#050b14",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    physics: {
      default: "matter",
      matter: {
        gravity: { x: 0, y: 0 }, // 탑뷰 무중력 핀볼 슬링샷!
        debug: false,
      },
    },
    scene: [window.StrikeArenaSceneClass],
  });

  window.KKORYONG_STRIKE = {
    game,
    getState: () => ({
      activeStageId,
      saveState: JSON.parse(JSON.stringify(saveState)),
      phase: sceneRef ? sceneRef.phase : "booting",
      comboCount: sceneRef ? sceneRef.comboCount : 0,
      partyHp: sceneRef ? sceneRef.partyHp : 0,
      partyMaxHp: sceneRef ? sceneRef.partyMaxHp : 0,
      aliveEnemies: sceneRef ? sceneRef.enemies.filter((e) => !e.dead).length : 0,
      partyPower: STORAGE.getTotalPartyPower(saveState),
      activeHeroId: sceneRef && sceneRef.getActiveHero() ? sceneRef.getActiveHero().id : null,
    }),
    startStage,
    launch: (dx, dy) => (sceneRef ? sceneRef.launchActiveHero(dx, dy) : false),
    toggleSS: () => (sceneRef ? sceneRef.toggleStrikeShot() : false),
    openForge: openForgeModal,
    closeModals: closeAllModals,
    enchant: (hid, forceRoll = null) => {
      const r = STORAGE.attemptEnchant(saveState, hid, forceRoll);
      if (r.ok && r.success && sceneRef) sceneRef.refreshHeroVisuals(saveState);
      updateHeader();
      return r;
    },
    promote: (hid) => {
      const r = STORAGE.attemptPromote(saveState, hid);
      if (r.ok && sceneRef) sceneRef.refreshHeroVisuals(saveState);
      updateHeader();
      return r;
    },
    allocateStat: (k) => {
      const ok = STORAGE.allocateStat(saveState, k);
      if (ok && sceneRef) sceneRef.refreshHeroVisuals(saveState);
      updateHeader();
      return ok;
    },
    resetSave: () => { saveState = STORAGE.reset(); activeStageId = 1; closeAllModals(); if (sceneRef) sceneRef.loadStage(1, saveState); },
  };
})();
