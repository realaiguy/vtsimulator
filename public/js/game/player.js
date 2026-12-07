// Walking, riding and gliding
import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { state } from '../core/state.js';
import { groundHeight } from '../world/heights.js';
import { camera, requestDraw } from '../core/renderer.js';
import { ride, walk } from './player-state.js';
import { canWalk, floorAt, freeSpot, groundY, roofAt } from './surfaces.js';
import { setMode, showModes } from './modes.js';
import {
  CRANK,
  SHIN,
  THIGH,
  bike,
  bikeIn,
  blob,
  body,
  crank,
  hero,
  hips,
  joints,
  pedals,
  wheels,
  wing,
} from './avatar.js';
import { playSound } from './sound.js';

export function teleport(x, z, drop) {
  const p = drop ? [x, z] : freeSpot(x, z);
  [walk.x, walk.z] = p;
  walk.placed = true;
  walk.sp = 0;
  walk.vy = 0;
  if (!walk.on) {
    setMode(true);
  }
  if (drop) {
    setRide(false);
    walk.y = Math.max(groundHeight(x, z), roofAt(x, z)) + 110;
    walk.air = walk.glide = true;
  } else {
    walk.y = groundY(p[0], p[1], -1e9);
    walk.air = walk.glide = false;
  }
  state.camSnap = true;
  requestDraw();
}

export function setRide(on) {
  if (on && (walk.air || !walk.on)) {
    return;
  }
  if (!on && ride.on) {
    ride.x = walk.x + Math.cos(walk.face) * 0.7;
    ride.z = walk.z + Math.sin(walk.face) * 0.7;
    ride.face = walk.face;
  }
  ride.on = on;
  showModes();
  requestDraw();
}

export function jump() {
  if (!walk.on) {
    return;
  }
  if (!walk.air) {
    walk.vy = ride.on ? 5 : 6.6;
    walk.air = true;
    playSound('jump');
  } else if (walk.glide) {
    walk.glide = false;
  } else if (!ride.on && walk.y - groundY(walk.x, walk.z, walk.y) > 1.2) {
    walk.glide = true;
    walk.sp = Math.max(walk.sp, 8);
  }
}

const cameraGoal = new THREE.Vector3();
const headPos = new THREE.Vector3();

