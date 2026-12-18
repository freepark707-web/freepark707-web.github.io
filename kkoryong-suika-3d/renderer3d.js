(() => {
  "use strict";

  const SCALE = 0.02; // 100px = 2.0 3D units
  const BOX_DEPTH = 3.8;

  let canvasEl = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let ready = false;

  let boardW = 420;
  let boardH = 580;
  let dangerY = 104;

  // Groups
  let boxGroup = null;
  let stageObstacleGroup = null;
  let fruitGroup = null;
  let fxGroup = null;
  let cloudGroup = null;
  let heldPreviewMesh = null;
  let heldPreviewTier = -1;
  let aimLineMesh = null;
  let ghostRingMesh = null;
  let dangerBarMat = null;
  let feverRimMat = null;
  let tableMatRef = null;
  let floorMatRef = null;
  let glassMatRef = null;
  let defaultRimColor = 0xf59e0b;
  let sirenMat = null;
  let rimLightRef = null;
  let hemiLightRef = null;
  let cloudMatRef = null;
  let bgClouds = [];

  // Active 3D body meshes keyed by Matter body id
  const bodyMeshes = new Map();
  // Active 3D VFX rings & burst particles
  const shockwaves = [];
  const particles3d = [];

  // Smooth camera, punch-zoom & shake state
  let baseCamZ = 22.8;
  let camTargetX = 0;
  let camCurX = 0;
  let punchZoom = 0;
  let shakeMag = 0;
  let boxJoltX = 0;
  let boxJoltY = 0;
  let boxJoltRot = 0;

  // Shared geometries & cached materials
  let sphereGeoHi = null;
  let sphereGeoMid = null;
  let sphereGeoLow = null;
  let torusGeo = null;
  let ringGeo = null;
  let watermelonTex = null;

  function to3D(x, y, z = 0) {
    return {
      x: (x - boardW * 0.5) * SCALE,
      y: (boardH * 0.5 - y) * SCALE,
      z,
    };
  }

  function makeWatermelonTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#16a34a";
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#064e3b";
    for (let i = 0; i < 10; i += 1) {
      const bx = i * 25.6;
      g.beginPath();
      g.moveTo(bx, 0);
      for (let y = 0; y <= 128; y += 16) {
        g.lineTo(bx + 6 + Math.sin(y * 0.14 + i) * 3.5, y);
      }
      for (let y = 128; y >= 0; y -= 16) {
        g.lineTo(bx - 4 + Math.sin(y * 0.14 + i) * 3.5, y);
      }
      g.closePath();
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function buildFruitMesh(tierCfg) {
    const r = tierCfg.radius * SCALE;
    const grp = new THREE.Group();
    const lv = tierCfg.level;

    if (lv >= 7 && lv <= 10) {
      // Translucent Pixar 3D Gacha Crystal Orb containing official Kkoryong 4 Dragon Brothers!
      const coreMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(tierCfg.color),
        roughness: 0.18,
        metalness: 0.08,
        transparent: true,
        opacity: 0.24,
      });
      const backGlow = new THREE.Mesh(
        new THREE.CircleGeometry(r * 0.88, 28),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(tierCfg.bgColor || "#ffffff"),
          transparent: true,
          opacity: 0.88,
        })
      );
      backGlow.position.z = -r * 0.18;
      grp.add(backGlow);

      const glassShell = new THREE.Mesh(sphereGeoHi, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(tierCfg.color),
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.34,
      }));
      glassShell.scale.setScalar(r);
      glassShell.castShadow = true;
      grp.add(glassShell);

      // Glossy equatorial rim ring (gacha capsule seam!)
      const seam = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.99, Math.max(0.035, r * 0.055), 10, 36),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(tierCfg.rimColor || tierCfg.color),
          emissive: new THREE.Color(tierCfg.color),
          emissiveIntensity: 0.28,
          roughness: 0.2,
          metalness: 0.35,
        })
      );
      grp.add(seam);

      // Top glossy specular pearl highlight
      const hl = new THREE.Mesh(
        sphereGeoLow,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 })
      );
      hl.scale.set(r * 0.22, r * 0.13, r * 0.08);
      hl.position.set(-r * 0.34, r * 0.42, r * 0.82);
      hl.rotation.z = 0.55;
      grp.add(hl);

      // Rotating star halo for T9 & T10 heroes
      if (lv >= 9) {
        const orbit = new THREE.Mesh(
          new THREE.TorusGeometry(r * 1.06, 0.028, 8, 32),
          new THREE.MeshBasicMaterial({ color: lv === 10 ? 0xfef08a : 0xf9a8d4, transparent: true, opacity: 0.7 })
        );
        orbit.rotation.x = Math.PI * 0.38;
        orbit.name = "orbitRing";
        grp.add(orbit);
      }

      // Soft inner tint sphere for 3D volume depth
      const innerTint = new THREE.Mesh(sphereGeoMid, coreMat);
      innerTint.scale.setScalar(r * 0.94);
      grp.add(innerTint);
      return grp;
    }

    if (lv === 11) {
      // T11: Legendary 3D Striped Emerald Watermelon + Rotating 3D Golden Crown!
      if (!watermelonTex) watermelonTex = makeWatermelonTexture();
      const wm = new THREE.Mesh(
        sphereGeoHi,
        new THREE.MeshStandardMaterial({
          map: watermelonTex,
          roughness: 0.18,
          metalness: 0.08,
        })
      );
      wm.scale.setScalar(r);
      wm.castShadow = true;
      wm.receiveShadow = true;
      grp.add(wm);

      // Golden Crown on top!
      const crownGrp = new THREE.Group();
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.65,
      });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.38, r * 0.34, r * 0.18, 16), goldMat);
      crownGrp.add(band);
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(r * 0.11, r * 0.26, 8), goldMat);
        spike.position.set(Math.cos(a) * r * 0.31, r * 0.17, Math.sin(a) * r * 0.31);
        crownGrp.add(spike);
      }
      crownGrp.position.y = r * 0.98;
      crownGrp.name = "crown";
      grp.add(crownGrp);

      // Rainbow legend aura ring
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(r * 1.07, 0.045, 10, 40),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.8 })
      );
      aura.name = "orbitRing";
      grp.add(aura);
      return grp;
    }

    if (lv === 5) {
      // T5: 3D Strawberry Glazed Donut with colorful 3D sprinkles!
      const dough = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.62, r * 0.38, 18, 32),
        new THREE.MeshStandardMaterial({ color: 0xf5b971, roughness: 0.55, metalness: 0.02 })
      );
      dough.castShadow = true;
      grp.add(dough);

      const icing = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.62, r * 0.32, 14, 32),
        new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.18, metalness: 0.05 })
      );
      icing.position.z = r * 0.12;
      grp.add(icing);

      // Soft cream center plug so face reads cleanly
      const centerDisc = new THREE.Mesh(
        new THREE.CircleGeometry(r * 0.36, 18),
        new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.6 })
      );
      centerDisc.position.z = r * 0.04;
      grp.add(centerDisc);

      // Colorful 3D sugar sprinkles
      const spColors = [0xfef08a, 0x38bdf8, 0x4ade80, 0xffffff, 0xfb923c];
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2 + 0.2;
        const sp = new THREE.Mesh(
          new THREE.BoxGeometry(r * 0.16, r * 0.06, r * 0.06),
          new THREE.MeshStandardMaterial({ color: spColors[i % spColors.length], roughness: 0.2 })
        );
        sp.position.set(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.42);
        sp.rotation.z = a + 0.8;
        grp.add(sp);
      }
      return grp;
    }

    // T1..T4 & T6: Sculpted Glossy Pixar 3D Fruits!
    const baseMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(tierCfg.color),
      roughness: lv === 6 ? 0.16 : 0.24,
      metalness: lv === 6 ? 0.08 : 0.03,
    });
    const body = new THREE.Mesh(sphereGeoHi, baseMat);
    body.scale.set(r, lv === 2 ? r * 1.05 : r, r * 0.94);
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    // Glossy Pixar specular highlight dot
    const spec = new THREE.Mesh(
      sphereGeoLow,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
    );
    spec.scale.set(r * 0.22, r * 0.13, r * 0.08);
    spec.position.set(-r * 0.34, r * 0.38, r * 0.78);
    spec.rotation.z = 0.6;
    grp.add(spec);

    // Unique 3D botanical details per fruit!
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });

    if (lv === 1) {
      // Cherry stem + mini leaf
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.08, r * 0.08, r * 0.65, 8), leafMat);
      stem.position.set(r * 0.12, r * 1.12, 0);
      stem.rotation.z = -0.25;
      grp.add(stem);
      const leaf = new THREE.Mesh(sphereGeoLow, leafMat);
      leaf.scale.set(r * 0.34, r * 0.16, r * 0.12);
      leaf.position.set(r * 0.36, r * 1.24, 0.02);
      leaf.rotation.z = 0.35;
      grp.add(leaf);
    } else if (lv === 2) {
      // Strawberry green leafy crown + golden seeds
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const sepal = new THREE.Mesh(sphereGeoLow, leafMat);
        sepal.scale.set(r * 0.34, r * 0.12, r * 0.18);
        sepal.position.set(Math.cos(a) * r * 0.26, r * 0.96, Math.sin(a) * r * 0.22);
        sepal.rotation.z = Math.cos(a) * -0.4;
        grp.add(sepal);
      }
      const seedMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      for (let i = 0; i < 7; i += 1) {
        const a = -0.9 + (i / 6) * 1.8;
        const seed = new THREE.Mesh(sphereGeoLow, seedMat);
        seed.scale.set(r * 0.06, r * 0.09, r * 0.05);
        seed.position.set(Math.sin(a) * r * 0.65, -r * 0.15 + (i % 2) * r * 0.36, r * 0.78);
        grp.add(seed);
      }
    } else if (lv === 3) {
      // Grape glossy berry bumps around edge + vine stem
      const bumpMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.2 });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const b = new THREE.Mesh(sphereGeoLow, bumpMat);
        b.scale.setScalar(r * 0.34);
        b.position.set(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.12);
        grp.add(b);
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.08, r * 0.1, r * 0.42, 8), leafMat);
      stem.position.set(0, r * 1.08, 0);
      grp.add(stem);
    } else if (lv === 4) {
      // Dekopon (한라봉) signature top bump + twin leaves!
      const knob = new THREE.Mesh(sphereGeoLow, baseMat);
      knob.scale.set(r * 0.34, r * 0.28, r * 0.34);
      knob.position.set(0, r * 0.98, 0);
      grp.add(knob);
      const leaf = new THREE.Mesh(sphereGeoLow, leafMat);
      leaf.scale.set(r * 0.36, r * 0.14, r * 0.12);
      leaf.position.set(r * 0.28, r * 1.15, 0.04);
      leaf.rotation.z = 0.4;
      grp.add(leaf);
    } else if (lv === 6) {
      // Apple brown stem + crisp green leaf
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.06, r * 0.08, r * 0.38, 8), stemMat);
      stem.position.set(0, r * 1.05, 0);
      stem.rotation.z = -0.15;
      grp.add(stem);
      const leaf = new THREE.Mesh(sphereGeoLow, leafMat);
      leaf.scale.set(r * 0.34, r * 0.15, r * 0.12);
      leaf.position.set(r * 0.24, r * 1.12, 0.04);
      leaf.rotation.z = 0.45;
      grp.add(leaf);
    }

    return grp;
  }

  function buildCloudDropper() {
    const grp = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.36,
      metalness: 0.02,
      emissive: 0xfff7ed,
      emissiveIntensity: 0.18,
    });
    cloudMatRef = cloudMat;
    const puffs = [
      [0, 0.14, 0, 0.54],
      [-0.44, 0.04, 0.04, 0.42],
      [0.44, 0.04, 0.04, 0.42],
      [-0.22, 0.24, -0.05, 0.38],
      [0.22, 0.24, -0.05, 0.38],
    ];
    for (const [px, py, pz, pr] of puffs) {
      const m = new THREE.Mesh(sphereGeoMid, cloudMat);
      m.position.set(px, py, pz);
      m.scale.setScalar(pr);
      m.castShadow = true;
      grp.add(m);
    }
    // Cute cloud eyes & rosy cheeks
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x3b2314 });
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xf9a8d4 });
    [-0.17, 0.17].forEach((ex) => {
      const eye = new THREE.Mesh(sphereGeoLow, eyeMat);
      eye.scale.set(0.065, 0.08, 0.04);
      eye.position.set(ex, 0.12, 0.50);
      grp.add(eye);
      const cheek = new THREE.Mesh(sphereGeoLow, blushMat);
      cheek.scale.set(0.095, 0.06, 0.03);
      cheek.position.set(ex * 1.75, 0.03, 0.48);
      grp.add(cheek);
    });
    return grp;
  }

  function buildGlassBox() {
    const grp = new THREE.Group();
    const bw = boardW * SCALE;
    const bh = boardH * SCALE;
    const wallT = 0.26;
    const depth = BOX_DEPTH;

    // Warm sunlit maple-wood tabletop shelf underneath
    tableMatRef = new THREE.MeshStandardMaterial({ color: 0xe6a562, roughness: 0.62, metalness: 0.04 });
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 7.5, 0.9, depth + 5.5),
      tableMatRef
    );
    table.position.set(0, -bh * 0.5 - 0.68, -0.35);
    table.receiveShadow = true;
    grp.add(table);

    // Rich caramel-oak bevel container floor slab
    floorMatRef = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.36, metalness: 0.08 });
    const floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bw + wallT * 2 + 0.16, 0.46, depth + 0.24),
      floorMatRef
    );
    floorMesh.position.set(0, -bh * 0.5 - 0.18, 0);
    floorMesh.receiveShadow = true;
    grp.add(floorMesh);

    // Inner cozy warm cream cushion pad
    const innerPad = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.1, depth - 0.14),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.58 })
    );
    innerPad.position.set(0, -bh * 0.5 + 0.03, 0);
    innerPad.receiveShadow = true;
    grp.add(innerPad);

    // Frosted glass back panel with subtle sky-cream gradient tint
    const backGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(bw, bh),
      new THREE.MeshStandardMaterial({
        color: 0xfff8eb,
        roughness: 0.35,
        metalness: 0.05,
        transparent: true,
        opacity: 0.54,
      })
    );
    backGlass.position.set(0, 0, -depth * 0.5);
    backGlass.receiveShadow = true;
    grp.add(backGlass);

    // Left & Right translucent crystal acrylic glass walls (crisp icy-blue glass tint!)
    glassMatRef = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
    });
    const sideGeo = new THREE.BoxGeometry(wallT, bh + 0.2, depth);
    const leftWall = new THREE.Mesh(sideGeo, glassMatRef);
    leftWall.position.set(-bw * 0.5 - wallT * 0.5, 0, 0);
    grp.add(leftWall);

    const rightWall = new THREE.Mesh(sideGeo, glassMatRef);
    rightWall.position.set(bw * 0.5 + wallT * 0.5, 0, 0);
    grp.add(rightWall);

    // Crisp acrylic vertical glow rails (warm golden-amber bevel frame — shifts to rainbow in FEVER!)
    feverRimMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.18,
    });
    const railGeoV = new THREE.CylinderGeometry(0.085, 0.085, bh + 0.25, 12);
    [-1, 1].forEach((side) => {
      const frontRail = new THREE.Mesh(railGeoV, feverRimMat);
      frontRail.position.set(side * (bw * 0.5 + wallT * 0.5), 0, depth * 0.5);
      grp.add(frontRail);
      const backRail = new THREE.Mesh(railGeoV, feverRimMat);
      backRail.position.set(side * (bw * 0.5 + wallT * 0.5), 0, -depth * 0.5);
      grp.add(backRail);
    });
    const bottomRail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, bw + wallT * 2, 12),
      feverRimMat
    );
    bottomRail.rotation.z = Math.PI * 0.5;
    bottomRail.position.set(0, -bh * 0.5 - 0.02, depth * 0.5);
    grp.add(bottomRail);

    // 3D Glowing Red Danger Line across front & back of the container
    dangerBarMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.55,
    });
    const dy3 = (boardH * 0.5 - dangerY) * SCALE;
    const dashCount = 15;
    const segW = (bw - 0.4) / dashCount;
    for (let i = 0; i < dashCount; i += 1) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(segW * 0.58, 0.085, 0.08), dangerBarMat);
      dash.position.set(-bw * 0.5 + 0.2 + segW * (i + 0.5), dy3, depth * 0.48);
      grp.add(dash);
    }

    // Twin 3D Siren Warning Beacons on top corners of the 3D Glass Box!
    sirenMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.12,
      metalness: 0.15,
    });
    [-1, 1].forEach((side) => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), sirenMat);
      cap.position.set(side * (bw * 0.5 + wallT * 0.5), bh * 0.5 + 0.18, depth * 0.5);
      grp.add(cap);
    });

    return grp;
  }

  function init(canvas, cfg) {
    if (!window.THREE || !canvas) return false;
    canvasEl = canvas;
    boardW = cfg.boardW || 420;
    boardH = cfg.boardH || 580;
    dangerY = cfg.dangerY || 104;

    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (_) {
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;

    scene = new THREE.Scene();

    // Camera positioned to frame the entire 3D Glass Box + Cloud Dropper cleanly!
    camera = new THREE.PerspectiveCamera(34, 4 / 5, 0.1, 100);
    camera.position.set(0, 1.35, 22.8);
    camera.lookAt(0, 0.1, 0);

    // Pixar Studio 3-Point Warm Lighting
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0xfde68a, 0.95);
    hemiLightRef = hemi;
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(7, 14, 15);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 40;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -10;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfecdd3, 0.48);
    rimLight.position.set(-9, 6, 8);
    rimLightRef = rimLight;
    scene.add(rimLight);

    sphereGeoHi = new THREE.SphereGeometry(1, 28, 22);
    sphereGeoMid = new THREE.SphereGeometry(1, 18, 14);
    sphereGeoLow = new THREE.SphereGeometry(1, 12, 10);
    torusGeo = new THREE.TorusGeometry(1, 0.08, 10, 32);
    ringGeo = new THREE.RingGeometry(0.84, 1.0, 32);

    // Floating dreamy background pastel clouds (adds lively depth!)
    bgClouds = [];
    const bgCloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, transparent: true, opacity: 0.75 });
    [
      [-7.2, 6.2, -9.5, 1.35],
      [7.6, 4.8, -11.0, 1.55],
      [-5.8, -1.5, -12.0, 1.2],
      [6.4, -3.2, -10.0, 1.15],
    ].forEach(([cx, cy, cz, sc]) => {
      const c = new THREE.Group();
      [[0, 0, 0, 1], [-0.8, -0.1, 0, 0.75], [0.85, -0.1, 0, 0.78]].forEach(([x, y, z, r]) => {
        const p = new THREE.Mesh(sphereGeoLow, bgCloudMat);
        p.position.set(x, y, z);
        p.scale.setScalar(r);
        c.add(p);
      });
      c.position.set(cx, cy, cz);
      c.scale.setScalar(sc);
      c.userData = { baseX: cx, phase: Math.random() * Math.PI * 2 };
      scene.add(c);
      bgClouds.push(c);
    });

    boxGroup = buildGlassBox();
    scene.add(boxGroup);

    stageObstacleGroup = new THREE.Group();
    boxGroup.add(stageObstacleGroup);

    fruitGroup = new THREE.Group();
    boxGroup.add(fruitGroup);

    fxGroup = new THREE.Group();
    boxGroup.add(fxGroup);

    // 3D Cloud Dropper + Aiming Laser + Ghost Ring
    cloudGroup = buildCloudDropper();
    boxGroup.add(cloudGroup);

    aimLineMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 1, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62 })
    );
    boxGroup.add(aimLineMesh);

    ghostRingMesh = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
    );
    boxGroup.add(ghostRingMesh);

    resize();
    ready = true;
    return true;
  }

  function resize() {
    if (!renderer || !camera || !canvasEl) return;
    const rect = canvasEl.parentElement.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(260, Math.round(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;

    // Fit full 3D Glass Box + Cloud Dropper cleanly inside ANY mobile/desktop aspect ratio!
    const totalH = (boardH + 128) * SCALE;
    const totalW = (boardW + 78) * SCALE;
    const fovRad = (camera.fov * Math.PI) / 180;
    const distV = (totalH * 0.5) / Math.tan(fovRad * 0.5);
    const distH = (totalW * 0.5) / (Math.tan(fovRad * 0.5) * camera.aspect);
    baseCamZ = Math.max(distV, distH) + BOX_DEPTH * 0.5;
    camera.position.z = baseCamZ;
    camera.updateProjectionMatrix();
  }

  function spawnLandFX(x, y, radiusPx, colorHex) {
    if (!ready) return;
    const pos = to3D(x, y + radiusPx * 0.72, 0.35);
    const r3 = Math.max(0.22, radiusPx * SCALE * 0.72);
    const ring = new THREE.Mesh(
      torusGeo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex || "#ffffff"), transparent: true, opacity: 0.65 })
    );
    ring.position.set(pos.x, pos.y, pos.z);
    ring.rotation.x = Math.PI * 0.42;
    ring.scale.setScalar(r3 * 0.45);
    fxGroup.add(ring);
    shockwaves.push({ mesh: ring, age: 0, maxAge: 0.28, startR: r3 * 0.45, endR: r3 * 1.55 });
  }

  function spawnMergeFX(x, y, radiusPx, colorHex, tierLevel, comboCount = 1) {
    if (!ready) return;
    const pos = to3D(x, y, 0.45);
    const r3 = radiusPx * SCALE;
    const boost = 1 + Math.min(0.8, (comboCount - 1) * 0.22);

    // 1) Primary blazing colored 3D shockwave ring
    const ring = new THREE.Mesh(
      torusGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0.98,
      })
    );
    ring.position.set(pos.x, pos.y, pos.z);
    ring.scale.setScalar(r3 * 0.6);
    fxGroup.add(ring);
    shockwaves.push({ mesh: ring, age: 0, maxAge: 0.46, startR: r3 * 0.6, endR: r3 * 2.65 * boost });

    // 2) Secondary blinding white-gold inner plasma ring!
    const innerRing = new THREE.Mesh(
      torusGeo,
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 })
    );
    innerRing.position.set(pos.x, pos.y, pos.z + 0.15);
    innerRing.scale.setScalar(r3 * 0.35);
    fxGroup.add(innerRing);
    shockwaves.push({ mesh: innerRing, age: 0, maxAge: 0.32, startR: r3 * 0.35, endR: r3 * 1.9 * boost });

    // 3) Explosive 3D glossy juice droplets + golden starburst shards flying toward camera!
    const count = Math.min(36, 12 + tierLevel * 2 + comboCount * 4);
    const col = new THREE.Color(colorHex);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = (3.4 + Math.random() * 5.8) * (0.78 + tierLevel * 0.08) * boost;
      const isSpark = i % 3 === 0;
      const pMat = new THREE.MeshStandardMaterial({
        color: isSpark ? 0xfef08a : col,
        emissive: isSpark ? 0xf59e0b : col,
        emissiveIntensity: 0.65,
        roughness: 0.12,
      });
      const pm = new THREE.Mesh(sphereGeoLow, pMat);
      pm.position.set(pos.x, pos.y, pos.z + Math.random() * 0.45);
      const sz = (0.11 + Math.random() * 0.13) * (1 + tierLevel * 0.06);
      pm.scale.setScalar(sz);
      fxGroup.add(pm);
      particles3d.push({
        mesh: pm,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + 2.5,
        vz: (Math.random() * 0.8 + 0.2) * 3.8,
        age: 0,
        maxAge: 0.48 + Math.random() * 0.36,
        baseSz: sz,
      });
    }

    // 4) REAL ARCADE CAMERA PUNCH-ZOOM + HEAVY SHAKE + BOX MICRO-THUMP!
    const punch = Math.min(1.85, 0.32 + tierLevel * 0.11 + Math.max(0, comboCount - 1) * 0.32);
    punchZoom = Math.max(punchZoom, punch);
    shakeMag = Math.max(shakeMag, Math.min(0.62, 0.09 + tierLevel * 0.032 + Math.max(0, comboCount - 1) * 0.10));
    if (tierLevel >= 6 || comboCount >= 2) {
      boxJoltY = Math.max(boxJoltY, 0.12 + tierLevel * 0.018);
      boxJoltRot = Math.max(boxJoltRot, 0.018 + Math.max(0, comboCount - 1) * 0.012);
    }
  }

  function triggerBoxShake() {
    boxJoltX = 0.42;
    boxJoltY = 0.26;
    boxJoltRot = 0.085;
    shakeMag = Math.max(shakeMag, 0.24);
  }

  function clearAllFruits() {
    bodyMeshes.forEach((entry) => {
      fruitGroup.remove(entry.mesh);
    });
    bodyMeshes.clear();
  }

  function setStageGeometry(stageCfg) {
    if (!ready || !stageObstacleGroup) return;
    while (stageObstacleGroup.children.length) {
      stageObstacleGroup.remove(stageObstacleGroup.children[0]);
    }
    // Apply World Theme 3D colors!
    const theme = stageCfg && stageCfg.theme ? stageCfg.theme : null;
    if (floorMatRef) floorMatRef.color.setHex(theme ? theme.floor : 0xb45309);
    if (tableMatRef) tableMatRef.color.setHex(theme ? theme.table : 0xe6a562);
    if (glassMatRef) glassMatRef.color.setHex(theme ? theme.glass : 0xe0f2fe);
    defaultRimColor = theme ? theme.rim : 0xf59e0b;
    if (!stageCfg) return;

    // 1) 3D Pinball Bumpers (Glowing neon cylinders + golden halo!)
    (stageCfg.bumpers || []).forEach((bm) => {
      const p3 = to3D(bm.x, bm.y, 0);
      const r3 = bm.r * SCALE;
      const grp = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(r3, r3, BOX_DEPTH * 0.78, 24),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(bm.color || "#f59e0b"),
          emissive: new THREE.Color(bm.color || "#f59e0b"),
          emissiveIntensity: 0.42,
          roughness: 0.16,
          metalness: 0.25,
        })
      );
      cyl.rotation.x = Math.PI * 0.5;
      grp.add(cyl);

      const cap = new THREE.Mesh(
        new THREE.TorusGeometry(r3 * 1.02, 0.06, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      cap.position.z = BOX_DEPTH * 0.39;
      grp.add(cap);

      grp.position.set(p3.x, p3.y, 0);
      stageObstacleGroup.add(grp);
    });

    // 2) 3D Carved Wood V-Slopes
    (stageCfg.slopes || []).forEach((sl) => {
      const p3 = to3D(sl.x, sl.y, 0);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(sl.w * SCALE, sl.h * SCALE, BOX_DEPTH * 0.88),
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0x92400e,
          emissiveIntensity: 0.15,
          roughness: 0.32,
          metalness: 0.1,
        })
      );
      mesh.position.set(p3.x, p3.y, 0);
      mesh.rotation.z = -sl.angle;
      stageObstacleGroup.add(mesh);
    });

    // 3) 3D Springy Emerald Trampoline Pads
    (stageCfg.trampolines || []).forEach((tr) => {
      const p3 = to3D(tr.x, tr.y, 0);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(tr.w * SCALE, tr.h * SCALE, BOX_DEPTH * 0.86),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.55,
          roughness: 0.18,
          metalness: 0.15,
        })
      );
      pad.position.set(p3.x, p3.y, 0);
      stageObstacleGroup.add(pad);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(tr.w * SCALE * 0.82, 0.06, BOX_DEPTH * 0.88),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      stripe.position.set(p3.x, p3.y + tr.h * SCALE * 0.52, 0);
      stageObstacleGroup.add(stripe);
    });
  }

  function syncFruitStatusOverlays(mesh, item, t) {
    const r = item.tier.radius * SCALE;
    // 🧊 3D Translucent Frost Ice Crystal Cube around frozen fruits!
    let iceMesh = mesh.getObjectByName("iceCage");
    if (item.frozen) {
      if (!iceMesh) {
        iceMesh = new THREE.Mesh(
          new THREE.BoxGeometry(r * 2.18, r * 2.18, r * 2.18),
          new THREE.MeshPhysicalMaterial({
            color: 0x7dd3fc,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.28,
            roughness: 0.06,
            metalness: 0.1,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.44,
          })
        );
        iceMesh.name = "iceCage";
        mesh.add(iceMesh);
      }
      iceMesh.visible = true;
      iceMesh.rotation.y = Math.sin(t * 0.8 + item.id) * 0.12;
    } else if (iceMesh) {
      iceMesh.visible = false;
    }

    // 💣 3D Bomb Fuse & Blazing Spark on top of time-bomb fruits!
    let bombGrp = mesh.getObjectByName("bombFuse");
    if (item.bombTurns > 0) {
      if (!bombGrp) {
        bombGrp = new THREE.Group();
        bombGrp.name = "bombFuse";
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.28, r * 0.34, r * 0.25, 12),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.6 })
        );
        cap.position.y = r * 1.02;
        bombGrp.add(cap);
        const spark = new THREE.Mesh(
          sphereGeoLow,
          new THREE.MeshBasicMaterial({ color: 0xff2222 })
        );
        spark.scale.setScalar(r * 0.26);
        spark.position.y = r * 1.28;
        spark.name = "bombSpark";
        bombGrp.add(spark);
        mesh.add(bombGrp);
      }
      bombGrp.visible = true;
      const sp = bombGrp.getObjectByName("bombSpark");
      if (sp) {
        const pulse = 0.8 + Math.abs(Math.sin(t * (item.bombTurns <= 2 ? 26 : 12))) * 0.65;
        sp.scale.setScalar(r * 0.24 * pulse);
        sp.material.color.set(Math.sin(t * 24) > 0 ? 0xfef08a : 0xef4444);
      }
    } else if (bombGrp) {
      bombGrp.visible = false;
    }

    // 🌟 3D Sparkling Golden Lucky Star Ring around Lucky orbs (W1 signature gimmick!)
    let luckyRing = mesh.getObjectByName("luckyHalo");
    if (item.lucky) {
      if (!luckyRing) {
        luckyRing = new THREE.Mesh(
          new THREE.TorusGeometry(r * 1.15, Math.max(0.04, r * 0.08), 10, 32),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 })
        );
        luckyRing.name = "luckyHalo";
        mesh.add(luckyRing);
      }
      luckyRing.visible = true;
      luckyRing.rotation.z = t * 2.8;
      luckyRing.rotation.x = Math.sin(t * 2.2) * 0.45;
    } else if (luckyRing) {
      luckyRing.visible = false;
    }
  }

  function render(state, dt) {
    if (!ready) return;
    const t = performance.now() * 0.001;

    // 1) Sync active 3D Fruit & Crystal Orb meshes with Matter.js bodies
    const aliveIds = new Set();
    for (const item of state.fruits) {
      aliveIds.add(item.id);
      let entry = bodyMeshes.get(item.id);
      if (!entry || entry.level !== item.tier.level) {
        if (entry) fruitGroup.remove(entry.mesh);
        const mesh = buildFruitMesh(item.tier);
        fruitGroup.add(mesh);
        entry = { mesh, level: item.tier.level };
        bodyMeshes.set(item.id, entry);
      }
      const p3 = to3D(item.x, item.y, 0);
      entry.mesh.position.set(p3.x, p3.y, 0);
      // Capsule heroes stay upright (gentle playful wobble); fruits spin freely with physics!
      if (item.tier.level >= 7 && item.tier.level <= 10) {
        entry.mesh.rotation.z = Math.sin(item.angle) * 0.14;
        entry.mesh.rotation.y = Math.sin(t * 1.4 + item.id) * 0.16;
      } else {
        entry.mesh.rotation.z = -item.angle;
        entry.mesh.rotation.y = Math.sin(t * 0.9 + item.id) * 0.1;
      }

      // Elastic 3D Squash & Stretch spring scale!
      const sx = item.scaleX || 1;
      const sy = item.scaleY || 1;
      entry.mesh.scale.set(sx, sy, (sx + sy) * 0.5);

      // Rotate hero orbit rings & golden crown + sync Ice/Bomb 3D overlays!
      const orbit = entry.mesh.getObjectByName("orbitRing");
      if (orbit) orbit.rotation.z = t * 1.8;
      const crown = entry.mesh.getObjectByName("crown");
      if (crown) crown.rotation.y = t * 1.6;
      syncFruitStatusOverlays(entry.mesh, item, t);
    }

    // Remove dead meshes
    bodyMeshes.forEach((entry, id) => {
      if (!aliveIds.has(id)) {
        fruitGroup.remove(entry.mesh);
        bodyMeshes.delete(id);
      }
    });

    // 2) Cloud Dropper (shivers red when shot clock < 2.5s!) + Held Fruit + Aim Laser + Ghost Ring
    const dropPos3 = to3D(state.dropX, state.dropY, 0);
    const shotPanic = Boolean(state.canDrop && !state.gameOver && state.shotClockRemain > 0 && state.shotClockRemain <= 2.5);
    const panicShiver = shotPanic ? Math.sin(t * 58) * (0.14 * (1 - state.shotClockRemain / 2.5) + 0.05) : 0;
    cloudGroup.position.set(dropPos3.x + panicShiver, dropPos3.y + 0.92 + Math.sin(t * 3.4) * 0.08, 0.15);
    cloudGroup.visible = !state.gameOver;
    if (cloudMatRef) {
      if (shotPanic) {
        cloudMatRef.color.set(0xfecdd3);
        cloudMatRef.emissive.set(0xef4444);
        cloudMatRef.emissiveIntensity = 0.25 + Math.abs(Math.sin(t * 20)) * 0.35;
      } else {
        cloudMatRef.color.set(0xffffff);
        cloudMatRef.emissive.set(0xfff7ed);
        cloudMatRef.emissiveIntensity = 0.18;
      }
    }

    if (state.canDrop && !state.gameOver && state.heldTier) {
      if (!heldPreviewMesh || heldPreviewTier !== state.heldTier.level) {
        if (heldPreviewMesh) boxGroup.remove(heldPreviewMesh);
        heldPreviewMesh = buildFruitMesh(state.heldTier);
        boxGroup.add(heldPreviewMesh);
        heldPreviewTier = state.heldTier.level;
      }
      heldPreviewMesh.visible = true;
      heldPreviewMesh.position.set(dropPos3.x, dropPos3.y, 0.1);
      heldPreviewMesh.rotation.y = Math.sin(t * 2.2) * 0.22;

      // Vertical aim beam down to predicted ghost landing Y
      const ghostY3 = to3D(state.dropX, state.ghostLandingY, 0).y;
      const lineTop = dropPos3.y - state.heldTier.radius * SCALE;
      const lineLen = Math.max(0.2, lineTop - ghostY3);
      aimLineMesh.visible = true;
      aimLineMesh.scale.set(1, lineLen, 1);
      aimLineMesh.position.set(dropPos3.x, ghostY3 + lineLen * 0.5, 0.25);

      ghostRingMesh.visible = true;
      ghostRingMesh.position.set(dropPos3.x, ghostY3, 0.45);
      ghostRingMesh.scale.setScalar(state.heldTier.radius * SCALE * (0.96 + Math.sin(t * 6) * 0.04));
      ghostRingMesh.material.color.set(state.heldTier.color);
    } else {
      if (heldPreviewMesh) heldPreviewMesh.visible = false;
      aimLineMesh.visible = false;
      ghostRingMesh.visible = false;
    }

    // 3) Danger Red Bar & Fever Rainbow Rim animation
    if (dangerBarMat) {
      if (state.dangerRatio > 0) {
        dangerBarMat.color.set(0xef4444);
        dangerBarMat.opacity = 0.55 + Math.abs(Math.sin(t * 14)) * 0.45;
      } else {
        dangerBarMat.color.set(0xf87171);
        dangerBarMat.opacity = 0.68;
      }
    }
    if (feverRimMat) {
      if (state.feverActive) {
        const hue = (t * 0.9) % 1;
        feverRimMat.emissive.setHSL(hue, 0.95, 0.55);
        feverRimMat.emissiveIntensity = 1.25;
      } else if (state.dangerRatio > 0 || state.tensionLevel > 0.55) {
        feverRimMat.emissive.set(0xef4444);
        feverRimMat.emissiveIntensity = 0.45 + Math.abs(Math.sin(t * 14)) * 0.85;
      } else {
        feverRimMat.emissive.setHex(defaultRimColor);
        feverRimMat.emissiveIntensity = 0.28;
      }
    }
    if (sirenMat) {
      if (state.dangerRatio > 0 || state.tensionLevel > 0.65) {
        const strobe = Math.abs(Math.sin(t * 16));
        sirenMat.color.set(0xff2222);
        sirenMat.emissive.set(0xef4444);
        sirenMat.emissiveIntensity = 0.6 + strobe * 1.4;
      } else if (state.feverActive) {
        sirenMat.color.set(0xfef08a);
        sirenMat.emissive.setHSL((t * 0.9) % 1, 0.95, 0.55);
        sirenMat.emissiveIntensity = 1.2;
      } else {
        sirenMat.color.set(0xfef3c7);
        sirenMat.emissive.set(0xf59e0b);
        sirenMat.emissiveIntensity = 0.25;
      }
    }

    // 3D Lighting Tone Shift during FEVER OVERDRIVE!
    if (rimLightRef && hemiLightRef) {
      if (state.feverActive) {
        rimLightRef.color.setHSL((t * 0.55) % 1, 0.95, 0.62);
        rimLightRef.intensity = 1.25;
        hemiLightRef.color.set(0xfef08a);
      } else {
        rimLightRef.color.set(0xfecdd3);
        rimLightRef.intensity = 0.48;
        hemiLightRef.color.set(0xfffbeb);
      }
    }

    // 4) Update 3D VFX (shockwaves & glossy splash droplets)
    for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = shockwaves[i];
      sw.age += dt;
      const p = sw.age / sw.maxAge;
      if (p >= 1) {
        fxGroup.remove(sw.mesh);
        sw.mesh.material.dispose();
        shockwaves.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - p, 3);
        sw.mesh.scale.setScalar(sw.startR + (sw.endR - sw.startR) * ease);
        sw.mesh.material.opacity = (1 - p) * 0.9;
      }
    }

    for (let i = particles3d.length - 1; i >= 0; i -= 1) {
      const pt = particles3d[i];
      pt.age += dt;
      const p = pt.age / pt.maxAge;
      if (p >= 1) {
        fxGroup.remove(pt.mesh);
        pt.mesh.material.dispose();
        particles3d.splice(i, 1);
      } else {
        pt.vy -= 11.5 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(pt.baseSz * (1 - p * 0.85));
      }
    }

    // 5) Floating background pastel clouds
    for (const c of bgClouds) {
      c.position.x = c.userData.baseX + Math.sin(t * 0.35 + c.userData.phase) * 0.9;
    }

    // 6) Dynamic 3D Parallax Camera Tilt + Punch Zoom + Shake Decay!
    camTargetX = ((state.dropX / boardW) - 0.5) * 1.65;
    camCurX += (camTargetX - camCurX) * Math.min(1, dt * 7);

    const sx = shakeMag > 0.002 ? (Math.random() - 0.5) * shakeMag : 0;
    const sy = shakeMag > 0.002 ? (Math.random() - 0.5) * shakeMag : 0;
    shakeMag *= Math.pow(0.0008, dt);
    punchZoom *= Math.pow(0.0005, dt);

    // Box Shake Jolt spring decay
    boxJoltX *= Math.pow(0.002, dt);
    boxJoltY *= Math.pow(0.002, dt);
    boxJoltRot *= Math.pow(0.002, dt);
    const osc = Math.sin(t * 48);
    boxGroup.position.x = boxJoltX * osc;
    boxGroup.position.y = Math.abs(boxJoltY * osc);
    boxGroup.rotation.z = boxJoltRot * osc + (state.waveTilt || 0);

    camera.position.x = camCurX + sx;
    camera.position.y = 1.15 + sy;
    camera.position.z = baseCamZ - punchZoom;
    camera.lookAt(0, 0.15, 0);
    camera.updateMatrixWorld();

    renderer.render(scene, camera);
  }

  function projectToScreen(x, y, z = 0) {
    if (!ready || !camera || !canvasEl) return null;
    const p3 = to3D(x, y, z);
    const v = new THREE.Vector3(p3.x, p3.y, p3.z);
    if (boxGroup) v.applyMatrix4(boxGroup.matrixWorld);
    v.project(camera);
    const w = canvasEl.clientWidth || 400;
    const h = canvasEl.clientHeight || 500;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
    };
  }

  function projectRadius(x, y, radiusPx) {
    const a = projectToScreen(x, y, 0.2);
    const b = projectToScreen(x + radiusPx, y, 0.2);
    if (!a || !b) return radiusPx;
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  window.SUIKA_3D = {
    init,
    resize,
    render,
    spawnMergeFX,
    spawnLandFX,
    triggerBoxShake,
    clearAllFruits,
    setStageGeometry,
    projectToScreen,
    projectRadius,
    isReady: () => ready,
  };
})();
