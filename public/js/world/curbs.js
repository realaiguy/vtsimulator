// Curbs
import * as THREE from 'three';
import { toPoints } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { campus } from './data.js';
import { groundHeight } from './heights.js';
import { scene } from '../core/renderer.js';
import { MeshBuilder, toRgb } from './geometry.js';
import { CELL_SIZE, cellKey, inBuilding } from './collision.js';

{
  const accC = new MeshBuilder();
  const cc = toRgb('#c4beb3');
  const VEHK = new Set([
    'primary',
    'secondary',
    'tertiary',
    'residential',
    'unclassified',
    'primary_link',
    'secondary_link',
    'tertiary_link',
    'living_street',
  ]);
  const seg2 = new Map();
  campus.R.forEach((rd, ri) => {
    if (!VEHK.has(rd.k) && rd.k !== 'service') {
      return;
    }
    const p = rd.p;
    for (let i = 0; i < p.length - 2; i += 2) {
      const i0 = Math.floor(Math.min(p[i], p[i + 2]) / CELL_SIZE);
      const i1 = Math.floor(Math.max(p[i], p[i + 2]) / CELL_SIZE);
      const j0 = Math.floor(Math.min(p[i + 1], p[i + 3]) / CELL_SIZE);
      const j1 = Math.floor(Math.max(p[i + 1], p[i + 3]) / CELL_SIZE);
      for (let a = i0; a <= i1; a++) {
        for (let c = j0; c <= j1; c++) {
          const k = cellKey(a, c);
          if (!seg2.has(k)) {
            seg2.set(k, []);
          }
          seg2.get(k).push([p[i], p[i + 1], p[i + 2], p[i + 3], rd.w / 2, ri]);
        }
      }
    }
  });
  const onOther = (x, z, ri) => {
    const l = seg2.get(cellKey(Math.floor(x / CELL_SIZE), Math.floor(z / CELL_SIZE)));
    if (!l) {
      return false;
    }
    for (const [ax, az, bx, bz, hw, r2] of l) {
      if (r2 === ri) {
        continue;
      }
      const dx = bx - ax;
      const dz = bz - az;
      const L = dx * dx + dz * dz || 1;
      let t = ((x - ax) * dx + (z - az) * dz) / L;
      t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < hw + 0.6) {
        return true;
      }
    }
    return false;
  };
  const quad = (A, B, C, Q, n) => {
    const ux = B[0] - A[0];
    const uy = B[1] - A[1];
    const uz = B[2] - A[2];
    const vx = C[0] - A[0];
    const vy = C[1] - A[1];
    const vz = C[2] - A[2];
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) {
      accC.tri(A, C, B, [0, 0], [1, 1], [1, 0], cc, -1, n);
      accC.tri(A, Q, C, [0, 0], [0, 1], [1, 1], cc, -1, n);
    } else {
      accC.tri(A, B, C, [0, 0], [1, 0], [1, 1], cc, -1, n);
      accC.tri(A, C, Q, [0, 0], [1, 1], [0, 1], cc, -1, n);
    }
  };
  campus.R.forEach((rd, ri) => {
    if (!VEHK.has(rd.k) || rd.br) {
      return;
    }
    const p = toPoints(rd.p);
    for (const s of [1, -1]) {
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i];
        const b = p[i + 1];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.2) {
          continue;
        }
        const nx = (-(b[1] - a[1]) / L) * s;
        const nz = ((b[0] - a[0]) / L) * s;
        const off = rd.w / 2;
        const n = Math.max(1, Math.ceil(L / 5));
        for (let k = 0; k < n; k++) {
          const t0 = k / n;
          const t1 = (k + 1) / n;
          const x0 = a[0] + (b[0] - a[0]) * t0 + nx * off;
          const z0 = a[1] + (b[1] - a[1]) * t0 + nz * off;
          const x1 = a[0] + (b[0] - a[0]) * t1 + nx * off;
          const z1 = a[1] + (b[1] - a[1]) * t1 + nz * off;
          const mxp = (x0 + x1) / 2;
          const mzp = (z0 + z1) / 2;
          if (onOther(mxp, mzp, ri) || inBuilding(mxp, mzp) >= 0) {
            continue;
          }
          const y0 = groundHeight(x0, z0);
          const y1 = groundHeight(x1, z1);
          const h = 0.16;
          const w = 0.3;
          const I0 = [x0, y0 + h, z0];
          const I1 = [x1, y1 + h, z1];
          const O0 = [x0 + nx * w, y0 + h, z0 + nz * w];
          const O1 = [x1 + nx * w, y1 + h, z1 + nz * w];
          quad([x0, y0 - 0.1, z0], [x1, y1 - 0.1, z1], I1, I0, [-nx, 0, -nz]);
          quad(I0, I1, O1, O0, [0, 1, 0]);
          quad([O0[0], y0 - 0.1, O0[2]], [O1[0], y1 - 0.1, O1[2]], O1, O0, [nx, 0, nz]);
        }
      }
    }
  });
  if (accC.p.length) {
    const m = new THREE.Mesh(accC.geo(), new Toon({ color: 0xffffff, vertexColors: true }));
    m.receiveShadow = true;
    scene.add(m);
  }
}
