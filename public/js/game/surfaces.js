// Where the player can stand
import { pointInPolygon, toPoints } from '../core/math.js';
import { CHAPEL } from '../world/data.js';
import { WATER, elevation, groundHeight, terrainCols, terrainRows } from '../world/heights.js';
import { buildings, standTop } from '../world/buildings.js';
import { memorialCourt, walkBlocks } from '../world/landmarks/chapel.js';
import { inBuilding } from '../world/collision.js';
import { walk } from './player-state.js';

export const floorAt = (x, z) =>
  memorialCourt && pointInPolygon(x, z, memorialCourt.poly) ? memorialCourt.Y : groundHeight(x, z);
export const roofAt = (x, z) => {
  const id = inBuilding(x, z, 0);
  if (id < 0 || (memorialCourt && id === memorialCourt.id)) {
    return -1e9;
  }
  const b = buildings[id];
  if (b.c === 'stand') {
    return standTop(b, x, z) + 0.05;
  }
  if (b.v) {
    const q = b.v.find(
      q =>
        pointInPolygon(x, z, q._pp || (q._pp = toPoints(q.p))) &&
        !(q.o || []).some(h => pointInPolygon(x, z, toPoints(h))),
    );
    if (q) {
      return b.b + q.h;
    }
  }
  if (b.n === 'Burruss Hall') {
    return 646.5;
  }
  return b.b + b.h;
};
const stepUp = (x, z) => {
  const id = inBuilding(x, z, 0);
  return id >= 0 && buildings[id].c === 'stand' ? 2.4 : 0.7;
};
export const groundY = (x, z, y) => {
  const r = roofAt(x, z);
  return r > -1e8 && y >= r - stepUp(x, z) ? r : floorAt(x, z);
};

function clear(x, z, y) {
  const r = roofAt(x, z);
  if (r > -1e8) {
    return y >= r - stepUp(x, z);
  }
  if (y < floorAt(x, z) + 2.5) {
    const id = inBuilding(x, z, 0.35);
    if (id >= 0 && !(memorialCourt && id === memorialCourt.id) && buildings[id].c !== 'stand') {
      return false;
    }
  }
  if (memorialCourt && pointInPolygon(x, z, memorialCourt.poly)) {
    const [t, w] = CHAPEL.inv(x, z);
    if (y < memorialCourt.Y + 9) {
      for (const [a, b, c, d] of walkBlocks) {
        if (t > a && t < b && w > c && w < d) {
          return false;
        }
      }
    }
  }
  return true;
}

export function canWalk(x, z) {
  const y = walk.y ?? floorAt(walk.x, walk.z);
  if (
    x < elevation.x0 + 12 ||
    z < elevation.z0 + 12 ||
    x > elevation.x0 + (terrainCols - 1) * elevation.step - 12 ||
    z > elevation.z0 + (terrainRows - 1) * elevation.step - 12
  ) {
    return false;
  }
  if (!clear(x, z, y)) {
    return !clear(walk.x, walk.z, y);
  }
  if (
    !walk.air &&
    memorialCourt &&
    Math.abs(floorAt(x, z) - floorAt(walk.x, walk.z)) > 0.85 &&
    roofAt(x, z) < -1e8
  ) {
    return false;
  }
  return true;
}

export function freeSpot(x, z) {
  for (let d = 0; d < 120; d += 2) {
    for (let a = 0; a < (d ? 16 : 1); a++) {
      const X = x + Math.cos(a * 0.393) * d;
      const Z = z + Math.sin(a * 0.393) * d;
      if (
        inBuilding(X, Z, 0.8) < 0 &&
        !WATER.some(w => pointInPolygon(X, Z, w.p) && !w.holes.some(h => pointInPolygon(X, Z, h)))
      ) {
        return [X, Z];
      }
    }
  }
  return [x, z];
}
