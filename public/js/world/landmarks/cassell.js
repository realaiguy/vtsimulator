// Cassell Coliseum
import { addQuad, toRgb } from '../geometry.js';

export function buildCassell(b, id) {
  const an = 0.851;
  const ca = Math.cos(an);
  const sa = Math.sin(an);
  const fr = (u, v) => [254.2 + u * ca - v * sa, 544.7 + u * sa + v * ca];
  const V = (u, v, y) => {
    const q = fr(u, v);
    return [q[0], y, q[1]];
  };
  const N = 22;
  const hv = t => 651.6 + 12.3 * (1 - t * t);
  const wall = [0.92, 0.9, 0.86];
  const rcol = toRgb('#c9cdd2');
  for (const s of [-1, 1]) {
    addQuad(
      'cp|vt',
      V(-40, s * 40, 640),
      V(41, s * 40, 640),
      V(41, s * 40, 651.6),
      V(-40, s * 40, 651.6),
      [-sa * s, 0, ca * s],
      wall,
      id,
    );
  }
  for (let k = 0; k < N; k++) {
    const t0 = -1 + (2 * k) / N;
    const t1 = -1 + (2 * (k + 1)) / N;
    const v0 = t0 * 40;
    const v1 = t1 * 40;
    const y0 = hv(t0);
    const y1 = hv(t1);
    const m = (t0 + t1) / 2;
    const l = Math.hypot(1, m * 0.62);
    addQuad(
      'cp|vt',
      V(-40.6, v0, y0),
      V(41.6, v0, y0),
      V(41.6, v1, y1),
      V(-40.6, v1, y1),
      [(-sa * m * 0.62) / l, 1 / l, (ca * m * 0.62) / l],
      rcol,
      id,
    );
    for (const s of [-1, 1]) {
      const u = s < 0 ? -40 : 41;
      addQuad(
        'cp|vt',
        V(u, v0, 640),
        V(u, v1, 640),
        V(u, v1, y1),
        V(u, v0, y0),
        [ca * s, 0, sa * s],
        wall,
        id,
      );
      if (Math.abs(m) < 0.86) {
        addQuad(
          'cp|vt',
          V(u + s * 0.15, v0 + 0.5, 646),
          V(u + s * 0.15, v1 - 0.5, 646),
          V(u + s * 0.15, v1 - 0.5, 651),
          V(u + s * 0.15, v0 + 0.5, 651),
          [ca * s, 0, sa * s],
          [0.17, 0.24, 0.33],
          id,
        );
      }
    }
  }
  b._top = 664;
}
