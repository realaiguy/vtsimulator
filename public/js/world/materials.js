// Building materials
import { Toon } from '../core/toon.js';
import { facade, plainTex, roofTex } from './facades.js';

const WALL_CLASSES = ['stone', 'brick', 'siding', 'glass', 'concrete', 'metal', 'deck', 'stand', 'canopy'];
export const wallMats = {};

for (const c of WALL_CLASSES) {
  wallMats[c] = facade(c);
}

wallMats.canopy = new Toon({ color: 0x9a9a96, vertexColors: true });

export const roofSlopeMat = new Toon({ map: roofTex('slope'), vertexColors: true });
export const roofFlatMat = new Toon({ map: roofTex('flat'), vertexColors: true });
export const seatMat = new Toon({ map: roofTex('seats'), vertexColors: true });
export const landmarkMats = {};

for (const k of ['hk', 'bk', 'lm', 'pv', 'wd', 'gw', 'py', 'mb']) {
  landmarkMats[k] = plainTex(k);
}

landmarkMats.cp = new Toon({ vertexColors: true });

export const allWallMats = [...Object.values(wallMats), landmarkMats.gw];
