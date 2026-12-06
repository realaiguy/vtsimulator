// Building and road lookup
import { pointInPolygon } from '../core/math.js';
import { campus } from './data.js';
import { PATH_COLORS } from './painting.js';
import { buildings } from './buildings.js';

export const CELL_SIZE = 24;
const buildingCells = new Map();
export const cellKey = (i, j) => i * 100000 + j;

buildings.forEach((b, id) => {
  if (b.c === 'canopy' || (b.m || 0) > 2.5) {
    return;
  }
  let x0 = 1e9;
  let x1 = -1e9;
  let z0 = 1e9;
  let z1 = -1e9;
  for (const [x, z] of b._p) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  b._bb = [x0, z0, x1, z1];
  for (let i = Math.floor(x0 / CELL_SIZE); i <= Math.floor(x1 / CELL_SIZE); i++) {
    for (let j = Math.floor(z0 / CELL_SIZE); j <= Math.floor(z1 / CELL_SIZE); j++) {
      const k = cellKey(i, j);
      if (!buildingCells.has(k)) {
        buildingCells.set(k, []);
      }
      buildingCells.get(k).push(id);
    }
  }
});

export function inBuilding(x, z, pad = 0) {
  const l = buildingCells.get(cellKey(Math.floor(x / CELL_SIZE), Math.floor(z / CELL_SIZE)));
  if (!l) {
    return -1;
  }
  for (const id of l) {
    const b = buildings[id];
    const bb = b._bb;
    if (x < bb[0] - pad || x > bb[2] + pad || z < bb[1] - pad || z > bb[3] + pad) {
      continue;
    }
    if (
      pointInPolygon(x, z, b._p) ||
      (pad &&
        (pointInPolygon(x + pad, z, b._p) ||
          pointInPolygon(x - pad, z, b._p) ||
          pointInPolygon(x, z + pad, b._p) ||
          pointInPolygon(x, z - pad, b._p)))
    ) {
      return id;
    }
  }
  return -1;
}

const roadSegs = new Map();

for (const rd of campus.R) {
  if (PATH_COLORS[rd.k] && rd.k !== 'track') {
    continue;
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
        if (!roadSegs.has(k)) {
          roadSegs.set(k, []);
        }
        roadSegs.get(k).push([p[i], p[i + 1], p[i + 2], p[i + 3], rd.w / 2]);
      }
    }
  }
}

export function nearRoad(x, z, pad) {
  const l = roadSegs.get(cellKey(Math.floor(x / CELL_SIZE), Math.floor(z / CELL_SIZE)));
  if (!l) {
    return false;
  }
  for (const [ax, az, bx, bz, hw] of l) {
    const dx = bx - ax;
    const dz = bz - az;
    const L = dx * dx + dz * dz || 1;
    let t = ((x - ax) * dx + (z - az) * dz) / L;
    t = Math.max(0, Math.min(1, t));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < hw + pad) {
      return true;
    }
  }
  return false;
}
