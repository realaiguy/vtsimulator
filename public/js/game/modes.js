// Switches between walking and flying
import * as THREE from 'three';
import { $, MOBILE } from '../core/dom.js';
import { state } from '../core/state.js';
import { elevation, groundHeight, terrainCols, terrainRows } from '../world/heights.js';
import { camera, requestDraw } from '../core/renderer.js';
import { ride, walk } from './player-state.js';
import { controls, flyTo, groundPoint } from './camera.js';
import { freeSpot, roofAt } from './surfaces.js';
import { flightDir, unlockMouse } from './flight.js';

export function setMode(w) {
  const was = walk.on;
  walk.on = w;
  if (w) {
    unlockMouse();
  }
  requestDraw();
  controls.enabled = MOBILE && !w;
  document.body.classList.toggle('walking', w);
  if (w && walk.placed !== 2) {
    walk.y = walk.placed ? null : walk.y;
    state.camSnap = true;
  }
  $('pad').style.display = w && MOBILE ? 'block' : 'none';
  if (w) {
    if (!walk.placed) {
      const t =
        MOBILE || Math.abs(controls.target.y - groundHeight(controls.target.x, controls.target.z)) < 8
          ? controls.target
          : camera.position;
      [walk.x, walk.z] = freeSpot(
        Math.max(elevation.x0 + 20, Math.min(elevation.x0 + (terrainCols - 1) * elevation.step - 20, t.x)),
        Math.max(elevation.z0 + 20, Math.min(elevation.z0 + (terrainRows - 1) * elevation.step - 20, t.z)),
      );
      const d = new THREE.Vector3().subVectors(controls.target, camera.position);
      walk.yaw = Math.atan2(d.x, -d.z);
      walk.pitch = 0;
    }
    walk.placed = false;
    walk.y = null;
    walk.air = walk.glide = false;
    walk.vy = walk.sp = 0;
    walk.face = walk.yaw;
    state.cameraMove = null;
    camera.near = 0.2;
    camera.updateProjectionMatrix();
    if (innerWidth <= 700) {
      $('panel').classList.add('min');
    }
  } else if (was) {
    camera.near = 0.5;
    camera.fov = 50;
    camera.updateProjectionMatrix();
    const t = groundPoint(walk.x, walk.z, 2);
    if (!MOBILE) {
      const y = walk.y ?? groundHeight(walk.x, walk.z);
      const f = [Math.sin(walk.yaw), -Math.cos(walk.yaw)];
      camera.getWorldDirection(flightDir);
      controls.target.copy(camera.position).addScaledVector(flightDir, 60);
      let h = y + 22;
      for (let d = 0; d <= 26; d += 2) {
        h = Math.max(h, roofAt(walk.x - f[0] * d, walk.z - f[1] * d) + 5);
      }
      return flyTo(
        new THREE.Vector3(walk.x - f[0] * 26, h, walk.z - f[1] * 26),
        new THREE.Vector3(walk.x + f[0] * 45, y + 4, walk.z + f[1] * 45),
        900,
      );
    }
    const back = new THREE.Vector3(-Math.sin(walk.yaw), 0, Math.cos(walk.yaw));
    controls.target.copy(t);
    camera.position
      .copy(t)
      .addScaledVector(back, 120)
      .add(new THREE.Vector3(0, 70, 0));
  }
}

export const showModes = () => {
  for (const b of $('modes').children) {
    b.setAttribute(
      'aria-pressed',
      b.dataset.m === 'walk'
        ? walk.on && !ride.on
        : b.dataset.m === 'bike'
          ? walk.on && ride.on
          : b.dataset.m === 'tour'
            ? !!state.tour
            : !walk.on && !state.tour,
    );
  }
};
