// Lane Stadium
import * as THREE from 'three';
import { Toon } from '../../core/toon.js';
import { groundHeight } from '../heights.js';
import { addBox, toRgb } from '../geometry.js';
import { FIELD_CENTER, buildings, standTop } from '../buildings.js';
import { landmarkMeshes } from './shared.js';

{
  const st = buildings.find(b => b.c === 'stand' && b._sk === 'w');
  const es = buildings.find(b => b.c === 'stand' && b._sk === 'e');
  if (st) {
    const id = buildings.indexOf(st);
    const Y = st.b;
    const fr = (a, o) => [243 + o, 834 + a];
    const cream = toRgb('#d9d4c8');
    const band = (a0, a1, o0, o1, y0, y1) => {
      addBox('cp|vt', fr, a0, a1, o0, o1, Y + y0, Y + y1, cream, id, 'rf|vt');
      for (let y = y0 + 1.2; y < y1 - 2; y += 4.2) {
        addBox('cp|vt', fr, a0 + 1, a1 - 1, o1 - 0.05, o1 + 0.12, Y + y, Y + y + 2.1, [0.13, 0.16, 0.2], id);
        addBox('cp|vt', fr, a0 + 1, a1 - 1, o0 - 0.12, o0 + 0.05, Y + y, Y + y + 1.6, [0.16, 0.19, 0.23], id);
      }
    };
    band(-66, 62, 3, 17, 24, 42);
    band(-34, 44, -4, 9, 4, 44);
    band(-34, 44, 9, 21, 25, 44.5);
    addBox('cp|vt', fr, -66, 62, 3, 4, Y - 2, Y + 25, toRgb('#c9c2b4'), id);
    for (let a = -64; a <= 60; a += 8) {
      if (Math.abs(a) > 34) {
        addBox('cp|vt', fr, a - 0.6, a + 0.6, 1.5, 4, Y - 2, Y + 25, cream, id);
      }
    }
    for (const a of [-37, 36]) {
      addBox('cp|vt', fr, a - 3.5, a + 3.5, -10, -2, Y - 2, Y + 46, toRgb('#c7bfb0'), id, 'rf|vt');
    }
    st._top = Y + 46;
  }
  if (es) {
    const id = buildings.indexOf(es);
    const rim = es._p.slice(-13);
    for (let i = 0; i < rim.length - 1; i++) {
      const a = rim[i];
      const c = rim[i + 1];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L > 30) {
        continue;
      }
      for (let t = 0; t < L; t += 6) {
        const x = a[0] + ((c[0] - a[0]) * t) / L;
        const z = a[1] + ((c[1] - a[1]) * t) / L;
        const y = standTop(es, x, z);
        addBox(
          'cp|vt',
          (p, q) => [x + p, z + q],
          -0.35,
          0.35,
          -0.35,
          0.35,
          y - 0.5,
          y + 5.5,
          [0.86, 0.87, 0.88],
          id,
        );
      }
      const d = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
      const y = Math.min(standTop(es, ...a), standTop(es, ...c));
      for (const h of [2.4, 5.2]) {
        addBox(
          'cp|vt',
          (p, q) => [a[0] + d[0] * p - d[1] * q, a[1] + d[1] * p + d[0] * q],
          0,
          L,
          -0.2,
          0.2,
          y + h,
          y + h + 0.4,
          [0.86, 0.87, 0.88],
          id,
        );
      }
    }
  }
}

export const floodMat = new Toon({ color: 0xdddddd, emissive: 0xeef4ff, emissiveIntensity: 0 });

for (const [x, z] of [
  [300, 765],
  [300, 900],
  [392, 770],
  [392, 892],
]) {
  const y = groundHeight(x, z);
  const pg = new THREE.CylinderGeometry(0.35, 0.7, 52, 8);
  pg.translate(x, y + 26, z);
  landmarkMeshes.push([pg, new Toon({ color: 0xb9bdc0 })]);
  const h = new THREE.BoxGeometry(1, 4.5, 8);
  h.rotateY(Math.atan2(FIELD_CENTER[0] - x, FIELD_CENTER[1] - z) - Math.PI / 2);
  h.translate(x, y + 52, z);
  landmarkMeshes.push([h, floodMat]);
}
