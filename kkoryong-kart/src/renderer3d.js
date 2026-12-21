(() => {
  "use strict";

  function makeRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");

    // Dark asphalt base
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 0, 256, 512);

    // Subtle asphalt speckle
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let i = 0; i < 650; i++) {
      ctx.fillRect((i * 73) % 256, (i * 137) % 512, 2, 2);
    }

    // Outer white lane edges
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(12, 0, 7, 512);
    ctx.fillRect(237, 0, 7, 512);

    // Red-white curb strips at extreme edges
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? "#ef4444" : "#ffffff";
      ctx.fillRect(0, y, 10, 64);
      ctx.fillRect(246, y, 10, 64);
    }

    // Center yellow dashed Vietnamese road markings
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

  function makeCheckerTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext("2d");
    const sz = 16;
    for (let y = 0; y < 64; y += sz) {
      for (let x = 0; x < 256; x += sz) {
        ctx.fillStyle = ((x / sz + y / sz) % 2 === 0) ? "#ffffff" : "#0f172a";
        ctx.fillRect(x, y, sz, sz);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeBoostPadTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#0284c7");
    grad.addColorStop(0.5, "#22d3ee");
    grad.addColorStop(1, "#facc15");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let y = 50; y <= 210; y += 75) {
      ctx.beginPath();
      ctx.moveTo(22, y + 32);
      ctx.lineTo(64, y - 16);
      ctx.lineTo(106, y + 32);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeItemBoxTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, "#fde047");
    grad.addColorStop(0.5, "#fb923c");
    grad.addColorStop(1, "#ec4899");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 84px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 64, 70);
    return new THREE.CanvasTexture(c);
  }

  function makeGantryBannerTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, "#dc2626");
    grad.addColorStop(0.5, "#f59e0b");
    grad.addColorStop(1, "#dc2626");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HOAN KIEM GRAND PRIX", 256, 48);
    return new THREE.CanvasTexture(c);
  }

  function makeGrassTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#3a7d44";
    ctx.fillRect(0, 0, 256, 256);
    // Subtle park mowing stripes
    ctx.fillStyle = "rgba(255,255,255,0.038)";
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 16, 256);
    // Natural organic grass tufts
    for (let i = 0; i < 900; i++) {
      const gx = (i * 53) % 256;
      const gy = (i * 97) % 256;
      ctx.fillStyle = i % 2 === 0 ? "rgba(20,83,45,0.28)" : "rgba(134,239,172,0.12)";
      ctx.fillRect(gx, gy, 3, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(42, 42);
    return tex;
  }

  function makeSidewalkTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#d6cfc2";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(100,116,139,0.28)";
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 32) {
      for (let x = 0; x < 128; x += 32) {
        const off = ((y / 32) % 2) * 16;
        ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? "#dcd5c9" : "#cfc7b9";
        ctx.fillRect((x + off) % 128, y, 30, 30);
        ctx.strokeRect((x + off) % 128, y, 32, 32);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeWaterTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, "#0f766e");
    g.addColorStop(0.5, "#0d9488");
    g.addColorStop(1, "#115e59");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Shimmering lake wave streaks
    for (let i = 0; i < 64; i++) {
      const wx = (i * 67) % 256;
      const wy = (i * 41) % 256;
      const ww = 18 + (i % 4) * 10;
      ctx.fillStyle = i % 3 === 0 ? "rgba(167,243,208,0.34)" : "rgba(45,212,191,0.22)";
      ctx.fillRect(wx, wy, ww, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.055, 0.055); // ShapeGeometry UVs are in world units
    return tex;
  }

  function makeSkyTexture() {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, "#0284c7");
    g.addColorStop(0.38, "#38bdf8");
    g.addColorStop(0.66, "#bae6fd");
    g.addColorStop(0.84, "#fef3c7");
    g.addColorStop(1.0, "#fde68a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 256);
    return new THREE.CanvasTexture(c);
  }

  function makeBuildingFacadeTexture(wallColor, awningColor, trimColor) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");
    // Plaster wall base
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 256, 512);

    // Subtle vertical plaster shading for 3D depth
    const shade = ctx.createLinearGradient(0, 0, 256, 0);
    shade.addColorStop(0, "rgba(0,0,0,0.09)");
    shade.addColorStop(0.12, "rgba(255,255,255,0.06)");
    shade.addColorStop(0.88, "rgba(0,0,0,0.02)");
    shade.addColorStop(1, "rgba(0,0,0,0.12)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 256, 512);

    // Horizontal white colonial floor cornice moldings
    ctx.fillStyle = trimColor || "#f8fafc";
    for (let y = 18; y <= 380; y += 118) {
      ctx.fillRect(0, y, 256, 10);
      ctx.fillStyle = "rgba(0,0,0,0.14)";
      ctx.fillRect(0, y + 10, 256, 4);
      ctx.fillStyle = trimColor || "#f8fafc";
    }

    // 3 upper floors of Hanoi French-colonial arched green-shutter windows
    for (let row = 0; row < 3; row++) {
      const wy = 42 + row * 118;
      for (let col = 0; col < 3; col++) {
        const wx = 24 + col * 78;
        // White arched frame
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(wx - 4, wy + 10, 56, 72);
        ctx.beginPath();
        ctx.arc(wx + 24, wy + 12, 28, Math.PI, 0);
        ctx.fill();
        // Dark interior glass
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(wx + 4, wy + 12, 40, 62);
        ctx.beginPath();
        ctx.arc(wx + 24, wy + 14, 20, Math.PI, 0);
        ctx.fill();
        // Classic Hanoi green louvered shutters
        ctx.fillStyle = "#15803d";
        ctx.fillRect(wx - 2, wy + 14, 13, 60);
        ctx.fillRect(wx + 37, wy + 14, 13, 60);
        // Subtle window sill
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(wx - 8, wy + 78, 64, 7);
      }
    }

    // Ground floor generic colonial arcade + striped awning (ZERO commercial logos!)
    ctx.fillStyle = "#334155";
    ctx.fillRect(22, 404, 96, 108);
    ctx.fillRect(138, 404, 96, 108);
    // Warm interior cafe/shop glow
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(30, 416, 80, 74);
    ctx.fillRect(146, 416, 80, 74);
    // Striped fabric awning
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
    c.width = 128;
    c.height = 256;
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

  function makeChevronTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Bold left-pointing chevron arrow (track runs counter-clockwise!)
    ctx.beginPath();
    ctx.moveTo(88, 24);
    ctx.lineTo(38, 64);
    ctx.lineTo(88, 104);
    ctx.stroke();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 120, 120);
    return new THREE.CanvasTexture(c);
  }

  function makeTurtleTowerTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#d9c293";
    ctx.fillRect(0, 0, 256, 128);
    // Weathered mossy stone bands
    ctx.fillStyle = "rgba(120,113,108,0.28)";
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 110, 256, 18);
    // 3 classic arched openings of Tháp Rùa
    for (let i = 0; i < 3; i++) {
      const ax = 36 + i * 74;
      ctx.fillStyle = "#3b2f26";
      ctx.fillRect(ax, 46, 36, 68);
      ctx.beginPath();
      ctx.arc(ax + 18, 46, 18, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = "#f5ebd6";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  class KartRenderer3D {
    constructor(canvas, track, cfg) {
      this.canvas = canvas;
      this.track = track;
      this.cfg = cfg;
      this.ready = false;

      this.texLoader = new THREE.TextureLoader();
      this.driverTexCache = new Map();
      this.kartMeshes = new Map();
      this.itemBoxMeshes = [];
      this.projMeshes = new Map();
      this.hazardMeshes = new Map();
      this.particleMeshes = [];

      this.camPos = new THREE.Vector3(0, 10, 20);
      this.camLook = new THREE.Vector3(0, 1, 0);
      this.clockTime = 0;
      this.waterTex = null;
      this.guardrailCount = 0;
      this.chevronCount = 0;

      this._initThree();
      if (this.ready) {
        this._buildEnvironment();
        this._buildRoadAndFeatures();
        this._buildGuardrails();
        this._buildHoanKiemLandmarks();
        this._buildParticlePool();
      }
    }

    _initThree() {
      try {
        this.renderer = new THREE.WebGLRenderer({
          canvas: this.canvas,
          antialias: true,
          powerPreference: "high-performance",
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.setSize(window.innerWidth, window.innerHeight, false);

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color("#7dd3fc");
        this.scene.fog = new THREE.Fog("#dbeafe", 190, 540);

        this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.4, 820);

        // Rich 3-point sunlit Hanoi afternoon lighting (creates strong 3D volume on buildings & landmarks!)
        const hemi = new THREE.HemisphereLight("#fffbeb", "#3f6212", 0.78);
        this.scene.add(hemi);

        const sun = new THREE.DirectionalLight("#fff7ed", 1.15);
        sun.position.set(140, 210, 110);
        this.scene.add(sun);

        const rim = new THREE.DirectionalLight("#93c5fd", 0.38);
        rim.position.set(-140, 90, -120);
        this.scene.add(rim);

        this.ready = true;
      } catch (err) {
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

    _buildEnvironment() {
      // 1) Gradient Hanoi Afternoon Sky Dome + warm sun glow
      const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(620, 24, 16),
        new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false })
      );
      this.scene.add(skyDome);

      const sunDisc = new THREE.Mesh(
        new THREE.SphereGeometry(24, 14, 12),
        new THREE.MeshBasicMaterial({ color: "#fef08a", fog: false })
      );
      sunDisc.position.set(290, 230, -260);
      this.scene.add(sunDisc);

      // 2) Textured lush park ground plane (replaces flat 2D green!)
      const groundGeo = new THREE.PlaneGeometry(1600, 1600);
      const groundMat = new THREE.MeshLambertMaterial({ map: makeGrassTexture() });
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.35;
      this.scene.add(ground);

      // 3) Rich 3D Emerald Hoàn Kiếm Lake + Granite Embankment Stone Wall!
      if (this.track.lakePoly.length >= 3) {
        const shape = new THREE.Shape();
        this.track.lakePoly.forEach((pt, idx) => {
          if (idx === 0) shape.moveTo(pt.x, -pt.z);
          else shape.lineTo(pt.x, -pt.z);
        });
        shape.closePath();

        // Animated shimmering emerald water surface
        this.waterTex = makeWaterTexture();
        const waterGeo = new THREE.ShapeGeometry(shape);
        const waterMat = new THREE.MeshPhongMaterial({
          map: this.waterTex,
          color: "#14b8a6",
          emissive: "#0f766e",
          emissiveIntensity: 0.22,
          shininess: 110,
          specular: "#ccfbf1",
        });
        this.lakeMesh = new THREE.Mesh(waterGeo, waterMat);
        this.lakeMesh.rotation.x = -Math.PI / 2;
        this.lakeMesh.position.y = -0.14;
        this.scene.add(this.lakeMesh);

        // 3D Stone Embankment Curb along the entire Hoàn Kiếm Lake shoreline!
        const bankMat = new THREE.MeshLambertMaterial({ color: "#b8b2a6" });
        const lp = this.track.lakePoly;
        for (let i = 0; i < lp.length; i++) {
          const a = lp[i];
          const b = lp[(i + 1) % lp.length];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const len = Math.hypot(dx, dz);
          if (len < 0.5) continue;
          const wall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, len + 1.2), bankMat);
          wall.position.set((a.x + b.x) * 0.5, -0.05, (a.z + b.z) * 0.5);
          wall.rotation.y = Math.atan2(dx, dz);
          this.scene.add(wall);
        }

        // Cute lotus lily pads & two swan pedal boats gently dotting the lake
        const lilyMat = new THREE.MeshLambertMaterial({ color: "#15803d" });
        const lotusMat = new THREE.MeshLambertMaterial({ color: "#f472b6" });
        const lakeSpots = [
          { x: -12, z: -28 }, { x: 14, z: -65 }, { x: -18, z: 32 },
          { x: 16, z: 68 }, { x: -10, z: 85 }, { x: 6, z: -15 },
        ];
        for (const sp of lakeSpots) {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.12, 10), lilyMat);
          pad.position.set(sp.x, -0.04, sp.z);
          const flower = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.75, 6), lotusMat);
          flower.position.set(sp.x + 0.4, 0.35, sp.z);
          this.scene.add(pad, flower);
        }

        // Cute white swan boats floating on Hoàn Kiếm Lake
        const boatMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
        const beakMat = new THREE.MeshLambertMaterial({ color: "#f97316" });
        for (const bp of [{ x: -16, z: -5, yaw: 0.6 }, { x: 18, z: 42, yaw: -1.1 }]) {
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
          beak.rotation.x = Math.PI / 2;
          beak.position.set(0, 1.98, 1.82);
          boat.add(hull, neck, head, beak);
          this.scene.add(boat);
        }
      }

      // 4) Fluffy layered low-poly clouds
      const cloudMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
      for (let i = 0; i < 18; i++) {
        const g = new THREE.Group();
        const a = (i / 18) * Math.PI * 2;
        const r = 210 + (i % 3) * 75;
        g.position.set(Math.cos(a) * r, 72 + (i % 4) * 14, Math.sin(a) * r);
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(13, 8, 6), cloudMat);
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(9.5, 8, 6), cloudMat);
        b2.position.set(10, -1.5, 2);
        const b3 = new THREE.Mesh(new THREE.SphereGeometry(9, 8, 6), cloudMat);
        b3.position.set(-10, -2, -1);
        g.add(b1, b2, b3);
        this.scene.add(g);
      }
    }

    _buildRoadAndFeatures() {
      const pts = this.track.points;
      const n = pts.length;
      const hw = this.track.halfWidth;
      const sw = hw + this.track.shoulderWidth;

      // 1) Textured Hanoi granite promenade sidewalk ribbon beneath road
      const sideVerts = [];
      const sideUvs = [];
      const sideIdx = [];
      for (let i = 0; i <= n; i++) {
        const p = pts[i % n];
        const vCoord = (i / n) * (this.track.totalLength / 6);
        sideVerts.push(p.x - p.rx * sw, -0.02, p.z - p.rz * sw);
        sideVerts.push(p.x + p.rx * sw, -0.02, p.z + p.rz * sw);
        sideUvs.push(0, vCoord, 4, vCoord);
        if (i < n) {
          const base = i * 2;
          sideIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
      const sideGeo = new THREE.BufferGeometry();
      sideGeo.setAttribute("position", new THREE.Float32BufferAttribute(sideVerts, 3));
      sideGeo.setAttribute("uv", new THREE.Float32BufferAttribute(sideUvs, 2));
      sideGeo.setIndex(sideIdx);
      sideGeo.computeVertexNormals();
      const sideMesh = new THREE.Mesh(sideGeo, new THREE.MeshLambertMaterial({ map: makeSidewalkTexture() }));
      this.scene.add(sideMesh);

      // 2) Main Asphalt Road Ribbon
      const roadVerts = [];
      const roadUvs = [];
      const roadIdx = [];
      for (let i = 0; i <= n; i++) {
        const p = pts[i % n];
        const vCoord = (i / n) * (this.track.totalLength / 18);
        roadVerts.push(p.x - p.rx * hw, 0.02, p.z - p.rz * hw);
        roadVerts.push(p.x + p.rx * hw, 0.02, p.z + p.rz * hw);
        roadUvs.push(0, vCoord, 1, vCoord);
        if (i < n) {
          const base = i * 2;
          roadIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
      const roadGeo = new THREE.BufferGeometry();
      roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadVerts, 3));
      roadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(roadUvs, 2));
      roadGeo.setIndex(roadIdx);
      roadGeo.computeVertexNormals();
      const roadMat = new THREE.MeshLambertMaterial({ map: makeRoadTexture() });
      this.scene.add(new THREE.Mesh(roadGeo, roadMat));

      // 3) Start/Finish Line + Gantry Arch at t = 0
      const startPt = this.track.sampleAtT(0);
      const lineGeo = new THREE.PlaneGeometry(this.track.roadWidth - 0.8, 4.2);
      const lineMat = new THREE.MeshBasicMaterial({ map: makeCheckerTexture() });
      const startLine = new THREE.Mesh(lineGeo, lineMat);
      startLine.rotation.x = -Math.PI / 2;
      startLine.rotation.z = -startPt.yaw;
      startLine.position.set(startPt.x, 0.06, startPt.z);
      this.scene.add(startLine);

      // Arch pillars & banner
      const archGroup = new THREE.Group();
      archGroup.position.set(startPt.x, 0, startPt.z);
      archGroup.rotation.y = startPt.yaw;
      const pillarMat = new THREE.MeshLambertMaterial({ color: "#dc2626" });
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 11.5, 8), pillarMat);
      pL.position.set(-hw - 1.2, 5.75, 0);
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 11.5, 8), pillarMat);
      pR.position.set(hw + 1.2, 5.75, 0);
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry((hw + 1.5) * 2, 2.5, 0.9),
        new THREE.MeshBasicMaterial({ map: makeGantryBannerTexture() })
      );
      banner.position.set(0, 10.6, 0);
      archGroup.add(pL, pR, banner);
      this.scene.add(archGroup);

      // 4) Boost Pads
      const padTex = makeBoostPadTexture();
      const padMat = new THREE.MeshBasicMaterial({ map: padTex });
      for (const pad of this.track.boostPads) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pad.width, pad.length), padMat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.rotation.z = -pad.yaw;
        mesh.position.set(pad.x, 0.08, pad.z);
        this.scene.add(mesh);
      }

      // 5) Floating Item Boxes
      const boxMat = new THREE.MeshLambertMaterial({ map: makeItemBoxTexture() });
      const boxGeo = new THREE.BoxGeometry(2.1, 2.1, 2.1);
      this.itemBoxMeshes = this.track.itemBoxes.map((b) => {
        const m = new THREE.Mesh(boxGeo, boxMat);
        m.position.set(b.x, 1.75, b.z);
        this.scene.add(m);
        return { data: b, mesh: m };
      });
    }

    // ===== ★ 3D 가드레일 (호숫가 클래식 난간 + 바깥쪽 커브 이중 철제 가드레일 + 코너 쉐브론 표지판!) =====
    _buildGuardrails() {
      const grCfg = (this.track.cfg && this.track.cfg.guardrails) || {};
      if (grCfg.enabled === false) return;

      const pts = this.track.points;
      const n = pts.length;
      const offset = this.track.halfWidth + (Number(grCfg.railOffsetFromEdge) || 1.35);
      const curveThresh = Number(grCfg.cornerCurvatureThreshold) || 0.065;

      const steelMat = new THREE.MeshPhongMaterial({ color: "#e2e8f0", shininess: 70 });
      const redStripeMat = new THREE.MeshLambertMaterial({ color: "#ef4444" });
      const postMat = new THREE.MeshLambertMaterial({ color: "#475569" });
      const lakeRailMat = new THREE.MeshLambertMaterial({ color: "#14532d" }); // 하노이 클래식 다크그린 철제 난간
      const stoneCapMat = new THREE.MeshLambertMaterial({ color: "#e5e0d5" });
      const lampPoleMat = new THREE.MeshLambertMaterial({ color: "#1e3a2f" });
      const lampGlowMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
      const chevronMat = new THREE.MeshBasicMaterial({ map: makeChevronTexture() });

      const step = 3; // every ~9.4 units
      for (let i = 0; i < n; i += step) {
        const p0 = pts[i];
        const p1 = pts[(i + step) % n];

        // 1) Inner Lakeside Classic Hanoi Railing (continuous along lake shore on -right side!)
        if (grCfg.innerLakesideRail !== false) {
          const ax = p0.x - p0.rx * offset;
          const az = p0.z - p0.rz * offset;
          const bx = p1.x - p1.rx * offset;
          const bz = p1.z - p1.rz * offset;
          const len = Math.hypot(bx - ax, bz - az);
          const yaw = Math.atan2(bx - ax, bz - az);

          const g = new THREE.Group();
          g.position.set((ax + bx) * 0.5, 0, (az + bz) * 0.5);
          g.rotation.y = yaw;
          const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, len + 0.35), lakeRailMat);
          topBar.position.y = 1.18;
          const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, len + 0.35), lakeRailMat);
          midBar.position.y = 0.68;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.32, 0.42), stoneCapMat);
          post.position.set(0, 0.66, -len * 0.5);
          g.add(topBar, midBar, post);
          this.scene.add(g);
          this.guardrailCount++;

          // Vintage Hanoi lakeside double-globe streetlamp every ~38 units
          if (i % 12 === 0) {
            const lamp = new THREE.Group();
            lamp.position.set(ax - p0.rx * 1.1, 0, az - p0.rz * 1.1);
            lamp.rotation.y = p0.yaw;
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 6.2, 6), lampPoleMat);
            pole.position.y = 3.1;
            const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.14), lampPoleMat);
            arm.position.y = 6.1;
            const globeL = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), lampGlowMat);
            globeL.position.set(-0.85, 6.35, 0);
            const globeR = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), lampGlowMat);
            globeR.position.set(0.85, 6.35, 0);
            lamp.add(pole, arm, globeL, globeR);
            this.scene.add(lamp);
          }
        }

        // 2) Outer Corner Highway Guardrails (silver double-beam + red/white reflectors on curves & approaches!)
        const localCurve = Math.max(
          Math.abs(p0.curvature),
          Math.abs(pts[(i + 6) % n].curvature),
          Math.abs(pts[(i - 6 + n) % n].curvature)
        );
        if (grCfg.outerCornerRail !== false && localCurve >= curveThresh) {
          const ax = p0.x + p0.rx * offset;
          const az = p0.z + p0.rz * offset;
          const bx = p1.x + p1.rx * offset;
          const bz = p1.z + p1.rz * offset;
          const len = Math.hypot(bx - ax, bz - az);
          const yaw = Math.atan2(bx - ax, bz - az);

          const g = new THREE.Group();
          g.position.set((ax + bx) * 0.5, 0, (az + bz) * 0.5);
          g.rotation.y = yaw;
          const beamTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, len + 0.45), (i / step) % 2 === 0 ? steelMat : redStripeMat);
          beamTop.position.y = 1.15;
          const beamBot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, len + 0.45), steelMat);
          beamBot.position.y = 0.62;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.45, 0.28), postMat);
          post.position.set(0, 0.72, -len * 0.5);
          g.add(beamTop, beamBot, post);
          this.scene.add(g);
          this.guardrailCount++;

          // High-visibility Corner Chevron Warning Sign on sharp turns!
          if (grCfg.chevronSigns !== false && Math.abs(p0.curvature) >= curveThresh * 1.45 && i % 9 === 0) {
            const sign = new THREE.Group();
            sign.position.set(ax + p0.rx * 0.95, 0, az + p0.rz * 0.95);
            // Face oncoming traffic along -tangent!
            sign.rotation.y = p0.yaw + Math.PI;
            const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.8, 6), postMat);
            sPole.position.y = 1.4;
            const board = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.18), chevronMat);
            board.position.y = 3.1;
            sign.add(sPole, board);
            this.scene.add(sign);
            this.chevronCount++;
          }
        }
      }
    }

    _buildHoanKiemLandmarks() {
      // Multi-tier lush tropical tree & weeping willow builder (3D layered canopy, NOT flat lollipop!)
      const addTree = (x, z, scale = 1.0, isWillow = false) => {
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32 * scale, 0.58 * scale, 3.8 * scale, 7),
          new THREE.MeshLambertMaterial({ color: "#6b4423" })
        );
        trunk.position.y = 1.9 * scale;
        g.add(trunk);

        const c1 = new THREE.Mesh(
          new THREE.DodecahedronGeometry((isWillow ? 2.9 : 2.5) * scale, 1),
          new THREE.MeshLambertMaterial({ color: isWillow ? "#16a34a" : "#15803d" })
        );
        c1.scale.set(1.0, isWillow ? 1.35 : 0.9, 1.0);
        c1.position.y = (isWillow ? 4.4 : 4.7) * scale;
        const c2 = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.9 * scale, 0),
          new THREE.MeshLambertMaterial({ color: "#22c55e" })
        );
        c2.position.set(1.2 * scale, 5.4 * scale, 0.6 * scale);
        const c3 = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.7 * scale, 0),
          new THREE.MeshLambertMaterial({ color: "#4ade80" })
        );
        c3.position.set(-1.1 * scale, 5.2 * scale, -0.7 * scale);
        g.add(c1, c2, c3);
        this.scene.add(g);
      };

      const turtleTex = makeTurtleTowerTexture();

      // 1) Iconic Public Landmarks of Hoàn Kiếm Lake (ZERO commercial brands!)
      for (const lm of this.track.landmarks) {
        if (lm.type === "turtle_tower") {
          // ★ Tháp Rùa (거북탑) — Detailed 3-tier weathered golden tower with arched windows & willow islet!
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const stoneBase = new THREE.Mesh(
            new THREE.CylinderGeometry(15.5, 17.5, 1.5, 18),
            new THREE.MeshLambertMaterial({ color: "#9ca3af" })
          );
          stoneBase.position.y = 0.2;
          const islet = new THREE.Mesh(
            new THREE.CylinderGeometry(14.5, 15.2, 0.85, 18),
            new THREE.MeshLambertMaterial({ color: "#22c55e" })
          );
          islet.position.y = 0.95;

          const tierMat = new THREE.MeshLambertMaterial({ map: turtleTex });
          const eaveMat = new THREE.MeshLambertMaterial({ color: "#9a3412" });
          const t1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 5.2, 7.6), tierMat);
          t1.position.y = 3.8;
          const e1 = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.65, 8.8), eaveMat);
          e1.position.y = 6.55;
          const t2 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.2, 5.8), tierMat);
          t2.position.y = 8.9;
          const e2 = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.55, 7.0), eaveMat);
          e2.position.y = 11.15;
          const t3 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 4.0), tierMat);
          t3.position.y = 13.0;
          const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.4, 4), eaveMat);
          roof.rotation.y = Math.PI / 4;
          roof.position.y = 16.2;
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 2.2, 6), new THREE.MeshLambertMaterial({ color: "#facc15" }));
          spire.position.y = 18.5;
          g.add(stoneBase, islet, t1, e1, t2, e2, t3, roof, spire);
          this.scene.add(g);
          addTree(lm.x - 10, lm.z + 4, 1.05, true);
          addTree(lm.x + 10, lm.z - 5, 0.95, true);
        } else if (lm.type === "ngoc_son") {
          // ★ Đền Ngọc Sơn (2-tier curved pagoda) & Iconic Vermilion-Red Cầu Thê Húc Bridge with glowing lanterns!
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const stoneRim = new THREE.Mesh(
            new THREE.CylinderGeometry(16.5, 18.2, 1.4, 18),
            new THREE.MeshLambertMaterial({ color: "#a8a29e" })
          );
          stoneRim.position.y = 0.2;
          const island = new THREE.Mesh(
            new THREE.CylinderGeometry(15.6, 16.2, 0.85, 18),
            new THREE.MeshLambertMaterial({ color: "#15803d" })
          );
          island.position.y = 0.95;

          const wallMat = new THREE.MeshLambertMaterial({ color: "#fef3c7" });
          const redRoofMat = new THREE.MeshLambertMaterial({ color: "#b91c1c" });
          const goldMat = new THREE.MeshLambertMaterial({ color: "#f59e0b" });
          const temple1 = new THREE.Mesh(new THREE.BoxGeometry(12.5, 5.2, 9.2), wallMat);
          temple1.position.y = 3.8;
          const roof1 = new THREE.Mesh(new THREE.ConeGeometry(10.8, 3.2, 4), redRoofMat);
          roof1.rotation.y = Math.PI / 4;
          roof1.position.y = 7.9;
          const temple2 = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.2, 6.2), wallMat);
          temple2.position.y = 9.8;
          const roof2 = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.8, 4), redRoofMat);
          roof2.rotation.y = Math.PI / 4;
          roof2.position.y = 12.6;
          const gate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.4, 4.6), redRoofMat);
          gate.position.set(9.2, 3.2, 0);
          g.add(stoneRim, island, temple1, roof1, temple2, roof2, gate);

          // Vermilion-Red Arched Cầu Thê Húc Bridge with pillars & golden lanterns!
          const bridgeMat = new THREE.MeshLambertMaterial({ color: "#dc2626" });
          const lanternMat = new THREE.MeshBasicMaterial({ color: "#fde047" });
          for (let s = 0; s < 10; s++) {
            const frac = s / 9;
            const bx = 11.5 + frac * 22.0;
            const by = 1.0 + Math.sin(frac * Math.PI) * 2.8;
            const seg = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.55, 3.8), bridgeMat);
            seg.position.set(bx, by, 0);
            const railL = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.05, 0.28), bridgeMat);
            railL.position.set(bx, by + 0.72, -1.75);
            const railR = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.05, 0.28), bridgeMat);
            railR.position.set(bx, by + 0.72, 1.75);
            const pilL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, by + 1.2, 6), bridgeMat);
            pilL.position.set(bx, by * 0.5 - 0.2, -1.65);
            const pilR = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, by + 1.2, 6), bridgeMat);
            pilR.position.set(bx, by * 0.5 - 0.2, 1.65);
            g.add(seg, railL, railR, pilL, pilR);
            if (s % 2 === 1) {
              const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), lanternMat);
              l1.position.set(bx, by + 1.6, -1.75);
              const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), lanternMat);
              l2.position.set(bx, by + 1.6, 1.75);
              g.add(l1, l2);
            }
          }
          const crest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.2), goldMat);
          crest.position.set(0, 14.2, 0);
          g.add(crest);
          this.scene.add(g);
        } else if (lm.type === "pen_tower") {
          // ★ Tháp Bút (붓탑 — Pen Tower on layered rock mound)
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const rock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), new THREE.MeshLambertMaterial({ color: "#78716c" }));
          rock1.position.y = 1.8;
          const rock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 0), new THREE.MeshLambertMaterial({ color: "#57534e" }));
          rock2.position.set(2.2, 1.1, 1.4);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.55, 12.5, 6), new THREE.MeshLambertMaterial({ color: "#e7e5e4" }));
          shaft.position.y = 9.0;
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.4, 6), new THREE.MeshLambertMaterial({ color: "#fbbf24" }));
          tip.position.y = 16.8;
          g.add(rock1, rock2, shaft, tip);
          this.scene.add(g);
        } else if (lm.type === "fountain") {
          // ★ Đông Kinh Nghĩa Thục Fountain Plaza + Iconic Curved Glass Plaza Building (generic, 0 brand signs!)
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const plazaFloor = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 14.0, 0.4, 24), new THREE.MeshLambertMaterial({ color: "#cbd5e1" }));
          plazaFloor.position.y = 0.2;
          const basin = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.5, 1.4, 20), new THREE.MeshLambertMaterial({ color: "#e2e8f0" }));
          basin.position.y = 0.9;
          const water = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.0, 0.3, 20), new THREE.MeshPhongMaterial({ color: "#38bdf8", shininess: 100 }));
          water.position.y = 1.55;
          const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.0, 1.8, 14), new THREE.MeshLambertMaterial({ color: "#f8fafc" }));
          tier1.position.y = 2.4;
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.8, 4.2, 12), new THREE.MeshLambertMaterial({ color: "#f8fafc" }));
          spire.position.y = 4.6;
          const spray = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 8), new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.78 }));
          spray.position.y = 7.4;
          g.add(plazaFloor, basin, water, tier1, spire, spray);
          this.scene.add(g);
        } else if (lm.type === "monument") {
          // ★ Lý Thái Tổ Park Octagonal Pavilion + Stepped Plaza
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const step1 = new THREE.Mesh(new THREE.BoxGeometry(15, 0.8, 15), new THREE.MeshLambertMaterial({ color: "#d6d3d1" }));
          step1.position.y = 0.4;
          const step2 = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.8, 11.5), new THREE.MeshLambertMaterial({ color: "#e7e5e4" }));
          step2.position.y = 1.2;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 6.4, 8), new THREE.MeshLambertMaterial({ color: "#f59e0b" }));
          body.position.y = 4.8;
          const roof1 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.2, 8), new THREE.MeshLambertMaterial({ color: "#b91c1c" }));
          roof1.position.y = 9.4;
          const roof2 = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.4, 8), new THREE.MeshLambertMaterial({ color: "#dc2626" }));
          roof2.position.y = 11.9;
          g.add(step1, step2, body, roof1, roof2);
          this.scene.add(g);
        }
      }

      // 2) Detailed 3D Hanoi Old Quarter Colonial Shophouses (Row 1) + Modern Hanoi Skyline Towers (Row 2)
      const facadeMaterials = [
        new THREE.MeshLambertMaterial({ map: makeBuildingFacadeTexture("#f5d77f", "#dc2626", "#fffbeb") }), // Hoàng Yến Yellow
        new THREE.MeshLambertMaterial({ map: makeBuildingFacadeTexture("#f3ead8", "#0284c7", "#ffffff") }), // Colonial Cream
        new THREE.MeshLambertMaterial({ map: makeBuildingFacadeTexture("#f1c3a1", "#15803d", "#fff7ed") }), // Terracotta Peach
        new THREE.MeshLambertMaterial({ map: makeBuildingFacadeTexture("#d2eadf", "#ea580c", "#f8fafc") }), // Mint Heritage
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
        new THREE.MeshLambertMaterial({ map: makeModernTowerTexture("#475569") }),
        new THREE.MeshLambertMaterial({ map: makeModernTowerTexture("#3b82f6") }),
        new THREE.MeshLambertMaterial({ map: makeModernTowerTexture("#0284c7") }),
      ];

      const pts = this.track.points;
      const step = 7; // Dense authentic Hanoi street frontage!
      for (let i = 0; i < pts.length; i += step) {
        const p = pts[i];
        const bx = p.x + p.rx * (this.track.halfWidth + 13.8);
        const bz = p.z + p.rz * (this.track.halfWidth + 13.8);

        let skip = false;
        for (const lm of this.track.landmarks) {
          if (Math.hypot(bx - lm.x, bz - lm.z) < 16) { skip = true; break; }
        }
        if (!skip) {
          const idx = (i / step) | 0;
          const w = 9.0 + (idx % 4) * 1.6;
          const h = 13.0 + ((idx * 5) % 10);
          const d = 10.5 + (idx % 3) * 1.5;

          const house = new THREE.Group();
          house.position.set(bx, 0, bz);
          // Rotate so local -X faces the road nicely (BoxGeometry textures show on all 4 vertical faces!)
          house.rotation.y = p.yaw;

          const wall = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), facadeMaterials[idx % facadeMaterials.length]);
          wall.position.y = h * 0.5;

          // Extruded 3D cornice eave & balcony ledge facing the street (-X side)
          const cornice = new THREE.Mesh(new THREE.BoxGeometry(d + 1.1, 0.75, w + 1.1), balconyMat);
          cornice.position.y = h + 0.1;
          const balc = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, w * 0.78), balconyMat);
          balc.position.set(-d * 0.5 - 0.55, h * 0.52, 0);

          // Pitched Vietnamese terracotta roof or colonial parapet
          if (idx % 3 !== 2) {
            const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 4.2, 4), roofMats[idx % roofMats.length]);
            roof.rotation.y = Math.PI / 4;
            roof.position.y = h + 2.4;
            house.add(roof);
          } else {
            const parapet = new THREE.Mesh(new THREE.BoxGeometry(d + 0.4, 1.6, w + 0.4), roofMats[idx % roofMats.length]);
            parapet.position.y = h + 1.0;
            house.add(parapet);
          }

          house.add(wall, cornice, balc);
          this.scene.add(house);
        }

        // Row 2: Hanoi Modern Skyline High-Rises behind Old Quarter (adds dramatic 3D city depth!)
        if (i % 21 === 0) {
          const tidx = (i / 21) | 0;
          const tx = p.x + p.rx * (this.track.halfWidth + 46 + (tidx % 3) * 12);
          const tz = p.z + p.rz * (this.track.halfWidth + 46 + (tidx % 3) * 12);
          const tw = 16 + (tidx % 4) * 4;
          const th = 36 + ((tidx * 13) % 38);
          const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), towerMats[tidx % towerMats.length]);
          tower.position.set(tx, th * 0.5, tz);
          tower.rotation.y = p.yaw;
          this.scene.add(tower);
        }

        // Lakeside weeping willows & boulevard shade trees
        if (i % 14 === 0) {
          const lx = p.x - p.rx * (this.track.halfWidth + 4.4);
          const lz = p.z - p.rz * (this.track.halfWidth + 4.4);
          // Skip blocking Cầu Thê Húc bridge opening!
          let blockBridge = false;
          for (const lm of this.track.landmarks) {
            if (lm.type === "ngoc_son" && Math.hypot(lx - (lm.x + 24), lz - lm.z) < 12) blockBridge = true;
          }
          if (!blockBridge) {
            addTree(lx, lz, 0.95 + (i % 3) * 0.16, true);
          }
        }
      }
    }

    _buildParticlePool() {
      const geo = new THREE.SphereGeometry(0.45, 5, 5);
      for (let i = 0; i < 140; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: "#fde047" });
        const m = new THREE.Mesh(geo, mat);
        m.visible = false;
        this.scene.add(m);
        this.particleMeshes.push(m);
      }
    }

    _loadDriverTexture(path) {
      if (!path) return null;
      if (this.driverTexCache.has(path)) return this.driverTexCache.get(path);
      const tex = this.texLoader.load(path);
      tex.colorSpace = THREE.SRGBColorSpace || undefined;
      this.driverTexCache.set(path, tex);
      return tex;
    }

    _ensureKartMesh(kart) {
      if (this.kartMeshes.has(kart.id)) return this.kartMeshes.get(kart.id);

      const root = new THREE.Group();
      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      // Ground contact shadow
      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(2.15, 16),
        new THREE.MeshBasicMaterial({ color: "#0f172a", transparent: true, opacity: 0.32 })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.06;
      root.add(shadow);

      // Low-poly kart chassis
      const mainMat = new THREE.MeshLambertMaterial({ color: kart.kartColor || "#22c55e" });
      const trimMat = new THREE.MeshLambertMaterial({ color: kart.trimColor || "#facc15" });
      const darkMat = new THREE.MeshLambertMaterial({ color: "#1e293b" });

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.68, 3.5), mainMat);
      base.position.y = 0.62;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.52, 1.25), trimMat);
      nose.position.set(0, 0.56, 2.05);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.36, 0.45), darkMat);
      bumper.position.set(0, 0.44, 2.65);

      // Open racing cockpit (seat cushion + backrest + steering wheel that turns!)
      const seatFloor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 1.55), darkMat);
      seatFloor.position.set(0, 0.98, -0.05);
      const seatBack = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.72, 0.24),
        new THREE.MeshLambertMaterial({ color: "#334155" })
      );
      seatBack.position.set(0, 1.24, -0.78);
      seatBack.rotation.x = -0.18;

      const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.82, 8), darkMat);
      steerCol.position.set(0, 1.28, 0.92);
      steerCol.rotation.x = 0.55;
      const steerWheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.08, 8, 16),
        new THREE.MeshLambertMaterial({ color: "#0f172a" })
      );
      steerWheel.position.set(0, 1.54, 0.72);
      steerWheel.rotation.x = -0.45;

      // Rear wing spoiler (low profile so Kkoryong in the cockpit is 100% unobstructed!)
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.35), darkMat);
      wingL.position.set(-0.92, 1.02, -1.55);
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.35), darkMat);
      wingR.position.set(0.92, 1.02, -1.55);
      const wingTop = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.14, 0.62), trimMat);
      wingTop.position.set(0, 1.28, -1.62);

      // Twin exhaust pipes
      const pipeGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.75, 8);
      const pipeL = new THREE.Mesh(pipeGeo, darkMat);
      pipeL.rotation.x = Math.PI / 2;
      pipeL.position.set(-0.55, 0.72, -1.95);
      const pipeR = new THREE.Mesh(pipeGeo, darkMat);
      pipeR.rotation.x = Math.PI / 2;
      pipeR.position.set(0.55, 0.72, -1.95);

      // Boost flames behind exhausts
      const flameMat = new THREE.MeshBasicMaterial({ color: "#fb923c" });
      const flameGeo = new THREE.ConeGeometry(0.32, 1.6, 6);
      const flameL = new THREE.Mesh(flameGeo, flameMat);
      flameL.rotation.x = -Math.PI / 2;
      flameL.position.set(-0.55, 0.72, -2.85);
      flameL.visible = false;
      const flameR = new THREE.Mesh(flameGeo, flameMat);
      flameR.rotation.x = -Math.PI / 2;
      flameR.position.set(0.55, 0.72, -2.85);
      flameR.visible = false;

      // 4 wheels
      const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.42, 12);
      const wheelPositions = [
        [-1.22, 0.46, 1.15],
        [1.22, 0.46, 1.15],
        [-1.28, 0.50, -1.12],
        [1.28, 0.50, -1.12],
      ];
      const wheels = wheelPositions.map(([wx, wy, wz]) => {
        const w = new THREE.Mesh(wheelGeo, darkMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, wy, wz);
        bodyPivot.add(w);
        return w;
      });

      // Official Kkoryong Driver in Cockpit (reused from kkoryong_survival assets · sized & offset via KART_CONFIG.driver!)
      const drvCfg = (this.cfg && this.cfg.driver) || {};
      const backTex = this._loadDriverTexture(kart.backImagePath || kart.imagePath);
      const frontTex = this._loadDriverTexture(kart.imagePath);
      const driverMat = new THREE.SpriteMaterial({
        map: backTex || frontTex,
        transparent: true,
        alphaTest: 0.08,
      });
      const driverSprite = new THREE.Sprite(driverMat);
      const drvScale = Number(drvCfg.scale) || 2.75;
      driverSprite.scale.set(drvScale, drvScale, 1);
      driverSprite.position.set(
        Number(drvCfg.seatOffsetX) || 0,
        Number(drvCfg.seatOffsetY) || 2.02,
        Number(drvCfg.seatOffsetZ) || -0.06
      );
      driverSprite.renderOrder = 5;

      // Bubble Shield dome (depthWrite:false so Kkoryong sprite stays 100% visible inside!)
      const shieldMat = new THREE.MeshPhongMaterial({
        color: "#7dd3fc",
        emissive: "#38bdf8",
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        shininess: 120,
      });
      const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(2.55, 16, 14), shieldMat);
      shieldMesh.position.set(0, 1.45, 0);
      shieldMesh.renderOrder = 10;
      shieldMesh.visible = false;

      // Cute Storm Cloud + lightning bolt (shown when zapped by storm_lightning!)
      const cloudGroup = new THREE.Group();
      const cloudMat = new THREE.MeshLambertMaterial({ color: "#475569" });
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), cloudMat);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 6), cloudMat);
      c2.position.set(0.85, -0.1, 0);
      const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 6), cloudMat);
      c3.position.set(-0.85, -0.1, 0);
      const bolt = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 1.35, 4),
        new THREE.MeshBasicMaterial({ color: "#fde047" })
      );
      bolt.rotation.x = Math.PI;
      bolt.position.set(0, -1.0, 0);
      cloudGroup.add(c1, c2, c3, bolt);
      cloudGroup.position.set(0, 4.4, 0);
      cloudGroup.visible = false;

      bodyPivot.add(base, nose, bumper, seatFloor, seatBack, steerCol, steerWheel, wingL, wingR, wingTop, pipeL, pipeR, flameL, flameR, driverSprite, shieldMesh, cloudGroup);
      this.scene.add(root);

      const entry = {
        root,
        bodyPivot,
        wheels,
        steerWheel,
        flameL,
        flameR,
        flameMat,
        driverSprite,
        driverMat,
        backTex,
        frontTex,
        shieldMesh,
        shieldMat,
        cloudGroup,
        bolt,
      };
      this.kartMeshes.set(kart.id, entry);
      return entry;
    }

    _syncDynamicEntities(engine) {
      // 1) Projectiles
      const activeProjIds = new Set();
      for (const p of engine.projectiles) {
        activeProjIds.add(p.id);
        let m = this.projMeshes.get(p.id);
        if (!m) {
          if (p.style === "coconut") {
            // Giant Coconut Sniper with bright target ring!
            const g = new THREE.Group();
            const nut = new THREE.Mesh(
              new THREE.SphereGeometry(1.32, 12, 10),
              new THREE.MeshPhongMaterial({ color: "#78350f", emissive: "#b45309", emissiveIntensity: 0.35 })
            );
            const ring = new THREE.Mesh(
              new THREE.TorusGeometry(1.65, 0.14, 6, 16),
              new THREE.MeshBasicMaterial({ color: "#fde047" })
            );
            ring.rotation.x = Math.PI / 2;
            g.add(nut, ring);
            m = g;
          } else if (p.kind === "mud_throw") {
            // Flying sticky mud glob
            m = new THREE.Mesh(
              new THREE.DodecahedronGeometry(1.05, 0),
              new THREE.MeshLambertMaterial({ color: p.color || "#78350f" })
            );
          } else {
            const geo = p.kind === "homing"
              ? new THREE.OctahedronGeometry(1.15, 1)
              : new THREE.SphereGeometry(1.15, 12, 10);
            const mat = new THREE.MeshPhongMaterial({
              color: p.color || "#22c55e",
              emissive: p.kind === "homing" ? "#ef4444" : "#15803d",
              emissiveIntensity: p.kind === "homing" ? 0.65 : 0.25,
            });
            m = new THREE.Mesh(geo, mat);
          }
          this.scene.add(m);
          this.projMeshes.set(p.id, m);
        }
        const arcY = p.kind === "mud_throw"
          ? 1.1 + Math.sin(Math.min(1, p.age / 0.42) * Math.PI) * 3.0
          : 1.15 + Math.sin(this.clockTime * 14 + p.id) * 0.2;
        m.position.set(p.x, arcY, p.z);
        m.rotation.y += 0.18;
        m.rotation.x += 0.14;
      }
      for (const [id, mesh] of this.projMeshes.entries()) {
        if (!activeProjIds.has(id)) {
          this.scene.remove(mesh);
          this.projMeshes.delete(id);
        }
      }

      // 2) Hazards (durian traps & sticky mud zones)
      const activeHazIds = new Set();
      for (const h of engine.hazards) {
        activeHazIds.add(h.id);
        let m = this.hazardMeshes.get(h.id);
        if (!m) {
          if (h.kind === "slow_zone") {
            const geo = new THREE.CylinderGeometry(h.radius, h.radius * 1.06, 0.16, 18);
            const mat = new THREE.MeshLambertMaterial({ color: h.color || "#78350f" });
            m = new THREE.Mesh(geo, mat);
            m.position.y = 0.1;
          } else if (h.style === "scooter") {
            // Cute low-poly Hanoi mini scooter obstacle!
            const g = new THREE.Group();
            const body = new THREE.Mesh(
              new THREE.BoxGeometry(1.1, 0.9, 2.2),
              new THREE.MeshLambertMaterial({ color: h.color || "#f59e0b" })
            );
            body.position.y = 0.85;
            const seat = new THREE.Mesh(
              new THREE.BoxGeometry(0.9, 0.35, 1.1),
              new THREE.MeshLambertMaterial({ color: "#1e293b" })
            );
            seat.position.set(0, 1.42, -0.3);
            const stem = new THREE.Mesh(
              new THREE.BoxGeometry(0.28, 1.35, 0.28),
              new THREE.MeshLambertMaterial({ color: "#f8fafc" })
            );
            stem.position.set(0, 1.55, 0.85);
            const bar = new THREE.Mesh(
              new THREE.BoxGeometry(1.35, 0.2, 0.22),
              new THREE.MeshLambertMaterial({ color: "#334155" })
            );
            bar.position.set(0, 2.2, 0.85);
            const lamp = new THREE.Mesh(
              new THREE.SphereGeometry(0.28, 8, 6),
              new THREE.MeshBasicMaterial({ color: "#fef08a" })
            );
            lamp.position.set(0, 1.85, 1.05);
            const wMat = new THREE.MeshLambertMaterial({ color: "#0f172a" });
            const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.36, 10), wMat);
            w1.rotation.z = Math.PI / 2; w1.position.set(0, 0.42, 0.85);
            const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.36, 10), wMat);
            w2.rotation.z = Math.PI / 2; w2.position.set(0, 0.42, -0.85);
            g.add(body, seat, stem, bar, lamp, w1, w2);
            g.rotation.y = (h.yaw || 0) + Math.PI / 2;
            m = g;
          } else {
            // Spiky durian trap!
            const g = new THREE.Group();
            const core = new THREE.Mesh(
              new THREE.DodecahedronGeometry(1.25, 0),
              new THREE.MeshLambertMaterial({ color: h.color || "#84cc16" })
            );
            core.position.y = 1.1;
            const crown = new THREE.Mesh(
              new THREE.ConeGeometry(0.5, 0.9, 5),
              new THREE.MeshLambertMaterial({ color: "#3f6212" })
            );
            crown.position.y = 2.3;
            g.add(core, crown);
            m = g;
          }
          this.scene.add(m);
          this.hazardMeshes.set(h.id, m);
        }
        m.position.x = h.x;
        m.position.z = h.z;
        if (h.kind !== "slow_zone" && h.style !== "scooter") {
          m.rotation.y += 0.04;
        } else if (h.style === "scooter") {
          m.position.y = Math.abs(Math.sin(this.clockTime * 7 + h.id)) * 0.14;
        }
      }
      for (const [id, mesh] of this.hazardMeshes.entries()) {
        if (!activeHazIds.has(id)) {
          this.scene.remove(mesh);
          this.hazardMeshes.delete(id);
        }
      }

      // 3) Particles
      const pts = engine.particles;
      for (let i = 0; i < this.particleMeshes.length; i++) {
        const mesh = this.particleMeshes[i];
        if (i < pts.length) {
          const pt = pts[i];
          mesh.visible = true;
          mesh.position.set(pt.x, pt.y, pt.z);
          const sc = pt.size * Math.max(0.2, pt.life / pt.maxLife);
          mesh.scale.set(sc, sc, sc);
          mesh.material.color.set(pt.color || "#fde047");
        } else {
          mesh.visible = false;
        }
      }
    }

    render(engine, dt) {
      if (!this.ready) return;
      this.clockTime += dt || 0.016;

      // Gently shimmer Hoàn Kiếm Lake water ripples
      if (this.waterTex) {
        this.waterTex.offset.y += (dt || 0.016) * 0.025;
        this.waterTex.offset.x += (dt || 0.016) * 0.010;
      }

      // Animate item boxes
      for (const entry of this.itemBoxMeshes) {
        const active = entry.data.active;
        entry.mesh.visible = active;
        if (active) {
          entry.mesh.rotation.y = this.clockTime * 1.9 + entry.data.phase;
          entry.mesh.rotation.x = Math.sin(this.clockTime * 2.4 + entry.data.phase) * 0.25;
          entry.mesh.position.y = 1.75 + Math.sin(this.clockTime * 3.4 + entry.data.phase) * 0.35;
        }
      }

      // Sync karts
      const activeIds = new Set();
      for (const kart of engine.karts) {
        activeIds.add(kart.id);
        const km = this._ensureKartMesh(kart);
        km.root.visible = true;
        km.root.position.set(kart.x, 0, kart.z);
        km.root.rotation.y = kart.yaw;

        km.bodyPivot.position.y = kart.y;
        km.bodyPivot.rotation.y = kart.visualSlipYaw + kart.spinAngle;
        km.bodyPivot.rotation.z = -kart.steerSmoothed * 0.09;

        // Spin wheels
        for (const w of km.wheels) {
          w.rotation.x = kart.wheelSpin;
        }

        // Driver cockpit position, scale, bob, facing camera, and smooth corner Lean!
        const drvCfg = (this.cfg && this.cfg.driver) || {};
        const seatX = Number(drvCfg.seatOffsetX) || 0;
        const seatY = Number(drvCfg.seatOffsetY) || 2.02;
        const seatZ = Number(drvCfg.seatOffsetZ) || -0.06;
        const drvScale = Number(drvCfg.scale) || 2.75;
        const bobAmp = Number(drvCfg.bobAmp) ?? 0.07;
        const leanOn = drvCfg.leanEnabled !== false;
        const maxLeanRad = ((Number(drvCfg.maxLeanDeg) || 18.0) * Math.PI) / 180;
        const leanVal = leanOn ? (kart.driverLean || 0) : 0;

        const toCamX = this.camera.position.x - kart.x;
        const toCamZ = this.camera.position.z - kart.z;
        const fwdDot = Math.sin(kart.yaw) * toCamX + Math.cos(kart.yaw) * toCamZ;
        const wantFront = fwdDot > 0 && !kart.isPlayer;
        const desiredTex = wantFront ? (km.frontTex || km.backTex) : (km.backTex || km.frontTex);
        if (desiredTex && km.driverMat.map !== desiredTex) {
          km.driverMat.map = desiredTex;
          km.driverMat.needsUpdate = true;
        }
        km.driverSprite.scale.set(drvScale, drvScale, 1);
        km.driverSprite.position.set(
          seatX - leanVal * 0.22,
          seatY + Math.sin(this.clockTime * 10 + kart.x * 0.1) * bobAmp,
          seatZ
        );
        // Lean Kkoryong gently into the corner/drift! (Left turn -> lean left CCW, Right turn -> lean right CW)
        km.driverMat.rotation = -leanVal * maxLeanRad;
        if (km.steerWheel) {
          km.steerWheel.rotation.z = -kart.steerSmoothed * 0.65;
        }

        // Flames on boost or drift charge
        const showFlames = kart.boostTimer > 0 || kart.driftLevel > 0;
        km.flameL.visible = showFlames;
        km.flameR.visible = showFlames;
        if (showFlames) {
          const pulse = 0.85 + Math.sin(this.clockTime * 38) * 0.35;
          const sc = kart.boostTimer > 0 ? 1.45 * pulse : 0.72 * pulse;
          km.flameL.scale.set(sc, sc, sc);
          km.flameR.scale.set(sc, sc, sc);
          km.flameMat.color.set(kart.boostTimer > 0 ? (kart.boostColor || "#fb923c") : "#38bdf8");
        }

        // Shield dome
        const hasShield = kart.shieldCharges > 0 && kart.shieldTimer > 0;
        km.shieldMesh.visible = hasShield;
        if (hasShield) {
          km.shieldMat.color.set(kart.shieldColor || "#7dd3fc");
          const sPulse = 1.0 + Math.sin(this.clockTime * 8) * 0.05;
          km.shieldMesh.scale.set(sPulse, sPulse, sPulse);
        }

        // Cute storm cloud above kart when hit by storm_lightning
        if (km.cloudGroup) {
          const hasCloud = kart.cloudTimer > 0;
          km.cloudGroup.visible = hasCloud;
          if (hasCloud) {
            km.cloudGroup.position.y = 4.35 + Math.sin(this.clockTime * 10) * 0.18;
            km.bolt.visible = Math.floor(this.clockTime * 14) % 2 === 0;
          }
        }
      }
      for (const [id, km] of this.kartMeshes.entries()) {
        if (!activeIds.has(id)) km.root.visible = false;
      }

      this._syncDynamicEntities(engine);

      // Camera update (driven 100% by KART_CONFIG.camera for close-up immersion + clear ahead road view!)
      const player = engine.getPlayerKart();
      if (player && engine.phase !== "lobby") {
        const camCfg = (this.cfg && this.cfg.camera) || {};
        const baseDist = Number(camCfg.followDistance) || 7.6;
        const baseHeight = Number(camCfg.height) || 3.65;
        const lookAhead = Number(camCfg.lookAheadDist) || 15.5;
        const lookHeight = Number(camCfg.lookHeight) || 2.25;
        const pitchRad = ((Number(camCfg.pitchOffsetDeg) || 0) * Math.PI) / 180;
        const baseFov = Number(camCfg.fov) || 68;

        const isBoost = player.boostTimer > 0;
        const isDrift = player.isDrifting;

        const targetFov = baseFov
          + (isBoost ? (Number(camCfg.boostFovAdd) || 10.0) : 0)
          + (!isBoost && isDrift ? (Number(camCfg.driftFovAdd) || 4.0) : 0);
        const fovAlpha = 1 - Math.exp(-(Number(camCfg.fovSmooth) || 8.0) * (dt || 0.016));
        this.camera.fov += (targetFov - this.camera.fov) * fovAlpha;
        this.camera.updateProjectionMatrix();

        const targetDist = baseDist
          + (isBoost ? (Number(camCfg.boostDistAdd) || 1.45) : 0)
          + (isDrift ? (Number(camCfg.driftDistAdd) || 0.75) : 0);
        if (this.curCamDist === undefined) this.curCamDist = baseDist;
        this.curCamDist += (targetDist - this.curCamDist) * Math.min(1, (dt || 0.016) * 7.0);

        const viewYaw = player.yaw + player.visualSlipYaw * 0.25;
        const desiredPos = new THREE.Vector3(
          player.x - Math.sin(viewYaw) * this.curCamDist,
          baseHeight + player.y * 0.42,
          player.z - Math.cos(viewYaw) * this.curCamDist
        );
        const pitchLift = Math.tan(pitchRad) * (this.curCamDist + lookAhead);
        const desiredLook = new THREE.Vector3(
          player.x + Math.sin(player.yaw) * lookAhead,
          lookHeight + pitchLift,
          player.z + Math.cos(player.yaw) * lookAhead
        );

        const followSmooth = Number(camCfg.followSmooth) || 11.5;
        const lookSmooth = Number(camCfg.lookSmooth) || 14.0;
        const lerpAlpha = engine.phase === "countdown" ? 0.16 : (1 - Math.exp(-followSmooth * (dt || 0.016)));
        const lookAlpha = 1 - Math.exp(-lookSmooth * (dt || 0.016));
        this.camPos.lerp(desiredPos, lerpAlpha);
        this.camLook.lerp(desiredLook, lookAlpha);

        const dynamicShake = (isBoost ? (Number(camCfg.boostShake) || 0) : 0)
          + (isDrift ? (Number(camCfg.driftShake) || 0) : 0);
        const shake = Math.max(engine.cameraShake || 0, dynamicShake);
        this.camera.position.set(
          this.camPos.x + (Math.random() - 0.5) * shake * 1.3,
          this.camPos.y + (Math.random() - 0.5) * shake * 1.0,
          this.camPos.z + (Math.random() - 0.5) * shake * 1.3
        );
        this.camera.lookAt(this.camLook);
      } else {
        // Scenic lobby orbit around Hoàn Kiếm Lake & Tháp Rùa!
        const a = this.clockTime * 0.18;
        this.camera.position.set(Math.cos(a) * 115, 58, Math.sin(a) * 145);
        this.camera.lookAt(0, 4, 0);
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.KartRenderer3D = KartRenderer3D;
})();
