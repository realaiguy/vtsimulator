// Ground height lookup
import { pointInPolygon, toPoints } from '../core/math.js';
import { CHAPEL, campus } from './data.js';

export const elevation = campus.elev;
export const terrainCols = elevation.nx;
export const terrainRows = elevation.nz;
const heightBytes = Uint8Array.from(atob(elevation.b64), c => c.charCodeAt(0));
const heightSamples = new Int16Array(heightBytes.buffer);
export const heights = new Float32Array(terrainCols * terrainRows);

for (let i = 0; i < heights.length; i++) {
  heights[i] = elevation.base + heightSamples[i] * elevation.scale;
}

export function groundHeight(x, z) {
  const fx = (x - elevation.x0) / elevation.step;
  const fz = (z - elevation.z0) / elevation.step;
  const i = Math.max(0, Math.min(terrainCols - 2, Math.floor(fx)));
  const j = Math.max(0, Math.min(terrainRows - 2, Math.floor(fz)));
  const tx = Math.max(0, Math.min(1, fx - i));
  const tz = Math.max(0, Math.min(1, fz - j));
  return (
    (heights[j * terrainCols + i] * (1 - tx) + heights[j * terrainCols + i + 1] * tx) * (1 - tz) +
    (heights[(j + 1) * terrainCols + i] * (1 - tx) + heights[(j + 1) * terrainCols + i + 1] * tx) * tz
  );
}

export const WATER = campus.A.filter(a => a.k === 'water').map(a => {
  const p = toPoints(a.p);
  const hs = p.map(([x, z]) => groundHeight(x, z)).sort((a, b) => a - b);
  return { p, holes: (a.o || []).map(toPoints), lvl: hs[Math.floor(hs.length * 0.15)] - 0.25 };
});

for (const w of WATER) {
  let x0 = 1e9;
  let x1 = -1e9;
  let z0 = 1e9;
  let z1 = -1e9;
  for (const [x, z] of w.p) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  for (
    let j = Math.max(0, Math.floor((z0 - elevation.z0) / elevation.step));
    j <= Math.min(terrainRows - 1, Math.ceil((z1 - elevation.z0) / elevation.step));
    j++
  ) {
    for (
      let i = Math.max(0, Math.floor((x0 - elevation.x0) / elevation.step));
      i <= Math.min(terrainCols - 1, Math.ceil((x1 - elevation.x0) / elevation.step));
      i++
    ) {
      const x = elevation.x0 + i * elevation.step;
      const z = elevation.z0 + j * elevation.step;
      const wet = (a, c) => pointInPolygon(a, c, w.p) && !w.holes.some(h => pointInPolygon(a, c, h));
      let hit = false;
      for (let a = -1; a <= 1 && !hit; a += 0.5) {
        for (let c = -1; c <= 1 && !hit; c += 0.5) {
          hit = wet(x + a * elevation.step, z + c * elevation.step);
        }
      }
      if (hit) {
        const deep = wet(x, z);
        heights[j * terrainCols + i] = deep
          ? Math.min(heights[j * terrainCols + i], w.lvl - 0.9)
          : Math.min(heights[j * terrainCols + i], w.lvl - 0.12);
      }
    }
  }
}

for (let j = 0; j < terrainRows; j++) {
  for (let i = 0; i < terrainCols; i++) {
    const x = elevation.x0 + i * elevation.step;
    const z = elevation.z0 + j * elevation.step;
    if (Math.hypot(x - 128, z + 148) > 45) {
      continue;
    }
    const [t, w] = CHAPEL.inv(x, z);
    const k = j * terrainCols + i;
    const hw = 8 + (3.9 * Math.max(0, t)) / 20.5;
    if (t > -14 && t <= 0 && Math.abs(w) < 12) {
      heights[k] = Math.min(heights[k], 624.6);
    } else if (t > 0 && t < 21 && Math.abs(w) < hw + 1.5) {
      heights[k] = Math.min(heights[k], 624.6 + (Math.max(0, t - 5) / 16) * 4.2);
    } else if (t >= 21 && t < 27 && Math.abs(w) < 18) {
      heights[k] = Math.min(heights[k], 629.25);
    }
  }
}
