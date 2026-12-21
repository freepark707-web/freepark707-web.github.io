(() => {
  "use strict";

  /**
   * ✏️ 그림 분류기 & 프리셋 모양 엔진 (kkoryong_draw_race classifyDrawing / classifyStrokes 재활용!)
   * - 플레이어가 그린 선(단일/다중 스트로크)을 분석해:
   *   1) shapeId: wheel | legs | spider | spring | star | square | triangle | chaos
   *   2) quality: 0.0 ~ 1.0 (선 길이·균형·크기 기반 탈것 품질 점수)
   *   3) normalizedStrokes: 3D 탈것 바퀴/다리 메시에 바로 끼울 수 있는 정규화 좌표([-1, 1])
   */

  // 원터치 빠른 프리셋 모양 (정규화 좌표 [-44, 44] 기준)
  const PRESET_STROKES = {
    wheel: [(() => {
      const pts = [];
      for (let i = 0; i <= 18; i += 1) {
        const a = (Math.PI * 2 * i) / 18;
        pts.push({ x: Math.cos(a) * 42, y: Math.sin(a) * 42 });
      }
      return pts;
    })()],
    legs: [
      [{ x: -18, y: -38 }, { x: -24, y: 10 }, { x: -16, y: 40 }, { x: 4, y: 42 }],
      [{ x: 14, y: -38 }, { x: 18, y: 10 }, { x: 24, y: 40 }, { x: 38, y: 38 }],
    ],
    spider: [0, 60, 120].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return [
        { x: -Math.cos(rad) * 44, y: -Math.sin(rad) * 44 },
        { x: 0, y: 0 },
        { x: Math.cos(rad) * 44, y: Math.sin(rad) * 44 },
      ];
    }),
    spring: [[
      { x: -20, y: -42 }, { x: 24, y: -22 }, { x: -24, y: -2 },
      { x: 24, y: 18 }, { x: -20, y: 40 },
    ]],
    star: [(() => {
      const pts = [];
      for (let k = 0; k <= 10; k += 1) {
        const rad = k % 2 === 0 ? 44 : 20;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
      }
      return pts;
    })()],
    square: [[
      { x: -34, y: -34 }, { x: 34, y: -34 }, { x: 34, y: 34 },
      { x: -34, y: 34 }, { x: -34, y: -34 },
    ]],
    triangle: [[
      { x: 0, y: -40 }, { x: 38, y: 32 }, { x: -38, y: 32 }, { x: 0, y: -40 },
    ]],
    chaos: [[
      { x: -38, y: -12 }, { x: -8, y: 34 }, { x: 18, y: -32 },
      { x: 40, y: 16 }, { x: -16, y: 12 }, { x: 12, y: 38 },
    ]],
  };

  function simplifyStroke(rawPts, minStep = 6) {
    if (!rawPts || rawPts.length < 2) return rawPts || [];
    const inputPts = rawPts.length === 2
      ? [rawPts[0], { x: (rawPts[0].x + rawPts[1].x) * 0.5, y: (rawPts[0].y + rawPts[1].y) * 0.5 }, rawPts[1]]
      : rawPts;
    const pts = [inputPts[0]];
    for (let i = 1; i < inputPts.length; i += 1) {
      const prev = pts[pts.length - 1];
      if (Math.hypot(inputPts[i].x - prev.x, inputPts[i].y - prev.y) >= minStep) {
        pts.push(inputPts[i]);
      }
    }
    const last = inputPts[inputPts.length - 1];
    if (pts[pts.length - 1] !== last) pts.push(last);
    return pts;
  }

  function classifySingleStroke(rawPts) {
    const pts = simplifyStroke(rawPts, 6);
    if (pts.length < 3) {
      return { shapeId: "chaos", features: { aspect: 1, closeRatio: 1, xReversals: 0, yReversals: 0, downProngs: 0, radialCV: 1 } };
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let totalLen = 0;
    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (i > 0) totalLen += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
    }
    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxY - minY);
    const diag = Math.max(1, Math.hypot(width, height));
    const aspect = width / height;
    const closeRatio = Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y) / diag;

    let xReversals = 0;
    let yReversals = 0;
    let prevDx = 0;
    let prevDy = 0;
    for (let i = 1; i < pts.length; i += 1) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      if (Math.abs(dx) >= 5) {
        const s = dx > 0 ? 1 : -1;
        if (prevDx !== 0 && s !== prevDx) xReversals += 1;
        prevDx = s;
      }
      if (Math.abs(dy) >= 5) {
        const s = dy > 0 ? 1 : -1;
        if (prevDy !== 0 && s !== prevDy) yReversals += 1;
        prevDy = s;
      }
    }

    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const radii = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
    const meanR = radii.reduce((a, b) => a + b, 0) / radii.length;
    const variance = radii.reduce((a, r) => a + (r - meanR) * (r - meanR), 0) / radii.length;
    const radialCV = meanR > 1 ? Math.sqrt(variance) / meanR : 1;

    // 하단 돌출 다리 개수 감지
    const lowerY = minY + height * 0.56;
    const tips = [];
    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i];
      if (p.y < lowerY) continue;
      const isStart = i === 0 && pts[1].y < p.y - 2;
      const isEnd = i === pts.length - 1 && pts[i - 1].y < p.y - 2;
      const isLocalMax = i > 0 && i < pts.length - 1 && p.y >= pts[i - 1].y && p.y >= pts[i + 1].y && (p.y > pts[i - 1].y || p.y > pts[i + 1].y);
      if (isStart || isEnd || isLocalMax) tips.push(p);
    }
    tips.sort((a, b) => a.x - b.x);
    const minSep = Math.max(14, width * 0.22);
    const distinctTips = [];
    for (const t of tips) {
      if (!distinctTips.length || t.x - distinctTips[distinctTips.length - 1].x >= minSep) {
        distinctTips.push(t);
      } else if (t.y > distinctTips[distinctTips.length - 1].y) {
        distinctTips[distinctTips.length - 1] = t;
      }
    }
    const downProngs = distinctTips.length;

    let netTurn = 0;
    let prevAngle = null;
    for (let i = 1; i < pts.length; i += 1) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      if (Math.hypot(dx, dy) < 4) continue;
      const ang = Math.atan2(dy, dx);
      if (prevAngle !== null) {
        let diff = ang - prevAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        netTurn += diff;
      }
      prevAngle = ang;
    }
    const absTurn = Math.abs(netTurn);

    let sharpCorners = 0;
    let firstSegAng = null;
    let prevSegAng = null;
    for (let i = 1; i < pts.length; i += 1) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      if (Math.hypot(dx, dy) < 9) continue;
      const a = Math.atan2(dy, dx);
      if (firstSegAng === null) firstSegAng = a;
      if (prevSegAng !== null) {
        let d = Math.abs(a - prevSegAng);
        if (d > Math.PI) d = Math.PI * 2 - d;
        if (d >= 1.22) sharpCorners += 1;
      }
      prevSegAng = a;
    }
    if (closeRatio <= 0.48 && firstSegAng !== null && prevSegAng !== null) {
      let dClose = Math.abs(firstSegAng - prevSegAng);
      if (dClose > Math.PI) dClose = Math.PI * 2 - dClose;
      if (dClose >= 1.22) sharpCorners += 1;
    }

    let radialPeaks = 0;
    for (let i = 1; i < radii.length - 1; i += 1) {
      if (radii[i] > meanR * 1.15 && radii[i] >= radii[i - 1] && radii[i] > radii[i + 1]) {
        radialPeaks += 1;
      }
    }

    const features = { aspect, closeRatio, xReversals, yReversals, downProngs, radialCV, sharpCorners, radialPeaks, totalLen, diag };

    // 1) 부드러운 원/타원 → 바퀴
    const isClosedPolygon = closeRatio <= 0.48 && absTurn >= 2.9;
    const isSmoothWheel = absTurn >= 3.0 && closeRatio <= 0.58 && aspect >= 0.52 && aspect <= 1.95
      && radialCV <= 0.24 && sharpCorners <= 1 && xReversals <= 3 && yReversals <= 3;
    if (isSmoothWheel) return { shapeId: "wheel", features };

    // 2) 별 / 톱니 (방사형 꼭짓점 5개+)
    if (radialPeaks >= 5 && closeRatio <= 0.55) return { shapeId: "star", features };

    // 3) 닫힌 다각형 → 삼각형 / 사각형 / 가장 가까운 분류로 매핑
    if (isClosedPolygon) {
      if (sharpCorners >= 2 && sharpCorners <= 3 && radialCV >= 0.14) return { shapeId: "triangle", features };
      if (sharpCorners === 4 || (sharpCorners >= 3 && aspect >= 0.55 && aspect <= 1.85 && radialCV < 0.30)) {
        return { shapeId: "square", features };
      }
      if (radialCV <= 0.30) return { shapeId: "wheel", features };
      return { shapeId: sharpCorners <= 3 ? "triangle" : "square", features };
    }

    // 4) 열린 지그재그 / 코일 / 파동 → 스프링
    if ((closeRatio > 0.40 && height >= width * 0.45 && xReversals >= 2) || (closeRatio > 0.40 && (xReversals >= 3 || yReversals >= 3))) {
      return { shapeId: "spring", features };
    }

    // 5) 발·다리 모양 (긴 다리 / 신발 L자 / 갈고리 / M / ^ / U)
    const isTallLeg = closeRatio > 0.40 && height >= 26 && height >= width * 0.92 && xReversals <= 1;
    const isFootL = closeRatio > 0.40 && sharpCorners >= 1 && sharpCorners <= 2 && Math.max(width, height) >= 28;
    if (downProngs >= 2 || isTallLeg || isFootL) {
      return { shapeId: "legs", features };
    }

    // 6) 그 외 애매한 모양 → 가장 가까운 기본 움직임 프로필로 매핑 (무조건 chaos로 몰리지 않게!)
    if (closeRatio <= 0.62 && radialCV <= 0.34) return { shapeId: "wheel", features };
    if (xReversals >= 2 || yReversals >= 2) return { shapeId: "spring", features };
    if (height >= width * 1.15 || downProngs >= 1) return { shapeId: "legs", features };
    if (sharpCorners >= 3) return { shapeId: sharpCorners === 3 ? "triangle" : "square", features };

    return { shapeId: "chaos", features };
  }

  function normalizeStrokes(rawStrokes) {
    const valid = (rawStrokes || []).filter((s) => Array.isArray(s) && s.length >= 2);
    if (!valid.length) return PRESET_STROKES.wheel.map((s) => s.map((p) => ({ x: p.x / 44, y: p.y / 44 })));

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const s of valid) {
      for (const p of s) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const halfSpan = Math.max(18, (maxX - minX) * 0.5, (maxY - minY) * 0.5);

    return valid.map((s) => {
      const simp = simplifyStroke(s, 4);
      // 3D 튜브 성능을 위해 스트로크당 최대 26포인트로 균등 리샘플
      const maxPts = 26;
      const out = [];
      if (simp.length <= maxPts) {
        for (const p of simp) {
          out.push({ x: (p.x - cx) / halfSpan, y: (p.y - cy) / halfSpan });
        }
      } else {
        for (let i = 0; i < maxPts; i += 1) {
          const idx = Math.round((i / (maxPts - 1)) * (simp.length - 1));
          const p = simp[idx];
          out.push({ x: (p.x - cx) / halfSpan, y: (p.y - cy) / halfSpan });
        }
      }
      return out;
    });
  }

  function classifyStrokes(rawStrokes, forcedShapeId = null) {
    const valid = (rawStrokes || []).filter((s) => Array.isArray(s) && s.length >= 2);
    if (!valid.length) {
      return {
        shapeId: forcedShapeId || "wheel",
        quality: 0.72,
        normalizedStrokes: normalizeStrokes(PRESET_STROKES[forcedShapeId || "wheel"] || PRESET_STROKES.wheel),
      };
    }

    // 전체 길이·크기 기반 탈것 품질(0.25 ~ 1.0) 계산
    let totalLen = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const s of valid) {
      for (let i = 0; i < s.length; i += 1) {
        const p = s[i];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (i > 0) totalLen += Math.hypot(p.x - s[i - 1].x, p.y - s[i - 1].y);
      }
    }
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);
    const diag = Math.hypot(w, h);
    const minLen = (window.DRAW_KART_CONFIG && window.DRAW_KART_CONFIG.drawingQuality && window.DRAW_KART_CONFIG.drawingQuality.minStrokeLengthPx) || 38;
    const lenScore = Math.max(0.2, Math.min(1.0, (totalLen - minLen * 0.4) / 210));
    const sizeScore = Math.max(0.3, Math.min(1.0, diag / 135));
    const balanceScore = Math.max(0.45, 1.0 - Math.abs(Math.log(Math.max(0.25, Math.min(4, w / h)))) * 0.35);
    const quality = Number(Math.max(0.25, Math.min(1.0, lenScore * 0.45 + sizeScore * 0.35 + balanceScore * 0.20)).toFixed(2));

    let shapeId = forcedShapeId;
    if (!shapeId) {
      if (valid.length === 1) {
        shapeId = classifySingleStroke(valid[0]).shapeId;
      } else {
        const per = valid.map((s) => classifySingleStroke(s));
        if (per.some((r) => r.shapeId === "wheel")) {
          shapeId = "wheel";
        } else {
          // 외곽 끝점 개수 체크 (3선 교차 '*' = 6발 거미!)
          const cx = (minX + maxX) * 0.5;
          const cy = (minY + maxY) * 0.5;
          const outerTips = [];
          for (const s of valid) {
            for (const pt of [s[0], s[s.length - 1]]) {
              if (Math.hypot(pt.x - cx, pt.y - cy) >= diag * 0.22) {
                if (!outerTips.some((t) => Math.hypot(t.x - pt.x, t.y - pt.y) < diag * 0.14)) {
                  outerTips.push(pt);
                }
              }
            }
          }
          if (valid.length >= 3 && outerTips.length >= 5) {
            shapeId = "spider";
          } else if (per.some((r) => r.shapeId === "spring")) {
            shapeId = "spring";
          } else if (per.some((r) => r.shapeId === "star")) {
            shapeId = "star";
          } else if (valid.length >= 2 && h >= w * 0.45) {
            shapeId = "legs";
          } else {
            shapeId = per[0].shapeId || "chaos";
          }
        }
      }
    }

    return {
      shapeId,
      quality,
      normalizedStrokes: normalizeStrokes(valid),
    };
  }

  function getPresetDrawing(shapeId) {
    const key = PRESET_STROKES[shapeId] ? shapeId : "wheel";
    // 프리셋을 240x240 정사각형 캔버스 중앙(120, 120) 기준 좌표로 반환 (찌그러짐 0%!)
    const strokes = PRESET_STROKES[key].map((s) => s.map((p) => ({ x: 120 + p.x * 1.80, y: 120 + p.y * 1.80 })));
    return {
      strokes,
      analysis: classifyStrokes(strokes, key),
    };
  }

  window.DRAW_CLASSIFIER = {
    PRESET_STROKES,
    classifyStrokes,
    normalizeStrokes,
    getPresetDrawing,
  };
})();
