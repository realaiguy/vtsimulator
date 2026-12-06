// April 16 Memorial and stone walls
import { toPoints } from '../../core/math.js';
import { campus } from '../data.js';
import { groundHeight } from '../heights.js';
import { addBox } from '../geometry.js';
import { LIMESTONE } from '../buildings.js';
import { WHITE } from './shared.js';

{
  const arc = [
    [-81.9, -95.8],
    [-81.1, -92.4],
    [-81.5, -88.8],
    [-83.2, -85.6],
    [-86.3, -83],
    [-90, -82.3],
    [-94.2, -83.4],
  ];
  const cum = [0];
  for (let i = 1; i < arc.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(arc[i][0] - arc[i - 1][0], arc[i][1] - arc[i - 1][1]));
  }
  for (let k = 0; k < 32; k++) {
    const s = ((k + 0.5) / 32) * cum[cum.length - 1];
    let i = 1;
    while (cum[i] < s) {
      i++;
    }
    const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1]);
    const x = arc[i - 1][0] + (arc[i][0] - arc[i - 1][0]) * t;
    const z = arc[i - 1][1] + (arc[i][1] - arc[i - 1][1]) * t;
    const a = Math.atan2(arc[i][1] - arc[i - 1][1], arc[i][0] - arc[i - 1][0]);
    const c = Math.cos(a);
    const q = Math.sin(a);
    const y = groundHeight(x, z);
    addBox(
      'hk|vt',
      (u, v) => [x + u * c - v * q, z + u * q + v * c],
      -0.19,
      0.19,
      -0.15,
      0.15,
      y - 0.2,
      y + 0.34,
      WHITE,
      -1,
    );
  }
}

for (const l of campus.L) {
  if (l.k === 'wall') {
    const p = toPoints(l.p);
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1];
      const b = p[i];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.2) {
        continue;
      }
      const n = Math.max(1, Math.ceil(L / 6));
      const dx = (b[0] - a[0]) / L;
      const dz = (b[1] - a[1]) / L;
      const f = (s, o) => [a[0] + dx * s - dz * o, a[1] + dz * s + dx * o];
      for (let k = 0; k < n; k++) {
        const s0 = (k * L) / n;
        const s1 = ((k + 1) * L) / n;
        const y = Math.max(groundHeight(...f(s0, 0)), groundHeight(...f(s1, 0)));
        addBox('hk|vt', f, s0, s1, -0.25, 0.25, y - 1.4, y + 0.75, WHITE, -1);
        addBox('lm|vt', f, s0 - 0.08, s1 + 0.08, -0.36, 0.36, y + 0.75, y + 0.93, LIMESTONE, -1);
      }
    }
  }
}
