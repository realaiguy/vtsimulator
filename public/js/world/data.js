// Loads and corrects the campus map data
import { status } from '../core/dom.js';

status(0.02);

const response = await fetch('data/campus.json');
if (!response.ok) {
  throw new Error(`Map data failed to load (${response.status})`);
}
export const campus = await response.json();
status(0.35);

export const CHAPEL = (() => {
  const f = [117.34, -139.6];
  const u = [0.8065, -0.5915];
  const n = [0.5915, 0.8065];
  return {
    f,
    u,
    n,
    P: (t, w) => [f[0] + u[0] * t + n[0] * w, f[1] + u[1] * t + n[1] * w],
    inv: (x, z) => [(x - f[0]) * u[0] + (z - f[1]) * u[1], (x - f[0]) * n[0] + (z - f[1]) * n[1]],
  };
})();
export const BRIDGE = {
  a: [202, -254.5],
  b: [250.5, -190.5],
  c: [188, -245],
  d: [237.5, -181],
  s0: 0.243,
  s1: 0.752,
  top: 646.4,
  road: 630.5,
};

{
  const L2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  // Split the mapped outline of Torgersen Hall, which blocks Alumni Mall
  const t = campus.B.find(b => b.n === 'Torgersen Hall');
  if (t) {
    const o0 = L2(BRIDGE.a, BRIDGE.b, BRIDGE.s0);
    const o1 = L2(BRIDGE.a, BRIDGE.b, BRIDGE.s1);
    const i0 = L2(BRIDGE.c, BRIDGE.d, BRIDGE.s0);
    const i1 = L2(BRIDGE.c, BRIDGE.d, BRIDGE.s1);
    BRIDGE.o0 = o0;
    BRIDGE.o1 = o1;
    BRIDGE.i0 = i0;
    BRIDGE.i1 = i1;
    campus.B.push({
      p: [...o0, ...o1, ...i1, ...i0],
      h: 15.9,
      b: 630.5,
      m: 5.6,
      abs: 1,
      custom: 'bridge',
      c: 'stone',
      r: 0,
      t: 'university',
      n: 'Torgersen Bridge',
      mt: 'stone',
    });
  }
  for (const b of campus.B) {
    if (b.t === 'bridge') {
      b.c = 'glass';
    }
  }
  // Drop the stadium bowl, which is tagged as a pitch
  for (const a of campus.A) {
    if ((a.k === 'pitch' || a.k === 'football') && a.x && a.x[2] > 180) {
      a.k = 'bowl';
      delete a.x;
    }
  }

  for (const r of campus.R) {
    if (
      r.k === 'path' &&
      r.p.length === 4 &&
      ((r.p[0] === 118.7 && r.p[2] === 136.6) || (r.p[0] === 105.1 && r.p[2] === 119.2))
    ) {
      r.k = 'steps';
      r.w = 2.6;
    }
  }
  {
    const e = [];
    for (let k = 0; k <= 24; k++) {
      const w = 18 - (36 * k) / 24;
      e.push([21.5 + 2.7 * (1 - (w / 18) ** 2) + 1.2, w]);
    }
    campus.A.push({
      k: 'plaza',
      p: [
        [21, 19],
        [30, 21],
        [36, 17],
        [36, -17],
        [30, -21],
        [21, -19],
      ].flatMap(([t, w]) => CHAPEL.P(t, w)),
    });
    campus.A.push({
      k: 'aggregate',
      p: [
        ...e,
        ...e
          .slice()
          .reverse()
          .map(([t, w]) => [t + 2.3, w * 1.1]),
      ].flatMap(([t, w]) => CHAPEL.P(t, w)),
    });
  }
  for (const r of campus.R) {
    if (r.k === 'steps' && (r.p[0] === 136.6 || r.p[0] === 119.2)) {
      r.w = 2.6;
    }
  }
}

const origin = campus.origin;
const metresPerLon = Math.cos((origin.lat * Math.PI) / 180) * 111320;
const metresPerLat = 110574;
export const toLatLon = (x, z) => [origin.lat - z / metresPerLat, origin.lon + x / metresPerLon];
