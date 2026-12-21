(() => {
  "use strict";

  /**
   * 🏙️🎨 꼬룡이 그림레이스 3D 렌더러 V2 (Three.js)
   * - 재활용: kkoryong_kart 하노이 호안끼엠 3D 환경(하늘·호수·거북탑·응옥선/테훅다리·붓탑·분수·정자·구시가지 건물·스카이라인·수양버들)
   *   ★ 벽/가드레일 0% — 건물은 코스 밖으로 넉넉히 이격 배치해 벽 없는 포용적 코스 100% 유지!
   * - 캐릭터 탑승: 쿠션 안장 + 등받이 + 조향 핸들바 + 고대비 다크 외곽선으로 꼬룡이가 제대로 올라탄 모습!
   * - 코믹 실패: 래그돌 데굴 떨어짐 → 스스로 기어올라 재탑승 + 3D 뱅글뱅글 황금 별 + 당황 땀방울!
   */

  function makeSkyTexture(isHanoi) {
    const c = document.createElement("canvas");
    c.width = 32; c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    if (isHanoi) {
      g.addColorStop(0.0, "#0284c7");
      g.addColorStop(0.38, "#38bdf8");
      g.addColorStop(0.68, "#bae6fd");
      g.addColorStop(0.86, "#fef3c7");
      g.addColorStop(1.0, "#fde68a");
    } else {
      g.addColorStop(0, "#38bdf8");
      g.addColorStop(0.6, "#93c5fd");
      g.addColorStop(1, "#bbf7d0");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 256);
    return new THREE.CanvasTexture(c);
  }

  function makeGrassTexture(isHanoi) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = isHanoi ? "#3a7d44" : "#4ade80";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 16, 256);
    for (let i = 0; i < 820; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(20,83,45,0.26)" : "rgba(134,239,172,0.16)";
      ctx.fillRect((i * 53) % 256, (i * 97) % 256, 4, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(42, 42);
    return tex;
  }

  function makeSidewalkTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#d6cfc2";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(100,116,139,0.28)";
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 32) {
      for (let x = 0; x < 128; x += 32) {
        const off = ((y / 32) % 2) * 16;
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? "#e2dcd0" : "#cfc7b9";
        ctx.fillRect((x + off) % 128, y, 30, 30);
        ctx.strokeRect((x + off) % 128, y, 32, 32);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let i = 0; i < 650; i += 1) {
      ctx.fillRect((i * 73) % 256, (i * 137) % 512, 2, 2);
    }
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(12, 0, 7, 512);
    ctx.fillRect(237, 0, 7, 512);
    // 알록달록 부드러운 연석 페인트 (충돌 벽 없음!)
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? "#ef4444" : "#fef08a";
      ctx.fillRect(0, y, 10, 64);
      ctx.fillRect(246, y, 10, 64);
    }
    ctx.fillStyle = "#facc15";
    for (let y = 16; y < 512; y += 96) {
      ctx.fillRect(123, y, 10, 56);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function makeWaterTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, "#0f766e");
    g.addColorStop(0.5, "#0d9488");
    g.addColorStop(1, "#115e59");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(167,243,208,0.34)" : "rgba(45,212,191,0.22)";
      ctx.fillRect((i * 67) % 256, (i * 41) % 256, 18 + (i % 4) * 10, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.055, 0.055);
    return tex;
  }

  function makeBuildingFacadeTexture(wallColor, awningColor, trimColor) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 256, 512);
    const shade = ctx.createLinearGradient(0, 0, 256, 0);
    shade.addColorStop(0, "rgba(0,0,0,0.08)");
    shade.addColorStop(0.15, "rgba(255,255,255,0.06)");
    shade.addColorStop(1, "rgba(0,0,0,0.11)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 256, 512);

    ctx.fillStyle = trimColor || "#f8fafc";
    for (let y = 18; y <= 380; y += 118) {
      ctx.fillRect(0, y, 256, 10);
      ctx.fillStyle = "rgba(0,0,0,0.14)";
      ctx.fillRect(0, y + 10, 256, 4);
      ctx.fillStyle = trimColor || "#f8fafc";
    }
    for (let row = 0; row < 3; row += 1) {
      const wy = 42 + row * 118;
      for (let col = 0; col < 3; col += 1) {
        const wx = 24 + col * 78;
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(wx - 4, wy + 10, 56, 72);
        ctx.beginPath(); ctx.arc(wx + 24, wy + 12, 28, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(wx + 4, wy + 12, 40, 62);
        ctx.beginPath(); ctx.arc(wx + 24, wy + 14, 20, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#15803d";
        ctx.fillRect(wx - 2, wy + 14, 13, 60);
        ctx.fillRect(wx + 37, wy + 14, 13, 60);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(wx - 8, wy + 78, 64, 7);
      }
    }
    ctx.fillStyle = "#334155";
    ctx.fillRect(22, 404, 96, 108);
    ctx.fillRect(138, 404, 96, 108);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(30, 416, 80, 74);
    ctx.fillRect(146, 416, 80, 74);
    for (let x = 14; x < 242; x += 22) {
      ctx.fillStyle = ((x / 22) | 0) % 2 === 0 ? awningColor : "#ffffff";
      ctx.fillRect(x, 388, 22, 26);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeModernTowerTexture(glassColor) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = glassColor;
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 10; y < 248; y += 18) {
      for (let x = 8; x < 120; x += 20) {
        ctx.fillStyle = ((x + y) % 3 === 0) ? "rgba(254,249,195,0.65)" : "rgba(186,230,253,0.45)";
        ctx.fillRect(x, y, 14, 10);
      }
    }
    return new THREE.CanvasTexture(c);
  }

  function makeTurtleTowerTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#d9c293";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "rgba(120,113,108,0.28)";
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 110, 256, 18);
    for (let i = 0; i < 3; i += 1) {
      const ax = 36 + i * 74;
      ctx.fillStyle = "#3b2f26";
      ctx.fillRect(ax, 46, 36, 68);
      ctx.beginPath(); ctx.arc(ax + 18, 46, 18, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = "#f5ebd6";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeGantryBannerTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 96;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, "#dc2626");
    g.addColorStop(0.5, "#f59e0b");
    g.addColorStop(1, "#dc2626");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HOAN KIEM DRAW GRAND PRIX", 256, 48);
    return new THREE.CanvasTexture(c);
  }

  function makeCheckeredTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 64;
    const ctx = c.getContext("2d");
    const sz = 16;
    for (let y = 0; y < 4; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#ffffff" : "#0f172a";
        ctx.fillRect(x * sz, y * sz, sz, sz);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeBoostPadTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#0284c7");
    g.addColorStop(0.5, "#22d3ee");
    g.addColorStop(1, "#facc15");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    for (let y = 52; y < 240; y += 68) {
      ctx.beginPath();
      ctx.moveTo(22, y + 26);
      ctx.lineTo(64, y - 16);
      ctx.lineTo(106, y + 26);
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeItemBoxTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, "#fde047");
    g.addColorStop(0.5, "#fb923c");
    g.addColorStop(1, "#ec4899");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 116, 116);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 84px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 64, 70);
    return new THREE.CanvasTexture(c);
  }

  function makeShadowTexture() {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, "rgba(15,23,42,0.52)");
    g.addColorStop(1, "rgba(15,23,42,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function makeStarSpriteTexture() {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    ctx.translate(32, 32);
    ctx.fillStyle = "#fde047";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 25 : 11;
      const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return new THREE.CanvasTexture(c);
  }

  function makeSweatSpriteTexture() {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#38bdf8";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 8);
    ctx.quadraticCurveTo(54, 38, 32, 56);
    ctx.quadraticCurveTo(10, 38, 32, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return new THREE.CanvasTexture(c);
  }

  // 그린 정규화 스트로크를 3D 튜브 바퀴/다리/스프링 메시로 변환!
  function buildDrawnPartMesh(normalizedStrokes, colorHex, partScale = 1.24) {
    const group = new THREE.Group();
    const mat = new THREE.MeshPhongMaterial({
      color: colorHex || "#0ea5e9",
      emissive: colorHex || "#0ea5e9",
      emissiveIntensity: 0.20,
      shininess: 80,
    });
    const jointMat = new THREE.MeshPhongMaterial({ color: "#fef08a", shininess: 95 });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.42, 12), jointMat);
    hub.rotation.z = Math.PI * 0.5;
    group.add(hub);

    const strokes = Array.isArray(normalizedStrokes) && normalizedStrokes.length
      ? normalizedStrokes
      : [[{ x: -1, y: 0 }, { x: 1, y: 0 }]];
    const segGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.0, 8);
    const dotGeo = new THREE.SphereGeometry(0.17, 8, 6);
    const upVec = new THREE.Vector3(0, 1, 0);

    for (const stroke of strokes) {
      if (!stroke || stroke.length < 2) continue;
      for (let i = 0; i < stroke.length; i += 1) {
        const p = stroke[i];
        const pz = p.x * partScale;
        const py = -p.y * partScale;
        if (i === 0 || i === stroke.length - 1 || i % 3 === 0) {
          const cap = new THREE.Mesh(dotGeo, mat);
          cap.position.set(0, py, pz);
          group.add(cap);
        }
        if (i > 0) {
          const prev = stroke[i - 1];
          const p1 = new THREE.Vector3(0, -prev.y * partScale, prev.x * partScale);
          const p2 = new THREE.Vector3(0, py, pz);
          const dir = new THREE.Vector3().subVectors(p2, p1);
          const len = dir.length();
          if (len < 0.02) continue;
          const seg = new THREE.Mesh(segGeo, mat);
          seg.position.copy(p1).addScaledVector(dir, 0.5);
          seg.scale.set(1, len, 1);
          seg.quaternion.setFromUnitVectors(upVec, dir.clone().normalize());
          group.add(seg);
        }
      }
    }
    return group;
  }

  class DrawKartRenderer3D {
    constructor(canvas, track, cfg) {
      this.canvas = canvas;
      this.track = track;
      this.cfg = cfg;
      this.ready = false;
      this.racerRigs = new Map();
      this.boxSlots = [];
      this.projMeshes = [];
      this.hazardMeshes = [];
      this.textures = {};
      this.envGroup = null;
      this.waterTex = null;
      this.camPos = new THREE.Vector3(0, 12, 20);
      this.camLook = new THREE.Vector3(0, 2, 0);
      this.camInit = false;

      this._initThree();
      if (this.ready) {
        this._preloadDriverTextures();
        this.rebuildEnvironment();
        this._buildTrack();
        this._buildDynamicPools();
      }
    }

    _initThree() {
      if (!window.THREE) return;
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color("#93c5fd");
        this.scene.fog = new THREE.Fog("#bae6fd", 180, 520);

        this.camera = new THREE.PerspectiveCamera(67, 16 / 9, 0.4, 720);
        // 따뜻한 하노이 오후 조명 (배경·건물·탈것·꼬룡이 색감 통일!)
        const hemi = new THREE.HemisphereLight("#fffbeb", "#4ade80", 0.92);
        this.scene.add(hemi);
        const sun = new THREE.DirectionalLight("#fff7ed", 1.02);
        sun.position.set(140, 210, 110);
        this.scene.add(sun);
        const rim = new THREE.DirectionalLight("#93c5fd", 0.34);
        rim.position.set(-120, 75, -130);
        this.scene.add(rim);

        this.shadowTex = makeShadowTexture();
        this.starTex = makeStarSpriteTexture();
        this.sweatTex = makeSweatSpriteTexture();
        this.ready = true;
        this.resize();
      } catch (_err) {
        this.ready = false;
      }
    }

    resize() {
      if (!this.ready) return;
      const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
      const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    }

    _preloadDriverTextures() {
      const loader = new THREE.TextureLoader();
      for (const r of (this.cfg.racers || [])) {
        const loadKey = (k, path) => {
          if (!path) return;
          const tex = loader.load(path);
          tex.needsUpdate = true;
          this.textures[k] = tex;
        };
        loadKey(`front_${r.id}`, r.imagePath);
        loadKey(`back_${r.id}`, r.backImagePath || r.imagePath);
      }
    }

    rebuildEnvironment() {
      if (!this.ready) return;
      if (this.envGroup) {
        this.scene.remove(this.envGroup);
        this.envGroup = null;
      }
      const env = this.cfg.environment || {};
      const isHanoi = env.preset !== "meadow_rainbow";
      this.envGroup = new THREE.Group();
      this.scene.add(this.envGroup);
      this.waterTex = null;

      // 1) 하늘 돔 + 따뜻한 태양 + 구름
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(620, 22, 14),
        new THREE.MeshBasicMaterial({ map: makeSkyTexture(isHanoi), side: THREE.BackSide, fog: false })
      );
      this.envGroup.add(sky);

      const sunDisc = new THREE.Mesh(
        new THREE.SphereGeometry(24, 14, 10),
        new THREE.MeshBasicMaterial({ color: "#fef08a", fog: false })
      );
      sunDisc.position.set(290, 230, -260);
      this.envGroup.add(sunDisc);

      const cloudMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        const r = 215 + (i % 3) * 70;
        const cg = new THREE.Group();
        cg.position.set(Math.cos(a) * r, 72 + (i % 4) * 14, Math.sin(a) * r);
        const c1 = new THREE.Mesh(new THREE.SphereGeometry(12, 8, 6), cloudMat);
        const c2 = new THREE.Mesh(new THREE.SphereGeometry(9, 8, 6), cloudMat);
        c2.position.set(9.5, -1.5, 2);
        const c3 = new THREE.Mesh(new THREE.SphereGeometry(8.5, 8, 6), cloudMat);
        c3.position.set(-9.5, -2, -1);
        cg.add(c1, c2, c3);
        this.envGroup.add(cg);
      }

      // 2) 질감 있는 공원 잔디 지면
      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(1600, 1600),
        new THREE.MeshLambertMaterial({ map: makeGrassTexture(isHanoi) })
      );
      grass.rotation.x = -Math.PI * 0.5;
      grass.position.y = -0.34;
      this.envGroup.add(grass);

      // 다층 열대수/수양버들 헬퍼
      const addTree = (x, z, scale = 1.0, isWillow = false) => {
        if (env.treesEnabled === false) return;
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32 * scale, 0.58 * scale, 3.8 * scale, 7),
          new THREE.MeshLambertMaterial({ color: "#6b4423" })
        );
        trunk.position.y = 1.9 * scale;
        const c1 = new THREE.Mesh(
          new THREE.DodecahedronGeometry((isWillow ? 2.8 : 2.5) * scale, 1),
          new THREE.MeshLambertMaterial({ color: isWillow ? "#16a34a" : "#15803d" })
        );
        c1.scale.set(1.0, isWillow ? 1.32 : 0.9, 1.0);
        c1.position.y = (isWillow ? 4.4 : 4.7) * scale;
        const c2 = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.9 * scale, 0),
          new THREE.MeshLambertMaterial({ color: "#22c55e" })
        );
        c2.position.set(1.2 * scale, 5.4 * scale, 0.6 * scale);
        const c3 = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.65 * scale, 0),
          new THREE.MeshLambertMaterial({ color: "#4ade80" })
        );
        c3.position.set(-1.1 * scale, 5.1 * scale, -0.7 * scale);
        g.add(trunk, c1, c2, c3);
        this.envGroup.add(g);
      };

      // 3) 에메랄드 호안끼엠 호수 + 화강암 제방 + 연꽃 + 백조 보트 (kkoryong_kart 재활용!)
      if (env.lakeEnabled !== false && this.track.lakePoly && this.track.lakePoly.length >= 3) {
        const shape = new THREE.Shape();
        this.track.lakePoly.forEach((pt, idx) => {
          if (idx === 0) shape.moveTo(pt.x, -pt.z);
          else shape.lineTo(pt.x, -pt.z);
        });
        shape.closePath();

        this.waterTex = makeWaterTexture();
        const lakeMesh = new THREE.Mesh(
          new THREE.ShapeGeometry(shape),
          new THREE.MeshPhongMaterial({
            map: this.waterTex,
            color: "#14b8a6",
            emissive: "#0f766e",
            emissiveIntensity: 0.22,
            shininess: 110,
            specular: "#ccfbf1",
          })
        );
        lakeMesh.rotation.x = -Math.PI * 0.5;
        lakeMesh.position.y = -0.14;
        this.envGroup.add(lakeMesh);

        const bankMat = new THREE.MeshLambertMaterial({ color: "#b8b2a6" });
        const lp = this.track.lakePoly;
        for (let i = 0; i < lp.length; i += 1) {
          const a = lp[i];
          const b = lp[(i + 1) % lp.length];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const len = Math.hypot(dx, dz);
          if (len < 0.5) continue;
          const wall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, len + 1.0), bankMat);
          wall.position.set((a.x + b.x) * 0.5, -0.06, (a.z + b.z) * 0.5);
          wall.rotation.y = Math.atan2(dx, dz);
          this.envGroup.add(wall);
        }

        // 연꽃 & 백조 보트
        const lilyMat = new THREE.MeshLambertMaterial({ color: "#15803d" });
        const lotusMat = new THREE.MeshLambertMaterial({ color: "#f472b6" });
        for (const sp of [{ x: -12, z: -26 }, { x: 14, z: -60 }, { x: -16, z: 30 }, { x: 14, z: 62 }]) {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.12, 10), lilyMat);
          pad.position.set(sp.x, -0.04, sp.z);
          const flower = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.75, 6), lotusMat);
          flower.position.set(sp.x + 0.4, 0.35, sp.z);
          this.envGroup.add(pad, flower);
        }
        const boatMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
        const beakMat = new THREE.MeshLambertMaterial({ color: "#f97316" });
        for (const bp of [{ x: -15, z: -6, yaw: 0.6 }, { x: 16, z: 38, yaw: -1.1 }]) {
          const boat = new THREE.Group();
          boat.position.set(bp.x, 0.15, bp.z);
          boat.rotation.y = bp.yaw;
          const hull = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), boatMat);
          hull.scale.set(0.8, 0.55, 1.45);
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.8, 8), boatMat);
          neck.position.set(0, 1.1, 1.25);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), boatMat);
          head.position.set(0, 2.05, 1.35);
          const beak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 6), beakMat);
          beak.rotation.x = Math.PI * 0.5;
          beak.position.set(0, 1.98, 1.82);
          boat.add(hull, neck, head, beak);
          this.envGroup.add(boat);
        }
      }

      if (!isHanoi) {
        // 초원 공원 모드 선택 시: 외곽 나무만 깔끔 배치
        const pts = this.track.points;
        for (let i = 0; i < pts.length; i += 14) {
          const p = pts[i];
          addTree(p.x + p.rx * (this.track.halfWidth + 24), p.z + p.rz * (this.track.halfWidth + 24), 1.15, false);
        }
        return;
      }

      // 4) 하노이 공공 랜드마크 5종 (거북탑·응옥선&테훅다리·붓탑·분수·리타이또 정자 — 상업 로고 0%!)
      if (env.landmarksEnabled !== false) {
        const turtleTex = makeTurtleTowerTexture();
        for (const lm of (this.track.landmarks || [])) {
          if (lm.type === "turtle_tower") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(15.0, 16.8, 1.4, 18), new THREE.MeshLambertMaterial({ color: "#9ca3af" }));
            stoneBase.position.y = 0.2;
            const islet = new THREE.Mesh(new THREE.CylinderGeometry(14.0, 14.8, 0.85, 18), new THREE.MeshLambertMaterial({ color: "#22c55e" }));
            islet.position.y = 0.92;
            const tierMat = new THREE.MeshLambertMaterial({ map: turtleTex });
            const eaveMat = new THREE.MeshLambertMaterial({ color: "#9a3412" });
            const t1 = new THREE.Mesh(new THREE.BoxGeometry(10.2, 5.0, 7.4), tierMat); t1.position.y = 3.7;
            const e1 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.65, 8.6), eaveMat); e1.position.y = 6.4;
            const t2 = new THREE.Mesh(new THREE.BoxGeometry(8.0, 4.0, 5.6), tierMat); t2.position.y = 8.6;
            const e2 = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.55, 6.8), eaveMat); e2.position.y = 10.8;
            const t3 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.0, 3.8), tierMat); t3.position.y = 12.6;
            const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.2, 4), eaveMat);
            roof.rotation.y = Math.PI / 4; roof.position.y = 15.6;
            const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.1, 6), new THREE.MeshLambertMaterial({ color: "#facc15" }));
            spire.position.y = 17.8;
            g.add(stoneBase, islet, t1, e1, t2, e2, t3, roof, spire);
            this.envGroup.add(g);
            addTree(lm.x - 9.5, lm.z + 4, 1.0, true);
            addTree(lm.x + 9.5, lm.z - 5, 0.92, true);
          } else if (lm.type === "ngoc_son") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const stoneRim = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 17.0, 1.3, 18), new THREE.MeshLambertMaterial({ color: "#a8a29e" }));
            stoneRim.position.y = 0.2;
            const island = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 15.4, 0.85, 18), new THREE.MeshLambertMaterial({ color: "#15803d" }));
            island.position.y = 0.92;
            const wallMat = new THREE.MeshLambertMaterial({ color: "#fef3c7" });
            const redRoofMat = new THREE.MeshLambertMaterial({ color: "#b91c1c" });
            const temple1 = new THREE.Mesh(new THREE.BoxGeometry(12.0, 5.0, 8.8), wallMat); temple1.position.y = 3.6;
            const roof1 = new THREE.Mesh(new THREE.ConeGeometry(10.4, 3.0, 4), redRoofMat); roof1.rotation.y = Math.PI / 4; roof1.position.y = 7.6;
            const temple2 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.0, 5.8), wallMat); temple2.position.y = 9.4;
            const roof2 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.6, 4), redRoofMat); roof2.rotation.y = Math.PI / 4; roof2.position.y = 12.1;
            g.add(stoneRim, island, temple1, roof1, temple2, roof2);

            const bridgeMat = new THREE.MeshLambertMaterial({ color: "#dc2626" });
            const lanternMat = new THREE.MeshBasicMaterial({ color: "#fde047" });
            for (let s = 0; s < 9; s += 1) {
              const frac = s / 8;
              const bx = 11.0 + frac * 19.5;
              const by = 1.0 + Math.sin(frac * Math.PI) * 2.5;
              const seg = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.52, 3.5), bridgeMat);
              seg.position.set(bx, by, 0);
              const railL = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.95, 0.25), bridgeMat); railL.position.set(bx, by + 0.65, -1.6);
              const railR = railL.clone(); railR.position.z = 1.6;
              g.add(seg, railL, railR);
              if (s % 2 === 1) {
                const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.30, 6, 6), lanternMat); l1.position.set(bx, by + 1.45, -1.6);
                const l2 = l1.clone(); l2.position.z = 1.6;
                g.add(l1, l2);
              }
            }
            this.envGroup.add(g);
          } else if (lm.type === "pen_tower") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8, 0), new THREE.MeshLambertMaterial({ color: "#78716c" })); rock.position.y = 1.6;
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.45, 11.8, 6), new THREE.MeshLambertMaterial({ color: "#e7e5e4" })); shaft.position.y = 8.4;
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 6), new THREE.MeshLambertMaterial({ color: "#fbbf24" })); tip.position.y = 15.8;
            g.add(rock, shaft, tip);
            this.envGroup.add(g);
          } else if (lm.type === "fountain") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const basin = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 1.3, 18), new THREE.MeshLambertMaterial({ color: "#e2e8f0" })); basin.position.y = 0.7;
            const water = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.3, 18), new THREE.MeshPhongMaterial({ color: "#38bdf8", shininess: 100 })); water.position.y = 1.35;
            const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.8, 4.4, 12), new THREE.MeshLambertMaterial({ color: "#f8fafc" })); spire.position.y = 3.4;
            const spray = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.78 })); spray.position.y = 6.2;
            g.add(basin, water, spire, spray);
            this.envGroup.add(g);
          } else if (lm.type === "monument") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const base = new THREE.Mesh(new THREE.BoxGeometry(13, 1.0, 13), new THREE.MeshLambertMaterial({ color: "#d6d3d1" })); base.position.y = 0.5;
            const body = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.0, 6.0, 8), new THREE.MeshLambertMaterial({ color: "#f59e0b" })); body.position.y = 4.0;
            const roof1 = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.0, 8), new THREE.MeshLambertMaterial({ color: "#b91c1c" })); roof1.position.y = 8.4;
            g.add(base, body, roof1);
            this.envGroup.add(g);
          }
        }
      }

      // 5) 하노이 구시가지 콜로니얼 건물 + 스카이라인 타워 (★ 벽 없는 포용 코스: buildingOffsetFromRoad=23u 넉넉히 이격!)
      if (env.buildingsEnabled !== false) {
        const facadeMaterials = [
          new THREE.MeshLambertMaterial({ map: makeBuildingFacadeTexture("#f5d77f", "#dc2626", "#fffbeb") }),
          new THREE.MeshLambertMaterial({ map: makeBuildingFacadeTexture("#f3ead8", "#0284c7", "#ffffff") }),
          new THREE.MeshLambertMaterial({ map: makeBuildingFacadeTexture("#f1c3a1", "#15803d", "#fff7ed") }),
          new THREE.MeshLambertMaterial({ map: makeBuildingFacadeTexture("#d2eadf", "#ea580c", "#f8fafc") }),
        ];
        const roofMats = [
          new THREE.MeshLambertMaterial({ color: "#9a3412" }),
          new THREE.MeshLambertMaterial({ color: "#b91c1c" }),
          new THREE.MeshLambertMaterial({ color: "#7c2d12" }),
          new THREE.MeshLambertMaterial({ color: "#475569" }),
        ];
        const balconyMat = new THREE.MeshLambertMaterial({ color: "#f8fafc" });
        const towerMats = [
          new THREE.MeshLambertMaterial({ map: makeModernTowerTexture("#64748b") }),
          new THREE.MeshLambertMaterial({ map: makeModernTowerTexture("#3b82f6") }),
          new THREE.MeshLambertMaterial({ map: makeModernTowerTexture("#0284c7") }),
        ];

        const bOffset = this.track.halfWidth + (Number(env.buildingOffsetFromRoad) || 23.0);
        const pts = this.track.points;
        const step = 8;
        for (let i = 0; i < pts.length; i += step) {
          const p = pts[i];
          const bx = p.x + p.rx * bOffset;
          const bz = p.z + p.rz * bOffset;

          let skip = false;
          for (const lm of (this.track.landmarks || [])) {
            if (Math.hypot(bx - lm.x, bz - lm.z) < 16) { skip = true; break; }
          }
          if (!skip) {
            const idx = (i / step) | 0;
            const w = 9.0 + (idx % 4) * 1.6;
            const h = 13.0 + ((idx * 5) % 9);
            const d = 10.2 + (idx % 3) * 1.4;
            const house = new THREE.Group();
            house.position.set(bx, 0, bz);
            house.rotation.y = p.yaw;

            const wall = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), facadeMaterials[idx % facadeMaterials.length]);
            wall.position.y = h * 0.5;
            const cornice = new THREE.Mesh(new THREE.BoxGeometry(d + 1.0, 0.7, w + 1.0), balconyMat);
            cornice.position.y = h + 0.1;
            const balc = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, w * 0.76), balconyMat);
            balc.position.set(-d * 0.5 - 0.5, h * 0.52, 0);
            const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 4.0, 4), roofMats[idx % roofMats.length]);
            roof.rotation.y = Math.PI / 4;
            roof.position.y = h + 2.3;
            house.add(wall, cornice, balc, roof);
            this.envGroup.add(house);
          }

          if (i % 24 === 0) {
            const tidx = (i / 24) | 0;
            const tx = p.x + p.rx * (bOffset + 34 + (tidx % 3) * 10);
            const tz = p.z + p.rz * (bOffset + 34 + (tidx % 3) * 10);
            const tw = 16 + (tidx % 4) * 4;
            const th = 36 + ((tidx * 13) % 34);
            const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), towerMats[tidx % towerMats.length]);
            tower.position.set(tx, th * 0.5, tz);
            tower.rotation.y = p.yaw;
            this.envGroup.add(tower);
          }

          // 호숫가 수양버들 (도로에서 충분히 떨어진 호수 가장자리!)
          if (i % 16 === 0) {
            const lx = p.x - p.rx * (this.track.halfWidth + 8.5);
            const lz = p.z - p.rz * (this.track.halfWidth + 8.5);
            addTree(lx, lz, 0.95 + (i % 3) * 0.14, true);
          }
        }
      }
    }

    _buildTrack() {
      const pts = this.track.points;
      const n = pts.length;
      const hw = this.track.halfWidth;
      const sw = hw + this.track.shoulderWidth;

      // 1) 하노이 화강암 산책 보도 (벽/가드레일 0%!)
      const sVerts = [], sUvs = [], sIdx = [];
      for (let i = 0; i <= n; i += 1) {
        const p = pts[i % n];
        const v = (i / n) * (this.track.totalLength / 6);
        sVerts.push(p.x - p.rx * sw, -0.02, p.z - p.rz * sw);
        sVerts.push(p.x + p.rx * sw, -0.02, p.z + p.rz * sw);
        sUvs.push(0, v, 4, v);
        if (i < n) {
          const b = i * 2;
          sIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute("position", new THREE.Float32BufferAttribute(sVerts, 3));
      sGeo.setAttribute("uv", new THREE.Float32BufferAttribute(sUvs, 2));
      sGeo.setIndex(sIdx);
      sGeo.computeVertexNormals();
      this.scene.add(new THREE.Mesh(sGeo, new THREE.MeshLambertMaterial({ map: makeSidewalkTexture() })));

      // 2) 메인 아스팔트 도로 리본
      const rVerts = [], rUvs = [], rIdx = [];
      for (let i = 0; i <= n; i += 1) {
        const p = pts[i % n];
        const v = (i / n) * (this.track.totalLength / 16);
        rVerts.push(p.x - p.rx * hw, 0.02, p.z - p.rz * hw);
        rVerts.push(p.x + p.rx * hw, 0.02, p.z + p.rz * hw);
        rUvs.push(0, v, 1, v);
        if (i < n) {
          const b = i * 2;
          rIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute("position", new THREE.Float32BufferAttribute(rVerts, 3));
      rGeo.setAttribute("uv", new THREE.Float32BufferAttribute(rUvs, 2));
      rGeo.setIndex(rIdx);
      rGeo.computeVertexNormals();
      this.scene.add(new THREE.Mesh(rGeo, new THREE.MeshLambertMaterial({ map: makeRoadTexture() })));

      // 3) 스타트/피니시 라인 & 하노이 그랑프리 아치
      const sp = this.track.sampleAtT(0);
      const startLine = new THREE.Mesh(new THREE.PlaneGeometry(this.track.roadWidth - 0.8, 4.4), new THREE.MeshBasicMaterial({ map: makeCheckeredTexture() }));
      startLine.rotation.x = -Math.PI * 0.5;
      startLine.rotation.z = -sp.yaw;
      startLine.position.set(sp.x, 0.06, sp.z);
      this.scene.add(startLine);

      const arch = new THREE.Group();
      arch.position.set(sp.x, 0, sp.z);
      arch.rotation.y = sp.yaw;
      const pilMat = new THREE.MeshLambertMaterial({ color: "#dc2626" });
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 11.5, 8), pilMat);
      pL.position.set(-(hw + 2.6), 5.75, 0);
      const pR = pL.clone(); pR.position.x = hw + 2.6;
      const banner = new THREE.Mesh(new THREE.BoxGeometry((hw + 2.8) * 2, 2.5, 0.9), new THREE.MeshBasicMaterial({ map: makeGantryBannerTexture() }));
      banner.position.set(0, 10.6, 0);
      arch.add(pL, pR, banner);
      this.scene.add(arch);

      // 4) 부스트 패드
      const padMat = new THREE.MeshBasicMaterial({ map: makeBoostPadTexture(), transparent: true, opacity: 0.94 });
      for (const pad of this.track.boostPads) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(pad.width, pad.length), padMat);
        m.rotation.x = -Math.PI * 0.5;
        m.rotation.z = -pad.yaw;
        m.position.set(pad.x, 0.07, pad.z);
        this.scene.add(m);
      }

      // 5) 폰에서도 확! 눈에 띄는 대형 빛나는 아이템 박스 + 바닥 황금 링
      const boxTex = makeItemBoxTexture();
      const boxSz = (this.cfg.race && this.cfg.race.itemBoxes && this.cfg.race.itemBoxes.boxScale) || 2.65;
      const boxGeo = new THREE.BoxGeometry(boxSz, boxSz, boxSz);
      const ringGeo = new THREE.RingGeometry(boxSz * 0.62, boxSz * 0.85, 20);
      ringGeo.rotateX(-Math.PI * 0.5);
      for (const b of this.track.itemBoxes) {
        const g = new THREE.Group();
        g.position.set(b.x, 0, b.z);
        const cube = new THREE.Mesh(
          boxGeo,
          new THREE.MeshPhongMaterial({ map: boxTex, emissive: "#f59e0b", emissiveIntensity: 0.36, shininess: 110 })
        );
        cube.position.y = 2.05;
        const glowRing = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })
        );
        glowRing.position.y = 0.09;
        g.add(cube, glowRing);
        this.scene.add(g);
        this.boxSlots.push({ group: g, cube, glowRing });
      }
    }

    _buildDynamicPools() {
      const pGeo = new THREE.SphereGeometry(1.05, 10, 8);
      for (let i = 0; i < 18; i += 1) {
        const mat = new THREE.MeshPhongMaterial({ color: "#ef4444", emissive: "#f97316", emissiveIntensity: 0.4 });
        const m = new THREE.Mesh(pGeo, mat);
        m.visible = false;
        this.scene.add(m);
        this.projMeshes.push({ mesh: m, mat });
      }
      const hGeo = new THREE.CylinderGeometry(1.45, 1.65, 0.9, 10);
      for (let i = 0; i < 28; i += 1) {
        const mat = new THREE.MeshPhongMaterial({ color: "#84cc16" });
        const m = new THREE.Mesh(hGeo, mat);
        m.visible = false;
        this.scene.add(m);
        this.hazardMeshes.push({ mesh: m, mat });
      }
    }

    ensureRacerRig(racer) {
      let rig = this.racerRigs.get(racer.id);
      if (rig && rig.drawSignature === racer.drawSignature) return rig;

      if (rig) {
        this.scene.remove(rig.root);
        this.racerRigs.delete(racer.id);
      }

      const vCfg = this.cfg.vehicle || {};
      const overallScale = Number(vCfg.overallScale) || 1.08;
      const partScale = Number(vCfg.drawnPartScale) || 1.24;

      const root = new THREE.Group();
      root.scale.setScalar(overallScale);

      // 지면 그림자
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 4.6),
        new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false })
      );
      sh.rotation.x = -Math.PI * 0.5;
      sh.position.y = 0.08;
      root.add(sh);

      // 탈것 본체 + 그린 바퀴/다리 그룹
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      const mainMat = new THREE.MeshPhongMaterial({ color: racer.racerCfg.chassisColor || "#22c55e", shininess: 85 });
      const trimMat = new THREE.MeshPhongMaterial({ color: racer.racerCfg.trimColor || "#facc15", shininess: 90 });
      const darkMat = new THREE.MeshLambertMaterial({ color: "#1e293b" });

      // 섀시 + 푹신한 안장 + 등받이 + 발판 (꼬룡이가 제대로 앉아 타는 구조!)
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 2.85), mainMat);
      deck.position.set(0, 1.25, 0);
      const frontNose = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.44, 0.92), trimMat);
      frontNose.position.set(0, 1.22, 1.62);
      const seatPad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.30, 14), new THREE.MeshPhongMaterial({ color: "#fef08a", shininess: 65 }));
      seatPad.position.set(0, 1.56, -0.10);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.78, 0.26), darkMat);
      seatBack.position.set(0, 1.92, -0.92);
      seatBack.rotation.x = -0.22;
      bodyGroup.add(deck, frontNose, seatPad, seatBack);

      // 앞쪽 조향 핸들바 (회전 연동 — 탑승 일체감 극대화!)
      const handlePivot = new THREE.Group();
      handlePivot.position.set(0, 1.62, 0.92);
      if (vCfg.handlebarsEnabled !== false) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 8), darkMat);
        stem.position.set(0, 0.38, -0.05);
        stem.rotation.x = -0.35;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.55, 8), new THREE.MeshPhongMaterial({ color: "#f8fafc", shininess: 90 }));
        bar.rotation.z = Math.PI * 0.5;
        bar.position.set(0, 0.80, -0.24);
        const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 8), trimMat);
        gripL.rotation.z = Math.PI * 0.5; gripL.position.set(-0.78, 0.80, -0.24);
        const gripR = gripL.clone(); gripR.position.x = 0.78;
        handlePivot.add(stem, bar, gripL, gripR);
      }
      bodyGroup.add(handlePivot);

      // 좌/우 차축 + 플레이어가 그린 3D 바퀴/다리/스프링!
      const shapeColor = (racer.shapeCfg && racer.shapeCfg.color) || racer.racerCfg.strokeColor || "#0ea5e9";
      const axleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.25, 8), darkMat);
      axleBar.rotation.z = Math.PI * 0.5;
      axleBar.position.set(0, 1.10, 0);
      bodyGroup.add(axleBar);

      const wheelGroupL = buildDrawnPartMesh(racer.normalizedStrokes, shapeColor, partScale);
      wheelGroupL.position.set(-1.62, 1.10, 0);
      const wheelGroupR = buildDrawnPartMesh(racer.normalizedStrokes, shapeColor, partScale);
      wheelGroupR.position.set(1.62, 1.10, 0);
      bodyGroup.add(wheelGroupL, wheelGroupR);

      // 부스트 불꽃
      const flameMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.68, 2.7, 8),
        new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.92 })
      );
      flameMesh.rotation.x = -Math.PI * 0.5;
      flameMesh.position.set(0, 1.28, -2.55);
      flameMesh.visible = false;
      bodyGroup.add(flameMesh);

      // ★ 독립 래그돌/탑승 드라이버 그룹 (평소엔 안장에 착! 앉고, 넘어지면 래그돌로 데굴 떨어졌다 기어올라 복귀!)
      const driverGroup = new THREE.Group();
      root.add(driverGroup);

      const drvTex = this.textures[`back_${racer.id}`] || this.textures[`front_${racer.id}`];
      const drvScale = Number(vCfg.driverScale) || 3.15;
      const outScale = Number(vCfg.driverOutlineScale) || 1.09;

      // 고대비 다크 외곽선 (폰에서 배경 건물/하늘과 또렷하게 분리!)
      const drvOutMat = new THREE.SpriteMaterial({
        map: drvTex || null,
        color: "#090d16",
        transparent: true,
        opacity: 0.82,
        alphaTest: 0.08,
        depthWrite: false,
      });
      const drvOutlineSprite = new THREE.Sprite(drvOutMat);
      drvOutlineSprite.center.set(0.5, 0.14);
      drvOutlineSprite.scale.set(drvScale * outScale, drvScale * 1.06 * outScale, 1);
      drvOutlineSprite.position.set(0, -drvScale * (outScale - 1) * 0.36, 0);
      drvOutlineSprite.renderOrder = 8;
      drvOutlineSprite.visible = vCfg.driverOutlineEnabled !== false;
      driverGroup.add(drvOutlineSprite);

      const drvMat = new THREE.SpriteMaterial({
        map: drvTex || null,
        transparent: true,
        alphaTest: 0.08,
      });
      const drvSprite = new THREE.Sprite(drvMat);
      drvSprite.center.set(0.5, 0.14);
      drvSprite.scale.set(drvScale, drvScale * 1.06, 1);
      drvSprite.renderOrder = 9;
      driverGroup.add(drvSprite);

      // 💫 3D 뱅글뱅글 황금 어지러움 별 3개 (래그돌 낙상 & 어지러움 코믹 연출!)
      const dizzyGroup = new THREE.Group();
      dizzyGroup.position.set(0, drvScale * 0.98, 0);
      dizzyGroup.visible = false;
      for (let s = 0; s < 3; s += 1) {
        const a = (Math.PI * 2 * s) / 3;
        const stSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.starTex, transparent: true, depthWrite: false }));
        stSp.scale.set(0.75, 0.75, 1);
        stSp.position.set(Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05);
        stSp.renderOrder = 12;
        dizzyGroup.add(stSp);
      }
      driverGroup.add(dizzyGroup);

      // 💦 당황 땀방울 2개 ("어어어~" 기우뚱할 때 좌우로 파닥!)
      const panicGroup = new THREE.Group();
      panicGroup.position.set(0, drvScale * 0.72, 0);
      panicGroup.visible = false;
      const swL = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sweatTex, transparent: true, depthWrite: false }));
      swL.scale.set(0.58, 0.58, 1); swL.position.set(-1.15, 0.15, 0); swL.renderOrder = 12;
      const swR = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sweatTex, transparent: true, depthWrite: false }));
      swR.scale.set(0.58, 0.58, 1); swR.position.set(1.15, 0.25, 0); swR.renderOrder = 12;
      panicGroup.add(swL, swR);
      driverGroup.add(panicGroup);

      // 비눗방울 쉴드
      const shieldMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.75, 16, 12),
        new THREE.MeshPhongMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.32, shininess: 120, depthWrite: false })
      );
      shieldMesh.position.set(0, 2.15, 0);
      shieldMesh.renderOrder = 11;
      shieldMesh.visible = false;
      bodyGroup.add(shieldMesh);

      this.scene.add(root);
      rig = {
        root,
        bodyGroup,
        handlePivot,
        wheelGroupL,
        wheelGroupR,
        driverGroup,
        drvSprite,
        drvOutlineSprite,
        drvMat,
        drvOutMat,
        dizzyGroup,
        panicGroup,
        shieldMesh,
        flameMesh,
        drawSignature: racer.drawSignature,
      };
      this.racerRigs.set(racer.id, rig);
      return rig;
    }

    render(engine, dtSec) {
      if (!this.ready) return;
      const now = performance.now() * 0.001;
      const vCfg = this.cfg.vehicle || {};
      const cCfg = this.cfg.comedy || {};

      if (this.waterTex) {
        this.waterTex.offset.x = (now * 0.014) % 1;
        this.waterTex.offset.y = (now * 0.009) % 1;
      }

      // 아이템 박스 회전 + 바닥 링 펄스
      for (let i = 0; i < this.track.itemBoxes.length; i += 1) {
        const b = this.track.itemBoxes[i];
        const slot = this.boxSlots[i];
        if (!slot) continue;
        slot.group.visible = b.active;
        if (b.active) {
          slot.cube.rotation.y = now * 2.3 + b.phase;
          slot.cube.rotation.x = Math.sin(now * 2.6 + b.phase) * 0.24;
          slot.cube.position.y = 2.05 + Math.sin(now * 3.5 + b.phase) * 0.36;
          const rp = 1 + Math.sin(now * 5 + b.phase) * 0.1;
          slot.glowRing.scale.setScalar(rp);
        }
      }

      const seatX = Number(vCfg.seatOffsetX) || 0;
      const seatY = Number(vCfg.seatOffsetY) || 1.48;
      const seatZ = Number(vCfg.seatOffsetZ) || -0.08;

      for (const r of engine.racers) {
        const rig = this.ensureRacerRig(r);
        rig.root.position.set(r.x, 0, r.z);
        rig.root.rotation.y = r.yaw + r.visualSlipYaw;

        const hopY = Math.max(0, r.hopY + r.driftHopY);
        rig.bodyGroup.position.y = hopY;

        // 핸들바 조향 연동
        if (rig.handlePivot) {
          rig.handlePivot.rotation.y = r.steerValue * 0.45;
        }

        // 탈것 기울임 / 뒤집힘 / 스핀
        if (r.fallState === "falling") {
          const p = 1 - Math.max(0, r.fallTimer / Math.max(0.1, r.fallMax));
          rig.bodyGroup.rotation.z = Math.sin(p * Math.PI) * (r.fallDir || 1) * 1.48;
          rig.bodyGroup.rotation.x = Math.sin(p * Math.PI * 2) * 0.22;
          rig.bodyGroup.rotation.y = 0;
        } else if (r.fallState === "climbing") {
          const p = 1 - Math.max(0, r.climbTimer / Math.max(0.1, r.climbMax));
          // 탈것이 벌떡 바로 서며 살짝 들썩!
          rig.bodyGroup.rotation.z = (1 - p) * (r.fallDir || 1) * 0.38;
          rig.bodyGroup.rotation.x = 0;
          rig.bodyGroup.rotation.y = 0;
        } else if (r.spinTimer > 0) {
          rig.bodyGroup.rotation.y = r.spinTimer * 14.0;
          rig.bodyGroup.rotation.z = Math.sin(now * 22) * 0.32;
          rig.bodyGroup.rotation.x = 0;
        } else {
          rig.bodyGroup.rotation.y = 0;
          rig.bodyGroup.rotation.z = r.wobbleRoll;
          rig.bodyGroup.rotation.x = r.wobblePitch;
        }

        // ★ 모양별 3D 바퀴/다리/스프링 구동
        const style = (r.shapeCfg && r.shapeCfg.spinStyle) || "roll";
        if (style === "stride") {
          rig.wheelGroupL.rotation.x = r.wheelSpin;
          rig.wheelGroupR.rotation.x = r.wheelSpin + Math.PI;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        } else if (style === "bounce") {
          const stretch = 1 + Math.sin(r.wobblePhase * 2) * 0.28;
          const squash = 1 / Math.sqrt(Math.max(0.65, stretch));
          rig.wheelGroupL.rotation.x = Math.sin(r.wobblePhase) * 0.35;
          rig.wheelGroupR.rotation.x = -Math.sin(r.wobblePhase) * 0.35;
          rig.wheelGroupL.scale.set(squash, stretch, squash);
          rig.wheelGroupR.scale.set(squash, stretch, squash);
        } else if (style === "chaos") {
          rig.wheelGroupL.rotation.x = r.wheelSpin * 1.15;
          rig.wheelGroupR.rotation.x = r.wheelSpin * 0.82 + 1.3;
          rig.wheelGroupL.rotation.z = Math.sin(r.wobblePhase * 1.4) * 0.24;
          rig.wheelGroupR.rotation.z = -Math.sin(r.wobblePhase * 1.4) * 0.24;
        } else {
          rig.wheelGroupL.rotation.x = r.wheelSpin;
          rig.wheelGroupR.rotation.x = r.wheelSpin;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        }

        // ★ 꼬룡이 탑승 vs 래그돌 떨어짐 vs 스스로 기어올라 재탑승!
        const frontTex = this.textures[`front_${r.id}`] || this.textures[`back_${r.id}`];
        const backTex = this.textures[`back_${r.id}`] || frontTex;
        const desiredTex = (r.fallState === "falling") ? frontTex : backTex;
        if (desiredTex && rig.drvMat.map !== desiredTex) {
          rig.drvMat.map = desiredTex; rig.drvMat.needsUpdate = true;
          rig.drvOutMat.map = desiredTex; rig.drvOutMat.needsUpdate = true;
        }

        if (r.fallState === "falling") {
          // 🤪 래그돌: 탈것에서 뿅! 튕겨나가 바닥에 통통 튀며 데굴데굴!
          rig.driverGroup.position.set(r.ragOffX, Math.max(0.25, r.ragOffY), r.ragOffZ);
          rig.drvMat.rotation = r.ragRotZ;
          rig.drvOutMat.rotation = r.ragRotZ;
          const sq = r.ragOffY < 0.6 ? 1.18 : 0.94;
          const drvS = Number(vCfg.driverScale) || 3.15;
          rig.drvSprite.scale.set(drvS * sq, drvS * 1.06 / sq, 1);
          const oS = Number(vCfg.driverOutlineScale) || 1.09;
          rig.drvOutlineSprite.scale.set(drvS * sq * oS, drvS * 1.06 / sq * oS, 1);
        } else if (r.fallState === "climbing") {
          // 💪 자동 복귀: 바닥에서 안장으로 통! 기어올라 재탑승!
          const p = 1 - Math.max(0, r.climbTimer / Math.max(0.1, r.climbMax));
          const ease = 1 - Math.pow(1 - p, 2);
          const hopArc = Math.sin(p * Math.PI) * 1.85;
          const cx = r.climbStartX * (1 - ease) + seatX * ease;
          const cy = r.climbStartY * (1 - ease) + (seatY + hopY) * ease + hopArc;
          const cz = r.climbStartZ * (1 - ease) + seatZ * ease;
          rig.driverGroup.position.set(cx, cy, cz);
          const scrambleRot = Math.sin(p * Math.PI * 5) * 0.28 * (1 - p);
          rig.drvMat.rotation = scrambleRot;
          rig.drvOutMat.rotation = scrambleRot;
          const drvS = Number(vCfg.driverScale) || 3.15;
          const oS = Number(vCfg.driverOutlineScale) || 1.09;
          rig.drvSprite.scale.set(drvS, drvS * 1.06, 1);
          rig.drvOutlineSprite.scale.set(drvS * oS, drvS * 1.06 * oS, 1);
        } else {
          // 🏎️ 정상 탑승: 쿠션 안장에 착! 앉아 코너·뒤뚱에 맞춰 몸 기울임!
          const bobY = Math.abs(Math.sin(r.wobblePhase)) * 0.11;
          const leanX = Math.sin(r.wobbleRoll) * 0.42;
          rig.driverGroup.position.set(seatX + leanX, seatY + hopY + bobY, seatZ);
          const maxLeanRad = ((Number(vCfg.maxLeanDeg) || 22) * Math.PI) / 180;
          const leanRot = vCfg.leanEnabled !== false
            ? Math.max(-maxLeanRad, Math.min(maxLeanRad, -r.wobbleRoll * 0.85 - r.steerValue * 0.22))
            : 0;
          const panicJitter = r.panicTimer > 0 ? Math.sin(now * 38) * 0.12 : 0;
          rig.drvMat.rotation = leanRot + panicJitter;
          rig.drvOutMat.rotation = leanRot + panicJitter;
          const drvS = Number(vCfg.driverScale) || 3.15;
          const oS = Number(vCfg.driverOutlineScale) || 1.09;
          rig.drvSprite.scale.set(drvS, drvS * 1.06, 1);
          rig.drvOutlineSprite.scale.set(drvS * oS, drvS * 1.06 * oS, 1);
        }

        // 💫 뱅글뱅글 3D 황금 별 (어지러움/낙상/복귀 직후!)
        const showDizzy = cCfg.enabled !== false && cCfg.dizzyStarsEnabled !== false && (r.dizzyTimer > 0 || r.fallState === "falling" || r.spinTimer > 0);
        rig.dizzyGroup.visible = showDizzy;
        if (showDizzy) {
          rig.dizzyGroup.rotation.y = now * 6.5;
        }

        // 💦 당황 땀방울 ("어어어~")
        const showPanic = cCfg.enabled !== false && cCfg.panicWobbleEnabled !== false && (r.panicTimer > 0 || r.fallState === "falling");
        rig.panicGroup.visible = showPanic;
        if (showPanic) {
          rig.panicGroup.position.y = (Number(vCfg.driverScale) || 3.15) * 0.72 + Math.sin(now * 24) * 0.14;
        }

        rig.shieldMesh.visible = r.shieldTimer > 0;
        if (rig.shieldMesh.visible) rig.shieldMesh.scale.setScalar(1 + Math.sin(now * 8) * 0.05);
        rig.flameMesh.visible = r.boostTimer > 0 || r.chaosSurgeTimer > 0;
        if (rig.flameMesh.visible) rig.flameMesh.scale.set(1, 0.8 + Math.sin(now * 34) * 0.35, 1);
      }

      // 투사체
      for (let i = 0; i < this.projMeshes.length; i += 1) {
        const slot = this.projMeshes[i];
        const p = engine.projectiles[i];
        if (!p) { slot.mesh.visible = false; continue; }
        slot.mesh.visible = true;
        slot.mesh.position.set(p.x, 1.4, p.z);
        slot.mesh.rotation.y = now * 8;
        slot.mat.color.set(p.color || "#ef4444");
      }

      // 함정/진흙
      for (let i = 0; i < this.hazardMeshes.length; i += 1) {
        const slot = this.hazardMeshes[i];
        const h = engine.hazards[i];
        if (!h) { slot.mesh.visible = false; continue; }
        slot.mesh.visible = true;
        slot.mesh.position.set(h.x, h.kind === "slow_zone" ? 0.14 : 0.75, h.z);
        const rScale = h.kind === "slow_zone" ? (h.radius / 1.5) : 1.05;
        slot.mesh.scale.set(rScale, h.kind === "slow_zone" ? 0.22 : 1.15, rScale);
        slot.mat.color.set(h.color || "#84cc16");
      }

      // ★ 몰입형 체이스 카메라 (눈앞에서 크게 + 전방 하노이 커브·아이템 박스 시원하게!)
      const pl = engine.player;
      if (pl) {
        const camCfg = this.cfg.camera || {};
        const boostOn = pl.boostTimer > 0 || pl.chaosSurgeTimer > 0;
        const dist = (camCfg.followDistance || 7.4) + (boostOn ? (camCfg.boostDistAdd || 1.25) : 0);
        const h = camCfg.height || 3.72;
        const fx = Math.sin(pl.yaw);
        const fz = Math.cos(pl.yaw);
        const tx = pl.x - fx * dist;
        const ty = h + Math.max(0, pl.hopY) * 0.22;
        const tz = pl.z - fz * dist;
        const lx = pl.x + fx * (camCfg.lookAheadDist || 15.0);
        const ly = camCfg.lookHeight || 2.15;
        const lz = pl.z + fz * (camCfg.lookAheadDist || 15.0);

        if (!this.camInit) {
          this.camPos.set(tx, ty, tz);
          this.camLook.set(lx, ly, lz);
          this.camInit = true;
        } else {
          const aPos = 1 - Math.exp(-(camCfg.followSmooth || 11.0) * dtSec);
          const aLook = 1 - Math.exp(-(camCfg.lookSmooth || 13.5) * dtSec);
          this.camPos.lerp(new THREE.Vector3(tx, ty, tz), aPos);
          this.camLook.lerp(new THREE.Vector3(lx, ly, lz), aLook);
        }
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camLook);

        const targetFov = (camCfg.fov || 67) + (boostOn ? (camCfg.boostFovAdd || 8.5) : 0);
        if (Math.abs(this.camera.fov - targetFov) > 0.1) {
          this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-(camCfg.fovSmooth || 7.5) * dtSec));
          this.camera.updateProjectionMatrix();
        }
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.DrawKartRenderer3D = DrawKartRenderer3D;
})();
