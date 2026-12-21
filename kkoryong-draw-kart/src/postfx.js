(() => {
  "use strict";

  /**
   * ✨ 꼬룡이 그림레이스 — 경량 프리미엄 후처리(Post-FX) 파이프라인
   * - 외부 CDN 의존 0% (순수 Three.js WebGLRenderTarget + ShaderMaterial)
   * - 1) Depth 기반 SSAO (Screen-Space Ambient Occlusion + Depth-aware Blur)
   * - 2) 2단계 Separable Gaussian Bloom (따뜻한 햇살·아이템박스·등불 빛번짐)
   * - 3) ACES Filmic 톤매핑 + 통일된 따뜻한 팔레트 색보정(하이라이트 온기 + 그림자 쿨톤 + 비네팅)
   * - 4) FXAA (지각 휘도 기반 안티에일리어싱)
   * - ★ 저사양 모드(lowSpecMode) 시 자동 바이패스해 모바일 고프레임 100% 보호!
   */

  const FULLSCREEN_VERT = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  // 1) Depth-based SSAO (8-tap rotated Poisson disk + distance/sky fade)
  const SSAO_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDepth;
    uniform vec2 uTexelSize;
    uniform float uNear;
    uniform float uFar;
    uniform float uRadius;
    uniform float uBias;
    uniform float uIntensity;
    uniform float uMaxDist;

    float getLinearDepth(vec2 uv) {
      float d = texture2D(tDepth, clamp(uv, vec2(0.001), vec2(0.999))).x;
      float z = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
    }

    void main() {
      float rawD = texture2D(tDepth, vUv).x;
      if (rawD >= 0.9985) {
        gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
        return;
      }
      float centerDepth = getLinearDepth(vUv);
      if (centerDepth > uMaxDist) {
        gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
        return;
      }

      // 화면 좌표 기반 저노이즈 회전각 (Interleaved Gradient Noise)
      float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
      float ca = cos(ang);
      float sa = sin(ang);
      mat2 rot = mat2(ca, -sa, sa, ca);

      // 거리에 반비례하는 스크린 반경 (근경 접촉 음영 또렷, 원경 깔끔!)
      float screenRad = clamp((uRadius * 16.0) / max(centerDepth, 2.5), 1.5, 22.0);
      vec2 stepUv = uTexelSize * screenRad;

      float occ = 0.0;
      vec2 offsets[8];
      offsets[0] = vec2( 0.35,  0.12);
      offsets[1] = vec2(-0.28,  0.42);
      offsets[2] = vec2(-0.48, -0.18);
      offsets[3] = vec2( 0.16, -0.52);
      offsets[4] = vec2( 0.78,  0.46);
      offsets[5] = vec2(-0.62,  0.74);
      offsets[6] = vec2(-0.84, -0.54);
      offsets[7] = vec2( 0.56, -0.78);

      float range = max(0.8, uRadius * 1.45);
      for (int i = 0; i < 8; i++) {
        vec2 suv = vUv + (rot * offsets[i]) * stepUv;
        float sampleDepth = getLinearDepth(suv);
        float diff = centerDepth - sampleDepth;
        float rangeCheck = smoothstep(0.0, 1.0, range / max(abs(diff), 0.001));
        if (diff > uBias && diff < range * 1.65) {
          occ += rangeCheck * smoothstep(uBias, uBias + range * 0.45, diff);
        }
      }

      occ = (occ / 8.0) * uIntensity;
      float distFade = 1.0 - smoothstep(uMaxDist * 0.55, uMaxDist, centerDepth);
      float ao = clamp(1.0 - occ * distFade, 0.36, 1.0);
      gl_FragColor = vec4(ao, ao, ao, 1.0);
    }
  `;

  // 1-B) Depth-aware 5x5 Cross Bilateral Blur for velvety clean SSAO
  const SSAO_BLUR_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tAo;
    uniform sampler2D tDepth;
    uniform vec2 uTexelSize;
    uniform float uNear;
    uniform float uFar;

    float getLin(vec2 uv) {
      float z = texture2D(tDepth, clamp(uv, vec2(0.001), vec2(0.999))).x * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
    }

    void main() {
      float cAo = texture2D(tAo, vUv).r;
      float cDepth = getLin(vUv);
      float sum = cAo * 0.32;
      float wSum = 0.32;

      vec2 dirs[8];
      dirs[0] = vec2( 1.0,  0.0);
      dirs[1] = vec2(-1.0,  0.0);
      dirs[2] = vec2( 0.0,  1.0);
      dirs[3] = vec2( 0.0, -1.0);
      dirs[4] = vec2( 1.5,  1.5);
      dirs[5] = vec2(-1.5,  1.5);
      dirs[6] = vec2( 1.5, -1.5);
      dirs[7] = vec2(-1.5, -1.5);

      for (int i = 0; i < 8; i++) {
        vec2 suv = clamp(vUv + dirs[i] * uTexelSize, vec2(0.001), vec2(0.999));
        float sDepth = getLin(suv);
        float w = exp(-abs(cDepth - sDepth) * 0.45) * (i < 4 ? 0.12 : 0.05);
        sum += texture2D(tAo, suv).r * w;
        wSum += w;
      }
      float outAo = sum / max(wSum, 0.0001);
      gl_FragColor = vec4(outAo, outAo, outAo, 1.0);
    }
  `;

  // 2-A) Bloom Bright Extract (soft knee luminance curve)
  const BLOOM_EXTRACT_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uThreshold;
    uniform float uKnee;

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float soft = clamp((luma - uThreshold + uKnee) / max(2.0 * uKnee, 0.0001), 0.0, 1.0);
      float contrib = max(luma - uThreshold, 0.0) + soft * soft * uKnee;
      float factor = contrib / max(luma, 0.0001);
      // 따뜻한 햇살 블룸 틴트 (과도한 색 뭉개짐 방지)
      vec3 bloom = col * factor * vec3(1.04, 1.01, 0.96);
      gl_FragColor = vec4(bloom, 1.0);
    }
  `;

  // 2-B) 9-Tap Separable Gaussian Blur (Horizontal / Vertical)
  const BLOOM_BLUR_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform vec2 uDirection;

    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227027;
      c += texture2D(tDiffuse, clamp(vUv + uDirection * 1.384615, vec2(0.001), vec2(0.999))).rgb * 0.316216;
      c += texture2D(tDiffuse, clamp(vUv - uDirection * 1.384615, vec2(0.001), vec2(0.999))).rgb * 0.316216;
      c += texture2D(tDiffuse, clamp(vUv + uDirection * 3.230769, vec2(0.001), vec2(0.999))).rgb * 0.070270;
      c += texture2D(tDiffuse, clamp(vUv - uDirection * 3.230769, vec2(0.001), vec2(0.999))).rgb * 0.070270;
      gl_FragColor = vec4(c, 1.0);
    }
  `;

  // 3) Final Composite: SSAO + Bloom + ACES Filmic Tone Mapping + Unified Warm Color Grading + Subtle Vignette
  const COMPOSITE_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform sampler2D tBloom;
    uniform sampler2D tAo;
    uniform float uUseAo;
    uniform float uUseBloom;
    uniform float uBloomStrength;
    uniform float uUseToneMapping;
    uniform float uExposure;
    uniform float uWarmth;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uBrightness;
    uniform float uVignette;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;

    vec3 acesFilm(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // 1) SSAO 접촉 음영 합성 (어두운 틈새에 은은한 쿨-티일 그림자 깊이 부여!)
      if (uUseAo > 0.5) {
        float ao = texture2D(tAo, vUv).r;
        vec3 aoColor = mix(uShadowTint * 0.72, vec3(1.0), ao);
        col *= aoColor;
      }

      // 2) Bloom 따뜻한 빛번짐 합성
      if (uUseBloom > 0.5 && uBloomStrength > 0.001) {
        vec3 bloom = texture2D(tBloom, vUv).rgb;
        col += bloom * uBloomStrength;
      }

      // 3) ACES Filmic 톤매핑
      col *= uExposure;
      if (uUseToneMapping > 0.5) {
        col = acesFilm(col);
      } else {
        col = clamp(col, 0.0, 1.0);
      }

      // 4) 통일된 따뜻한 팔레트 색보정 (하이라이트=따뜻한 햇살 / 그림자=은은한 쿨톤)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 warmLift = mix(vec3(1.0), uHighlightTint, smoothstep(0.32, 0.92, luma) * abs(uWarmth) * 1.4);
      vec3 coolShadow = mix(uShadowTint, vec3(1.0), smoothstep(0.0, 0.45, luma));
      col *= mix(vec3(1.0), coolShadow, 0.16);
      if (uWarmth >= 0.0) {
        col *= warmLift;
      } else {
        col *= mix(vec3(1.0), vec3(0.92, 0.97, 1.06), -uWarmth * 1.2);
      }

      // 채도 · 대비 · 밝기 조화
      float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l2), col, uSaturation);
      col = (col - 0.5) * uContrast + 0.5;
      col *= uBrightness;

      // 5) 은은한 시네마틱 비네팅 (중앙 트랙/꼬룡이 집중도 UP)
      if (uVignette > 0.001) {
        vec2 d = vUv - 0.5;
        float vig = 1.0 - dot(d, d) * uVignette * 1.45;
        col *= clamp(vig, 0.76, 1.0);
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  // 4) FXAA (Fast Approximate Anti-Aliasing — smooths thin shutters, wires, kart & road edges!)
  const FXAA_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform vec2 uTexelSize;
    uniform float uSpanMax;

    float luma(vec3 rgb) {
      return dot(rgb, vec3(0.299, 0.587, 0.114));
    }

    void main() {
      vec3 rgbNW = texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * uTexelSize).rgb;
      vec3 rgbNE = texture2D(tDiffuse, vUv + vec2( 1.0, -1.0) * uTexelSize).rgb;
      vec3 rgbSW = texture2D(tDiffuse, vUv + vec2(-1.0,  1.0) * uTexelSize).rgb;
      vec3 rgbSE = texture2D(tDiffuse, vUv + vec2( 1.0,  1.0) * uTexelSize).rgb;
      vec3 rgbM  = texture2D(tDiffuse, vUv).rgb;

      float lumaNW = luma(rgbNW);
      float lumaNE = luma(rgbNE);
      float lumaSW = luma(rgbSW);
      float lumaSE = luma(rgbSE);
      float lumaM  = luma(rgbM);

      float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
      float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));
      float lumaRange = lumaMax - lumaMin;

      if (lumaRange < max(0.0312, lumaMax * 0.125)) {
        gl_FragColor = vec4(rgbM, 1.0);
        return;
      }

      vec2 dir;
      dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));
      dir.y =  ((lumaNW + lumaSW) - (lumaNE + lumaSE));

      float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);
      float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
      dir = clamp(dir * rcpDirMin, vec2(-uSpanMax), vec2(uSpanMax)) * uTexelSize;

      vec3 rgbA = 0.5 * (
        texture2D(tDiffuse, vUv + dir * (1.0 / 3.0 - 0.5)).rgb +
        texture2D(tDiffuse, vUv + dir * (2.0 / 3.0 - 0.5)).rgb
      );
      vec3 rgbB = rgbA * 0.5 + 0.25 * (
        texture2D(tDiffuse, vUv + dir * -0.5).rgb +
        texture2D(tDiffuse, vUv + dir *  0.5).rgb
      );

      float lumaB = luma(rgbB);
      if (lumaB < lumaMin || lumaB > lumaMax) {
        gl_FragColor = vec4(rgbA, 1.0);
      } else {
        gl_FragColor = vec4(rgbB, 1.0);
      }
    }
  `;

  function makeRT(w, h, opts = {}) {
    return new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), {
      minFilter: opts.filter || THREE.LinearFilter,
      magFilter: opts.filter || THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: opts.type || THREE.UnsignedByteType,
      depthBuffer: !!opts.depthBuffer,
      stencilBuffer: false,
    });
  }

  class DrawKartPostFX {
    constructor(renderer, cfg) {
      this.renderer = renderer;
      this.cfg = cfg;
      this.supported = false;
      this.width = 640;
      this.height = 360;
      this.hasDepthTex = false;

      try {
        const gl = renderer.getContext();
        const isWebGL2 = (typeof WebGL2RenderingContext !== "undefined") && (gl instanceof WebGL2RenderingContext);
        const depthExt = isWebGL2 || !!gl.getExtension("WEBGL_depth_texture");
        this.hasDepthTex = !!depthExt && typeof THREE.DepthTexture === "function";

        this.fsScene = new THREE.Scene();
        this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
        this.fsQuad.frustumCulled = false;
        this.fsScene.add(this.fsQuad);

        this.ssaoMat = new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN_VERT,
          fragmentShader: SSAO_FRAG,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tDepth: { value: null },
            uTexelSize: { value: new THREE.Vector2(1 / 320, 1 / 180) },
            uNear: { value: 0.4 },
            uFar: { value: 760.0 },
            uRadius: { value: 1.65 },
            uBias: { value: 0.22 },
            uIntensity: { value: 0.42 },
            uMaxDist: { value: 115.0 },
          },
        });

        this.ssaoBlurMat = new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN_VERT,
          fragmentShader: SSAO_BLUR_FRAG,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tAo: { value: null },
            tDepth: { value: null },
            uTexelSize: { value: new THREE.Vector2(1 / 320, 1 / 180) },
            uNear: { value: 0.4 },
            uFar: { value: 760.0 },
          },
        });

        this.bloomExtractMat = new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN_VERT,
          fragmentShader: BLOOM_EXTRACT_FRAG,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tDiffuse: { value: null },
            uThreshold: { value: 0.78 },
            uKnee: { value: 0.26 },
          },
        });

        this.bloomBlurMat = new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN_VERT,
          fragmentShader: BLOOM_BLUR_FRAG,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tDiffuse: { value: null },
            uDirection: { value: new THREE.Vector2(1 / 256, 0) },
          },
        });

        this.compositeMat = new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN_VERT,
          fragmentShader: COMPOSITE_FRAG,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tDiffuse: { value: null },
            tBloom: { value: null },
            tAo: { value: null },
            uUseAo: { value: 1.0 },
            uUseBloom: { value: 1.0 },
            uBloomStrength: { value: 0.34 },
            uUseToneMapping: { value: 1.0 },
            uExposure: { value: 1.08 },
            uWarmth: { value: 0.14 },
            uSaturation: { value: 1.12 },
            uContrast: { value: 1.06 },
            uBrightness: { value: 1.02 },
            uVignette: { value: 0.16 },
            uShadowTint: { value: new THREE.Color("#254569") },
            uHighlightTint: { value: new THREE.Color("#fff1d0") },
          },
        });

        this.fxaaMat = new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN_VERT,
          fragmentShader: FXAA_FRAG,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tDiffuse: { value: null },
            uTexelSize: { value: new THREE.Vector2(1 / 640, 1 / 360) },
            uSpanMax: { value: 8.0 },
          },
        });

        this._allocTargets(640, 360);
        this.supported = true;
      } catch (_err) {
        this.supported = false;
      }
    }

    _disposeTargets() {
      const list = [this.sceneRT, this.aoRT, this.aoBlurRT, this.bloomRT1, this.bloomRT2, this.bloomRT3, this.compRT];
      for (const rt of list) {
        if (rt) {
          if (rt.depthTexture) rt.depthTexture.dispose();
          rt.dispose();
        }
      }
    }

    _allocTargets(w, h) {
      this._disposeTargets();
      this.width = Math.max(4, w | 0);
      this.height = Math.max(4, h | 0);
      const hw = Math.max(4, (this.width * 0.5) | 0);
      const hh = Math.max(4, (this.height * 0.5) | 0);
      const qw = Math.max(4, (this.width * 0.25) | 0);
      const qh = Math.max(4, (this.height * 0.25) | 0);

      this.sceneRT = makeRT(this.width, this.height, { depthBuffer: true });
      if (this.hasDepthTex) {
        const dt = new THREE.DepthTexture(this.width, this.height);
        dt.type = THREE.UnsignedShortType;
        dt.minFilter = THREE.NearestFilter;
        dt.magFilter = THREE.NearestFilter;
        this.sceneRT.depthTexture = dt;
      }
      this.aoRT = makeRT(hw, hh);
      this.aoBlurRT = makeRT(hw, hh);
      this.bloomRT1 = makeRT(hw, hh);
      this.bloomRT2 = makeRT(qw, qh);
      this.bloomRT3 = makeRT(qw, qh);
      this.compRT = makeRT(this.width, this.height);
    }

    resize(cssW, cssH, dpr) {
      if (!this.supported) return;
      const rw = Math.max(4, Math.round(cssW * dpr));
      const rh = Math.max(4, Math.round(cssH * dpr));
      if (Math.abs(rw - this.width) > 2 || Math.abs(rh - this.height) > 2) {
        this._allocTargets(rw, rh);
      }
    }

    _getPaletteParams(g) {
      const pal = (g && g.palette) || {};
      const presets = pal.presets || {};
      const base = presets[pal.tone || "warm_sunlit"] || {};
      return {
        warmth: typeof pal.warmth === "number" ? pal.warmth : (typeof base.warmth === "number" ? base.warmth : 0.14),
        saturation: typeof pal.saturation === "number" ? pal.saturation : (typeof base.saturation === "number" ? base.saturation : 1.12),
        contrast: typeof pal.contrast === "number" ? pal.contrast : (typeof base.contrast === "number" ? base.contrast : 1.06),
        brightness: typeof pal.brightness === "number" ? pal.brightness : (typeof base.brightness === "number" ? base.brightness : 1.02),
        vignette: typeof pal.vignetteStrength === "number" ? pal.vignetteStrength : (typeof base.vignetteStrength === "number" ? base.vignetteStrength : 0.16),
        shadowTint: pal.shadowTint || base.shadowTint || "#254569",
        highlightTint: pal.highlightTint || base.highlightTint || "#fff1d0",
      };
    }

    isActive() {
      if (!this.supported) return false;
      const g = (this.cfg && this.cfg.graphics) || {};
      const pf = g.postfx || {};
      if (pf.enabled === false) return false;
      if (g.lowSpecMode || g.detailLevel === "low") return false;
      return true;
    }

    getActiveFlags() {
      const g = (this.cfg && this.cfg.graphics) || {};
      const pf = g.postfx || {};
      const isMed = g.detailLevel === "medium";
      const active = this.isActive();
      return {
        active,
        bloom: active && pf.bloomEnabled !== false && (Number(pf.bloomStrength) || 0) > 0.001,
        ssao: active && !isMed && this.hasDepthTex && pf.ssaoEnabled !== false && (Number(pf.ssaoIntensity) || 0) > 0.001,
        toneMapping: active && pf.toneMappingEnabled !== false,
        fxaa: active && pf.aaEnabled !== false && (pf.aaMode || "fxaa") !== "none",
      };
    }

    render(scene, camera, exposure = 1.08) {
      const renderer = this.renderer;
      const g = (this.cfg && this.cfg.graphics) || {};
      const pf = g.postfx || {};
      const flags = this.getActiveFlags();

      if (!flags.active) {
        if (THREE.ACESFilmicToneMapping !== undefined) {
          renderer.toneMapping = pf.toneMappingEnabled === false ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
          if (typeof renderer.toneMappingExposure === "number") renderer.toneMappingExposure = exposure;
        }
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }

      // 1) 오프스크린 씬 렌더 (후처리 컴포짓에서 ACES 1회 적용하도록 씬 패스는 Linear/NoToneMapping!)
      const prevTM = renderer.toneMapping;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.setRenderTarget(this.sceneRT);
      renderer.clear();
      renderer.render(scene, camera);

      // 2) SSAO 패스 (Half-res + Depth-aware Blur)
      let aoTex = null;
      if (flags.ssao && this.sceneRT.depthTexture) {
        const hw = this.aoRT.width;
        const hh = this.aoRT.height;
        this.ssaoMat.uniforms.tDepth.value = this.sceneRT.depthTexture;
        this.ssaoMat.uniforms.uTexelSize.value.set(1 / hw, 1 / hh);
        this.ssaoMat.uniforms.uNear.value = camera.near;
        this.ssaoMat.uniforms.uFar.value = camera.far;
        this.ssaoMat.uniforms.uRadius.value = Number(pf.ssaoRadius) || 1.65;
        this.ssaoMat.uniforms.uBias.value = typeof pf.ssaoBias === "number" ? pf.ssaoBias : 0.22;
        this.ssaoMat.uniforms.uIntensity.value = Number(pf.ssaoIntensity) || 0.42;
        this.ssaoMat.uniforms.uMaxDist.value = Number(pf.ssaoMaxDist) || 115.0;

        this.fsQuad.material = this.ssaoMat;
        renderer.setRenderTarget(this.aoRT);
        renderer.render(this.fsScene, this.fsCam);

        if (pf.ssaoBlurEnabled !== false) {
          this.ssaoBlurMat.uniforms.tAo.value = this.aoRT.texture;
          this.ssaoBlurMat.uniforms.tDepth.value = this.sceneRT.depthTexture;
          this.ssaoBlurMat.uniforms.uTexelSize.value.set(1 / hw, 1 / hh);
          this.ssaoBlurMat.uniforms.uNear.value = camera.near;
          this.ssaoBlurMat.uniforms.uFar.value = camera.far;
          this.fsQuad.material = this.ssaoBlurMat;
          renderer.setRenderTarget(this.aoBlurRT);
          renderer.render(this.fsScene, this.fsCam);
          aoTex = this.aoBlurRT.texture;
        } else {
          aoTex = this.aoRT.texture;
        }
      }

      // 3) Bloom 패스 (Bright Extract -> H Blur -> V Blur)
      let bloomTex = null;
      if (flags.bloom) {
        const bRadius = Number(pf.bloomRadius) || 1.25;
        this.bloomExtractMat.uniforms.tDiffuse.value = this.sceneRT.texture;
        this.bloomExtractMat.uniforms.uThreshold.value = typeof pf.bloomThreshold === "number" ? pf.bloomThreshold : 0.78;
        this.bloomExtractMat.uniforms.uKnee.value = 0.26;
        this.fsQuad.material = this.bloomExtractMat;
        renderer.setRenderTarget(this.bloomRT1);
        renderer.render(this.fsScene, this.fsCam);

        this.bloomBlurMat.uniforms.tDiffuse.value = this.bloomRT1.texture;
        this.bloomBlurMat.uniforms.uDirection.value.set(bRadius / this.bloomRT2.width, 0);
        this.fsQuad.material = this.bloomBlurMat;
        renderer.setRenderTarget(this.bloomRT2);
        renderer.render(this.fsScene, this.fsCam);

        this.bloomBlurMat.uniforms.tDiffuse.value = this.bloomRT2.texture;
        this.bloomBlurMat.uniforms.uDirection.value.set(0, bRadius / this.bloomRT3.height);
        this.fsQuad.material = this.bloomBlurMat;
        renderer.setRenderTarget(this.bloomRT3);
        renderer.render(this.fsScene, this.fsCam);
        bloomTex = this.bloomRT3.texture;
      }

      // 4) 최종 컴포짓 (SSAO + Bloom + ACES Filmic + 따뜻한 팔레트 색보정 + 은은한 비네팅)
      const pal = this._getPaletteParams(g);
      const cu = this.compositeMat.uniforms;
      cu.tDiffuse.value = this.sceneRT.texture;
      cu.tBloom.value = bloomTex || this.sceneRT.texture;
      cu.tAo.value = aoTex || this.sceneRT.texture;
      cu.uUseAo.value = aoTex ? 1.0 : 0.0;
      cu.uUseBloom.value = bloomTex ? 1.0 : 0.0;
      cu.uBloomStrength.value = Number(pf.bloomStrength) || 0.34;
      cu.uUseToneMapping.value = flags.toneMapping ? 1.0 : 0.0;
      cu.uExposure.value = typeof pf.toneMappingExposure === "number" ? pf.toneMappingExposure : exposure;
      cu.uWarmth.value = pal.warmth;
      cu.uSaturation.value = pal.saturation;
      cu.uContrast.value = pal.contrast;
      cu.uBrightness.value = pal.brightness;
      cu.uVignette.value = pal.vignette;
      cu.uShadowTint.value.set(pal.shadowTint);
      cu.uHighlightTint.value.set(pal.highlightTint);

      this.fsQuad.material = this.compositeMat;
      if (flags.fxaa) {
        renderer.setRenderTarget(this.compRT);
        renderer.render(this.fsScene, this.fsCam);

        // 5) FXAA 안티에일리어싱 최종 화면 출력
        this.fxaaMat.uniforms.tDiffuse.value = this.compRT.texture;
        this.fxaaMat.uniforms.uTexelSize.value.set(1 / this.width, 1 / this.height);
        this.fxaaMat.uniforms.uSpanMax.value = Number(pf.aaSpanMax) || 8.0;
        this.fsQuad.material = this.fxaaMat;
        renderer.setRenderTarget(null);
        renderer.render(this.fsScene, this.fsCam);
      } else {
        renderer.setRenderTarget(null);
        renderer.render(this.fsScene, this.fsCam);
      }

      renderer.toneMapping = prevTM;
    }
  }

  window.DrawKartPostFX = DrawKartPostFX;
})();
