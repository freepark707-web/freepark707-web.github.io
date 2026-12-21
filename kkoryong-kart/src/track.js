(() => {
  "use strict";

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

  class KartTrack {
    constructor(trackCfg) {
      this.cfg = trackCfg;
      this.originLat = trackCfg.originLat;
      this.originLon = trackCfg.originLon;
      this.cosLat = Math.cos((this.originLat * Math.PI) / 180);
      this.scale = trackCfg.worldScale || 0.58;
      this.roadWidth = trackCfg.roadWidth || 20.0;
      this.halfWidth = this.roadWidth * 0.5;
      this.shoulderWidth = trackCfg.shoulderWidth || 3.4;
      const railOff = (trackCfg.guardrails && trackCfg.guardrails.railOffsetFromEdge) || 1.35;
      // Match physical guardrail boundary cleanly so karts slide along the 3D rail instead of clipping into grass!
      this.maxWallOffset = this.halfWidth + railOff;

      this.controlPts = trackCfg.waypoints.map((wp) => {
        const p = this.projectLatLon(wp.lat, wp.lon);
        return { x: p.x, z: p.z, street: wp.street, ko: wp.ko };
      });

      this.lakePoly = (trackCfg.lakePolygon || []).map((pt) => this.projectLatLon(pt.lat, pt.lon));
      this.landmarks = (trackCfg.landmarks || []).map((lm) => {
        const p = this.projectLatLon(lm.lat, lm.lon);
        return { ...lm, x: p.x, z: p.z };
      });

      this.points = [];
      this.totalLength = 0;
      this._buildSpline(trackCfg.samples || 360);
      this._buildTrackFeatures();
    }

    /** WGS-84 (lat, lon) -> Three.js local meters (East = +X, North = -Z) */
    projectLatLon(lat, lon) {
      const dxMeters = (lon - this.originLon) * 111320.0 * this.cosLat;
      const dzMeters = -(lat - this.originLat) * DEG_LAT_M;
      return {
        x: dxMeters * this.scale,
        z: dzMeters * this.scale,
      };
    }

    _buildSpline(sampleCount) {
      const cps = this.controlPts;
      const m = cps.length;
      const densePerSeg = 28;
      const raw = [];

      for (let i = 0; i < m; i++) {
        const p0 = cps[wrapIndex(i - 1, m)];
        const p1 = cps[i];
        const p2 = cps[wrapIndex(i + 1, m)];
        const p3 = cps[wrapIndex(i + 2, m)];
        for (let k = 0; k < densePerSeg; k++) {
          const u = k / densePerSeg;
          raw.push({
            x: catmullRom(p0.x, p1.x, p2.x, p3.x, u),
            z: catmullRom(p0.z, p1.z, p2.z, p3.z, u),
            street: p1.street,
            ko: p1.ko,
          });
        }
      }

      // Compute cumulative arc length
      const cum = [0];
      let total = 0;
      for (let i = 1; i <= raw.length; i++) {
        const a = raw[i - 1];
        const b = raw[i % raw.length];
        total += Math.hypot(b.x - a.x, b.z - a.z);
        cum.push(total);
      }
      this.totalLength = total;

      // Resample uniformly by arc length
      const pts = [];
      let segIdx = 0;
      for (let i = 0; i < sampleCount; i++) {
        const targetS = (i / sampleCount) * total;
        while (segIdx < raw.length - 1 && cum[segIdx + 1] < targetS) {
          segIdx++;
        }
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
          street: a.street,
          ko: a.ko,
          tx: 0,
          tz: -1,
          rx: 1,
          rz: 0,
          yaw: 0,
          curvature: 0,
        });
      }

      // Compute tangents, right normals, yaw, and curvature
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const prev = pts[wrapIndex(i - 1, n)];
        const next = pts[wrapIndex(i + 1, n)];
        const dx = next.x - prev.x;
        const dz = next.z - prev.z;
        const len = Math.hypot(dx, dz) || 1;
        const tx = dx / len;
        const tz = dz / len;
        // Right vector of (tx, tz) in XZ plane (Y up): (-tz, tx)
        pts[i].tx = tx;
        pts[i].tz = tz;
        pts[i].rx = -tz;
        pts[i].rz = tx;
        pts[i].yaw = Math.atan2(tx, tz);
      }

      for (let i = 0; i < n; i++) {
        const prev = pts[wrapIndex(i - 3, n)];
        const next = pts[wrapIndex(i + 3, n)];
        let dYaw = next.yaw - prev.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        pts[i].curvature = dYaw; // positive = turning left/right depending on handedness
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

    _buildTrackFeatures() {
      const cfg = this.cfg;
      const boxCfg = (window.KART_CONFIG && window.KART_CONFIG.race && window.KART_CONFIG.race.itemBoxes) || {
        rowCount: 6,
        boxesPerRow: 3,
      };

      // Boost pads
      this.boostPads = (cfg.boostPads || []).map((bp, idx) => {
        const p = this.sampleAtT(bp.t);
        const lat = (bp.lateral || 0) * (this.halfWidth - 2.6);
        return {
          id: `pad_${idx}`,
          t: bp.t,
          x: p.x + p.rx * lat,
          z: p.z + p.rz * lat,
          yaw: p.yaw,
          tx: p.tx,
          tz: p.tz,
          width: 4.8,
          length: 8.2,
        };
      });

      // Item box rows
      const rowTs = (cfg.itemBoxRowsT && cfg.itemBoxRowsT.length > 0)
        ? cfg.itemBoxRowsT
        : Array.from({ length: boxCfg.rowCount || 6 }, (_, i) => (i + 0.5) / (boxCfg.rowCount || 6));
      const perRow = Math.max(1, boxCfg.boxesPerRow || 3);
      const boxes = [];
      let boxId = 0;

      for (const tVal of rowTs) {
        const p = this.sampleAtT(tVal);
        for (let j = 0; j < perRow; j++) {
          const frac = perRow === 1 ? 0 : (j / (perRow - 1)) * 2 - 1; // -1 .. +1
          const lat = frac * (this.halfWidth * 0.58);
          boxes.push({
            id: boxId++,
            t: tVal,
            x: p.x + p.rx * lat,
            z: p.z + p.rz * lat,
            active: true,
            respawnTimer: 0,
            phase: boxId * 0.9,
          });
        }
      }
      this.itemBoxes = boxes;
    }

    wrapS(s) {
      const L = this.totalLength || 1;
      return ((s % L) + L) % L;
    }

    sampleAtT(t) {
      const u = ((t % 1) + 1) % 1;
      const n = this.points.length;
      const f = u * n;
      const i0 = Math.floor(f) % n;
      const i1 = (i0 + 1) % n;
      const a = f - Math.floor(f);
      const p0 = this.points[i0];
      const p1 = this.points[i1];
      const tx = p0.tx + (p1.tx - p0.tx) * a;
      const tz = p0.tz + (p1.tz - p0.tz) * a;
      const tLen = Math.hypot(tx, tz) || 1;
      const ntx = tx / tLen;
      const ntz = tz / tLen;
      return {
        x: p0.x + (p1.x - p0.x) * a,
        z: p0.z + (p1.z - p0.z) * a,
        tx: ntx,
        tz: ntz,
        rx: -ntz,
        rz: ntx,
        yaw: Math.atan2(ntx, ntz),
        s: u * this.totalLength,
        t: u,
        curvature: p0.curvature + (p1.curvature - p0.curvature) * a,
        street: p0.street,
        ko: p0.ko,
      };
    }

    sampleAtS(s) {
      return this.sampleAtT(this.wrapS(s) / this.totalLength);
    }

    /** Project arbitrary world (x, z) onto closest centerline sample */
    project(x, z, hintIdx = -1) {
      const pts = this.points;
      const n = pts.length;
      let bestIdx = 0;
      let bestDistSq = Infinity;

      if (hintIdx >= 0 && hintIdx < n) {
        // Local window search first (fast)
        const windowSize = 26;
        for (let off = -windowSize; off <= windowSize; off++) {
          const i = wrapIndex(hintIdx + off, n);
          const dx = x - pts[i].x;
          const dz = z - pts[i].z;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestDistSq) {
            bestDistSq = d2;
            bestIdx = i;
          }
        }
        // Fallback to full scan if too far (teleported/knocked)
        if (bestDistSq > 900) {
          for (let i = 0; i < n; i++) {
            const dx = x - pts[i].x;
            const dz = z - pts[i].z;
            const d2 = dx * dx + dz * dz;
            if (d2 < bestDistSq) {
              bestDistSq = d2;
              bestIdx = i;
            }
          }
        }
      } else {
        for (let i = 0; i < n; i++) {
          const dx = x - pts[i].x;
          const dz = z - pts[i].z;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestDistSq) {
            bestDistSq = d2;
            bestIdx = i;
          }
        }
      }

      const p = pts[bestIdx];
      const dx = x - p.x;
      const dz = z - p.z;
      const along = dx * p.tx + dz * p.tz;
      const lateral = dx * p.rx + dz * p.rz;
      const s = this.wrapS(p.s + along);
      return {
        idx: bestIdx,
        s,
        t: s / this.totalLength,
        lateral,
        dist: Math.sqrt(bestDistSq),
        point: p,
      };
    }
  }

  window.KartTrack = KartTrack;
})();
