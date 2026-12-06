// Mesh building helpers
import * as THREE from 'three';
import { signedArea } from '../core/math.js';

export class MeshBuilder {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.b = [];
  }
  tri(a, b, c, ua, ub, uc, col, id, nrm) {
    let nx;
    let ny;
    let nz;
    if (nrm) {
      [nx, ny, nz] = nrm;
    } else {
      const ux = b[0] - a[0];
      const uy = b[1] - a[1];
      const uz = b[2] - a[2];
      const vx = c[0] - a[0];
      const vy = c[1] - a[1];
      const vz = c[2] - a[2];
      nx = uy * vz - uz * vy;
      ny = uz * vx - ux * vz;
      nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
    }
    this.p.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) {
      this.n.push(nx, ny, nz);
      this.c.push(col[0], col[1], col[2]);
      this.b.push(id);
    }
    this.u.push(...ua, ...ub, ...uc);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('bid', new THREE.Float32BufferAttribute(this.b, 1));
    g.computeBoundingSphere();
    return g;
  }
}

export const buckets = new Map();
export const bucket = k => {
  let a = buckets.get(k);
  if (!a) {
    a = new MeshBuilder();
    buckets.set(k, a);
  }
  return a;
};
const TILE_SIZE = 400;
const HOUSE_TYPES = new Set([
  'house',
  'detached',
  'semidetached_house',
  'garage',
  'garages',
  'shed',
  'carport',
  'residential',
  'terrace',
  'hut',
  'cabin',
  'apartments',
]);

export function groupOf(b) {
  const [x, z] = b._c;
  const campus = x > -1080 && x < 470 && z > -640 && z < 1320;
  if (
    /^(university|dormitory|college|stadium|part)$/.test(b.t) ||
    (campus && !HOUSE_TYPES.has(b.t)) ||
    /Virginia Tech/.test(b.n || '')
  ) {
    return 'vt';
  }
  return 't' + Math.floor(x / TILE_SIZE) + '_' + Math.floor(z / TILE_SIZE);
}

export const toRgb = hex => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross3 = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const UV_SCALE = { py: 5.2, mb: 2.4, hk: 4.2, bk: 5.6, lm: 5, pv: 4, cp: 4, rf: 14, rs: 6 };

export function addQuad(key, A, B, C, Q, n, cc, id, uv01) {
  const k = key.split('|')[0];
  const S = UV_SCALE[k] || 4;
  const vert = Math.abs(n[1]) < 0.5;
  const tx = vert ? -n[2] : 1;
  const tz = vert ? n[0] : 0;
  const uv = uv01 ? null : p => (vert ? [(p[0] * tx + p[2] * tz) / S, p[1] / S] : [p[0] / S, p[2] / S]);
  const U = uv01
    ? [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]
    : [A, B, C, Q].map(uv);
  const c = cross3(sub3(B, A), sub3(C, A));
  const f = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] >= 0;
  const a = bucket(key);
  if (f) {
    a.tri(A, B, C, U[0], U[1], U[2], cc, id, n);
    a.tri(A, C, Q, U[0], U[2], U[3], cc, id, n);
  } else {
    a.tri(A, C, B, U[0], U[2], U[1], cc, id, n);
    a.tri(A, Q, C, U[0], U[3], U[2], cc, id, n);
  }
}

export function addTriangle(key, A, B, C, n, cc, id) {
  const S = UV_SCALE[key.split('|')[0]] || 4;
  const vert = Math.abs(n[1]) < 0.5;
  const uv = p => (vert ? [(p[0] * -n[2] + p[2] * n[0]) / S, p[1] / S] : [p[0] / S, p[2] / S]);
  const c = cross3(sub3(B, A), sub3(C, A));
  if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] >= 0) {
    bucket(key).tri(A, B, C, uv(A), uv(B), uv(C), cc, id, n);
  } else {
    bucket(key).tri(A, C, B, uv(A), uv(C), uv(B), cc, id, n);
  }
}

// Box in a local frame, where fr(a, b) returns [x, z]
export function addBox(key, fr, a0, a1, b0, b1, y0, y1, cc, id, topKey) {
  const p = [fr(a0, b0), fr(a1, b0), fr(a1, b1), fr(a0, b1)];
  const mx = (p[0][0] + p[2][0]) / 2;
  const mz = (p[0][1] + p[2][1]) / 2;
  for (let i = 0; i < 4; i++) {
    const q = p[i];
    const w = p[(i + 1) % 4];
    let nx = w[1] - q[1];
    let nz = -(w[0] - q[0]);
    const l = Math.hypot(nx, nz) || 1;
    nx /= l;
    nz /= l;
    if (((q[0] + w[0]) / 2 - mx) * nx + ((q[1] + w[1]) / 2 - mz) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    addQuad(key, [q[0], y0, q[1]], [w[0], y0, w[1]], [w[0], y1, w[1]], [q[0], y1, q[1]], [nx, 0, nz], cc, id);
  }
  addQuad(topKey || key, ...p.map(([x, z]) => [x, y1, z]), [0, 1, 0], cc, id);
  if (y0 > -1e8) {
    addQuad(key, ...p.map(([x, z]) => [x, y0, z]), [0, -1, 0], cc, id);
  }
}

// Upright textured panel, such as a window or door
export function addPanel(key, fr, a, b, w, y0, y1, dir, cc, id) {
  const q = fr(a - (w / 2) * dir, b);
  const e = fr(a + (w / 2) * dir, b);
  const o = fr(a, b + dir);
  const m = fr(a, b);
  const n = [o[0] - m[0], 0, o[1] - m[1]];
  const l = Math.hypot(n[0], n[2]);
  n[0] /= l;
  n[2] /= l;
  const right = [-n[2] * -1, n[0] * -1];
  const s = (e[0] - q[0]) * right[0] + (e[1] - q[1]) * right[1];
  const [L, Rr] = s >= 0 ? [q, e] : [e, q];
  addQuad(key, [L[0], y0, L[1]], [Rr[0], y0, Rr[1]], [Rr[0], y1, Rr[1]], [L[0], y1, L[1]], n, cc, id, true);
}

export function insetPolygon(p, d) {
  const s = signedArea(p) > 0 ? 1 : -1;
  const n = p.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n];
    const b = p[i];
    const c = p[(i + 1) % n];
    const x1 = b[0] - a[0];
    const z1 = b[1] - a[1];
    const x2 = c[0] - b[0];
    const z2 = c[1] - b[1];
    const l1 = Math.hypot(x1, z1) || 1;
    const l2 = Math.hypot(x2, z2) || 1;
    let nx = -(z1 / l1 + z2 / l2) * s;
    let nz = (x1 / l1 + x2 / l2) * s;
    const l = Math.hypot(nx, nz) || 1;
    nx /= l;
    nz /= l;
    const k = Math.min(2.2, 1 / Math.max(0.25, ((nx * -z1) / l1 + (nz * x1) / l1) * s));
    out.push([b[0] + nx * d * k, b[1] + nz * d * k]);
  }
  return out;
}
