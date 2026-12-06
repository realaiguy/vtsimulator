// Camera views and moves
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MOBILE } from '../core/dom.js';
import { state } from '../core/state.js';
import { groundHeight } from '../world/heights.js';
import { camera, canvas } from '../core/renderer.js';

export const controls = new OrbitControls(camera, canvas);

controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = 1.52;
controls.minDistance = 8;
controls.maxDistance = 5200;
controls.screenSpacePanning = false;

if (!MOBILE) {
  controls.enabled = false;
  controls.maxPolarAngle = Math.PI;
  controls.minDistance = 1;
}

export const groundPoint = (x, z, dy = 0) => new THREE.Vector3(x, groundHeight(x, z) + dy, z);
export const VIEWS = {
  Drillfield: [
    [-300, 260, 330],
    [-40, 0, 20],
  ],
  'Burruss Hall': [
    [-60, 70, -40],
    [-165, 15, -180],
  ],
  'War Memorial Chapel': [
    [64, 34, -98],
    [124, 6, -146],
  ],
  'Lane Stadium': [
    [560, 190, 640],
    [338, 10, 836],
  ],
  'Duck Pond': [
    [-420, 150, 420],
    [-560, 0, 150],
  ],
  'Upper Quad': [
    [420, 180, -150],
    [200, 10, -360],
  ],
  Downtown: [
    [1100, 260, -150],
    [800, 0, -420],
  ],
  'North End': [
    [-140, 200, -330],
    [-330, 10, -520],
  ],
  Overview: [
    [1300, 1300, 1700],
    [0, 0, 200],
  ],
};
export const viewPoints = k => {
  const [p, t] = VIEWS[k];
  return [groundPoint(p[0], p[2], p[1]), groundPoint(t[0], t[2], t[1])];
};

export function flyTo(p, t, ms = 1800) {
  state.cameraMove = {
    p0: camera.position.clone(),
    t0: controls.target.clone(),
    p1: p.clone(),
    t1: t.clone(),
    s: performance.now(),
    ms,
  };
}
