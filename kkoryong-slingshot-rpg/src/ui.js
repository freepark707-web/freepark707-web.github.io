(() => {
  "use strict";

  const CFG = window.SRPG_CONFIG;
  const STORAGE = window.SRPG_STORAGE;
  const SFX = window.SRPG_SFX;

  // ===== DOM =====
  const hudStageName = document.getElementById("hud-stage-name");
  const hudTargets = document.getElementById("hud-targets");
  const hudHint = document.getElementById("hud-hint");

  const resCoins = document.getElementById("res-coins");
  const resStars = document.getElementById("res-stars");
  const resPower = document.getElementById("res-power");
  const growthDot = document.getElementById("growth-dot");

  const ammoDock = document.getElementById("ammo-dock");
  const equipMiniBar = document.getElementById("equip-mini-bar");
  const equipMiniIcons = document.getElementById("equip-mini-icons");
  const btnActiveSkill = document.getElementById("btn-active-skill");
  const skillBtnLabel = document.getElementById("skill-btn-label");

  const btnOpenGrowth = document.getElementById("btn-open-growth");
  const btnOpenMap = document.getElementById("btn-open-map");
  const btnRetry = document.getElementById("btn-retry");
  const btnSfx = document.getElementById("btn-sfx");

  const growthModal = document.getElementById("growth-modal");
  const btnCloseGrowth = document.getElementById("btn-close-growth");
  const modalCoins = document.getElementById("modal-coins");
  const modalStars = document.getElementById("modal-stars");
  const modalSling = document.getElementById("modal-sling");
  const modalPower = document.getElementById("modal-power");
  const growthBody = document.getElementById("growth-body");
  const growthTabs = Array.from(document.querySelectorAll(".forge-tab"));

  const mapModal = document.getElementById("map-modal");
  const btnCloseMap = document.getElementById("btn-close-map");
  const mapStageList = document.getElementById("map-stage-list");
  const btnResetSave = document.getElementById("btn-reset-save");

  const resultModal = document.getElementById("result-modal");
  const resultBadge = document.getElementById("result-badge");
  const resultDragonImg = document.getElementById("result-dragon-img");
  const resultTitle = document.getElementById("result-title");
  const resultSub = document.getElementById("result-sub");
  const resultRewards = document.getElementById("result-rewards");
  const resultActions = document.getElementById("result-actions");

  // ===== 상태 =====
  const loaded = STORAGE.load();
  let saveState = loaded.state;
  let activeStageId = Math.min(saveState.unlockedStage, CFG.stages.length);
  let sceneRef = null;
  let lastHudInfo = null;
  let activeGrowthTab = "dragons";
  let growthFeedback = "";
  let growthFeedbackFail = false;

  function closeAllModals() {
    growthModal.hidden = true;
    mapModal.hidden = true;
    resultModal.hidden = true;
  }

  function canAnyGrowth() {
    const nextSling = CFG.slingshotEnchant.table[saveState.slingshotEnchant];
    if (nextSling && saveState.coins >= nextSling.coins && saveState.starsWallet >= nextSling.stars) return true;
    for (const fid of ["apple", "grape", "donut"]) {
      const c = STORAGE.getFruitUpgradeCost(saveState, fid);
      if (c && saveState.coins >= c.coins && saveState.starsWallet >= c.stars) return true;
    }
    return false;
  }

  function updateHeaderResources() {
    const liveCoins = saveState.coins + (lastHudInfo ? lastHudInfo.battleCoinsEarned || 0 : 0);
    const power = STORAGE.getTotalCombatPower(saveState);
    resCoins.textContent = liveCoins.toLocaleString();
    resStars.textContent = saveState.starsWallet;
    resPower.textContent = power.toLocaleString();
    growthDot.hidden = !canAnyGrowth();

    modalCoins.textContent = saveState.coins.toLocaleString();
    modalStars.textContent = saveState.starsWallet;
    modalSling.textContent = `+${saveState.slingshotEnchant}`;
    modalPower.textContent = power.toLocaleString();

    equipMiniIcons.innerHTML = "";
    (saveState.equippedDragons || []).forEach((dId) => {
      const d = CFG.dragons.find((x) => x.id === dId);
      if (!d) return;
      const img = document.createElement("img");
      img.src = d.imagePath;
      img.alt = d.name;
      equipMiniIcons.appendChild(img);
    });
  }

  function renderAmmoDock(info) {
    ammoDock.innerHTML = "";
    (info.ammoSlots || []).forEach((slot) => {
      const fCfg = CFG.fruits[slot.fruitId];
      const st = STORAGE.getFruitStats(saveState, slot.fruitId);
      const isSelected = info.selectedSlotUid === slot.uid && !slot.used;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ammo-btn" + (isSelected ? " is-selected" : "") + (slot.used ? " is-used" : "");
      btn.disabled = slot.used || info.phase !== "idle";

      const subText = slot.fruitId === "grape"
        ? `Lv.${st.level} · ${st.splitCount}발`
        : `Lv.${st.level} · ⚔️${st.power}`;

      btn.innerHTML = `
        <span class="ammo-icon">${st.displayIcon}</span>
        <div class="ammo-info">
          <span class="ammo-name">${fCfg.name}</span>
          <span class="ammo-stat">${subText}</span>
        </div>
      `;
      btn.addEventListener("click", () => {
        SFX.unlock();
        if (sceneRef) sceneRef.selectAmmoSlot(slot.uid);
      });
      ammoDock.appendChild(btn);
    });
  }

  function updateSkillButton(info) {
    btnActiveSkill.classList.remove("is-ready", "is-used");
    if (info.phase === "flying" && info.activeFlightFruitId) {
      const fCfg = CFG.fruits[info.activeFlightFruitId];
      const st = STORAGE.getFruitStats(saveState, info.activeFlightFruitId);
      if (!info.skillUsed && fCfg) {
        btnActiveSkill.disabled = false;
        btnActiveSkill.classList.add("is-ready");
        skillBtnLabel.textContent = info.activeFlightFruitId === "grape"
          ? `🍇 ${st.splitCount}발 산탄 분열!!`
          : `${fCfg.skillName} 발동!!`;
        return;
      }
      btnActiveSkill.disabled = true;
      btnActiveSkill.classList.add("is-used");
      skillBtnLabel.textContent = `✅ ${fCfg ? fCfg.skillName : "스킬"} 발동 완료!`;
      return;
    }

    btnActiveSkill.disabled = true;
    const selSlot = (info.ammoSlots || []).find((s) => s.uid === info.selectedSlotUid && !s.used);
    if (selSlot) {
      const fCfg = CFG.fruits[selSlot.fruitId];
      const st = STORAGE.getFruitStats(saveState, selSlot.fruitId);
      skillBtnLabel.textContent = selSlot.fruitId === "grape"
        ? `🍇 ${st.splitCount}발 분열 (발사 후 탭!)`
        : `${fCfg.skillName} (발사 후 탭!)`;
    } else {
      skillBtnLabel.textContent = "⚡ 발사 후 스킬 발동!";
    }
  }

  window.onSrpgHudUpdate = (info) => {
    lastHudInfo = info;
    hudStageName.textContent = info.stage.name;
    hudTargets.textContent = `🔒 ${info.remainingTargets}개 남음`;

    if (info.phase === "flying" && info.activeFlightFruitId) {
      const fCfg = CFG.fruits[info.activeFlightFruitId];
      const st = STORAGE.getFruitStats(saveState, info.activeFlightFruitId);
      hudHint.textContent = !info.skillUsed
        ? info.activeFlightFruitId === "grape"
          ? `⚡ 지금 화면 탭 또는 우측 하단 버튼 클릭! → 🍇 ${st.splitCount}발 산탄 분열!!`
          : `⚡ 지금 화면 탭 또는 우측 하단 버튼 클릭! → ${fCfg.skillDesc}`
        : `💥 ${fCfg.skillName} 작렬 중!!`;
    } else {
      hudHint.textContent = info.stage.hint;
    }

    updateHeaderResources();
    renderAmmoDock(info);
    updateSkillButton(info);
  };

  // ===== 구출 완료 / 실패 결과 모달 =====
  window.onSrpgStageEnd = (res) => {
    const { won, stage, stars, blockCoins, shotsFired, remainingTargets } = res;
    const eq = STORAGE.getEquipBonuses(saveState);
    const dCfg = CFG.dragons.find((d) => d.id === stage.dragonId) || CFG.dragons[0];

    if (won) {
      const clearBonus = Math.round(stage.clearCoins * (1 + eq.coinBonusPct));
      const totalCoins = clearBonus + (blockCoins || 0);
      saveState.coins += totalCoins;
      saveState.starsWallet += stars; // 매 클리어마다 ⭐ 별 재화 적립 (파밍 가능!)
      saveState.totalRescues += 1;

      const prevBest = saveState.stageStars[stage.id] || 0;
      if (stars > prevBest) saveState.stageStars[stage.id] = stars;

      const isNewDragon = !saveState.ownedDragons[dCfg.id];
      if (isNewDragon) {
        saveState.ownedDragons[dCfg.id] = { rank: 0 };
        if (saveState.equippedDragons.length < CFG.maxEquipSlots) {
          saveState.equippedDragons.push(dCfg.id);
        }
      }
      if (stage.id >= saveState.unlockedStage && stage.id < CFG.stages.length) {
        saveState.unlockedStage = stage.id + 1;
      }
      STORAGE.save(saveState);
      updateHeaderResources();
      if (sceneRef) sceneRef.refreshMetaVisuals(saveState);

      resultBadge.textContent = `${"⭐".repeat(stars)}${"☆".repeat(3 - stars)} 구출 성공! (${shotsFired}발)`;
      resultDragonImg.src = dCfg.imagePath;
      resultDragonImg.hidden = false;
      resultTitle.textContent = `${dCfg.name} 구출 완료!!`;
      resultSub.textContent = isNewDragon
        ? `🎉 NEW 장비 동료 획득! [${dCfg.name}]을 장착해 능력을 받아보세요!`
        : `"${dCfg.cheerText}"`;

      resultRewards.innerHTML = `
        <span class="reward-chip">💰 +${totalCoins} 코인</span>
        <span class="reward-chip">⭐ +${stars} 별 재화</span>
        ${isNewDragon ? `<span class="reward-chip">🐉 ${dCfg.name} 도감 등록!</span>` : ""}
      `;

      resultActions.innerHTML = "";
      const btnGrow = document.createElement("button");
      btnGrow.type = "button";
      btnGrow.className = "btn-primary";
      btnGrow.textContent = "⚔️ 강화 · 장착하기";
      btnGrow.addEventListener("click", () => {
        closeAllModals();
        openGrowthModal(isNewDragon ? "dragons" : "fruits");
      });
      resultActions.appendChild(btnGrow);

      const btnFarm = document.createElement("button");
      btnFarm.type = "button";
      btnFarm.textContent = "🔄 코인 파밍";
      btnFarm.addEventListener("click", () => startStage(stage.id));
      resultActions.appendChild(btnFarm);

      if (stage.id < CFG.stages.length) {
        const btnNext = document.createElement("button");
        btnNext.type = "button";
        btnNext.textContent = `🚀 ${stage.id + 1}탄 도전`;
        btnNext.addEventListener("click", () => startStage(stage.id + 1));
        resultActions.appendChild(btnNext);
      }
      resultModal.hidden = false;
      return;
    }

    // 실패해도 블록 파괴 코인은 100% 보존!
    const farmed = Math.max(25, (blockCoins || 0) + 15);
    saveState.coins += farmed;
    STORAGE.save(saveState);
    updateHeaderResources();

    resultBadge.textContent = `🔒 자물쇠 ${remainingTargets}개 남음`;
    resultDragonImg.hidden = true;
    resultTitle.textContent = "아깝다! 과일·슬링샷을 더 키워볼까요?";
    resultSub.textContent = "블록에서 모은 코인으로 과일 레벨업·강화하면 한 방에 뚫립니다!";
    resultRewards.innerHTML = `<span class="reward-chip">💰 파밍 코인 +${farmed}</span>`;
    resultActions.innerHTML = "";
    const btnGrow = document.createElement("button");
    btnGrow.type = "button";
    btnGrow.className = "btn-primary";
    btnGrow.textContent = "⚔️ 과일/슬링샷 업그레이드";
    btnGrow.addEventListener("click", () => {
      closeAllModals();
      openGrowthModal("fruits");
    });
    const btnAgain = document.createElement("button");
    btnAgain.type = "button";
    btnAgain.textContent = "🔄 바로 재도전";
    btnAgain.addEventListener("click", () => startStage(stage.id));
    resultActions.appendChild(btnGrow);
    resultActions.appendChild(btnAgain);
    resultModal.hidden = false;
  };

  // ===== ⚔️ 리니지 성장 & 꼬룡이 장착 모달 =====
  function openGrowthModal(tab = "dragons") {
    closeAllModals();
    activeGrowthTab = tab;
    growthFeedback = "";
    growthFeedbackFail = false;
    renderGrowthModal();
    growthModal.hidden = false;
  }

  function renderGrowthModal() {
    updateHeaderResources();
    growthTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.tab === activeGrowthTab));
    growthBody.innerHTML = "";

    if (activeGrowthTab === "dragons") {
      // Tab 1: 구출 꼬룡이 = 장비 장착 (최대 2슬롯) + 진화!
      const eqNames = saveState.equippedDragons.map((id) => {
        const d = CFG.dragons.find((x) => x.id === id);
        return d ? d.name : id;
      }).join(" + ");

      const banner = document.createElement("div");
      banner.className = "equip-banner";
      banner.textContent = `⚔️ 현재 장착 중 (${saveState.equippedDragons.length}/${CFG.maxEquipSlots}슬롯): ${eqNames || "없음"} — 구출한 꼬룡이를 장착하면 패시브 능력이 즉시 적용됩니다!`;
      growthBody.appendChild(banner);

      if (growthFeedback) {
        const fb = document.createElement("div");
        fb.className = "forge-feedback" + (growthFeedbackFail ? " is-fail" : "");
        fb.textContent = growthFeedback;
        growthBody.appendChild(fb);
      }

      const grid = document.createElement("div");
      grid.className = "cards-grid-2";
      CFG.dragons.forEach((d) => {
        const owned = saveState.ownedDragons[d.id];
        const isEquipped = saveState.equippedDragons.includes(d.id);
        const rCfg = owned ? CFG.dragonRanks[owned.rank] : null;
        const nextR = owned ? CFG.dragonRanks[owned.rank + 1] : null;
        const val = owned ? d.baseBonus * rCfg.mult : d.baseBonus;

        const card = document.createElement("div");
        card.className = "meta-card" + (isEquipped ? " is-equipped" : "") + (!owned ? " is-locked" : "");
        card.innerHTML = `
          <div class="meta-card-head">
            <img src="${d.imagePath}" alt="${d.name}" />
            <div>
              <div class="meta-title">${d.name} ${owned ? `<span style="color:${rCfg.color}">[${rCfg.name}]</span>` : "🔒"}</div>
              <div class="meta-sub">${d.equipLabel(val, owned ? owned.rank : 0)}</div>
            </div>
          </div>
          <div class="meta-btn-row"></div>
        `;
        const row = card.querySelector(".meta-btn-row");
        if (!owned) {
          const lockBtn = document.createElement("button");
          lockBtn.className = "meta-btn";
          lockBtn.disabled = true;
          lockBtn.textContent = `${d.stageId}탄에서 구출 시 획득`;
          row.appendChild(lockBtn);
        } else {
          const eqBtn = document.createElement("button");
          eqBtn.type = "button";
          eqBtn.className = "meta-btn " + (isEquipped ? "btn-green" : "");
          eqBtn.textContent = isEquipped ? "✅ 장착 중 (해제)" : "⚔️ 장비 장착";
          eqBtn.addEventListener("click", () => {
            SFX.unlock();
            const r = STORAGE.toggleEquipDragon(saveState, d.id);
            growthFeedback = r.ok ? (r.equipped ? `🐉 ${d.name} 장착 완료! 능력이 즉시 적용됩니다!` : `${d.name} 장착 해제`) : r.reason;
            growthFeedbackFail = !r.ok;
            if (r.ok) SFX.coin();
            if (sceneRef) sceneRef.refreshMetaVisuals(saveState);
            renderGrowthModal();
          });
          row.appendChild(eqBtn);

          const evoBtn = document.createElement("button");
          evoBtn.type = "button";
          evoBtn.className = "meta-btn btn-purple";
          if (!nextR) {
            evoBtn.disabled = true;
            evoBtn.textContent = "👑 전설 MAX";
          } else {
            const canEvo = saveState.coins >= nextR.coins && saveState.starsWallet >= nextR.stars;
            evoBtn.disabled = !canEvo;
            evoBtn.textContent = `👑 ${nextR.name} 진화 (${nextR.coins}💰+${nextR.stars}⭐)`;
            evoBtn.addEventListener("click", () => {
              SFX.unlock();
              const r = STORAGE.evolveDragon(saveState, d.id);
              if (r.ok) {
                SFX.promote();
                growthFeedback = `👑 ${d.name} [${r.rankCfg.name}] 진화 성공! 장착 능력 대폭 상승!`;
                growthFeedbackFail = false;
                if (sceneRef) sceneRef.refreshMetaVisuals(saveState);
              } else {
                growthFeedback = r.reason;
                growthFeedbackFail = true;
              }
              renderGrowthModal();
            });
          }
          row.appendChild(evoBtn);
        }
        grid.appendChild(card);
      });
      growthBody.appendChild(grid);
      return;
    }

    if (activeGrowthTab === "fruits") {
      // Tab 2: 과일 레벨업 & Lv.5 진화! (포도 분열 수 실제 증가!)
      const banner = document.createElement("div");
      banner.className = "equip-banner";
      banner.textContent = "🍎 사과(🪨돌 특효) · 🍇 포도(산탄 분열 3→4→5발↑) · 🍩 도넛(🧊얼음 미끄럼) — Lv.5 달성 시 진화 각성!";
      growthBody.appendChild(banner);

      if (growthFeedback) {
        const fb = document.createElement("div");
        fb.className = "forge-feedback" + (growthFeedbackFail ? " is-fail" : "");
        fb.textContent = growthFeedback;
        growthBody.appendChild(fb);
      }

      const grid = document.createElement("div");
      grid.className = "cards-grid-3";
      ["apple", "grape", "donut"].forEach((fid) => {
        const fCfg = CFG.fruits[fid];
        const st = STORAGE.getFruitStats(saveState, fid);
        const cost = STORAGE.getFruitUpgradeCost(saveState, fid);
        const specialLine = fid === "grape"
          ? `분열 수: <b style="color:#e879f9">${st.splitCount}발</b> (Lv.3→4발, Lv.6→5발)`
          : fid === "apple"
            ? `충격파 반경: <b style="color:#fb923c">${st.shockwaveRadius}px</b> (돌 2.4배)`
            : `얼음 가속: <b style="color:#7dd3fc">x${st.iceSlideBoost.toFixed(2)}</b> (얼음 2.15배)`;

        const card = document.createElement("div");
        card.className = "meta-card" + (st.isEvolved ? " is-equipped" : "");
        card.innerHTML = `
          <div>
            <div class="meta-title">${st.displayIcon} ${st.displayName} Lv.${st.level}</div>
            <div class="meta-sub" style="margin-top:4px">파괴력: <b style="color:#fef08a">⚔️ ${st.power}</b></div>
            <div class="meta-sub">${specialLine}</div>
            <div class="meta-sub" style="margin-top:4px;color:#cbd5e1">${fCfg.skillDesc}</div>
          </div>
          <button class="meta-btn ${cost && cost.isEvolution ? "btn-purple" : ""}" type="button"></button>
        `;
        const btn = card.querySelector("button");
        if (!cost) {
          btn.disabled = true;
          btn.textContent = "👑 MAX (Lv.10)";
        } else {
          const canPay = saveState.coins >= cost.coins && saveState.starsWallet >= cost.stars;
          btn.disabled = !canPay;
          btn.textContent = cost.isEvolution
            ? `✨ Lv.${cost.nextLevel} 진화! (${cost.coins}💰+${cost.stars}⭐)`
            : `⬆️ Lv.${cost.nextLevel} 강화 (${cost.coins}💰)`;
          btn.addEventListener("click", () => {
            SFX.unlock();
            const r = STORAGE.upgradeFruit(saveState, fid);
            if (r.ok) {
              if (r.isEvolution) SFX.promote();
              else SFX.enchantSuccess(r.newLevel);
              growthFeedback = r.isEvolution
                ? `✨ ${fCfg.evoName} 진화 성공!! 화력과 특수 능력이 폭발합니다!`
                : `⬆️ ${fCfg.name} Lv.${r.newLevel} 달성! 파괴력 쭉쭉 상승!`;
              growthFeedbackFail = false;
              if (sceneRef) sceneRef.refreshMetaVisuals(saveState);
            } else {
              growthFeedback = r.reason;
              growthFeedbackFail = true;
            }
            renderGrowthModal();
          });
        }
        grid.appendChild(card);
      });
      growthBody.appendChild(grid);
      return;
    }

    // Tab 3: 슬링샷 강화 (+0 ~ +10, 리니지 안전강화 +6 + 축복 천장 + 황금 오라!)
    const lvl = saveState.slingshotEnchant;
    const next = CFG.slingshotEnchant.table[lvl];
    const aura = STORAGE.getSlingshotAura(lvl);
    const curBonus = Math.round(lvl * CFG.slingshotEnchant.dmgBonusPerLevel * 100);
    const nextBonus = next ? Math.round(next.level * CFG.slingshotEnchant.dmgBonusPerLevel * 100) : curBonus;
    const guaranteed = saveState.slingshotBlessing >= 100;
    const ratePct = !next ? 0 : guaranteed ? 100 : Math.round(next.rate * 100);
    const isSafe = next && next.level <= CFG.slingshotEnchant.safeLevel;
    const canPay = next && saveState.coins >= next.coins && saveState.starsWallet >= next.stars;

    const panel = document.createElement("div");
    panel.className = "sling-panel";
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="meta-title" style="font-size:15px">🪵 마법 슬링샷 +${lvl}</span>
        <span style="font-size:11.5px;font-weight:900;color:${aura ? aura.color : "#94a3b8"}">${aura ? aura.name : "기본 목재"}</span>
      </div>
      <div class="stat-compare-box">
        <div class="stat-mini"><span>전 과일 파괴력</span><b>+${curBonus}%</b></div>
        <div class="stat-mini"><span>강화 후</span><b style="color:#6ee7b7">${next ? `+${nextBonus}%` : "MAX"}</b></div>
        <div class="stat-mini"><span>성공 확률</span><b style="color:${isSafe || guaranteed ? "#4ade80" : "#facc15"}">${next ? `${ratePct}%${isSafe ? " (안전)" : guaranteed ? " (천장!)" : ""}` : "완료"}</b></div>
      </div>
      <div class="blessing-box">
        <div class="blessing-head"><span>✨ 축복 천장 게이지 (실패 시 파괴 없음 +25%)</span><b>${saveState.slingshotBlessing}% / 100%</b></div>
        <div class="blessing-track"><div class="blessing-fill" style="width:${saveState.slingshotBlessing}%"></div></div>
      </div>
      <div class="forge-feedback ${growthFeedbackFail ? "is-fail" : ""}">${growthFeedback || "+4 에메랄드 오라 · +7 황금 영웅 오라 · +9 전설 번개 오라 발현!"}</div>
      <button id="btn-do-sling-enchant" class="meta-btn" style="padding:10px;font-size:13px" type="button" ${!canPay ? "disabled" : ""}>
        ${next ? `🔨 +${next.level} 슬링샷 강화 (${next.coins}💰${next.stars ? ` + ${next.stars}⭐` : ""})` : "👑 +10 전설 강화 완료!"}
      </button>
    `;
    growthBody.appendChild(panel);

    const btnEnch = document.getElementById("btn-do-sling-enchant");
    if (btnEnch && next) {
      btnEnch.addEventListener("click", () => {
        SFX.unlock();
        const r = STORAGE.attemptSlingshotEnchant(saveState);
        if (!r.ok) {
          growthFeedback = r.reason;
          growthFeedbackFail = true;
        } else if (r.success) {
          SFX.enchantSuccess(r.newLevel);
          growthFeedback = r.newLevel >= 7
            ? `⚡ 대성공!! +${r.newLevel} ${r.aura.name} 발현!!`
            : `✨ 강화 성공! 슬링샷 +${r.newLevel} 달성!`;
          growthFeedbackFail = false;
          if (sceneRef) sceneRef.refreshMetaVisuals(saveState);
        } else {
          SFX.enchantFail();
          growthFeedback = `💨 실패! (슬링샷 안전 보존 · 축복 게이지 ${r.blessing}%)`;
          growthFeedbackFail = true;
        }
        renderGrowthModal();
      });
    }
  }

  // ===== 🗺️ 스테이지 맵 =====
  function openMapModal() {
    closeAllModals();
    mapStageList.innerHTML = "";
    CFG.stages.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const best = saveState.stageStars[st.id] || 0;
      const dCfg = CFG.dragons.find((d) => d.id === st.dragonId);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "stage-card" + (!unlocked ? " is-locked" : "") + (st.id === activeStageId ? " is-active" : "");
      card.disabled = !unlocked;
      card.innerHTML = `
        <div>
          <div class="meta-title">${unlocked ? st.name : `🔒 ${st.name}`}</div>
          <div class="meta-sub">구출 대상: ${dCfg ? dCfg.name : ""} · 클리어 보상 ${st.clearCoins}💰</div>
        </div>
        <div style="font-size:12px;font-weight:900;color:#facc15">${best > 0 ? "⭐".repeat(best) : unlocked ? "도전" : "잠김"}</div>
      `;
      card.addEventListener("click", () => startStage(st.id));
      mapStageList.appendChild(card);
    });
    mapModal.hidden = false;
  }

  function startStage(stageId) {
    if (stageId > saveState.unlockedStage) return false;
    activeStageId = stageId;
    closeAllModals();
    if (sceneRef) sceneRef.loadStage(stageId, saveState);
    return true;
  }

  // ===== 버튼 바인딩 =====
  btnActiveSkill.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    SFX.unlock();
    if (sceneRef) sceneRef.triggerActiveSkill();
  });
  btnActiveSkill.addEventListener("click", (e) => {
    e.stopPropagation();
    SFX.unlock();
    if (sceneRef) sceneRef.triggerActiveSkill();
  });

  btnOpenGrowth.addEventListener("click", () => {
    SFX.unlock();
    openGrowthModal("dragons");
  });
  equipMiniBar.addEventListener("click", () => {
    SFX.unlock();
    openGrowthModal("dragons");
  });
  btnCloseGrowth.addEventListener("click", closeAllModals);
  growthTabs.forEach((b) => {
    b.addEventListener("click", () => {
      activeGrowthTab = b.dataset.tab;
      growthFeedback = "";
      renderGrowthModal();
    });
  });

  btnOpenMap.addEventListener("click", () => {
    SFX.unlock();
    openMapModal();
  });
  btnCloseMap.addEventListener("click", closeAllModals);

  btnRetry.addEventListener("click", () => {
    SFX.unlock();
    startStage(activeStageId);
  });
  btnSfx.addEventListener("click", () => {
    const m = SFX.toggleMute();
    btnSfx.textContent = m ? "🔇" : "🔊";
  });
  btnResetSave.addEventListener("click", () => {
    saveState = STORAGE.reset();
    activeStageId = 1;
    closeAllModals();
    if (sceneRef) sceneRef.loadStage(1, saveState);
  });

  // ===== Phaser 3 풀스크린 부트 =====
  window.onSrpgSceneReady = (scene) => {
    sceneRef = scene;
    startStage(activeStageId);
  };

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-stage",
    width: window.innerWidth || CFG.viewport.width,
    height: window.innerHeight || CFG.viewport.height,
    transparent: false,
    backgroundColor: "#0284c7",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    physics: {
      default: "matter",
      matter: {
        gravity: { y: CFG.physics.gravityY },
        debug: false,
      },
    },
    scene: [window.SlingshotRpgSceneClass],
  });

  // ===== QA 핸들 =====
  window.KKORYONG_SRPG = {
    game,
    getState: () => ({
      activeStageId,
      saveState: JSON.parse(JSON.stringify(saveState)),
      phase: sceneRef ? sceneRef.phase : "booting",
      selectedSlotUid: sceneRef ? sceneRef.selectedSlotUid : null,
      activeFlightFruitId: sceneRef ? sceneRef.activeFlightFruitId : null,
      skillUsed: sceneRef ? sceneRef.skillUsed : false,
      remainingTargets: sceneRef ? sceneRef.getRemainingTargetCount() : -1,
      blockCount: sceneRef ? sceneRef.blocks.size : 0,
      projectileCount: sceneRef ? sceneRef.projectiles.length : 0,
      combatPower: STORAGE.getTotalCombatPower(saveState),
      grapeSplitCount: STORAGE.getFruitStats(saveState, "grape").splitCount,
      applePower: STORAGE.getFruitStats(saveState, "apple").power,
    }),
    startStage,
    selectSlot: (uid) => (sceneRef ? sceneRef.selectAmmoSlot(uid) : false),
    fireVector: (dx, dy) => (sceneRef ? sceneRef.fireFruitVector(dx, dy) : false),
    triggerSkill: () => (sceneRef ? sceneRef.triggerActiveSkill() : false),
    openGrowth: openGrowthModal,
    closeModals: closeAllModals,
    upgradeFruit: (fid) => {
      const r = STORAGE.upgradeFruit(saveState, fid);
      if (r.ok && sceneRef) sceneRef.refreshMetaVisuals(saveState);
      return r;
    },
    enchantSlingshot: (forceRoll = null) => {
      const r = STORAGE.attemptSlingshotEnchant(saveState, forceRoll);
      if (r.ok && r.success && sceneRef) sceneRef.refreshMetaVisuals(saveState);
      return r;
    },
    toggleEquip: (did) => {
      const r = STORAGE.toggleEquipDragon(saveState, did);
      if (r.ok && sceneRef) sceneRef.refreshMetaVisuals(saveState);
      return r;
    },
    evolveDragon: (did) => {
      const r = STORAGE.evolveDragon(saveState, did);
      if (r.ok && sceneRef) sceneRef.refreshMetaVisuals(saveState);
      return r;
    },
    resetSave: () => {
      saveState = STORAGE.reset();
      activeStageId = 1;
      closeAllModals();
      if (sceneRef) sceneRef.loadStage(1, saveState);
    },
  };
})();
