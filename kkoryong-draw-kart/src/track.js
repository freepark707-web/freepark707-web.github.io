(() => {
  "use strict";

  /**
   * 🗺️ 벽 없는 포용적 순환 트랙 (kkoryong_kart OSM 호안끼엠 좌표 투영 + 벽 0% 포용 구조!)
   * - WGS-84 (lat, lon) 또는 로컬 (x, z) 웨이포인트 모두 지원
   * - lakePolygon 및 public landmarks 좌표 함께 투영 제공
   */
  const DEG_LAT_M = 111132.0;

  function wrapIndex(i, n) {
    return ((i % n) + n) % n;
  }

  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (
      (2 * p1) +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    );
  }

  class DrawKartTrack {
    constructor(trackCfg, itemBoxCfg) {
      this.cfg = trackCfg;
      this.originLat = trackCfg.originLat || 21.02855;
      this.originLon = trackCfg.originLon || 105.85235;
      this.cosLat = Math.cos((this.originLat * Math.PI) / 180);
      this.scale = trackCfg.worldScale || 0.56;
      this.roadWidth = trackCfg.roadWidth || 21.0;
      this.halfWidth = this.roadWidth * 0.5;
      this.shoulderWidth = trackCfg.shoulderWidth || 4.2;

      this.controlPts = (trackCfg.waypoints || []).map((wp) => {
        if (typeof wp.lat === "number" && typeof wp.lon === "number") {
          const p = this.projectLatLon(wp.lat, wp.lon);
          return { x: p.x, z: p.z, zone: wp.zone || wp.ko || "하노이 서킷" };
        }
        return { x: Number(wp.x) || 0, z: Number(wp.z) || 0, zone: wp.zone || "무지개 코스" };
      });

      this.lakePoly = (trackCfg.lakePolygon || []).map((pt) => this.projectLatLon(pt.lat, pt.lon));
      this.landmarks = (trackCfg.landmarks || []).map((lm) => {
        const p = this.projectLatLon(lm.lat, lm.lon);
        return { ...lm, x: p.x, z: p.z };
      });

      this.points = [];
      this.totalLength = 0;
      this._buildSpline(trackCfg.samples || 360);
      this._buildFeatures(itemBoxCfg || {});
    }

    projectLatLon(lat, lon) {
      const dxMeters = (lon - this.originLon) * 111320.0 * this.cosLat;
      const dzMeters = -(lat - this.originLat) * DEG_LAT_M;
      return { x: dxMeters * this.scale, z: dzMeters * this.scale };
    }

    _buildSpline(sampleCount) {
      const cps = this.controlPts;
      const m = cps.length;
      const densePerSeg = 26;
      const raw = [];
      for (let i = 0; i < m; i += 1) {
        const p0 = cps[wrapIndex(i - 1, m)];
        const p1 = cps[i];
        const p2 = cps[wrapIndex(i + 1, m)];
        const p3 = cps[wrapIndex(i + 2, m)];
        for (let k = 0; k < densePerSeg; k += 1) {
          const u = k / densePerSeg;
          raw.push({
            x: catmullRom(p0.x, p1.x, p2.x, p3.x, u),
            z: catmullRom(p0.z, p1.z, p2.z, p3.z, u),
            zone: p1.zone,
          });
        }
      }

      const cum = [0];
      let total = 0;
      for (let i = 1; i <= raw.length; i += 1) {
        const a = raw[i - 1];
        const b = raw[i % raw.length];
        total += Math.hypot(b.x - a.x, b.z - a.z);
        cum.push(total);
      }
      this.totalLength = total;

      const pts = [];
      let segIdx = 0;
      for (let i = 0; i < sampleCount; i += 1) {
        const targetS = (i / sampleCount) * total;
        while (segIdx < raw.length - 1 && cum[segIdx + 1] < targetS) segIdx += 1;
        const s0 = cum[segIdx];
        const s1 = cum[segIdx + 1];
        const alpha = s1 > s0 ? (targetS - s0) / (s1 - s0) : 0;
        const a = raw[segIdx];
        const b = raw[(segIdx + 1) % raw.length];
        pts.push({
          x: a.x + (b.x - a.x) * alpha,
          z: a.z + (b.z - a.z) * alpha,
          s: targetS,
          t: i / sampleCount,
          zone: a.zone,
          tx: 0, tz: -1,
          rx: 1, rz: 0,
          yaw: 0,
          curvature: 0,
        });
      }

      const n = pts.length;
      for (let i = 0; i < n; i += 1) {
        const prev = pts[wrapIndex(i - 1, n)];
        const next = pts[wrapIndex(i + 1, n)];
        const dx = next.x - prev.x;
        const dz = next.z - prev.z;
        const len = Math.hypot(dx, dz) || 1;
        const tx = dx / len;
        const tz = dz / len;
        pts[i].tx = tx;
        pts[i].tz = tz;
        pts[i].rx = -tz;
        pts[i].rz = tx;
        pts[i].yaw = Math.atan2(tx, tz);
      }
      for (let i = 0; i < n; i += 1) {
        const prev = pts[wrapIndex(i - 3, n)];
        const next = pts[wrapIndex(i + 3, n)];
        let dYaw = next.yaw - prev.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        pts[i].curvature = dYaw;
      }

      this.points = pts;
      this.bounds = this._computeBounds();
    }

    _computeBounds() {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const p of this.points) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      }
      return { minX, maxX, minZ, maxZ, width: maxX - minX, height: maxZ - minZ };
    }

    _buildFeatures(boxCfg) {
      this.boostPads = (this.cfg.boostPads || []).map((bp, idx) => {
        const p = this.sampleAtT(bp.t);
        const lat = (bp.lateral || 0) * (this.halfWidth - 2.8);
        return {
          id: `pad_${idx}`,
          t: bp.t,
          x: p.x + p.rx * lat,
          z: p.z + p.rz * lat,
          yaw: p.yaw,
          width: 5.0,
          length: 8.2,
        };
      });

      const rowTs = (this.cfg.itemBoxRowsT && this.cfg.itemBoxRowsT.length)
        ? this.cfg.itemBoxRowsT
        : [0.13, 0.30, 0.45, 0.61, 0.77, 0.92];
      const perRow = Math.max(1, boxCfg.boxesPerRow || 3);
      const boxes = [];
      let id = 0;
      for (const tVal of rowTs) {
        const p = this.sampleAtT(tVal);
        for (let j = 0; j < perRow; j += 1) {
          const frac = perRow === 1 ? 0 : (j / (perRow - 1)) * 2 - 1;
          const lat = frac * (this.halfWidth - 4.4);
          boxes.push({
            id: id++,
            t: tVal,
            x: p.x + p.rx * lat,
            z: p.z + p.rz * lat,
            active: true,
            respawnTimer: 0,
            phase: id * 0.7,
          });
        }
      }
      this.itemBoxes = boxes;
    }

    sampleAtT(t) {
      const n = this.points.length;
      const wrapped = ((t % 1) + 1) % 1;
      const f = wrapped * n;
      const i0 = Math.floor(f) % n;
      const i1 = (i0 + 1) % n;
      const a = f - Math.floor(f);
      const p0 = this.points[i0];
      const p1 = this.points[i1];
      let dYaw = p1.yaw - p0.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      return {
        x: p0.x + (p1.x - p0.x) * a,
        z: p0.z + (p1.z - p0.z) * a,
        tx: p0.tx + (p1.tx - p0.tx) * a,
        tz: p0.tz + (p1.tz - p0.tz) * a,
        rx: p0.rx + (p1.rx - p0.rx) * a,
        rz: p0.rz + (p1.rz - p0.rz) * a,
        yaw: p0.yaw + dYaw * a,
        t: wrapped,
        s: wrapped * this.totalLength,
        curvature: p0.curvature + (p1.curvature - p0.curvature) * a,
        zone: p0.zone,
      };
    }

    projectPoint(x, z, hintIdx = -1) {
      const pts = this.points;
      const n = pts.length;
      let bestIdx = 0;
      let bestD2 = Infinity;

      if (hintIdx >= 0 && hintIdx < n) {
        const win = 28;
        for (let k = -win; k <= win; k += 1) {
          const i = wrapIndex(hintIdx + k, n);
          const dx = x - pts[i].x;
          const dz = z - pts[i].z;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
        }
        if (bestD2 > 1400) {
          for (let i = 0; i < n; i += 1) {
            const dx = x - pts[i].x;
            const dz = z - pts[i].z;
            const d2 = dx * dx + dz * dz;
            if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
          }
        }
      } else {
        for (let i = 0; i < n; i += 1) {
          const dx = x - pts[i].x;
          const dz = z - pts[i].z;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
        }
      }

      const p = pts[bestIdx];
      const dx = x - p.x;
      const dz = z - p.z;
      const lateral = dx * p.rx + dz * p.rz;
      return {
        index: bestIdx,
        t: p.t,
        s: p.s,
        lateral,
        dist: Math.sqrt(bestD2),
        point: p,
      };
    }

    // 🌊 호안끼엠 호수 폴리곤 내부 여부 (Ray-Casting O(V) 초고속 정밀 판정!)
    isPointInLake(x, z) {
      const poly = this.lakePoly;
      if (!poly || poly.length < 3) return false;
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i].x, zi = poly[i].z;
        const xj = poly[j].x, zj = poly[j].z;
        const intersect = ((zi > z) !== (zj > z))
          && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }
  }

  window.DrawKartTrack = DrawKartTrack;
})();
