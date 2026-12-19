(() => {
  "use strict";

  const CFG = window.RESCUE_CONFIG;
  const STORAGE = window.RESCUE_STORAGE;
  const SFX = window.RESCUE_SFX;

  // ===== DOM 참조 =====
  const saveBadge = document.getElementById("save-badge");
  const btnSfx = document.getElementById("btn-sfx");
  const btnOpenMap = document.getElementById("btn-open-map");
  const btnOpenDex = document.getElementById("btn-open-dex");
  const btnRetryTop = document.getElementById("btn-retry-top");

  const hudStageName = document.getElementById("hud-stage-name");
  const hudTargets = document.getElementById("hud-targets");
  const hudFruitIcon = document.getElementById("hud-fruit-icon");
  const hudFruitName = document.getElementById("hud-fruit-name");
  const hudFruitDesc = document.getElementById("hud-fruit-desc");
  const hudAmmoQueue = document.getElementById("hud-ammo-queue");
  const hudHint = document.getElementById("hud-hint");

  // Modals: 스테이지 맵 / 도감 / 결과
  const mapModal = document.getElementById("map-modal");
  const mapCloseBtn = document.getElementById("btn-close-map");
  const mapTotalStars = document.getElementById("map-total-stars");
  const mapStageList = document.getElementById("map-stage-list");
  const btnResetSave = document.getElementById("btn-reset-save");

  const dexModal = document.getElementById("dex-modal");
  const dexCloseBtn = document.getElementById("btn-close-dex");
  const dexCountEl = document.getElementById("dex-count");
  const dexGrid = document.getElementById("dex-grid");

  const resultModal = document.getElementById("result-modal");
  const resultBadge = document.getElementById("result-badge");
  const resultStars = document.getElementById("result-stars");
  const resultImg = document.getElementById("result-dragon-img");
  const resultMsg = document.getElementById("result-msg");
  const resultActions = document.getElementById("result-actions");

  // ===== 저장 상태 =====
  const loaded = STORAGE.load();
  let saveState = loaded.state;
  let activeStageId = Math.min(saveState.unlockedStage, CFG.stages.length);
  let sceneRef = null;

  function totalStars() {
    return Object.values(saveState.stars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  }

  function persist(msg = "💾 저장됨") {
    STORAGE.save(saveState);
    if (saveBadge) saveBadge.textContent = msg;
  }

  function closeAllModals() {
    mapModal.hidden = true;
    dexModal.hidden = true;
    resultModal.hidden = true;
  }

  function startStage(stageId) {
    if (stageId > saveState.unlockedStage) return false;
    activeStageId = stageId;
    closeAllModals();
    if (sceneRef) sceneRef.loadStage(stageId);
    return true;
  }

  // ===== HUD 업데이트 =====
  window.onRescueHudUpdate = (info) => {
    const { stage, currentFruitId, flyingFruitId, ammoQueue, remainingTargets, phase } = info;
    hudStageName.textContent = stage.name;
    hudTargets.textContent = `🔒 ${remainingTargets}개 남음`;
    if (phase === "flying") {
      if (flyingFruitId === "grape") {
        hudHint.textContent = "🍇 포도 비행 중! 지금 화면을 탭하면 3발 분열 + 얼음 연쇄 폭발!";
      } else if (flyingFruitId === "donut") {
        hudHint.textContent = "🍩 도넛 핀볼 비행 중! 튕길수록 파워업 + 나무 블록 분쇄!";
      } else if (flyingFruitId === "apple") {
        hudHint.textContent = "🍎 사과 관통 비행 중! 나무 관통 + 돌 명중 시 폭발 충격파!";
      } else {
        hudHint.textContent = stage.hint;
      }
    } else {
      hudHint.textContent = stage.hint;
    }

    if (currentFruitId && CFG.fruits[currentFruitId]) {
      const f = CFG.fruits[currentFruitId];
      hudFruitIcon.textContent = f.icon;
      hudFruitName.textContent = `${f.name} 장전!`;
      hudFruitDesc.textContent = f.abilityText;
    } else if (phase === "flying") {
      hudFruitIcon.textContent = "🎯";
      hudFruitName.textContent = "비행 중...";
      hudFruitDesc.textContent = "블록이 무너지는 중!";
    } else {
      hudFruitIcon.textContent = "📦";
      hudFruitName.textContent = "탄약 없음";
      hudFruitDesc.textContent = "";
    }

    // 남은 탄약 큐 아이콘 표시
    hudAmmoQueue.innerHTML = "";
    ammoQueue.forEach((fid, idx) => {
      const f = CFG.fruits[fid];
      const pill = document.createElement("span");
      pill.className = "ammo-pill" + (idx === 0 && currentFruitId ? " is-current" : "");
      pill.textContent = f ? f.icon : "●";
      hudAmmoQueue.appendChild(pill);
    });
    if (ammoQueue.length === 0) {
      hudAmmoQueue.innerHTML = '<span class="ammo-empty">0발</span>';
    }
  };

  // ===== 승리 / 실패 콜백 =====
  window.onRescueStageWin = ({ stageId, dragonId, shotsFired, stars }) => {
    const prevStars = saveState.stars[stageId] || 0;
    if (stars > prevStars) saveState.stars[stageId] = stars;

    const isNewDex = !saveState.rescuedDex.includes(dragonId);
    if (isNewDex) saveState.rescuedDex.push(dragonId);

    let newlyUnlocked = null;
    if (stageId >= saveState.unlockedStage && stageId < CFG.stages.length) {
      saveState.unlockedStage = stageId + 1;
      newlyUnlocked = saveState.unlockedStage;
    }
    saveState.totalShots += shotsFired;
    persist("💾 구출 저장!");

    const dCfg = CFG.dragons.find((d) => d.id === dragonId) || CFG.dragons[0];
    resultBadge.textContent = `🎉 ${dCfg.name} 구출 성공!!`;
    resultStars.textContent = "⭐".repeat(stars) + "☆".repeat(3 - stars);
    resultImg.src = dCfg.imagePath;
    resultImg.alt = dCfg.name;
    resultImg.hidden = false;

    const extras = [];
    if (isNewDex) extras.push(`📖 도감 NEW 등록 (${saveState.rescuedDex.length}/${CFG.dragons.length})`);
    if (newlyUnlocked) extras.push(`🔓 스테이지 ${newlyUnlocked} 해금!`);
    resultMsg.innerHTML = `<b>"${dCfg.cheerText}"</b><br>발사 ${shotsFired}발로 구출 완료!${extras.length ? `<br><span class="res-sub">${extras.join(" · ")}</span>` : ""}`;

    resultActions.innerHTML = "";
    if (stageId < CFG.stages.length) {
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.id = "btn-next-stage";
      nextBtn.className = "modal-btn is-primary";
      nextBtn.textContent = `🚀 다음 스테이지 (${stageId + 1}) 도전!`;
      nextBtn.addEventListener("click", () => { SFX.click(); startStage(stageId + 1); });
      resultActions.appendChild(nextBtn);
    }
    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "modal-btn is-secondary";
    retryBtn.textContent = "🔄 다시 도전 (3별 노리기)";
    retryBtn.addEventListener("click", () => { SFX.click(); startStage(stageId); });
    resultActions.appendChild(retryBtn);

    const mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.className = "modal-btn is-secondary";
    mapBtn.textContent = "🗺️ 스테이지 맵";
    mapBtn.addEventListener("click", () => { SFX.click(); openMapModal(); });
    resultActions.appendChild(mapBtn);

    resultModal.hidden = false;
  };

  window.onRescueStageFail = ({ stageId, remainingTargets }) => {
    resultBadge.textContent = "💥 탄약 소진! 아쉽다...";
    resultStars.textContent = "☆☆☆";
    resultImg.hidden = true;
    resultMsg.innerHTML = `자물쇠(🔒) 블록 <b>${remainingTargets}개</b>가 남았습니다.<br>과일별 능력(사과 직진 · 도넛 굴림 · 포도 3분열)을 활용해 다시 도전해 보세요!`;

    resultActions.innerHTML = "";
    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.id = "btn-fail-retry";
    retryBtn.className = "modal-btn is-primary";
    retryBtn.textContent = "🔄 이 스테이지 다시 도전!";
    retryBtn.addEventListener("click", () => { SFX.click(); startStage(stageId); });
    resultActions.appendChild(retryBtn);

    const mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.className = "modal-btn is-secondary";
    mapBtn.textContent = "🗺️ 스테이지 맵";
    mapBtn.addEventListener("click", () => { SFX.click(); openMapModal(); });
    resultActions.appendChild(mapBtn);

    resultModal.hidden = false;
  };

  // ===== 스테이지 맵 모달 (1~5 순차 해금!) =====
  function openMapModal() {
    closeAllModals();
    mapTotalStars.textContent = `⭐ ${totalStars()} / ${CFG.stages.length * 3}`;
    mapStageList.innerHTML = "";

    CFG.stages.forEach((st) => {
      const unlocked = st.id <= saveState.unlockedStage;
      const earned = saveState.stars[st.id] || 0;
      const dCfg = CFG.dragons.find((d) => d.id === st.dragonId) || CFG.dragons[0];

      const card = document.createElement("button");
      card.type = "button";
      card.className = "stage-item" + (st.id === activeStageId ? " is-active" : "") + (earned > 0 ? " is-cleared" : "");
      card.disabled = !unlocked;
      card.dataset.stageId = String(st.id);

      const ammoIcons = st.ammo.map((fid) => (CFG.fruits[fid] ? CFG.fruits[fid].icon : "")).join("");
      const starTxt = earned > 0 ? "⭐".repeat(earned) + "☆".repeat(3 - earned) : (unlocked ? "☆☆☆" : "🔒");

      card.innerHTML = `
        <img class="stage-item-img ${unlocked ? "" : "is-locked-img"}" src="${dCfg.imagePath}" alt="${dCfg.name}" />
        <div class="stage-item-body">
          <div class="stage-item-top">
            <strong>${st.name}</strong>
            <span class="stage-item-stars">${starTxt}</span>
          </div>
          <div class="stage-item-sub">구출 대상: ${unlocked ? dCfg.name : "???"} · 지급: ${ammoIcons}</div>
        </div>
      `;
      card.addEventListener("click", () => {
        SFX.click();
        startStage(st.id);
      });
      mapStageList.appendChild(card);
    });
    mapModal.hidden = false;
  }

  // ===== 구출 꼬룡이 도감 모달 =====
  function openDexModal() {
    closeAllModals();
    dexCountEl.textContent = `구출 ${saveState.rescuedDex.length} / ${CFG.dragons.length}`;
    dexGrid.innerHTML = "";

    CFG.dragons.forEach((d) => {
      const rescued = saveState.rescuedDex.includes(d.id);
      const card = document.createElement("div");
      card.className = "dex-card" + (rescued ? "" : " is-locked");
      card.dataset.dragonId = d.id;
      card.dataset.rescued = rescued ? "1" : "0";
      card.innerHTML = `
        <span class="dex-no">No.0${d.dexNo} · 스테이지 ${d.stageId}</span>
        <div class="dex-img-wrap">
          <img class="dex-img ${rescued ? "" : "is-silhouette"}" src="${d.imagePath}" alt="${rescued ? d.name : "미구출"}" />
          ${d.isAwakened && rescued ? '<span class="dex-crown">👑</span>' : ""}
        </div>
        <strong class="dex-name">${rescued ? d.name : "???"}</strong>
        <p class="dex-desc">${rescued ? d.desc : `스테이지 ${d.stageId}를 클리어해 구출하세요!`}</p>
      `;
      dexGrid.appendChild(card);
    });
    dexModal.hidden = false;
  }

  // ===== 버튼 이벤트 연결 =====
  btnOpenMap.addEventListener("click", () => { SFX.click(); openMapModal(); });
  btnOpenDex.addEventListener("click", () => { SFX.click(); openDexModal(); });
  btnRetryTop.addEventListener("click", () => { SFX.click(); startStage(activeStageId); });
  mapCloseBtn.addEventListener("click", () => { SFX.click(); mapModal.hidden = true; });
  dexCloseBtn.addEventListener("click", () => { SFX.click(); dexModal.hidden = true; });

  btnSfx.textContent = SFX.isEnabled() ? "🔊" : "🔇";
  btnSfx.addEventListener("click", () => {
    const on = SFX.toggle();
    btnSfx.textContent = on ? "🔊" : "🔇";
    if (on) SFX.click();
  });

  btnResetSave.addEventListener("click", () => {
    if (window.confirm("해금 스테이지, 별 개수, 도감 기록을 모두 초기화할까요?")) {
      saveState = STORAGE.reset();
      activeStageId = 1;
      openMapModal();
      if (sceneRef) sceneRef.loadStage(1);
    }
  });

  // ===== Phaser 3 + Matter.js 게임 부팅 =====
  window.onRescueSceneReady = (scene) => {
    sceneRef = scene;
    if (loaded.resumed && saveBadge) saveBadge.textContent = "💾 이어하기";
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
    scene: [window.RescueSceneClass],
  });

  // ===== QA 및 외부 디버깅용 핸들 =====
  window.KKORYONG_RESCUE = {
    game,
    getState: () => ({
      activeStageId,
      saveState: JSON.parse(JSON.stringify(saveState)),
      phase: sceneRef ? sceneRef.phase : "booting",
      shotsFired: sceneRef ? sceneRef.shotsFired : 0,
      remainingTargets: sceneRef ? sceneRef.getRemainingTargetCount() : -1,
      blockCount: sceneRef ? sceneRef.blocks.size : 0,
      currentFruitId: sceneRef ? sceneRef.currentFruitId : null,
      ammoLeft: sceneRef ? sceneRef.ammoQueue.length : 0,
    }),
    startStage,
    openMapModal,
    openDexModal,
    fireVector: (dx, dy) => (sceneRef ? sceneRef.fireFruitVector(dx, dy) : false),
    triggerGrapeSplit: () => (sceneRef ? sceneRef.triggerGrapeSplit() : false),
    resetSave: () => {
      saveState = STORAGE.reset();
      startStage(1);
    },
  };
})();
