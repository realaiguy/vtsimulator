// War Memorial Chapel
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../../core/math.js';
import { Toon } from '../../core/toon.js';
import { CHAPEL } from '../data.js';
import { groundHeight } from '../heights.js';
import { addBox, addPanel, addQuad, addTriangle, toRgb } from '../geometry.js';
import { LIMESTONE } from '../buildings.js';
import { WHITE, landmarkMeshes } from './shared.js';

export const walkBlocks = [];
export let memorialCourt = null;

export function buildChapel(b, id) {
  const fr = CHAPEL.P;
  const Y = 629.95;
  const G = 622.6;
  const V = (t, w, y) => {
    const q = fr(t, w);
    return [q[0], y, q[1]];
  };
  const u = CHAPEL.u;
  const half = t => 7.65 + (3.85 * t) / 20.5;
  const arc = [];
  for (let k = 0; k <= 24; k++) {
    const w = 18 - (36 * k) / 24;
    arc.push([21.5 + 2.7 * (1 - (w / 18) ** 2), w]);
  }
  const out = [[0, 7.65], [20.5, 11.5], ...arc, [20.5, -11.5], [0, -7.65]];
  b.p = out.flatMap(([t, w]) => fr(t, w));
  b._p = out.map(([t, w]) => fr(t, w));
  b._c = fr(15, 0);
  b._top = Y + 10.6;
  b._tag = fr(8, 0);
  b._court = true;
  const tri = THREE.ShapeUtils.triangulateShape(
    out.map(([t, w]) => new THREE.Vector2(t, w)),
    [],
  );
  for (const [i, j, k] of tri) {
    addTriangle('pv|vt', V(...out[i], Y), V(...out[j], Y), V(...out[k], Y), [0, 1, 0], WHITE, id);
  }

  const edge = (p0, p1, par) => {
    const a = fr(...p0);
    const c = fr(...p1);
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    let nx = (c[1] - a[1]) / L;
    let nz = -(c[0] - a[0]) / L;
    const ctr = fr(14, 0);
    if ((a[0] - ctr[0]) * nx + (a[1] - ctr[1]) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const d = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
    const f2 = (s, o) => [a[0] + d[0] * s + nx * o, a[1] + d[1] * s + nz * o];
    addQuad(
      'hk|vt',
      [a[0], G, a[1]],
      [c[0], G, c[1]],
      [c[0], Y, c[1]],
      [a[0], Y, a[1]],
      [nx, 0, nz],
      WHITE,
      id,
    );
    if (par) {
      addBox('hk|vt', f2, -0.0, L, -0.45, 0, Y, Y + 0.62, WHITE, id);
      addBox('lm|vt', f2, -0.12, L + 0.12, -0.6, 0.15, Y + 0.62, Y + 0.9, LIMESTONE, id);
    }
    return f2;
  };
  edge([0, -7.65], [0, 7.65], true);
  edge([0, 7.65], [20.5, 11.5], true);
  edge([0, -7.65], [20.5, -11.5], true);
  edge([20.5, 11.5], [21.5, 18], true);
  edge([20.5, -11.5], [21.5, -18], true);

  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 24; i++) {
      const o0 = k * 0.45;
      const o1 = (k + 1) * 0.45;
      const y = Y - 0.17 * k;
      const A = arc[i];
      const B = arc[i + 1];
      addQuad(
        'lm|vt',
        V(A[0] + o0, A[1], y),
        V(B[0] + o0, B[1], y),
        V(B[0] + o1, B[1], y),
        V(A[0] + o1, A[1], y),
        [0, 1, 0],
        LIMESTONE,
        id,
      );
      addQuad(
        'lm|vt',
        V(A[0] + o1, A[1], y),
        V(B[0] + o1, B[1], y),
        V(B[0] + o1, B[1], y - (k === 2 ? 1.6 : 0.17)),
        V(A[0] + o1, A[1], y - (k === 2 ? 1.6 : 0.17)),
        [u[0], 0, u[1]],
        LIMESTONE.map(v => v * 0.92),
        id,
      );
    }
  }

  const gy = 624.75;
  const front = (a, o) => fr(-o, a);
  addBox('lm|vt', front, -2.7, 2.7, -0.2, 0.3, gy - 1, gy + 3.75, LIMESTONE, id);
  addPanel('wd|vt', front, 0, 0.34, 4.9, gy, gy + 3.55, 1, WHITE, id);
  for (const s of [-1, 1]) {
    addBox(
      'cp|vt',
      front,
      s * 3.75 - 0.5,
      s * 3.75 + 0.5,
      0.02,
      0.14,
      gy + 1,
      gy + 2.2,
      [0.12, 0.12, 0.12],
      id,
    );
    addBox(
      'cp|vt',
      front,
      s * 3.75 - 0.4,
      s * 3.75 + 0.4,
      0.12,
      0.16,
      gy + 1.1,
      gy + 2.1,
      [0.8, 0.82, 0.8],
      id,
    );
  }
  addQuad(
    'pv|vt',
    V(-11.6, -8.6, gy + 0.04),
    V(-11.6, 8.6, gy + 0.04),
    V(0, 7.65, gy + 0.04),
    V(0, -7.65, gy + 0.04),
    [0, 1, 0],
    [1.25, 1.22, 1.15],
    id,
  );
  addBox('lm|vt', front, -7.75, 7.75, -0.1, 0.08, gy - 1, gy + 0.35, LIMESTONE, id);
  for (const s of [-1, 1]) {
    for (const t of [7, 13]) {
      const sf = (a, o) => fr(a, s * (half(a) + o));
      addPanel('gw|vt', sf, t, 0.08, 1.3, 626.4, 627.9, 1, WHITE, id);
    }
  }

  const TT = [5.5, 10.1, 14.6, 19.2];
  const figs = [];
  const STONEW = [1, 1, 1];
  for (const s of [1, -1]) {
    TT.forEach((t, k) => {
      const w = s * (7.2 + (t - 5.5) * 0.15);
      addBox('py|vt', fr, t - 0.6, t + 0.6, w - 1.5, w + 1.5, G, Y + 9.5, STONEW, id);
      addBox('py|vt', fr, t - 0.66, t + 0.66, w - 1.56, w + 1.56, G, Y + 0.3, [0.92, 0.92, 0.92], id);
      walkBlocks.push([t - 0.95, t + 0.95, w - 1.85, w + 1.85]);

      const g = [];
      const add = (geo, x, y, z, rx = 0, rz = 0) => {
        if (rx) {
          geo.rotateX(rx);
        }
        if (rz) {
          geo.rotateZ(rz);
        }
        geo.translate(x, y, z);
        g.push(geo.index ? geo.toNonIndexed() : geo);
      };
      const nF = k === 3 ? 2 : 1;
      const raised = s > 0 && k === 1;
      add(new THREE.BoxGeometry(nF > 1 ? 1.45 : 0.85, 0.2, 0.5), 0, 0.1, 0.22);
      add(new THREE.BoxGeometry(nF > 1 ? 1.2 : 0.6, 1.7, 0.2), 0, 1, 0.06);
      for (let f = 0; f < nF; f++) {
        const x = nF > 1 ? (f ? 0.34 : -0.34) : 0;
        const lean = nF > 1 ? (f ? 0.07 : -0.07) : 0;
        for (const q of [-0.12, 0.12]) {
          add(new THREE.CylinderGeometry(0.14, 0.1, 1.15, 9), x + q, 0.76, 0.24, q > 0 ? -0.06 : 0.04);
          add(new THREE.BoxGeometry(0.15, 0.1, 0.3), x + q, 0.24, 0.32);
        }
        add(new THREE.CylinderGeometry(0.19, 0.22, 0.3, 10).scale(1, 1, 0.8), x, 1.36, 0.24);
        add(new THREE.CylinderGeometry(0.3, 0.19, 0.62, 12).scale(1, 1, 0.7), x, 1.78, 0.26, 0, lean);
        add(new THREE.SphereGeometry(0.3, 12, 8).scale(1.08, 0.42, 0.74), x - lean, 2.08, 0.26);
        add(new THREE.CylinderGeometry(0.075, 0.1, 0.16, 8), x - lean, 2.24, 0.27);
        add(new THREE.SphereGeometry(0.145, 14, 10).scale(0.88, 1.2, 1), x - lean * 1.4, 2.42, 0.28);
        for (const q of [-1, 1]) {
          if (raised && q > 0) {
            add(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 8), x + 0.46, 2.48, 0.28, 0, -0.3);
            add(new THREE.SphereGeometry(0.09, 8, 6), x + 0.6, 2.95, 0.28);
          } else {
            add(new THREE.CylinderGeometry(0.095, 0.08, 0.46, 8), x + q * 0.34, 1.84, 0.28, 0, q * 0.14);
            add(new THREE.CylinderGeometry(0.08, 0.065, 0.46, 8), x + q * 0.3, 1.46, 0.4, -0.75, -q * 0.3);
          }
        }
      }
      const m = mergeGeometries(
        g.map(q => {
          for (const a of Object.keys(q.attributes)) {
            if (!['position', 'normal', 'uv'].includes(a)) {
              q.deleteAttribute(a);
            }
          }
          return q;
        }),
      );
      m.rotateY(Math.atan2(u[0], u[1]));
      const q = fr(t + 0.6, w - s * 0.75);
      m.translate(q[0], Y + 0.95, q[1]);
      m.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(
          new Array(m.attributes.position.count).fill(0).flatMap(() => [0.78, 0.76, 0.72]),
          3,
        ),
      );
      figs.push(m);
    });
  }
  landmarkMeshes.push([mergeGeometries(figs), new Toon({ color: 0xd8cfbf, vertexColors: true })]);

  addBox('lm|vt', fr, 2.6, 5.4, -2.1, 2.1, Y, Y + 0.16, LIMESTONE, id);
  addBox('mb|vt', fr, 3.3, 4.7, -1.15, 1.15, Y + 0.16, Y + 1.32, [1, 1, 1], id);
  walkBlocks.push([2.9, 5.1, -1.6, 1.6]);

  for (const s of [-1, 1]) {
    const hg = (a, o) => fr(a, s * (half(Math.max(0, a)) + o));
    for (let a = -1; a < 22; a += 2) {
      if (a > 15) {
        break;
      }
      const q = hg(a, 2.8);
      const y = groundHeight(...q);
      addBox(
        'cp|vt',
        hg,
        a,
        a + 2,
        2.3,
        3.3,
        y - 0.6,
        y + 0.75,
        toRgb(['#39522b', '#415c30', '#344b28'][((a + 30) % 3) | 0]),
        id,
      );
    }
  }
  {
    const r = rng(61);
    const G1 = [];
    for (let i = 0; i < 190; i++) {
      const w = -8 + 16 * r();
      const t = -13.4 - r() * 1.3;
      const q = fr(t, w);
      const g = new THREE.IcosahedronGeometry(0.13 + r() * 0.14, 0);
      g.translate(q[0], groundHeight(...q) + 0.16 + r() * 0.14, q[1]);
      const c = toRgb(r() < 0.45 ? '#861F41' : r() < 0.7 ? '#E5751F' : '#4c6a34');
      g.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(
          new Array(g.attributes.position.count).fill(0).flatMap(() => c),
          3,
        ),
      );
      G1.push(g);
    }
    landmarkMeshes.push([mergeGeometries(G1), new Toon({ vertexColors: true })]);
  }
  memorialCourt = { id, Y, poly: b._p };
}
