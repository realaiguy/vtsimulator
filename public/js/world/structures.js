// Bridges, walls, hedges and stairs
import * as THREE from 'three';
import { toPoints } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { campus } from './data.js';
import { groundHeight } from './heights.js';
import { scene } from '../core/renderer.js';
import { PATH_COLORS } from './painting.js';
import { MeshBuilder, toRgb } from './geometry.js';

{
  const acc = new MeshBuilder();
  const con = [0.78, 0.76, 0.72];
  for (const rd of campus.R) {
    if (rd.br) {
      const p = toPoints(rd.p);
      const h0 = groundHeight(...p[0]) + 0.4;
      const h1 = groundHeight(...p[p.length - 1]) + 0.4;
      let L = 0;
      let tot = 0;
      for (let i = 1; i < p.length; i++) {
        tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      }
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1];
        const b = p[i];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.1) {
          continue;
        }
        const ya = h0 + ((h1 - h0) * L) / tot;
        L += l;
        const yb = h0 + ((h1 - h0) * L) / tot;
        const nx = ((-(b[1] - a[1]) / l) * rd.w) / 2;
        const nz = (((b[0] - a[0]) / l) * rd.w) / 2;
        const A0 = [a[0] + nx, ya, a[1] + nz];
        const A1 = [a[0] - nx, ya, a[1] - nz];
        const B0 = [b[0] + nx, yb, b[1] + nz];
        const B1 = [b[0] - nx, yb, b[1] - nz];
        const tc = PATH_COLORS[rd.k] ? toRgb(PATH_COLORS[rd.k]) : toRgb('#45474a');
        acc.tri(A0, B0, A1, [0, 0], [1, 0], [0, 1], tc, -1);
        acc.tri(A1, B0, B1, [0, 1], [1, 0], [1, 1], tc, -1);
        for (const s of [1, -1]) {
          const a2 = [a[0] + nx * s, ya, a[1] + nz * s];
          const b2 = [b[0] + nx * s, yb, b[1] + nz * s];
          acc.tri(a2, [a2[0], ya + 1.1, a2[2]], b2, [0, 0], [0, 1], [1, 0], con, -1);
          acc.tri(b2, [a2[0], ya + 1.1, a2[2]], [b2[0], yb + 1.1, b2[2]], [1, 0], [0, 1], [1, 1], con, -1);
          acc.tri(a2, b2, [a2[0], ya - 1.2, a2[2]], [0, 0], [1, 0], [0, 1], con, -1);
          acc.tri(b2, [b2[0], yb - 1.2, b2[2]], [a2[0], ya - 1.2, a2[2]], [1, 0], [1, 1], [0, 1], con, -1);
        }
      }
    }
  }
  for (const l of campus.L) {
    if (l.k === 'hedge') {
      const p = toPoints(l.p);
      const hgt = l.k === 'wall' ? 1.1 : 1.4;
      const w = l.k === 'wall' ? 0.5 : 1.1;
      const c = l.k === 'wall' ? toRgb('#9c958b') : toRgb('#3f5a2e');
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1];
        const b = p[i];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.2) {
          continue;
        }
        const nx = ((-(b[1] - a[1]) / L) * w) / 2;
        const nz = (((b[0] - a[0]) / L) * w) / 2;
        const ya = groundHeight(...a) - 0.3;
        const yb = groundHeight(...b) - 0.3;
        for (const s of [1, -1]) {
          const a2 = [a[0] + nx * s, ya, a[1] + nz * s];
          const b2 = [b[0] + nx * s, yb, b[1] + nz * s];
          if (s > 0) {
            acc.tri(a2, b2, [a2[0], ya + hgt, a2[2]], [0, 0], [1, 0], [0, 1], c, -1);
            acc.tri(b2, [b2[0], yb + hgt, b2[2]], [a2[0], ya + hgt, a2[2]], [1, 0], [1, 1], [0, 1], c, -1);
          } else {
            acc.tri(a2, [a2[0], ya + hgt, a2[2]], b2, [0, 0], [0, 1], [1, 0], c, -1);
            acc.tri(b2, [a2[0], ya + hgt, a2[2]], [b2[0], yb + hgt, b2[2]], [1, 0], [0, 1], [1, 1], c, -1);
          }
        }
        acc.tri(
          [a[0] + nx, ya + hgt, a[1] + nz],
          [b[0] + nx, yb + hgt, b[1] + nz],
          [a[0] - nx, ya + hgt, a[1] - nz],
          [0, 0],
          [1, 0],
          [0, 1],
          c,
          -1,
        );
        acc.tri(
          [a[0] - nx, ya + hgt, a[1] - nz],
          [b[0] + nx, yb + hgt, b[1] + nz],
          [b[0] - nx, yb + hgt, b[1] - nz],
          [0, 1],
          [1, 0],
          [1, 1],
          c,
          -1,
        );
      }
    }
  }
  if (acc.p.length) {
    const m = new THREE.Mesh(acc.geo(), new Toon({ vertexColors: true, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
}
{
  const T = [];
  for (const rd of campus.R) {
    if (rd.k === 'steps') {
      const p = toPoints(rd.p);
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1];
        const b = p[i];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.6) {
          continue;
        }
        const n = Math.min(60, Math.max(2, Math.round(L / 0.42)));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const x = a[0] + (b[0] - a[0]) * t;
          const z = a[1] + (b[1] - a[1]) * t;
          T.push([x, groundHeight(x, z) + 0.09, z, Math.atan2(b[1] - a[1], b[0] - a[0]), L / n + 0.05, rd.w]);
        }
      }
    }
  }
  const g = new THREE.BoxGeometry(1, 0.5, 1);
  g.translate(0, -0.25, 0);
  const im = new THREE.InstancedMesh(g, new Toon({ color: 0xb7b1a4 }), T.length);
  const d = new THREE.Object3D();
  T.forEach(([x, y, z, a, l, w], k) => {
    d.position.set(x, y, z);
    d.rotation.set(0, -a, 0);
    d.scale.set(l * 0.86, 1, w);
    d.updateMatrix();
    im.setMatrixAt(k, d.matrix);
  });
  im.receiveShadow = true;
  im.castShadow = true;
  scene.add(im);
}
