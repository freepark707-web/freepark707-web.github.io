(() => {
  "use strict";

  /**
   * 🏙️✨ 꼬룡이 그림레이스 프리미엄 3D 렌더러 V3 (Three.js)
   * - 프리미엄 하노이 호안끼엠 환경:
   *   · ACES Filmic 톤매핑 + 따뜻한 오후/노을/아침 조명 프리셋 + 플레이어 추적 소프트 그림자 (저사양 토글 지원!)
   *   · 고해상도 프로시저럴 PBR 텍스처(아스팔트 타이어결·화강암 보도·에메랄드 호수 물결·콜로니얼 스터코·기와지붕·수피)
   *   · 입체 3D 구시가지 건축(돌출 줄무늬 어닝·발코니 난간·기와지붕) + 거북탑·테훅 붉은다리·응옥선 사당·분수·붓탑·정자
   *   · 길가 디테일(빈티지 가로등·베트남 등불 가랜드·카페 파라솔·부겐빌레아 화분·커브 안내 화살표·흐르는 구름)
   *   ★ 벽/가드레일 0% — 모든 건물·소품은 포용 코스 밖으로 여유 배치!
   * - 느리고 과장된 코믹 래그돌(바운스 먼지 파티클 + 2단계 "영차!→벌떡!" 기어오르기 + 뱅글별 + 땀방울)
   */

  function getLightingPreset(cfg) {
    const g = (cfg && cfg.graphics) || {};
    const presets = g.lightingPresets || {};
    const key = g.lightingPreset || "hanoi_golden";
    return presets[key] || presets.hanoi_golden || {
      toneMappingExposure: 1.08,
      sunColor: "#fff1d6",
      sunIntensity: 1.32,
      sunOffset: { x: 46, y: 78, z: 36 },
      hemiSkyColor: "#d8f0ff",
      hemiGroundColor: "#4f6d4a",
      hemiIntensity: 0.78,
      rimColor: "#7dd3fc",
      rimIntensity: 0.36,
      fogColor: "#cfe8ff",
      fogNear: 155,
      fogFar: 510,
      skyTop: "#0284c7",
      skyMid: "#38bdf8",
      skyHorizon: "#fef3c7",
      skyGlow: "#fde68a",
      sunDiscColor: "#fef08a",
    };
  }

  function makeSkyTexture(isHanoi, lp) {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 512;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    if (isHanoi) {
      g.addColorStop(0.0, lp.skyTop || "#0284c7");
      g.addColorStop(0.32, lp.skyMid || "#38bdf8");
      g.addColorStop(0.62, "#bae6fd");
      g.addColorStop(0.80, lp.skyHorizon || "#fef3c7");
      g.addColorStop(0.92, lp.skyGlow || "#fde68a");
      g.addColorStop(1.0, "#f5d0a9");
    } else {
      g.addColorStop(0.0, "#0ea5e9");
      g.addColorStop(0.42, "#7dd3fc");
      g.addColorStop(0.76, "#e0f2fe");
      g.addColorStop(1.0, "#bbf7d0");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 512);
    return new THREE.CanvasTexture(c);
  }

  function makeSunHaloTexture(colorHex) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.25, colorHex || "#fef08a");
    g.addColorStop(0.55, "rgba(253, 224, 71, 0.34)");
    g.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function makeGrassTexture(isHanoi) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = isHanoi ? "#3b7a47" : "#44b362";
    ctx.fillRect(0, 0, 512, 512);
    // 은은한 공원 잔디 명암 줄무늬 + 자연 얼룩
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 32, 512);
    for (let i = 0; i < 42; i += 1) {
      const gx = (i * 137) % 512;
      const gy = (i * 211) % 512;
      const r = 24 + (i % 5) * 14;
      const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
      rg.addColorStop(0, i % 2 === 0 ? "rgba(134,239,172,0.12)" : "rgba(20,83,45,0.14)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2400; i += 1) {
      const x = (i * 73) % 512;
      const y = (i * 151) % 512;
      ctx.fillStyle = i % 3 === 0 ? "rgba(20,83,45,0.28)" : i % 3 === 1 ? "rgba(134,239,172,0.20)" : "rgba(254,240,138,0.09)";
      ctx.fillRect(x, y, 3, 5);
    }
    // 아기자기한 공원 작은 꽃 점들
    for (let i = 0; i < 48; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(254,240,138,0.55)" : i % 3 === 1 ? "rgba(249,168,212,0.50)" : "rgba(255,255,255,0.48)";
      ctx.beginPath();
      ctx.arc((i * 97 + 19) % 512, (i * 163 + 41) % 512, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 36);
    tex.anisotropy = 4;
    return tex;
  }

  function makeSidewalkTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#cfc5b4";
    ctx.fillRect(0, 0, 256, 256);
    const tile = 32;
    const tones = ["#e4dccb", "#d9cfbc", "#e9e2d3", "#cfc4b0", "#ddd4c2"];
    for (let y = 0; y < 256; y += tile) {
      const shift = ((y / tile) % 2) * (tile * 0.5);
      for (let x = -tile; x < 256 + tile; x += tile) {
        const tx = x + shift;
        const idx = Math.abs(((x * 7 + y * 13) / tile) | 0) % tones.length;
        ctx.fillStyle = tones[idx];
        ctx.fillRect(tx + 1.5, y + 1.5, tile - 3, tile - 3);
        // 돌블록 상단 하이라이트 & 하단 음영 (입체 베벨!)
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(tx + 2, y + 2, tile - 4, 2);
        ctx.fillStyle = "rgba(71,85,105,0.22)";
        ctx.fillRect(tx + 2, y + tile - 3.5, tile - 4, 2);
      }
    }
    for (let i = 0; i < 480; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(120,113,108,0.12)" : "rgba(255,255,255,0.14)";
      ctx.fillRect((i * 59) % 256, (i * 107) % 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function makeRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    // 따뜻한 짙은 아스팔트 베이스 + 미세 타이어 주행 흔적
    const baseG = ctx.createLinearGradient(0, 0, 512, 0);
    baseG.addColorStop(0.0, "#334155");
    baseG.addColorStop(0.16, "#3b475a");
    baseG.addColorStop(0.30, "#2f3b4d");
    baseG.addColorStop(0.50, "#3d4a5e");
    baseG.addColorStop(0.70, "#2f3b4d");
    baseG.addColorStop(0.84, "#3b475a");
    baseG.addColorStop(1.0, "#334155");
    ctx.fillStyle = baseG;
    ctx.fillRect(0, 0, 512, 512);

    // 세밀한 아스팔트 입자감
    for (let i = 0; i < 4200; i += 1) {
      const x = (i * 97) % 512;
      const y = (i * 193) % 512;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(15,23,42,0.12)";
      ctx.fillRect(x, y, 2, 3);
    }

    // 양쪽 깔끔한 흰색 차선 + 부드러운 크림/레드 연석 페인트 (충돌 벽 없음!)
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(24, 0, 11, 512);
    ctx.fillRect(477, 0, 11, 512);
    for (let y = 0; y < 512; y += 64) {
      const even = ((y / 64) | 0) % 2 === 0;
      ctx.fillStyle = even ? "#dc2626" : "#fef3c7";
      ctx.fillRect(0, y, 20, 64);
      ctx.fillRect(492, y, 20, 64);
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.fillRect(19, y, 2, 64);
      ctx.fillRect(491, y, 2, 64);
    }

    // 중앙 선명한 하노이 이중 점선
    ctx.fillStyle = "#facc15";
    for (let y = 18; y < 512; y += 96) {
      ctx.fillRect(247, y, 18, 56);
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fillRect(249, y + 2, 5, 52);
      ctx.fillStyle = "#facc15";
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function makeWaterTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0.0, "#0b6e66");
    g.addColorStop(0.35, "#0d9488");
    g.addColorStop(0.7, "#0f766e");
    g.addColorStop(1.0, "#0b6e66");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    // 호안끼엠 에메랄드 수면 반짝임 & 부드러운 물결 커스틱
    for (let i = 0; i < 140; i += 1) {
      const x = (i * 89) % 512;
      const y = (i * 61) % 512;
      const w = 26 + (i % 5) * 16;
      const h = 3 + (i % 3);
      ctx.fillStyle = i % 4 === 0 ? "rgba(204,251,241,0.34)" : i % 2 === 0 ? "rgba(94,234,212,0.22)" : "rgba(19,78,74,0.24)";
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.5, h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.048, 0.048);
    tex.anisotropy = 4;
    return tex;
  }

  function makeRoofTileTexture(baseHex, darkHex) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = baseHex || "#b45309";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 24) {
      const off = ((y / 24) % 2) * 16;
      ctx.fillStyle = darkHex || "#7c2d12";
      ctx.fillRect(0, y + 20, 256, 4);
      for (let x = -16; x < 272; x += 32) {
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(x + off + 4, y + 3, 18, 12);
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.fillRect(x + off + 28, y, 4, 24);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function makeBarkTexture() {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 42; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(42,24,10,0.42)" : "rgba(146,104,68,0.28)";
      ctx.fillRect((i * 11) % 64, (i * 23) % 128, 3, 22 + (i % 4) * 10);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeBuildingFacadeTexture(wallColor, awningColor, trimColor, shutterColor) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 512, 512);

    // 따뜻한 하노이 콜로니얼 회벽 질감 + 상하 앰비언트 그라데이션
    const shade = ctx.createLinearGradient(0, 0, 0, 512);
    shade.addColorStop(0.0, "rgba(255,255,255,0.10)");
    shade.addColorStop(0.55, "rgba(0,0,0,0)");
    shade.addColorStop(1.0, "rgba(30,20,10,0.22)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 900; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(71,55,35,0.06)";
      ctx.fillRect((i * 83) % 512, (i * 131) % 512, 4, 3);
    }

    // 층간 몰딩 장식 + 그림자
    for (const y of [16, 140, 264, 382]) {
      ctx.fillStyle = trimColor || "#fffbeb";
      ctx.fillRect(0, y, 512, 11);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(0, y + 11, 512, 5);
    }

    // 2~4층 아치형 프랑스식 창문 + 녹색 루버 셔터 + 유리 반사광
    for (let row = 0; row < 3; row += 1) {
      const wy = 38 + row * 124;
      for (let col = 0; col < 3; col += 1) {
        const wx = 44 + col * 154;
        // 흰색 몰딩 프레임
        ctx.fillStyle = trimColor || "#fffbeb";
        ctx.fillRect(wx - 8, wy + 18, 92, 78);
        ctx.beginPath(); ctx.arc(wx + 38, wy + 20, 46, Math.PI, 0); ctx.fill();
        // 어두운 창문 유리 + 하늘빛 사선 반사
        const glassG = ctx.createLinearGradient(wx, wy, wx + 76, wy + 88);
        glassG.addColorStop(0, "#1e293b");
        glassG.addColorStop(0.45, "#334155");
        glassG.addColorStop(0.52, "#93c5fd");
        glassG.addColorStop(0.65, "#1e293b");
        glassG.addColorStop(1, "#0f172a");
        ctx.fillStyle = glassG;
        ctx.fillRect(wx + 4, wy + 20, 68, 70);
        ctx.beginPath(); ctx.arc(wx + 38, wy + 22, 34, Math.PI, 0); ctx.fill();
        // 격자 창살
        ctx.fillStyle = trimColor || "#f8fafc";
        ctx.fillRect(wx + 36, wy - 10, 4, 100);
        ctx.fillRect(wx + 4, wy + 52, 68, 4);
        // 좌/우 베트남 전통 루버 셔터
        ctx.fillStyle = shutterColor || "#15803d";
        ctx.fillRect(wx - 14, wy + 22, 20, 68);
        ctx.fillRect(wx + 70, wy + 22, 20, 68);
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        for (let ly = wy + 28; ly < wy + 86; ly += 8) {
          ctx.fillRect(wx - 12, ly, 16, 2);
          ctx.fillRect(wx + 72, ly, 16, 2);
        }
        // 창틀 선반 + 하단 그림자
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(wx - 16, wy + 92, 108, 8);
        ctx.fillStyle = "rgba(0,0,0,0.20)";
        ctx.fillRect(wx - 14, wy + 100, 104, 5);
      }
    }

    // 1층 따뜻한 카페·베이커리 쇼윈도 & 아치 문
    ctx.fillStyle = "#3b2f2f";
    ctx.fillRect(28, 404, 210, 108);
    ctx.fillRect(274, 404, 210, 108);
    const cafeG = ctx.createLinearGradient(0, 412, 0, 504);
    cafeG.addColorStop(0, "#fffbeb");
    cafeG.addColorStop(0.5, "#fde68a");
    cafeG.addColorStop(1, "#f59e0b");
    ctx.fillStyle = cafeG;
    ctx.fillRect(42, 418, 182, 76);
    ctx.fillRect(288, 418, 182, 76);
    // 쇼윈도 프레임선
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 418, 182, 76);
    ctx.strokeRect(288, 418, 182, 76);
    // 상단 줄무늬 차양 띠
    for (let x = 18; x < 494; x += 28) {
      ctx.fillStyle = (((x - 18) / 28) | 0) % 2 === 0 ? awningColor : "#fffbeb";
      ctx.fillRect(x, 386, 28, 28);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeAwningTexture(stripeColor) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 64;
    const ctx = c.getContext("2d");
    for (let x = 0; x < 128; x += 16) {
      ctx.fillStyle = ((x / 16) | 0) % 2 === 0 ? (stripeColor || "#dc2626") : "#fffbeb";
      ctx.fillRect(x, 0, 16, 64);
    }
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(0, 54, 128, 10);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function makeModernTowerTexture(glassColor) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const ctx = c.getContext("2d");
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, "#bae6fd");
    bg.addColorStop(0.35, glassColor);
    bg.addColorStop(1, "#1e293b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);
    // 유리 커튼월 층간 라인 & 하늘 반사창
    for (let y = 12; y < 500; y += 22) {
      ctx.fillStyle = "rgba(15,23,42,0.28)";
      ctx.fillRect(0, y + 14, 256, 4);
      for (let x = 10; x < 246; x += 28) {
        const lit = ((x * 3 + y * 5) % 7 === 0);
        ctx.fillStyle = lit ? "rgba(254,240,138,0.68)" : "rgba(224,242,254,0.42)";
        ctx.fillRect(x, y, 22, 12);
      }
    }
    return new THREE.CanvasTexture(c);
  }

  function makeTurtleTowerTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#e5d3ae");
    g.addColorStop(0.6, "#d2bc8e");
    g.addColorStop(1, "#b59d70");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // 고풍스러운 석조 질감 & 이끼 흔적
    for (let i = 0; i < 650; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(77,124,15,0.12)" : "rgba(87,83,78,0.14)";
      ctx.fillRect((i * 71) % 512, (i * 113) % 256, 5, 4);
    }
    ctx.fillStyle = "rgba(120,113,108,0.30)";
    ctx.fillRect(0, 0, 512, 26);
    ctx.fillRect(0, 224, 512, 32);
    for (let i = 0; i < 3; i += 1) {
      const ax = 72 + i * 148;
      ctx.fillStyle = "#292019";
      ctx.fillRect(ax, 92, 72, 134);
      ctx.beginPath(); ctx.arc(ax + 36, 92, 36, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = "#f5ebd6";
      ctx.lineWidth = 7;
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeCurveSignTexture() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 118, 118);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(42, 28);
    ctx.lineTo(84, 64);
    ctx.lineTo(42, 100);
    ctx.stroke();
    return new THREE.CanvasTexture(c);
  }

  function makeGantryBannerTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 96;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, "#b91c1c");
    g.addColorStop(0.25, "#dc2626");
    g.addColorStop(0.5, "#f59e0b");
    g.addColorStop(0.75, "#dc2626");
    g.addColorStop(1, "#b91c1c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★ HOAN KIEM DRAW GRAND PRIX ★", 256, 48);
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
      const r = i % 2 === 0 ? 26 : 11;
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

  function makeDrawnPartTexture(baseHex) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = baseHex || "#0ea5e9";
    ctx.fillRect(0, 0, 128, 128);
    // 세련된 토이 레이싱 타이어·줄무늬 광택 밴드
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    for (let x = 0; x < 128; x += 16) ctx.fillRect(x, 0, 6, 128);
    ctx.fillStyle = "rgba(15,23,42,0.14)";
    for (let y = 0; y < 128; y += 24) ctx.fillRect(0, y, 128, 4);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    return tex;
  }

  function makeKartBodyTexture(mainHex, trimHex, numText) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, mainHex || "#22c55e");
    g.addColorStop(1, mainHex || "#16a34a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // 레이싱 중앙 더블 스트라이프
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(102, 0, 16, 256);
    ctx.fillRect(138, 0, 16, 256);
    ctx.fillStyle = trimHex || "#facc15";
    ctx.fillRect(118, 0, 20, 256);
    // 측면 체크 포인트
    for (let y = 16; y < 240; y += 32) {
      ctx.fillStyle = "rgba(255,255,255,0.26)";
      ctx.fillRect(14, y, 18, 16);
      ctx.fillRect(224, y, 18, 16);
    }
    // 원형 레이싱 넘버 데칼
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(128, 128, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(numText || "1"), 128, 130);
    return new THREE.CanvasTexture(c);
  }

  function makeShopSignTexture(label, bgHex, borderHex) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 96;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgHex || "#b91c1c";
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = borderHex || "#fde047";
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 246, 86);
    ctx.fillStyle = "#fffbeb";
    ctx.font = "900 34px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 128, 50);
    return new THREE.CanvasTexture(c);
  }

  // Chaikin 곡선 다듬기: 플레이어가 그린 형태는 그대로 살리면서 삐뚤빼뚤 떨림만 둥글고 깔끔하게 정돈!
  function smoothStrokeChaikin(pts, passes = 2) {
    if (!Array.isArray(pts) || pts.length < 3 || passes <= 0) return pts || [];
    const closed = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 0.24;
    let cur = pts;
    for (let k = 0; k < passes; k += 1) {
      const next = [];
      if (!closed) next.push(cur[0]);
      const last = closed ? cur.length : cur.length - 1;
      for (let i = 0; i < last; i += 1) {
        const a = cur[i];
        const b = cur[(i + 1) % cur.length];
        if (!closed && i === cur.length - 1) break;
        next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
        next.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
      }
      if (!closed) next.push(cur[cur.length - 1]);
      else if (next.length > 1) next.push({ ...next[0] });
      cur = next;
    }
    return cur;
  }

  // 그린 정규화 스트로크를 둥글고 부드러운 토이 레이싱 재질 3D 튜브 바퀴/다리/스프링으로 깔끔 정돈!
  function buildDrawnPartMesh(normalizedStrokes, colorHex, partScale = 1.26, castShadow = true, finishCfg = {}) {
    const group = new THREE.Group();
    const tubeR = Math.max(0.11, Math.min(0.28, Number(finishCfg.partTubeRadius) || 0.20));
    const smoothPasses = typeof finishCfg.strokeSmoothingPasses === "number" ? Math.max(0, Math.min(3, finishCfg.strokeSmoothingPasses)) : 2;
    const partTex = makeDrawnPartTexture(colorHex || "#0ea5e9");
    const mat = new THREE.MeshStandardMaterial({
      map: partTex,
      color: "#ffffff",
      emissive: colorHex || "#0ea5e9",
      emissiveIntensity: 0.12,
      roughness: typeof finishCfg.partRoughness === "number" ? finishCfg.partRoughness : 0.22,
      metalness: typeof finishCfg.partMetalness === "number" ? finishCfg.partMetalness : 0.14,
      transparent: false,
      opacity: 1.0,
      depthWrite: true,
      depthTest: true,
    });

    // 중앙 메탈릭 허브캡 + 레이싱 스포크 링 장식
    if (finishCfg.glossyHubcaps !== false) {
      const hubMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.20, metalness: 0.45, transparent: false, opacity: 1.0, depthWrite: true, depthTest: true });
      const rimMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.22, metalness: 0.35, transparent: false, opacity: 1.0, depthWrite: true, depthTest: true });
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.46, 16), hubMat);
      hub.rotation.z = Math.PI * 0.5;
      hub.castShadow = castShadow;
      const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), rimMat);
      hubCap.scale.set(0.55, 1, 1);
      const hubCapL = hubCap.clone(); hubCapL.position.x = -0.24;
      const hubCapR = hubCap.clone(); hubCapR.position.x = 0.24;
      const spokeGeo = new THREE.CylinderGeometry(0.055, 0.055, partScale * 1.45, 6);
      const sp1 = new THREE.Mesh(spokeGeo, rimMat);
      const sp2 = new THREE.Mesh(spokeGeo, rimMat); sp2.rotation.x = Math.PI * 0.5;
      group.add(hub, hubCapL, hubCapR, sp1, sp2);
    }

    const strokes = Array.isArray(normalizedStrokes) && normalizedStrokes.length
      ? normalizedStrokes
      : [[{ x: -1, y: 0 }, { x: 1, y: 0 }]];
    const capGeo = new THREE.SphereGeometry(tubeR * 1.04, 12, 10);
    let maxRadial = 0.72 * partScale;
    const hullPoints = [];

    for (const rawStroke of strokes) {
      if (!rawStroke || rawStroke.length < 2) continue;
      const smoothed = smoothStrokeChaikin(rawStroke, smoothPasses);
      const pts3 = [];
      for (const p of smoothed) {
        const v = new THREE.Vector3(0, -p.y * partScale, p.x * partScale);
        const rad = Math.hypot(v.y, v.z);
        if (rad > maxRadial) maxRadial = rad;
        if (!pts3.length || pts3[pts3.length - 1].distanceTo(v) > 0.03) {
          pts3.push(v);
        }
      }
      if (pts3.length < 2) continue;
      for (const v of pts3) hullPoints.push(v);
      const isClosed = pts3.length >= 6 && pts3[0].distanceTo(pts3[pts3.length - 1]) < 0.28 * partScale;
      if (isClosed) pts3.pop();

      if (THREE.CatmullRomCurve3 && THREE.TubeGeometry && pts3.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(pts3, isClosed, "centripetal", 0.5);
        const segs = Math.max(18, Math.min(48, pts3.length * 2));
        const tubeGeo = new THREE.TubeGeometry(curve, segs, tubeR, 10, isClosed);
        const tubeMesh = new THREE.Mesh(tubeGeo, mat);
        tubeMesh.castShadow = castShadow;
        group.add(tubeMesh);
      }
      if (!isClosed) {
        const cStart = new THREE.Mesh(capGeo, mat); cStart.position.copy(pts3[0]); cStart.castShadow = castShadow;
        const cEnd = new THREE.Mesh(capGeo, mat); cEnd.position.copy(pts3[pts3.length - 1]); cEnd.castShadow = castShadow;
        group.add(cStart, cEnd);
      }
    }
    // ★ 실제 3D 정점 기반 접지 측정 데이터 저장 (Box3 AABB의 회전 시 √2 사각 팽창으로 동그라미가 퉁퉁 튀는 버그 원천 제거!)
    group.userData.wheelRadius = Math.max(0.85, maxRadial + tubeR + 0.02);
    group.userData.hullPoints = hullPoints;
    group.userData.hullTubeR = tubeR;
    return group;
  }

  function makeSpeechBubbleTexture(text, style) {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);

    const bg = (style && style.bg) || "#ffffff";
    const border = (style && style.border) || "#334155";
    const fg = (style && style.text) || "#0f172a";

    const x = 14;
    const y = 10;
    const w = 292;
    const h = 82;
    const r = 28;
    const cx = c.width * 0.5;

    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.32)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(cx + 16, y + h);
    ctx.lineTo(cx, y + h + 22);
    ctx.lineTo(cx - 16, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();

    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.strokeStyle = border;
    ctx.stroke();

    // 깔끔한 고대비 볼드 텍스트 (모바일 작은 화면에서도 한눈에 읽힘!)
    const str = String(text || "");
    const fontSize = str.length >= 8 ? 30 : 35;
    ctx.font = `900 ${fontSize}px "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fg;
    ctx.fillText(str, cx, y + h * 0.52, w - 28);

    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  class DrawKartRenderer3D {
    constructor(canvas, track, cfg) {
      this.canvas = canvas;
      this.track = track;
      this.cfg = cfg;
      this.ready = false;
      this.shadowsActive = false;
      this.racerRigs = new Map();
      this.boxSlots = [];
      this.projMeshes = [];
      this.hazardMeshes = [];
      this.dustPool = [];
      this.cloudGroups = [];
      this.balloons = [];
      this.swanBoats = [];
      this.fountainSprays = [];
      this.textures = {};
      this.crowdTextures = [];
      this.crowdBossTextures = [];
      this.crowdFans = [];
      this.crowdBossCount = 0;
      this.crowdMobCount = 0;
      this.crowdBubblePool = [];
      this.bubbleTexCache = new Map();
      this._lastBubbleMood = null;
      this._bubbleCycleTimer = 0;
      this._bubbleCycleStep = 0;
      this._activeBubblesInfo = [];
      this._animatedFanCount = 0;
      this.envGroup = null;
      this.waterTex = null;
      this.camPos = new THREE.Vector3(0, 12, 20);
      this.camLook = new THREE.Vector3(0, 2, 0);
      this._tmpVecA = new THREE.Vector3();
      this._tmpVecB = new THREE.Vector3();
      this._tmpBox = new THREE.Box3();
      this.camInit = false;

      this._initThree();
      if (this.ready) {
        this._preloadDriverTextures();
        this.applyGraphicsSettings(false);
        this.rebuildEnvironment();
        this._buildTrack();
        this._buildDynamicPools();
      }
    }

    _isLowSpec() {
      const g = (this.cfg && this.cfg.graphics) || {};
      return !!g.lowSpecMode || g.detailLevel === "low";
    }

    _initThree() {
      if (!window.THREE) return;
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
        if (THREE.ACESFilmicToneMapping !== undefined) {
          this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        }
        if (THREE.PCFSoftShadowMap !== undefined && this.renderer.shadowMap) {
          this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color("#93c5fd");
        this.scene.fog = new THREE.Fog("#cfe8ff", 155, 510);

        this.camera = new THREE.PerspectiveCamera(66, 16 / 9, 0.4, 760);

        // ★ 프리미엄 3점 조명 (따뜻한 하노이 태양 + 하늘/잔디 반사 헤미스피어 + 호수 청량 림라이트)
        this.hemiLight = new THREE.HemisphereLight("#d8f0ff", "#4f6d4a", 0.78);
        this.scene.add(this.hemiLight);

        this.sunLight = new THREE.DirectionalLight("#fff1d6", 1.32);
        this.sunLight.position.set(46, 78, 36);
        this.sunTarget = new THREE.Object3D();
        this.scene.add(this.sunTarget);
        this.sunLight.target = this.sunTarget;
        this.scene.add(this.sunLight);

        this.rimLight = new THREE.DirectionalLight("#7dd3fc", 0.36);
        this.rimLight.position.set(-95, 55, -110);
        this.scene.add(this.rimLight);

        this.shadowTex = makeShadowTexture();
        this.starTex = makeStarSpriteTexture();
        this.sweatTex = makeSweatSpriteTexture();
        this.ready = true;
        this.resize();
      } catch (_err) {
        this.ready = false;
      }
    }

    applyGraphicsSettings(rebuildEnv = false) {
      if (!this.ready) return;
      const g = (this.cfg && this.cfg.graphics) || {};
      const low = this._isLowSpec();
      const lp = getLightingPreset(this.cfg);

      // DPR 최적화 (폰 저사양 모드: 1.25 상한 / 고화질: 2.0 상한)
      const maxDpr = low ? (Number(g.maxDprLow) || 1.25) : (Number(g.maxDprHigh) || 2.0);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));

      // 톤매핑 & 조명 프리셋 반영
      if (typeof this.renderer.toneMappingExposure === "number") {
        this.renderer.toneMappingExposure = Number(lp.toneMappingExposure) || 1.08;
      }
      this.hemiLight.color.set(lp.hemiSkyColor || "#d8f0ff");
      this.hemiLight.groundColor.set(lp.hemiGroundColor || "#4f6d4a");
      this.hemiLight.intensity = Number(lp.hemiIntensity) || 0.78;
      this.sunLight.color.set(lp.sunColor || "#fff1d6");
      this.sunLight.intensity = Number(lp.sunIntensity) || 1.32;
      this.rimLight.color.set(lp.rimColor || "#7dd3fc");
      this.rimLight.intensity = Number(lp.rimIntensity) || 0.36;

      this.scene.background.set(lp.fogColor || "#cfe8ff");
      this.scene.fog.color.set(lp.fogColor || "#cfe8ff");
      this.scene.fog.near = Number(lp.fogNear) || 155;
      this.scene.fog.far = Number(lp.fogFar) || 510;

      // 실시간 소프트 그림자 ON/OFF (저사양 시 자동 OFF)
      const wantShadows = !low && g.shadowsEnabled !== false;
      this.shadowsActive = wantShadows;
      if (this.renderer.shadowMap) {
        this.renderer.shadowMap.enabled = wantShadows;
        this.renderer.shadowMap.needsUpdate = true;
      }
      this.sunLight.castShadow = wantShadows;
      if (wantShadows && this.sunLight.shadow) {
        const mapSz = Number(g.shadowMapSize) || 1024;
        const half = Number(g.shadowFrustumHalf) || 52;
        this.sunLight.shadow.mapSize.set(mapSz, mapSz);
        this.sunLight.shadow.camera.near = 6;
        this.sunLight.shadow.camera.far = 210;
        this.sunLight.shadow.camera.left = -half;
        this.sunLight.shadow.camera.right = half;
        this.sunLight.shadow.camera.top = half;
        this.sunLight.shadow.camera.bottom = -half;
        this.sunLight.shadow.bias = -0.0006;
        this.sunLight.shadow.camera.updateProjectionMatrix();
      }

      this.resize();
      if (rebuildEnv) {
        this.rebuildEnvironment();
      }
    }

    resize() {
      if (!this.ready) return;
      const vv = window.visualViewport;
      const rawW = Math.max(240, Math.round((vv && vv.width) || window.innerWidth || this.canvas.clientWidth || 844));
      const rawH = Math.max(200, Math.round((vv && vv.height) || window.innerHeight || this.canvas.clientHeight || 390));
      const rotated = document.documentElement.classList.contains("is-rotated-landscape");
      const w = rotated ? Math.max(rawW, rawH) : rawW;
      const h = rotated ? Math.min(rawW, rawH) : rawH;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    }

    _preloadDriverTextures() {
      const loader = new THREE.TextureLoader();
      const pathCache = new Map();
      const loadPath = (path) => {
        if (!path) return null;
        if (pathCache.has(path)) return pathCache.get(path);
        const tex = loader.load(path);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        pathCache.set(path, tex);
        return tex;
      };
      for (const r of (this.cfg.racers || [])) {
        const loadKey = (k, path) => {
          const tex = loadPath(path);
          if (tex) this.textures[k] = tex;
        };
        loadKey(`front_${r.id}`, r.imagePath);
        loadKey(`back_${r.id}`, r.backImagePath || r.imagePath);
        if (r.sideImagePath) {
          const sideLeft = new THREE.Texture();
          sideLeft.minFilter = THREE.LinearFilter;
          sideLeft.magFilter = THREE.LinearFilter;
          sideLeft.wrapS = THREE.RepeatWrapping;
          sideLeft.wrapT = THREE.ClampToEdgeWrapping;
          sideLeft.repeat.set(-1, 1);
          sideLeft.offset.set(1, 0);
          this.textures[`side_l_${r.id}`] = sideLeft;

          const sideRight = loader.load(r.sideImagePath, (loaded) => {
            sideLeft.image = loaded.image;
            sideLeft.needsUpdate = true;
          });
          sideRight.minFilter = THREE.LinearFilter;
          sideRight.magFilter = THREE.LinearFilter;
          this.textures[`side_r_${r.id}`] = sideRight;
        }
      }
      // 🎭 [V15] 서바이벌 악당 졸개 + 대형 보스 관객 스프라이트 프리로드 (중복 경로는 동일 텍스처 공유!)
      const crowdSprites = (this.cfg.crowd && this.cfg.crowd.sprites) || [];
      this.crowdTextures = [];
      for (const spPath of crowdSprites) {
        const tex = loadPath(spPath);
        if (tex) this.crowdTextures.push(tex);
      }
      const bossSprites = (this.cfg.crowd && this.cfg.crowd.bossSprites) || [];
      this.crowdBossTextures = [];
      for (const bpPath of bossSprites) {
        const tex = loadPath(bpPath);
        if (tex) this.crowdBossTextures.push(tex);
      }
    }

    rebuildEnvironment() {
      if (!this.ready) return;
      if (this.envGroup) {
        this.scene.remove(this.envGroup);
        this.envGroup = null;
      }
      const env = this.cfg.environment || {};
      const gCfg = this.cfg.graphics || {};
      const lp = getLightingPreset(this.cfg);
      const isHanoi = env.preset !== "meadow_rainbow";
      const low = this._isLowSpec();
      const wantShadows = this.shadowsActive;

      this.envGroup = new THREE.Group();
      this.scene.add(this.envGroup);
      this.waterTex = null;
      this.cloudGroups = [];
      this.balloons = [];
      this.swanBoats = [];
      this.fountainSprays = [];

      // 1) 페인터리 하늘 돔 + 따뜻한 태양 글로우 + 입체 구름
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(660, 24, 16),
        new THREE.MeshBasicMaterial({ map: makeSkyTexture(isHanoi, lp), side: THREE.BackSide, fog: false })
      );
      this.envGroup.add(sky);

      const sunHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeSunHaloTexture(lp.sunDiscColor),
          transparent: true,
          depthWrite: false,
          fog: false,
          blending: THREE.AdditiveBlending,
        })
      );
      sunHalo.position.set(275, 205, -240);
      sunHalo.scale.set(140, 140, 1);
      this.envGroup.add(sunHalo);

      const cloudMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92, metalness: 0.0, emissive: "#fef9c3", emissiveIntensity: 0.14 });
      const cloudGeoBig = new THREE.SphereGeometry(13, 10, 8);
      const cloudGeoMid = new THREE.SphereGeometry(9.5, 9, 7);
      const cloudGeoSm = new THREE.SphereGeometry(7.2, 8, 6);
      const cloudCount = low ? 10 : 18;
      for (let i = 0; i < cloudCount; i += 1) {
        const a = (i / cloudCount) * Math.PI * 2;
        const r = 205 + (i % 3) * 78;
        const cg = new THREE.Group();
        cg.position.set(Math.cos(a) * r, 74 + (i % 4) * 15, Math.sin(a) * r);
        cg.scale.set(1.15 + (i % 3) * 0.25, 0.72, 1.0);
        const c1 = new THREE.Mesh(cloudGeoBig, cloudMat);
        const c2 = new THREE.Mesh(cloudGeoMid, cloudMat); c2.position.set(10.5, -1.8, 2.2);
        const c3 = new THREE.Mesh(cloudGeoMid, cloudMat); c3.position.set(-10.2, -2.0, -1.4);
        const c4 = new THREE.Mesh(cloudGeoSm, cloudMat); c4.position.set(2.5, 5.2, -2.0);
        cg.add(c1, c2, c3, c4);
        cg.userData = { angle: a, radius: r, speed: 0.008 + (i % 4) * 0.003 };
        this.envGroup.add(cg);
        this.cloudGroups.push(cg);
      }

      // 2) 프리미엄 햇살 공원 잔디 지면 (receiveShadow ON!)
      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(1700, 1700),
        new THREE.MeshStandardMaterial({ map: makeGrassTexture(isHanoi), roughness: 0.94, metalness: 0.0 })
      );
      grass.rotation.x = -Math.PI * 0.5;
      grass.position.y = -0.34;
      grass.receiveShadow = true;
      this.envGroup.add(grass);

      // 2.5) ★ 원경 하노이 구릉·스카이라인 파노라마 링 (밋밋한 녹색 지평선 공백 0%!)
      if (isHanoi && gCfg.skylineRingEnabled !== false) {
        const hillMatNear = new THREE.MeshStandardMaterial({ color: "#4d7c0f", roughness: 0.94, metalness: 0.0 });
        const hillMatFar = new THREE.MeshStandardMaterial({ color: "#3f6212", roughness: 0.95, metalness: 0.0 });
        const citySilMat = new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.80, metalness: 0.14 });
        const citySilLitMat = new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.72, metalness: 0.18 });
        const hillGeo = new THREE.SphereGeometry(56, 12, 8);
        const hillCount = low ? 16 : 26;
        for (let i = 0; i < hillCount; i += 1) {
          const a = (i / hillCount) * Math.PI * 2;
          const r = 345 + (i % 3) * 42;
          const hill = new THREE.Mesh(hillGeo, i % 2 === 0 ? hillMatNear : hillMatFar);
          hill.scale.set(1.4 + (i % 4) * 0.35, 0.34 + (i % 3) * 0.14, 1.15);
          hill.position.set(Math.cos(a) * r, -6, Math.sin(a) * r);
          this.envGroup.add(hill);
        }
        const silCount = low ? 18 : 34;
        for (let i = 0; i < silCount; i += 1) {
          const a = (i / silCount) * Math.PI * 2 + 0.07;
          const r = 278 + (i % 4) * 28;
          const sw = 16 + (i % 5) * 4.5;
          const sh = 28 + ((i * 19) % 58);
          const sil = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sw * 0.85), i % 3 === 0 ? citySilLitMat : citySilMat);
          sil.position.set(Math.cos(a) * r, sh * 0.5 - 0.5, Math.sin(a) * r);
          sil.rotation.y = -a;
          this.envGroup.add(sil);
        }
      }

      // 공유 지오메트리·재질로 다층 열대수/수양버들/하노이 봉황꽃(Phượng Vĩ)/황금꽃나무 최적화!
      const barkMat = new THREE.MeshStandardMaterial({ map: makeBarkTexture(), roughness: 0.92, metalness: 0.0 });
      const foliageDeepMat = new THREE.MeshStandardMaterial({ color: "#14532d", roughness: 0.85, metalness: 0.0 });
      const foliageMidMat = new THREE.MeshStandardMaterial({ color: "#16a34a", roughness: 0.80, metalness: 0.0 });
      const foliageSunMat = new THREE.MeshStandardMaterial({ color: "#4ade80", roughness: 0.76, metalness: 0.0 });
      const willowMat = new THREE.MeshStandardMaterial({ color: "#15803d", roughness: 0.84, metalness: 0.0 });
      const flameDeepMat = new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.78, metalness: 0.0 });
      const flameMidMat = new THREE.MeshStandardMaterial({ color: "#ef4444", roughness: 0.74, metalness: 0.0 });
      const flameSunMat = new THREE.MeshStandardMaterial({ color: "#fb923c", roughness: 0.70, metalness: 0.0 });
      const goldDeepMat = new THREE.MeshStandardMaterial({ color: "#ca8a04", roughness: 0.78, metalness: 0.0 });
      const goldMidMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.72, metalness: 0.0 });
      const goldSunMat = new THREE.MeshStandardMaterial({ color: "#fef08a", roughness: 0.68, metalness: 0.0 });
      const trunkGeo = new THREE.CylinderGeometry(0.32, 0.62, 4.0, 8);
      const canopyGeoA = new THREE.DodecahedronGeometry(2.55, 1);
      const canopyGeoB = new THREE.DodecahedronGeometry(1.92, 1);
      const canopyGeoC = new THREE.DodecahedronGeometry(1.58, 0);
      const treeShGeo = new THREE.PlaneGeometry(6.8, 6.8);
      treeShGeo.rotateX(-Math.PI * 0.5);
      const treeShMat = new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.55, depthWrite: false });
      const allowBlossoms = gCfg.flamboyantTreesEnabled !== false;

      const addTree = (x, z, scale = 1.0, kind = "green") => {
        if (env.treesEnabled === false) return;
        const tKind = kind === true ? "willow" : (kind === false ? "green" : kind);
        const isWillow = tKind === "willow";
        const isFlame = allowBlossoms && tKind === "flamboyant";
        const isGold = allowBlossoms && tKind === "golden";
        const m1 = isFlame ? flameDeepMat : (isGold ? goldDeepMat : (isWillow ? willowMat : foliageDeepMat));
        const m2 = isFlame ? flameMidMat : (isGold ? goldMidMat : foliageMidMat);
        const m3 = isFlame ? flameSunMat : (isGold ? goldSunMat : foliageSunMat);
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const trunk = new THREE.Mesh(trunkGeo, barkMat);
        trunk.scale.setScalar(scale);
        trunk.position.y = 2.0 * scale;
        trunk.castShadow = wantShadows;
        const c1 = new THREE.Mesh(canopyGeoA, m1);
        c1.scale.set(scale * (isWillow ? 1.12 : 1.16), scale * (isWillow ? 1.38 : 0.74), scale * (isWillow ? 1.12 : 1.16));
        c1.position.y = (isWillow ? 4.4 : 4.5) * scale;
        c1.castShadow = wantShadows;
        const c2 = new THREE.Mesh(canopyGeoB, m2);
        c2.scale.set(scale * 1.12, scale * 0.78, scale * 1.12);
        c2.position.set(1.38 * scale, 5.25 * scale, 0.72 * scale);
        c2.castShadow = wantShadows;
        const c3 = new THREE.Mesh(canopyGeoC, m3);
        c3.scale.set(scale * 1.15, scale * 0.82, scale * 1.15);
        c3.position.set(-1.28 * scale, 5.10 * scale, -0.78 * scale);
        const c4 = new THREE.Mesh(canopyGeoC, m2);
        c4.scale.set(scale * 0.96, scale * 0.76, scale * 0.96);
        c4.position.set(0.15 * scale, 5.75 * scale, -0.55 * scale);
        const sh = new THREE.Mesh(treeShGeo, treeShMat);
        sh.scale.setScalar(scale);
        sh.position.y = 0.04;
        g.add(trunk, c1, c2, c3, c4, sh);
        this.envGroup.add(g);
      };

      // 3) 에메랄드 호안끼엠 호수 + 화강암 제방 & 석주 + 연꽃 + 흔들리는 백조 보트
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
          new THREE.MeshStandardMaterial({
            map: this.waterTex,
            color: "#14b8a6",
            emissive: "#0f766e",
            emissiveIntensity: 0.24,
            roughness: 0.16,
            metalness: 0.26,
          })
        );
        lakeMesh.rotation.x = -Math.PI * 0.5;
        lakeMesh.position.y = -0.14;
        lakeMesh.receiveShadow = true;
        this.envGroup.add(lakeMesh);

        const bankMat = new THREE.MeshStandardMaterial({ color: "#c8c0b2", roughness: 0.84, metalness: 0.04 });
        const capMat = new THREE.MeshStandardMaterial({ color: "#e7e0d4", roughness: 0.72, metalness: 0.06 });
        const bollardGeo = new THREE.CylinderGeometry(0.24, 0.30, 1.05, 8);
        const lpPoly = this.track.lakePoly;
        for (let i = 0; i < lpPoly.length; i += 1) {
          const a = lpPoly[i];
          const b = lpPoly[(i + 1) % lpPoly.length];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const len = Math.hypot(dx, dz);
          if (len < 0.5) continue;
          const wall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.65, len + 1.0), bankMat);
          wall.position.set((a.x + b.x) * 0.5, -0.05, (a.z + b.z) * 0.5);
          wall.rotation.y = Math.atan2(dx, dz);
          wall.receiveShadow = true;
          this.envGroup.add(wall);
          // 호숫가 석주 장식 (코스와 완전히 분리된 호수 경계!)
          if (!low) {
            const post = new THREE.Mesh(bollardGeo, capMat);
            post.position.set(a.x, 0.45, a.z);
            this.envGroup.add(post);
          }
        }

        // 연꽃 군락 & 호수 위 백조 보트
        const lilyMat = new THREE.MeshStandardMaterial({ color: "#15803d", roughness: 0.72 });
        const lotusMat = new THREE.MeshStandardMaterial({ color: "#f472b6", emissive: "#db2777", emissiveIntensity: 0.18, roughness: 0.55 });
        for (const sp of [{ x: -12, z: -26 }, { x: 14, z: -60 }, { x: -16, z: 30 }, { x: 14, z: 62 }, { x: 2, z: -12 }]) {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.12, 12), lilyMat);
          pad.position.set(sp.x, -0.04, sp.z);
          const flower = new THREE.Mesh(new THREE.ConeGeometry(0.70, 0.82, 7), lotusMat);
          flower.position.set(sp.x + 0.4, 0.38, sp.z);
          this.envGroup.add(pad, flower);
        }
        const boatMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.32, metalness: 0.08 });
        const beakMat = new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.45 });
        for (const bp of [{ x: -15, z: -6, yaw: 0.6, ph: 0 }, { x: 16, z: 38, yaw: -1.1, ph: 2.1 }]) {
          const boat = new THREE.Group();
          boat.position.set(bp.x, 0.15, bp.z);
          boat.rotation.y = bp.yaw;
          const hull = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 8), boatMat);
          hull.scale.set(0.82, 0.56, 1.50);
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 1.85, 8), boatMat);
          neck.position.set(0, 1.15, 1.30);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), boatMat);
          head.position.set(0, 2.1, 1.4);
          const beak = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.56, 6), beakMat);
          beak.rotation.x = Math.PI * 0.5;
          beak.position.set(0, 2.02, 1.88);
          boat.add(hull, neck, head, beak);
          boat.userData = { baseY: 0.15, phase: bp.ph };
          this.envGroup.add(boat);
          this.swanBoats.push(boat);
        }
      }

      if (!isHanoi) {
        const pts = this.track.points;
        for (let i = 0; i < pts.length; i += 14) {
          const p = pts[i];
          addTree(p.x + p.rx * (this.track.halfWidth + 24), p.z + p.rz * (this.track.halfWidth + 24), 1.2, false);
        }
        this._buildCrowd(low);
        return;
      }

      // 4) 하노이 공공 랜드마크 5종 (프리미엄 석조·기와·등불 디테일!)
      const clayRoofMat = new THREE.MeshStandardMaterial({ map: makeRoofTileTexture("#b91c1c", "#7f1d1d"), roughness: 0.72, metalness: 0.05 });
      const amberRoofMat = new THREE.MeshStandardMaterial({ map: makeRoofTileTexture("#a16207", "#713f12"), roughness: 0.76, metalness: 0.06 });
      const goldTrimMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.30, metalness: 0.58 });

      if (env.landmarksEnabled !== false) {
        const turtleTex = makeTurtleTowerTexture();
        for (const lm of (this.track.landmarks || [])) {
          if (lm.type === "turtle_tower") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 17.2, 1.45, 22), new THREE.MeshStandardMaterial({ color: "#a8a29e", roughness: 0.88 }));
            stoneBase.position.y = 0.2; stoneBase.receiveShadow = true;
            const islet = new THREE.Mesh(new THREE.CylinderGeometry(14.2, 15.0, 0.90, 22), new THREE.MeshStandardMaterial({ color: "#22c55e", roughness: 0.88 }));
            islet.position.y = 0.94; islet.receiveShadow = true;
            const tierMat = new THREE.MeshStandardMaterial({ map: turtleTex, roughness: 0.84 });
            const t1 = new THREE.Mesh(new THREE.BoxGeometry(10.4, 5.2, 7.6), tierMat); t1.position.y = 3.8; t1.castShadow = wantShadows;
            const e1 = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.72, 9.0), amberRoofMat); e1.position.y = 6.6;
            const t2 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.1, 5.8), tierMat); t2.position.y = 8.8; t2.castShadow = wantShadows;
            const e2 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.62, 7.2), amberRoofMat); e2.position.y = 11.0;
            const t3 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.1, 4.0), tierMat); t3.position.y = 12.8;
            const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.4, 4), amberRoofMat);
            roof.rotation.y = Math.PI / 4; roof.position.y = 15.9;
            const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 2.3, 8), goldTrimMat);
            spire.position.y = 18.2;
            g.add(stoneBase, islet, t1, e1, t2, e2, t3, roof, spire);
            this.envGroup.add(g);
            addTree(lm.x - 9.8, lm.z + 4.2, 1.05, true);
            addTree(lm.x + 9.8, lm.z - 5.2, 0.95, true);
          } else if (lm.type === "ngoc_son") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const stoneRim = new THREE.Mesh(new THREE.CylinderGeometry(15.6, 17.4, 1.35, 22), new THREE.MeshStandardMaterial({ color: "#a8a29e", roughness: 0.86 }));
            stoneRim.position.y = 0.2; stoneRim.receiveShadow = true;
            const island = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 15.6, 0.90, 22), new THREE.MeshStandardMaterial({ color: "#15803d", roughness: 0.86 }));
            island.position.y = 0.94; island.receiveShadow = true;
            const wallMat = new THREE.MeshStandardMaterial({ color: "#fef3c7", roughness: 0.78 });
            const temple1 = new THREE.Mesh(new THREE.BoxGeometry(12.2, 5.2, 9.0), wallMat); temple1.position.y = 3.7; temple1.castShadow = wantShadows;
            const roof1 = new THREE.Mesh(new THREE.ConeGeometry(10.8, 3.2, 4), clayRoofMat); roof1.rotation.y = Math.PI / 4; roof1.position.y = 7.8;
            const temple2 = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.2, 6.0), wallMat); temple2.position.y = 9.6;
            const roof2 = new THREE.Mesh(new THREE.ConeGeometry(7.0, 2.8, 4), clayRoofMat); roof2.rotation.y = Math.PI / 4; roof2.position.y = 12.4;
            const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), goldTrimMat); topOrb.position.y = 14.0;
            g.add(stoneRim, island, temple1, roof1, temple2, roof2, topOrb);

            // 테훅 붉은 아치 다리 + 따뜻한 황금 등불
            const bridgeMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.55, metalness: 0.08 });
            const lanternMat = new THREE.MeshBasicMaterial({ color: "#fde047" });
            for (let s = 0; s < 10; s += 1) {
              const frac = s / 9;
              const bx = 11.0 + frac * 19.8;
              const by = 1.0 + Math.sin(frac * Math.PI) * 2.7;
              const seg = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.54, 3.6), bridgeMat);
              seg.position.set(bx, by, 0);
              const railL = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.0, 0.26), bridgeMat); railL.position.set(bx, by + 0.68, -1.65);
              const railR = railL.clone(); railR.position.z = 1.65;
              g.add(seg, railL, railR);
              if (s % 2 === 1) {
                const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), lanternMat); l1.position.set(bx, by + 1.55, -1.65);
                const l2 = l1.clone(); l2.position.z = 1.65;
                g.add(l1, l2);
              }
            }
            this.envGroup.add(g);
          } else if (lm.type === "pen_tower") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.0, 1), new THREE.MeshStandardMaterial({ color: "#78716c", roughness: 0.94 })); rock.position.y = 1.7;
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.5, 12.2, 8), new THREE.MeshStandardMaterial({ color: "#e7e5e4", roughness: 0.76 })); shaft.position.y = 8.6; shaft.castShadow = wantShadows;
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.4, 8), goldTrimMat); tip.position.y = 16.2;
            g.add(rock, shaft, tip);
            this.envGroup.add(g);
          } else if (lm.type === "fountain") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const basin = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 8.2, 1.4, 22), new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.68 })); basin.position.y = 0.7;
            const water = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 6.7, 0.3, 22), new THREE.MeshStandardMaterial({ color: "#38bdf8", roughness: 0.14, metalness: 0.25 })); water.position.y = 1.4;
            const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.9, 4.6, 14), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.55 })); spire.position.y = 3.5;
            const spray = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 10), new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.72 })); spray.position.y = 6.4;
            g.add(basin, water, spire, spray);
            this.envGroup.add(g);
            this.fountainSprays.push(spray);
          } else if (lm.type === "monument") {
            const g = new THREE.Group();
            g.position.set(lm.x, 0, lm.z);
            const base = new THREE.Mesh(new THREE.BoxGeometry(13.5, 1.1, 13.5), new THREE.MeshStandardMaterial({ color: "#d6d3d1", roughness: 0.82 })); base.position.y = 0.55;
            const body = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 4.2, 6.2, 8), new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.55 })); body.position.y = 4.1; body.castShadow = wantShadows;
            const roof1 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.2, 8), clayRoofMat); roof1.position.y = 8.7;
            g.add(base, body, roof1);
            this.envGroup.add(g);
          }
        }
      }

      // 5) 프리미엄 하노이 구시가지 입체 3D 콜로니얼 건물 + 스카이라인 타워 (★ 벽 없는 포용 코스 유지!)
      if (env.buildingsEnabled !== false) {
        const facadeSpecs = [
          { wall: "#f5d77f", awning: "#dc2626", trim: "#fffbeb", shutter: "#15803d" },
          { wall: "#f3ead8", awning: "#0284c7", trim: "#ffffff", shutter: "#166534" },
          { wall: "#f2c19e", awning: "#15803d", trim: "#fff7ed", shutter: "#0f766e" },
          { wall: "#d4ebdf", awning: "#ea580c", trim: "#f8fafc", shutter: "#15803d" },
        ];
        const facadeMaterials = facadeSpecs.map((f) => new THREE.MeshStandardMaterial({
          map: makeBuildingFacadeTexture(f.wall, f.awning, f.trim, f.shutter),
          roughness: 0.78,
          metalness: 0.04,
        }));
        const awningMats = facadeSpecs.map((f) => new THREE.MeshStandardMaterial({
          map: makeAwningTexture(f.awning),
          roughness: 0.80,
          side: THREE.DoubleSide,
        }));
        const roofMats = [
          clayRoofMat,
          amberRoofMat,
          new THREE.MeshStandardMaterial({ map: makeRoofTileTexture("#9a3412", "#6c240c"), roughness: 0.76 }),
          new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.72, metalness: 0.14 }),
        ];
        const corniceMat = new THREE.MeshStandardMaterial({ color: "#fffbeb", roughness: 0.65 });
        const ironMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.6 });
        const plinthMat = new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.88 });
        const towerMats = [
          new THREE.MeshStandardMaterial({ map: makeModernTowerTexture("#475569"), roughness: 0.28, metalness: 0.45 }),
          new THREE.MeshStandardMaterial({ map: makeModernTowerTexture("#2563eb"), roughness: 0.25, metalness: 0.50 }),
          new THREE.MeshStandardMaterial({ map: makeModernTowerTexture("#0284c7"), roughness: 0.26, metalness: 0.48 }),
        ];

        // ★ 베트남 구시가지 문화 간판 (상업 브랜드 0%, 정겨운 하노이 로컬 거리 분위기!)
        const shopSignSpecs = [
          { text: "PHỞ HÀ NỘI", bg: "#dc2626", fg: "#fef08a", accent: "#facc15" },
          { text: "CÀ PHÊ SỮA", bg: "#78350f", fg: "#fffbeb", accent: "#f59e0b" },
          { text: "BÁNH MÌ", bg: "#0284c7", fg: "#ffffff", accent: "#fde047" },
          { text: "TRÀ CHANH", bg: "#15803d", fg: "#fef08a", accent: "#86efac" },
          { text: "CHÈ NGON", bg: "#be185d", fg: "#fffbeb", accent: "#fbcfe8" },
          { text: "KEM TRÀNG TIỀN", bg: "#1d4ed8", fg: "#fef9c3", accent: "#60a5fa" },
        ];
        const shopSignMats = shopSignSpecs.map((s) => new THREE.MeshBasicMaterial({ map: makeShopSignTexture(s.text, s.bg, s.fg, s.accent) }));
        const signBoxGeo = new THREE.BoxGeometry(0.28, 1.65, 4.6);
        const hangSignGeo = new THREE.BoxGeometry(2.1, 1.05, 0.16);
        const acBoxGeo = new THREE.BoxGeometry(0.95, 0.72, 1.35);
        const acMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.65, metalness: 0.2 });

        const bOffset = this.track.halfWidth + (Number(env.buildingOffsetFromRoad) || 24.5);
        const pts = this.track.points;
        const step = low ? 9 : 5;
        const wantSigns = gCfg.shopSignsEnabled !== false;
        for (let i = 0; i < pts.length; i += step) {
          const p = pts[i];
          const bx = p.x + p.rx * bOffset;
          const bz = p.z + p.rz * bOffset;

          let skip = false;
          for (const lm of (this.track.landmarks || [])) {
            if (Math.hypot(bx - lm.x, bz - lm.z) < 17) { skip = true; break; }
          }
          const idx = (i / step) | 0;
          if (!skip) {
            const w = 9.4 + (idx % 4) * 1.5;
            const h = 13.8 + ((idx * 5) % 10);
            const d = 10.8 + (idx % 3) * 1.4;
            const house = new THREE.Group();
            house.position.set(bx, 0, bz);
            house.rotation.y = p.yaw;

            // 지면 석조 기단
            const plinth = new THREE.Mesh(new THREE.BoxGeometry(d + 0.6, 0.9, w + 0.6), plinthMat);
            plinth.position.y = 0.45;
            // 본체 벽
            const wall = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), facadeMaterials[idx % facadeMaterials.length]);
            wall.position.y = h * 0.5 + 0.3;
            wall.castShadow = wantShadows;
            wall.receiveShadow = true;
            // 상단 장식 처마 몰딩
            const cornice = new THREE.Mesh(new THREE.BoxGeometry(d + 1.1, 0.76, w + 1.1), corniceMat);
            cornice.position.y = h + 0.4;
            // 입체 3D 줄무늬 카페 차양 (도로 쪽으로 경사 돌출!)
            const awning = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, w * 0.90), awningMats[idx % awningMats.length]);
            awning.position.set(-d * 0.5 - 0.92, 3.85, 0);
            awning.rotation.z = 0.32;
            // 입체 3D 발코니 + 연철 난간
            const balcBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.38, w * 0.80), corniceMat);
            balcBase.position.set(-d * 0.5 - 0.68, h * 0.52, 0);
            const balcRail = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.80, w * 0.78), ironMat);
            balcRail.position.set(-d * 0.5 - 0.70, h * 0.52 + 0.54, 0);
            // 경사 기와지붕 + 옥상 디테일
            const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 4.5, 4), roofMats[idx % roofMats.length]);
            roof.rotation.y = Math.PI / 4;
            roof.position.y = h + 2.85;
            house.add(plinth, wall, cornice, awning, balcBase, balcRail, roof);

            // 정겨운 하노이 상점 간판 (정면 간판 + 거리로 돌출된 2면 돌출 간판!)
            if (wantSigns && (!low || idx % 2 === 0)) {
              const sMat = shopSignMats[idx % shopSignMats.length];
              const sMesh = new THREE.Mesh(signBoxGeo, sMat);
              sMesh.position.set(-d * 0.5 - 0.35, 5.05, 0);
              house.add(sMesh);
              if (!low) {
                const hSign = new THREE.Mesh(hangSignGeo, sMat);
                hSign.position.set(-d * 0.5 - 1.15, 6.2, w * 0.32);
                house.add(hSign);
              }
            }
            if (!low && idx % 2 === 0) {
              const ac = new THREE.Mesh(acBoxGeo, acMat);
              ac.position.set(d * 0.25, h + 1.15, w * 0.25);
              house.add(ac);
            }
            this.envGroup.add(house);

            // 2열 구시가지 배경 건물 (골목 깊이감 극대화! 저사양 자동 생략)
            if (!low && idx % 2 === 1) {
              const bx2 = p.x + p.rx * (bOffset + 19.5);
              const bz2 = p.z + p.rz * (bOffset + 19.5);
              const h2 = 17.5 + ((idx * 7) % 14);
              const w2 = 11.5 + (idx % 3) * 2.2;
              const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.0, h2, w2), facadeMaterials[(idx + 2) % facadeMaterials.length]);
              backWall.position.set(bx2, h2 * 0.5, bz2);
              backWall.rotation.y = p.yaw;
              const backRoof = new THREE.Mesh(new THREE.ConeGeometry(w2 * 0.72, 4.2, 4), roofMats[(idx + 1) % roofMats.length]);
              backRoof.rotation.y = p.yaw + Math.PI / 4;
              backRoof.position.set(bx2, h2 + 2.1, bz2);
              this.envGroup.add(backWall, backRoof);
            }
          }

          // 원경 하노이 현대 스카이라인 타워 (롯데·랜드마크 느낌의 다층 유리타워!)
          if (idx % 3 === 0) {
            const tidx = (idx / 3) | 0;
            const tx = p.x + p.rx * (bOffset + 38 + (tidx % 3) * 14);
            const tz = p.z + p.rz * (bOffset + 38 + (tidx % 3) * 14);
            const tw = 16 + (tidx % 4) * 4.5;
            const th = 44 + ((tidx * 17) % 44);
            const tGroup = new THREE.Group();
            tGroup.position.set(tx, 0, tz);
            tGroup.rotation.y = p.yaw;
            const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), towerMats[tidx % towerMats.length]);
            tower.position.y = th * 0.5;
            const upperH = 10 + (tidx % 3) * 5;
            const upper = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.74, upperH, tw * 0.74), towerMats[(tidx + 1) % towerMats.length]);
            upper.position.y = th + upperH * 0.5;
            const crown = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.78, 1.5, tw * 0.78), goldTrimMat);
            crown.position.y = th + upperH + 0.7;
            tGroup.add(tower, upper, crown);
            this.envGroup.add(tGroup);
          }

          // 호숫가 수양버들 + 하노이 붉은 봉황꽃(Phượng Vĩ) + 황금꽃나무 풍성하게 교차 배치!
          if (idx % 2 === 0) {
            const lx = p.x - p.rx * (this.track.halfWidth + 11.4);
            const lz = p.z - p.rz * (this.track.halfWidth + 11.4);
            const treeKinds = ["willow", "flamboyant", "green", "golden"];
            addTree(lx, lz, 0.98 + (idx % 3) * 0.14, treeKinds[(idx / 2) % treeKinds.length]);
          }
          // 구시가지 쪽 보도 옆에도 화사한 가로수 포인트 추가 (저사양은 간격 확대)
          if ((!low && idx % 3 === 1) || (low && idx % 4 === 1)) {
            const ox = p.x + p.rx * (this.track.halfWidth + 16.5);
            const oz = p.z + p.rz * (this.track.halfWidth + 16.5);
            addTree(ox, oz, 0.88 + (idx % 2) * 0.14, idx % 2 === 0 ? "flamboyant" : "green");
          }
        }
      }

      // 6) ★ 프리미엄 길가 소품 & 생활 디테일 (포용 코스 바깥쪽 여유 배치 — 충돌 벽 0%!)
      if (gCfg.roadsidePropsEnabled !== false) {
        this._buildRoadsideProps(low, wantShadows);
      }

      // 7) 🎭 [V14] 트랙 양옆 귀여운 관객(군중) + 말풍선 풀 (저비용 공유 지오메트리·재질 + 저사양 자동 절감!)
      this._buildCrowd(low);
    }

    _isSafeCrowdSpot(x, z) {
      if (this.track && typeof this.track.isPointInLake === "function") {
        // 호수 위 및 호수 경계 2.2m 이내엔 관객 배치 절대 금지!
        if (
          this.track.isPointInLake(x, z)
          || this.track.isPointInLake(x + 2.2, z)
          || this.track.isPointInLake(x - 2.2, z)
          || this.track.isPointInLake(x, z + 2.2)
          || this.track.isPointInLake(x, z - 2.2)
        ) {
          return false;
        }
      }
      for (const lm of (this.track.landmarks || [])) {
        if (Math.hypot(x - lm.x, z - lm.z) < 9.5) return false;
      }
      return true;
    }

    _buildCrowd(low) {
      this.crowdFans = [];
      this.crowdBubblePool = [];
      this._activeBubblesInfo = [];
      this._animatedFanCount = 0;
      this.crowdBossCount = 0;
      this.crowdMobCount = 0;

      const crowdCfg = (this.cfg && this.cfg.crowd) || {};
      const hasMobs = this.crowdTextures && this.crowdTextures.length > 0;
      const hasBosses = this.crowdBossTextures && this.crowdBossTextures.length > 0;
      if (crowdCfg.enabled === false || (!hasMobs && !hasBosses)) return;

      const density = Math.max(0.15, Number(crowdCfg.density) || 1.0);
      const lowMult = low ? Math.max(0.2, Math.min(1.0, Number(crowdCfg.lowSpecDensityMult) || 0.42)) : 1.0;
      const effDensity = density * lowMult;
      const clusters = Math.max(12, Math.round((Number(crowdCfg.baseClusters) || 48) * effDensity));
      const perMin = Math.max(1, Math.round(Number(crowdCfg.perClusterMin) || 3));
      const perMax = Math.max(perMin, Math.round(Number(crowdCfg.perClusterMax) || 4));
      const baseSize = Number(crowdCfg.baseSize) || 2.55;
      const bossRatio = Math.max(0, Math.min(0.6, typeof crowdCfg.bossRatio === "number" ? crowdCfg.bossRatio : 0.24));
      const bossSizeMult = Math.max(1.15, Number(crowdCfg.bossSizeMult) || 1.58);
      const hw = this.track.halfWidth || 10.5;
      const tints = (crowdCfg.colorTints && crowdCfg.colorTints.length) ? crowdCfg.colorTints : ["#ffffff"];

      // ★ 초저비용 공유 지오메트리(Plane 1개) + 불투명 공유 재질(악당 8종 + 보스 8종 = 16개만!)
      const fanGeo = new THREE.PlaneGeometry(1, 1);
      const fanShGeo = new THREE.PlaneGeometry(2.15, 2.15);
      fanShGeo.rotateX(-Math.PI * 0.5);
      const fanShMat = new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.42, depthWrite: false });

      const makeSharedMat = (tex, tintHex) => new THREE.MeshBasicMaterial({
        map: tex,
        color: tintHex || "#ffffff",
        alphaTest: 0.45,
        transparent: false,
        opacity: 1.0,
        side: THREE.DoubleSide,
        depthWrite: true,
        depthTest: true,
        toneMapped: false,
      });

      const mobMats = (this.crowdTextures || []).map((tex, idx) => makeSharedMat(tex, tints[idx % tints.length]));
      const bossMats = (this.crowdBossTextures || []).map((tex) => makeSharedMat(tex, "#ffffff"));

      // 결정론적 해시(리빌드 시에도 자연스럽고 안정적!)
      let seed = 2026;
      const nextRand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const crowdGroup = new THREE.Group();
      this.envGroup.add(crowdGroup);

      for (let ci = 0; ci < clusters; ci += 1) {
        const baseT = (ci + 0.30 + nextRand() * 0.40) / clusters;
        if (baseT < 0.015 || baseT > 0.985) continue;
        // 고화질에선 양옆 보도 대부분 2면 동시 배치해 축제 분위기 UP! 저사양은 1~2면 혼합
        const sides = (!low && ci % 3 !== 2) || (low && ci % 3 === 0)
          ? [-1, 1]
          : [(ci % 2 === 0 ? 1 : -1)];

        for (const side of sides) {
          const countInCluster = low
            ? Math.max(2, perMin - 1)
            : (perMin + Math.floor(nextRand() * (perMax - perMin + 1)));

          for (let k = 0; k < countInCluster; k += 1) {
            const isBossSlot = hasBosses && ((k === countInCluster - 1 && (ci + (side > 0 ? 1 : 0)) % 2 === 0) || nextRand() < bossRatio);
            const tOff = (k - (countInCluster - 1) * 0.5) * 0.0038 + (nextRand() - 0.5) * 0.0018;
            const sampleT = (baseT + tOff + 1) % 1;
            const sp = this.track.sampleAtT(sampleT);

            // 앞줄은 악당 졸개(보도 앞쪽), 뒷줄은 대형 보스(우뚝 솟아 졸개 뒤를 지휘!)
            let latMag;
            if (isBossSlot) {
              latMag = hw + (side > 0 ? (4.4 + nextRand() * 2.8) : (3.6 + nextRand() * 2.2));
            } else {
              latMag = hw + (side > 0 ? (2.2 + nextRand() * 2.6) : (2.1 + nextRand() * 2.3));
            }
            const fx = sp.x + sp.rx * side * latMag;
            const fz = sp.z + sp.rz * side * latMag;
            if (!this._isSafeCrowdSpot(fx, fz)) continue;

            const size = isBossSlot
              ? baseSize * bossSizeMult * (0.92 + nextRand() * 0.16)
              : baseSize * (0.88 + nextRand() * 0.24);
            const mat = isBossSlot
              ? bossMats[(ci * 3 + k + (side > 0 ? 2 : 0)) % bossMats.length]
              : mobMats[(ci * 5 + k * 3 + (side > 0 ? 1 : 0)) % mobMats.length];
            const homeYaw = Math.atan2(-side * sp.rx, -side * sp.rz);

            const grp = new THREE.Group();
            grp.position.set(fx, 0, fz);

            const card = new THREE.Mesh(fanGeo, mat);
            card.position.y = size * 0.5 + 0.06;
            card.scale.set(size, size, 1);
            card.rotation.y = homeYaw;
            grp.add(card);

            if (!low) {
              const sh = new THREE.Mesh(fanShGeo, fanShMat);
              sh.position.y = 0.05;
              sh.scale.setScalar(size / baseSize);
              grp.add(sh);
            }

            crowdGroup.add(grp);
            if (isBossSlot) this.crowdBossCount += 1;
            else this.crowdMobCount += 1;
            this.crowdFans.push({
              group: grp,
              card,
              baseX: fx,
              baseZ: fz,
              size,
              isBoss: isBossSlot,
              side,
              homeYaw,
              phase: nextRand() * Math.PI * 2,
              msgSeed: Math.floor(nextRand() * 997),
              wasActive: false,
            });
          }
        }
      }

      // 💬 말풍선 재사용 스프라이트 풀 (가까운 소수 관객에게만 부착 — 제로 런타임 할당!)
      const maxBubbles = low
        ? Math.max(1, Number(crowdCfg.maxBubblesLow) || 2)
        : Math.max(1, Number(crowdCfg.maxBubblesHigh) || 4);
      for (let i = 0; i < maxBubbles; i += 1) {
        const spMat = new THREE.SpriteMaterial({
          transparent: true,
          opacity: 1.0,
          depthWrite: false,
          depthTest: true,
          toneMapped: false,
        });
        const sp = new THREE.Sprite(spMat);
        sp.visible = false;
        sp.renderOrder = 16;
        sp.scale.set(5.4, 2.16, 1);
        this.envGroup.add(sp);
        this.crowdBubblePool.push({ sprite: sp, mat: spMat, key: "", text: "" });
      }
    }

    _getSpeechBubbleTexture(mood, text) {
      const key = `${mood}|${text}`;
      if (this.bubbleTexCache.has(key)) return this.bubbleTexCache.get(key);
      const crowdCfg = (this.cfg && this.cfg.crowd) || {};
      const styles = crowdCfg.moodStyles || {};
      const style = styles[mood] || styles.meh || { bg: "#f1f5f9", border: "#64748b", text: "#334155" };
      const tex = makeSpeechBubbleTexture(text, style);
      this.bubbleTexCache.set(key, tex);
      return tex;
    }

    _updateCrowd(engine, dtSec, now) {
      if (!this.crowdFans || !this.crowdFans.length) return;
      const crowdCfg = (this.cfg && this.cfg.crowd) || {};
      if (crowdCfg.enabled === false) return;
      const pl = engine && engine.player;
      if (!pl) return;

      const mood = (engine.mode === "racing" || engine.mode === "finished")
        ? (engine.crowdMood || "meh")
        : "meh";
      const flipTimer = engine.crowdMoodFlipTimer || 0;

      // ★ 순위가 뒤집히는 순간 말풍선 대사 즉시 전환!
      if (mood !== this._lastBubbleMood) {
        this._lastBubbleMood = mood;
        this._bubbleCycleTimer = 0;
        this._bubbleCycleStep += 1;
      } else {
        const refreshSec = Math.max(1.2, Number(crowdCfg.bubbleRefreshSec) || 3.4);
        this._bubbleCycleTimer += dtSec;
        if (this._bubbleCycleTimer >= refreshSec) {
          this._bubbleCycleTimer = 0;
          this._bubbleCycleStep += 1;
        }
      }

      const animRange = Math.max(20, Number(crowdCfg.animateRange) || 74.0);
      const animRangeSq = animRange * animRange;
      const bubRange = Math.max(15, Number(crowdCfg.bubbleRange) || 48.0);
      const bubRangeSq = bubRange * bubRange;
      const minSpacingSq = Math.pow(Number(crowdCfg.bubbleMinSpacing) || 7.5, 2);

      const px = pl.x;
      const pz = pl.z;
      const pfx = Math.sin(pl.yaw);
      const pfz = Math.cos(pl.yaw);
      const cx = this.camera.position.x;
      const cz = this.camera.position.z;

      const flipBoost = flipTimer > 0 ? (1.0 + 0.36 * Math.min(1.0, flipTimer)) : 1.0;
      const candidates = [];
      let animatedCount = 0;

      for (let i = 0; i < this.crowdFans.length; i += 1) {
        const fan = this.crowdFans[i];
        const dx = fan.baseX - px;
        const dz = fan.baseZ - pz;
        const dSq = dx * dx + dz * dz;

        if (dSq > animRangeSq) {
          if (fan.wasActive) {
            fan.group.position.y = 0;
            fan.card.rotation.set(0, fan.homeYaw, 0);
            fan.card.scale.set(fan.size, fan.size, 1);
            fan.wasActive = false;
          }
          continue;
        }

        fan.wasActive = true;
        animatedCount += 1;
        // 카메라 방향을 바라보며 표정과 반응이 또렷하게 보이게!
        fan.card.rotation.y = Math.atan2(cx - fan.baseX, cz - fan.baseZ);

        if (mood === "cheer") {
          // 🎉 1등: 환호 점프 + 팔짝팔짝 신남!
          const hop = Math.abs(Math.sin(now * 7.8 + fan.phase)) * 1.18 * flipBoost;
          const tilt = Math.sin(now * 7.8 + fan.phase) * 0.23 * flipBoost;
          const stretch = 1.0 + Math.sin(now * 15.6 + fan.phase * 2) * 0.11;
          fan.group.position.y = hop;
          fan.card.rotation.z = tilt;
          fan.card.scale.set(fan.size / Math.sqrt(stretch), fan.size * stretch, 1);
        } else if (mood === "boo") {
          // 😜 꼴등: 삐짐 찌그러짐 포즈 + 도리도리 절레절레 야유!
          const shake = Math.sin(now * 10.5 + fan.phase) * 0.17 * flipBoost;
          const stomp = Math.max(0, Math.sin(now * 5.2 + fan.phase)) * 0.12;
          fan.group.position.y = stomp;
          fan.card.rotation.z = (fan.side * 0.18) + shake;
          fan.card.scale.set(fan.size * 1.09, fan.size * 0.84, 1);
        } else {
          // 😐 중위권: 심드렁한 느린 까딱까딱 아이들
          const bob = Math.abs(Math.sin(now * 2.2 + fan.phase)) * 0.10;
          const tilt = Math.sin(now * 2.2 + fan.phase) * 0.06;
          fan.group.position.y = bob;
          fan.card.rotation.z = tilt;
          fan.card.scale.set(fan.size, fan.size, 1);
        }

        if (dSq <= bubRangeSq && dSq >= 12.0 && (engine.mode === "racing" || engine.mode === "finished")) {
          const fwdDot = dx * pfx + dz * pfz;
          if (fwdDot > -3.5) {
            candidates.push({ fan, score: dSq + (fwdDot < 3.0 ? 140 : 0) });
          }
        }
      }

      this._animatedFanCount = animatedCount;

      // 말풍선 풀 배치 (가장 가깝고 카메라 전방에 잘 보이는 소수 관객만!)
      candidates.sort((a, b) => a.score - b.score);
      const msgsTable = (crowdCfg.messages && crowdCfg.messages[mood]) || ["..."];
      const chosen = [];
      for (let i = 0; i < candidates.length && chosen.length < this.crowdBubblePool.length; i += 1) {
        const f = candidates[i].fan;
        let tooClose = false;
        for (let k = 0; k < chosen.length; k += 1) {
          const o = chosen[k];
          const sdx = f.baseX - o.baseX;
          const sdz = f.baseZ - o.baseZ;
          if (sdx * sdx + sdz * sdz < minSpacingSq) { tooClose = true; break; }
        }
        if (!tooClose) chosen.push(f);
      }

      const activeInfo = [];
      const usedTexts = new Set();
      const popScale = flipTimer > 0 ? (1.0 + Math.sin(flipTimer * 12.0) * 0.12 * Math.min(1.0, flipTimer)) : 1.0;

      for (let i = 0; i < this.crowdBubblePool.length; i += 1) {
        const slot = this.crowdBubblePool[i];
        const fan = chosen[i];
        if (!fan) {
          slot.sprite.visible = false;
          continue;
        }
        let msgIdx = (fan.msgSeed + this._bubbleCycleStep + i) % msgsTable.length;
        let text = msgsTable[msgIdx];
        if (usedTexts.has(text) && msgsTable.length > 1) {
          for (let t = 1; t < msgsTable.length; t += 1) {
            const alt = msgsTable[(msgIdx + t) % msgsTable.length];
            if (!usedTexts.has(alt)) { text = alt; break; }
          }
        }
        usedTexts.add(text);

        const texKey = `${mood}|${text}`;
        if (slot.key !== texKey) {
          slot.mat.map = this._getSpeechBubbleTexture(mood, text);
          slot.mat.needsUpdate = true;
          slot.key = texKey;
          slot.text = text;
        }
        slot.sprite.visible = true;
        slot.sprite.position.set(
          fan.baseX,
          fan.group.position.y + fan.size + 1.42,
          fan.baseZ
        );
        slot.sprite.scale.set(5.4 * popScale, 2.16 * popScale, 1);
        activeInfo.push({ mood, text, x: Number(fan.baseX.toFixed(1)), z: Number(fan.baseZ.toFixed(1)) });
      }
      this._activeBubblesInfo = activeInfo;
    }

    getCrowdStats() {
      return {
        totalFans: this.crowdFans ? this.crowdFans.length : 0,
        mobCount: this.crowdMobCount || 0,
        bossCount: this.crowdBossCount || 0,
        animatedFans: this._animatedFanCount || 0,
        bubblePoolSize: this.crowdBubblePool ? this.crowdBubblePool.length : 0,
        activeBubbles: this._activeBubblesInfo ? [...this._activeBubblesInfo] : [],
      };
    }

    _buildRoadsideProps(low, wantShadows) {
      const pts = this.track.points;
      const n = pts.length;
      const hw = this.track.halfWidth;
      const gCfg = this.cfg.graphics || {};

      // 공유 지오메트리·재질 (모바일 고프레임 유지!)
      const poleMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.42, metalness: 0.68 });
      const globeMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
      const poleGeo = new THREE.CylinderGeometry(0.11, 0.18, 6.2, 7);
      const armGeo = new THREE.BoxGeometry(1.4, 0.12, 0.12);
      const globeGeo = new THREE.SphereGeometry(0.36, 8, 6);

      const planterBoxGeo = new THREE.BoxGeometry(1.5, 0.85, 2.4);
      const planterMat = new THREE.MeshStandardMaterial({ color: "#b45309", roughness: 0.82 });
      const bushGeo = new THREE.DodecahedronGeometry(0.95, 0);
      const bushMat = new THREE.MeshStandardMaterial({ color: "#15803d", roughness: 0.85 });
      const bloomMats = [
        new THREE.MeshBasicMaterial({ color: "#ec4899" }),
        new THREE.MeshBasicMaterial({ color: "#facc15" }),
        new THREE.MeshBasicMaterial({ color: "#fb7185" }),
      ];
      const bloomGeo = new THREE.SphereGeometry(0.24, 6, 5);

      const parasolPoleGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.0, 6);
      const parasolTopGeo = new THREE.ConeGeometry(2.0, 0.85, 8);
      const parasolMats = [
        new THREE.MeshStandardMaterial({ color: "#ef4444", roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ color: "#0ea5e9", roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.72 }),
      ];

      const signMat = new THREE.MeshBasicMaterial({ map: makeCurveSignTexture() });
      const signBoardGeo = new THREE.BoxGeometry(1.9, 1.9, 0.16);
      const signPostGeo = new THREE.CylinderGeometry(0.10, 0.10, 3.2, 6);

      // 공원 벤치 & 생울타리 공유 지오메트리
      const woodMat = new THREE.MeshStandardMaterial({ color: "#92400e", roughness: 0.80 });
      const benchSeatGeo = new THREE.BoxGeometry(0.68, 0.12, 2.3);
      const benchBackGeo = new THREE.BoxGeometry(0.12, 0.55, 2.3);
      const benchLegGeo = new THREE.BoxGeometry(0.60, 0.52, 0.14);
      const hedgeGeo = new THREE.BoxGeometry(1.45, 0.92, 4.6);
      const hedgeMat = new THREE.MeshStandardMaterial({ color: "#15803d", roughness: 0.86 });
      const stoolGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.48, 8);
      const stoolBlueMat = new THREE.MeshStandardMaterial({ color: "#2563eb", roughness: 0.45 });
      const stoolRedMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.45 });

      const lampStep = low ? 24 : 14;
      const outerOff = hw + 17.8; // 건물 앞 카페 산책로 (포용 코스 바깥)
      const innerOff = hw + 6.4;  // 호숫가 가로등 라인

      for (let i = 0; i < n; i += lampStep) {
        const p = pts[i];
        // A) 하노이 빈티지 더블-글로브 가로등 (양쪽 보행로)
        for (const side of [-1, 1]) {
          const dist = side > 0 ? (hw + 14.8) : innerOff;
          const lx = p.x + p.rx * side * dist;
          const lz = p.z + p.rz * side * dist;
          const lamp = new THREE.Group();
          lamp.position.set(lx, 0, lz);
          lamp.rotation.y = p.yaw;
          const pole = new THREE.Mesh(poleGeo, poleMat);
          pole.position.y = 3.1;
          if (wantShadows && !low) pole.castShadow = true;
          const arm = new THREE.Mesh(armGeo, poleMat);
          arm.position.set(-side * 0.55, 6.0, 0);
          const globe = new THREE.Mesh(globeGeo, globeMat);
          globe.position.set(-side * 1.15, 5.75, 0);
          lamp.add(pole, arm, globe);
          if (!low) {
            const globe2 = new THREE.Mesh(globeGeo, globeMat);
            globe2.scale.setScalar(0.82);
            globe2.position.set(side * 0.52, 5.85, 0);
            lamp.add(globe2);
          }
          this.envGroup.add(lamp);
        }

        // A-2) 호숫가 공원 생울타리 + 나무 벤치 (여유 있게 코스 바깥 배치 — 충돌 벽 0%!)
        if (!low) {
          const hx = p.x - p.rx * (hw + 8.6);
          const hz = p.z - p.rz * (hw + 8.6);
          if (i % (lampStep * 2) === 0) {
            const bench = new THREE.Group();
            bench.position.set(hx, 0, hz);
            bench.rotation.y = p.yaw;
            const seat = new THREE.Mesh(benchSeatGeo, woodMat); seat.position.set(0, 0.55, 0);
            const back = new THREE.Mesh(benchBackGeo, woodMat); back.position.set(-0.30, 0.88, 0);
            const l1 = new THREE.Mesh(benchLegGeo, poleMat); l1.position.set(0, 0.26, -0.95);
            const l2 = l1.clone(); l2.position.z = 0.95;
            bench.add(seat, back, l1, l2);
            this.envGroup.add(bench);
          } else {
            const hedge = new THREE.Group();
            hedge.position.set(hx, 0, hz);
            hedge.rotation.y = p.yaw;
            const hBox = new THREE.Mesh(hedgeGeo, hedgeMat); hBox.position.y = 0.46;
            const bm = bloomMats[(i / lampStep) % bloomMats.length];
            const f1 = new THREE.Mesh(bloomGeo, bm); f1.position.set(0.15, 1.0, -1.4);
            const f2 = new THREE.Mesh(bloomGeo, bm); f2.position.set(-0.18, 1.02, 0.1);
            const f3 = new THREE.Mesh(bloomGeo, bm); f3.position.set(0.12, 0.98, 1.5);
            hedge.add(hBox, f1, f2, f3);
            this.envGroup.add(hedge);
          }
        }

        // B) 구시가지 카페 파라솔(+하노이 플라스틱 의자 세트) & 부겐빌레아 꽃화분 (고화질/중화질)
        if (!low) {
          const px = p.x + p.rx * outerOff;
          const pz = p.z + p.rz * outerOff;
          if (i % (lampStep * 2) === 0) {
            const umb = new THREE.Group();
            umb.position.set(px, 0, pz);
            const up = new THREE.Mesh(parasolPoleGeo, poleMat); up.position.y = 1.5;
            const ut = new THREE.Mesh(parasolTopGeo, parasolMats[(i / lampStep) % parasolMats.length]);
            ut.position.y = 3.1;
            if (wantShadows) ut.castShadow = true;
            const s1 = new THREE.Mesh(stoolGeo, stoolBlueMat); s1.position.set(-0.85, 0.24, 0.65);
            const s2 = new THREE.Mesh(stoolGeo, stoolRedMat); s2.position.set(0.85, 0.24, -0.55);
            const s3 = new THREE.Mesh(stoolGeo, stoolBlueMat); s3.position.set(0.75, 0.24, 0.72);
            umb.add(up, ut, s1, s2, s3);
            this.envGroup.add(umb);
          } else {
            const fl = new THREE.Group();
            fl.position.set(px, 0, pz);
            fl.rotation.y = p.yaw;
            const box = new THREE.Mesh(planterBoxGeo, planterMat); box.position.y = 0.42;
            const bush = new THREE.Mesh(bushGeo, bushMat); bush.position.y = 1.15; bush.scale.set(1.0, 0.72, 1.35);
            const bm = bloomMats[(i / lampStep) % bloomMats.length];
            const b1 = new THREE.Mesh(bloomGeo, bm); b1.position.set(0.3, 1.65, 0.45);
            const b2 = new THREE.Mesh(bloomGeo, bm); b2.position.set(-0.35, 1.58, -0.4);
            const b3 = new THREE.Mesh(bloomGeo, bm); b3.position.set(0.15, 1.72, -0.1);
            fl.add(box, bush, b1, b2, b3);
            this.envGroup.add(fl);
          }
        }
      }

      // E) ★ 하늘 위 축제 열기구 (하노이 그랑프리 랜드마크 분위기 UP!)
      if (gCfg.floatingBalloonsEnabled !== false) {
        const bSpecs = [
          { x: -75, y: 52, z: -135, c1: "#ef4444", c2: "#facc15", ph: 0.0 },
          { x: 115, y: 62, z: -55, c1: "#0ea5e9", c2: "#fef08a", ph: 1.7 },
          { x: -95, y: 58, z: 120, c1: "#ec4899", c2: "#ffffff", ph: 3.1 },
          { x: 92, y: 50, z: 138, c1: "#22c55e", c2: "#f97316", ph: 4.4 },
        ];
        const envGeo = new THREE.SphereGeometry(5.6, 14, 10);
        const bandGeo = new THREE.TorusGeometry(5.55, 0.52, 8, 18);
        const basketGeo = new THREE.BoxGeometry(2.1, 1.6, 2.1);
        const basketMat = new THREE.MeshStandardMaterial({ color: "#92400e", roughness: 0.85 });
        const countB = low ? 2 : bSpecs.length;
        for (let k = 0; k < countB; k += 1) {
          const bs = bSpecs[k];
          const bg = new THREE.Group();
          bg.position.set(bs.x, bs.y, bs.z);
          const envMesh = new THREE.Mesh(envGeo, new THREE.MeshStandardMaterial({ color: bs.c1, roughness: 0.52, metalness: 0.05 }));
          envMesh.scale.set(1.0, 1.24, 1.0);
          const band = new THREE.Mesh(bandGeo, new THREE.MeshStandardMaterial({ color: bs.c2, roughness: 0.45 }));
          band.rotation.x = Math.PI * 0.5;
          const bsk = new THREE.Mesh(basketGeo, basketMat);
          bsk.position.y = -8.4;
          bg.add(envMesh, band, bsk);
          bg.userData = { baseY: bs.y, phase: bs.ph };
          this.envGroup.add(bg);
          this.balloons.push(bg);
        }
      }

      // C) 코너 바깥쪽 귀여운 방향 안내 표지판 (6세+ 아이들이 커브 방향을 미리 읽게! 충돌 0%)
      for (let i = 0; i < n; i += 10) {
        const prev = pts[(i - 4 + n) % n];
        const cur = pts[i];
        const next = pts[(i + 4) % n];
        let dyaw = next.yaw - prev.yaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        if (Math.abs(dyaw) > 0.24) {
          const outSide = dyaw > 0 ? 1 : -1;
          const sx = cur.x + cur.rx * outSide * (hw + 12.0);
          const sz = cur.z + cur.rz * outSide * (hw + 12.0);
          const sg = new THREE.Group();
          sg.position.set(sx, 0, sz);
          sg.rotation.y = cur.yaw + (outSide > 0 ? -0.4 : 0.4);
          const post = new THREE.Mesh(signPostGeo, poleMat); post.position.y = 1.6;
          const board = new THREE.Mesh(signBoardGeo, signMat); board.position.y = 3.1;
          if (outSide > 0) board.scale.x = -1;
          sg.add(post, board);
          this.envGroup.add(sg);
        }
      }

      // D) 베트남 축제 등불 가랜드 (양쪽 지지 기둥 + 곡선 와이어 줄 + 매달린 등불 캡·술 디테일!)
      if (!low && gCfg.lanternGarlandsEnabled !== false) {
        const lColors = ["#ef4444", "#facc15", "#f97316", "#ec4899", "#fde047"];
        const lMats = lColors.map((hex) => new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.55, roughness: 0.4 }));
        const lCapMat = new THREE.MeshStandardMaterial({ color: "#78350f", roughness: 0.6 });
        const wireMat = new THREE.LineBasicMaterial({ color: "#1e293b" });
        const lGeo = new THREE.SphereGeometry(0.46, 8, 6);
        const lCapGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.16, 6);
        const gPostGeo = new THREE.CylinderGeometry(0.16, 0.22, 10.6, 7);
        const garlandTs = [0.05, 0.26, 0.52, 0.78];
        for (const gt of garlandTs) {
          const p = this.track.sampleAtT(gt);
          const span = hw + 13.8;
          const g = new THREE.Group();
          g.position.set(p.x, 0, p.z);
          g.rotation.y = p.yaw;
          // 양쪽 지지 기둥 (포용 코스 바깥)
          const postL = new THREE.Mesh(gPostGeo, poleMat); postL.position.set(-span, 5.3, 0);
          const postR = new THREE.Mesh(gPostGeo, poleMat); postR.position.set(span, 5.3, 0);
          g.add(postL, postR);
          // 처진 와이어 곡선
          const wirePts = [];
          for (let s = 0; s <= 16; s += 1) {
            const frac = (s / 16) * 2 - 1;
            const sag = (1 - frac * frac) * 1.65;
            wirePts.push(new THREE.Vector3(frac * span, 10.2 - sag, 0));
          }
          const wireLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), wireMat);
          g.add(wireLine);
          // 줄에 매달린 베트남 등불 7개
          const count = 7;
          for (let k = 0; k < count; k += 1) {
            const frac = ((k + 1) / (count + 1)) * 2 - 1;
            const sag = (1 - frac * frac) * 1.65;
            const ly = 10.2 - sag - 0.55;
            const lantern = new THREE.Mesh(lGeo, lMats[k % lMats.length]);
            lantern.scale.set(0.88, 1.22, 0.88);
            lantern.position.set(frac * span, ly, 0);
            const cap = new THREE.Mesh(lCapGeo, lCapMat);
            cap.position.set(frac * span, ly + 0.52, 0);
            g.add(lantern, cap);
          }
          this.envGroup.add(g);
        }
      }
    }

    _buildTrack() {
      const pts = this.track.points;
      const n = pts.length;
      const hw = this.track.halfWidth;
      const sw = hw + this.track.shoulderWidth;

      // 1) 하노이 화강암 산책 보도 (벽/가드레일 0%, 그림자 수신 ON!)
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
      const swMesh = new THREE.Mesh(sGeo, new THREE.MeshStandardMaterial({ map: makeSidewalkTexture(), roughness: 0.86, metalness: 0.04 }));
      swMesh.receiveShadow = true;
      this.scene.add(swMesh);

      // 2) 메인 아스팔트 도로 리본 (미세 노면 반사 + 그림자 수신!)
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
      const roadMesh = new THREE.Mesh(rGeo, new THREE.MeshStandardMaterial({ map: makeRoadTexture(), roughness: 0.72, metalness: 0.08 }));
      roadMesh.receiveShadow = true;
      this.scene.add(roadMesh);

      // 3) 스타트/피니시 라인 & 하노이 축제 그랑프리 아치
      const sp = this.track.sampleAtT(0);
      const startLine = new THREE.Mesh(new THREE.PlaneGeometry(this.track.roadWidth - 0.8, 4.4), new THREE.MeshBasicMaterial({ map: makeCheckeredTexture() }));
      startLine.rotation.x = -Math.PI * 0.5;
      startLine.rotation.z = -sp.yaw;
      startLine.position.set(sp.x, 0.06, sp.z);
      this.scene.add(startLine);

      const arch = new THREE.Group();
      arch.position.set(sp.x, 0, sp.z);
      arch.rotation.y = sp.yaw;
      const pilMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.42, metalness: 0.18 });
      const goldMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.30, metalness: 0.55 });
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.0, 11.8, 10), pilMat);
      pL.position.set(-(hw + 2.8), 5.9, 0); pL.castShadow = this.shadowsActive;
      const pR = pL.clone(); pR.position.x = hw + 2.8;
      const capL = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), goldMat); capL.position.set(-(hw + 2.8), 12.1, 0);
      const capR = capL.clone(); capR.position.x = hw + 2.8;
      const banner = new THREE.Mesh(new THREE.BoxGeometry((hw + 3.0) * 2, 2.7, 0.95), new THREE.MeshBasicMaterial({ map: makeGantryBannerTexture() }));
      banner.position.set(0, 10.6, 0);
      arch.add(pL, pR, capL, capR, banner);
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
      const ringGeo = new THREE.RingGeometry(boxSz * 0.62, boxSz * 0.85, 22);
      ringGeo.rotateX(-Math.PI * 0.5);
      for (const b of this.track.itemBoxes) {
        const g = new THREE.Group();
        g.position.set(b.x, 0, b.z);
        const cube = new THREE.Mesh(
          boxGeo,
          new THREE.MeshStandardMaterial({ map: boxTex, emissive: "#f59e0b", emissiveIntensity: 0.36, roughness: 0.24, metalness: 0.25 })
        );
        cube.position.y = 2.05;
        const glowRing = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })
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
        const mat = new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#f97316", emissiveIntensity: 0.42, roughness: 0.35 });
        const m = new THREE.Mesh(pGeo, mat);
        m.visible = false;
        this.scene.add(m);
        this.projMeshes.push({ mesh: m, mat });
      }
      const hGeo = new THREE.CylinderGeometry(1.45, 1.65, 0.9, 10);
      for (let i = 0; i < 28; i += 1) {
        const mat = new THREE.MeshStandardMaterial({ color: "#84cc16", roughness: 0.62 });
        const m = new THREE.Mesh(hGeo, mat);
        m.visible = false;
        this.scene.add(m);
        this.hazardMeshes.push({ mesh: m, mat });
      }
      // 먼지/별빛 바운스 파티클 풀 (GC 0%, 저사양 시 자동 제한)
      const dGeo = new THREE.SphereGeometry(0.45, 7, 6);
      for (let i = 0; i < 36; i += 1) {
        const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false });
        const m = new THREE.Mesh(dGeo, mat);
        m.visible = false;
        this.scene.add(m);
        this.dustPool.push({ mesh: m, mat, life: 0, maxLife: 0.55, vx: 0, vy: 0, vz: 0 });
      }
    }

    spawnDustBurst(x, y, z, colorHex = "#f8fafc", count = 5) {
      if (!this.ready) return;
      const g = (this.cfg && this.cfg.graphics) || {};
      if (g.dustParticlesEnabled === false) return;
      const n = this._isLowSpec() ? Math.min(2, count) : count;
      let spawned = 0;
      for (const p of this.dustPool) {
        if (p.life > 0) continue;
        p.life = 0.45 + Math.random() * 0.25;
        p.maxLife = p.life;
        p.mesh.visible = true;
        p.mesh.position.set(x + (Math.random() - 0.5) * 1.4, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 1.4);
        p.mesh.scale.setScalar(0.6 + Math.random() * 0.55);
        p.vx = (Math.random() - 0.5) * 5.2;
        p.vy = 2.4 + Math.random() * 3.4;
        p.vz = (Math.random() - 0.5) * 5.2;
        p.mat.color.set(colorHex);
        p.mat.opacity = 0.88;
        spawned += 1;
        if (spawned >= n) break;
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
      const fin = vCfg.finish || {};
      const overallScale = Number(vCfg.overallScale) || 1.06;
      const partScale = Number(vCfg.drawnPartScale) || 1.24;
      const trackHalf = Number(vCfg.wheelTrackWidth) || 1.50;
      const castSh = this.shadowsActive;

      const root = new THREE.Group();
      root.scale.setScalar(overallScale);

      // 지면 소프트 그림자 (실시간 그림자 OFF 시에도 접지감 유지!)
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 4.6),
        new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.72, depthWrite: false })
      );
      sh.rotation.x = -Math.PI * 0.5;
      sh.position.y = 0.08;
      root.add(sh);

      // 탈것 본체 + 둥글고 귀여운 토이 카트 섀시 + 그린 바퀴/다리 그룹
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);
      // ★ [수정 1] 바퀴 반경 기반 지면 접지 리프트 그룹 (바퀴 하단이 절대 도로 바닥을 뚫지 못하게!)
      const chassisGroup = new THREE.Group();
      bodyGroup.add(chassisGroup);

      const cRough = typeof fin.chassisRoughness === "number" ? fin.chassisRoughness : 0.24;
      const cMetal = typeof fin.chassisMetalness === "number" ? fin.chassisMetalness : 0.16;
      const racerList = this.cfg.racers || [];
      const racerIdx = Math.max(0, racerList.findIndex((rc) => rc.id === racer.id));
      const chassisHex = racer.kartChassisColor || racer.racerCfg.chassisColor || "#22c55e";
      const trimHex = racer.kartTrimColor || racer.racerCfg.trimColor || "#facc15";
      const kartNum = racer.kartNumber || (racerIdx + 1);
      const bodyTex = makeKartBodyTexture(chassisHex, trimHex, kartNum);

      const opaqueOpts = { transparent: false, opacity: 1.0, depthWrite: true, depthTest: true };
      const mainMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, map: bodyTex, roughness: cRough, metalness: cMetal });
      const solidMainMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, color: chassisHex, roughness: cRough, metalness: cMetal });
      const trimMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, color: trimHex, roughness: Math.max(0.16, cRough - 0.04), metalness: cMetal + 0.16 });
      const creamMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, color: "#fffbeb", roughness: 0.30, metalness: 0.06 });
      const rubberMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, color: "#1e293b", roughness: 0.78, metalness: 0.08 });
      const darkMetalMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, color: "#334155", roughness: 0.36, metalness: 0.62 });
      const chromeMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, color: "#f1f5f9", roughness: 0.14, metalness: 0.85 });
      const brakeLightMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, color: "#ef4444", emissive: "#dc2626", emissiveIntensity: 0.85, roughness: 0.2 });

      // 1) ★ 마리오카트급 다층 3D 레이싱 카트 섀시 (하부 플로어팬 + 레이싱 스트라이프 페어링 + 노즈콘!)
      const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.22, 3.15), rubberMat);
      floorPan.position.set(0, 0.88, 0.04);
      floorPan.castShadow = castSh;

      const hullCore = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.48, 2.75), mainMat);
      hullCore.position.set(0, 1.14, 0.06);
      hullCore.castShadow = castSh;

      // 유선형 앞 노즈 페어링 + 앞 크롬/러버 범퍼
      const noseCone = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), mainMat);
      noseCone.scale.set(0.96, 0.42, 1.05);
      noseCone.position.set(0, 1.15, 1.44);
      noseCone.castShadow = castSh;

      const frontBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 1.98, 12), creamMat);
      frontBumper.rotation.z = Math.PI * 0.5;
      frontBumper.position.set(0, 0.96, 1.92);
      const frontRubber = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.18, 0.22), rubberMat);
      frontRubber.position.set(0, 0.90, 2.02);

      // 2) 좌우 사이드 크래시 포드 + 레이싱 트림 + 러버 가드
      const sidePodL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 2.18), solidMainMat);
      sidePodL.position.set(-1.05, 1.06, 0.02); sidePodL.castShadow = castSh;
      const sidePodR = sidePodL.clone(); sidePodR.position.x = 1.05;

      const sideStripeL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 2.04), trimMat);
      sideStripeL.position.set(-1.05, 1.18, 0.02);
      const sideStripeR = sideStripeL.clone(); sideStripeR.position.x = 1.05;

      const sideGuardL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.15, 10), rubberMat);
      sideGuardL.rotation.x = Math.PI * 0.5; sideGuardL.position.set(-1.26, 0.94, 0.02);
      const sideGuardR = sideGuardL.clone(); sideGuardR.position.x = 1.26;

      // 3) 푹신한 스포츠 버킷 시트 (꼬룡이 탑승감 UP + 시야 방해 0%)
      const seatPad = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 0.24, 16), new THREE.MeshStandardMaterial({ color: "#fef08a", roughness: 0.45 }));
      seatPad.position.set(0, 1.44, -0.08);
      const seatBack = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.34, 14, 1, false, Math.PI * 0.68, Math.PI * 0.64), creamMat);
      seatBack.position.set(0, 1.56, -0.26);

      // 4) 후면 디테일 엔진 블록 + 냉각핀 + 리어 디퓨저 + 빛나는 LED 브레이크등 + 트윈 크롬 배기관!
      const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.46, 0.68), darkMetalMat);
      engineBlock.position.set(0, 1.18, -1.48); engineBlock.castShadow = castSh;
      const engineCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.54), chromeMat);
      engineCap.position.set(0, 1.44, -1.48);
      const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.34), rubberMat);
      rearDiffuser.position.set(0, 0.90, -1.66);

      const brakeGeo = new THREE.BoxGeometry(0.38, 0.16, 0.14);
      const brakeL = new THREE.Mesh(brakeGeo, brakeLightMat); brakeL.position.set(-0.68, 1.24, -1.68);
      const brakeR = new THREE.Mesh(brakeGeo, brakeLightMat); brakeR.position.set(0.68, 1.24, -1.68);

      const pipeGeo = new THREE.CylinderGeometry(0.13, 0.15, 0.78, 12);
      const boreGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10);
      const pipeL = new THREE.Mesh(pipeGeo, chromeMat);
      pipeL.rotation.x = Math.PI * 0.44; pipeL.position.set(-0.46, 1.24, -1.84);
      const boreL = new THREE.Mesh(boreGeo, rubberMat);
      boreL.rotation.x = Math.PI * 0.44; boreL.position.set(-0.46, 1.31, -2.21);
      const pipeR = pipeL.clone(); pipeR.position.x = 0.46;
      const boreR = boreL.clone(); boreR.position.x = 0.46;

      // 5) 좌우 메탈릭 트윈 위시본 서스펜션 암 (그린 바퀴/다리와 카트를 단단하게 연결!)
      const suspGeo = new THREE.CylinderGeometry(0.07, 0.07, trackHalf * 2 + 0.15, 8);
      const suspFront = new THREE.Mesh(suspGeo, darkMetalMat);
      suspFront.rotation.z = Math.PI * 0.5; suspFront.position.set(0, 1.02, 0.36);
      const suspRear = suspFront.clone(); suspRear.position.z = -0.36;

      chassisGroup.add(
        floorPan, hullCore, noseCone, frontBumper, frontRubber,
        sidePodL, sidePodR, sideStripeL, sideStripeR, sideGuardL, sideGuardR,
        seatPad, seatBack, engineBlock, engineCap, rearDiffuser,
        brakeL, brakeR, pipeL, pipeR, boreL, boreR, suspFront, suspRear
      );

      // 앞범퍼 동글 LED 헤드라이트 + 크롬 베젤
      if (fin.headlightsEnabled !== false) {
        const hlMat = new THREE.MeshStandardMaterial({ ...opaqueOpts, color: "#fef9c3", emissive: "#fde047", emissiveIntensity: 0.85, roughness: 0.12 });
        const hlGeo = new THREE.SphereGeometry(0.21, 10, 8);
        const bezelGeo = new THREE.TorusGeometry(0.22, 0.045, 8, 14);
        const hlL = new THREE.Mesh(hlGeo, hlMat); hlL.position.set(-0.58, 1.22, 1.78);
        const bzL = new THREE.Mesh(bezelGeo, chromeMat); bzL.position.set(-0.58, 1.22, 1.84);
        const hlR = hlL.clone(); hlR.position.x = 0.58;
        const bzR = bzL.clone(); bzR.position.x = 0.58;
        chassisGroup.add(hlL, hlR, bzL, bzR);
      }

      // 6) 멀티피스 레이싱 리어 스포일러 + 엔드플레이트 (낮게 배치해 꼬룡이·전방 시야 방해 0%!)
      if (fin.spoilerEnabled !== false) {
        const stGeo = new THREE.BoxGeometry(0.10, 0.46, 0.24);
        const stL = new THREE.Mesh(stGeo, darkMetalMat); stL.position.set(-0.60, 1.48, -1.52); stL.rotation.x = -0.25;
        const stR = stL.clone(); stR.position.x = 0.60;
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.11, 0.44), trimMat);
        wing.position.set(0, 1.66, -1.64);
        wing.rotation.x = 0.14;
        const endGeo = new THREE.BoxGeometry(0.08, 0.34, 0.52);
        const endL = new THREE.Mesh(endGeo, solidMainMat); endL.position.set(-0.96, 1.68, -1.64);
        const endR = endL.clone(); endR.position.x = 0.96;
        chassisGroup.add(stL, stR, wing, endL, endR);
      }

      // 7) 레이싱 스티어링 휠 + 빛나는 계기판 대시보드
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.26, 0.36), darkMetalMat);
      dash.position.set(0, 1.48, 1.02);
      const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.16), new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: false, opacity: 1.0 }));
      dashScreen.position.set(0, 1.52, 0.83);
      dashScreen.rotation.y = Math.PI;
      chassisGroup.add(dash, dashScreen);

      const handlePivot = new THREE.Group();
      handlePivot.position.set(0, 1.56, 0.92);
      if (vCfg.handlebarsEnabled !== false) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.62, 10), chromeMat);
        stem.position.set(0, 0.20, -0.06);
        stem.rotation.x = -0.46;
        const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.068, 10, 18), rubberMat);
        wheelRim.position.set(0, 0.48, -0.24);
        wheelRim.rotation.x = 0.42;
        const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), trimMat);
        wheelHub.position.set(0, 0.48, -0.24);
        wheelHub.rotation.x = Math.PI * 0.5 + 0.42;
        handlePivot.add(stem, wheelRim, wheelHub);
      }
      chassisGroup.add(handlePivot);

      const shapeColor = (racer.shapeCfg && racer.shapeCfg.color) || racer.racerCfg.strokeColor || "#0ea5e9";
      const axleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, trackHalf * 2 + 0.12, 10), chromeMat);
      axleBar.rotation.z = Math.PI * 0.5;
      axleBar.position.set(0, 1.08, 0);
      chassisGroup.add(axleBar);

      const wheelGroupL = buildDrawnPartMesh(racer.normalizedStrokes, shapeColor, partScale, castSh, fin);
      wheelGroupL.position.set(-trackHalf, 1.08, 0);
      const wheelGroupR = buildDrawnPartMesh(racer.normalizedStrokes, shapeColor, partScale, castSh, fin);
      wheelGroupR.position.set(trackHalf, 1.08, 0);
      chassisGroup.add(wheelGroupL, wheelGroupR);

      // ★ 바퀴 실제 외경에 맞춰 차축·차체를 도로(groundY) 위로 정확히 접지!
      const suspCfg = vCfg.suspension || {};
      const groundY = typeof suspCfg.groundY === "number" ? suspCfg.groundY : 0.04;
      const wheelRadius = Math.max(0.95, wheelGroupL.userData.wheelRadius || (partScale + 0.20));
      const axleY = Math.max(1.08, wheelRadius + groundY);
      const liftDelta = axleY - 1.08;
      chassisGroup.position.y = liftDelta;

      const flameMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.62, 2.5, 10),
        new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.92 })
      );
      flameMesh.rotation.x = -Math.PI * 0.5;
      flameMesh.position.set(0, 1.22, -2.85);
      flameMesh.visible = false;
      chassisGroup.add(flameMesh);

      // ★ [수정 2] 100% 불투명 꼬룡이 라이더 그룹 (transparent:false, opacity:1, depthWrite/depthTest:true — 뒤 배경 비침 0%!)
      const driverGroup = new THREE.Group();
      root.add(driverGroup);

      const viewMode = vCfg.riderViewMode || "forward_driver";
      const drvTex = (viewMode === "forward_driver" || viewMode === "back")
        ? (this.textures[`back_${racer.id}`] || this.textures[`front_${racer.id}`])
        : (this.textures[`front_${racer.id}`] || this.textures[`back_${racer.id}`]);
      const drvScale = Number(vCfg.driverScale) || 2.92;
      const outScale = Number(vCfg.driverOutlineScale) || 1.04;

      const drvOutMat = new THREE.SpriteMaterial({
        map: drvTex || null,
        color: "#0f172a",
        transparent: false,
        opacity: 1.0,
        alphaTest: 0.45,
        depthWrite: true,
        depthTest: true,
        toneMapped: false,
      });
      const drvOutlineSprite = new THREE.Sprite(drvOutMat);
      drvOutlineSprite.center.set(0.5, 0.14);
      drvOutlineSprite.scale.set(drvScale * outScale, drvScale * 1.05 * outScale, 1);
      drvOutlineSprite.position.set(0, -drvScale * (outScale - 1) * 0.34, 0.14);
      drvOutlineSprite.visible = vCfg.driverOutlineEnabled === true;
      driverGroup.add(drvOutlineSprite);

      const drvMat = new THREE.SpriteMaterial({
        map: drvTex || null,
        transparent: false,
        opacity: 1.0,
        alphaTest: 0.45,
        depthWrite: true,
        depthTest: true,
        toneMapped: false,
      });
      const drvSprite = new THREE.Sprite(drvMat);
      drvSprite.center.set(0.5, 0.14);
      drvSprite.scale.set(drvScale, drvScale * 1.05, 1);
      driverGroup.add(drvSprite);

      // ★ 3D 시그니처 뒷모습 포인트 액세서리 (앞을 보고 달릴 때도 꼬룡이 4형제 개성이 확 살아남!)
      const sigBackGroup = new THREE.Group();
      sigBackGroup.position.set(0, 0, -0.34);
      let scarfMesh = null;
      if (racer.id === "kkoryong") {
        // 꼬룡이: 등 위 황금 3D 등돌기 3개 (등선 중앙에 자연스럽게 밀착!)
        const spkMat = new THREE.MeshStandardMaterial({ color: "#facc15", emissive: "#eab308", emissiveIntensity: 0.20, roughness: 0.28 });
        const spkGeo = new THREE.ConeGeometry(0.15, 0.36, 8);
        for (let k = 0; k < 3; k += 1) {
          const spk = new THREE.Mesh(spkGeo, spkMat);
          spk.position.set(0, 0.72 + k * 0.30, -0.02);
          spk.rotation.x = -0.78;
          sigBackGroup.add(spk);
        }
        // 목 뒤 아기자기한 빨간/주황 레이싱 반다나 매듭!
        const scMat = new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.40 });
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), scMat);
        knot.position.set(0, 1.44, -0.04);
        scarfMesh = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.52, 6), scMat);
        scarfMesh.rotation.x = -Math.PI * 0.42;
        scarfMesh.position.set(0.06, 1.38, -0.26);
        sigBackGroup.add(knot, scarfMesh);
      } else if (racer.id === "gwiryeong") {
        // 귀룡이: 핑크 & 골드 반짝이 3D 리본!
        const bowMat = new THREE.MeshStandardMaterial({ color: "#f472b6", emissive: "#ec4899", emissiveIntensity: 0.25, roughness: 0.25 });
        const bL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 8), bowMat);
        bL.rotation.z = -Math.PI * 0.48; bL.position.set(-0.24, 2.02, 0);
        const bR = bL.clone(); bR.rotation.z = Math.PI * 0.48; bR.position.x = 0.24;
        const bC = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.25, metalness: 0.45 }));
        bC.position.set(0, 2.02, -0.04);
        sigBackGroup.add(bL, bR, bC);
      } else if (racer.id === "naryong") {
        // 나룡이: 폭신한 수면모자 황금 방울(폼폼)!
        const pom = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 8),
          new THREE.MeshStandardMaterial({ color: "#fef08a", emissive: "#facc15", emissiveIntensity: 0.25, roughness: 0.65 })
        );
        pom.position.set(0.32, 2.08, -0.08);
        sigBackGroup.add(pom);
      } else if (racer.id === "ttungryong") {
        // 뚱룡이: 먹보 시그니처 3D 핑크 도넛 배낭!
        const donut = new THREE.Mesh(
          new THREE.TorusGeometry(0.30, 0.13, 10, 16),
          new THREE.MeshStandardMaterial({ color: "#f472b6", roughness: 0.36 })
        );
        donut.position.set(0, 1.02, -0.08);
        const frost = new THREE.Mesh(
          new THREE.TorusGeometry(0.30, 0.055, 8, 14),
          new THREE.MeshStandardMaterial({ color: "#fef08a", roughness: 0.32 })
        );
        frost.position.set(0, 1.02, -0.17);
        sigBackGroup.add(donut, frost);
      }
      sigBackGroup.visible = vCfg.signatureBackParts !== false && (viewMode === "forward_driver" || viewMode === "back");
      driverGroup.add(sigBackGroup);

      // 💫 3D 뱅글뱅글 황금 어지러움 별 3개 (과장된 가독성!)
      const dizzyGroup = new THREE.Group();
      dizzyGroup.position.set(0, drvScale * 1.02, 0);
      dizzyGroup.visible = false;
      for (let s = 0; s < 3; s += 1) {
        const a = (Math.PI * 2 * s) / 3;
        const stSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.starTex, transparent: true, depthWrite: false }));
        stSp.scale.set(0.95, 0.95, 1);
        stSp.position.set(Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25);
        stSp.renderOrder = 12;
        dizzyGroup.add(stSp);
      }
      driverGroup.add(dizzyGroup);

      // 💦 당황 땀방울 2개
      const panicGroup = new THREE.Group();
      panicGroup.position.set(0, drvScale * 0.74, 0);
      panicGroup.visible = false;
      const swL = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sweatTex, transparent: true, depthWrite: false }));
      swL.scale.set(0.70, 0.70, 1); swL.position.set(-1.25, 0.15, 0); swL.renderOrder = 12;
      const swR = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sweatTex, transparent: true, depthWrite: false }));
      swR.scale.set(0.70, 0.70, 1); swR.position.set(1.25, 0.25, 0); swR.renderOrder = 12;
      panicGroup.add(swL, swR);
      driverGroup.add(panicGroup);

      const shieldMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.75, 16, 12),
        new THREE.MeshStandardMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.32, roughness: 0.12, metalness: 0.2, depthWrite: false })
      );
      shieldMesh.position.set(0, 2.15, 0);
      shieldMesh.renderOrder = 11;
      shieldMesh.visible = false;
      bodyGroup.add(shieldMesh);

      // 🌊 [V13] 호수 수영 물결 링 2중 파문 (물속에 빠졌을 때만 찰랑찰랑 퍼짐!)
      const waterRippleGroup = new THREE.Group();
      waterRippleGroup.position.set(0, 0.05, 0);
      waterRippleGroup.visible = false;
      const ripMatA = new THREE.MeshBasicMaterial({ color: "#e0f2fe", transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
      const ripMatB = new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false });
      const ripA = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.25, 24), ripMatA);
      ripA.rotation.x = -Math.PI * 0.5;
      const ripB = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.75, 24), ripMatB);
      ripB.rotation.x = -Math.PI * 0.5;
      waterRippleGroup.add(ripA, ripB);
      root.add(waterRippleGroup);

      this.scene.add(root);
      rig = {
        root,
        bodyGroup,
        chassisGroup,
        wheelRadius,
        liftDelta,
        trackHalf,
        handlePivot,
        wheelGroupL,
        wheelGroupR,
        driverGroup,
        drvSprite,
        drvOutlineSprite,
        drvMat,
        drvOutMat,
        sigBackGroup,
        scarfMesh,
        brakeLightMat,
        dizzyGroup,
        panicGroup,
        shieldMesh,
        flameMesh,
        waterRippleGroup,
        ripA,
        ripB,
        drawSignature: racer.drawSignature,
      };
      this.racerRigs.set(racer.id, rig);
      return rig;
    }

    // ★ 실제 3D 바퀴 정점의 월드 최저 Y 계산 (Box3 AABB의 회전 시 √2 팽창으로 원형 바퀴가 4박자 퉁퉁 튀던 버그 100% 해결!)
    _getWheelActualMinY(wheelGroup) {
      const pts = wheelGroup && wheelGroup.userData && wheelGroup.userData.hullPoints;
      if (!pts || !pts.length) {
        return this._tmpBox.setFromObject(wheelGroup).min.y;
      }
      const e = wheelGroup.matrixWorld.elements;
      const m1 = e[1], m5 = e[5], m9 = e[9], m13 = e[13];
      const worldScaleY = Math.hypot(m1, m5, m9) || 1.0;
      const tubePad = (wheelGroup.userData.hullTubeR || 0.20) * worldScaleY;
      let minY = Infinity;
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const wy = m1 * p.x + m5 * p.y + m9 * p.z + m13 - tubePad;
        if (wy < minY) minY = wy;
      }
      return minY;
    }

    render(engine, dtSec) {
      if (!this.ready) return;
      const now = performance.now() * 0.001;
      const vCfg = this.cfg.vehicle || {};
      const cCfg = this.cfg.comedy || {};
      const gCfg = this.cfg.graphics || {};
      const exag = Math.max(0.6, Number(cCfg.ragdollExaggeration) || 1.45);

      if (this.waterTex) {
        this.waterTex.offset.x = (now * 0.015) % 1;
        this.waterTex.offset.y = (now * 0.010) % 1;
      }

      // 하늘 구름 천천히 이동 + 호수 백조·분수 생동감!
      if (gCfg.animatedClouds !== false) {
        for (const cg of this.cloudGroups) {
          const ud = cg.userData;
          ud.angle += ud.speed * dtSec;
          cg.position.x = Math.cos(ud.angle) * ud.radius;
          cg.position.z = Math.sin(ud.angle) * ud.radius;
        }
      }
      for (const boat of this.swanBoats) {
        boat.position.y = boat.userData.baseY + Math.sin(now * 2.2 + boat.userData.phase) * 0.14;
        boat.rotation.z = Math.sin(now * 1.7 + boat.userData.phase) * 0.06;
      }
      for (const bl of this.balloons) {
        bl.position.y = bl.userData.baseY + Math.sin(now * 0.9 + bl.userData.phase) * 2.4;
        bl.rotation.y = now * 0.15 + bl.userData.phase;
      }
      for (const sp of this.fountainSprays) {
        const s = 0.92 + Math.sin(now * 5.2) * 0.14;
        sp.scale.set(s, 0.85 + Math.sin(now * 6.5) * 0.22, s);
      }

      // 먼지 바운스 파티클 업데이트
      for (const p of this.dustPool) {
        if (p.life <= 0) continue;
        p.life -= dtSec;
        if (p.life <= 0) {
          p.mesh.visible = false;
        } else {
          p.mesh.position.x += p.vx * dtSec;
          p.mesh.position.y += p.vy * dtSec;
          p.mesh.position.z += p.vz * dtSec;
          p.vy -= 9.5 * dtSec;
          const r = p.life / Math.max(0.05, p.maxLife);
          p.mat.opacity = r * 0.82;
          p.mesh.scale.setScalar(0.55 + (1 - r) * 0.95);
        }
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
      const seatY = Number(vCfg.seatOffsetY) || 1.46;
      const seatZ = Number(vCfg.seatOffsetZ) || -0.02;
      const suspCfg = vCfg.suspension || {};
      const bounceScale = typeof suspCfg.bounceScale === "number" ? suspCfg.bounceScale : 0.72;
      const maxBounceH = typeof suspCfg.maxBounceHeight === "number" ? suspCfg.maxBounceHeight : 1.15;
      const maxRollRad = ((typeof suspCfg.maxRollDeg === "number" ? suspCfg.maxRollDeg : 24) * Math.PI) / 180;
      const maxPitchRad = ((typeof suspCfg.maxPitchDeg === "number" ? suspCfg.maxPitchDeg : 10) * Math.PI) / 180;
      const drvS = Number(vCfg.driverScale) || 2.92;
      const oS = Number(vCfg.driverOutlineScale) || 1.04;
      const riderViewMode = vCfg.riderViewMode || "forward_driver";
      const wantSigParts = vCfg.signatureBackParts !== false;

      for (const r of engine.racers) {
        const rig = this.ensureRacerRig(r);
        rig.root.position.set(r.x, 0, r.z);
        rig.root.rotation.y = r.yaw + r.visualSlipYaw;

        if (rig.handlePivot) {
          rig.handlePivot.rotation.y = r.steerValue * 0.50;
        }

        // 탈것 기울임 / 과장된 뒤집힘 / 2단계 "벌떡!" 복귀
        if (r.fallState === "falling") {
          const p = 1 - Math.max(0, r.fallTimer / Math.max(0.1, r.fallMax));
          const tipAngle = Math.min(1.55, 1.18 * (0.75 + exag * 0.22));
          rig.bodyGroup.rotation.z = Math.sin(Math.min(1, p * 1.15) * Math.PI) * (r.fallDir || 1) * tipAngle;
          rig.bodyGroup.rotation.x = Math.sin(p * Math.PI * 3) * 0.20;
          rig.bodyGroup.rotation.y = 0;
        } else if (r.fallState === "climbing") {
          const p = 1 - Math.max(0, r.climbTimer / Math.max(0.1, r.climbMax));
          // 초반엔 기울어져 있다가 "벌떡!" 크게 튕기며 바로 섬!
          const righting = p < 0.38 ? 1.0 : Math.max(0, 1 - (p - 0.38) / 0.62);
          rig.bodyGroup.rotation.z = righting * (r.fallDir || 1) * 0.45 + Math.sin(p * Math.PI * 4) * 0.08 * (1 - p);
          rig.bodyGroup.rotation.x = 0;
          rig.bodyGroup.rotation.y = 0;
        } else if (r.spinTimer > 0) {
          rig.bodyGroup.rotation.y = r.spinTimer * 12.0;
          rig.bodyGroup.rotation.z = Math.sin(now * 20) * 0.28;
          rig.bodyGroup.rotation.x = 0;
        } else {
          rig.bodyGroup.rotation.y = 0;
          rig.bodyGroup.rotation.z = Math.max(-maxRollRad, Math.min(maxRollRad, r.wobbleRoll));
          rig.bodyGroup.rotation.x = Math.max(-maxPitchRad, Math.min(maxPitchRad, r.wobblePitch));
        }

        // ★ 모양별 3D 바퀴/발·다리/스프링/네모/세모 구동 + 지면 뚫림 방지 스트레치 추적!
        const style = (r.shapeCfg && r.shapeCfg.spinStyle) || "roll";
        let wheelStretchY = 1.0;
        rig.wheelGroupL.position.y = 1.08;
        rig.wheelGroupR.position.y = 1.08;
        rig.wheelGroupL.rotation.z = 0;
        rig.wheelGroupR.rotation.z = 0;
        if (style === "stride") {
          // 🦵 발·다리 / 🕷️ 6발: 양쪽 다리가 번갈아 성큼성큼 걷고 발을 번갈아 들며 뒤뚱뒤뚱!
          const stepS = Math.sin(r.wobblePhase);
          const swingAmp = 0.92;
          rig.wheelGroupL.rotation.x = stepS * swingAmp;
          rig.wheelGroupR.rotation.x = -stepS * swingAmp;
          rig.wheelGroupL.rotation.z = stepS * 0.14;
          rig.wheelGroupR.rotation.z = stepS * 0.14;
          rig.wheelGroupL.position.y = 1.08 + Math.max(0, stepS) * 0.36;
          rig.wheelGroupR.position.y = 1.08 + Math.max(0, -stepS) * 0.36;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        } else if (style === "bounce") {
          // 🌀 스프링: 착지 시 푹 찌그러지고 점프 시 쭈욱 늘어나는 카툰 코일 탄성!
          const stretch = Math.max(0.72, Math.min(1.30, r.chassisSquash || (1 + Math.sin(r.wobblePhase * 2) * 0.24 * bounceScale)));
          const squash = 1 / Math.sqrt(Math.max(0.68, stretch));
          wheelStretchY = Math.max(1.0, stretch);
          rig.wheelGroupL.rotation.x = Math.sin(r.wobblePhase) * 0.32;
          rig.wheelGroupR.rotation.x = -Math.sin(r.wobblePhase) * 0.32;
          rig.wheelGroupL.scale.set(squash, stretch, squash);
          rig.wheelGroupR.scale.set(squash, stretch, squash);
        } else if (style === "square_clunk") {
          // 🔲 네모: 4박자 모서리 덜컹덜컹 각진 회전!
          const stepped = r.wheelSpin + Math.sin(r.wheelSpin * 4.0) * 0.22;
          rig.wheelGroupL.rotation.x = stepped;
          rig.wheelGroupR.rotation.x = stepped;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        } else if (style === "triangle_clunk") {
          // △ 세모: 3박자 불규칙 덜컹 회전 + 미세 비대칭 기울기!
          const stepped = r.wheelSpin + Math.sin(r.wheelSpin * 3.0) * 0.34;
          rig.wheelGroupL.rotation.x = stepped;
          rig.wheelGroupR.rotation.x = stepped + 0.35;
          rig.wheelGroupL.rotation.z = Math.sin(r.wheelSpin * 3.0) * 0.12;
          rig.wheelGroupR.rotation.z = -Math.sin(r.wheelSpin * 3.0) * 0.12;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        } else if (style === "chaos") {
          rig.wheelGroupL.rotation.x = r.wheelSpin * 1.18;
          rig.wheelGroupR.rotation.x = r.wheelSpin * 0.80 + 1.3;
          rig.wheelGroupL.rotation.z = Math.sin(r.wobblePhase * 1.4) * 0.22;
          rig.wheelGroupR.rotation.z = -Math.sin(r.wobblePhase * 1.4) * 0.22;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        } else {
          // 🛞 동그라미: 비단처럼 매끄러운 정속 회전!
          rig.wheelGroupL.rotation.x = r.wheelSpin;
          rig.wheelGroupR.rotation.x = r.wheelSpin;
          rig.wheelGroupL.scale.set(1, 1, 1);
          rig.wheelGroupR.scale.set(1, 1, 1);
        }

        // 모양별 차체 좌우 뒤뚱 횡이동(waddleSwayX) + 탄성 스쿼시&스트레치(chassisSquash) + 차 바꿔타기 팝 연출!
        const swayX = r.fallState === "riding" ? (r.waddleSwayX || 0) : 0;
        let bodySqY = r.fallState === "riding" ? Math.max(0.78, Math.min(1.24, r.chassisSquash || 1.0)) : 1.0;
        let bodySqXZ = 1 / Math.sqrt(Math.max(0.75, bodySqY));
        if (r.swapFxTimer > 0) {
          const pop = 1 + Math.sin(r.swapFxTimer * 18.0) * 0.10 * Math.min(1, r.swapFxTimer);
          bodySqY *= pop;
          bodySqXZ *= pop;
        }
        rig.bodyGroup.position.x = swayX;
        rig.bodyGroup.scale.set(bodySqXZ, bodySqY, bodySqXZ);

        // ★ [수정 1 + V11 + V13] 육지에서는 정점 기반 정밀 접지 클램프(0% 관통, 동그라미 무진동!), 호수에서는 물속 반잠수 출렁출렁!
        let bodyY = 0;
        if (r.inWater) {
          const lakeCfg = (this.cfg.driving && this.cfg.driving.lakeSwim) || {};
          const sinkY = typeof lakeCfg.waterSinkY === "number" ? lakeCfg.waterSinkY : -0.72;
          bodyY = sinkY + Math.sin(now * 5.6 + r.wobblePhase) * 0.14;
          rig.bodyGroup.position.y = bodyY;
          rig.bodyGroup.rotation.z = Math.sin(now * 6.5) * 0.22;
          rig.bodyGroup.rotation.x = Math.cos(now * 5.2) * 0.12;
        } else {
          const rx = rig.bodyGroup.rotation.x;
          const ry = rig.bodyGroup.rotation.y;
          const rz = rig.bodyGroup.rotation.z;
          const axleH = 1.08 + (rig.liftDelta || 0);
          const th = rig.trackHalf || 1.54;
          const wRad = (rig.wheelRadius || 1.46) * wheelStretchY * Math.max(1.0, bodySqY);
          const gY = typeof suspCfg.groundY === "number" ? suspCfg.groundY : 0.04;
          const y1 = axleH * Math.cos(rx);
          const z1 = axleH * Math.sin(rx);
          const x2L = -th * Math.cos(ry) + z1 * Math.sin(ry);
          const x2R = th * Math.cos(ry) + z1 * Math.sin(ry);
          const y3L = x2L * Math.sin(rz) + y1 * Math.cos(rz);
          const y3R = x2R * Math.sin(rz) + y1 * Math.cos(rz);
          const minClearanceY = Math.max(0, gY - (Math.min(y3L, y3R) - wRad));
          const isSmoothWheel = r.shapeCfg && r.shapeCfg.bouncePattern === "smooth";
          const clampedHopY = isSmoothWheel && r.fallState === "riding"
            ? Math.min(maxBounceH, Math.max(0, r.driftHopY * bounceScale))
            : Math.min(maxBounceH, Math.max(0, (r.hopY + r.driftHopY) * bounceScale));
          bodyY = Math.max(minClearanceY, clampedHopY);
          rig.bodyGroup.position.y = bodyY;
          rig.root.updateMatrixWorld(true);
          const minWL = this._getWheelActualMinY(rig.wheelGroupL);
          const minWR = this._getWheelActualMinY(rig.wheelGroupR);
          const actualMinY = Math.min(minWL, minWR);
          if (actualMinY < gY) {
            const rootScale = rig.root.scale.y || 1.0;
            bodyY += (gY - actualMinY) / rootScale;
            rig.bodyGroup.position.y = bodyY;
          }
        }
        if (rig.waterRippleGroup) {
          rig.waterRippleGroup.visible = !!r.inWater;
          if (r.inWater) {
            const pA = (now * 1.45) % 1.0;
            const pB = (now * 1.45 + 0.5) % 1.0;
            rig.ripA.scale.setScalar(0.75 + pA * 0.85);
            rig.ripA.material.opacity = (1 - pA) * 0.82;
            rig.ripB.scale.setScalar(0.75 + pB * 0.85);
            rig.ripB.material.opacity = (1 - pB) * 0.72;
          }
        }
        const hopY = bodyY + (rig.liftDelta || 0);

        // ★ 꼬룡이 라이더 스프라이트 선택 (기본 forward_driver: 앞 도로를 보고 운전! 코너 시 좌/우 측면 전환 + 넘어질 때만 정면 코믹 표정!)
        const frontTex = this.textures[`front_${r.id}`] || this.textures[`back_${r.id}`];
        const backTex = this.textures[`back_${r.id}`] || frontTex;
        const sideLTex = this.textures[`side_l_${r.id}`] || backTex;
        const sideRTex = this.textures[`side_r_${r.id}`] || backTex;
        let desiredTex = backTex;
        let showingBack = false;
        if (r.fallState === "falling") {
          desiredTex = frontTex;
          showingBack = false;
        } else if (riderViewMode === "forward_driver" || riderViewMode === "back") {
          if (riderViewMode === "forward_driver" && r.steerValue > 0.35 && sideLTex && sideLTex.image) {
            desiredTex = sideLTex;
            showingBack = false;
          } else if (riderViewMode === "forward_driver" && r.steerValue < -0.35 && sideRTex && sideRTex.image) {
            desiredTex = sideRTex;
            showingBack = false;
          } else {
            desiredTex = backTex;
            showingBack = r.fallState === "riding";
          }
        } else if (r.steerValue > 0.45 && sideLTex && sideLTex.image) {
          desiredTex = sideLTex;
          showingBack = false;
        } else if (r.steerValue < -0.45 && sideRTex && sideRTex.image) {
          desiredTex = sideRTex;
          showingBack = false;
        } else {
          desiredTex = frontTex;
          showingBack = false;
        }
        if (desiredTex && rig.drvMat.map !== desiredTex) {
          rig.drvMat.map = desiredTex; rig.drvMat.needsUpdate = true;
          rig.drvOutMat.map = desiredTex; rig.drvOutMat.needsUpdate = true;
        }
        if (rig.sigBackGroup) {
          rig.sigBackGroup.visible = wantSigParts && showingBack;
          if (rig.scarfMesh && rig.sigBackGroup.visible) {
            const spdRatio = Math.min(1.5, r.speed / 28);
            rig.scarfMesh.rotation.y = Math.sin(now * (10 + spdRatio * 8)) * 0.24 - r.steerValue * 0.30;
            rig.scarfMesh.rotation.x = 0.08 + Math.cos(now * 14) * 0.08 * spdRatio;
          }
        }
        if (rig.brakeLightMat) {
          const flaring = r.drifting || r.boostTimer > 0 || r.isOffroad;
          rig.brakeLightMat.emissiveIntensity = flaring ? 1.85 : 0.72;
        }

        if (r.fallState === "falling") {
          rig.driverGroup.position.set(r.ragOffX, Math.max(0.25, r.ragOffY), r.ragOffZ);
          rig.drvMat.rotation = r.ragRotZ;
          rig.drvOutMat.rotation = r.ragRotZ;
          // 바닥 바운스 시 과장된 카툰 찌그러짐 & 공중 늘어나기!
          const nearGround = r.ragOffY < 0.72;
          const sq = nearGround ? (1.16 + 0.12 * exag) : Math.max(0.84, 1.0 - 0.08 * exag);
          rig.drvSprite.scale.set(drvS * sq, (drvS * 1.06) / sq, 1);
          rig.drvOutlineSprite.scale.set(drvS * sq * oS, ((drvS * 1.06) / sq) * oS, 1);
        } else if (r.fallState === "climbing") {
          const p = 1 - Math.max(0, r.climbTimer / Math.max(0.1, r.climbMax));
          let cx, cy, cz, rot, sx = 1, sy = 1;
          if (p < 0.36) {
            // 1단계 ("영차!"): 바닥에서 꼬룡이가 기우뚱 몸을 일으키며 준비!
            const sub = p / 0.36;
            cx = r.climbStartX * (1 - sub * 0.25);
            cy = r.climbStartY + Math.sin(sub * Math.PI) * 0.45;
            cz = r.climbStartZ * (1 - sub * 0.25);
            rot = Math.sin(sub * Math.PI * 3) * 0.42;
            sx = 1 + Math.sin(sub * Math.PI) * 0.18;
            sy = 1 / sx;
          } else {
            // 2단계 ("벌떡! 뿅!"): 과장된 높은 포물선으로 점프해 안장에 착! 착지!
            const sub = (p - 0.36) / 0.64;
            const ease = 1 - Math.pow(1 - sub, 2);
            const hopArc = Math.sin(sub * Math.PI) * (2.25 * (0.78 + exag * 0.22));
            cx = (r.climbStartX * 0.75) * (1 - ease) + seatX * ease;
            cy = r.climbStartY * (1 - ease) + (seatY + hopY) * ease + hopArc;
            cz = (r.climbStartZ * 0.75) * (1 - ease) + seatZ * ease;
            rot = Math.sin(sub * Math.PI * 2) * 0.24 * (1 - sub);
            const stretch = 1 + Math.sin(sub * Math.PI) * 0.22;
            sy = stretch;
            sx = 1 / Math.sqrt(stretch);
          }
          rig.driverGroup.position.set(cx, cy, cz);
          rig.drvMat.rotation = rot;
          rig.drvOutMat.rotation = rot;
          rig.drvSprite.scale.set(drvS * sx, drvS * 1.06 * sy, 1);
          rig.drvOutlineSprite.scale.set(drvS * sx * oS, drvS * 1.06 * sy * oS, 1);
        } else if (r.inWater) {
          // 🏊 어푸어푸 수영 모션! 꼬룡이가 물 위로 얼굴·어깨를 내밀고 좌우로 신나게 헤엄침!
          const swimStroke = Math.sin(now * 10.0);
          const swimBob = Math.abs(Math.cos(now * 5.0)) * 0.24;
          rig.driverGroup.position.set(seatX + swimStroke * 0.28, 0.72 + swimBob, seatZ + 0.15);
          rig.drvMat.rotation = swimStroke * 0.30;
          rig.drvOutMat.rotation = swimStroke * 0.30;
          const sx = 1 + Math.abs(swimStroke) * 0.08;
          const sy = 1 / Math.sqrt(sx);
          rig.drvSprite.scale.set(drvS * sx, drvS * 1.02 * sy, 1);
          rig.drvOutlineSprite.scale.set(drvS * sx * oS, drvS * 1.02 * sy * oS, 1);
        } else {
          const isSmoothWheel = r.shapeCfg && r.shapeCfg.bouncePattern === "smooth";
          const bobY = isSmoothWheel ? 0.0 : Math.abs(Math.sin(r.wobblePhase)) * 0.14;
          const leanX = Math.sin(r.wobbleRoll) * 0.52 + swayX;
          rig.driverGroup.position.set(seatX + leanX, seatY + hopY + bobY, seatZ);
          const maxLeanRad = ((Number(vCfg.maxLeanDeg) || 26) * Math.PI) / 180;
          const leanRot = vCfg.leanEnabled !== false
            ? Math.max(-maxLeanRad, Math.min(maxLeanRad, -r.wobbleRoll * 0.95 - r.steerValue * 0.24))
            : 0;
          const panicJitter = r.panicTimer > 0 ? Math.sin(now * 36) * 0.14 : 0;
          rig.drvMat.rotation = leanRot + panicJitter;
          rig.drvOutMat.rotation = leanRot + panicJitter;
          // 재탑승 착지 쿠션 + 스프링 점프 탄성 스쿼시&스트레치!
          let sx = 1 / Math.sqrt(Math.max(0.75, bodySqY));
          let sy = bodySqY;
          if (r.landSquashTimer > 0) {
            const lpBounce = Math.sin((r.landSquashTimer / 0.32) * Math.PI * 2) * 0.22 * (r.landSquashTimer / 0.32);
            sx *= (1 + lpBounce);
            sy *= (1 - lpBounce * 0.85);
          }
          rig.drvSprite.scale.set(drvS * sx, drvS * 1.06 * sy, 1);
          rig.drvOutlineSprite.scale.set(drvS * sx * oS, drvS * 1.06 * sy * oS, 1);
        }

        // 💫 뱅글뱅글 3D 황금 별 (과장된 스케일 + 선명한 회전!)
        const showDizzy = cCfg.enabled !== false && cCfg.dizzyStarsEnabled !== false && (r.dizzyTimer > 0 || r.fallState === "falling" || r.fallState === "climbing" || r.spinTimer > 0);
        rig.dizzyGroup.visible = showDizzy;
        if (showDizzy) {
          rig.dizzyGroup.rotation.y = now * 5.2;
          const starScale = (r.fallState === "falling" ? 1.25 : 1.0) * (0.8 + exag * 0.18);
          rig.dizzyGroup.scale.setScalar(starScale);
        }

        // 💦 당황 땀방울 ("어어어~")
        const showPanic = cCfg.enabled !== false && cCfg.panicWobbleEnabled !== false && (r.panicTimer > 0 || r.fallState === "falling");
        rig.panicGroup.visible = showPanic;
        if (showPanic) {
          rig.panicGroup.position.y = drvS * 0.74 + Math.sin(now * 22) * 0.16;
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

      // ★ 플레이어 추적 실시간 소프트 그림자 + 몰입형 체이스 카메라
      const pl = engine.player;
      if (pl) {
        if (this.shadowsActive && this.sunLight && this.sunTarget) {
          const lp = getLightingPreset(this.cfg);
          const off = lp.sunOffset || { x: 46, y: 78, z: 36 };
          // 텍셀 스냅(2u 단위)으로 그림자 떨림 방지!
          const sx = Math.round(pl.x * 0.5) * 2;
          const sz = Math.round(pl.z * 0.5) * 2;
          this.sunTarget.position.set(sx, 0, sz);
          this.sunLight.position.set(sx + off.x, off.y, sz + off.z);
        }

        const camCfg = this.cfg.camera || {};
        const boostOn = pl.boostTimer > 0 || pl.chaosSurgeTimer > 0;
        const driftOn = !!pl.drifting;
        const fallZoomBack = (pl.fallState === "falling" || pl.fallState === "climbing") ? 1.05 : 0;
        const dist = (camCfg.followDistance || 9.4)
          + (boostOn ? (camCfg.boostDistAdd || 1.30) : 0)
          + (driftOn ? (camCfg.driftDistAdd || 0.70) : 0)
          + fallZoomBack;
        const h = (camCfg.height || 5.55) + (fallZoomBack * 0.30);
        const fx = Math.sin(pl.yaw);
        const fz = Math.cos(pl.yaw);
        const tx = pl.x - fx * dist;
        const ty = h + Math.max(0, pl.hopY) * 0.16;
        const tz = pl.z - fz * dist;
        const lookDist = Number(camCfg.lookAheadDist) || 22.0;
        const pitchRad = ((Number(camCfg.pitchOffsetDeg) || 0) * Math.PI) / 180;
        const pitchY = Math.tan(pitchRad) * (dist + lookDist);
        const lx = pl.x + fx * lookDist;
        const ly = (typeof camCfg.lookHeight === "number" ? camCfg.lookHeight : 1.40) + pitchY;
        const lz = pl.z + fz * lookDist;

        if (!this.camInit) {
          this.camPos.set(tx, ty, tz);
          this.camLook.set(lx, ly, lz);
          this.camInit = true;
        } else {
          const aPos = 1 - Math.exp(-(camCfg.followSmooth || 10.5) * dtSec);
          const aLook = 1 - Math.exp(-(camCfg.lookSmooth || 13.0) * dtSec);
          this._tmpVecA.set(tx, ty, tz);
          this._tmpVecB.set(lx, ly, lz);
          this.camPos.lerp(this._tmpVecA, aPos);
          this.camLook.lerp(this._tmpVecB, aLook);
        }
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camLook);

        const targetFov = (camCfg.fov || 64)
          + (boostOn ? (camCfg.boostFovAdd || 7.0) : 0)
          + (driftOn ? (camCfg.driftFovAdd || 3.5) : 0);
        if (Math.abs(this.camera.fov - targetFov) > 0.1) {
          this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-(camCfg.fovSmooth || 7.5) * dtSec));
          this.camera.updateProjectionMatrix();
        }
      }

      // 🎭 [V14] 카메라 근처 관객만 저비용 애니메이션 + 순위별 변덕 말풍선 업데이트!
      this._updateCrowd(engine, dtSec, now);

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.DrawKartRenderer3D = DrawKartRenderer3D;
})();
