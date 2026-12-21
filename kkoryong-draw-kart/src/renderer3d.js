(() => {
  "use strict";

  /**
   * 🎨 3D 꼬룡이 그림레이스 렌더러 (Three.js)
   * - 플레이어/AI가 그린 선(strokes)을 실제 3D 좌·우 바퀴/다리/스프링으로 생성해
   *   실제 굴러가고/180° 교대 걸음하고/통통 튀고/뒤뚱 넘어지는 코믹 3D 연출!
   * - 벽/가드레일 0% — 넓은 초원·호수·무지개 아치로 캐주얼 포용적 코스 구현.
   */

  function makeSkyTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#38bdf8");
    g.addColorStop(0.55, "#93c5fd");
    g.addColorStop(0.85, "#fef9c3");
    g.addColorStop(1, "#bbf7d0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeGrassTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? "#22c55e" : i % 3 === 1 ? "#86efac" : "#34d399";
      const x = (i * 73) % 256;
      const y = (i * 131) % 256;
      ctx.fillRect(x, y, 6, 6);
    }
    // Cute tiny clover dots
    ctx.fillStyle = "#fef08a";
    for (let i = 0; i < 18; i += 1) {
      ctx.beginPath();
      ctx.arc((i * 59 + 19) % 256, (i * 97 + 11) % 256, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(42, 42);
    return tex;
  }

  function makeRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    // Clean pastel slate road so colorful drawn vehicles POP!
    ctx.fillStyle = "#475569";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 360; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(15,23,42,0.06)";
      ctx.fillRect((i * 47) % 256, (i * 89) % 256, 4, 8);
    }
    // Crisp bright edge lines
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(8, 0, 8, 256);
    ctx.fillRect(240, 0, 8, 256);
    // Dashed center line
    ctx.fillStyle = "#fde047";
    for (let y = 12; y < 256; y += 64) {
      ctx.fillRect(124, y, 8, 34);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeCurbTexture() {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 128;
    const ctx = c.getContext("2d");
    const stripes = ["#fb7185", "#facc15", "#38bdf8", "#a855f7"];
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = stripes[i];
      ctx.fillRect(0, i * 32, 64, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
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
    g.addColorStop(0, "#38bdf8");
    g.addColorStop(0.5, "#facc15");
    g.addColorStop(1, "#fb7185");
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
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeItemBoxTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, "#facc15");
    g.addColorStop(0.5, "#f472b6");
    g.addColorStop(1, "#38bdf8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 118, 118);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 78px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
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
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  // 그린 정규화 스트로크([{x,y}, ...])를 3D 튜브 바퀴/다리 메시로 변환!
  function buildDrawnPartMesh(normalizedStrokes, colorHex) {
    const group = new THREE.Group();
    const mat = new THREE.MeshPhongMaterial({
      color: colorHex || "#0ea5e9",
      emissive: colorHex || "#0ea5e9",
      emissiveIntensity: 0.18,
      shininess: 70,
    });
    const jointMat = new THREE.MeshPhongMaterial({ color: "#fef08a", shininess: 90 });

    // 차축 중앙 허브
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12), jointMat);
    hub.rotation.z = Math.PI * 0.5;
    group.add(hub);

    const scale = 1.15;
    const strokes = Array.isArray(normalizedStrokes) && normalizedStrokes.length
      ? normalizedStrokes
      : [[{ x: -1, y: 0 }, { x: 1, y: 0 }]];

    const segGeo = new THREE.CylinderGeometry(0.145, 0.145, 1.0, 8);
    const dotGeo = new THREE.SphereGeometry(0.155, 8, 6);
    const upVec = new THREE.Vector3(0, 1, 0);

    for (const stroke of strokes) {
      if (!stroke || stroke.length < 2) continue;
      for (let i = 0; i < stroke.length; i += 1) {
        const p = stroke[i];
        // 측면(YZ 평면)에 그림이 그대로 서도록 매핑: x -> z(앞뒤), -y -> y(상하)
        const pz = p.x * scale;
        const py = -p.y * scale;
        if (i === 0 || i === stroke.length - 1 || i % 3 === 0) {
          const cap = new THREE.Mesh(dotGeo, mat);
          cap.position.set(0, py, pz);
          group.add(cap);
        }
        if (i > 0) {
          const prev = stroke[i - 1];
          const p1 = new THREE.Vector3(0, -prev.y * scale, prev.x * scale);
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
      this.boxMeshes = [];
      this.projMeshes = [];
      this.hazardMeshes = [];
      this.textures = {};
      this.camPos = new THREE.Vector3(0, 12, 20);
      this.camLook = new THREE.Vector3(0, 2, 0);
      this.camInit = false;

      this._initThree();
      if (this.ready) {
        this._preloadDriverTextures();
        this._buildWorld();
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
        this.scene.fog = new THREE.Fog("#bae6fd", 190, 480);

        this.camera = new THREE.PerspectiveCamera(64, 16 / 9, 0.4, 700);
        const hemi = new THREE.HemisphereLight("#ffffff", "#86efac", 0.95);
        this.scene.add(hemi);
        const sun = new THREE.DirectionalLight("#fffbeb", 0.95);
        sun.position.set(120, 180, 90);
        this.scene.add(sun);

        this.shadowTex = makeShadowTexture();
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

    _buildWorld() {
      // 하늘 돔
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(560, 20, 14),
        new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false })
      );
      this.scene.add(sky);

      // 넓은 벽 없는 초원 지면
      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(1400, 1400),
        new THREE.MeshLambertMaterial({ map: makeGrassTexture() })
      );
      grass.rotation.x = -Math.PI * 0.5;
      grass.position.y = -0.25;
      this.scene.add(grass);

      // 트랙 중앙 에메랄드 연꽃 호수 (장식용 — 도로에서 멀리 떨어져 안전!)
      const lake = new THREE.Mesh(
        new THREE.CylinderGeometry(52, 52, 0.2, 28),
        new THREE.MeshPhongMaterial({ color: "#2dd4bf", emissive: "#0f766e", emissiveIntensity: 0.18, shininess: 95 })
      );
      lake.position.set(2, -0.14, -4);
      this.scene.add(lake);

      // 호수 위 귀여운 중앙 무지개 섬 + 분수
      const island = new THREE.Mesh(
        new THREE.CylinderGeometry(16, 19, 1.4, 16),
        new THREE.MeshLambertMaterial({ color: "#4ade80" })
      );
      island.position.set(2, 0.35, -4);
      this.scene.add(island);
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 4.4, 9.5, 8),
        new THREE.MeshLambertMaterial({ color: "#fef08a" })
      );
      tower.position.set(2, 5.2, -4);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(5.6, 4.6, 8),
        new THREE.MeshLambertMaterial({ color: "#f43f5e" })
      );
      roof.position.set(2, 12.0, -4);
      this.scene.add(tower, roof);

      // 멀리 떠 있는 구름 & 귀여운 열기구 (배경 몰입감, 충돌 0%!)
      const cloudMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        const r = 195 + (i % 3) * 58;
        const cg = new THREE.Group();
        cg.position.set(Math.cos(a) * r, 58 + (i % 4) * 12, Math.sin(a) * r);
        const c1 = new THREE.Mesh(new THREE.SphereGeometry(11, 8, 6), cloudMat);
        const c2 = new THREE.Mesh(new THREE.SphereGeometry(8.5, 8, 6), cloudMat);
        c2.position.set(8.5, -1.2, 1.5);
        const c3 = new THREE.Mesh(new THREE.SphereGeometry(8, 8, 6), cloudMat);
        c3.position.set(-8.5, -1.5, -1);
        cg.add(c1, c2, c3);
        this.scene.add(cg);
      }

      // 열기구 4개
      const balloonCols = ["#f43f5e", "#facc15", "#38bdf8", "#a855f7"];
      this.balloons = [];
      for (let i = 0; i < 4; i += 1) {
        const a = i * Math.PI * 0.5 + 0.4;
        const bg = new THREE.Group();
        const env = new THREE.Mesh(new THREE.SphereGeometry(7.2, 12, 10), new THREE.MeshLambertMaterial({ color: balloonCols[i] }));
        env.scale.set(1, 1.18, 1);
        const basket = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.6), new THREE.MeshLambertMaterial({ color: "#b45309" }));
        basket.position.y = -10.5;
        bg.add(env, basket);
        bg.position.set(Math.cos(a) * 185, 42 + i * 5, Math.sin(a) * 185);
        this.scene.add(bg);
        this.balloons.push({ mesh: bg, baseY: bg.position.y, phase: i * 1.5 });
      }

      // 트랙 외곽 멀리 배치된 나무·꽃 (도로 중심에서 38u+ 떨어져 충돌 0%!)
      const trunkMat = new THREE.MeshLambertMaterial({ color: "#92400e" });
      const leafCols = ["#16a34a", "#22c55e", "#15803d", "#f472b6"];
      const pts = this.track.points;
      for (let i = 0; i < pts.length; i += 12) {
        const p = pts[i];
        const side = i % 24 === 0 ? 1 : -1;
        const dist = this.track.halfWidth + 28 + (i % 5) * 6;
        const tx = p.x + p.rx * side * dist;
        const tz = p.z + p.rz * side * dist;
        // 트랙 다른 지점과 너무 가까우면 스킵
        const proj = this.track.projectPoint(tx, tz);
        if (proj.dist < this.track.halfWidth + 20) continue;
        const tg = new THREE.Group();
        tg.position.set(tx, -0.2, tz);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 4.0, 6), trunkMat);
        tr.position.y = 2.0;
        const lf = new THREE.Mesh(
          new THREE.ConeGeometry(3.8, 7.6, 7),
          new THREE.MeshLambertMaterial({ color: leafCols[i % leafCols.length] })
        );
        lf.position.y = 6.6;
        tg.add(tr, lf);
        this.scene.add(tg);
      }
    }

    _buildTrack() {
      const pts = this.track.points;
      const n = pts.length;
      const hw = this.track.halfWidth;
      const sw = hw + this.track.shoulderWidth;

      // 1) 알록달록 무지개 연석 (벽 없음! 밟고 지나가도 됨)
      const cVerts = [], cUvs = [], cIdx = [];
      for (let i = 0; i <= n; i += 1) {
        const p = pts[i % n];
        const v = (i / n) * (this.track.totalLength / 8);
        cVerts.push(p.x - p.rx * sw, -0.04, p.z - p.rz * sw);
        cVerts.push(p.x + p.rx * sw, -0.04, p.z + p.rz * sw);
        cUvs.push(0, v, 1, v);
        if (i < n) {
          const b = i * 2;
          cIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const cGeo = new THREE.BufferGeometry();
      cGeo.setAttribute("position", new THREE.Float32BufferAttribute(cVerts, 3));
      cGeo.setAttribute("uv", new THREE.Float32BufferAttribute(cUvs, 2));
      cGeo.setIndex(cIdx);
      cGeo.computeVertexNormals();
      this.scene.add(new THREE.Mesh(cGeo, new THREE.MeshLambertMaterial({ map: makeCurbTexture() })));

      // 2) 메인 아스팔트 도로 리본
      const rVerts = [], rUvs = [], rIdx = [];
      for (let i = 0; i <= n; i += 1) {
        const p = pts[i % n];
        const v = (i / n) * (this.track.totalLength / 14);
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

      // 3) 스타트/피니시 체크 라인 + 무지개 아치
      const sp = this.track.sampleAtT(0);
      const startMat = new THREE.MeshBasicMaterial({ map: makeCheckeredTexture() });
      const startLine = new THREE.Mesh(new THREE.PlaneGeometry(this.track.roadWidth, 4.6), startMat);
      startLine.rotation.x = -Math.PI * 0.5;
      startLine.rotation.z = -sp.yaw;
      startLine.position.set(sp.x, 0.05, sp.z);
      this.scene.add(startLine);

      const archGroup = new THREE.Group();
      archGroup.position.set(sp.x, 0, sp.z);
      archGroup.rotation.y = sp.yaw;
      const pillarMat = new THREE.MeshLambertMaterial({ color: "#facc15" });
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 11, 10), pillarMat);
      pL.position.set(-(hw + 2.2), 5.5, 0);
      const pR = pL.clone();
      pR.position.x = hw + 2.2;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry((hw + 2.2) * 2 + 2, 2.2, 1.4), new THREE.MeshLambertMaterial({ map: makeCheckeredTexture() }));
      topBar.position.set(0, 10.6, 0);
      archGroup.add(pL, pR, topBar);
      this.scene.add(archGroup);

      // 4) 부스트 패드
      const padMat = new THREE.MeshBasicMaterial({ map: makeBoostPadTexture(), transparent: true, opacity: 0.94 });
      for (const pad of this.track.boostPads) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(pad.width, pad.length), padMat);
        m.rotation.x = -Math.PI * 0.5;
        m.rotation.z = -pad.yaw;
        m.position.set(pad.x, 0.06, pad.z);
        this.scene.add(m);
      }

      // 5) 아이템 박스
      const boxTex = makeItemBoxTexture();
      const boxGeo = new THREE.BoxGeometry(2.3, 2.3, 2.3);
      for (const b of this.track.itemBoxes) {
        const mesh = new THREE.Mesh(
          boxGeo,
          new THREE.MeshPhongMaterial({ map: boxTex, emissive: "#f59e0b", emissiveIntensity: 0.25, shininess: 90 })
        );
        mesh.position.set(b.x, 1.9, b.z);
        this.scene.add(mesh);
        this.boxMeshes.push(mesh);
      }
    }

    _buildDynamicPools() {
      const pGeo = new THREE.SphereGeometry(0.95, 10, 8);
      for (let i = 0; i < 18; i += 1) {
        const mat = new THREE.MeshPhongMaterial({ color: "#ef4444", emissive: "#f97316", emissiveIntensity: 0.35 });
        const m = new THREE.Mesh(pGeo, mat);
        m.visible = false;
        this.scene.add(m);
        this.projMeshes.push({ mesh: m, mat });
      }
      const hGeo = new THREE.CylinderGeometry(1.4, 1.6, 0.85, 10);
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

      const root = new THREE.Group();
      // 지면 그림자
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 4.4),
        new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false })
      );
      sh.rotation.x = -Math.PI * 0.5;
      sh.position.y = 0.08;
      root.add(sh);

      // 차체 + 그려진 바퀴/다리 그룹 (뒤뚱·통통·꽈당 애니메이션 전체 적용!)
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      // 귀여운 쿠션 섀시 (꼬룡이가 올라타는 탈것 안장!)
      const chassisMat = new THREE.MeshPhongMaterial({
        color: racer.racerCfg.chassisColor || "#22c55e",
        shininess: 85,
      });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 2.7), chassisMat);
      deck.position.set(0, 1.32, 0);
      bodyGroup.add(deck);

      const seat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.36, 14),
        new THREE.MeshPhongMaterial({ color: "#fef08a", shininess: 60 })
      );
      seat.position.set(0, 1.65, -0.1);
      bodyGroup.add(seat);

      // 앞쪽 작은 코(방향 확인용!)
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 0.9, 8),
        new THREE.MeshPhongMaterial({ color: "#ffffff", shininess: 90 })
      );
      nose.rotation.x = Math.PI * 0.5;
      nose.position.set(0, 1.36, 1.68);
      bodyGroup.add(nose);

      // ★ 좌/우 차축에 실제로 플레이어가 그린 3D 바퀴/다리/스프링 장착!!
      const shapeColor = (racer.shapeCfg && racer.shapeCfg.color) || racer.racerCfg.strokeColor || "#0ea5e9";
      const axleBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 3.1, 8),
        new THREE.MeshLambertMaterial({ color: "#1e293b" })
      );
      axleBar.rotation.z = Math.PI * 0.5;
      axleBar.position.set(0, 1.12, 0);
      bodyGroup.add(axleBar);

      const wheelGroupL = buildDrawnPartMesh(racer.normalizedStrokes, shapeColor);
      wheelGroupL.position.set(-1.55, 1.12, 0);
      bodyGroup.add(wheelGroupL);

      const wheelGroupR = buildDrawnPartMesh(racer.normalizedStrokes, shapeColor);
      wheelGroupR.position.set(1.55, 1.12, 0);
      bodyGroup.add(wheelGroupR);

      // ★ 꼬룡이 캐릭터가 그린 탈것 위에 올라탄 모습!!
      const drvTex = this.textures[`back_${racer.id}`] || this.textures[`front_${racer.id}`];
      const drvMat = new THREE.SpriteMaterial({
        map: drvTex || null,
        transparent: true,
        alphaTest: 0.08,
      });
      const drvSprite = new THREE.Sprite(drvMat);
      drvSprite.center.set(0.5, 0.08);
      drvSprite.scale.set(2.95, 3.25, 1);
      drvSprite.position.set(0, 1.68, -0.08);
      bodyGroup.add(drvSprite);

      // 비눗방울 쉴드
      const shieldMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 16, 12),
        new THREE.MeshPhongMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.34, shininess: 120, depthWrite: false })
      );
      shieldMesh.position.set(0, 2.2, 0);
      shieldMesh.visible = false;
      bodyGroup.add(shieldMesh);

      // 부스트 불꽃
      const flameMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 2.6, 8),
        new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.9 })
      );
      flameMesh.rotation.x = -Math.PI * 0.5;
      flameMesh.position.set(0, 1.35, -2.45);
      flameMesh.visible = false;
      bodyGroup.add(flameMesh);

      this.scene.add(root);
      rig = {
        root,
        bodyGroup,
        wheelGroupL,
        wheelGroupR,
        drvSprite,
        drvMat,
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

      // 열기구 둥실둥실
      if (this.balloons) {
        for (const b of this.balloons) {
          b.mesh.position.y = b.baseY + Math.sin(now * 0.9 + b.phase) * 2.5;
          b.mesh.rotation.y = now * 0.25 + b.phase;
        }
      }

      // 아이템 박스 회전/부유
      for (let i = 0; i < this.track.itemBoxes.length; i += 1) {
        const b = this.track.itemBoxes[i];
        const m = this.boxMeshes[i];
        if (!m) continue;
        m.visible = b.active;
        if (b.active) {
          m.rotation.y = now * 2.2 + b.phase;
          m.rotation.x = Math.sin(now * 2.6 + b.phase) * 0.22;
          m.position.y = 1.85 + Math.sin(now * 3.4 + b.phase) * 0.35;
        }
      }

      // 모든 레이서(플레이어 + AI) 3D 업데이트
      for (const r of engine.racers) {
        const rig = this.ensureRacerRig(r);
        rig.root.position.set(r.x, 0, r.z);
        rig.root.rotation.y = r.yaw + r.visualSlipYaw;

        // 뒤뚱/통통/꽈당 3D 모션 적용!
        const hopY = Math.max(0, r.hopY + r.driftHopY);
        rig.bodyGroup.position.y = hopY;

        // 꽈당(tumble) 중에는 귀엽게 옆으로 한 바퀴 떼굴!
        if (r.tumbleTimer > 0) {
          const prog = 1 - Math.max(0, r.tumbleTimer / Math.max(0.1, r.tumbleMax));
          rig.bodyGroup.rotation.z = Math.sin(prog * Math.PI) * (r.tumbleDir || 1) * 1.45;
          rig.bodyGroup.rotation.x = Math.sin(prog * Math.PI * 2) * 0.25;
        } else if (r.spinTimer > 0) {
          rig.bodyGroup.rotation.y = r.spinTimer * 14.0;
          rig.bodyGroup.rotation.z = Math.sin(now * 22) * 0.32;
          rig.bodyGroup.rotation.x = 0;
        } else {
          rig.bodyGroup.rotation.y = 0;
          rig.bodyGroup.rotation.z = r.wobbleRoll;
          rig.bodyGroup.rotation.x = r.wobblePitch;
        }

        // ★ 모양 성격별 바퀴/다리/스프링 3D 구동!
        const style = (r.shapeCfg && r.shapeCfg.spinStyle) || "roll";
        if (style === "stride") {
          // 180° 교대 보행 (왼다리 ↔ 오른다리 반대 위상!)
          rig.wheelGroupL.rotation.x = r.wheelSpin;
          rig.wheelGroupR.rotation.x = r.wheelSpin + Math.PI;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        } else if (style === "bounce") {
          // 스프링 통통 압축/신장 스쿼시-스트레치!
          const stretch = 1 + Math.sin(r.wobblePhase * 2) * 0.28;
          const squash = 1 / Math.sqrt(Math.max(0.65, stretch));
          rig.wheelGroupL.rotation.x = Math.sin(r.wobblePhase) * 0.35;
          rig.wheelGroupR.rotation.x = -Math.sin(r.wobblePhase) * 0.35;
          rig.wheelGroupL.scale.set(squash, stretch, squash);
          rig.wheelGroupR.scale.set(squash, stretch, squash);
        } else if (style === "chaos") {
          // 엉뚱 비대칭 뒤뚱 회전!
          rig.wheelGroupL.rotation.x = r.wheelSpin * 1.15;
          rig.wheelGroupR.rotation.x = r.wheelSpin * 0.82 + 1.3;
          rig.wheelGroupL.rotation.z = Math.sin(r.wobblePhase * 1.4) * 0.24;
          rig.wheelGroupR.rotation.z = -Math.sin(r.wobblePhase * 1.4) * 0.24;
        } else {
          // roll / clunk: 양 바퀴 함께 전진 회전!
          rig.wheelGroupL.rotation.x = r.wheelSpin;
          rig.wheelGroupR.rotation.x = r.wheelSpin;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        }

        // 꼬룡이 코너 기울기 & 신나는 바운스
        rig.drvSprite.material.rotation = -r.wobbleRoll * 0.65 - r.steerValue * 0.18;
        rig.drvSprite.position.y = 1.68 + Math.abs(Math.sin(r.wobblePhase)) * 0.14;

        // 쉴드 / 부스트 불꽃
        rig.shieldMesh.visible = r.shieldTimer > 0;
        if (rig.shieldMesh.visible) {
          const s = 1 + Math.sin(now * 8) * 0.05;
          rig.shieldMesh.scale.setScalar(s);
        }
        rig.flameMesh.visible = r.boostTimer > 0 || r.chaosSurgeTimer > 0;
        if (rig.flameMesh.visible) {
          rig.flameMesh.scale.set(1, 0.8 + Math.sin(now * 34) * 0.35, 1);
        }
      }

      // 투사체 렌더링
      for (let i = 0; i < this.projMeshes.length; i += 1) {
        const slot = this.projMeshes[i];
        const p = engine.projectiles[i];
        if (!p) { slot.mesh.visible = false; continue; }
        slot.mesh.visible = true;
        slot.mesh.position.set(p.x, 1.35, p.z);
        slot.mesh.rotation.y = now * 8;
        slot.mat.color.set(p.color || "#ef4444");
      }

      // 도로 위 함정/진흙 렌더링
      for (let i = 0; i < this.hazardMeshes.length; i += 1) {
        const slot = this.hazardMeshes[i];
        const h = engine.hazards[i];
        if (!h) { slot.mesh.visible = false; continue; }
        slot.mesh.visible = true;
        slot.mesh.position.set(h.x, h.kind === "slow_zone" ? 0.14 : 0.72, h.z);
        const rScale = h.kind === "slow_zone" ? (h.radius / 1.5) : 1.0;
        slot.mesh.scale.set(rScale, h.kind === "slow_zone" ? 0.22 : 1.1, rScale);
        slot.mat.color.set(h.color || "#84cc16");
      }

      // 체이스 카메라 (플레이어 그린 탈것이 크고 생생하게 보이도록!)
      const pl = engine.player;
      if (pl) {
        const camCfg = this.cfg.camera || {};
        const boostOn = pl.boostTimer > 0 || pl.chaosSurgeTimer > 0;
        const dist = (camCfg.followDistance || 8.6) + (boostOn ? (camCfg.boostDistAdd || 1.35) : 0);
        const h = camCfg.height || 4.35;
        const fx = Math.sin(pl.yaw);
        const fz = Math.cos(pl.yaw);
        const tx = pl.x - fx * dist;
        const ty = h + Math.max(0, pl.hopY) * 0.25;
        const tz = pl.z - fz * dist;
        const lx = pl.x + fx * (camCfg.lookAheadDist || 14.0);
        const ly = camCfg.lookHeight || 2.0;
        const lz = pl.z + fz * (camCfg.lookAheadDist || 14.0);

        if (!this.camInit) {
          this.camPos.set(tx, ty, tz);
          this.camLook.set(lx, ly, lz);
          this.camInit = true;
        } else {
          const aPos = 1 - Math.exp(-(camCfg.followSmooth || 10.5) * dtSec);
          const aLook = 1 - Math.exp(-(camCfg.lookSmooth || 13.0) * dtSec);
          this.camPos.lerp(new THREE.Vector3(tx, ty, tz), aPos);
          this.camLook.lerp(new THREE.Vector3(lx, ly, lz), aLook);
        }
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camLook);

        const targetFov = (camCfg.fov || 64) + (boostOn ? (camCfg.boostFovAdd || 8.5) : 0);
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
