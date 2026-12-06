// Geometry helpers and seeded random numbers

export function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const random = rng(20261015);
export const toPoints = a => {
  const r = [];
  for (let i = 0; i < a.length; i += 2) {
    r.push([a[i], a[i + 1]]);
  }
  return r;
};

export function pointInPolygon(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (
      p[i][1] > z !== p[j][1] > z &&
      x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    ) {
      c = !c;
    }
  }
  return c;
}

export function orientedBox(p) {
  let best = null;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const c = Math.cos(an);
    const s = Math.sin(an);
    let u0 = 1e9;
    let u1 = -1e9;
    let v0 = 1e9;
    let v1 = -1e9;
    for (const [x, z] of p) {
      const u = x * c + z * s;
      const v = -x * s + z * c;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) {
      const cu = (u0 + u1) / 2;
      const cv = (v0 + v1) / 2;
      best = { A, cx: cu * c - cv * s, cz: cu * s + cv * c, L: u1 - u0, W: v1 - v0, a: an };
    }
  }
  if (best.W > best.L) {
    [best.L, best.W] = [best.W, best.L];
    best.a += Math.PI / 2;
  }
  return best;
}

export const boundsOf = (p, pad = 0) => {
  let x0 = 1e9;
  let x1 = -1e9;
  let z0 = 1e9;
  let z1 = -1e9;
  for (let i = 0; i < p.length; i += 2) {
    x0 = Math.min(x0, p[i]);
    x1 = Math.max(x1, p[i]);
    z0 = Math.min(z0, p[i + 1]);
    z1 = Math.max(z1, p[i + 1]);
  }
  return [x0 - pad, z0 - pad, x1 + pad, z1 + pad];
};
export const signedArea = p => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[i];
    const w = p[(i + 1) % p.length];
    a += q[0] * w[1] - w[0] * q[1];
  }
  return a;
};
export const segmentDistance = (x, z, a, b) => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
export const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
