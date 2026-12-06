// Flying
import * as THREE from 'three';
import { $, MOBILE, toast } from '../core/dom.js';
import { state } from '../core/state.js';
import { elevation, groundHeight, terrainCols, terrainRows } from '../world/heights.js';
import { camera, canvas, requestDraw } from '../core/renderer.js';
import { walk } from './player-state.js';
import { controls } from './camera.js';
import { roofAt } from './surfaces.js';

export const flight = {
  yaw: 0,
  pitch: 0,
  v: new THREE.Vector3(),
  tgt: new THREE.Vector3(1e9, 0, 0),
  nudge: 0,
};
export const flightDir = new THREE.Vector3();
const flightWish = new THREE.Vector3();
export const flightFocus = new THREE.Vector3();
export const flying = () => !walk.on && !MOBILE && !document.body.classList.contains('title');
export const mouseLocked = () => document.pointerLockElement === canvas;
const sheetOpen = () => $('mapm').classList.contains('show') || $('pass').classList.contains('show');

export function lockMouse() {
  if (!flying() || sheetOpen()) {
    return;
  }
  document.activeElement?.blur();
  if (mouseLocked()) {
    return;
  }
  try {
    canvas.requestPointerLock()?.catch?.(() => {});
  } catch (e) {}
}

export const unlockMouse = () => {
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }
};

document.addEventListener('pointerlockchange', () => {
  const on = mouseLocked();
  if (on && (!flying() || state.tour || sheetOpen())) {
    return unlockMouse();
  }
  document.body.classList.toggle('steer', on);
  if (on) {
    toast('WASD fly · mouse look · Space up · C down · Shift faster · Esc frees the mouse');
  } else if (flying() && !state.tour && !sheetOpen()) {
    toast('Click to steer');
  }
  requestDraw();
});
document.addEventListener('pointerlockerror', () => {
  if (flying()) {
    toast('WASD fly · drag to look');
  }
});

export function steer(dx, dy, k) {
  if (state.tour) {
    return;
  }
  if (state.cameraMove) {
    flight.nudge += Math.abs(dx) + Math.abs(dy);
    if (flight.nudge < 80) {
      return;
    }
    state.cameraMove = null;
  }
  flight.nudge = 0;
  flight.yaw += dx * k;
  flight.pitch = Math.max(-1.5, Math.min(1.5, flight.pitch - dy * k));
  requestDraw();
}

addEventListener('mousemove', e => {
  if (mouseLocked() && flying()) {
    steer(Math.max(-200, Math.min(200, e.movementX)), Math.max(-200, Math.min(200, e.movementY)), 0.0021);
  }
});
canvas.addEventListener(
  'wheel',
  e => {
    if (!flying()) {
      return;
    }
    e.preventDefault();
    flight.v.addScaledVector(flightDir, -Math.max(-80, Math.min(80, e.deltaY)) * flightSpeed(1) * 0.02);
    requestDraw();
  },
  { passive: false },
);

export const flightAltitude = () =>
  Math.max(0, camera.position.y - groundHeight(camera.position.x, camera.position.z));
const flightSpeed = boost => Math.min(220, 16 + flightAltitude() * 0.35) * boost;
const FLIGHT_KEYS = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'KeyC',
  'KeyE',
  'KeyQ',
];
export const flightKeysDown = () => flying() && !sheetOpen() && FLIGHT_KEYS.some(k => walk.keys[k]);
const insideBuilding = (x, y, z) => {
  const r = roofAt(x, z);
  return r > -1e8 && y < r + 1.5;
};

export function syncFlight() {
  camera.getWorldDirection(flightDir);
  flight.yaw = Math.atan2(flightDir.x, -flightDir.z);
  flight.pitch = Math.asin(Math.max(-1, Math.min(1, flightDir.y)));
  flight.v.set(0, 0, 0);
  flight.tgt.copy(controls.target);
}

export function stepFlight(dt) {
  const k = sheetOpen() ? {} : walk.keys;
  const p = camera.position;
  const on = c => (k[c] ? 1 : 0);
  if (k.ArrowLeft) {
    flight.yaw -= 1.5 * dt;
  }
  if (k.ArrowRight) {
    flight.yaw += 1.5 * dt;
  }
  const f = Math.max(on('KeyW'), on('ArrowUp')) - Math.max(on('KeyS'), on('ArrowDown'));
  const s = on('KeyD') - on('KeyA');
  const u = Math.max(on('Space'), on('KeyE')) - Math.max(on('KeyC'), on('KeyQ'));
  const c = Math.cos(flight.pitch);
  flightDir.set(Math.sin(flight.yaw) * c, Math.sin(flight.pitch), -Math.cos(flight.yaw) * c);
  flightWish.set(Math.cos(flight.yaw) * s, 0, Math.sin(flight.yaw) * s).addScaledVector(flightDir, f);
  flightWish.y += u;
  if (flightWish.lengthSq() > 1) {
    flightWish.normalize();
  }
  flightWish.multiplyScalar(flightSpeed(k.ShiftLeft || k.ShiftRight ? 3 : 1));
  flight.v.lerp(flightWish, 1 - Math.exp(-dt * 6));
  if (flight.v.lengthSq() < 0.003) {
    flight.v.set(0, 0, 0);
  }
  if (flight.v.lengthSq() || flightKeysDown()) {
    requestDraw();
    const m = 900;
    const stuck = insideBuilding(p.x, p.y, p.z);
    const x = Math.max(
      elevation.x0 - m,
      Math.min(elevation.x0 + (terrainCols - 1) * elevation.step + m, p.x + flight.v.x * dt),
    );
    const z = Math.max(
      elevation.z0 - m,
      Math.min(elevation.z0 + (terrainRows - 1) * elevation.step + m, p.z + flight.v.z * dt),
    );
    if (stuck || !insideBuilding(x, p.y, p.z)) {
      p.x = x;
    } else {
      flight.v.x = 0;
    }
    if (stuck || !insideBuilding(p.x, p.y, z)) {
      p.z = z;
    } else {
      flight.v.z = 0;
    }
    const y = Math.min(groundHeight(p.x, p.z) + 1800, p.y + flight.v.y * dt);
    if (stuck || !insideBuilding(p.x, y, p.z)) {
      p.y = y;
    } else {
      flight.v.y = 0;
    }
  }
  p.y = Math.max(p.y, groundHeight(p.x, p.z) + 2);
  camera.lookAt(p.x + flightDir.x, p.y + flightDir.y, p.z + flightDir.z);
  const far = Math.max(60, Math.min(900, flightAltitude() * 3));
  let d = 8;
  while (d < far && p.y + flightDir.y * d > groundHeight(p.x + flightDir.x * d, p.z + flightDir.z * d)) {
    d += 6;
  }
  controls.target.copy(p).addScaledVector(flightDir, d);
  flight.tgt.copy(controls.target);
}

export const viewer = () => (MOBILE || state.tour ? controls.target : camera.position);