export function stepWalk(dt) {
  const k = walk.keys;
  const run = k.ShiftLeft || k.ShiftRight;
  const now = performance.now();
  let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - walk.joy[1];
  let s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + walk.joy[0];
  if ($('mapm').classList.contains('show') || $('pass').classList.contains('show')) {
    f = s = 0;
  }
  if (k.ArrowLeft) {
    walk.yaw -= 1.9 * dt;
  }
  if (k.ArrowRight) {
    walk.yaw += 1.9 * dt;
  }
  let len = Math.hypot(f, s);
  if (len > 1) {
    f /= len;
    s /= len;
    len = 1;
  }
  if (walk.y == null || !Number.isFinite(walk.y)) {
    walk.y = groundY(walk.x, walk.z, -1e9);
  }
  const braking = ride.on && f < -0.2;
  const want = braking ? walk.face + s * 1.2 : walk.yaw + Math.atan2(s, f);
  const veh = ride.on || walk.glide;
  const top = ride.on ? (run ? 14 : 9) : walk.glide ? (run ? 17 : 12) : run ? 7.8 : 3.8;
  const goal = walk.glide ? Math.max(6, top * len) : top * len;
  if (braking) {
    // Stop first, then roll back slowly
    walk.sp = walk.sp > 0 ? Math.max(0, walk.sp - 11 * dt) : Math.max(-1.6, walk.sp - 1.5 * dt);
  } else {
    walk.sp += (goal - walk.sp) * Math.min(1, dt * (veh ? (len ? 1.5 : 1.1) : 9));
    if (Math.abs(walk.sp) < 0.03) {
      walk.sp = 0;
    }
  }
  if (len > 0.05) {
    const d = Math.atan2(Math.sin(want - walk.face), Math.cos(want - walk.face));
    const tr = veh ? Math.sign(d) * Math.min(Math.abs(d), 2.3 * dt) : d * Math.min(1, dt * 12);
    walk.face += tr;
    walk.turn = (walk.turn || 0) * 0.9 + (veh ? tr / dt : 0) * 0.1;
    if ((veh || Math.abs(s) > 0.3) && !state.drag && now - state.lastLook > 900) {
      const c = Math.atan2(Math.sin(walk.face - walk.yaw), Math.cos(walk.face - walk.yaw));
      if (Math.abs(c) < 2.6) {
        walk.yaw += c * Math.min(1, dt * (veh ? 1.7 : 0.55));
      }
    }
  } else {
    walk.turn = (walk.turn || 0) * 0.9;
  }
  if (walk.sp !== 0) {
    const dx = Math.sin(walk.face) * walk.sp * dt;
    const dz = -Math.cos(walk.face) * walk.sp * dt;
    let hit = 0;
    if (canWalk(walk.x + dx, walk.z)) {
      walk.x += dx;
    } else {
      hit++;
    }
    if (canWalk(walk.x, walk.z + dz)) {
      walk.z += dz;
    } else {
      hit++;
    }
    if (hit === 2) {
      walk.sp *= 0.2;
    } else if (hit && veh) {
      walk.sp *= 1 - dt * 1.5;
    }
  }
  const gy = groundY(walk.x, walk.z, walk.y);
  if (walk.air) {
    walk.vy -= 18 * dt;
    if (walk.glide) {
      walk.vy = Math.max(walk.vy, run ? -5.5 : -2.6);
    }
    walk.y += walk.vy * dt;
    if (walk.y <= gy) {
      if (walk.vy < -3) {
        playSound('land');
      }
      walk.y = gy;
      walk.air = walk.glide = false;
      walk.vy = 0;
    }
  } else if (gy < walk.y - 1.1) {
    walk.air = true;
    walk.vy = 0;
  } else {
    walk.y += (gy - walk.y) * Math.min(1, dt * 16);
  }
  poseHero(dt, now, len > 0.05 && !braking);

  const fx = Math.sin(walk.yaw);
  const fz = -Math.cos(walk.yaw);
  const cp = Math.cos(walk.pitch);
  const sp = Math.sin(walk.pitch);
  headPos.set(walk.x, walk.y + 1.62, walk.z);
  if (!walk.third) {
    camera.position.copy(headPos);
    camera.lookAt(headPos.x + fx * cp, headPos.y + sp, headPos.z + fz * cp);
  } else {
    const D0 = walk.glide ? 9.5 : ride.on ? 6.6 : 5.6;
    let d = 0.6;
    headPos.y += walk.glide ? 0.8 : 0.25;
    for (let t = 0.6; t <= D0; t += 0.35) {
      const x = headPos.x - fx * cp * t;
      const z = headPos.z - fz * cp * t;
      const y = headPos.y - sp * t;
      const r = roofAt(x, z);
      if (r > -1e8 && y < r + 0.3) {
        break;
      }
      d = t;
    }
    walk.cd =
      walk.cd && !state.camSnap ? walk.cd + (d - walk.cd) * Math.min(1, dt * (d < walk.cd ? 18 : 4)) : d;
    cameraGoal.set(headPos.x - fx * cp * walk.cd, headPos.y - sp * walk.cd, headPos.z - fz * cp * walk.cd);
    cameraGoal.y = Math.max(cameraGoal.y, floorAt(cameraGoal.x, cameraGoal.z) + 0.4);
    camera.position.copy(cameraGoal);
    camera.lookAt(headPos.x + fx * cp * 8, headPos.y + sp * 8, headPos.z + fz * cp * 8);
  }
  const fov = 55 + Math.min(12, Math.max(0, walk.sp - 4) * 0.9);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 4);
    camera.updateProjectionMatrix();
  }
  state.camSnap = false;
}

let cadence = 0;

// Bends the leg so the ball of the foot stays on its pedal
function placeFoot(leg) {
  const y = crank.position.y + leg.side * CRANK * Math.cos(walk.ph) + 0.1 - hips.position.y;
  const z = crank.position.z - leg.side * CRANK * Math.sin(walk.ph) + 0.1 - hips.position.z;
  const d = Math.min(Math.hypot(y, z), THIGH + SHIN - 0.001);
  const hip = Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d));
  const knee = Math.acos((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN));
  leg.hp.rotation.x = Math.atan2(-z, -y) + hip;
  leg.kn.rotation.x = knee - Math.PI;
  leg.ft.rotation.x = -leg.hp.rotation.x - leg.kn.rotation.x;
}

