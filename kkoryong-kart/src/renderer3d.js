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

      this._initThree();
      if (this.ready) {
        this._buildEnvironment();
        this._buildRoadAndFeatures();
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
        this.scene.fog = new THREE.Fog("#bae6fd", 160, 440);

        this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.4, 650);

        // Lighting
        const hemi = new THREE.HemisphereLight("#fffbeb", "#4ade80", 0.92);
        this.scene.add(hemi);

        const sun = new THREE.DirectionalLight("#fff7ed", 1.05);
        sun.position.set(110, 180, 90);
        this.scene.add(sun);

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
      // Lush park ground plane
      const groundGeo = new THREE.PlaneGeometry(1400, 1400);
      const groundMat = new THREE.MeshLambertMaterial({ color: "#4ade80" });
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.25;
      this.scene.add(ground);

      // Emerald Hoàn Kiếm Lake water polygon (exact OSM-derived lakePoly)
      if (this.track.lakePoly.length >= 3) {
        const shape = new THREE.Shape();
        this.track.lakePoly.forEach((pt, idx) => {
          // Shape lies in XY; rotated -90° around X maps (x, y) -> (x, 0, -y)
          if (idx === 0) shape.moveTo(pt.x, -pt.z);
          else shape.lineTo(pt.x, -pt.z);
        });
        shape.closePath();

        // Sandstone lakeside retaining bank slightly wider
        const waterGeo = new THREE.ShapeGeometry(shape);
        const waterMat = new THREE.MeshPhongMaterial({
          color: "#10b981",
          emissive: "#047857",
          emissiveIntensity: 0.18,
          shininess: 90,
          specular: "#a7f3d0",
        });
        this.lakeMesh = new THREE.Mesh(waterGeo, waterMat);
        this.lakeMesh.rotation.x = -Math.PI / 2;
        this.lakeMesh.position.y = -0.08;
        this.scene.add(this.lakeMesh);
      }

      // Cute floating low-poly clouds
      const cloudMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
      for (let i = 0; i < 16; i++) {
        const g = new THREE.Group();
        const a = (i / 16) * Math.PI * 2;
        const r = 190 + (i % 3) * 65;
        g.position.set(Math.cos(a) * r, 58 + (i % 4) * 12, Math.sin(a) * r);
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(11, 7, 6), cloudMat);
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(8.5, 7, 6), cloudMat);
        b2.position.set(9, -1.5, 2);
        const b3 = new THREE.Mesh(new THREE.SphereGeometry(8, 7, 6), cloudMat);
        b3.position.set(-9, -2, -1);
        g.add(b1, b2, b3);
        this.scene.add(g);
      }
    }

    _buildRoadAndFeatures() {
      const pts = this.track.points;
      const n = pts.length;
      const hw = this.track.halfWidth;
      const sw = hw + this.track.shoulderWidth;

      // 1) Sidewalk/promenade ribbon beneath road
      const sideVerts = [];
      const sideIdx = [];
      for (let i = 0; i <= n; i++) {
        const p = pts[i % n];
        sideVerts.push(p.x - p.rx * sw, -0.04, p.z - p.rz * sw);
        sideVerts.push(p.x + p.rx * sw, -0.04, p.z + p.rz * sw);
        if (i < n) {
          const base = i * 2;
          sideIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
      const sideGeo = new THREE.BufferGeometry();
      sideGeo.setAttribute("position", new THREE.Float32BufferAttribute(sideVerts, 3));
      sideGeo.setIndex(sideIdx);
      sideGeo.computeVertexNormals();
      const sideMesh = new THREE.Mesh(sideGeo, new THREE.MeshLambertMaterial({ color: "#e2e8f0" }));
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

    _buildHoanKiemLandmarks() {
      const addTree = (x, z, scale = 1.0) => {
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35 * scale, 0.55 * scale, 3.4 * scale, 6),
          new THREE.MeshLambertMaterial({ color: "#78350f" })
        );
        trunk.position.y = 1.7 * scale;
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(2.6 * scale, 0),
          new THREE.MeshLambertMaterial({ color: scale > 1.1 ? "#15803d" : "#22c55e" })
        );
        crown.position.y = 4.6 * scale;
        g.add(trunk, crown);
        this.scene.add(g);
      };

      // Public landmarks from config (exact OSM-referenced positions, zero commercial brands!)
      for (const lm of this.track.landmarks) {
        if (lm.type === "turtle_tower") {
          // Tháp Rùa (Turtle Tower) on emerald islet
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const islet = new THREE.Mesh(
            new THREE.CylinderGeometry(12, 14.5, 1.1, 14),
            new THREE.MeshLambertMaterial({ color: "#22c55e" })
          );
          islet.position.y = 0.25;
          const stoneMat = new THREE.MeshLambertMaterial({ color: "#e7d3a3" });
          const roofMat = new THREE.MeshLambertMaterial({ color: "#b45309" });
          const t1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 5.2), stoneMat);
          t1.position.y = 2.8;
          const t2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.4, 4.0), stoneMat);
          t2.position.y = 6.5;
          const t3 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.6, 2.9), stoneMat);
          t3.position.y = 9.4;
          const roof = new THREE.Mesh(new THREE.ConeGeometry(3.5, 2.6, 4), roofMat);
          roof.rotation.y = Math.PI / 4;
          roof.position.y = 11.9;
          g.add(islet, t1, t2, t3, roof);
          this.scene.add(g);
        } else if (lm.type === "ngoc_son") {
          // Đền Ngọc Sơn & iconic vermilion-red Cầu Thê Húc Bridge!
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const island = new THREE.Mesh(
            new THREE.CylinderGeometry(14, 16, 1.1, 14),
            new THREE.MeshLambertMaterial({ color: "#16a34a" })
          );
          island.position.y = 0.25;
          const temple = new THREE.Mesh(
            new THREE.BoxGeometry(10, 4.8, 7.5),
            new THREE.MeshLambertMaterial({ color: "#fef3c7" })
          );
          temple.position.y = 3.0;
          const pagodaRoof = new THREE.Mesh(
            new THREE.ConeGeometry(8.5, 3.6, 4),
            new THREE.MeshLambertMaterial({ color: "#b91c1c" })
          );
          pagodaRoof.rotation.y = Math.PI / 4;
          pagodaRoof.position.y = 7.1;
          g.add(island, temple, pagodaRoof);

          // Red arched Cầu Thê Húc bridge stretching East toward Đinh Tiên Hoàng shore
          const bridgeMat = new THREE.MeshLambertMaterial({ color: "#ef4444" });
          for (let s = 0; s < 7; s++) {
            const frac = s / 6;
            const bx = 11 + frac * 18;
            const by = 0.8 + Math.sin(frac * Math.PI) * 2.1;
            const seg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 3.2), bridgeMat);
            seg.position.set(bx, by, 0);
            const railL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.25), bridgeMat);
            railL.position.set(bx, by + 0.65, -1.45);
            const railR = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.25), bridgeMat);
            railR.position.set(bx, by + 0.65, 1.45);
            g.add(seg, railL, railR);
          }
          this.scene.add(g);
        } else if (lm.type === "pen_tower") {
          // Tháp Bút (Pen Tower)
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(3.2, 0),
            new THREE.MeshLambertMaterial({ color: "#78716c" })
          );
          rock.position.y = 1.6;
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.65, 1.25, 10.5, 6),
            new THREE.MeshLambertMaterial({ color: "#d6d3d1" })
          );
          shaft.position.y = 7.5;
          const tip = new THREE.Mesh(
            new THREE.ConeGeometry(0.85, 2.8, 6),
            new THREE.MeshLambertMaterial({ color: "#fbbf24" })
          );
          tip.position.y = 14.0;
          g.add(rock, shaft, tip);
          this.scene.add(g);
        } else if (lm.type === "fountain") {
          // Đông Kinh Nghĩa Thục Fountain Plaza
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const basin = new THREE.Mesh(
            new THREE.CylinderGeometry(7.2, 7.8, 1.2, 16),
            new THREE.MeshLambertMaterial({ color: "#e2e8f0" })
          );
          basin.position.y = 0.6;
          const water = new THREE.Mesh(
            new THREE.CylinderGeometry(6.4, 6.4, 0.3, 16),
            new THREE.MeshLambertMaterial({ color: "#38bdf8" })
          );
          water.position.y = 1.2;
          const spire = new THREE.Mesh(
            new THREE.CylinderGeometry(1.1, 2.2, 4.4, 10),
            new THREE.MeshLambertMaterial({ color: "#f8fafc" })
          );
          spire.position.y = 3.0;
          const spray = new THREE.Mesh(
            new THREE.SphereGeometry(2.4, 8, 6),
            new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.78 })
          );
          spray.position.y = 5.6;
          g.add(basin, water, spire, spray);
          this.scene.add(g);
        } else if (lm.type === "monument") {
          // Public Park Pavilion (Lý Thái Tổ Park)
          const g = new THREE.Group();
          g.position.set(lm.x, 0, lm.z);
          const base = new THREE.Mesh(
            new THREE.BoxGeometry(10, 1.4, 10),
            new THREE.MeshLambertMaterial({ color: "#e2e8f0" })
          );
          base.position.y = 0.7;
          const body = new THREE.Mesh(
            new THREE.CylinderGeometry(3.2, 3.6, 5.2, 8),
            new THREE.MeshLambertMaterial({ color: "#f59e0b" })
          );
          body.position.y = 4.0;
          const roof = new THREE.Mesh(
            new THREE.ConeGeometry(5.6, 3.4, 8),
            new THREE.MeshLambertMaterial({ color: "#dc2626" })
          );
          roof.position.y = 8.2;
          g.add(base, body, roof);
          this.scene.add(g);
        }
      }

      // Generic cute Hanoi French-colonial townhouses along outer edge (ZERO brand signs!)
      const houseColors = ["#fef08a", "#fde68a", "#fed7aa", "#fecdd3", "#bae6fd", "#d9f99d", "#f1f5f9"];
      const roofColors = ["#b45309", "#dc2626", "#9a3412", "#475569"];
      const pts = this.track.points;
      const step = 10;
      for (let i = 0; i < pts.length; i += step) {
        const p = pts[i];
        // Outer side of counter-clockwise loop is +right (+rx, +rz)
        const bx = p.x + p.rx * (this.track.halfWidth + 15.5);
        const bz = p.z + p.rz * (this.track.halfWidth + 15.5);

        // Skip if too close to any landmark
        let skip = false;
        for (const lm of this.track.landmarks) {
          if (Math.hypot(bx - lm.x, bz - lm.z) < 18) { skip = true; break; }
        }
        if (!skip) {
          const w = 7.5 + (i % 5) * 1.1;
          const h = 9.0 + ((i * 7) % 10);
          const d = 7.5 + ((i * 3) % 4);
          const house = new THREE.Group();
          house.position.set(bx, 0, bz);
          house.rotation.y = p.yaw;

          const wall = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            new THREE.MeshLambertMaterial({ color: houseColors[(i / step) % houseColors.length | 0] })
          );
          wall.position.y = h * 0.5;
          const roof = new THREE.Mesh(
            new THREE.ConeGeometry(Math.max(w, d) * 0.72, 3.2, 4),
            new THREE.MeshLambertMaterial({ color: roofColors[(i / step) % roofColors.length | 0] })
          );
          roof.rotation.y = Math.PI / 4;
          roof.position.y = h + 1.6;
          // Cute shutter windows
          const winMat = new THREE.MeshBasicMaterial({ color: "#15803d" });
          const win1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.25), winMat);
          win1.position.set(-1.6, h * 0.62, -d * 0.51);
          const win2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.25), winMat);
          win2.position.set(1.6, h * 0.62, -d * 0.51);
          house.add(wall, roof, win1, win2);
          this.scene.add(house);
        }

        // Lakeside trees along inner & outer boulevard promenade
        if (i % 20 === 0) {
          const tx = p.x - p.rx * (this.track.halfWidth + 5.2);
          const tz = p.z - p.rz * (this.track.halfWidth + 5.2);
          addTree(tx, tz, 0.95 + (i % 3) * 0.14);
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

      // Camera update
      const player = engine.getPlayerKart();
      if (player && engine.phase !== "lobby") {
        const isBoost = player.boostTimer > 0;
        const targetFov = isBoost ? 72 : (player.isDrifting ? 65 : 61);
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, (dt || 0.016) * 7.5);
        this.camera.updateProjectionMatrix();

        const camDist = isBoost ? 13.6 : 11.8;
        const camHeight = 5.4;
        const viewYaw = player.yaw + player.visualSlipYaw * 0.25;
        const desiredPos = new THREE.Vector3(
          player.x - Math.sin(viewYaw) * camDist,
          camHeight + player.y * 0.45,
          player.z - Math.cos(viewYaw) * camDist
        );
        const desiredLook = new THREE.Vector3(
          player.x + Math.sin(player.yaw) * 11.0,
          1.75,
          player.z + Math.cos(player.yaw) * 11.0
        );

        const lerpAlpha = engine.phase === "countdown" ? 0.16 : Math.min(1, (dt || 0.016) * 10.5);
        this.camPos.lerp(desiredPos, lerpAlpha);
        this.camLook.lerp(desiredLook, Math.min(1, (dt || 0.016) * 13.0));

        const shake = engine.cameraShake || 0;
        this.camera.position.set(
          this.camPos.x + (Math.random() - 0.5) * shake * 1.4,
          this.camPos.y + (Math.random() - 0.5) * shake * 1.1,
          this.camPos.z + (Math.random() - 0.5) * shake * 1.4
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
