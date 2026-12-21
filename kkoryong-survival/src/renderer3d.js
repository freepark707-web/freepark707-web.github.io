(() => {
  "use strict";

  const THREE = window.THREE;
  const CFG = window.SURV_CONFIG;

  const S = 0.04; // 25 game px = 1.0 3D meter
  const TILE_W = 760;
  const TILE_H = 1351;

  function seededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function makeSkyTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, "#071226");
    g.addColorStop(0.42, "#13294d");
    g.addColorStop(0.72, "#244778");
    g.addColorStop(1.0, "#3d6699");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    // 반짝이는 밤하늘 별들
    const rnd = seededRand(20261219);
    for (let i = 0; i < 160; i += 1) {
      const x = rnd() * 512;
      const y = rnd() * 145;
      const r = 0.6 + rnd() * 1.4;
      ctx.fillStyle = `rgba(240, 249, 255, ${0.35 + rnd() * 0.65})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 은은한 겨울 보름달 + 달무리
    const mx = 256;
    const my = 72;
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 46);
    mg.addColorStop(0, "rgba(255, 253, 232, 1)");
    mg.addColorStop(0.28, "rgba(224, 242, 254, 0.85)");
    mg.addColorStop(0.65, "rgba(147, 197, 253, 0.22)");
    mg.addColorStop(1, "rgba(147, 197, 253, 0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, 46, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeLogWallTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#5c341a";
    ctx.fillRect(0, 0, 128, 128);
    const logs = 8;
    const h = 128 / logs;
    for (let i = 0; i < logs; i += 1) {
      const y = i * h;
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, "#8d5630");
      g.addColorStop(0.45, "#744222");
      g.addColorStop(0.88, "#4b2812");
      g.addColorStop(1, "#2f1708");
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 128, h);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeCrateTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#a16207";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.strokeStyle = "#713f12";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, 14); ctx.lineTo(114, 114);
    ctx.moveTo(114, 14); ctx.lineTo(14, 114);
    ctx.stroke();
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 54px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★", 64, 66);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeWindowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 36);
    g.addColorStop(0, "#fff7cc");
    g.addColorStop(0.55, "#fbbf24");
    g.addColorStop(1, "#d97706");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 7;
    ctx.strokeRect(3, 3, 58, 58);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(32, 0); ctx.lineTo(32, 64);
    ctx.moveTo(0, 32); ctx.lineTo(64, 32);
    ctx.stroke();
    return new THREE.CanvasTexture(c);
  }

  function makeGlowDiscTexture(inner, mid, outer) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeShadowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, "rgba(8, 18, 40, 0.52)");
    g.addColorStop(0.65, "rgba(8, 18, 40, 0.22)");
    g.addColorStop(1, "rgba(8, 18, 40, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  // ===== 🏙️ 하노이 골드마크시티 전용 프로시저럴 텍스처 세트 (눈 없는 서늘한 하노이 겨울밤!) =====
  function makeHanoiSkyTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, "#0c172b");
    g.addColorStop(0.38, "#1c3152");
    g.addColorStop(0.68, "#334d70");
    g.addColorStop(0.88, "#58667d");
    g.addColorStop(1.0, "#756a6a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    const rnd = seededRand(136136);
    for (let i = 0; i < 90; i += 1) {
      const x = rnd() * 512;
      const y = rnd() * 115;
      const r = 0.5 + rnd() * 1.1;
      ctx.fillStyle = `rgba(241, 245, 249, ${0.25 + rnd() * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 하노이 겨울 안개 낀 은은한 달빛
    const mx = 260;
    const my = 76;
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 48);
    mg.addColorStop(0, "rgba(255, 248, 220, 0.96)");
    mg.addColorStop(0.32, "rgba(226, 232, 240, 0.65)");
    mg.addColorStop(1, "rgba(148, 163, 184, 0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, 48, 0, Math.PI * 2);
    ctx.fill();

    // 멀리 보이는 하노이 도심 스카이라인 실루엣 + 따뜻한 불빛
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    for (let bx = 0; bx < 512; bx += 18) {
      const bh = 16 + rnd() * 36;
      ctx.fillRect(bx, 224 - bh, 14, bh + 32);
      ctx.fillStyle = "rgba(253, 224, 71, 0.45)";
      for (let wy = 224 - bh + 4; wy < 220; wy += 6) {
        if (rnd() > 0.45) ctx.fillRect(bx + 3, wy, 3, 2.5);
        if (rnd() > 0.45) ctx.fillRect(bx + 8, wy, 3, 2.5);
      }
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeApartmentFacadeTexture(zone) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");
    const isSapphire = zone === "sapphire";
    const rnd = seededRand(isSapphire ? 40401 : 40409);

    // 골드마크시티 특유의 밝은 크림-아이보리 모던 외벽!
    ctx.fillStyle = isSapphire ? "#e2e8f0" : "#efe6dc";
    ctx.fillRect(0, 0, 256, 512);

    // 수직 건축 기둥 음영
    ctx.fillStyle = isSapphire ? "#cbd5e1" : "#d8ccc0";
    for (let x = 0; x < 256; x += 64) {
      ctx.fillRect(x, 0, 8, 512);
      ctx.fillRect(x + 56, 0, 8, 512);
    }

    // 14개 층 아파트 베란다 + 유리 창문 (따뜻한 주황 거실불 / 은은한 백색등 / 소등 믹스!)
    const floors = 14;
    const fh = 512 / floors;
    for (let f = 0; f < floors; f += 1) {
      const y = f * fh;
      // 층간 슬래브
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(0, y, 256, 4);

      for (let col = 0; col < 4; col += 1) {
        const wx = col * 64 + 11;
        const ww = 42;
        const wh = fh - 10;
        const wy = y + 6;
        const roll = rnd();
        if (roll < 0.42) {
          // 따뜻한 노란빛 거실 불빛!
          const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
          g.addColorStop(0, "#fef3c7");
          g.addColorStop(1, "#f59e0b");
          ctx.fillStyle = g;
        } else if (roll < 0.64) {
          // 하노이 아파트 밝은 주광색 거실!
          ctx.fillStyle = "#dbeafe";
        } else {
          // 저녁 어두운 유리창 반사
          ctx.fillStyle = "#26364d";
        }
        ctx.fillRect(wx, wy, ww, wh);

        // 창틀 + 발코니 유리 난간
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2;
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.fillStyle = isSapphire ? "rgba(56, 189, 248, 0.24)" : "rgba(251, 146, 60, 0.20)";
        ctx.fillRect(wx, wy + wh * 0.62, ww, wh * 0.38);
      }
    }

    // 루비 / 사파이어 시그니처 세로 포인트 라인
    ctx.fillStyle = isSapphire ? "#0284c7" : "#ea580c";
    ctx.fillRect(124, 0, 8, 512);
    ctx.fillStyle = isSapphire ? "#7dd3fc" : "#fdba74";
    ctx.fillRect(126, 0, 4, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function makeShophouseTexture(zone) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    const isSapphire = zone === "sapphire";

    // 1~2층 대리석 상가 포디움 외벽
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 0, 256, 128);

    // 상단 브랜드 띠 간판
    ctx.fillStyle = isSapphire ? "#0369a1" : "#c2410c";
    ctx.fillRect(0, 8, 256, 26);
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isSapphire ? "GOLDMARK · SAPPHIRE" : "GOLDMARK · RUBY CAFE", 128, 21);

    // 1층 따뜻한 카페·마트 쇼윈도 3칸
    for (let i = 0; i < 3; i += 1) {
      const sx = 12 + i * 80;
      const g = ctx.createLinearGradient(sx, 44, sx, 118);
      g.addColorStop(0, "#fffbeb");
      g.addColorStop(0.5, "#fcd34d");
      g.addColorStop(1, "#d97706");
      ctx.fillStyle = g;
      ctx.fillRect(sx, 44, 68, 74);
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 4;
      ctx.strokeRect(sx, 44, 68, 74);
      // 유리문 분할선
      ctx.beginPath();
      ctx.moveTo(sx + 34, 44);
      ctx.lineTo(sx + 34, 118);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeMosaicTileTexture(zone) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const pal = zone === "sapphire"
      ? ["#0284c7", "#0ea5e9", "#38bdf8", "#0369a1", "#fde047", "#bae6fd"]
      : ["#ea580c", "#f97316", "#fb923c", "#facc15", "#dc2626", "#fef08a"];
    const rnd = seededRand(zone === "sapphire" ? 9001 : 9002);
    const sz = 16;
    for (let y = 0; y < 128; y += sz) {
      for (let x = 0; x < 128; x += sz) {
        ctx.fillStyle = pal[Math.floor(rnd() * pal.length)];
        ctx.fillRect(x, y, sz - 1, sz - 1);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeTowerCrownTexture(label, bgHex) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, 250, 58);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 128, 34);
    return new THREE.CanvasTexture(c);
  }

  // 바닥 텍스처 로딩 전/실패 시 검정 화면 방지용 밝은 프로시저럴 타일 캔버스
  function makeFallbackGroundCanvas(stageId) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const palettes = {
      goldmark: ["#d9cfc0", "#cbbda9", "#b7a790"],
      hotungmau: ["#9aa6b5", "#8a96a6", "#738090"],
      sapa: ["#9ec5a0", "#89b58c", "#749e77"],
      dalat: ["#b6cbb0", "#a1ba9b", "#8ea788"],
      nhatrang: ["#e8d8b5", "#d9c69e", "#c9b386"],
      hochiminh: ["#c8c4bc", "#b6b2aa", "#a19d95"],
      phuquoc: ["#ebd5ad", "#dcc296", "#cbad7e"],
      snow: ["#dce8f7", "#cbdcf0", "#b8cde6"],
    };
    const pal = palettes[stageId] || palettes.goldmark;
    ctx.fillStyle = pal[0];
    ctx.fillRect(0, 0, 256, 256);
    const step = 32;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        const alt = ((x / step) + (y / step)) & 1;
        ctx.fillStyle = alt ? pal[0] : pal[1];
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
    ctx.strokeStyle = pal[2];
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 256; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    return c;
  }

  function isTexReady(tex) {
    if (!tex || !tex.image) return false;
    const img = tex.image;
    if (img.complete === false) return false;
    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    return w > 0 && h > 0;
  }

  class Kkoryong3DRenderer {
    constructor(canvas, worldColliders, initialStageId = "goldmark", initialHeroId = "kkoryong") {
      this.canvas = canvas;
      this.ready = false;
      const validIds = (CFG.stages || []).map((s) => s.id);
      this.stageId = validIds.includes(initialStageId) ? initialStageId : "goldmark";
      this.initialHeroId = initialHeroId || "kkoryong";
      this.worldColliders = worldColliders || [];
      this._imgCache = {};
      this._imgPromises = {};
      this._failedUrls = [];
      this._fallbackGroundCache = {};
      this._groundLoaded = {};
      this._bgPrefetchStarted = false;
      if (!THREE || !canvas) return;

      try {
        this.renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        });
      } catch (_err) {
        return;
      }

      this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      this.renderer.setClearColor(0x16294b, 1);

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x1f365e, 0.0052);

      this.camera = new THREE.PerspectiveCamera(46, 1, 0.3, 240);
      this.camPos = new THREE.Vector3();
      this.camLook = new THREE.Vector3();
      this._camTargetPos = new THREE.Vector3();
      this._camTargetLook = new THREE.Vector3();
      this._lastRenderMs = performance.now();
      this.camInitialized = false;
      this.landmarkAnims = [];

      // 균형 잡힌 월광 / 하노이 야경 조명 (지역 전환 시 실시간 톤 조정!)
      this.hemiLight = new THREE.HemisphereLight(0xcbe2ff, 0x2d4368, 0.62);
      this.scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(0xe2efff, 0.62);
      this.dirLight.position.set(24, 42, 18);
      this.scene.add(this.dirLight);

      // 영웅 주위 따뜻한 모험 불빛 (화염/각성 시 은은하게 색상 변화!)
      this.heroLight = new THREE.PointLight(0xffcf70, 0.72, 16, 1.8);
      this.heroLight.position.set(0, 3.0, 0);
      this.scene.add(this.heroLight);

      this.texLoader = new THREE.TextureLoader();
      this.spriteTextures = {};
      // ★ 우선순위 선로딩: 부팅 시 전체 8스테이지 36+ 이미지를 한꺼번에 요청하지 않고,
      //   현재 스테이지·영웅 핵심 텍스처부터 먼저 확보(초기 검정 바닥·빈 캐릭터 원천 차단)!
      this._ensureCoreFallbackTextures();
      this._queueStageSprites(this.stageId);
      this._queueHeroSprites(this.initialHeroId);

      this.shadowTex = makeShadowTexture();
      this.flameGreenTex = makeGlowDiscTexture("rgba(255,255,220,0.98)", "rgba(74,222,128,0.82)", "rgba(34,197,94,0)");
      this.flameEvoTex = makeGlowDiscTexture("rgba(255,250,210,0.98)", "rgba(192,132,252,0.85)", "rgba(147,51,234,0)");
      this.sparkTex = makeGlowDiscTexture("rgba(255,255,255,1)", "rgba(253,224,71,0.75)", "rgba(250,204,21,0)");

      this.buildSkyDome();
      this.buildGroundTiles();
      this.stagePropsGroups = {
        snow: this.buildStaticVillageProps(this.worldColliders),
        goldmark: this.buildGoldmarkProps(this.worldColliders),
        hotungmau: this.buildHoTungMauProps(this.worldColliders),
        sapa: this.buildVietnamThemedProps(this.worldColliders, "sapa"),
        dalat: this.buildVietnamThemedProps(this.worldColliders, "dalat"),
        nhatrang: this.buildVietnamThemedProps(this.worldColliders, "nhatrang"),
        hochiminh: this.buildVietnamThemedProps(this.worldColliders, "hochiminh"),
        phuquoc: this.buildVietnamThemedProps(this.worldColliders, "phuquoc"),
      };
      this.snowPropsGroup = this.stagePropsGroups.snow;
      this.goldmarkPropsGroup = this.stagePropsGroups.goldmark;
      this.hotungmauPropsGroup = this.stagePropsGroups.hotungmau;
      Object.values(this.stagePropsGroups).forEach((grp) => this.scene.add(grp));
      this.stageLandmarksGroups = this.buildAllStageLandmarks();
      Object.values(this.stageLandmarksGroups).forEach((grp) => this.scene.add(grp));
      this.greenFenceGroup = this.buildGreenZoneFences(this.worldColliders);
      this.scene.add(this.greenFenceGroup);
      this.buildHeroRig();
      this.buildDynamicPools();
      this.buildMissionVisuals();
      this.buildSnowfall();

      this.setStage(this.stageId);

      this.ready = true;
      this.resize(window.innerWidth || 420, window.innerHeight || 840);
    }

    // B안(greenZoneCollision=true)일 때만 표시되는 녹지 울타리 경계 (보이는 것 = 막힌 것 100% 일치!)
    buildGreenZoneFences(colliders) {
      const group = new THREE.Group();
      group.visible = false;
      const mc = (CFG && CFG.mapCollision) || {};
      const gRatio = (mc.shrinkRatio && mc.shrinkRatio.green) || { w: 0.72, h: 0.72 };
      const railMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
      const bushMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
      const postGeo = new THREE.BoxGeometry(0.26, 0.85, 0.26);

      for (const c of colliders || []) {
        if (c.kind !== "green") continue;
        const bw = c.w * (gRatio.w || 0.72);
        const bh = c.h * (gRatio.h || 0.72);
        const bx = c.x + (c.w - bw) * 0.5;
        const by = c.y + (c.h - bh) * 0.5;
        const cx = (bx + bw * 0.5) * S;
        const cz = (by + bh * 0.5) * S;
        const rw = Math.max(0.8, bw * S);
        const rd = Math.max(0.8, bh * S);

        // 4면 낮은 울타리 레일 + 덤불 경계
        const hBarGeo = new THREE.BoxGeometry(rw, 0.22, 0.18);
        const vBarGeo = new THREE.BoxGeometry(0.18, 0.22, rd);
        const topR = new THREE.Mesh(hBarGeo, railMat); topR.position.set(cx, 0.52, cz - rd * 0.5);
        const botR = new THREE.Mesh(hBarGeo, railMat); botR.position.set(cx, 0.52, cz + rd * 0.5);
        const lftR = new THREE.Mesh(vBarGeo, railMat); lftR.position.set(cx - rw * 0.5, 0.52, cz);
        const rgtR = new THREE.Mesh(vBarGeo, railMat); rgtR.position.set(cx + rw * 0.5, 0.52, cz);
        const hBushGeo = new THREE.BoxGeometry(rw, 0.36, 0.34);
        const vBushGeo = new THREE.BoxGeometry(0.34, 0.36, rd);
        const topB = new THREE.Mesh(hBushGeo, bushMat); topB.position.set(cx, 0.18, cz - rd * 0.5);
        const botB = new THREE.Mesh(hBushGeo, bushMat); botB.position.set(cx, 0.18, cz + rd * 0.5);
        const lftB = new THREE.Mesh(vBushGeo, bushMat); lftB.position.set(cx - rw * 0.5, 0.18, cz);
        const rgtB = new THREE.Mesh(vBushGeo, bushMat); rgtB.position.set(cx + rw * 0.5, 0.18, cz);
        group.add(topR, botR, lftR, rgtR, topB, botB, lftB, rgtB);

        const corners = [
          [cx - rw * 0.5, cz - rd * 0.5],
          [cx + rw * 0.5, cz - rd * 0.5],
          [cx - rw * 0.5, cz + rd * 0.5],
          [cx + rw * 0.5, cz + rd * 0.5],
        ];
        for (const [px, pz] of corners) {
          const post = new THREE.Mesh(postGeo, railMat);
          post.position.set(px, 0.42, pz);
          group.add(post);
        }
      }
      return group;
    }

    loadImageAsset(url) {
      if (!url) return Promise.resolve(null);
      if (this._imgPromises[url]) return this._imgPromises[url];
      const p = new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          if (ok && img.naturalWidth > 0) {
            this._imgCache[url] = img;
            resolve(img);
          } else {
            if (!this._failedUrls.includes(url)) this._failedUrls.push(url);
            resolve(null);
          }
        };
        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(() => finish(true)).catch(() => finish(true));
          } else {
            finish(true);
          }
        };
        img.onerror = () => finish(false);
        img.src = url;
        if (img.complete && img.naturalWidth > 0) {
          finish(true);
        }
      });
      this._imgPromises[url] = p;
      return p;
    }

    _ensureCoreFallbackTextures() {
      this.loadSpriteTex("duck", "assets/art/enemy_snow_duck.png");
      this.loadSpriteTex("boss", "assets/art/enemy_frost_boss.png");
    }

    _queueStageSprites(stageId) {
      const st = (CFG.stages || []).find((s) => s.id === stageId) || (CFG.stages && CFG.stages[0]);
      if (!st) return [];
      const ps = [];
      if (st.mobImg) ps.push(this.loadSpriteTex(`mob_${st.id}`, st.mobImg)._loadPromise);
      if (st.bossImg) ps.push(this.loadSpriteTex(`boss_${st.id}`, st.bossImg)._loadPromise);
      return ps.filter(Boolean);
    }

    _queueHeroSprites(heroId) {
      const heroes = (CFG && CFG.heroes) || [];
      const h = heroes.find((x) => x.id === heroId) || heroes[0];
      if (!h) return [];
      const ps = [];
      if (h.imagePath) ps.push(this.loadSpriteTex(`hero_${h.id}`, h.imagePath)._loadPromise);
      if (h.backImagePath) ps.push(this.loadSpriteTex(`hero_back_${h.id}`, h.backImagePath)._loadPromise);
      if (h.sideImagePath) {
        ps.push(this.loadMirroredSpritePair(`hero_side_r_${h.id}`, `hero_side_l_${h.id}`, h.sideImagePath)._loadPromise);
      }
      return ps.filter(Boolean);
    }

    _ensureGroundTileSetForStage(stageId) {
      const stages = (CFG && CFG.stages) || [];
      const st = stages.find((s) => s.id === stageId) || stages[0] || { id: "goldmark", arenaImg: "assets/art/goldmark_hanoi_arena.jpg" };
      const id = st.id || "goldmark";
      if (!this.groundTileSets) this.groundTileSets = {};
      if (!this.groundTileSets[id]) {
        const url = st.arenaImg || "assets/art/goldmark_hanoi_arena.jpg";
        this.groundTileSets[id] = this.loadGroundTileSet(id, url);
      }
      return this.groundTileSets[id];
    }

    loadSpriteTex(key, url) {
      if (this.spriteTextures[key] && this.spriteTextures[key]._sourceUrl === url) {
        return this.spriteTextures[key];
      }
      const tex = new THREE.Texture();
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.userData = { loaded: false, key, url };
      tex._sourceUrl = url;
      this.spriteTextures[key] = tex;
      tex._loadPromise = this.loadImageAsset(url).then((img) => {
        if (img) {
          tex.image = img;
          tex.userData.loaded = true;
          tex.needsUpdate = true;
          if (this.heroSpriteMat && this.heroSpriteMat.map === tex) {
            this.heroSpriteMat.needsUpdate = true;
          }
          if (this.heroOutlineMat && this.heroOutlineMat.map === tex) {
            this.heroOutlineMat.needsUpdate = true;
          }
        }
        return img;
      });
      return tex;
    }

    loadMirroredSpritePair(rightKey, leftKey, url) {
      if (this.spriteTextures[rightKey] && this.spriteTextures[rightKey]._sourceUrl === url && this.spriteTextures[leftKey]) {
        return this.spriteTextures[rightKey];
      }
      const leftTex = new THREE.Texture();
      leftTex.minFilter = THREE.LinearFilter;
      leftTex.magFilter = THREE.LinearFilter;
      leftTex.wrapS = THREE.RepeatWrapping;
      leftTex.wrapT = THREE.ClampToEdgeWrapping;
      leftTex.repeat.set(-1, 1);
      leftTex.offset.set(1, 0);
      leftTex.userData = { loaded: false, key: leftKey, url };
      leftTex._sourceUrl = url;
      this.spriteTextures[leftKey] = leftTex;

      const rightTex = new THREE.Texture();
      rightTex.minFilter = THREE.LinearFilter;
      rightTex.magFilter = THREE.LinearFilter;
      rightTex.userData = { loaded: false, key: rightKey, url };
      rightTex._sourceUrl = url;
      this.spriteTextures[rightKey] = rightTex;

      const p = this.loadImageAsset(url).then((img) => {
        if (img) {
          rightTex.image = img;
          rightTex.userData.loaded = true;
          rightTex.needsUpdate = true;
          leftTex.image = img;
          leftTex.userData.loaded = true;
          leftTex.needsUpdate = true;
          if (this.heroSpriteMat && (this.heroSpriteMat.map === rightTex || this.heroSpriteMat.map === leftTex)) {
            this.heroSpriteMat.needsUpdate = true;
          }
          if (this.heroOutlineMat && (this.heroOutlineMat.map === rightTex || this.heroOutlineMat.map === leftTex)) {
            this.heroOutlineMat.needsUpdate = true;
          }
        }
        return img;
      });
      rightTex._loadPromise = p;
      leftTex._loadPromise = p;
      return rightTex;
    }

    getEssentialAssetEntries(stageId, heroId) {
      const stages = (CFG && CFG.stages) || [];
      const st = stages.find((s) => s.id === (stageId || this.stageId)) || stages[0] || { id: "goldmark", arenaImg: "assets/art/goldmark_hanoi_arena.jpg" };
      const heroes = (CFG && CFG.heroes) || [];
      const h = heroes.find((x) => x.id === (heroId || this.initialHeroId)) || heroes[0];
      const entries = [];
      const pushUnique = (kind, key, url) => {
        if (!url) return;
        if (entries.some((e) => e.url === url && e.kind === kind)) return;
        entries.push({ kind, key, url });
      };
      pushUnique("ground", st.id, st.arenaImg || "assets/art/goldmark_hanoi_arena.jpg");
      if (h) {
        pushUnique("hero", `hero_${h.id}`, h.imagePath);
        if (h.backImagePath) pushUnique("hero", `hero_back_${h.id}`, h.backImagePath);
        if (h.sideImagePath) pushUnique("hero_side", h.id, h.sideImagePath);
      }
      if (st.mobImg) pushUnique("mob", `mob_${st.id}`, st.mobImg);
      if (st.bossImg) pushUnique("boss", `boss_${st.id}`, st.bossImg);
      pushUnique("mob", "duck", "assets/art/enemy_snow_duck.png");
      pushUnique("boss", "boss", "assets/art/enemy_frost_boss.png");
      return { st, h, entries };
    }

    areEssentialAssetsReady(stageId, heroId) {
      const { st, h } = this.getEssentialAssetEntries(stageId, heroId);
      const groundSet = this.groundTileSets && this.groundTileSets[st.id];
      const groundOk = !!(this._groundLoaded[st.id] || (groundSet && groundSet[0] && groundSet[0].userData && groundSet[0].userData.loaded));
      if (!groundOk) return false;
      if (h) {
        const backTex = this.spriteTextures[`hero_back_${h.id}`] || this.spriteTextures[`hero_${h.id}`];
        const frontTex = this.spriteTextures[`hero_${h.id}`];
        if (!isTexReady(backTex) || !isTexReady(frontTex)) return false;
        if (h.sideImagePath && !isTexReady(this.spriteTextures[`hero_side_r_${h.id}`])) return false;
      }
      const mobTex = this.spriteTextures[`mob_${st.id}`] || this.spriteTextures.duck;
      const bossTex = this.spriteTextures[`boss_${st.id}`] || this.spriteTextures.boss;
      if (!isTexReady(mobTex) || !isTexReady(bossTex)) return false;
      return true;
    }

    ensureEssentialAssets(stageId, heroId, onProgress) {
      const targetStage = stageId || this.stageId;
      const targetHero = heroId || this.initialHeroId;
      const { st, h, entries } = this.getEssentialAssetEntries(targetStage, targetHero);
      const preCfg = (CFG && CFG.preloader) || {};
      const timeoutMs = Math.max(1500, Number(preCfg.timeoutMs) || 9000);

      // 필수 텍스처 큐잉 (중복 요청은 _imgPromises에서 자동 재사용)
      const groundTiles = this._ensureGroundTileSetForStage(st.id);
      this._ensureCoreFallbackTextures();
      this._queueStageSprites(st.id);
      if (h) this._queueHeroSprites(h.id);

      const tasks = entries.map((entry) => {
        if (entry.kind === "ground") return groundTiles._loadPromise || this.loadImageAsset(entry.url);
        if (entry.kind === "hero_side") {
          const rTex = this.spriteTextures[`hero_side_r_${entry.key}`];
          return (rTex && rTex._loadPromise) || this.loadImageAsset(entry.url);
        }
        const tex = this.spriteTextures[entry.key];
        return (tex && tex._loadPromise) || this.loadImageAsset(entry.url);
      });

      const total = Math.max(1, tasks.length);
      let done = 0;
      if (typeof onProgress === "function") onProgress(0, total, "");

      const tracked = tasks.map((p, idx) => Promise.resolve(p).then((res) => {
        done += 1;
        if (typeof onProgress === "function") onProgress(done, total, entries[idx] ? entries[idx].url : "");
        return res;
      }));

      const allDone = Promise.all(tracked);
      const timed = new Promise((resolve) => {
        let finished = false;
        const timer = setTimeout(() => {
          if (finished) return;
          finished = true;
          resolve({ timedOut: true, done, total, failed: [...this._failedUrls] });
        }, timeoutMs);
        allDone.then(() => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          resolve({ timedOut: false, done, total, failed: [...this._failedUrls] });
        });
      });

      return timed.then((report) => {
        // 로드 완료 직후 머티리얼 & 스테이지 바닥 동기화 보장
        this.syncLoadedMaterials(targetStage, targetHero);
        if (preCfg.lazyBackgroundPrefetch !== false && !this._bgPrefetchStarted) {
          this.scheduleBackgroundPrefetch();
        }
        return report;
      });
    }

    syncLoadedMaterials(stageId, heroId) {
      const targetStage = stageId || this.stageId;
      const set = this._ensureGroundTileSetForStage(targetStage);
      if (this.groundTileMats && set) {
        this.groundTileMats.forEach((mat, i) => {
          if (set[i]) {
            mat.map = set[i];
            mat.needsUpdate = true;
          }
        });
      }
      const hId = heroId || this.initialHeroId || "kkoryong";
      const backKey = `hero_back_${hId}`;
      const bestHeroTex = (isTexReady(this.spriteTextures[backKey]) && this.spriteTextures[backKey])
        || (isTexReady(this.spriteTextures[`hero_${hId}`]) && this.spriteTextures[`hero_${hId}`])
        || this.spriteTextures[backKey]
        || this.spriteTextures[`hero_${hId}`]
        || this.spriteTextures.hero_kkoryong;
      if (bestHeroTex && this.heroSpriteMat) {
        this.heroSpriteMat.map = bestHeroTex;
        this.heroSpriteMat.needsUpdate = true;
        if (this.heroOutlineMat) {
          this.heroOutlineMat.map = bestHeroTex;
          this.heroOutlineMat.needsUpdate = true;
        }
      }
    }

    scheduleBackgroundPrefetch() {
      if (this._bgPrefetchStarted) return;
      this._bgPrefetchStarted = true;
      const queue = [];
      (CFG.heroes || []).forEach((h) => {
        queue.push(() => this._queueHeroSprites(h.id));
      });
      (CFG.stages || []).forEach((st) => {
        if (st.id === this.stageId) return;
        queue.push(() => {
          this._ensureGroundTileSetForStage(st.id);
          this._queueStageSprites(st.id);
        });
      });
      let idx = 0;
      const pump = () => {
        if (idx >= queue.length) return;
        try { queue[idx](); } catch (_err) {}
        idx += 1;
        setTimeout(pump, 420);
      };
      setTimeout(pump, 900);
    }

    resize(w, h) {
      if (!this.ready) return;
      const vw = Math.max(1, w);
      const vh = Math.max(1, h);
      this.vw = vw;
      this.vh = vh;
      this.renderer.setSize(vw, vh, false);
      this.camera.aspect = vw / vh;
      this.camera.updateProjectionMatrix();
    }

    buildSkyDome() {
      this.snowSkyTex = makeSkyTexture();
      this.hanoiSkyTex = makeHanoiSkyTexture();
      const geo = new THREE.SphereGeometry(135, 24, 16);
      this.skyMat = new THREE.MeshBasicMaterial({
        map: this.hanoiSkyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      });
      this.skyDome = new THREE.Mesh(geo, this.skyMat);
      this.scene.add(this.skyDome);
    }

    loadGroundTileSet(stageId, url) {
      const preCfg = (CFG && CFG.preloader) || {};
      const useFallback = preCfg.fallbackGroundEnabled !== false;
      if (useFallback && !this._fallbackGroundCache[stageId]) {
        this._fallbackGroundCache[stageId] = makeFallbackGroundCanvas(stageId);
      }
      const fallbackCanvas = useFallback ? this._fallbackGroundCache[stageId] : null;
      const tiles = [];
      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          const flipX = ((col + 1) & 1) !== 0;
          const flipY = (row & 1) !== 0;
          const t = fallbackCanvas ? new THREE.CanvasTexture(fallbackCanvas) : new THREE.Texture();
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(flipX ? -1 : 1, flipY ? -1 : 1);
          t.offset.set(flipX ? 1 : 0, flipY ? 1 : 0);
          t.userData = { loaded: false, isFallback: !!fallbackCanvas, stageId, url };
          if (fallbackCanvas) t.needsUpdate = true;
          tiles.push(t);
        }
      }
      tiles._loadPromise = this.loadImageAsset(url).then((img) => {
        if (img) {
          // ★ WebGL2 immutable texStorage2D 크기 불일치(256x256 → 756x1344 glTexSubImage2D 오류) 원천 방지:
          //   임시 fallback CanvasTexture의 image를 덮어쓰지 않고, 새 THREE.Texture(img)로 깔끔히 교체 후 dispose!
          const oldTiles = tiles.slice();
          let i = 0;
          for (let row = 0; row < 2; row += 1) {
            for (let col = 0; col < 3; col += 1) {
              const flipX = ((col + 1) & 1) !== 0;
              const flipY = (row & 1) !== 0;
              const realTex = new THREE.Texture(img);
              realTex.wrapS = THREE.RepeatWrapping;
              realTex.wrapT = THREE.RepeatWrapping;
              realTex.repeat.set(flipX ? -1 : 1, flipY ? -1 : 1);
              realTex.offset.set(flipX ? 1 : 0, flipY ? 1 : 0);
              realTex.userData = { loaded: true, isFallback: false, stageId, url };
              realTex.needsUpdate = true;
              tiles[i] = realTex;
              i += 1;
            }
          }
          this._groundLoaded[stageId] = true;
          if (this.stageId === stageId && this.groundTileMats) {
            this.groundTileMats.forEach((mat, idx) => {
              mat.map = tiles[idx];
              mat.needsUpdate = true;
            });
          }
          oldTiles.forEach((oldT) => {
            if (oldT && typeof oldT.dispose === "function") oldT.dispose();
          });
        }
        return img;
      });
      return tiles;
    }

    buildGroundTiles() {
      this.groundTileSets = {};
      const activeSet = this._ensureGroundTileSetForStage(this.stageId);

      const tileGeo = new THREE.PlaneGeometry(TILE_W * S, TILE_H * S);
      tileGeo.rotateX(-Math.PI / 2);

      this.groundTileMats = [];
      let idx = 0;
      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          const mat = new THREE.MeshLambertMaterial({ map: activeSet[idx], color: 0xded9d0 });
          const mesh = new THREE.Mesh(tileGeo, mat);
          mesh.position.set((col + 0.5) * TILE_W * S, 0, (row + 0.5) * TILE_H * S);
          this.scene.add(mesh);
          this.groundTileMats.push(mat);
          idx += 1;
        }
      }

      // 외곽 무한 바닥 (맵 끝너머 시야 채움)
      const rimGeo = new THREE.PlaneGeometry(360, 360);
      rimGeo.rotateX(-Math.PI / 2);
      this.rimMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
      const rim = new THREE.Mesh(rimGeo, this.rimMat);
      rim.position.set(TILE_W * 1.5 * S, -0.08, TILE_H * 1.0 * S);
      this.scene.add(rim);
    }

    setStage(stageId) {
      const stages = CFG.stages || [];
      const stCfg = stages.find((s) => s.id === stageId) || stages[0] || { id: "goldmark" };
      this.stageId = stCfg.id;
      this._queueStageSprites(this.stageId);
      const activeGroundSet = this._ensureGroundTileSetForStage(this.stageId);
      const isSnow = this.stageId === "snow";
      const th = stCfg.theme3d || null;

      if (this.stagePropsGroups) {
        Object.keys(this.stagePropsGroups).forEach((k) => {
          this.stagePropsGroups[k].visible = (k === this.stageId);
        });
      } else {
        if (this.snowPropsGroup) this.snowPropsGroup.visible = this.stageId === "snow";
        if (this.goldmarkPropsGroup) this.goldmarkPropsGroup.visible = this.stageId === "goldmark";
        if (this.hotungmauPropsGroup) this.hotungmauPropsGroup.visible = this.stageId === "hotungmau";
      }
      if (this.stageLandmarksGroups) {
        const lmEnabled = !(CFG && CFG.landmarks && CFG.landmarks.enabled === false);
        Object.keys(this.stageLandmarksGroups).forEach((k) => {
          this.stageLandmarksGroups[k].visible = lmEnabled && (k === this.stageId);
        });
      }

      if (this.skyMat) {
        this.skyMat.map = isSnow ? this.snowSkyTex : this.hanoiSkyTex;
        this.skyMat.needsUpdate = true;
      }

      const set = activeGroundSet || this.groundTileSets[this.stageId] || this.groundTileSets.goldmark;
      if (this.groundTileMats) {
        const gColor = th ? th.groundTint : (this.stageId === "hotungmau" ? 0xdbe2ea : isSnow ? 0xcbdcf5 : 0xebe6dd);
        this.groundTileMats.forEach((mat, i) => {
          mat.map = set[i];
          mat.color.set(gColor);
          mat.needsUpdate = true;
        });
      }
      if (this.rimMat) {
        this.rimMat.color.set(th ? th.rimHex : (this.stageId === "hotungmau" ? 0x1e293b : isSnow ? 0x8ea9cc : 0x334155));
      }

      if (th) {
        this.renderer.setClearColor(th.clearHex, 1);
        this.scene.fog.color.set(th.fogHex);
        this.scene.fog.density = th.fogDensity || 0.0044;
        this.hemiLight.color.set(th.hemiSky);
        this.hemiLight.groundColor.set(th.hemiGround);
        this.hemiLight.intensity = 0.85;
        this.dirLight.color.set(th.dirHex);
        this.dirLight.intensity = 0.78;
      } else if (!isSnow) {
        this.renderer.setClearColor(0x162238, 1);
        this.scene.fog.color.set(this.stageId === "hotungmau" ? 0x1c2c44 : 0x22334f);
        this.scene.fog.density = 0.0044;
        this.hemiLight.color.set(0xdbeafe);
        this.hemiLight.groundColor.set(0x3f4c5e);
        this.hemiLight.intensity = 0.8;
        this.dirLight.color.set(0xffedd5);
        this.dirLight.intensity = 0.7;
      } else {
        this.renderer.setClearColor(0x16294b, 1);
        this.scene.fog.color.set(0x1f365e);
        this.scene.fog.density = 0.0052;
        this.hemiLight.color.set(0xcbe2ff);
        this.hemiLight.groundColor.set(0x2d4368);
        this.hemiLight.intensity = 0.62;
        this.dirLight.color.set(0xe2efff);
        this.dirLight.intensity = 0.62;
      }

      if (this.snowPoints && this.snowPoints.material) {
        this.snowPoints.material.color.set(th ? th.particleHex : (isSnow ? 0xffffff : 0xfde68a));
        this.snowPoints.material.size = isSnow ? 0.44 : (this.stageId === "dalat" ? 0.36 : 0.30);
        this.snowPoints.material.opacity = isSnow ? 0.90 : 0.56;
      }
    }

    // ===== 🇻🇳 베트남 4대 명소(사파/달랏/냐짱/호치민) 전용 3D 랜드마크 프롭 빌더 =====
    // ===== 🏛️ 전 8스테이지 귀여운 로우폴리 공공 랜드마크 빌더 (배경 장식 전용 · 충돌 0% · Config 위치/크기 제어!) =====
    buildAllStageLandmarks() {
      const groups = {};
      const byStage = (CFG && CFG.landmarks && CFG.landmarks.byStage) || {};
      this.landmarkAnims = [];
      Object.keys(byStage).forEach((stageId) => {
        const stageGrp = new THREE.Group();
        const list = Array.isArray(byStage[stageId]) ? byStage[stageId] : [];
        list.forEach((spec) => {
          if (!spec || spec.enabled === false) return;
          const lm = this.createLandmarkMesh(spec, stageId);
          if (!lm) return;
          lm.position.set((spec.x || 1140) * S, 0, (spec.y || 420) * S);
          lm.scale.setScalar(Number(spec.scale) || 1.0);
          lm.rotation.y = Number(spec.rotY) || 0;
          lm.userData = { landmarkId: spec.id, type: spec.type, label: spec.label };
          stageGrp.add(lm);
        });
        stageGrp.visible = false;
        groups[stageId] = stageGrp;
      });
      return groups;
    }

    createLandmarkMesh(spec, stageId) {
      const g = new THREE.Group();
      const lam = (hex, em = 0x000000) => new THREE.MeshLambertMaterial({ color: hex, emissive: em });
      const addBox = (w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        g.add(m);
        return m;
      };
      const addCyl = (rt, rb, h, seg, x, y, z, mat) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
        m.position.set(x, y, z);
        g.add(m);
        return m;
      };
      const addCone = (r, h, seg, x, y, z, mat) => {
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
        m.position.set(x, y, z);
        g.add(m);
        return m;
      };
      const addSph = (r, x, y, z, mat, sx = 1, sy = 1, sz = 1) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
        m.position.set(x, y, z);
        m.scale.set(sx, sy, sz);
        g.add(m);
        return m;
      };

      const t = spec.type;
      if (t === "lotus_pavilion") {
        // 1-1 골드마크: 만다라 연꽃 빛 정자
        addCyl(2.6, 2.9, 0.32, 12, 0, 0.16, 0, lam(0xfef3c7));
        addCyl(2.1, 2.3, 0.18, 12, 0, 0.4, 0, lam(0x38bdf8, 0x0284c7));
        const petalMat = lam(0xf472b6, 0x831843);
        for (let i = 0; i < 8; i += 1) {
          const a = (Math.PI * 2 * i) / 8;
          const p = addCone(0.62, 1.85, 5, Math.cos(a) * 1.15, 1.35, Math.sin(a) * 1.15, petalMat);
          p.rotation.z = -Math.cos(a) * 0.45;
          p.rotation.x = Math.sin(a) * 0.45;
        }
        const orb = addSph(0.75, 0, 2.35, 0, lam(0xfde047, 0xd97706));
        this.landmarkAnims.push({ stageId, kind: "bob", mesh: orb, baseY: 2.35, amp: 0.25, speed: 2.4 });
      } else if (t === "turtle_tower") {
        // 1-2 하노이: 호안끼엠 거북탑 (Tháp Rùa)
        addCyl(3.8, 3.8, 0.14, 16, 0, 0.07, 0, lam(0x0ea5e9, 0x0369a1));
        addCyl(2.35, 2.75, 0.52, 12, 0, 0.36, 0, lam(0x4ade80));
        const stone = lam(0xfde68a);
        const roof = lam(0xd97706);
        const arch = lam(0x1e293b);
        addBox(2.2, 1.5, 1.7, 0, 1.35, 0, stone);
        addBox(2.5, 0.24, 2.0, 0, 2.15, 0, roof);
        addBox(1.65, 1.25, 1.3, 0, 2.85, 0, stone);
        addBox(1.95, 0.22, 1.55, 0, 3.55, 0, roof);
        addBox(1.1, 0.95, 0.9, 0, 4.1, 0, stone);
        addCone(0.95, 0.85, 4, 0, 4.95, 0, roof).rotation.y = Math.PI / 4;
        // 정면 아치 문 3개
        [-0.55, 0, 0.55].forEach((ox) => addBox(0.32, 0.72, 0.12, ox, 1.15, 0.86, arch));
        addBox(0.36, 0.58, 0.12, 0, 2.78, 0.66, arch);
        // 귀여운 연꽃잎
        [[-2.6, 1.2], [2.7, 1.1], [2.4, -1.6]].forEach(([lx, lz]) => addCyl(0.45, 0.45, 0.08, 8, lx, 0.16, lz, lam(0x22c55e)));
      } else if (t === "west_lake_bridge") {
        // 1-2 하노이: 서호 연꽃 정자 & 붉은 훅교 아치 다리
        addCyl(3.5, 3.5, 0.12, 16, 0, 0.06, 0, lam(0x38bdf8, 0x0284c7));
        const red = lam(0xef4444, 0x7f1d1d);
        const gold = lam(0xfacc15);
        for (let i = -3; i <= 3; i += 1) {
          const arcY = 0.5 + Math.cos((i / 3.2) * Math.PI * 0.5) * 0.95;
          addBox(0.72, 0.2, 1.15, i * 0.68, arcY, 0, red);
          addBox(0.12, 0.52, 0.12, i * 0.68, arcY + 0.3, 0.52, red);
          addBox(0.12, 0.52, 0.12, i * 0.68, arcY + 0.3, -0.52, red);
        }
        addBox(4.6, 0.1, 0.1, 0, 1.62, 0.52, gold);
        addBox(4.6, 0.1, 0.1, 0, 1.62, -0.52, gold);
        addCone(1.15, 0.85, 6, 0, 2.75, 0, red);
        addCyl(0.14, 0.14, 1.2, 6, -0.65, 1.85, 0.45, red);
        addCyl(0.14, 0.14, 1.2, 6, 0.65, 1.85, 0.45, red);
      } else if (t === "rice_terraces") {
        // 1-3 사파: 5단 계단식 논 언덕 + 귀여운 초가 오두막
        const greens = [0x15803d, 0x16a34a, 0x22c55e, 0x84cc16, 0xca8a04];
        greens.forEach((col, idx) => {
          const r = 3.4 - idx * 0.52;
          addCyl(r, r + 0.22, 0.52, 10, 0, 0.26 + idx * 0.48, -idx * 0.16, lam(col));
        });
        addBox(0.95, 0.72, 0.82, 0, 2.95, -0.64, lam(0xfef3c7));
        addCone(0.88, 0.65, 4, 0, 3.6, -0.64, lam(0xb45309)).rotation.y = Math.PI / 4;
      } else if (t === "fansipan_peak") {
        // 1-3 사파: 판시판 정상 봉우리 + 회전 구름 링 + 정상 피라미드/깃대
        addCone(3.4, 5.4, 7, 0, 2.7, 0, lam(0x334155));
        addCone(2.1, 3.4, 6, -1.7, 1.7, 0.8, lam(0x475569));
        addCone(1.45, 2.0, 7, 0, 4.55, 0, lam(0xe2e8f0));
        // 정상 기념 피라미드 + 붉은 깃발
        addCone(0.45, 0.7, 4, 0, 5.65, 0, lam(0xfacc15, 0xa16207));
        addCyl(0.06, 0.06, 1.4, 6, 0.3, 5.9, 0, lam(0xf8fafc));
        addBox(0.75, 0.42, 0.08, 0.68, 6.35, 0, lam(0xef4444, 0x7f1d1d));
        const cloudGrp = new THREE.Group();
        cloudGrp.position.y = 3.4;
        for (let i = 0; i < 6; i += 1) {
          const a = (Math.PI * 2 * i) / 6;
          const c = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), lam(0xffffff, 0x334155));
          c.position.set(Math.cos(a) * 2.1, Math.sin(i * 1.4) * 0.2, Math.sin(a) * 2.1);
          c.scale.set(1.4, 0.65, 1.0);
          cloudGrp.add(c);
        }
        g.add(cloudGrp);
        this.landmarkAnims.push({ stageId, kind: "spinY", mesh: cloudGrp, speed: 0.42 });
      } else if (t === "fairy_house") {
        // 1-4 달랏: 크레이지하우스풍 동화 버섯 나무집
        addCyl(1.45, 2.15, 2.8, 9, 0, 1.4, 0, lam(0xb45309));
        addSph(2.25, 0, 3.25, 0, lam(0xf472b6), 1.05, 0.72, 1.05);
        // 버섯 흰 점박이
        [[0.9, 3.6, 1.3], [-1.0, 3.5, 1.2], [0, 3.85, 1.45], [1.2, 3.45, -0.9]].forEach(([px, py, pz]) => {
          addSph(0.32, px, py, pz, lam(0xfef9c3));
        });
        // 둥근 동화 창문 & 문
        addSph(0.45, -0.55, 1.75, 1.6, lam(0xfef08a, 0xd97706), 1, 1.15, 0.4);
        addSph(0.38, 0.65, 2.1, 1.45, lam(0xbae6fd, 0x0284c7), 1, 1, 0.4);
        addBox(0.62, 1.0, 0.25, 0, 0.55, 1.85, lam(0x7c2d12));
        // 옆 작은 탑
        addCyl(0.68, 0.9, 2.1, 8, 1.75, 1.05, -0.3, lam(0xa16207));
        addCone(1.15, 1.25, 8, 1.75, 2.65, -0.3, lam(0xc084fc));
      } else if (t === "flower_garden") {
        // 1-4 달랏: 수국 무지개 꽃밭 & 꽃아치
        addCyl(3.1, 3.2, 0.22, 14, 0, 0.11, 0, lam(0x22c55e));
        const fCols = [0xf472b6, 0xc084fc, 0x38bdf8, 0xfacc15, 0xfb7185, 0x818cf8];
        for (let i = 0; i < 12; i += 1) {
          const a = (Math.PI * 2 * i) / 12;
          const rr = i % 2 === 0 ? 2.15 : 1.25;
          addSph(0.55, Math.cos(a) * rr, 0.55, Math.sin(a) * rr, lam(fCols[i % fCols.length]));
        }
        const archMesh = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.24, 8, 18, Math.PI), lam(0xf472b6, 0x831843));
        archMesh.position.set(0, 0.35, 0);
        g.add(archMesh);
        addSph(0.5, 0, 2.1, 0, lam(0xfef08a, 0xd97706));
      } else if (t === "ferris_wheel") {
        // 1-5 냐짱: 회전 해변 대관람차!
        const legMat = lam(0xe2e8f0);
        addBox(0.32, 4.4, 0.32, -1.35, 2.0, 0, legMat, 0, 0, -0.24);
        addBox(0.32, 4.4, 0.32, 1.35, 2.0, 0, legMat, 0, 0, 0.24);
        addBox(3.4, 0.32, 1.6, 0, 0.16, 0, lam(0xfde68a));
        const wheel = new THREE.Group();
        wheel.position.set(0, 3.85, 0.15);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.14, 8, 24), lam(0x38bdf8, 0x0284c7));
        wheel.add(rim);
        const rimIn = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 6, 18), lam(0xfef08a));
        wheel.add(rimIn);
        const cabCols = [0xf472b6, 0xfacc15, 0x4ade80, 0x38bdf8, 0xc084fc, 0xfb923c];
        for (let i = 0; i < 10; i += 1) {
          const a = (Math.PI * 2 * i) / 10;
          const spk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 5.0, 0.08), lam(0xf8fafc));
          spk.rotation.z = a;
          wheel.add(spk);
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), lam(cabCols[i % cabCols.length]));
          cab.position.set(Math.cos(a) * 2.55, Math.sin(a) * 2.55, 0);
          wheel.add(cab);
        }
        g.add(wheel);
        this.landmarkAnims.push({ stageId, kind: "spinZ", mesh: wheel, speed: 0.45 });
      } else if (t === "beach_lighthouse") {
        // 1-5 냐짱: 산호 해변 등대 & 야자수 모래섬
        addCyl(2.7, 3.1, 0.35, 14, 0, 0.18, 0, lam(0xfde68a));
        addCyl(0.85, 1.12, 1.1, 10, 0, 0.85, 0, lam(0xef4444));
        addCyl(0.75, 0.85, 1.1, 10, 0, 1.95, 0, lam(0xffffff));
        addCyl(0.65, 0.75, 1.1, 10, 0, 3.05, 0, lam(0xef4444));
        addCyl(0.78, 0.78, 0.72, 10, 0, 3.95, 0, lam(0xfef08a, 0xf59e0b));
        addCone(0.95, 0.95, 10, 0, 4.75, 0, lam(0xdc2626));
        const beam = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.6, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.28, depthWrite: false }));
        beam.rotation.z = Math.PI / 2;
        beam.position.set(1.8, 3.95, 0);
        const beamPivot = new THREE.Group();
        beamPivot.add(beam);
        g.add(beamPivot);
        this.landmarkAnims.push({ stageId, kind: "spinY", mesh: beamPivot, speed: 1.4 });
      } else if (t === "benthan_clock") {
        // 1-6 호치민: 벤탄시장 시계탑 (공공 상징 건축물)
        const cream = lam(0xfef3c7);
        const tile = lam(0xea580c);
        addBox(4.8, 1.75, 2.2, 0, 0.88, 0, cream);
        addBox(5.1, 0.35, 2.45, 0, 1.88, 0, tile);
        addBox(1.8, 2.45, 1.7, 0, 2.95, 0, cream);
        addCone(1.55, 1.25, 4, 0, 4.75, 0, tile).rotation.y = Math.PI / 4;
        // 둥근 시계판 + 시곗바늘
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.14, 16), lam(0xffffff, 0x334155));
        dial.rotation.x = Math.PI / 2;
        dial.position.set(0, 3.15, 0.88);
        g.add(dial);
        addBox(0.08, 0.42, 0.08, 0, 3.3, 0.96, lam(0x0f172a));
        addBox(0.32, 0.08, 0.08, 0.14, 3.15, 0.96, lam(0x0f172a));
        // 정면 아치 입구
        addBox(1.15, 1.1, 0.14, 0, 0.58, 1.12, lam(0x334155));
      } else if (t === "twin_cathedral") {
        // 1-6 호치민: 노트르담 성당풍 붉은 벽돌 쌍둥이 첨탑
        const brick = lam(0xd97706);
        const roof = lam(0x7c2d12);
        addBox(3.6, 2.4, 2.2, 0, 1.2, 0, brick);
        addBox(1.1, 3.4, 1.15, -1.35, 1.7, 0.25, brick);
        addBox(1.1, 3.4, 1.15, 1.35, 1.7, 0.25, brick);
        addCone(0.85, 2.2, 4, -1.35, 4.5, 0.25, roof).rotation.y = Math.PI / 4;
        addCone(0.85, 2.2, 4, 1.35, 4.5, 0.25, roof).rotation.y = Math.PI / 4;
        // 중앙 장미 창
        const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.12, 14), lam(0xfef08a, 0xd97706));
        rose.rotation.x = Math.PI / 2;
        rose.position.set(0, 1.75, 1.12);
        g.add(rose);
      } else if (t === "cable_car") {
        // 1-7 푸꾸옥: 해상 케이블카 + 움직이는 곤돌라!
        const towerMat = lam(0xe2e8f0);
        const capMat = lam(0x0284c7);
        [-2.4, 2.4].forEach((tx) => {
          addCyl(0.28, 0.46, 4.4, 8, tx, 2.2, 0, towerMat);
          addBox(1.25, 0.26, 0.45, tx, 4.25, 0, capMat);
        });
        addBox(5.2, 0.08, 0.08, 0, 4.15, 0, lam(0x334155));
        const gondola = new THREE.Group();
        gondola.position.set(0, 3.45, 0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), lam(0x475569));
        arm.position.y = 0.4;
        gondola.add(arm);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.72), lam(0xf43f5e, 0x881337));
        gondola.add(cabin);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.32, 0.76), lam(0xbae6fd, 0x0284c7));
        win.position.y = 0.06;
        gondola.add(win);
        g.add(gondola);
        this.landmarkAnims.push({ stageId, kind: "glideX", mesh: gondola, amp: 1.75, speed: 1.05 });
      } else if (t === "giant_pearl") {
        // 1-7 푸꾸옥: 거대 진주 조개 조형물!
        addCyl(2.7, 3.0, 0.3, 14, 0, 0.15, 0, lam(0x38bdf8, 0x0284c7));
        const shellMat = lam(0xf9a8d4);
        const bot = addSph(2.1, 0, 0.62, 0.2, shellMat, 1.15, 0.36, 1.0);
        const top = addSph(2.1, 0, 2.05, -0.95, shellMat, 1.15, 0.36, 1.0);
        top.rotation.x = 0.85;
        const pearl = addSph(1.05, 0, 1.55, 0.15, lam(0xfffbeb, 0xf59e0b));
        this.landmarkAnims.push({ stageId, kind: "bob", mesh: pearl, baseY: 1.55, amp: 0.18, speed: 2.2 });
      } else if (t === "snow_igloo") {
        // SP 눈밭 마을: 귀여운 이글루 + 따뜻한 노란 불빛 입구
        const ice = lam(0xf1f5f9);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), ice);
        dome.position.set(0, 0.05, 0);
        g.add(dome);
        addCyl(0.85, 0.95, 1.1, 10, 0, 0.55, 1.85, ice).rotation.x = Math.PI / 2;
        addSph(0.62, 0, 0.55, 2.25, lam(0xfde047, 0xd97706), 1.0, 0.9, 0.3);
        addCyl(0.06, 0.06, 1.2, 6, 0, 2.55, 0, lam(0x94a3b8));
        addBox(0.7, 0.4, 0.08, 0.36, 2.95, 0, lam(0x38bdf8, 0x0284c7));
      } else if (t === "winter_tree") {
        // SP 눈밭 마을: 반짝이는 초대형 겨울 트리 + 황금 별
        addCyl(0.45, 0.62, 1.1, 8, 0, 0.55, 0, lam(0x78350f));
        addCone(2.45, 2.1, 9, 0, 1.85, 0, lam(0x16a34a));
        addCone(1.88, 1.85, 9, 0, 3.05, 0, lam(0x22c55e));
        addCone(1.25, 1.55, 9, 0, 4.15, 0, lam(0xe0f2fe));
        const star = addSph(0.48, 0, 5.15, 0, lam(0xfde047, 0xf59e0b));
        this.landmarkAnims.push({ stageId, kind: "bob", mesh: star, baseY: 5.15, amp: 0.14, speed: 3.0 });
      }
      return g;
    }

    buildVietnamThemedProps(colliders, style) {
      const group = new THREE.Group();
      const palettes = {
        sapa: {
          tower: 0x5c4033, roof: 0x059669, accent: 0xfacc15, tree: 0x15803d,
          fence: 0x92400e, glow: 0xfde047, trunk: 0x451a03,
        },
        dalat: {
          tower: 0xfce7f3, roof: 0x7c3aed, accent: 0xf59e0b, tree: 0x166534,
          fence: 0xc084fc, glow: 0xf472b6, trunk: 0x5c3a21,
        },
        nhatrang: {
          tower: 0xfef3c7, roof: 0x0ea5e9, accent: 0xf97316, tree: 0x22c55e,
          fence: 0x38bdf8, glow: 0x67e8f9, trunk: 0x92400e,
        },
        hochiminh: {
          tower: 0x1e293b, roof: 0x06b6d4, accent: 0xec4899, tree: 0x0f766e,
          fence: 0xf59e0b, glow: 0xfef08a, trunk: 0x334155,
        },
        phuquoc: {
          tower: 0xffedd5, roof: 0xea580c, accent: 0xf472b6, tree: 0x16a34a,
          fence: 0xfb923c, glow: 0xfef9c3, trunk: 0x92400e,
        },
      };
      const pal = palettes[style] || palettes.sapa;
      const towerMat = new THREE.MeshLambertMaterial({ color: pal.tower });
      const roofMat = new THREE.MeshLambertMaterial({ color: pal.roof });
      const accentMat = new THREE.MeshBasicMaterial({ color: pal.accent });
      const glowMat = new THREE.MeshBasicMaterial({ color: pal.glow });
      const treeMat = new THREE.MeshLambertMaterial({ color: pal.tree });
      const fenceMat = new THREE.MeshLambertMaterial({ color: pal.fence });
      const trunkMat = new THREE.MeshLambertMaterial({ color: pal.trunk });

      const addLandmarkBuilding = (cx, cz, w, d) => {
        const g = new THREE.Group();
        const bw = Math.max(3.6, w * 0.72);
        const bd = Math.max(3.6, d * 0.72);
        const bh = style === "hochiminh" ? 9.5 : style === "sapa" ? 4.8 : 4.2;
        const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), towerMat);
        body.position.y = bh * 0.5;
        g.add(body);

        if (style === "hochiminh") {
          // 랜드마크81 네온 스파이어 + 빛나는 밴드
          const spire = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.55, 5.2, bd * 0.55), towerMat);
          spire.position.y = bh + 2.6;
          g.add(spire);
          const band1 = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.18, 0.32, bd + 0.18), accentMat);
          band1.position.y = bh * 0.65;
          g.add(band1);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.25, 2.4, 4), roofMat);
          tip.position.y = bh + 6.4;
          g.add(tip);
        } else if (style === "dalat") {
          // 달랏 프랑스풍 보랏빛 뾰족 지붕 + 꽃 화단
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.68, 2.8, 4), roofMat);
          roof.rotation.y = Math.PI * 0.25;
          roof.position.y = bh + 1.4;
          g.add(roof);
          const flowerBand = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.55, bd + 0.4), glowMat);
          flowerBand.position.y = 0.35;
          g.add(flowerBand);
        } else if (style === "nhatrang" || style === "phuquoc") {
          // 냐짱/푸꾸옥 리조트 지중해 선셋 파빌리온 & 진주 돔
          const dome = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.72, style === "phuquoc" ? 2.3 : 1.9, 8), roofMat);
          dome.position.y = bh + (style === "phuquoc" ? 1.15 : 0.95);
          g.add(dome);
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(bw * 0.52, bw * 0.52, 0.28, 12), accentMat);
          ring.position.y = bh + 0.05;
          g.add(ring);
          if (style === "phuquoc") {
            const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), glowMat);
            pearl.position.set(0, bh + 2.6, 0);
            g.add(pearl);
          }
        } else {
          // 사파 전통 목조 정자 + 황금 등불
          const roof1 = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.76, 1.7, 4), roofMat);
          roof1.rotation.y = Math.PI * 0.25;
          roof1.position.y = bh + 0.85;
          g.add(roof1);
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), glowMat);
          lantern.position.set(0, bh + 1.9, 0);
          g.add(lantern);
        }
        g.position.set(cx, 0, cz);
        group.add(g);
      };

      const addThemedTree = (x, z, scale = 1.0) => {
        const g = new THREE.Group();
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.36 * scale, 2.2 * scale, 6), trunkMat);
        tr.position.y = 1.1 * scale;
        g.add(tr);
        if (style === "nhatrang" || style === "phuquoc") {
          // 야자수 잎
          for (let k = 0; k < 5; k += 1) {
            const frond = new THREE.Mesh(new THREE.BoxGeometry(1.8 * scale, 0.18 * scale, 0.52 * scale), treeMat);
            const ang = (Math.PI * 2 * k) / 5;
            frond.position.set(Math.cos(ang) * 0.75 * scale, 2.2 * scale, Math.sin(ang) * 0.75 * scale);
            frond.rotation.y = -ang;
            frond.rotation.z = -0.25;
            g.add(frond);
          }
        } else if (style === "dalat") {
          // 달랏 소나무 + 수국 꽃송이
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25 * scale, 2.8 * scale, 7), treeMat);
          cone.position.y = 2.6 * scale;
          g.add(cone);
          const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.55 * scale, 8, 8), glowMat);
          bloom.position.set(0.65 * scale, 0.55 * scale, 0.55 * scale);
          g.add(bloom);
        } else if (style === "hochiminh") {
          // 네온 가로등 + 야시장 등불 기둥
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.55 * scale, 8, 8), accentMat);
          lamp.position.y = 2.4 * scale;
          g.add(lamp);
        } else {
          // 사파 고산 소나무 + 계단석
          const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.4 * scale, 2.4 * scale, 6), treeMat);
          c1.position.y = 2.3 * scale;
          g.add(c1);
          const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.0 * scale, 2.0 * scale, 6), treeMat);
          c2.position.y = 3.5 * scale;
          g.add(c2);
        }
        g.position.set(x, 0, z);
        group.add(g);
      };

      const rnd = seededRand(style.charCodeAt(0) * 1337 + style.length * 91);
      for (const r of colliders) {
        const cx = (r.x + r.w * 0.5) * S;
        const cz = (r.y + r.h * 0.5) * S;
        const rw = r.w * S;
        const rd = r.h * S;
        if (r.name === "cabin") {
          addLandmarkBuilding(cx, cz, rw, rd);
        } else if (r.name.includes("fence")) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(Math.max(1.2, rw * 0.85), 1.15, Math.max(0.6, rd * 0.5)), fenceMat);
          wall.position.set(cx, 0.58, cz);
          group.add(wall);
          const topGlow = new THREE.Mesh(new THREE.BoxGeometry(Math.max(1.2, rw * 0.85), 0.16, Math.max(0.6, rd * 0.5)), glowMat);
          topGlow.position.set(cx, 1.22, cz);
          group.add(topGlow);
        } else if (r.name.includes("pine")) {
          const count = Math.max(1, Math.min(3, Math.round((rw * rd) / 14)));
          for (let i = 0; i < count; i += 1) {
            addThemedTree(cx + (rnd() - 0.5) * rw * 0.55, cz + (rnd() - 0.5) * rd * 0.55, 0.85 + rnd() * 0.35);
          }
        } else if (r.name.includes("crate")) {
          const box = new THREE.Mesh(new THREE.BoxGeometry(Math.min(2.6, rw * 0.55), 1.5, Math.min(2.6, rd * 0.55)), roofMat);
          box.position.set(cx, 0.75, cz);
          group.add(box);
        }
      }
      return group;
    }

    buildStaticVillageProps(colliders) {
      const group = new THREE.Group();
      const logTex = makeLogWallTexture();
      const logMat = new THREE.MeshLambertMaterial({ map: logTex });
      const snowRoofMat = new THREE.MeshLambertMaterial({ color: 0xdbeafe });
      const roofTrimMat = new THREE.MeshLambertMaterial({ color: 0x451a03 });
      const winGlowMat = new THREE.MeshBasicMaterial({ map: makeWindowTexture() });
      const doorMat = new THREE.MeshLambertMaterial({ color: 0x572d12 });
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
      const pineDarkMat = new THREE.MeshLambertMaterial({ color: 0x1e4d3b });
      const pineMidMat = new THREE.MeshLambertMaterial({ color: 0x2a664e });
      const fenceMat = new THREE.MeshLambertMaterial({ color: 0x784421 });
      const crateBoxMat = new THREE.MeshLambertMaterial({ color: 0x925420 });
      const lanternPoleMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 1.4, 7);
      const cone1Geo = new THREE.ConeGeometry(1.75, 2.3, 8);
      const cone2Geo = new THREE.ConeGeometry(1.38, 2.0, 8);
      const cone3Geo = new THREE.ConeGeometry(0.95, 1.5, 8);
      const snowCapGeo = new THREE.ConeGeometry(0.86, 0.72, 8);

      const addPineTree = (x, z, scale) => {
        const tg = new THREE.Group();
        tg.position.set(x, 0, z);
        tg.scale.setScalar(scale);

        const tr = new THREE.Mesh(trunkGeo, trunkMat);
        tr.position.y = 0.7;
        tg.add(tr);

        const c1 = new THREE.Mesh(cone1Geo, pineDarkMat);
        c1.position.y = 2.05;
        tg.add(c1);

        const c2 = new THREE.Mesh(cone2Geo, pineMidMat);
        c2.position.y = 3.25;
        tg.add(c2);

        const c3 = new THREE.Mesh(cone3Geo, pineDarkMat);
        c3.position.y = 4.25;
        tg.add(c3);

        const cap = new THREE.Mesh(snowCapGeo, snowRoofMat);
        cap.position.y = 4.78;
        tg.add(cap);

        group.add(tg);
      };

      const addCabin = (cx, cz, w, d) => {
        const cg = new THREE.Group();
        cg.position.set(cx, 0, cz);
        const bw = Math.max(4.5, w * 0.84);
        const bd = Math.max(4.2, d * 0.80);
        const bh = 2.65;

        // 통나무 본체
        const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), logMat);
        body.position.y = bh * 0.5;
        cg.add(body);

        // 박공 지붕 (높이 최적화로 58° 뱀서 시야에서 캐릭터 가림 방지!)
        const roofBase = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.74, 1.85, 4), roofTrimMat);
        roofBase.rotation.y = Math.PI * 0.25;
        roofBase.position.y = bh + 0.85;
        cg.add(roofBase);

        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.71, 1.72, 4), snowRoofMat);
        snowCap.rotation.y = Math.PI * 0.25;
        snowCap.position.y = bh + 0.98;
        cg.add(snowCap);

        // 돌 굴뚝
        const chim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 0.8), lanternPoleMat);
        chim.position.set(bw * 0.26, bh + 1.25, -bd * 0.16);
        cg.add(chim);

        // 사방 따뜻한 불빛 창문
        const winGeo = new THREE.PlaneGeometry(1.15, 1.05);
        const addWin = (wx, wy, wz, ry) => {
          const wm = new THREE.Mesh(winGeo, winGlowMat);
          wm.position.set(wx, wy, wz);
          wm.rotation.y = ry;
          cg.add(wm);
        };
        addWin(-bw * 0.24, 1.9, bd * 0.5 + 0.03, 0);
        addWin(bw * 0.24, 1.9, bd * 0.5 + 0.03, 0);
        addWin(-bw * 0.24, 1.9, -bd * 0.5 - 0.03, Math.PI);
        addWin(bw * 0.24, 1.9, -bd * 0.5 - 0.03, Math.PI);
        addWin(bw * 0.5 + 0.03, 1.9, 0, Math.PI * 0.5);
        addWin(-bw * 0.5 - 0.03, 1.9, 0, -Math.PI * 0.5);

        // 현관문
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.14), doorMat);
        door.position.set(0, 1.05, bd * 0.5 + 0.04);
        cg.add(door);

        group.add(cg);
      };

      const addFence = (x, z, w, d) => {
        const horiz = w >= d;
        const len = horiz ? w : d;
        const posts = Math.max(3, Math.min(8, Math.round(len / 1.8)));
        const postGeo = new THREE.BoxGeometry(0.28, 1.35, 0.28);
        const capGeo = new THREE.BoxGeometry(0.34, 0.16, 0.34);

        for (let i = 0; i < posts; i += 1) {
          const t = posts === 1 ? 0.5 : i / (posts - 1);
          const px = horiz ? (x - w * 0.46 + t * w * 0.92) : x;
          const pz = horiz ? z : (z - d * 0.46 + t * d * 0.92);
          const p = new THREE.Mesh(postGeo, fenceMat);
          p.position.set(px, 0.67, pz);
          group.add(p);
          const cp = new THREE.Mesh(capGeo, snowRoofMat);
          cp.position.set(px, 1.4, pz);
          group.add(cp);
        }

        const railGeo = horiz
          ? new THREE.BoxGeometry(w * 0.94, 0.18, 0.14)
          : new THREE.BoxGeometry(0.14, 0.18, d * 0.94);
        const r1 = new THREE.Mesh(railGeo, fenceMat);
        r1.position.set(x, 0.95, z);
        const r2 = new THREE.Mesh(railGeo, fenceMat);
        r2.position.set(x, 0.48, z);
        group.add(r1, r2);
      };

      const addCrateClusterAndLantern = (cx, cz, w, d, seed) => {
        const rnd = seededRand(seed);
        const count = 2 + Math.floor(rnd() * 2);
        for (let i = 0; i < count; i += 1) {
          const sz = 1.05 + rnd() * 0.55;
          const b = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), crateBoxMat);
          b.position.set(
            cx + (rnd() - 0.5) * Math.max(0.6, w * 0.55),
            sz * 0.5,
            cz + (rnd() - 0.5) * Math.max(0.6, d * 0.55),
          );
          b.rotation.y = rnd() * Math.PI;
          group.add(b);
          const sc = new THREE.Mesh(new THREE.BoxGeometry(sz * 0.95, 0.15, sz * 0.95), snowRoofMat);
          sc.position.set(b.position.x, sz + 0.07, b.position.z);
          sc.rotation.y = b.rotation.y;
          group.add(sc);
        }

        // 따뜻한 눈밭 마을 가로등!
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.6, 6), lanternPoleMat);
        pole.position.set(cx, 1.8, cz);
        group.add(pole);
        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), lanternGlowMat);
        lamp.position.set(cx, 3.72, cz);
        group.add(lamp);
      };

      colliders.forEach((c, idx) => {
        const cx = (c.x + c.w * 0.5) * S;
        const cz = (c.y + c.h * 0.5) * S;
        const w = c.w * S;
        const d = c.h * S;

        if (c.name === "cabin") {
          addCabin(cx, cz, w, d);
        } else if (c.name.includes("fence")) {
          addFence(cx, cz, w, d);
        } else if (c.name.includes("crate")) {
          addCrateClusterAndLantern(cx, cz, w, d, 1000 + idx * 37);
        } else if (c.name.includes("pine")) {
          const rnd = seededRand(5000 + idx * 53);
          const area = w * d;
          const cnt = Math.max(2, Math.min(6, Math.round(area / 22)));
          for (let i = 0; i < cnt; i += 1) {
            const tx = cx + (rnd() - 0.5) * Math.max(1.2, w * 0.72);
            const tz = cz + (rnd() - 0.5) * Math.max(1.2, d * 0.72);
            addPineTree(tx, tz, 0.85 + rnd() * 0.65);
          }
        }
      });

      // 월드 외곽 소나무 울타리 림 (빈 공간 방지)
      const ww = TILE_W * 3 * S;
      const wh = TILE_H * 2 * S;
      const rimRnd = seededRand(9991);
      for (let x = 2; x <= ww - 2; x += 6.5) {
        addPineTree(x, -1.5, 1.15 + rimRnd() * 0.5);
        addPineTree(x, wh + 1.5, 1.15 + rimRnd() * 0.5);
      }
      for (let z = 4; z <= wh - 4; z += 7.0) {
        addPineTree(-1.5, z, 1.15 + rimRnd() * 0.5);
        addPineTree(ww + 1.5, z, 1.15 + rimRnd() * 0.5);
      }

      return group;
    }

    // ===== 🏙️ 하노이 골드마크시티 (136 Ho Tung Mau) 3D 아파트 단지 & 사파이어·루비 광장 빌더! =====
    buildGoldmarkProps(colliders) {
      const group = new THREE.Group();

      const sapFacadeTex = makeApartmentFacadeTexture("sapphire");
      const rubyFacadeTex = makeApartmentFacadeTexture("ruby");
      const sapShopTex = makeShophouseTexture("sapphire");
      const rubyShopTex = makeShophouseTexture("ruby");
      const sapMosaicTex = makeMosaicTileTexture("sapphire");
      const rubyMosaicTex = makeMosaicTileTexture("ruby");

      const sapFacadeMat = new THREE.MeshLambertMaterial({ map: sapFacadeTex });
      const rubyFacadeMat = new THREE.MeshLambertMaterial({ map: rubyFacadeTex });
      const sapShopMat = new THREE.MeshLambertMaterial({ map: sapShopTex });
      const rubyShopMat = new THREE.MeshLambertMaterial({ map: rubyShopTex });
      const sapMosaicMat = new THREE.MeshLambertMaterial({ map: sapMosaicTex });
      const rubyMosaicMat = new THREE.MeshLambertMaterial({ map: rubyMosaicTex });

      const concreteMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
      const darkSlateMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
      const roofDeckMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
      const sapGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const rubyGlowMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
      const warmLampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const glassBlueMat = new THREE.MeshLambertMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.78 });
      const poolWaterMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72 });

      const palmTrunkMat = new THREE.MeshLambertMaterial({ color: 0x8b7355 });
      const palmLeafMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
      const ficusDarkMat = new THREE.MeshLambertMaterial({ color: 0x166534 });
      const ficusBrightMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
      const hedgeMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
      const flowerGoldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const flowerPinkMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
      const benchWoodMat = new THREE.MeshLambertMaterial({ color: 0x92400e });

      const towerNames = ["GOLDMARK S1", "GOLDMARK S2", "GOLDMARK R1", "GOLDMARK R2", "GOLDMARK S3", "GOLDMARK R3"];
      let towerCounter = 0;

      // 1) 골드마크시티 아파트 동 (하단 1~2층 상가 포디움 + 고층 루비/사파이어 아파트 타워 + 옥상 간판!)
      const addGoldmarkTower = (cx, cz, w, d, towerH, zone, labelText) => {
        const tg = new THREE.Group();
        tg.position.set(cx, 0, cz);
        const isSap = zone === "sapphire";
        const pw = Math.max(4.4, w * 0.80);
        const pd = Math.max(4.0, d * 0.78);
        const podH = 2.4;

        // 1~2층 상가(Shophouse) 포디움
        const podium = new THREE.Mesh(new THREE.BoxGeometry(pw, podH, pd), isSap ? sapShopMat : rubyShopMat);
        podium.position.y = podH * 0.5;
        tg.add(podium);

        // 포디움 옥상 테라스 테두리
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.28, 0.25, pd + 0.28), concreteMat);
        ledge.position.y = podH + 0.12;
        tg.add(ledge);

        // 메인 아파트 타워 본체 (화려한 야경 창문 + 발코니! 인접 동과 겹침 0%)
        const tw = pw * 0.76;
        const td = pd * 0.80;
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(tw, towerH, td), isSap ? sapFacadeMat : rubyFacadeMat);
        shaft.position.y = podH + towerH * 0.5;
        tg.add(shaft);

        // 양옆 모던 발코니 날개 (겹침/Z-fighting 완전 방지 여유 간격!)
        const wingW = tw * 0.18;
        const wingH = towerH * 0.82;
        const wL = new THREE.Mesh(new THREE.BoxGeometry(wingW, wingH, td * 0.84), isSap ? sapFacadeMat : rubyFacadeMat);
        wL.position.set(-tw * 0.5 - wingW * 0.45, podH + wingH * 0.5, 0);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(wingW, wingH, td * 0.84), isSap ? sapFacadeMat : rubyFacadeMat);
        wR.position.set(tw * 0.5 + wingW * 0.45, podH + wingH * 0.5, 0);
        tg.add(wL, wR);

        // 옥상 난간 + 루비/사파이어 시그니처 LED 크라운 띠!
        const topY = podH + towerH;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.2, 0.35, td + 0.2), roofDeckMat);
        roof.position.y = topY + 0.17;
        tg.add(roof);

        const crownStrip = new THREE.Mesh(
          new THREE.BoxGeometry(tw + 0.28, 0.32, td + 0.28),
          isSap ? sapGlowMat : rubyGlowMat,
        );
        crownStrip.position.y = topY - 0.12;
        tg.add(crownStrip);

        // 옥상 기계실 + 빛나는 "GOLDMARK S1 / R1" 동 간판!
        const mech = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.52, 1.05, td * 0.48), concreteMat);
        mech.position.y = topY + 0.82;
        tg.add(mech);

        const signMat = new THREE.MeshBasicMaterial({
          map: makeTowerCrownTexture(labelText, isSap ? "#0369a1" : "#c2410c"),
        });
        const signGeo = new THREE.PlaneGeometry(Math.min(tw * 0.92, 4.4), 1.05);
        const signFront = new THREE.Mesh(signGeo, signMat);
        signFront.position.set(0, topY + 0.95, td * 0.26 + 0.05);
        const signBack = new THREE.Mesh(signGeo, signMat);
        signBack.position.set(0, topY + 0.95, -td * 0.26 - 0.05);
        signBack.rotation.y = Math.PI;
        tg.add(signFront, signBack);

        group.add(tg);
      };

      // 2) 하노이 열대 야자수 (Royal Palm — 눈 없는 하노이 겨울의 푸른 조경!)
      const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 3.6, 7);
      const frondGeo = new THREE.ConeGeometry(0.45, 2.2, 4);
      const addPalmTree = (x, z, scale) => {
        const pg = new THREE.Group();
        pg.position.set(x, 0, z);
        pg.scale.setScalar(scale);

        // 화강암 원형 화단 베이스
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.45, 8), concreteMat);
        pot.position.y = 0.22;
        pg.add(pot);

        const trunk = new THREE.Mesh(palmTrunkGeo, palmTrunkMat);
        trunk.position.y = 2.0;
        pg.add(trunk);

        for (let i = 0; i < 6; i += 1) {
          const a = (Math.PI * 2 * i) / 6;
          const leaf = new THREE.Mesh(frondGeo, palmLeafMat);
          leaf.position.set(Math.cos(a) * 0.85, 3.75, Math.sin(a) * 0.85);
          leaf.rotation.z = -Math.cos(a) * 1.15;
          leaf.rotation.x = Math.sin(a) * 1.15;
          pg.add(leaf);
        }
        group.add(pg);
      };

      // 3) 하노이 단지 조경수 (둥글게 다듬어진 반얀/피쿠스 나무)
      const ficusTrunkGeo = new THREE.CylinderGeometry(0.2, 0.28, 1.5, 6);
      const ficusBall1Geo = new THREE.DodecahedronGeometry(1.35, 1);
      const ficusBall2Geo = new THREE.DodecahedronGeometry(0.95, 1);
      const addFicusTree = (x, z, scale) => {
        const fg = new THREE.Group();
        fg.position.set(x, 0, z);
        fg.scale.setScalar(scale);

        const tr = new THREE.Mesh(ficusTrunkGeo, palmTrunkMat);
        tr.position.y = 0.75;
        fg.add(tr);

        const b1 = new THREE.Mesh(ficusBall1Geo, ficusDarkMat);
        b1.position.y = 2.25;
        fg.add(b1);

        const b2 = new THREE.Mesh(ficusBall2Geo, ficusBrightMat);
        b2.position.set(0.42, 2.75, 0.22);
        fg.add(b2);

        group.add(fg);
      };

      // 4) 골드마크시티 시그니처 사파이어 스퀘어 모자이크 파빌리온 & 따뜻한 하노이 가로등!
      const addSapphirePavilionAndLamp = (cx, cz, seed) => {
        const pg = new THREE.Group();
        pg.position.set(cx, 0, cz);
        const isSap = (seed % 2) === 0;

        // 원형 수경 분수대/광장 받침
        const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.32, 12), concreteMat);
        base.position.y = 0.16;
        pg.add(base);

        const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.12, 12), poolWaterMat);
        pool.position.y = 0.31;
        pg.add(pool);

        // 보석처럼 각진 사파이어/루비 세라믹 모자이크 조형물!
        for (let i = 0; i < 3; i += 1) {
          const ang = (Math.PI * 2 * i) / 3 + 0.4;
          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.92 - i * 0.12, 0),
            i === 0 ? (isSap ? sapMosaicMat : rubyMosaicMat) : glassBlueMat,
          );
          crystal.scale.set(0.75, 1.95 - i * 0.25, 0.75);
          crystal.position.set(Math.cos(ang) * 0.55, 1.45 - i * 0.12, Math.sin(ang) * 0.55);
          crystal.rotation.y = ang;
          crystal.rotation.z = (i - 1) * 0.18;
          pg.add(crystal);
        }

        // 하노이 단지 더블 암 공원 가로등
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.8, 6), darkSlateMat);
        pole.position.set(1.9, 1.9, 0);
        pg.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), darkSlateMat);
        arm.position.set(1.9, 3.72, 0);
        pg.add(arm);
        const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), warmLampMat);
        l1.position.set(1.42, 3.68, 0);
        const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), warmLampMat);
        l2.position.set(2.38, 3.68, 0);
        pg.add(l1, l2);

        group.add(pg);
      };

      // 5) 모자이크 화단 벽 & 공원 벤치 (fence 콜라이더 매핑!)
      const addMosaicPlanterWall = (x, z, w, d, idx) => {
        const horiz = w >= d;
        const isSap = (idx % 2) === 0;
        const wallGeo = horiz
          ? new THREE.BoxGeometry(w * 0.94, 0.68, Math.max(0.95, d * 0.58))
          : new THREE.BoxGeometry(Math.max(0.95, w * 0.58), 0.68, d * 0.94);
        const wall = new THREE.Mesh(wallGeo, isSap ? sapMosaicMat : rubyMosaicMat);
        wall.position.set(x, 0.34, z);
        group.add(wall);

        // 화단 위 초록 생울타리 + 하노이 겨울 꽃 포인트
        const hedgeGeo = horiz
          ? new THREE.BoxGeometry(w * 0.88, 0.55, Math.max(0.75, d * 0.44))
          : new THREE.BoxGeometry(Math.max(0.75, w * 0.44), 0.55, d * 0.88);
        const hedge = new THREE.Mesh(hedgeGeo, hedgeMat);
        hedge.position.set(x, 0.92, z);
        group.add(hedge);

        // 꽃 점綴 + 우드 벤치
        const fCount = Math.max(3, Math.min(7, Math.round(Math.max(w, d) / 1.8)));
        const fGeo = new THREE.SphereGeometry(0.22, 6, 6);
        for (let i = 0; i < fCount; i += 1) {
          const t = (i / Math.max(1, fCount - 1)) - 0.5;
          const fl = new THREE.Mesh(fGeo, (i % 2 === 0) ? flowerGoldMat : flowerPinkMat);
          fl.position.set(
            horiz ? x + t * w * 0.78 : x,
            1.22,
            horiz ? z : z + t * d * 0.78,
          );
          group.add(fl);
        }

        const bench = new THREE.Mesh(
          horiz ? new THREE.BoxGeometry(2.1, 0.14, 0.55) : new THREE.BoxGeometry(0.55, 0.14, 2.1),
          benchWoodMat,
        );
        bench.position.set(horiz ? x : x + 0.8, 0.48, horiz ? z + 0.85 : z);
        group.add(bench);
      };

      colliders.forEach((c, idx) => {
        const cx = (c.x + c.w * 0.5) * S;
        const cz = (c.y + c.h * 0.5) * S;
        const w = c.w * S;
        const d = c.h * S;

        if (c.name === "cabin") {
          const zone = (towerCounter % 2 === 0) ? "sapphire" : "ruby";
          const label = towerNames[towerCounter % towerNames.length];
          // 58° 뱀서뷰에서도 웅장한 아파트 단지 느낌을 주면서 중앙 시야를 해치지 않는 황금 높이 (7.4m~9.6m)!
          const h = 7.6 + (towerCounter % 3) * 1.15;
          addGoldmarkTower(cx, cz, w, d, h, zone, label);
          towerCounter += 1;
        } else if (c.name.includes("fence")) {
          addMosaicPlanterWall(cx, cz, w, d, idx);
        } else if (c.name.includes("crate")) {
          addSapphirePavilionAndLamp(cx, cz, 2000 + idx);
        } else if (c.name.includes("pine")) {
          const rnd = seededRand(6000 + idx * 41);
          const area = w * d;
          const cnt = Math.max(2, Math.min(5, Math.round(area / 24)));
          for (let i = 0; i < cnt; i += 1) {
            const tx = cx + (rnd() - 0.5) * Math.max(1.2, w * 0.70);
            const tz = cz + (rnd() - 0.5) * Math.max(1.2, d * 0.70);
            if (i % 2 === 0) addPalmTree(tx, tz, 0.92 + rnd() * 0.38);
            else addFicusTree(tx, tz, 0.90 + rnd() * 0.42);
          }
        }
      });

      // 6) 골드마크시티 대단지 외곽 40층급 초고층 루비·사파이어 스카이라인 림!
      const ww = TILE_W * 3 * S;
      const wh = TILE_H * 2 * S;
      const rimRnd = seededRand(13600);
      let rimIdx = 0;
      for (let x = 5; x <= ww - 5; x += 13.5) {
        const zTop = (rimIdx % 2 === 0) ? "sapphire" : "ruby";
        const zBot = (rimIdx % 2 === 0) ? "ruby" : "sapphire";
        addGoldmarkTower(x, -4.8, 7.6, 5.8, 13.5 + rimRnd() * 4.5, zTop, zTop === "sapphire" ? `GOLDMARK S${(rimIdx % 4) + 1}` : `GOLDMARK R${(rimIdx % 4) + 1}`);
        addGoldmarkTower(x, wh + 4.8, 7.6, 5.8, 12.5 + rimRnd() * 4.0, zBot, zBot === "sapphire" ? `GOLDMARK S${(rimIdx % 4) + 1}` : `GOLDMARK R${(rimIdx % 4) + 1}`);
        addPalmTree(x + 6.5, -1.6, 1.15);
        addPalmTree(x + 6.5, wh + 1.6, 1.15);
        rimIdx += 1;
      }
      for (let z = 7; z <= wh - 7; z += 14.5) {
        const zSide = (rimIdx % 2 === 0) ? "sapphire" : "ruby";
        addGoldmarkTower(-4.8, z, 5.8, 7.6, 13.0 + rimRnd() * 4.5, zSide, zSide === "sapphire" ? `GOLDMARK S${(rimIdx % 4) + 1}` : `GOLDMARK R${(rimIdx % 4) + 1}`);
        addGoldmarkTower(ww + 4.8, z, 5.8, 7.6, 13.0 + rimRnd() * 4.5, zSide === "sapphire" ? "ruby" : "sapphire", zSide === "sapphire" ? `GOLDMARK R${(rimIdx % 4) + 1}` : `GOLDMARK S${(rimIdx % 4) + 1}`);
        addFicusTree(-1.8, z + 6.8, 1.15);
        addFicusTree(ww + 1.8, z + 6.8, 1.15);
        rimIdx += 1;
      }

      return group;
    }

    // ===== 🚇 Stage 1-2: 하노이 호뚱머우 대로 (Hồ Tùng Mậu) & 메트로 3호선 고가철도 3D 빌더! =====
    buildHoTungMauProps(colliders) {
      const group = new THREE.Group();
      this.metroTrains = [];

      const makeHanoiShopTex = (signTxt, bgHex, accentHex) => {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 192;
        const ctx = c.getContext("2d");
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, 256, 192);
        // 2~3층 발코니 창문
        for (let row = 0; row < 2; row += 1) {
          for (let col = 0; col < 3; col += 1) {
            ctx.fillStyle = (row + col) % 2 === 0 ? "#fef08a" : "#bae6fd";
            ctx.fillRect(16 + col * 80, 14 + row * 42, 56, 30);
            ctx.strokeStyle = "#334155";
            ctx.lineWidth = 3;
            ctx.strokeRect(16 + col * 80, 14 + row * 42, 56, 30);
          }
        }
        // 베트남 로컬 간판 띠!
        ctx.fillStyle = accentHex;
        ctx.fillRect(0, 102, 256, 30);
        ctx.fillStyle = "#fef08a";
        ctx.font = "900 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(signTxt, 128, 118);
        // 1층 밝은 상점 오픈 셔터
        const g = ctx.createLinearGradient(0, 136, 0, 192);
        g.addColorStop(0, "#fffbeb");
        g.addColorStop(1, "#f59e0b");
        ctx.fillStyle = g;
        ctx.fillRect(14, 138, 228, 50);
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 4;
        ctx.strokeRect(14, 138, 228, 50);
        return new THREE.CanvasTexture(c);
      };

      const shopMats = [
        new THREE.MeshLambertMaterial({ map: makeHanoiShopTex("PHỞ HÀ NỘI · 136", "#e7dfd3", "#b91c1c") }),
        new THREE.MeshLambertMaterial({ map: makeHanoiShopTex("BÁNH MÌ & CÀ PHÊ", "#dce5ed", "#0369a1") }),
        new THREE.MeshLambertMaterial({ map: makeHanoiShopTex("HỒ TÙNG MẬU MART", "#eae4d7", "#15803d") }),
      ];
      const concreteMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
      const pierMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
      const metroGreenMat = new THREE.MeshLambertMaterial({ color: 0x10b981 });
      const metroWhiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
      const metroWinMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const greenGlowMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const umbrellaRedMat = new THREE.MeshLambertMaterial({ color: 0xe11d48 });
      const umbrellaBlueMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4f35 });
      const treeDarkMat = new THREE.MeshLambertMaterial({ color: 0x166534 });
      const treeLightMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
      const barrierMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
      const roofMat = new THREE.MeshLambertMaterial({ color: 0x475569 });

      const ww = TILE_W * 3 * S;
      const wh = TILE_H * 2 * S;

      // 1) 🚇 하노이 메트로 3호선 (Nhổn - Ga Hà Nội) 고가 철도 & 실시간 주행 전동차!!
      const addMetroViaduct = (vz, dirSign) => {
        const vg = new THREE.Group();
        const deckY = 7.4;

        // 콘크리트 고가 교량 상판 + 양옆 가드레일
        const deck = new THREE.Mesh(new THREE.BoxGeometry(ww + 16, 0.85, 3.1), concreteMat);
        deck.position.set(ww * 0.5, deckY, vz);
        vg.add(deck);

        const railGeo = new THREE.BoxGeometry(ww + 16, 0.55, 0.18);
        const railF = new THREE.Mesh(railGeo, metroGreenMat);
        railF.position.set(ww * 0.5, deckY + 0.65, vz + 1.48);
        const railB = new THREE.Mesh(railGeo, metroGreenMat);
        railB.position.set(ww * 0.5, deckY + 0.65, vz - 1.48);
        vg.add(railF, railB);

        // T자형 고가 교각 기둥들
        const pierGeo = new THREE.BoxGeometry(1.15, deckY, 1.35);
        const capGeo = new THREE.BoxGeometry(1.8, 0.65, 3.3);
        for (let px = 4; px <= ww - 2; px += 12.5) {
          const pier = new THREE.Mesh(pierGeo, pierMat);
          pier.position.set(px, deckY * 0.5, vz);
          const cap = new THREE.Mesh(capGeo, concreteMat);
          cap.position.set(px, deckY - 0.5, vz);
          vg.add(pier, cap);
        }

        // 메트로 3호선 에메랄드그린-화이트 3량 편성 전동차 (실시간으로 고가 위로 지나감!)
        const train = new THREE.Group();
        for (let car = -1; car <= 1; car += 1) {
          const cx = car * 5.6;
          const body = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.85, 2.05), metroWhiteMat);
          body.position.set(cx, deckY + 1.45, vz);
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.14, 0.42, 2.09), metroGreenMat);
          stripe.position.set(cx, deckY + 0.85, vz);
          const win = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.58, 2.11), metroWinMat);
          win.position.set(cx, deckY + 1.62, vz);
          train.add(body, stripe, win);
        }
        vg.add(train);
        this.metroTrains.push({ mesh: train, dir: dirSign, span: ww + 24, x: dirSign > 0 ? -8 : ww + 8 });

        group.add(vg);
      };
      addMetroViaduct(10.5, 1);
      addMetroViaduct(wh - 10.5, -1);

      // 2) 하노이 튜브하우스 / 상가 건물 (cabin 콜라이더)
      let shopIdx = 0;
      const addHanoiShophouse = (cx, cz, w, d) => {
        const sg = new THREE.Group();
        sg.position.set(cx, 0, cz);
        const bw = Math.max(4.4, w * 0.80);
        const bd = Math.max(4.0, d * 0.78);
        const bh = 4.6 + (shopIdx % 3) * 0.9;
        const m = shopMats[shopIdx % shopMats.length];
        shopIdx += 1;

        const box = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m);
        box.position.y = bh * 0.5;
        sg.add(box);
        const rf = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.25, 0.28, bd + 0.25), roofMat);
        rf.position.y = bh + 0.14;
        sg.add(rf);
        group.add(sg);
      };

      // 3) 신호등 + 길거리 카페 파라솔 (crate 콜라이더)
      const addStreetCornerProp = (cx, cz, idx) => {
        const cg = new THREE.Group();
        cg.position.set(cx, 0, cz);

        // 신호등 & 가로등 기둥
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.2, 6), darkSteelMat);
        pole.position.set(-0.9, 2.1, 0);
        cg.add(pole);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.05, 0.35), darkSteelMat);
        head.position.set(-0.9, 3.7, 0);
        cg.add(head);
        const light = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), idx % 2 === 0 ? greenGlowMat : redGlowMat);
        light.position.set(-0.9, idx % 2 === 0 ? 3.45 : 3.95, 0.2);
        cg.add(light);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), lampGlowMat);
        lamp.position.set(-0.9, 4.35, 0);
        cg.add(lamp);

        // 하노이 길거리 카페 파라솔!
        const umPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 6), concreteMat);
        umPole.position.set(0.95, 1.05, 0.3);
        const umTop = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.65, 7), idx % 2 === 0 ? umbrellaRedMat : umbrellaBlueMat);
        umTop.position.set(0.95, 2.2, 0.3);
        cg.add(umPole, umTop);
        group.add(cg);
      };

      // 4) 하노이 가로수
      const tTrunkGeo = new THREE.CylinderGeometry(0.22, 0.3, 1.8, 6);
      const tTop1Geo = new THREE.DodecahedronGeometry(1.45, 1);
      const tTop2Geo = new THREE.DodecahedronGeometry(1.0, 1);
      const addRoadTree = (x, z, sc) => {
        const tg = new THREE.Group();
        tg.position.set(x, 0, z);
        tg.scale.setScalar(sc);
        const tr = new THREE.Mesh(tTrunkGeo, trunkMat);
        tr.position.y = 0.9;
        const c1 = new THREE.Mesh(tTop1Geo, treeDarkMat);
        c1.position.y = 2.55;
        const c2 = new THREE.Mesh(tTop2Geo, treeLightMat);
        c2.position.set(0.35, 3.1, 0.2);
        tg.add(tr, c1, c2);
        group.add(tg);
      };

      colliders.forEach((c, idx) => {
        const cx = (c.x + c.w * 0.5) * S;
        const cz = (c.y + c.h * 0.5) * S;
        const w = c.w * S;
        const d = c.h * S;

        if (c.name === "cabin") {
          addHanoiShophouse(cx, cz, w, d);
        } else if (c.name.includes("fence")) {
          const horiz = w >= d;
          const bar = new THREE.Mesh(
            horiz ? new THREE.BoxGeometry(w * 0.92, 0.65, 0.55) : new THREE.BoxGeometry(0.55, 0.65, d * 0.92),
            darkSteelMat,
          );
          bar.position.set(cx, 0.32, cz);
          const strip = new THREE.Mesh(
            horiz ? new THREE.BoxGeometry(w * 0.88, 0.18, 0.62) : new THREE.BoxGeometry(0.62, 0.18, d * 0.88),
            barrierMat,
          );
          strip.position.set(cx, 0.52, cz);
          group.add(bar, strip);
        } else if (c.name.includes("crate")) {
          addStreetCornerProp(cx, cz, idx);
        } else if (c.name.includes("pine")) {
          const rnd = seededRand(8100 + idx * 31);
          const cnt = Math.max(2, Math.min(4, Math.round((w * d) / 26)));
          for (let i = 0; i < cnt; i += 1) {
            addRoadTree(
              cx + (rnd() - 0.5) * Math.max(1.2, w * 0.68),
              cz + (rnd() - 0.5) * Math.max(1.2, d * 0.68),
              0.9 + rnd() * 0.4,
            );
          }
        }
      });

      // 외곽 호뚱머우 상가 & 아파트 스카이라인
      for (let x = 5; x <= ww - 5; x += 12) {
        addHanoiShophouse(x, -4.2, 6.8, 5.2);
        addHanoiShophouse(x, wh + 4.2, 6.8, 5.2);
      }
      for (let z = 6; z <= wh - 6; z += 12) {
        addHanoiShophouse(-4.2, z, 5.2, 6.8);
        addHanoiShophouse(ww + 4.2, z, 5.2, 6.8);
      }

      return group;
    }

    // ===== 🧭 3D 탐험 미션 점령 비콘(3개) + 3D 다음 지역 이동 포탈 게이트! =====
    buildMissionVisuals() {
      this.missionBeaconPool = [];
      const outerRingGeo = new THREE.RingGeometry(3.25, 3.68, 36);
      outerRingGeo.rotateX(-Math.PI / 2);
      const fillDiscGeo = new THREE.CircleGeometry(3.45, 36);
      fillDiscGeo.rotateX(-Math.PI / 2);
      const beamGeo = new THREE.CylinderGeometry(0.45, 1.35, 15, 14, 1, true);
      const crystalGeo = new THREE.OctahedronGeometry(0.85, 0);

      for (let i = 0; i < 4; i += 1) {
        const g = new THREE.Group();
        g.visible = false;

        const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
        const ring = new THREE.Mesh(outerRingGeo, ringMat);
        ring.position.y = 0.09;
        g.add(ring);

        const fillMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
        const fill = new THREE.Mesh(fillDiscGeo, fillMat);
        fill.position.y = 0.08;
        fill.scale.set(0.05, 0.05, 1);
        g.add(fill);

        const beamMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.y = 7.5;
        g.add(beam);

        const cryMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const crystal = new THREE.Mesh(crystalGeo, cryMat);
        crystal.position.y = 2.6;
        g.add(crystal);

        this.scene.add(g);
        this.missionBeaconPool.push({ group: g, ring, ringMat, fill, fillMat, beam, beamMat, crystal });
      }

      // 🚪 보스 격파 후 열리는 3D 다음 지역 탈출/이동 포탈 게이트!
      this.portalGroup = new THREE.Group();
      this.portalGroup.visible = false;

      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.24, 10, 32),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      );
      torus.position.y = 2.75;
      this.portalGroup.add(torus);
      this.portalTorus = torus;

      const innerCore = new THREE.Mesh(
        new THREE.CircleGeometry(2.15, 28),
        new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.52, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      innerCore.position.y = 2.75;
      this.portalGroup.add(innerCore);
      this.portalCore = innerCore;

      const pRing = new THREE.Mesh(
        new THREE.RingGeometry(3.1, 3.65, 36).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }),
      );
      pRing.position.y = 0.1;
      this.portalGroup.add(pRing);

      const pFill = new THREE.Mesh(
        new THREE.CircleGeometry(3.25, 36).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }),
      );
      pFill.position.y = 0.09;
      this.portalGroup.add(pFill);
      this.portalFill = pFill;

      const pBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 2.2, 18, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      pBeam.position.y = 9.0;
      this.portalGroup.add(pBeam);

      this.scene.add(this.portalGroup);

      // 🪂 V13 공중 보급상자 3D 황금 빛기둥 & 보급 큐브!
      this.supplyDropGroup = new THREE.Group();
      this.supplyDropGroup.visible = false;
      const sdRingGeo = new THREE.RingGeometry(2.6, 3.2, 28);
      sdRingGeo.rotateX(-Math.PI / 2);
      const sdRing = new THREE.Mesh(sdRingGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
      sdRing.position.y = 0.08;
      this.supplyDropGroup.add(sdRing);
      const sdBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.72, 16, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
      );
      sdBeam.position.y = 8;
      this.supplyDropGroup.add(sdBeam);
      this.supplyDropBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 1.5, 1.75),
        new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45 }),
      );
      this.supplyDropBox.position.y = 1.25;
      this.supplyDropGroup.add(this.supplyDropBox);
      this.scene.add(this.supplyDropGroup);
    }

    buildHeroRig() {
      this.heroGroup = new THREE.Group();
      this.scene.add(this.heroGroup);

      // 지면 그림자
      const shGeo = new THREE.PlaneGeometry(2.8, 2.8);
      shGeo.rotateX(-Math.PI / 2);
      const shMat = new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false });
      this.heroShadow = new THREE.Mesh(shGeo, shMat);
      this.heroShadow.position.y = 0.04;
      this.heroGroup.add(this.heroShadow);

      // 발밑 황금 영웅 오라 링
      const ringGeo = new THREE.RingGeometry(1.15, 1.48, 28);
      ringGeo.rotateX(-Math.PI / 2);
      this.heroRingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
      this.heroRing = new THREE.Mesh(ringGeo, this.heroRingMat);
      this.heroRing.position.y = 0.06;
      this.heroGroup.add(this.heroRing);

      // 지면 조준 화살표 (현재 공격 방향 표시!)
      const arrShape = new THREE.Shape();
      arrShape.moveTo(0, 0.72);
      arrShape.lineTo(0.46, -0.25);
      arrShape.lineTo(0, -0.02);
      arrShape.lineTo(-0.46, -0.25);
      arrShape.closePath();
      const arrGeo = new THREE.ShapeGeometry(arrShape);
      arrGeo.rotateX(-Math.PI / 2);
      this.aimArrowMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
      this.aimArrow = new THREE.Mesh(arrGeo, this.aimArrowMat);
      this.aimArrow.position.y = 0.08;
      this.scene.add(this.aimArrow);

      // 오리지널 꼬룡이 마스터 PNG 3D 스프라이트 (고대비 외곽 실루엣 + 앞/뒤/측면 4방향 자동 전환!)
      const initHeroId = this.initialHeroId || "kkoryong";
      const initHeroTex = this.spriteTextures[`hero_back_${initHeroId}`]
        || this.spriteTextures[`hero_${initHeroId}`]
        || this.spriteTextures.hero_back_kkoryong
        || this.spriteTextures.hero_kkoryong
        || this.spriteTextures.duck
        || null;
      this.heroOutlineMat = new THREE.SpriteMaterial({
        map: initHeroTex,
        color: 0x090d16,
        transparent: true,
        opacity: 0.88,
        alphaTest: 0.06,
        depthWrite: false,
      });
      this.heroOutlineSprite = new THREE.Sprite(this.heroOutlineMat);
      this.heroOutlineSprite.center.set(0.5, 0.06);
      this.heroOutlineSprite.scale.set(3.25, 3.62, 1);
      this.heroOutlineSprite.position.y = 0.09;
      this.heroOutlineSprite.renderOrder = 9;
      this.heroOutlineSprite.visible = isTexReady(initHeroTex);
      this.heroGroup.add(this.heroOutlineSprite);

      this.heroSpriteMat = new THREE.SpriteMaterial({
        map: initHeroTex,
        transparent: true,
        alphaTest: 0.06,
      });
      this.heroSprite = new THREE.Sprite(this.heroSpriteMat);
      this.heroSprite.center.set(0.5, 0.06);
      this.heroSprite.scale.set(2.9, 3.25, 1);
      this.heroSprite.position.y = 0.1;
      this.heroSprite.visible = isTexReady(initHeroTex);
      this.heroGroup.add(this.heroSprite);
      this.currentHeroTexKey = `hero_back_${initHeroId}`;

      // 🌟 레벨 외형 진화 3D 파츠 (Tier 2~5: 외곽 룬 링 / 빛날개 / 황금 왕관 / 공전 에너지 보주 / 초신성 후광!)
      const outerGeo = new THREE.RingGeometry(1.75, 2.02, 24);
      outerGeo.rotateX(-Math.PI / 2);
      this.heroEvoRingMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
      this.heroEvoRing = new THREE.Mesh(outerGeo, this.heroEvoRingMat);
      this.heroEvoRing.position.y = 0.05;
      this.heroEvoRing.visible = false;
      this.heroGroup.add(this.heroEvoRing);

      // 3D 황금 왕관 (Tier 3+)
      this.heroCrownGroup = new THREE.Group();
      const crownBaseMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const crownGemMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const cBand = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.09, 6, 16), crownBaseMat);
      cBand.rotation.x = Math.PI * 0.5;
      this.heroCrownGroup.add(cBand);
      for (let k = 0; k < 5; k += 1) {
        const a = (Math.PI * 2 * k) / 5;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), crownBaseMat);
        spike.position.set(Math.cos(a) * 0.42, 0.22, Math.sin(a) * 0.42);
        this.heroCrownGroup.add(spike);
      }
      this.heroCrownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crownGemMat);
      this.heroCrownGem.position.set(0, 0.46, 0);
      this.heroCrownGroup.add(this.heroCrownGem);
      this.heroCrownGroup.visible = false;
      this.heroGroup.add(this.heroCrownGroup);

      // 빛나는 3D 에너지 날개 좌/우 (Tier 3+)
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.lineTo(1.55, 0.95);
      wingShape.lineTo(1.15, 0.15);
      wingShape.lineTo(1.42, -0.35);
      wingShape.lineTo(0.25, -0.45);
      wingShape.closePath();
      const wingGeo = new THREE.ShapeGeometry(wingShape);
      this.heroWingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      this.heroWingR = new THREE.Mesh(wingGeo, this.heroWingMat);
      this.heroWingL = new THREE.Mesh(wingGeo, this.heroWingMat);
      this.heroWingL.scale.x = -1;
      this.heroWingR.renderOrder = 1;
      this.heroWingL.renderOrder = 1;
      this.heroWingGroup = new THREE.Group();
      this.heroWingGroup.add(this.heroWingL, this.heroWingR);
      this.heroWingGroup.visible = false;
      this.heroGroup.add(this.heroWingGroup);

      // 초신성 신화 후광 (Tier 5: Lv.70+ — 영웅 뒤편 은은한 골드 아우라로 원형 보존!)
      this.heroHaloMat = new THREE.SpriteMaterial({ map: this.sparkTex, color: 0xfacc15, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false });
      this.heroHalo = new THREE.Sprite(this.heroHaloMat);
      this.heroHalo.scale.set(5.4, 5.4, 1);
      this.heroHalo.renderOrder = 0;
      this.heroHalo.visible = false;
      this.heroGroup.add(this.heroHalo);
      if (this.heroSprite) this.heroSprite.renderOrder = 10;

      // 🌟 가로화면·난전 시인성 극대화용 고대비 아군 스포트라이트 링!
      const spotGeo = new THREE.RingGeometry(1.18, 1.52, 28);
      spotGeo.rotateX(-Math.PI / 2);
      this.heroSpotMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false });
      this.heroSpotRing = new THREE.Mesh(spotGeo, this.heroSpotMat);
      this.heroSpotRing.position.y = 0.085;
      this.heroGroup.add(this.heroSpotRing);

      // 공전 원소 보주 5개 (Tier 2+)
      this.heroEvoOrbs = [];
      const orbGeo = new THREE.SphereGeometry(0.22, 8, 8);
      for (let i = 0; i < 5; i += 1) {
        const om = new THREE.MeshBasicMaterial({ color: 0xfde047 });
        const orb = new THREE.Mesh(orbGeo, om);
        orb.visible = false;
        this.heroGroup.add(orb);
        this.heroEvoOrbs.push({ mesh: orb, mat: om });
      }
    }

    buildDynamicPools() {
      // 1) 적 3D 스프라이트 + 그림자 + 고대비 외곽선 + 타입별 3D 실루엣 마커 + 보스 왕관/이중링 + HP바 풀 (최대 68마리)
      this.enemyPool = [];
      const eRingGeo = new THREE.RingGeometry(0.95, 1.24, 20);
      eRingGeo.rotateX(-Math.PI / 2);
      const eOuterRingGeo = new THREE.RingGeometry(1.36, 1.56, 28);
      eOuterRingGeo.rotateX(-Math.PI / 2);
      const eShGeo = new THREE.PlaneGeometry(2.3, 2.3);
      eShGeo.rotateX(-Math.PI / 2);
      const hpBgGeo = new THREE.PlaneGeometry(1.75, 0.22);
      const hpFgGeo = new THREE.PlaneGeometry(1.68, 0.15);

      // 적 타입별 실루엣 공유 지오메트리 (GPU 드로우콜·메모리 최소화!)
      const dashWingShape = new THREE.Shape();
      dashWingShape.moveTo(0, 0.42);
      dashWingShape.lineTo(0.46, -0.22);
      dashWingShape.lineTo(0, -0.02);
      dashWingShape.lineTo(-0.46, -0.22);
      dashWingShape.closePath();
      const dashChevronGeo = new THREE.ShapeGeometry(dashWingShape);
      const sniperEarGeo = new THREE.ConeGeometry(0.14, 0.62, 5);
      const sniperReticleGeo = new THREE.TorusGeometry(0.32, 0.055, 6, 16);
      const shieldDiamondGeo = new THREE.OctahedronGeometry(0.32, 0);
      const bossHornGeo = new THREE.ConeGeometry(0.24, 0.82, 5);
      const bossBandGeo = new THREE.TorusGeometry(0.68, 0.12, 6, 18);

      for (let i = 0; i < 68; i += 1) {
        const g = new THREE.Group();
        g.visible = false;

        const sh = new THREE.Mesh(eShGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
        sh.position.y = 0.03;
        g.add(sh);

        const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
        const ring = new THREE.Mesh(eRingGeo, ringMat);
        ring.position.y = 0.05;
        g.add(ring);

        const bossOuterRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
        const bossOuterRing = new THREE.Mesh(eOuterRingGeo, bossOuterRingMat);
        bossOuterRing.position.y = 0.055;
        bossOuterRing.visible = false;
        g.add(bossOuterRing);

        // 고대비 다크 아웃라인 백스프라이트 (배경과 즉시 분리!)
        const outlineMat = new THREE.SpriteMaterial({
          map: this.spriteTextures.duck,
          color: 0x090d16,
          transparent: true,
          opacity: 0.86,
          alphaTest: 0.06,
          depthWrite: false,
        });
        const outlineSp = new THREE.Sprite(outlineMat);
        outlineSp.center.set(0.5, 0.05);
        outlineSp.position.y = 0.07;
        outlineSp.renderOrder = 7;
        g.add(outlineSp);

        const spMat = new THREE.SpriteMaterial({ map: this.spriteTextures.duck, transparent: true, alphaTest: 0.06 });
        const sp = new THREE.Sprite(spMat);
        sp.center.set(0.5, 0.05);
        sp.position.y = 0.08;
        sp.renderOrder = 8;
        g.add(sp);

        // 적 타입별 실루엣 마커 그룹 (dash=돌진 화살표 / sniper=토끼귀+조준링 / elite=보라방패 / gold=별 / boss=대형 왕관+뿔!)
        const markerGroup = new THREE.Group();
        markerGroup.visible = false;

        const dashMarker = new THREE.Mesh(dashChevronGeo, new THREE.MeshBasicMaterial({ color: 0xff5722, side: THREE.DoubleSide }));
        dashMarker.visible = false;
        markerGroup.add(dashMarker);

        const sniperMarker = new THREE.Group();
        const sEarMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const sEarL = new THREE.Mesh(sniperEarGeo, sEarMat);
        sEarL.position.set(-0.22, 0.25, 0);
        sEarL.rotation.z = 0.22;
        const sEarR = new THREE.Mesh(sniperEarGeo, sEarMat);
        sEarR.position.set(0.22, 0.25, 0);
        sEarR.rotation.z = -0.22;
        const sRet = new THREE.Mesh(sniperReticleGeo, new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
        sRet.position.set(0, 0.12, 0);
        sniperMarker.add(sEarL, sEarR, sRet);
        sniperMarker.visible = false;
        markerGroup.add(sniperMarker);

        const eliteMarkerMat = new THREE.MeshBasicMaterial({ color: 0xc026d3 });
        const eliteMarker = new THREE.Mesh(shieldDiamondGeo, eliteMarkerMat);
        eliteMarker.visible = false;
        markerGroup.add(eliteMarker);

        const bossCrown = new THREE.Group();
        const bcGoldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        const bcHornMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        const bcBand = new THREE.Mesh(bossBandGeo, bcGoldMat);
        bcBand.rotation.x = Math.PI * 0.5;
        const bcHornL = new THREE.Mesh(bossHornGeo, bcHornMat);
        bcHornL.position.set(-0.62, 0.34, 0);
        bcHornL.rotation.z = 0.42;
        const bcHornR = new THREE.Mesh(bossHornGeo, bcHornMat);
        bcHornR.position.set(0.62, 0.34, 0);
        bcHornR.rotation.z = -0.42;
        const bcGem = new THREE.Mesh(shieldDiamondGeo, new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        bcGem.position.set(0, 0.36, 0);
        bossCrown.add(bcBand, bcHornL, bcHornR, bcGem);
        bossCrown.visible = false;
        markerGroup.add(bossCrown);

        g.add(markerGroup);

        const hpGroup = new THREE.Group();
        const hpBg = new THREE.Mesh(hpBgGeo, new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
        const hpFgMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
        const hpFg = new THREE.Mesh(hpFgGeo, hpFgMat);
        hpFg.position.z = 0.02;
        hpGroup.add(hpBg, hpFg);
        hpGroup.visible = false;
        g.add(hpGroup);

        this.scene.add(g);
        this.enemyPool.push({
          group: g,
          sh,
          ring,
          ringMat,
          bossOuterRing,
          bossOuterRingMat,
          outlineSp,
          outlineMat,
          sp,
          spMat,
          markerGroup,
          dashMarker,
          sniperMarker,
          eliteMarker,
          eliteMarkerMat,
          bossCrown,
          hpGroup,
          hpFg,
          hpFgMat,
        });
      }

      // 2) 🐉 4형제 합동 궁극기 동료 3마리 풀
      this.ultMatePool = [];
      const uRingGeo = new THREE.RingGeometry(1.12, 1.38, 22);
      uRingGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 3; i += 1) {
        const g = new THREE.Group();
        g.visible = false;
        const ring = new THREE.Mesh(uRingGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }));
        ring.position.y = 0.08;
        g.add(ring);
        const mateInitTex = this.spriteTextures.hero_gwiryeong
          || this.spriteTextures[`hero_${this.initialHeroId}`]
          || this.spriteTextures.duck
          || null;
        const spMat = new THREE.SpriteMaterial({ map: mateInitTex, transparent: true, alphaTest: 0.06 });
        const sp = new THREE.Sprite(spMat);
        sp.center.set(0.5, 0.06);
        sp.scale.set(2.35, 2.65, 1);
        sp.position.y = 0.35;
        g.add(sp);
        this.scene.add(g);
        this.ultMatePool.push({ group: g, sp, spMat });
      }

      // 3) 파괴 가능한 보급 상자 3D 큐브 풀 (16개)
      this.cratePool = [];
      const crGeo = new THREE.BoxGeometry(1.65, 1.65, 1.65);
      const crMat = new THREE.MeshLambertMaterial({ map: makeCrateTexture() });
      for (let i = 0; i < 16; i += 1) {
        const m = new THREE.Mesh(crGeo, crMat);
        m.visible = false;
        this.scene.add(m);
        this.cratePool.push(m);
      }

      // 4) 보석 / 메드킷 / 자석 / 황금 보물상자 3D 픽업 풀 (100개)
      this.gemPool = [];
      const octGeo = new THREE.OctahedronGeometry(0.42, 0);
      const chestGeo = new THREE.BoxGeometry(1.15, 0.85, 0.9);
      for (let i = 0; i < 100; i += 1) {
        const mat = new THREE.MeshLambertMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45 });
        const m = new THREE.Mesh(octGeo, mat);
        m.visible = false;
        this.scene.add(m);
        this.gemPool.push({ mesh: m, mat, octGeo, chestGeo });
      }

      // 5) 투사체 (아군 총알 + 적 눈덩이 + 회전 오브) 풀 (130개)
      this.bulletPool = [];
      const bGeo = new THREE.SphereGeometry(0.45, 10, 8);
      for (let i = 0; i < 130; i += 1) {
        const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const m = new THREE.Mesh(bGeo, mat);
        m.visible = false;
        this.scene.add(m);
        this.bulletPool.push({ mesh: m, mat });
      }

      // 6) 볼류메트릭 3D 화염 방사기 구름 풀 (28개)
      this.flamePool = [];
      for (let i = 0; i < 28; i += 1) {
        const mat = new THREE.SpriteMaterial({
          map: this.flameGreenTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(mat);
        sp.visible = false;
        this.scene.add(sp);
        this.flamePool.push({ sp, mat });
      }

      // 7) 파티클 / 스파크 풀 (180개)
      this.partPool = [];
      for (let i = 0; i < 180; i += 1) {
        const mat = new THREE.SpriteMaterial({
          map: this.sparkTex,
          color: 0xffffff,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(mat);
        sp.visible = false;
        this.scene.add(sp);
        this.partPool.push({ sp, mat });
      }

      // 8) 눈밭 발자국 풀 (36개)
      this.footPool = [];
      const fGeo = new THREE.CircleGeometry(0.24, 10);
      fGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 36; i += 1) {
        const mat = new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.35, depthWrite: false });
        const m = new THREE.Mesh(fGeo, mat);
        m.position.y = 0.025;
        m.visible = false;
        this.scene.add(m);
        this.footPool.push({ mesh: m, mat });
      }

      // 9) 보스 충격파 경고 원 / 돌진 텔레그래프 라인 풀 (18개)
      this.teleRingPool = [];
      const tRingGeo = new THREE.RingGeometry(0.84, 1.0, 32);
      tRingGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 12; i += 1) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
        const m = new THREE.Mesh(tRingGeo, mat);
        m.position.y = 0.07;
        m.visible = false;
        this.scene.add(m);
        this.teleRingPool.push({ mesh: m, mat });
      }

      this.teleLinePool = [];
      const lGeo = new THREE.PlaneGeometry(1, 0.38);
      lGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 12; i += 1) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
        const m = new THREE.Mesh(lGeo, mat);
        m.position.y = 0.08;
        m.visible = false;
        this.scene.add(m);
        this.teleLinePool.push({ mesh: m, mat });
      }

      // 10) 연쇄 번개 아크 라인 풀 (12개)
      this.arcPool = [];
      for (let i = 0; i < 12; i += 1) {
        const pts = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
        const line = new THREE.Line(geo, mat);
        line.visible = false;
        this.scene.add(line);
        this.arcPool.push({ line, geo, mat });
      }

      // 11) 🪐 전용 회전 무기(Orbit Weapon) 3D 궤도 + 4날 빛나는 별빛 수호검/글로우/미니꼬룡이 + 잔상 꼬리 풀 (최대 10개)
      const trackGeo = new THREE.RingGeometry(0.955, 1.045, 56);
      trackGeo.rotateX(-Math.PI / 2);
      this.orbitTrackMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.30,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.orbitTrackRing = new THREE.Mesh(trackGeo, this.orbitTrackMat);
      this.orbitTrackRing.position.y = 0.24;
      this.orbitTrackRing.visible = false;
      this.scene.add(this.orbitTrackRing);

      this.orbitWeaponPool = [];
      const bladeBarGeo = new THREE.BoxGeometry(1.36, 0.14, 0.28);
      const bladeCoreGeo = new THREE.OctahedronGeometry(0.36, 0);
      const bladeRingGeo = new THREE.TorusGeometry(0.56, 0.065, 6, 20);
      bladeRingGeo.rotateX(Math.PI / 2);
      const orbSphereGeo = new THREE.SphereGeometry(0.42, 12, 10);
      const orbRingGeo = new THREE.TorusGeometry(0.64, 0.06, 6, 20);
      const trailGeo = new THREE.SphereGeometry(0.22, 8, 6);

      for (let i = 0; i < 10; i += 1) {
        const root = new THREE.Group();
        root.visible = false;

        const coreMat = new THREE.MeshBasicMaterial({ color: 0xff6b2b });
        const glowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
        const rimMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });

        // A) star_blade (기본) — 교차 4날 회전 수리검 + 다이아 코어 + 외곽 빛 링
        const bladeGroup = new THREE.Group();
        const b1 = new THREE.Mesh(bladeBarGeo, coreMat);
        const b2 = new THREE.Mesh(bladeBarGeo, coreMat);
        b2.rotation.y = Math.PI * 0.5;
        const core = new THREE.Mesh(bladeCoreGeo, glowMat);
        const ring = new THREE.Mesh(bladeRingGeo, rimMat);
        bladeGroup.add(b1, b2, core, ring);
        root.add(bladeGroup);

        // B) guardian_orb — 발광 에너지 구체 + 교차 토러스 링
        const orbGroup = new THREE.Group();
        orbGroup.visible = false;
        const oSphere = new THREE.Mesh(orbSphereGeo, coreMat);
        const oRing1 = new THREE.Mesh(orbRingGeo, glowMat);
        oRing1.rotation.x = Math.PI * 0.35;
        const oRing2 = new THREE.Mesh(orbRingGeo, rimMat);
        oRing2.rotation.y = Math.PI * 0.5;
        oRing2.rotation.x = -Math.PI * 0.35;
        orbGroup.add(oSphere, oRing1, oRing2);
        root.add(orbGroup);

        // C) mini_dragon — 미니 꼬룡이 수호 친구 스프라이트 + 오라 링
        const miniGroup = new THREE.Group();
        miniGroup.visible = false;
        const miniMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false });
        const miniSp = new THREE.Sprite(miniMat);
        miniSp.scale.set(1.25, 1.25, 1);
        const miniRing = new THREE.Mesh(bladeRingGeo, glowMat);
        miniRing.position.y = -0.35;
        miniGroup.add(miniSp, miniRing);
        root.add(miniGroup);

        this.scene.add(root);

        // 회전 방향 잔상 꼬리 2개
        const trail1Mat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.45, depthWrite: false });
        const trail2Mat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.24, depthWrite: false });
        const trail1 = new THREE.Mesh(trailGeo, trail1Mat);
        const trail2 = new THREE.Mesh(trailGeo, trail2Mat);
        trail1.visible = false;
        trail2.visible = false;
        this.scene.add(trail1, trail2);

        this.orbitWeaponPool.push({
          root,
          bladeGroup,
          orbGroup,
          miniGroup,
          miniMat,
          coreMat,
          glowMat,
          rimMat,
          trail1,
          trail2,
          trail1Mat,
          trail2Mat,
        });
      }

      // 12) 🐾 3D 펫(동료) 풀 — 통통·동글동글 3D 🐷돼지 · 🦇박쥐 · 🐝벌 모델 (Zero-GC 풀링, 최대 4마리!)
      this.petPool = [];
      const petRingGeo = new THREE.RingGeometry(0.68, 0.90, 24);
      petRingGeo.rotateX(-Math.PI / 2);
      const petShGeo = new THREE.CircleGeometry(0.66, 16);
      petShGeo.rotateX(-Math.PI / 2);

      // 공용 3D 펫 재질 & 지오메트리
      const pigBodyMat = new THREE.MeshLambertMaterial({ color: 0xf9a8d4 });
      const pigSnoutMat = new THREE.MeshLambertMaterial({ color: 0xfbcfe8 });
      const pigAccentMat = new THREE.MeshLambertMaterial({ color: 0xec4899 });
      const batBodyMat = new THREE.MeshLambertMaterial({ color: 0xa855f7 });
      const batWingMat = new THREE.MeshLambertMaterial({ color: 0x7e22ce, side: THREE.DoubleSide });
      const batEyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const beeBodyMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
      const beeStripeMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      const beeWingMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
      const darkEyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      const whiteGlintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

      const pigSphereGeo = new THREE.SphereGeometry(0.62, 12, 10);
      const pigSnoutGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.24, 10);
      pigSnoutGeo.rotateX(Math.PI / 2);
      const earConeGeo = new THREE.ConeGeometry(0.20, 0.34, 6);
      const eyeDotGeo = new THREE.SphereGeometry(0.085, 8, 6);
      const smallDotGeo = new THREE.SphereGeometry(0.045, 6, 6);
      const legGeo = new THREE.CylinderGeometry(0.10, 0.10, 0.28, 6);
      const batSphereGeo = new THREE.SphereGeometry(0.52, 12, 10);
      const batWingGeo = new THREE.PlaneGeometry(0.88, 0.44);
      const beeSphereGeo = new THREE.SphereGeometry(0.52, 12, 10);
      const beeStripeGeo = new THREE.TorusGeometry(0.49, 0.075, 6, 16);
      const beeWingGeo = new THREE.CircleGeometry(0.36, 10);

      for (let i = 0; i < 4; i += 1) {
        const g = new THREE.Group();
        g.visible = false;
        const shMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.32, depthWrite: false });
        const sh = new THREE.Mesh(petShGeo, shMat);
        sh.position.y = 0.03;
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
        const ring = new THREE.Mesh(petRingGeo, ringMat);
        ring.position.y = 0.055;
        g.add(sh, ring);

        const bodyWrap = new THREE.Group();
        g.add(bodyWrap);

        // A) 🐷 통통 핑크 아기 돼지
        const pigGrp = new THREE.Group();
        const pBody = new THREE.Mesh(pigSphereGeo, pigBodyMat);
        pBody.scale.set(1.12, 0.96, 1.18);
        const pSnout = new THREE.Mesh(pigSnoutGeo, pigSnoutMat);
        pSnout.position.set(0, -0.04, 0.68);
        const pNosL = new THREE.Mesh(smallDotGeo, pigAccentMat); pNosL.position.set(-0.08, -0.02, 0.80);
        const pNosR = new THREE.Mesh(smallDotGeo, pigAccentMat); pNosR.position.set(0.08, -0.02, 0.80);
        const pEarL = new THREE.Mesh(earConeGeo, pigAccentMat); pEarL.position.set(-0.42, 0.50, 0.14); pEarL.rotation.z = 0.42;
        const pEarR = new THREE.Mesh(earConeGeo, pigAccentMat); pEarR.position.set(0.42, 0.50, 0.14); pEarR.rotation.z = -0.42;
        const pEyeL = new THREE.Mesh(eyeDotGeo, darkEyeMat); pEyeL.position.set(-0.24, 0.18, 0.58);
        const pEyeR = new THREE.Mesh(eyeDotGeo, darkEyeMat); pEyeR.position.set(0.24, 0.18, 0.58);
        const pTail = new THREE.Mesh(smallDotGeo, pigAccentMat); pTail.position.set(0, 0.05, -0.74); pTail.scale.set(1.6, 1.6, 1.6);
        const pL1 = new THREE.Mesh(legGeo, pigAccentMat); pL1.position.set(-0.30, -0.56, 0.28);
        const pL2 = new THREE.Mesh(legGeo, pigAccentMat); pL2.position.set(0.30, -0.56, 0.28);
        const pL3 = new THREE.Mesh(legGeo, pigAccentMat); pL3.position.set(-0.30, -0.56, -0.28);
        const pL4 = new THREE.Mesh(legGeo, pigAccentMat); pL4.position.set(0.30, -0.56, -0.28);
        pigGrp.add(pBody, pSnout, pNosL, pNosR, pEarL, pEarR, pEyeL, pEyeR, pTail, pL1, pL2, pL3, pL4);
        bodyWrap.add(pigGrp);

        // B) 🦇 동글동글 안 무서운 귀여운 보라 아기 박쥐
        const batGrp = new THREE.Group();
        batGrp.visible = false;
        const bBody = new THREE.Mesh(batSphereGeo, batBodyMat);
        bBody.scale.set(1.06, 0.98, 1.0);
        const bEarL = new THREE.Mesh(earConeGeo, batBodyMat); bEarL.position.set(-0.30, 0.52, 0.05); bEarL.rotation.z = 0.28;
        const bEarR = new THREE.Mesh(earConeGeo, batBodyMat); bEarR.position.set(0.30, 0.52, 0.05); bEarR.rotation.z = -0.28;
        const bEyeL = new THREE.Mesh(eyeDotGeo, batEyeMat); bEyeL.position.set(-0.20, 0.10, 0.48); bEyeL.scale.setScalar(1.35);
        const bEyeR = new THREE.Mesh(eyeDotGeo, batEyeMat); bEyeR.position.set(0.20, 0.10, 0.48); bEyeR.scale.setScalar(1.35);
        const bPupL = new THREE.Mesh(smallDotGeo, darkEyeMat); bPupL.position.set(-0.20, 0.10, 0.57);
        const bPupR = new THREE.Mesh(smallDotGeo, darkEyeMat); bPupR.position.set(0.20, 0.10, 0.57);
        const bWingLPivot = new THREE.Group(); bWingLPivot.position.set(-0.44, 0.08, -0.05);
        const bWingL = new THREE.Mesh(batWingGeo, batWingMat); bWingL.position.set(-0.42, 0, 0);
        bWingLPivot.add(bWingL);
        const bWingRPivot = new THREE.Group(); bWingRPivot.position.set(0.44, 0.08, -0.05);
        const bWingR = new THREE.Mesh(batWingGeo, batWingMat); bWingR.position.set(0.42, 0, 0);
        bWingRPivot.add(bWingR);
        batGrp.add(bBody, bEarL, bEarR, bEyeL, bEyeR, bPupL, bPupR, bWingLPivot, bWingRPivot);
        bodyWrap.add(batGrp);

        // C) 🐝 통통 노랑-검정 아기 꿀벌
        const beeGrp = new THREE.Group();
        beeGrp.visible = false;
        const eBody = new THREE.Mesh(beeSphereGeo, beeBodyMat);
        eBody.scale.set(0.98, 0.94, 1.24);
        const eSt1 = new THREE.Mesh(beeStripeGeo, beeStripeMat); eSt1.position.z = 0.06; eSt1.scale.set(0.98, 0.94, 1);
        const eSt2 = new THREE.Mesh(beeStripeGeo, beeStripeMat); eSt2.position.z = -0.22; eSt2.scale.set(0.88, 0.84, 1);
        const eEyeL = new THREE.Mesh(eyeDotGeo, darkEyeMat); eEyeL.position.set(-0.22, 0.12, 0.56);
        const eEyeR = new THREE.Mesh(eyeDotGeo, darkEyeMat); eEyeR.position.set(0.22, 0.12, 0.56);
        const eGlL = new THREE.Mesh(smallDotGeo, whiteGlintMat); eGlL.position.set(-0.20, 0.16, 0.63); eGlL.scale.setScalar(0.6);
        const eGlR = new THREE.Mesh(smallDotGeo, whiteGlintMat); eGlR.position.set(0.24, 0.16, 0.63); eGlR.scale.setScalar(0.6);
        const eWingLPivot = new THREE.Group(); eWingLPivot.position.set(-0.26, 0.48, -0.05);
        const eWingL = new THREE.Mesh(beeWingGeo, beeWingMat); eWingL.position.set(-0.22, 0.18, 0); eWingL.rotation.x = -0.5;
        eWingLPivot.add(eWingL);
        const eWingRPivot = new THREE.Group(); eWingRPivot.position.set(0.26, 0.48, -0.05);
        const eWingR = new THREE.Mesh(beeWingGeo, beeWingMat); eWingR.position.set(0.22, 0.18, 0); eWingR.rotation.x = -0.5;
        eWingRPivot.add(eWingR);
        beeGrp.add(eBody, eSt1, eSt2, eEyeL, eEyeR, eGlL, eGlR, eWingLPivot, eWingRPivot);
        bodyWrap.add(beeGrp);

        this.scene.add(g);

        // 수집 펫 자석 빔 라인
        const bPts = [new THREE.Vector3(), new THREE.Vector3()];
        const bGeo = new THREE.BufferGeometry().setFromPoints(bPts);
        const bMat = new THREE.LineBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.72 });
        const beam = new THREE.Line(bGeo, bMat);
        beam.visible = false;
        this.scene.add(beam);

        this.petPool.push({
          g,
          bodyWrap,
          pigGrp,
          batGrp,
          beeGrp,
          bWingLPivot,
          bWingRPivot,
          eWingLPivot,
          eWingRPivot,
          ringMat,
          beam,
          bGeo,
          bMat,
        });
      }
    }

    buildSnowfall() {
      const count = 420;
      const positions = new Float32Array(count * 3);
      const rnd = seededRand(7777);
      for (let i = 0; i < count; i += 1) {
        positions[i * 3] = (rnd() - 0.5) * 44;
        positions[i * 3 + 1] = rnd() * 20;
        positions[i * 3 + 2] = (rnd() - 0.5) * 44;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        map: makeGlowDiscTexture("rgba(255,255,255,0.98)", "rgba(224,242,254,0.65)", "rgba(255,255,255,0)"),
        color: 0xffffff,
        size: 0.44,
        transparent: true,
        alphaTest: 0.04,
        opacity: 0.9,
        depthWrite: false,
      });
      this.snowPoints = new THREE.Points(geo, mat);
      this.scene.add(this.snowPoints);
    }

    projectToScreen(wx, wyGame, height3D = 2.6) {
      if (!this.ready) return null;
      const v = new THREE.Vector3(wx * S, height3D, wyGame * S);
      v.project(this.camera);
      if (v.z > 1) return null; // 카메라 뒤편
      return {
        x: (v.x * 0.5 + 0.5) * this.vw,
        y: (-v.y * 0.5 + 0.5) * this.vh,
      };
    }

    render(engine) {
      if (!this.ready) return;
      const now = performance.now() * 0.001;
      const hx = engine.px * S;
      const hz = engine.py * S;
      const yaw = engine.cameraYaw || 0; // 0 = 북쪽(-Z) 바라봄

      // 1) 카메라 컨트롤러 (SURV_CONFIG.camera: 부드러운 추적 · 회전 기본 OFF · 높은 3/4 각도 · 사방 최소 가시 반경 보장!)
      //    ★ A/B 비교용: SURV_CONFIG.camera.preset = "legacy" 로 바꾸면 즉시 기존 카메라로 롤백 가능!
      const nowMs = performance.now();
      const renderDt = Math.min(0.05, Math.max(0.004, (nowMs - (this._lastRenderMs || nowMs)) / 1000));
      this._lastRenderMs = nowMs;

      const camCfg = (CFG && CFG.camera) || {};
      const useLegacyCam = camCfg.preset === "legacy";
      const allowRot = useLegacyCam ? true : !!camCfg.allowRotation;
      const fixedYawRad = ((Number(camCfg.fixedYawDeg) || 0) * Math.PI) / 180;
      const effectiveYaw = allowRot ? yaw : fixedYawRad;

      const forwardX = -Math.sin(effectiveYaw);
      const forwardZ = -Math.cos(effectiveYaw);
      const isPortrait = this.vh > this.vw;
      const vpCfg = (CFG && CFG.viewport) || {};
      const isCompactLandscape = !isPortrait && this.vh <= (vpCfg.compactLandscapeMaxHeight || 520);
      const isVamp = engine.cameraMode !== "tps3d";
      const zoom = (engine.camZoom || 1.0) * (useLegacyCam ? 1.0 : (Number(camCfg.zoom) || 1.0));
      const hasBoss = engine.enemies.some((e) => e.isBoss && e.hp > 0);
      const bossPull = useLegacyCam ? 1.12 : (Number(camCfg.bossPull) || 1.10);
      const crowdPullMax = useLegacyCam ? 1.06 : (Number(camCfg.crowdPullMax) || 1.08);
      const crowdPull = hasBoss ? bossPull : engine.enemies.length >= 24 ? crowdPullMax : 1.0;
      const ultPull = engine.ultTimer > 0 ? 1.06 : 1.0;
      const punchZ = 1 - Math.min(0.09, engine.camPunchZoom || 0);
      const zMult = zoom * crowdPull * ultPull * punchZ;

      let baseDist, baseH, lookAhead, lookY, baseFov;
      if (isVamp && !useLegacyCam) {
        // 🎥 신규 높은 3/4 Overview 카메라 (회전 OFF · 부드러운 댐핑 · 사방 최소 가시 반경 보장!)
        const tiltDeg = Math.max(46, Math.min(86, Number(camCfg.tiltDeg) || 60));
        const tiltRad = (tiltDeg * Math.PI) / 180;
        baseFov = isPortrait
          ? (Number(camCfg.fovPortrait) || 50)
          : isCompactLandscape
            ? (Number(camCfg.fovLandscape) || 49)
            : (Number(camCfg.fov) || 46);
        const rawH = isPortrait
          ? (Number(camCfg.heightPortrait) || 35.5)
          : isCompactLandscape
            ? (Number(camCfg.heightLandscape) || 29.0)
            : (Number(camCfg.height) || 31.5);
        baseH = rawH * zMult;

        // ★ 사방 최소 가시 반경 보장: 기울임 때문에 뒤쪽(화면 하단) 적이 가려지지 않도록 높이 하한 자동 보호!
        const minVisM = Math.max(120, Number(camCfg.minVisibleRadiusPx) || 255) * S;
        const vFovRad = (baseFov * Math.PI) / 180;
        const theta = Math.PI * 0.5 - tiltRad; // 수직선 대비 카메라 시선 각도
        const botRayAng = Math.max(0.04, theta - vFovRad * 0.5);
        const backPerH = Math.max(0.18, (1 / Math.tan(tiltRad)) - Math.tan(botRayAng));
        const minHBack = minVisM / backPerH;
        const aspect = Math.max(0.45, this.vw / Math.max(1, this.vh));
        const sidePerH = Math.max(0.2, (Math.tan(vFovRad * 0.5) * aspect) / Math.sin(tiltRad));
        const minHSide = minVisM / sidePerH;
        baseH = Math.max(baseH, minHBack, minHSide);

        baseDist = baseH / Math.tan(tiltRad);
        lookAhead = 0.0;
        lookY = 0.0;
      } else if (isVamp) {
        // ⚔️ 레거시 카메라 (A/B 비교용 롤백 프리셋!)
        const lsDist = isCompactLandscape ? (vpCfg.vamp3dLandscapeDistMult || 0.88) : 1.0;
        const lsH = isCompactLandscape ? (vpCfg.vamp3dLandscapeHeightMult || 0.86) : 1.0;
        baseDist = (isPortrait ? 18.2 : 16.2) * zMult * lsDist;
        baseH = (isPortrait ? 30.2 : 26.8) * zMult * lsH;
        lookAhead = 0.0;
        lookY = 0.0;
        baseFov = isPortrait ? 48 : (isCompactLandscape ? (vpCfg.vamp3dLandscapeFov || 44) : 45);
      } else {
        // 🚶 로우앵글 몰입 백뷰 (~28°): 하늘·보름달·통나무집을 정면으로 보며 걸어가기!
        const lsDist = isCompactLandscape ? (vpCfg.tps3dLandscapeDistMult || 0.90) : 1.0;
        const lsH = isCompactLandscape ? (vpCfg.tps3dLandscapeHeightMult || 0.92) : 1.0;
        baseDist = (isPortrait ? 14.2 : 11.8) * zMult * lsDist;
        baseH = (isPortrait ? 8.4 : 6.8) * zMult * lsH;
        lookAhead = 4.6;
        lookY = 1.4;
        baseFov = isCompactLandscape ? (vpCfg.tps3dLandscapeFov || 50) : 54;
      }

      const targetCamX = hx - forwardX * baseDist;
      const targetCamY = baseH;
      const targetCamZ = hz - forwardZ * baseDist;
      const targetLookX = hx + forwardX * lookAhead;
      const targetLookY = lookY;
      const targetLookZ = hz + forwardZ * lookAhead;
      this._camTargetPos.set(targetCamX, targetCamY, targetCamZ);
      this._camTargetLook.set(targetLookX, targetLookY, targetLookZ);

      if (!this.camInitialized) {
        this.camPos.copy(this._camTargetPos);
        this.camLook.copy(this._camTargetLook);
        this.camInitialized = true;
      } else if (useLegacyCam) {
        this.camPos.lerp(this._camTargetPos, 0.14);
        this.camLook.lerp(this._camTargetLook, 0.20);
      } else {
        // 🎥 프레임 독립 지수 감쇠 댐핑 (휙 붙지 않고 실크처럼 부드럽게 추적!)
        const damp = Math.max(1.2, Math.min(20, Number(camCfg.damping) || 5.2));
        const posAlpha = 1 - Math.exp(-damp * renderDt);
        const lookAlpha = 1 - Math.exp(-(damp * 1.18) * renderDt);
        this.camPos.lerp(this._camTargetPos, posAlpha);
        this.camLook.lerp(this._camTargetLook, lookAlpha);
      }

      // 🏛️ 현재 스테이지 랜드마크 은은한 생동감 애니메이션 (관람차 회전 / 케이블카 주행 / 구름 회전 등)
      if (this.landmarkAnims && this.landmarkAnims.length) {
        for (let i = 0; i < this.landmarkAnims.length; i += 1) {
          const a = this.landmarkAnims[i];
          if (a.stageId !== this.stageId) continue;
          if (a.kind === "spinZ") a.mesh.rotation.z = now * a.speed;
          else if (a.kind === "spinY") a.mesh.rotation.y = now * a.speed;
          else if (a.kind === "glideX") a.mesh.position.x = Math.sin(now * a.speed) * a.amp;
          else if (a.kind === "bob") a.mesh.position.y = a.baseY + Math.sin(now * a.speed) * a.amp;
        }
      }

      // B안(greenZoneCollision=true)일 때만 녹지 울타리 경계 표시!
      if (this.greenFenceGroup) {
        const mc = (CFG && CFG.mapCollision) || {};
        const solidGreen = !!(engine.isGreenZoneCollisionEnabled && engine.isGreenZoneCollisionEnabled());
        this.greenFenceGroup.visible = solidGreen && mc.showGreenBoundaryWhenSolid !== false;
      }

      // 타격·보스 충격파 시 3D 카메라 흔들림 (순간 이벤트 전용 · 상한 클램프 · 위험시 지속 흔들림 OFF 기본!)
      let shakeX = 0;
      let shakeY = 0;
      const jCfg = (CFG && CFG.juice) || {};
      const jShake = jCfg.screenShake || {};
      const shakeEnabled = jCfg.enabled !== false && jShake.enabled !== false;
      const maxShake = typeof jShake.maxShake === "number" ? Math.max(0, jShake.maxShake) : 0.34;
      let amp = 0;
      if (shakeEnabled && engine.shakeTimer > 0 && (engine.shakePower || 0) > 0) {
        amp = Math.min(maxShake, engine.shakePower);
      }
      if (shakeEnabled && jShake.dangerShakeEnabled === true && (engine.dangerLevel || 0) > 0.45) {
        const dInt = typeof jShake.shakeIntensity === "number" ? jShake.shakeIntensity : 0.24;
        amp = Math.min(maxShake, Math.max(amp, (engine.dangerLevel - 0.45) * 0.10 * dInt));
      }
      this.lastShakeAmp = amp;
      if (amp > 0.001) {
        shakeX = (Math.random() - 0.5) * amp + (engine.shakeDirX || 0) * amp * 0.35;
        shakeY = (Math.random() - 0.5) * (amp * 0.8) + (engine.shakeDirY || 0) * amp * 0.25;
      }

      this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
      this.camera.lookAt(this.camLook.x, this.camLook.y, this.camLook.z);

      const targetFov = baseFov + (engine.dashTimer > 0 ? 5 : 0);
      if (Math.abs(this.camera.fov - targetFov) > 0.15) {
        this.camera.fov += (targetFov - this.camera.fov) * 0.15;
        this.camera.updateProjectionMatrix();
      }

      this.skyDome.position.set(hx, 0, hz);

      // 2) 영웅 4방향(상=뒷모습 / 하=앞모습 / 좌·우=측면 달리기!) 실시간 스프라이트 전환 + 역동적 스트라이드!
      const hId = (engine.hero && engine.hero.id) || "kkoryong";
      if (!this.spriteTextures[`hero_${hId}`]) {
        this._queueHeroSprites(hId);
      }
      const hDir = engine.heroDir || (engine.heroFacingBack === false ? "down" : "up");
      let desiredKey = `hero_back_${hId}`;
      if (hDir === "down") desiredKey = `hero_${hId}`;
      else if (hDir === "right") desiredKey = `hero_side_r_${hId}`;
      else if (hDir === "left") desiredKey = `hero_side_l_${hId}`;

      const candidateHeroTex = [
        this.spriteTextures[desiredKey],
        this.spriteTextures[`hero_back_${hId}`],
        this.spriteTextures[`hero_${hId}`],
        this.spriteTextures.hero_back_kkoryong,
        this.spriteTextures.hero_kkoryong,
      ];
      const activeHeroTex = candidateHeroTex.find((t) => isTexReady(t)) || candidateHeroTex.find(Boolean) || null;
      const heroTexReady = isTexReady(activeHeroTex);

      if (activeHeroTex && (this.currentHeroTexKey !== desiredKey || this.heroSpriteMat.map !== activeHeroTex)) {
        this.currentHeroTexKey = desiredKey;
        this.heroSpriteMat.map = activeHeroTex;
        this.heroSpriteMat.needsUpdate = true;
      }
      const isMoving = Math.hypot(engine.moveVec.x, engine.moveVec.y) > 0.08 || engine.dashTimer > 0 || engine.keys.KeyW || engine.keys.KeyA || engine.keys.KeyS || engine.keys.KeyD || engine.keys.ArrowUp || engine.keys.ArrowDown || engine.keys.ArrowLeft || engine.keys.ArrowRight;
      const walkBob = isMoving ? Math.abs(Math.sin(engine.walkPhase)) * 0.48 : Math.sin(now * 3.4) * 0.06;
      const dirLean = isMoving ? (hDir === "right" ? -0.09 : hDir === "left" ? 0.09 : -(engine.moveLeanX || 0) * 0.08) : 0;
      const walkTilt = (isMoving ? Math.sin(engine.walkPhase) * 0.11 : 0) + dirLean;
      const squash = isMoving ? (1 + Math.sin(engine.walkPhase * 2) * 0.065) : 1;

      const clCfg = (CFG && CFG.clarity) || {};
      const clOn = clCfg.enabled !== false;
      const outCfg = clCfg.outline || {};
      const tierCfg = (engine.getHeroTier && engine.getHeroTier()) || { tier: 1, scale: 1.0, crown: 0, wings: 0, orbs: 0, halo: false, color: "#38bdf8" };
      const tierScale = tierCfg.scale || 1.0;
      const lsHeroBoost = isCompactLandscape ? (vpCfg.landscapeHeroScale || 0.74) : 0.78;
      const heroClBoost = (clOn && typeof outCfg.heroScaleBoost === "number") ? outCfg.heroScaleBoost : 1.0;
      const spScale = (isVamp ? 1.22 : 1.05) * tierScale * lsHeroBoost * heroClBoost;
      const isSide = hDir === "left" || hDir === "right";
      const baseW = isSide ? 3.05 : 2.9;
      const heroRenderW = (baseW * spScale) / squash;
      const heroRenderH = 3.25 * spScale * squash;
      this.heroGroup.position.set(hx, 0, hz);
      this.heroSprite.visible = heroTexReady;
      this.heroSprite.position.y = 0.08 + walkBob;
      this.heroSprite.scale.set(heroRenderW, heroRenderH, 1);
      this.heroSpriteMat.rotation = walkTilt;
      this.heroSpriteMat.opacity = (engine.invulnTimer > 0 && Math.floor(now * 16) % 2 === 0) ? 0.5 : 1.0;

      // 영웅 고대비 실루엣 외곽선 동기화 (텍스처 디코딩 완료 후에만 표시 — 검정 사각형 방지!)
      if (this.heroOutlineSprite && this.heroOutlineMat) {
        const showHeroOut = clOn && outCfg.enabled !== false && heroTexReady;
        this.heroOutlineSprite.visible = showHeroOut;
        if (showHeroOut) {
          if (this.heroOutlineMat.map !== this.heroSpriteMat.map) {
            this.heroOutlineMat.map = this.heroSpriteMat.map;
            this.heroOutlineMat.needsUpdate = true;
          }
          const hOutScale = Math.max(1.03, Number(outCfg.heroOutlineScale) || 1.08);
          this.heroOutlineSprite.position.set(0, 0.08 + walkBob - heroRenderH * (hOutScale - 1) * 0.42, 0);
          this.heroOutlineSprite.scale.set(heroRenderW * hOutScale, heroRenderH * hOutScale, 1);
          this.heroOutlineMat.rotation = walkTilt;
          this.heroOutlineMat.color.set(outCfg.heroOutlineColor || "#090d16");
          this.heroOutlineMat.opacity = (typeof outCfg.heroOutlineOpacity === "number" ? outCfg.heroOutlineOpacity : 0.88) * this.heroSpriteMat.opacity;
        }
      }

      if (this.heroSpotRing) {
        const sPulse = (1.0 + Math.sin(now * 5.5) * 0.06) * tierScale * (isCompactLandscape ? 0.72 : 0.76);
        this.heroSpotRing.scale.setScalar(sPulse);
        this.heroSpotMat.color.set(engine.ultTimer > 0 ? 0xfacc15 : engine.weaponEvolved ? 0xc084fc : 0x38bdf8);
      }

      // 🌟 레벨 외형 진화 3D 파츠 실시간 업데이트 (오리지널 꼬룡이 원형 + 성장 체감!)
      const tierHex = new THREE.Color(tierCfg.color || "#facc15");
      if (this.heroEvoRing) {
        this.heroEvoRing.visible = tierCfg.tier >= 2;
        if (this.heroEvoRing.visible) {
          this.heroEvoRing.rotation.z = now * 1.4;
          const rPulse = tierScale * 0.76 * (1 + Math.sin(now * 5) * 0.06);
          this.heroEvoRing.scale.setScalar(rPulse);
          this.heroEvoRingMat.color.copy(tierHex);
        }
      }
      if (this.heroCrownGroup) {
        this.heroCrownGroup.visible = (tierCfg.crown || 0) > 0;
        if (this.heroCrownGroup.visible) {
          this.heroCrownGroup.position.set(0, 3.62 * spScale + walkBob + Math.sin(now * 4) * 0.08, -0.22);
          this.heroCrownGroup.rotation.y = now * 1.6;
          this.heroCrownGroup.scale.setScalar(tierCfg.crown >= 2 ? 0.85 : 0.68);
          if (this.heroCrownGem) this.heroCrownGem.visible = tierCfg.crown >= 2;
        }
      }
      if (this.heroWingGroup) {
        this.heroWingGroup.visible = (tierCfg.wings || 0) > 0;
        if (this.heroWingGroup.visible) {
          const flap = Math.sin(now * 8.5) * 0.34;
          const wScale = (tierCfg.wings >= 2 ? 0.96 : 0.68) * tierScale;
          this.heroWingGroup.position.set(0, 1.85 * spScale + walkBob, -0.62);
          this.heroWingGroup.scale.setScalar(wScale);
          this.heroWingR.rotation.y = -0.25 + flap;
          this.heroWingL.rotation.y = 0.25 - flap;
          this.heroWingMat.color.copy(tierHex);
        }
      }
      if (this.heroHalo) {
        this.heroHalo.visible = !!tierCfg.halo;
        if (this.heroHalo.visible) {
          this.heroHalo.position.set(0, 1.7 * spScale + walkBob, -1.15);
          const hPulse = (3.5 + Math.sin(now * 6) * 0.32) * tierScale;
          this.heroHalo.scale.set(hPulse, hPulse, 1);
        }
      }
      if (this.heroEvoOrbs) {
        const orbCnt = tierCfg.orbs || 0;
        for (let i = 0; i < this.heroEvoOrbs.length; i += 1) {
          const o = this.heroEvoOrbs[i];
          if (i < orbCnt) {
            o.mesh.visible = true;
            const ang = now * 2.6 + (Math.PI * 2 * i) / orbCnt;
            const rad = 1.85 * tierScale;
            o.mesh.position.set(Math.cos(ang) * rad, 1.35 + Math.sin(now * 5 + i) * 0.32, Math.sin(ang) * rad);
            o.mat.color.copy(tierHex);
          } else {
            o.mesh.visible = false;
          }
        }
      }

      // 영웅 발밑 조준 화살표 & 위험 근접 시 오라 링 붉은 심장박동 펄스!
      const aimX = Math.cos(engine.facingAngle);
      const aimZ = Math.sin(engine.facingAngle);
      this.aimArrow.position.set(hx + aimX * 1.9, 0.08, hz + aimZ * 1.9);
      this.aimArrow.rotation.y = Math.atan2(aimX, aimZ);
      this.aimArrowMat.color.set(engine.weaponEvolved ? 0xc084fc : 0x4ade80);
      if ((engine.dangerLevel || 0) > 0.42 && Math.sin(now * 16) > 0) {
        this.heroRingMat.color.set(0xef4444);
        this.heroRingMat.opacity = 0.95;
      } else {
        this.heroRingMat.color.set(engine.ultTimer > 0 ? 0xfacc15 : engine.weaponEvolved ? 0xd8b4fe : 0xfef08a);
        this.heroRingMat.opacity = 0.82;
      }

      this.heroLight.position.set(hx, 3.0 + walkBob, hz);
      if (engine.flameActive) {
        this.heroLight.color.set(engine.weaponEvolved ? 0xc084fc : 0x4ade80);
        this.heroLight.intensity = 1.15;
      } else {
        this.heroLight.color.set(0xffcf70);
        this.heroLight.intensity = 0.72;
      }

      // 3) 🐉 4형제 합동 궁극기 3D 공전
      const mates = CFG.heroes.filter((h) => h.id !== engine.hero.id);
      for (let i = 0; i < this.ultMatePool.length; i += 1) {
        const slot = this.ultMatePool[i];
        if (engine.ultTimer > 0 && i < mates.length) {
          const m = mates[i];
          const a = engine.ultAngle + (Math.PI * 2 * i) / mates.length;
          slot.group.visible = true;
          slot.group.position.set(hx + Math.cos(a) * 3.4, 0, hz + Math.sin(a) * 3.4);
          slot.sp.position.y = 0.45 + Math.sin(now * 6 + i * 2) * 0.28;
          if (!this.spriteTextures[`hero_${m.id}`]) {
            this._queueHeroSprites(m.id);
          }
          const tex = this.spriteTextures[`hero_${m.id}`];
          slot.sp.visible = isTexReady(tex);
          if (tex && slot.spMat.map !== tex) {
            slot.spMat.map = tex;
            slot.spMat.needsUpdate = true;
          }
        } else {
          slot.group.visible = false;
        }
      }

      // 4) 적 군단 & 보스 3D 렌더링 (자연스러운 플레이어:적 비율 유지 + 고대비 외곽선 + 타입별 실루엣 마커!)
      const etMap = (clOn && clCfg.enemyTypes) || {};
      const bossIntroCfg = (clOn && clCfg.bossIntro) || {};
      const showEnemyOut = clOn && outCfg.enabled !== false;
      const enemyOutScale = Math.max(1.04, Number(outCfg.enemyOutlineScale) || 1.14);
      const enemyOutColor = outCfg.enemyOutlineColor || "#090d16";
      const enemyOutAlpha = typeof outCfg.enemyOutlineOpacity === "number" ? outCfg.enemyOutlineOpacity : 0.88;
      const enemyRingAlpha = typeof outCfg.enemyRingOpacity === "number" ? outCfg.enemyRingOpacity : 0.84;
      const contrastBoost = (clOn && typeof outCfg.contrastBoost === "number") ? outCfg.contrastBoost : 1.0;
      // 영웅 기준 높이(heroBaseRef)에 비율(sizeRatio)을 곱해 일반 적이 영웅보다 커지지 않게 자연 비율 보장!
      const heroBaseRef = 3.25 * (isVamp ? 1.22 : 1.05) * lsHeroBoost * heroClBoost;

      for (let i = 0; i < this.enemyPool.length; i += 1) {
        const slot = this.enemyPool[i];
        const e = engine.enemies[i];
        if (!e) {
          slot.group.visible = false;
          continue;
        }
        slot.group.visible = true;
        const ex = e.x * S;
        const ez = e.y * S;
        const hop = Math.abs(Math.sin(e.wobble)) * (e.isBoss ? 0.25 : 0.34);
        slot.group.position.set(ex, 0, ez);

        const stageMobTex = (isTexReady(this.spriteTextures[`mob_${this.stageId}`]) && this.spriteTextures[`mob_${this.stageId}`])
          || (isTexReady(this.spriteTextures.duck) && this.spriteTextures.duck)
          || this.spriteTextures[`mob_${this.stageId}`]
          || this.spriteTextures.duck;
        const stageBossTex = (isTexReady(this.spriteTextures[`boss_${this.stageId}`]) && this.spriteTextures[`boss_${this.stageId}`])
          || (isTexReady(this.spriteTextures.boss) && this.spriteTextures.boss)
          || this.spriteTextures[`boss_${this.stageId}`]
          || this.spriteTextures.boss;
        const tex = e.isBoss ? stageBossTex : stageMobTex;
        const enemyTexReady = isTexReady(tex);
        if (tex && slot.spMat.map !== tex) {
          slot.spMat.map = tex;
          slot.spMat.needsUpdate = true;
        }
        const typeKey = e.isBoss ? "boss"
          : e.isMiniBoss ? "miniboss"
          : e.isMissionElite ? "missionElite"
          : (e.kind && etMap[e.kind]) ? e.kind
          : "normal";
        const tCfg = etMap[typeKey] || {};
        const fallbackRatio = e.isBoss ? 1.92 : e.isMiniBoss ? 1.30 : e.isMissionElite ? 1.08 : e.kind === "gold" ? 0.84 : e.kind === "sniper" ? 0.78 : e.kind === "dash" ? 0.74 : 0.76;
        const ratio = typeof tCfg.sizeRatio === "number" ? tCfg.sizeRatio : fallbackRatio;
        const sz = heroBaseRef * ratio;
        const silW = typeof tCfg.silhouetteW === "number" ? tCfg.silhouetteW : 0.90;
        const silH = typeof tCfg.silhouetteH === "number" ? tCfg.silhouetteH : 1.00;
        const sq = Math.max(0, e.hitSquash || 0);
        const sxSq = 1 + sq * 0.34;
        const sySq = 1 - sq * 0.24;
        const drawW = sz * silW * sxSq;
        const drawH = sz * silH * sySq;
        const rotZ = Math.sin(e.wobble) * 0.1 + (sq > 0 ? (Math.sin(sq * 22) * 0.14 * sq) : 0);

        slot.sp.visible = enemyTexReady;
        slot.sp.scale.set(drawW, drawH, 1);
        slot.sp.position.y = 0.08 + hop;
        slot.spMat.rotation = rotZ;

        // 고대비 다크 외곽선 실루엣 (텍스처 로드 완료 시에만 표시)
        if (slot.outlineSp && slot.outlineMat) {
          const canOut = showEnemyOut && enemyTexReady;
          slot.outlineSp.visible = canOut;
          if (canOut) {
            if (slot.outlineMat.map !== tex) {
              slot.outlineMat.map = tex;
              slot.outlineMat.needsUpdate = true;
            }
            slot.outlineSp.scale.set(drawW * enemyOutScale, drawH * enemyOutScale, 1);
            slot.outlineSp.position.y = 0.08 + hop - drawH * (enemyOutScale - 1) * 0.42;
            slot.outlineMat.rotation = rotZ;
            slot.outlineMat.color.set(enemyOutColor);
            slot.outlineMat.opacity = enemyOutAlpha;
          }
        }

        if (e.hurtFlash > 0) {
          // 1) 히트 플래시: 순백색으로 0.1초 번쩍 (강한 명도 부스트!)
          slot.spMat.color.setRGB(2.6, 2.6, 2.6);
        } else if (e.chillTimer > 0) {
          slot.spMat.color.set(0x7dd3fc);
        } else if (tCfg.tint) {
          slot.spMat.color.set(tCfg.tint);
          if (contrastBoost !== 1.0) slot.spMat.color.multiplyScalar(contrastBoost);
        } else {
          slot.spMat.color.set(0xffffff);
        }

        const rScale = e.isBoss ? 2.15 : e.isMiniBoss ? 1.48 : e.isMissionElite ? 1.32 : e.kind === "gold" ? 1.02 : 0.86;
        slot.sh.scale.setScalar(rScale);

        const showRing = e.isBoss || e.isMiniBoss || e.isMissionElite || e.kind !== "normal" || (clOn && outCfg.normalRingEnabled !== false);
        slot.ring.visible = showRing;
        if (showRing) {
          slot.ring.scale.setScalar(e.kind === "normal" && !e.isBoss && !e.isMissionElite ? rScale * 0.90 : rScale);
          slot.ringMat.color.set(
            tCfg.ringColor || (e.isBoss ? "#ef4444" : e.isMissionElite ? "#c026d3" : e.kind === "gold" ? "#facc15" : e.kind === "sniper" ? "#0ea5e9" : "#f87171"),
          );
          slot.ringMat.opacity = (typeKey === "normal") ? enemyRingAlpha * 0.52 : enemyRingAlpha;
        }

        // 보스·미니보스 전용 이중 위협 외곽 링
        if (slot.bossOuterRing) {
          const showOuter = (e.isBoss || e.isMiniBoss) && bossIntroCfg.showOuterRing !== false;
          slot.bossOuterRing.visible = showOuter;
          if (showOuter) {
            const bPulse = 1 + Math.sin(now * 6.5) * 0.08;
            slot.bossOuterRing.scale.setScalar(rScale * bPulse);
            slot.bossOuterRing.rotation.z = -now * 1.6;
            slot.bossOuterRingMat.color.set(e.isBoss ? 0xfacc15 : 0xfb923c);
            slot.bossOuterRingMat.opacity = 0.65 + 0.25 * Math.sin(now * 8);
          }
        }

        // 적 타입별 3D 실루엣 마커 (작은 폰에서도 모양만으로 즉시 구분 — 머리 위 중앙에 깔끔하게 배치!)
        if (slot.markerGroup) {
          const badgeShape = tCfg.badgeShape || (e.isBoss ? "boss" : e.isMiniBoss ? "crown" : e.isMissionElite ? "shield" : e.kind === "dash" ? "chevron" : e.kind === "sniper" ? "reticle" : e.kind === "gold" ? "star" : "none");
          const hasMarker = clOn && badgeShape !== "none";
          slot.markerGroup.visible = hasMarker;
          if (hasMarker) {
            slot.markerGroup.position.set(0, drawH + 0.56 + hop, 0);
            slot.markerGroup.quaternion.copy(this.camera.quaternion);
            slot.dashMarker.visible = badgeShape === "chevron";
            slot.sniperMarker.visible = badgeShape === "reticle";
            slot.eliteMarker.visible = badgeShape === "shield" || badgeShape === "star";
            slot.bossCrown.visible = (badgeShape === "boss" || badgeShape === "crown") && bossIntroCfg.showCrown !== false;
            if (slot.dashMarker.visible) {
              slot.dashMarker.renderOrder = 12;
              slot.dashMarker.scale.setScalar(e.aiState === "windup" || e.aiState === "charge" ? 1.35 : 1.0);
              slot.dashMarker.position.y = Math.sin(now * 12 + i) * 0.12;
            }
            if (slot.sniperMarker.visible) {
              slot.sniperMarker.renderOrder = 12;
              slot.sniperMarker.scale.setScalar(0.95);
            }
            if (slot.eliteMarker.visible) {
              slot.eliteMarker.renderOrder = 12;
              slot.eliteMarkerMat.color.set(badgeShape === "star" ? 0xfacc15 : 0xd946ef);
              slot.eliteMarker.rotation.y = now * 3.0;
              slot.eliteMarker.scale.setScalar(badgeShape === "star" ? 0.95 : 1.15);
            }
            if (slot.bossCrown.visible) {
              slot.bossCrown.quaternion.identity();
              slot.bossCrown.rotation.y = now * 1.9;
              slot.bossCrown.scale.setScalar(e.isBoss ? 1.45 : 0.95);
              slot.markerGroup.quaternion.identity();
              slot.markerGroup.position.set(0, drawH + 0.62 + hop + Math.sin(now * 4.5) * 0.14, 0);
            }
          }
        }

        if (e.hp < e.maxHp && !e.isBoss) {
          slot.hpGroup.visible = true;
          slot.hpGroup.position.set(0, drawH + (slot.markerGroup && slot.markerGroup.visible ? 0.92 : 0.42), 0);
          slot.hpGroup.quaternion.copy(this.camera.quaternion);
          const pct = Math.max(0.02, e.hp / e.maxHp);
          slot.hpFg.scale.x = pct;
          slot.hpFg.position.x = -(1 - pct) * 0.84;
          slot.hpFgMat.color.set(e.kind === "gold" ? 0xfacc15 : 0xef4444);
        } else {
          slot.hpGroup.visible = false;
        }
      }

      // 4-B) 적 처치 스쿼시→"팟!" 팝 연출 (남는 enemyPool 슬롯 무할당 재사용!)
      const dPops = engine.deathPops || [];
      const dpStart = engine.enemies.length;
      const dpCfg = (jCfg && jCfg.deathPop) || {};
      const dpSqX = dpCfg.squashX || 1.4;
      const dpSqY = dpCfg.squashY || 0.64;
      for (let d = 0; d < dPops.length && (dpStart + d) < this.enemyPool.length; d += 1) {
        const dp = dPops[d];
        const slot = this.enemyPool[dpStart + d];
        slot.group.visible = true;
        slot.hpGroup.visible = false;
        slot.ring.visible = false;
        if (slot.bossOuterRing) slot.bossOuterRing.visible = false;
        if (slot.outlineSp) slot.outlineSp.visible = false;
        if (slot.markerGroup) slot.markerGroup.visible = false;
        slot.group.position.set(dp.x * S, 0, dp.y * S);
        const stageMobTex = this.spriteTextures[`mob_${this.stageId}`] || this.spriteTextures.duck;
        const stageBossTex = this.spriteTextures[`boss_${this.stageId}`] || this.spriteTextures.boss;
        const tex = dp.isBoss ? stageBossTex : stageMobTex;
        if (slot.spMat.map !== tex) {
          slot.spMat.map = tex;
          slot.spMat.needsUpdate = true;
        }
        const t = 1 - Math.max(0, dp.life / Math.max(0.04, dp.maxLife)); // 0 -> 1
        const baseSz = (dp.isBoss ? 5.9 : dp.isMiniBoss ? 3.85 : dp.isMissionElite ? 3.45 : dp.kind === "gold" ? 2.85 : 2.45) * (isVamp ? 1.15 : 1.0);
        let sx = 1.0;
        let sy = 1.0;
        if (t < 0.5) {
          const p = t / 0.5;
          sx = 1 + (dpSqX - 1) * p;
          sy = 1 - (1 - dpSqY) * p;
        } else {
          const p = (t - 0.5) / 0.5;
          sx = dpSqX + p * 0.45;
          sy = dpSqY + p * 0.85;
        }
        slot.sp.scale.set(baseSz * 0.9 * sx, baseSz * sy, 1);
        slot.sp.position.y = 0.08 + t * 0.45;
        slot.spMat.color.setRGB(2.8, 2.8, 2.8);
        slot.spMat.opacity = Math.max(0, 1 - Math.max(0, (t - 0.55) / 0.45));
        slot.sh.scale.setScalar(Math.max(0.2, (1 - t) * (dp.isBoss ? 2.1 : 0.95)));
      }
      // 일반 슬롯 불투명도 복원
      for (let i = 0; i < Math.min(dpStart, this.enemyPool.length); i += 1) {
        this.enemyPool[i].spMat.opacity = 1.0;
      }

      // 5) 파괴 가능한 보급 상자
      for (let i = 0; i < this.cratePool.length; i += 1) {
        const m = this.cratePool[i];
        const cr = engine.crates[i];
        if (cr && cr.hp > 0) {
          m.visible = true;
          m.position.set(cr.x * S, 0.88 + Math.sin(now * 2.5 + i) * 0.08, cr.y * S);
          m.rotation.y = now * 0.55 + i;
        } else {
          m.visible = false;
        }
      }

      // 6) 보석 / 황금 코인 분출 / 회복 / 자석 / 황금 보물상자 (포물선 z 바운스 반영!)
      for (let i = 0; i < this.gemPool.length; i += 1) {
        const slot = this.gemPool[i];
        const g = engine.gems[i];
        if (!g) {
          slot.mesh.visible = false;
          continue;
        }
        slot.mesh.visible = true;
        const popZ = Math.max(0, g.z || 0) * 0.075;
        slot.mesh.position.set(g.x * S, 0.72 + popZ + Math.sin(now * 4.2 + i) * 0.16, g.y * S);
        slot.mesh.rotation.y = now * (g.kind === "coin" ? 6.8 : 2.4) + i;
        if (g.kind === "chest") {
          if (slot.mesh.geometry !== slot.chestGeo) slot.mesh.geometry = slot.chestGeo;
          slot.mat.color.set(0xfacc15);
          slot.mat.emissive.set(0xd97706);
          slot.mesh.scale.setScalar(1.25);
        } else if (g.kind === "coin") {
          if (slot.mesh.geometry !== slot.octGeo) slot.mesh.geometry = slot.octGeo;
          slot.mat.color.set(0xfde047);
          slot.mat.emissive.set(0xf59e0b);
          slot.mesh.scale.set(0.95, 0.95, 0.45);
        } else {
          if (slot.mesh.geometry !== slot.octGeo) slot.mesh.geometry = slot.octGeo;
          slot.mesh.scale.setScalar(g.kind === "medkit" || g.kind === "magnet" ? 1.4 : 1.0);
          if (g.kind === "medkit") {
            slot.mat.color.set(0x4ade80);
            slot.mat.emissive.set(0x16a34a);
          } else if (g.kind === "magnet") {
            slot.mat.color.set(0xf472b6);
            slot.mat.emissive.set(0x0ea5e9);
          } else {
            slot.mat.color.set(0x38bdf8);
            slot.mat.emissive.set(0x0284c7);
          }
        }
      }

      // 7) 투사체 (아군 총알 + 적 눈덩이 + 회전 오브)
      let bi = 0;
      const pushOrb = (wx, wz, wy, radius, hexColor) => {
        if (bi >= this.bulletPool.length) return;
        const slot = this.bulletPool[bi++];
        slot.mesh.visible = true;
        slot.mesh.position.set(wx * S, wy, wz * S);
        slot.mesh.scale.setScalar(Math.max(0.45, radius * S * 2.2));
        slot.mat.color.set(hexColor);
      };
      for (const b of engine.bullets) {
        const col = b.kind === "ice" ? 0x38bdf8 : b.kind === "donut" ? 0xf472b6 : b.kind === "pet_vamp" ? 0xc084fc : b.kind === "pet_sting" ? 0xfde047 : 0xfacc15;
        pushOrb(b.x, b.y, 1.35, b.r, col);
      }
      for (const eb of engine.enemyBullets) {
        pushOrb(eb.x, eb.y, 1.3, eb.r, 0x7dd3fc);
      }
      for (; bi < this.bulletPool.length; bi += 1) {
        this.bulletPool[bi].mesh.visible = false;
      }

      // 7.5) 🪐 전용 3D 회전 무기(Orbit Weapon — 궤도 + 4날 빛나는 회전 수호별/글로우/미니꼬룡이 + 잔상 꼬리!)
      const orbSt = engine.getOrbitState ? engine.getOrbitState() : { active: false };
      if (this.orbitTrackRing) {
        if (orbSt.active && orbSt.showTrack && engine.mode === "playing") {
          const rad3d = orbSt.radius * S;
          this.orbitTrackRing.visible = true;
          this.orbitTrackRing.position.set(hx, 0.24, (engine.py - 8) * S);
          this.orbitTrackRing.scale.set(rad3d, 1, rad3d);
          this.orbitTrackMat.color.set(orbSt.colors.track || "#fb923c");
          this.orbitTrackMat.opacity = orbSt.burstOn
            ? Math.min(0.62, orbSt.trackOpacity * 1.65)
            : orbSt.trackOpacity;
        } else {
          this.orbitTrackRing.visible = false;
        }
      }
      if (this.orbitWeaponPool) {
        const activeCnt = (orbSt.active && engine.mode === "playing")
          ? Math.min(this.orbitWeaponPool.length, orbSt.count)
          : 0;
        const heroTex = (this.spriteTextures && this.spriteTextures[`hero_${(engine.hero && engine.hero.id) || "kkoryong"}`]) || null;
        for (let i = 0; i < this.orbitWeaponPool.length; i += 1) {
          const slot = this.orbitWeaponPool[i];
          if (i < activeCnt) {
            const a = engine.orbitAngle + (Math.PI * 2 * i) / activeCnt;
            const ox = (engine.px + Math.cos(a) * orbSt.radius) * S;
            const oz = (engine.py - 8 + Math.sin(a) * orbSt.radius) * S;
            const oy = 1.25 + Math.sin(now * 6 + i) * 0.14;
            const sc = 0.88 * orbSt.sizeScale;
            slot.root.visible = true;
            slot.root.position.set(ox, oy, oz);
            slot.root.scale.setScalar(sc);
            slot.coreMat.color.set(orbSt.colors.core || "#ff6b2b");
            slot.glowMat.color.set(orbSt.colors.glow || "#fde047");
            slot.rimMat.color.set(orbSt.colors.rim || "#ffffff");

            const isOrb = orbSt.shape === "guardian_orb";
            const isMini = orbSt.shape === "mini_dragon";
            slot.bladeGroup.visible = !isOrb && !isMini;
            slot.orbGroup.visible = isOrb;
            slot.miniGroup.visible = isMini;

            if (slot.bladeGroup.visible) {
              slot.bladeGroup.rotation.y = now * (orbSt.burstOn ? 14 : 8.5) + i;
              slot.bladeGroup.rotation.x = Math.sin(now * 4 + i) * 0.16;
            } else if (slot.orbGroup.visible) {
              slot.orbGroup.rotation.y = now * 6 + i;
              slot.orbGroup.rotation.z = now * 4.5;
            } else if (slot.miniGroup.visible && heroTex && slot.miniMat.map !== heroTex) {
              slot.miniMat.map = heroTex;
              slot.miniMat.needsUpdate = true;
            }

            // 공전 방향 뒤를 따르는 잔상 꼬리 2개
            const ta1 = a - 0.16;
            const ta2 = a - 0.32;
            slot.trail1.visible = true;
            slot.trail2.visible = true;
            slot.trail1.position.set((engine.px + Math.cos(ta1) * orbSt.radius) * S, oy, (engine.py - 8 + Math.sin(ta1) * orbSt.radius) * S);
            slot.trail2.position.set((engine.px + Math.cos(ta2) * orbSt.radius) * S, oy, (engine.py - 8 + Math.sin(ta2) * orbSt.radius) * S);
            slot.trail1.scale.setScalar(sc * 0.92);
            slot.trail2.scale.setScalar(sc * 0.62);
            slot.trail1Mat.color.set(orbSt.colors.glow || "#fde047");
            slot.trail2Mat.color.set(orbSt.colors.core || "#ff6b2b");
          } else {
            slot.root.visible = false;
            slot.trail1.visible = false;
            slot.trail2.visible = false;
          }
        }
      }

      // 7.6) 🐾 장착된 3D 펫(동료) 렌더링 (통통 🐷돼지 · 🦇박쥐 · 🐝벌 + 날갯짓·점프 보빙 + 수집 빔!)
      if (this.petPool) {
        const pets = (engine.activePets && engine.mode === "playing") ? engine.activePets : [];
        for (let i = 0; i < this.petPool.length; i += 1) {
          const slot = this.petPool[i];
          if (i < pets.length) {
            const pet = pets[i];
            const px3 = pet.x * S;
            const pz3 = pet.y * S;
            const isFly = pet.species === "bat" || pet.species === "bee";
            const baseY = isFly ? 1.35 : 0.78;
            const bob = isFly
              ? Math.sin(pet.bobPhase || 0) * 0.24
              : Math.abs(Math.sin(pet.bobPhase || 0)) * 0.34;

            slot.g.visible = true;
            slot.g.position.set(px3, 0, pz3);
            slot.bodyWrap.position.y = baseY + bob;
            slot.bodyWrap.rotation.y = pet.faceLeft ? -Math.PI * 0.38 : Math.PI * 0.38;

            slot.pigGrp.visible = pet.species === "pig";
            slot.batGrp.visible = pet.species === "bat";
            slot.beeGrp.visible = pet.species === "bee";

            if (pet.species === "bat") {
              const flap = Math.sin(now * 16 + i) * 0.62;
              slot.bWingLPivot.rotation.z = flap;
              slot.bWingRPivot.rotation.z = -flap;
            } else if (pet.species === "bee") {
              const flap = Math.sin(now * 32 + i) * 0.72;
              slot.eWingLPivot.rotation.z = flap;
              slot.eWingRPivot.rotation.z = -flap;
            }

            slot.ringMat.color.set(pet.cfg.auraColor || "#f472b6");

            if (pet.role === "collector" && pet.targetGem) {
              const posAttr = slot.bGeo.attributes.position;
              posAttr.setXYZ(0, px3, baseY + bob, pz3);
              posAttr.setXYZ(1, pet.targetGem.x * S, 0.45, pet.targetGem.y * S);
              posAttr.needsUpdate = true;
              slot.bMat.color.set(pet.cfg.auraColor || "#f472b6");
              slot.beam.visible = true;
            } else {
              slot.beam.visible = false;
            }
          } else {
            slot.g.visible = false;
            slot.beam.visible = false;
          }
        }
      }

      // 8) 볼류메트릭 3D 화염 방사기 (일반 네온 그린 / 각성 보라-골드 쌍방향!)
      let fi = 0;
      if (engine.flameActive) {
        const mainLv = engine.skillLevels.main_up || 1;
        const range = (225 + mainLv * 24) * (engine.fireHeld ? 1.18 : 1.0) * (engine.weaponEvolved ? 1.18 : 1.0);
        const dirs = engine.weaponEvolved ? [engine.facingAngle, engine.facingAngle + Math.PI] : [engine.facingAngle];
        const tex = engine.weaponEvolved ? this.flameEvoTex : this.flameGreenTex;

        for (const dir of dirs) {
          const steps = 11;
          for (let s = 1; s <= steps && fi < this.flamePool.length; s += 1) {
            const t = s / steps;
            const d = (24 + t * range) * S;
            const jitter = Math.sin(now * 28 + s * 1.7) * (0.18 + t * 0.55);
            const px = hx + Math.cos(dir) * d - Math.sin(dir) * jitter;
            const pz = hz + Math.sin(dir) * d + Math.cos(dir) * jitter;
            const slot = this.flamePool[fi++];
            slot.sp.visible = true;
            if (slot.mat.map !== tex) {
              slot.mat.map = tex;
              slot.mat.needsUpdate = true;
            }
            slot.sp.position.set(px, 1.2 + t * 0.5, pz);
            const sz = (1.35 + t * 3.1) * (engine.weaponEvolved ? 1.18 : 1.0);
            slot.sp.scale.set(sz, sz, 1);
            slot.mat.opacity = 0.85 * (1 - t * 0.45);
          }
        }
      }
      for (; fi < this.flamePool.length; fi += 1) {
        this.flamePool[fi].sp.visible = false;
      }

      // 9) 파티클 스파크
      for (let i = 0; i < this.partPool.length; i += 1) {
        const slot = this.partPool[i];
        const p = engine.particles[i];
        if (!p) {
          slot.sp.visible = false;
          continue;
        }
        slot.sp.visible = true;
        slot.sp.position.set(p.x * S, 1.05 + (1 - p.life) * 1.1, p.y * S);
        const sz = Math.max(0.35, p.r * S * 4.2 * p.life);
        slot.sp.scale.set(sz, sz, 1);
        slot.mat.color.set(p.color || "#fef08a");
        slot.mat.opacity = Math.max(0, Math.min(1, p.life));
      }

      // 10) 눈밭 발자국
      for (let i = 0; i < this.footPool.length; i += 1) {
        const slot = this.footPool[i];
        const fp = engine.footprints[i];
        if (!fp) {
          slot.mesh.visible = false;
          continue;
        }
        slot.mesh.visible = true;
        slot.mesh.position.set(fp.x * S, 0.025, fp.y * S);
        slot.mat.opacity = fp.life * 0.36;
      }

      // 11) 보스 충격파 원 & 돌진 예고선 텔레그래프
      let ri = 0;
      let li = 0;
      for (const tg of engine.telegraphs) {
        if (ri < this.teleRingPool.length) {
          const slot = this.teleRingPool[ri++];
          slot.mesh.visible = true;
          slot.mesh.position.set(tg.x * S, 0.07, tg.y * S);
          const rad = Math.max(0.4, tg.r * S);
          slot.mesh.scale.set(rad, rad, 1);
          slot.mat.opacity = 0.4 + 0.5 * (1 - tg.timer / Math.max(0.1, tg.maxTimer));
        }
      }
      for (const e of engine.enemies) {
        if (e.kind === "dash" && e.aiState === "windup" && e.chargeDir && li < this.teleLinePool.length) {
          const slot = this.teleLinePool[li++];
          slot.mesh.visible = true;
          const x1 = e.x * S;
          const z1 = e.y * S;
          const x2 = (e.x + e.chargeDir.x * 230) * S;
          const z2 = (e.y + e.chargeDir.y * 230) * S;
          const len = Math.max(0.2, Math.hypot(x2 - x1, z2 - z1));
          slot.mesh.position.set((x1 + x2) * 0.5, 0.08, (z1 + z2) * 0.5);
          slot.mesh.scale.set(len, 1, 1);
          slot.mesh.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
        }
      }
      for (; ri < this.teleRingPool.length; ri += 1) this.teleRingPool[ri].mesh.visible = false;
      for (; li < this.teleLinePool.length; li += 1) this.teleLinePool[li].mesh.visible = false;

      // 12) 연쇄 번개 아크
      for (let i = 0; i < this.arcPool.length; i += 1) {
        const slot = this.arcPool[i];
        const a = engine.lightningArcs[i];
        if (!a) {
          slot.line.visible = false;
          continue;
        }
        slot.line.visible = true;
        const pos = slot.geo.attributes.position.array;
        const x1 = a.x1 * S, z1 = a.y1 * S;
        const x2 = a.x2 * S, z2 = a.y2 * S;
        pos[0] = x1; pos[1] = 1.6; pos[2] = z1;
        pos[3] = x1 + (x2 - x1) * 0.33 + (Math.random() - 0.5) * 0.7; pos[4] = 2.1; pos[5] = z1 + (z2 - z1) * 0.33 + (Math.random() - 0.5) * 0.7;
        pos[6] = x1 + (x2 - x1) * 0.66 + (Math.random() - 0.5) * 0.7; pos[7] = 1.9; pos[8] = z1 + (z2 - z1) * 0.66 + (Math.random() - 0.5) * 0.7;
        pos[9] = x2; pos[10] = 1.4; pos[11] = z2;
        slot.geo.attributes.position.needsUpdate = true;
        slot.mat.opacity = Math.min(1, a.life * 4.5);
      }

      // 12.5) 🚇 하노이 메트로 3호선 고가 전동차 실시간 주행 + 🧭 3D 미션 점령 비콘 & 🚪 3D 탈출 포탈!
      if (this.stageId === "hotungmau" && this.metroTrains) {
        for (const tr of this.metroTrains) {
          tr.x += tr.dir * 0.24;
          if (tr.dir > 0 && tr.x > tr.span) tr.x = -12;
          if (tr.dir < 0 && tr.x < -12) tr.x = tr.span;
          tr.mesh.position.x = tr.x;
        }
      }

      if (this.missionBeaconPool) {
        const capMissions = (engine.missions || []).filter((m) => m.type === "capture" && !m.done);
        for (let i = 0; i < this.missionBeaconPool.length; i += 1) {
          const slot = this.missionBeaconPool[i];
          const m = capMissions[i];
          if (!m) {
            slot.group.visible = false;
            continue;
          }
          slot.group.visible = true;
          slot.group.position.set(m.x * S, 0, m.y * S);
          const prog = Math.max(0, Math.min(1, (m.progress || 0) / Math.max(0.1, m.needSec || 3.0)));
          const active = !!m.playerInside;
          slot.ringMat.color.set(active ? 0x4ade80 : 0x38bdf8);
          slot.beamMat.color.set(active ? 0x4ade80 : 0x38bdf8);
          slot.beamMat.opacity = active ? 0.36 : (0.16 + 0.08 * Math.sin(now * 4 + i));
          slot.fill.scale.setScalar(Math.max(0.06, prog));
          slot.fillMat.opacity = active ? 0.48 : 0.24;
          slot.crystal.position.y = 2.6 + Math.sin(now * 4.5 + i) * 0.35;
          slot.crystal.rotation.y = now * 2.2 + i;
        }
      }

      if (this.portalGroup) {
        if (engine.exitPortal && engine.exitPortal.open) {
          this.portalGroup.visible = true;
          this.portalGroup.position.set(engine.exitPortal.x * S, 0, engine.exitPortal.y * S);
          this.portalTorus.rotation.z = now * 2.4;
          this.portalTorus.rotation.y = Math.sin(now * 1.4) * 0.35;
          this.portalCore.rotation.y = this.portalTorus.rotation.y;
          const pProg = Math.max(0.08, Math.min(1, (engine.exitPortal.holdSec || 0) / 1.4));
          this.portalFill.scale.setScalar(pProg);
        } else {
          this.portalGroup.visible = false;
        }
      }

      if (this.supplyDropGroup) {
        if (engine.supplyDrop) {
          this.supplyDropGroup.visible = true;
          this.supplyDropGroup.position.set(engine.supplyDrop.x * S, 0, engine.supplyDrop.y * S);
          this.supplyDropBox.position.y = 1.25 + Math.sin(now * 5.2) * 0.35;
          this.supplyDropBox.rotation.y = now * 1.8;
        } else {
          this.supplyDropGroup.visible = false;
        }
      }

      // 13) 3D 날씨 파티클 (눈밭=함박눈 / 하노이=눈 없는 서늘한 겨울밤 황금 불빛·산들바람!)
      const isHanoiStage = this.stageId !== "snow";
      const snowArr = this.snowPoints.geometry.attributes.position.array;
      for (let i = 0; i < snowArr.length; i += 3) {
        if (isHanoiStage) {
          snowArr[i] += Math.sin(now * 0.9 + i) * 0.015 - 0.012;
          snowArr[i + 1] -= 0.016;
          if (snowArr[i + 1] < 0.4) snowArr[i + 1] = 16;
          if (snowArr[i] < -22) snowArr[i] = 22;
        } else {
          snowArr[i] -= 0.035;
          snowArr[i + 1] -= 0.085;
          if (snowArr[i + 1] < 0) snowArr[i + 1] = 18;
          if (snowArr[i] < -22) snowArr[i] = 22;
        }
      }
      this.snowPoints.geometry.attributes.position.needsUpdate = true;
      this.snowPoints.position.set(hx, 0, hz);

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.Kkoryong3DRenderer = Kkoryong3DRenderer;
})();
