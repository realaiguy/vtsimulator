// Torgersen Bridge
import { BRIDGE } from '../data.js';
import { addBox, addPanel, addQuad, toRgb } from '../geometry.js';
import { LIMESTONE } from '../buildings.js';
import { WHITE } from './shared.js';

export function buildBridge(b, id) {
  const { o0, o1, i0, i1, top, road } = BRIDGE;
  const N = 40;
  const arch = s => road + 2.2 + 3.9 * (1 - (2 * s - 1) ** 2);
  const mid = [(o0[0] + i1[0]) / 2, (o0[1] + i1[1]) / 2];
  for (const [p0, p1] of [
    [o0, o1],
    [i0, i1],
  ]) {
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const dx = (p1[0] - p0[0]) / L;
    const dz = (p1[1] - p0[1]) / L;
    let nx = dz;
    let nz = -dx;
    if ((p0[0] + (dx * L) / 2 - mid[0]) * nx + (p0[1] + (dz * L) / 2 - mid[1]) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const n = [nx, 0, nz];
    const fr = (a, o) => [p0[0] + dx * a + nx * o, p0[1] + dz * a + nz * o];
    const X = (a, o, y) => {
      const q = fr(a, o);
      return [q[0], y, q[1]];
    };
    for (let k = 0; k < N; k++) {
      const a = (k / N) * L;
      const c = ((k + 1) / N) * L;
      const ya = arch(k / N);
      const yc = arch((k + 1) / N);
      addQuad('hk|vt', X(a, 0, ya), X(c, 0, yc), X(c, 0, top), X(a, 0, top), n, WHITE, id);
      addQuad(
        'lm|vt',
        X(a, 0.14, ya - 0.05),
        X(c, 0.14, yc - 0.05),
        X(c, 0.14, yc + 0.85),
        X(a, 0.14, ya + 0.85),
        n,
        LIMESTONE,
        id,
      );
      addQuad(
        'lm|vt',
        X(a, 0, ya - 0.05),
        X(c, 0, yc - 0.05),
        X(c, 0.14, yc - 0.05),
        X(a, 0.14, ya - 0.05),
        [0, -1, 0],
        LIMESTONE,
        id,
      );
      addQuad(
        'lm|vt',
        X(a, 0, ya + 0.85),
        X(c, 0, yc + 0.85),
        X(c, 0.14, yc + 0.85),
        X(a, 0.14, ya + 0.85),
        [0, 1, 0],
        LIMESTONE,
        id,
      );
    }
    addBox('lm|vt', fr, 0, L, -0.4, 0.16, top - 2, top + 0.7, LIMESTONE, id);
    addBox('lm|vt', fr, 0, L, -0.1, 0.3, top - 2.2, top - 1.95, LIMESTONE, id);
    addBox('lm|vt', fr, 0, L, -0.4, 0.28, top + 0.7, top + 0.95, LIMESTONE, id);
    const nw = 11;
    for (let k = 0; k < nw; k++) {
      const a = ((k + 0.5) * L) / nw;
      addPanel('gw|vt', fr, a, 0.1, 2.5, road + 7.1, top - 2.25, 1, WHITE, id);
      addBox('lm|vt', fr, a - 1.1, a + 1.1, 0.15, 0.22, top - 1.5, top - 0.3, [0.86, 0.83, 0.78], id);
    }
    for (let k = 0; k <= nw; k++) {
      const a = (k * L) / nw;
      addBox('lm|vt', fr, a - 0.3, a + 0.3, -0.1, 0.32, top - 2, top + 1.2, LIMESTONE, id);
    }
    for (const a of [0.6, L - 0.6]) {
      addBox('lm|vt', fr, a - 0.6, a + 0.6, -0.1, 0.4, arch(0) - 3, top + 0.7, LIMESTONE, id);
    }
  }
  for (let k = 0; k < N; k++) {
    const L2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const a = L2(o0, o1, k / N);
    const c = L2(o0, o1, (k + 1) / N);
    const f = L2(i0, i1, (k + 1) / N);
    const g = L2(i0, i1, k / N);
    const ya = arch(k / N);
    const yc = arch((k + 1) / N);
    addQuad(
      'cp|vt',
      [a[0], ya, a[1]],
      [c[0], yc, c[1]],
      [f[0], yc, f[1]],
      [g[0], ya, g[1]],
      [0, -1, 0],
      [0.5, 0.48, 0.45],
      id,
    );
  }
  addQuad(
    'rf|vt',
    [o0[0], top, o0[1]],
    [o1[0], top, o1[1]],
    [i1[0], top, i1[1]],
    [i0[0], top, i0[1]],
    [0, 1, 0],
    toRgb('#d6d1c5'),
    id,
  );
  {
    const L = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]);
    const W = Math.hypot(i0[0] - o0[0], i0[1] - o0[1]);
    const dx = (o1[0] - o0[0]) / L;
    const dz = (o1[1] - o0[1]) / L;
    const wx = (i0[0] - o0[0]) / W;
    const wz = (i0[1] - o0[1]) / W;
    const fr = (a, o) => [o0[0] + dx * a + wx * o, o0[1] + dz * a + wz * o];
    for (const a of [4, L - 4]) {
      for (const o of [1.2, W / 2, W - 1.2]) {
        addBox('lm|vt', fr, a - 0.7, a + 0.7, o - 0.7, o + 0.7, road - 3, arch(a / L) + 0.4, LIMESTONE, id);
      }
    }
  }
  b._top = top + 1;
}
