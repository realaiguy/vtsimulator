// Start-up and frame loop
import * as THREE from 'three';
import './world/index.js';
import { $, MOBILE, status } from './core/dom.js';
import { ease } from './core/math.js';
import { state } from './core/state.js';
import { groundHeight } from './world/heights.js';
import { camera, renderer, requestDraw, scene } from './core/renderer.js';
import { skyUniforms, sun } from './world/sky.js';
import { updateNear } from './world/ground.js';
import { updateTown } from './world/campus.js';
import { updateTrees, windUniform } from './world/trees.js';
import { stepLife } from './world/traffic.js';
import { updateTufts } from './world/grass.js';
import { stepDucks } from './world/ducks.js';
import { composer, pixelRatio, setPixelRatio } from './core/post.js';
import { sunDir, weather, weatherUniforms } from './world/environment.js';
import { walk, walkActive } from './game/player-state.js';
import { controls, viewPoints } from './game/camera.js';
import {
  flight,
  flightAltitude,
  flightDir,
  flightFocus,
  flightKeysDown,
  flying,
  stepFlight,
  syncFlight,
} from './game/flight.js';
import { setMode, showModes } from './game/modes.js';
import { bike, blob, hero } from './game/avatar.js';
import { stepWalk } from './game/player.js';
import { landmarks, renderPassport } from './game/passport.js';
import { stepDash } from './game/dash.js';
import { selectedTag, tags } from './ui/card.js';
import { routeMesh, routeUniforms } from './ui/directions.js';
import { stepTour, stopTour } from './game/tour.js';
import './ui/share.js';
import './ui/feedback.js';
import { drawMini } from './ui/minimap.js';
import { updateHud } from './ui/hud.js';
import './ui/map.js';
import { stepTitle } from './ui/title.js';
import { stepSong } from './game/gameday.js';
import './ui/input.js';
import { hashParams } from './ui/settings.js';

renderPassport();

let hudTimer = 0;

function stepGame(dt, now) {
  if (walk.on) {
    stepDash(now);
  } else {
    hero.visible = blob.visible = false;
    bike.visible = false;
  }
  for (const m of landmarks) {
    if (m.g.visible) {
      m.d.rotation.y = now * 0.0016;
      m.d.position.y = Math.sin(now * 0.002 + m.x) * 0.5;
      m.g.children[1].visible = Math.hypot(m.x - camera.position.x, m.z - camera.position.z) > 140;
    }
  }
  if (state.life) {
    stepDucks(now);
  }
  stepSong(now);
  if (now - hudTimer > 250) {
    hudTimer = now;
    updateHud();
    showModes();
  }
}

camera.position.copy(viewPoints('Overview')[0]);
controls.target.copy(viewPoints('Overview')[1]);
status(1);
setTimeout(() => {
  $('load').style.transition = 'opacity .6s';
  $('load').style.opacity = 0;
  setTimeout(() => $('load').remove(), 700);
  const hv = (hashParams.get('v') || '').split(',').map((x, i) => (i ? +x : x));
  if (hv[0] === 'f' && hv.length === 7 && hv.slice(1).every(Number.isFinite)) {
    camera.position.set(hv[1], hv[2], hv[3]);
    controls.target.set(hv[4], hv[5], hv[6]);
    requestDraw();
  } else if (hv[0] === 'w' && hv.length === 5 && hv.slice(1).every(Number.isFinite)) {
    [, walk.x, walk.z, walk.yaw, walk.pitch] = hv;
    walk.placed = true;
    setMode(true);
  } else {
    document.body.classList.add('title');
  }
  showModes();
}, 250);

const projected = new THREE.Vector3();
let last = performance.now();
let miniTimer = 0;
let lastDraw = 0;
let lastInput = performance.now();
let shadowKey = '';

for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove']) {
  addEventListener(
    ev,
    () => {
      lastInput = performance.now();
    },
    { passive: true },
  );
}

controls.addEventListener('change', requestDraw);
addEventListener('resize', requestDraw);

const frameStats = { n: 0, ms: 0, avg: 0 };