function poseHero(dt, now, pedalling) {
  const v = walk.sp;
  const P = joints;
  const show = walk.third;
  hero.visible = show;
  hero.position.set(walk.x, walk.y, walk.z);
  hero.rotation.y = -walk.face;
  wing.visible = walk.glide;
  const L = P.L;
  const Rr = P.R;
  const e = Math.min(1, dt * 14);
  const to = (o, ax, val) => {
    o.rotation[ax] += (val - o.rotation[ax]) * e;
  };
  hips.position.set(0, 0.92, 0);
  bike.visible = ride.on || ride.x != null;
  if (ride.on) {
    cadence += ((pedalling ? v * 0.75 : 0) - cadence) * Math.min(1, dt * 8);
    walk.ph += dt * cadence;
    body.rotation.z = Math.max(-0.32, Math.min(0.32, -(walk.turn || 0) * 0.14));
    hips.position.set(0, 1.0, 0.22);
    to(P.tr, 'x', -0.38);
    to(P.tr, 'y', 0);
    to(P.head, 'x', 0.3);
    for (const l of [L, Rr]) {
      placeFoot(l);
      to(l.sh, 'x', 1.15);
      to(l.el, 'x', 0.12);
    }
    crank.rotation.x = -walk.ph;
    for (const p of pedals) {
      p.rotation.x = walk.ph;
    }
    for (const w of wheels) {
      w.rotation.x -= (v * dt) / 0.35;
    }
    bike.position.set(walk.x, walk.y, walk.z);
    bike.rotation.y = -walk.face;
    bikeIn.rotation.z = body.rotation.z;
  } else {
    cadence = 0;
    to(L.ft, 'x', 0);
    to(Rr.ft, 'x', 0);
    body.rotation.z = walk.glide ? Math.max(-0.4, Math.min(0.4, -(walk.turn || 0) * 0.2)) : 0;
    if (ride.x != null) {
      bike.position.set(ride.x, floorAt(ride.x, ride.z), ride.z);
      bike.rotation.y = -ride.face;
      bikeIn.rotation.z = 0.16;
    }
    if (walk.glide) {
      to(P.tr, 'x', -0.25);
      for (const l of [L, Rr]) {
        to(l.sh, 'x', Math.PI - 0.3);
        to(l.el, 'x', 0.1);
        to(l.hp, 'x', -0.25);
        to(l.kn, 'x', -0.5);
      }
    } else if (walk.air) {
      to(P.tr, 'x', -0.12);
      to(L.hp, 'x', 0.7);
      to(L.kn, 'x', -1);
      to(Rr.hp, 'x', -0.25);
      to(Rr.kn, 'x', -0.5);
      to(L.sh, 'x', -0.6);
      to(Rr.sh, 'x', 0.9);
    } else if (v > 0.15) {
      const run = Math.min(1, Math.max(0, (v - 3.8) / 4));
      const a0 = walk.ph;
      walk.ph += dt * (3.4 + v * 1.28);
      if (Math.floor(a0 / Math.PI) !== Math.floor(walk.ph / Math.PI)) {
        playSound('step');
      }
      const amp = Math.min(0.62, 0.2 + v * 0.1) + run * 0.32;
      hips.position.y = 0.9 + Math.abs(Math.cos(walk.ph)) * (0.035 + run * 0.05);
      to(P.tr, 'x', -0.06 - run * 0.2);
      to(P.head, 'x', 0.04 + run * 0.12);
      P.tr.rotation.y = Math.sin(walk.ph) * 0.09;
      for (const [l, o] of [
        [L, 0],
        [Rr, Math.PI],
      ]) {
        const a = walk.ph + o;
        l.hp.rotation.x = Math.sin(a) * amp + 0.06;
        l.kn.rotation.x = -Math.max(0.06, Math.cos(a) * (0.75 + run * 0.75));
        l.sh.rotation.x = -Math.sin(a) * amp * 0.9;
        l.el.rotation.x = 0.18 + run * 1.15;
      }
    } else {
      const b = Math.sin(now * 0.0018) * 0.02;
      hips.position.y = 0.92 + b * 0.3;
      to(P.tr, 'x', b);
      P.tr.rotation.y *= 1 - e;
      to(P.head, 'x', 0);
      for (const l of [L, Rr]) {
        to(l.hp, 'x', 0);
        to(l.kn, 'x', -0.03);
        to(l.sh, 'x', 0.03);
        to(l.el, 'x', 0.14);
      }
    }
  }
  blob.visible = show;
  const g = groundY(walk.x, walk.z, walk.y);
  const h = walk.y - g;
  blob.position.set(walk.x, g + 0.06, walk.z);
  blob.scale.setScalar((ride.on ? 1.5 : 1) * (1 + h * 0.04));
  blob.material.opacity = Math.max(0.08, 0.34 - h * 0.02) * (1 - state.nightAmount * 0.5);
}
