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

  class Kkoryong3DRenderer {
    constructor(canvas, worldColliders) {
      this.canvas = canvas;
      this.ready = false;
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
      this.camInitialized = false;

      // 균형 잡힌 월광 + 눈밭 반사광 조명 (눈바닥 백화 방지!)
      const hemi = new THREE.HemisphereLight(0xcbe2ff, 0x2d4368, 0.62);
      this.scene.add(hemi);

      const dir = new THREE.DirectionalLight(0xe2efff, 0.62);
      dir.position.set(24, 42, 18);
      this.scene.add(dir);

      // 영웅 주위 따뜻한 모험 불빛 (화염/각성 시 은은하게 색상 변화!)
      this.heroLight = new THREE.PointLight(0xffcf70, 0.72, 16, 1.8);
      this.heroLight.position.set(0, 3.0, 0);
      this.scene.add(this.heroLight);

      this.texLoader = new THREE.TextureLoader();
      this.spriteTextures = {};
      this.loadSpriteTex("duck", "assets/art/enemy_snow_duck.png");
      this.loadSpriteTex("boss", "assets/art/enemy_frost_boss.png");
      CFG.heroes.forEach((h) => {
        this.loadSpriteTex(`hero_${h.id}`, h.imagePath);
        if (h.backImagePath) this.loadSpriteTex(`hero_back_${h.id}`, h.backImagePath);
        if (h.sideImagePath) {
          this.loadMirroredSpritePair(`hero_side_r_${h.id}`, `hero_side_l_${h.id}`, h.sideImagePath);
        }
      });

      this.shadowTex = makeShadowTexture();
      this.flameGreenTex = makeGlowDiscTexture("rgba(255,255,220,0.98)", "rgba(74,222,128,0.82)", "rgba(34,197,94,0)");
      this.flameEvoTex = makeGlowDiscTexture("rgba(255,250,210,0.98)", "rgba(192,132,252,0.85)", "rgba(147,51,234,0)");
      this.sparkTex = makeGlowDiscTexture("rgba(255,255,255,1)", "rgba(253,224,71,0.75)", "rgba(250,204,21,0)");

      this.buildSkyDome();
      this.buildGroundTiles();
      this.buildStaticVillageProps(worldColliders || []);
      this.buildHeroRig();
      this.buildDynamicPools();
      this.buildSnowfall();

      this.ready = true;
      this.resize(window.innerWidth || 420, window.innerHeight || 840);
    }

    loadSpriteTex(key, url) {
      const tex = this.texLoader.load(url);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      this.spriteTextures[key] = tex;
      return tex;
    }

    loadMirroredSpritePair(rightKey, leftKey, url) {
      const leftTex = new THREE.Texture();
      leftTex.minFilter = THREE.LinearFilter;
      leftTex.magFilter = THREE.LinearFilter;
      leftTex.wrapS = THREE.RepeatWrapping;
      leftTex.wrapT = THREE.ClampToEdgeWrapping;
      leftTex.repeat.set(-1, 1);
      leftTex.offset.set(1, 0);
      this.spriteTextures[leftKey] = leftTex;

      const rightTex = this.texLoader.load(url, (loaded) => {
        leftTex.image = loaded.image;
        leftTex.needsUpdate = true;
      });
      rightTex.minFilter = THREE.LinearFilter;
      rightTex.magFilter = THREE.LinearFilter;
      this.spriteTextures[rightKey] = rightTex;
      return rightTex;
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
      const geo = new THREE.SphereGeometry(135, 24, 16);
      const mat = new THREE.MeshBasicMaterial({
        map: makeSkyTexture(),
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      });
      this.skyDome = new THREE.Mesh(geo, mat);
      this.scene.add(this.skyDome);
    }

    buildGroundTiles() {
      const baseTex = this.texLoader.load("assets/art/snow_village_arena.jpg");
      baseTex.wrapS = THREE.RepeatWrapping;
      baseTex.wrapT = THREE.RepeatWrapping;

      const tileGeo = new THREE.PlaneGeometry(TILE_W * S, TILE_H * S);
      tileGeo.rotateX(-Math.PI / 2);

      // engine.js와 100% 동일한 Ping-Pong 미러링 타일 배치!
      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          const flipX = ((col + 1) & 1) !== 0;
          const flipY = (row & 1) !== 0;
          const t = baseTex.clone();
          t.needsUpdate = true;
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(flipX ? -1 : 1, flipY ? -1 : 1);
          t.offset.set(flipX ? 1 : 0, flipY ? 1 : 0);

          const mat = new THREE.MeshLambertMaterial({ map: t, color: 0xcbdcf5 });
          const mesh = new THREE.Mesh(tileGeo, mat);
          mesh.position.set((col + 0.5) * TILE_W * S, 0, (row + 0.5) * TILE_H * S);
          this.scene.add(mesh);
        }
      }

      // 외곽 무한 눈벌판 바닥 (맵 끝너머 시야 채움)
      const rimGeo = new THREE.PlaneGeometry(360, 360);
      rimGeo.rotateX(-Math.PI / 2);
      const rimMat = new THREE.MeshLambertMaterial({ color: 0x8ea9cc });
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(TILE_W * 1.5 * S, -0.08, TILE_H * 1.0 * S);
      this.scene.add(rim);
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

      this.scene.add(group);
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

      // 오리지널 꼬룡이 마스터 PNG 3D 스프라이트 (앞길 전진 시 뒷모습, 후진 시 앞모습 자동 전환!)
      this.heroSpriteMat = new THREE.SpriteMaterial({
        map: this.spriteTextures.hero_back_kkoryong || this.spriteTextures.hero_kkoryong,
        transparent: true,
        alphaTest: 0.06,
      });
      this.heroSprite = new THREE.Sprite(this.heroSpriteMat);
      this.heroSprite.center.set(0.5, 0.06);
      this.heroSprite.scale.set(2.9, 3.25, 1);
      this.heroSprite.position.y = 0.1;
      this.heroGroup.add(this.heroSprite);
      this.currentHeroTexKey = "hero_back_kkoryong";
    }

    buildDynamicPools() {
      // 1) 적 3D 스프라이트 + 그림자 + 아우라 링 + HP바 풀 (최대 68마리)
      this.enemyPool = [];
      const eRingGeo = new THREE.RingGeometry(0.95, 1.24, 20);
      eRingGeo.rotateX(-Math.PI / 2);
      const eShGeo = new THREE.PlaneGeometry(2.3, 2.3);
      eShGeo.rotateX(-Math.PI / 2);
      const hpBgGeo = new THREE.PlaneGeometry(1.75, 0.22);
      const hpFgGeo = new THREE.PlaneGeometry(1.68, 0.15);

      for (let i = 0; i < 68; i += 1) {
        const g = new THREE.Group();
        g.visible = false;

        const sh = new THREE.Mesh(eShGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
        sh.position.y = 0.03;
        g.add(sh);

        const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
        const ring = new THREE.Mesh(eRingGeo, ringMat);
        ring.position.y = 0.05;
        g.add(ring);

        const spMat = new THREE.SpriteMaterial({ map: this.spriteTextures.duck, transparent: true, alphaTest: 0.06 });
        const sp = new THREE.Sprite(spMat);
        sp.center.set(0.5, 0.05);
        sp.position.y = 0.08;
        g.add(sp);

        const hpGroup = new THREE.Group();
        const hpBg = new THREE.Mesh(hpBgGeo, new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
        const hpFgMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
        const hpFg = new THREE.Mesh(hpFgGeo, hpFgMat);
        hpFg.position.z = 0.02;
        hpGroup.add(hpBg, hpFg);
        hpGroup.visible = false;
        g.add(hpGroup);

        this.scene.add(g);
        this.enemyPool.push({ group: g, sh, ring, ringMat, sp, spMat, hpGroup, hpFg, hpFgMat });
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
        const spMat = new THREE.SpriteMaterial({ map: this.spriteTextures.hero_gwiryeong, transparent: true, alphaTest: 0.06 });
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

      // 1) 듀얼 3D 카메라 프리셋:
      //    - vamp3d (⚔️ 3D 뱀서뷰 58° — Survivor.io 황금 하이앵글!):
      //      캐릭터 정중앙 배치(lookAhead=0) + 58° 고각 광역 시야로 전·후·좌·우 360° 모든 적·탄막·보석 완벽 포착!
      //    - tps3d  (🚶 3D 백뷰 28°): 어깨너머 시네마틱 모험 시점!
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const isPortrait = this.vh > this.vw;
      const isVamp = engine.cameraMode !== "tps3d";
      const zoom = engine.camZoom || 1.0;
      const hasBoss = engine.enemies.some((e) => e.isBoss && e.hp > 0);
      const crowdPull = hasBoss ? 1.12 : engine.enemies.length >= 24 ? 1.06 : 1.0;
      const ultPull = engine.ultTimer > 0 ? 1.08 : 1.0;
      const zMult = zoom * crowdPull * ultPull;

      let baseDist, baseH, lookAhead, lookY, baseFov;
      if (isVamp) {
        // ⚔️ Survivor.io 스타일 58° 하이앵글 3D 뱀서뷰! 뒤·옆 사각지대 0%!
        baseDist = (isPortrait ? 18.2 : 16.2) * zMult;
        baseH = (isPortrait ? 30.2 : 26.8) * zMult;
        lookAhead = 0.0;
        lookY = 0.0;
        baseFov = isPortrait ? 48 : 45;
      } else {
        // 🚶 로우앵글 몰입 백뷰 (~28°): 하늘·보름달·통나무집을 정면으로 보며 걸어가기!
        baseDist = (isPortrait ? 14.2 : 11.8) * zMult;
        baseH = (isPortrait ? 8.4 : 6.8) * zMult;
        lookAhead = 4.6;
        lookY = 1.4;
        baseFov = 54;
      }

      const targetCamX = hx - forwardX * baseDist;
      const targetCamY = baseH;
      const targetCamZ = hz - forwardZ * baseDist;
      const targetLookX = hx + forwardX * lookAhead;
      const targetLookY = lookY;
      const targetLookZ = hz + forwardZ * lookAhead;

      if (!this.camInitialized) {
        this.camPos.set(targetCamX, targetCamY, targetCamZ);
        this.camLook.set(targetLookX, targetLookY, targetLookZ);
        this.camInitialized = true;
      } else {
        this.camPos.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), 0.14);
        this.camLook.lerp(new THREE.Vector3(targetLookX, targetLookY, targetLookZ), 0.20);
      }

      // 타격·보스 충격파 시 3D 카메라 흔들림
      let shakeX = 0;
      let shakeY = 0;
      if (engine.shakeTimer > 0) {
        shakeX = (Math.random() - 0.5) * 0.42;
        shakeY = (Math.random() - 0.5) * 0.34;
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
      const hDir = engine.heroDir || (engine.heroFacingBack === false ? "down" : "up");
      let desiredKey = `hero_back_${engine.hero.id}`;
      if (hDir === "down") desiredKey = `hero_${engine.hero.id}`;
      else if (hDir === "right") desiredKey = `hero_side_r_${engine.hero.id}`;
      else if (hDir === "left") desiredKey = `hero_side_l_${engine.hero.id}`;

      if (this.currentHeroTexKey !== desiredKey) {
        this.currentHeroTexKey = desiredKey;
        this.heroSpriteMat.map = this.spriteTextures[desiredKey] || this.spriteTextures[`hero_${engine.hero.id}`] || this.spriteTextures.hero_kkoryong;
        this.heroSpriteMat.needsUpdate = true;
      }
      const isMoving = Math.hypot(engine.moveVec.x, engine.moveVec.y) > 0.08 || engine.dashTimer > 0 || engine.keys.KeyW || engine.keys.KeyA || engine.keys.KeyS || engine.keys.KeyD || engine.keys.ArrowUp || engine.keys.ArrowDown || engine.keys.ArrowLeft || engine.keys.ArrowRight;
      const walkBob = isMoving ? Math.abs(Math.sin(engine.walkPhase)) * 0.48 : Math.sin(now * 3.4) * 0.06;
      const dirLean = isMoving ? (hDir === "right" ? -0.09 : hDir === "left" ? 0.09 : -(engine.moveLeanX || 0) * 0.08) : 0;
      const walkTilt = (isMoving ? Math.sin(engine.walkPhase) * 0.11 : 0) + dirLean;
      const squash = isMoving ? (1 + Math.sin(engine.walkPhase * 2) * 0.065) : 1;

      const spScale = isVamp ? 1.18 : 1.0;
      const isSide = hDir === "left" || hDir === "right";
      const baseW = isSide ? 3.05 : 2.9;
      this.heroGroup.position.set(hx, 0, hz);
      this.heroSprite.position.y = 0.08 + walkBob;
      this.heroSprite.scale.set((baseW * spScale) / squash, 3.25 * spScale * squash, 1);
      this.heroSpriteMat.rotation = walkTilt;
      this.heroSpriteMat.opacity = (engine.invulnTimer > 0 && Math.floor(now * 16) % 2 === 0) ? 0.5 : 1.0;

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
          const tex = this.spriteTextures[`hero_${m.id}`];
          if (tex && slot.spMat.map !== tex) {
            slot.spMat.map = tex;
            slot.spMat.needsUpdate = true;
          }
        } else {
          slot.group.visible = false;
        }
      }

      // 4) 적 군단 & 프로스트 예티 보스 3D 렌더링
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

        const tex = e.isBoss ? this.spriteTextures.boss : this.spriteTextures.duck;
        if (slot.spMat.map !== tex) {
          slot.spMat.map = tex;
          slot.spMat.needsUpdate = true;
        }
        const sz = (e.isBoss ? 5.8 : e.kind === "gold" ? 2.8 : e.kind === "dash" ? 2.55 : 2.3) * (isVamp ? 1.15 : 1.0);
        slot.sp.scale.set(sz * 0.9, sz, 1);
        slot.sp.position.y = 0.08 + hop;
        slot.spMat.rotation = Math.sin(e.wobble) * 0.1;

        if (e.hurtFlash > 0) {
          slot.spMat.color.set(0xffffff);
        } else if (e.chillTimer > 0) {
          slot.spMat.color.set(0x7dd3fc);
        } else if (e.kind === "gold") {
          slot.spMat.color.set(0xfef08a);
        } else if (e.kind === "dash") {
          slot.spMat.color.set(0xffb4b4);
        } else if (e.kind === "sniper") {
          slot.spMat.color.set(0xbae6fd);
        } else {
          slot.spMat.color.set(0xffffff);
        }

        const rScale = e.isBoss ? 2.15 : 0.95;
        slot.sh.scale.setScalar(rScale);
        if (e.isBoss || e.kind !== "normal") {
          slot.ring.visible = true;
          slot.ring.scale.setScalar(rScale);
          slot.ringMat.color.set(
            e.isBoss ? 0xf97316 : e.kind === "gold" ? 0xfacc15 : e.kind === "sniper" ? 0x38bdf8 : 0xef4444,
          );
        } else {
          slot.ring.visible = false;
        }

        if (e.hp < e.maxHp && !e.isBoss) {
          slot.hpGroup.visible = true;
          slot.hpGroup.position.set(0, sz + 0.45, 0);
          slot.hpGroup.quaternion.copy(this.camera.quaternion);
          const pct = Math.max(0.02, e.hp / e.maxHp);
          slot.hpFg.scale.x = pct;
          slot.hpFg.position.x = -(1 - pct) * 0.84;
          slot.hpFgMat.color.set(e.kind === "gold" ? 0xfacc15 : 0xef4444);
        } else {
          slot.hpGroup.visible = false;
        }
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

      // 6) 보석 / 회복 / 자석 / 황금 보물상자
      for (let i = 0; i < this.gemPool.length; i += 1) {
        const slot = this.gemPool[i];
        const g = engine.gems[i];
        if (!g) {
          slot.mesh.visible = false;
          continue;
        }
        slot.mesh.visible = true;
        slot.mesh.position.set(g.x * S, 0.72 + Math.sin(now * 4.2 + i) * 0.18, g.y * S);
        slot.mesh.rotation.y = now * 2.4 + i;
        if (g.kind === "chest") {
          if (slot.mesh.geometry !== slot.chestGeo) slot.mesh.geometry = slot.chestGeo;
          slot.mat.color.set(0xfacc15);
          slot.mat.emissive.set(0xd97706);
          slot.mesh.scale.setScalar(1.25);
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
        const col = b.kind === "ice" ? 0x38bdf8 : b.kind === "donut" ? 0xf472b6 : 0xfacc15;
        pushOrb(b.x, b.y, 1.35, b.r, col);
      }
      for (const eb of engine.enemyBullets) {
        pushOrb(eb.x, eb.y, 1.3, eb.r, 0x7dd3fc);
      }
      const orbLv = engine.skillLevels.orbit || 0;
      if (orbLv > 0) {
        const orbCount = 2 + Math.min(4, orbLv);
        const orbDist = 84 + orbLv * 6;
        for (let i = 0; i < orbCount; i += 1) {
          const a = engine.orbitAngle + (Math.PI * 2 * i) / orbCount;
          pushOrb(engine.px + Math.cos(a) * orbDist, engine.py + Math.sin(a) * orbDist, 1.4, 14, 0x38bdf8);
        }
      }
      for (; bi < this.bulletPool.length; bi += 1) {
        this.bulletPool[bi].mesh.visible = false;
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

      // 13) 3D 내리는 눈발 (카메라 주변 실시간 순환)
      const snowArr = this.snowPoints.geometry.attributes.position.array;
      for (let i = 0; i < snowArr.length; i += 3) {
        snowArr[i] -= 0.035;
        snowArr[i + 1] -= 0.085;
        if (snowArr[i + 1] < 0) snowArr[i + 1] = 18;
        if (snowArr[i] < -22) snowArr[i] = 22;
      }
      this.snowPoints.geometry.attributes.position.needsUpdate = true;
      this.snowPoints.position.set(hx, 0, hz);

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.Kkoryong3DRenderer = Kkoryong3DRenderer;
})();