function frame(now) {
  requestAnimationFrame(frame);
  const titleOn = document.body.classList.contains('title');
  const interacting =
    titleOn ||
    !!state.cameraMove ||
    (walk.on && walkActive()) ||
    state.pendingDraws > 0 ||
    now - lastInput < 300;
  const idle = now - lastInput > 20000 || document.hidden;
  const budget =
    interacting || state.tour
      ? 0
      : state.life || routeMesh || weather.rain || weather.snow
        ? idle
          ? 62
          : 30
        : 1e9;
  if (now - lastDraw < budget) {
    return;
  }
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (interacting && now - lastDraw < 120) {
    frameStats.n++;
    frameStats.ms += now - lastDraw;
    if (frameStats.n >= 45) {
      const avg = frameStats.ms / frameStats.n;
      frameStats.avg = avg;
      frameStats.n = frameStats.ms = 0;
      if (!state.highQuality && avg > 30 && pixelRatio > 0.8) {
        setPixelRatio(Math.max(0.8, pixelRatio - 0.25));
      }
    }
  }
  stepGame(dt, now);
  if (walk.on) {
    stepWalk(dt);
  } else {
    if ((state.cameraMove || state.tour) && flightKeysDown()) {
      state.cameraMove = null;
      stopTour();
    }
    if (titleOn) {
      stepTitle(now);
    } else if (state.tour) {
      stepTour(now);
    } else if (state.cameraMove) {
      const t = Math.min(1, (now - state.cameraMove.s) / state.cameraMove.ms);
      const e = ease(t);
      camera.position.lerpVectors(state.cameraMove.p0, state.cameraMove.p1, e);
      controls.target.lerpVectors(state.cameraMove.t0, state.cameraMove.t1, e);
      if (t >= 1) {
        state.cameraMove = null;
      }
    }
    if (MOBILE || titleOn || state.tour || state.cameraMove || !controls.target.equals(flight.tgt)) {
      controls.update();
      const g = groundHeight(camera.position.x, camera.position.z) + 3;
      if (camera.position.y < g) {
        camera.position.y = g;
      }
      syncFlight();
    } else {
      stepFlight(dt);
    }
  }
  const free = flying() && !state.tour;
  const focus = walk.on
    ? camera.position
    : free
      ? flightFocus
          .copy(flightDir)
          .setY(0)
          .normalize()
          .multiplyScalar(Math.min(900, flightAltitude() * 0.8))
          .add(camera.position)
      : controls.target;
  const dist = walk.on
    ? 60
    : free
      ? Math.max(105, flightAltitude() * 2)
      : camera.position.distanceTo(controls.target);
  // Re-render shadows only when the view or sun moves
  const S = [90, 180, 360, 720, 1000].find(v => v >= dist * 0.85) || 1000;
  const step = S * 0.3;
  const fx = Math.round(focus.x / step) * step;
  const fz = Math.round(focus.z / step) * step;
  const key = S + ':' + fx + ':' + fz;
  if (key !== shadowKey) {
    shadowKey = key;
    const sc = sun.shadow.camera;
    sc.left = -S;
    sc.right = S;
    sc.top = S;
    sc.bottom = -S;
    sc.updateProjectionMatrix();
    const fy = groundHeight(fx, fz);
    const ld = sun.userData.dir || sunDir;
    sun.target.position.set(fx, fy, fz);
    sun.position.set(fx + ld.x * 2500, fy + ld.y * 2500, fz + ld.z * 2500);
    sun.target.updateMatrixWorld();
    state.shadowDirty = true;
  }
  updateTown(focus);
  updateTrees(camera.position);
  updateTufts(
    camera.position.x,
    camera.position.z,
    walk.on || camera.position.y - groundHeight(camera.position.x, camera.position.z) < 25,
  );
  if (walk.on) {
    updateNear(camera.position.x, camera.position.z, 180);
  } else if (!state.cameraMove && !state.tour && dist < 420 && (!free || flight.v.lengthSq() < 1600)) {
    updateNear(focus.x, focus.z, 520);
  }
  windUniform.value = now * 0.001;
  skyUniforms.uSkyT.value = now * 0.0000035;
  routeUniforms.uT.value = now * 0.001;
  weatherUniforms.uT.value = (now * 0.001) % 1000;
  weatherUniforms.uCam.value.copy(camera.position);
  if (state.life) {
    stepLife(dt, now);
  }
  if (state.shadowDirty) {
    const ld = sun.userData.dir || sunDir;
    sun.position.copy(sun.target.position).addScaledVector(ld, 2500);
    renderer.shadowMap.needsUpdate = true;
    state.shadowDirty = false;
  }
  if (state.highQuality) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
  lastDraw = now;
  if (state.pendingDraws > 0) {
    state.pendingDraws--;
  }
  const W = innerWidth;
  const Hh = innerHeight;
  const placed = [];
  const showTags = $('labels').checked;
  for (const t of selectedTag
    ? [selectedTag, ...tags.filter(q => q !== selectedTag && q.id !== selectedTag.id)]
    : tags) {
    projected.copy(t.p).project(camera);
    const d = camera.position.distanceTo(t.p);
    const lim = walk.on ? 130 : 1500;
    let vis =
      projected.z < 1 &&
      Math.abs(projected.x) < 1.05 &&
      Math.abs(projected.y) < 1.05 &&
      ((showTags && d < lim) || t === selectedTag);
    if (vis) {
      const x = (projected.x * 0.5 + 0.5) * W;
      const y = (-projected.y * 0.5 + 0.5) * Hh;
      const w = t.w || (t.w = t.el.textContent.length * 6.6 + 22);
      for (const [px, py, pw] of placed) {
        if (Math.abs(px - x) < (pw + w) / 2 && Math.abs(py - y) < 26) {
          vis = false;
          break;
        }
      }
      if (vis) {
        placed.push([x, y, w]);
        t.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      }
    }
    t.el.style.display = vis ? '' : 'none';
  }
  if (selectedTag) {
    for (const t of tags) {
      if (t !== selectedTag && t.id === selectedTag.id) {
        t.el.style.display = 'none';
      }
    }
  }
  if (now - miniTimer > 150) {
    drawMini();
    miniTimer = now;
  }
}

requestAnimationFrame(frame);
