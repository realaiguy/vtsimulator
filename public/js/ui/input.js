// Keyboard, mouse and touch
import { $, MOBILE, esc } from '../core/dom.js';
import { state } from '../core/state.js';
import { canvas, requestDraw } from '../core/renderer.js';
import { ride, walk } from '../game/player-state.js';
import { VIEWS, flyTo, viewPoints } from '../game/camera.js';
import { flying, lockMouse, mouseLocked, steer } from '../game/flight.js';
import { setMode, showModes } from '../game/modes.js';
import { jump, setRide } from '../game/player.js';
import { dash, dashEnd, dashStart } from '../game/dash.js';
import { pick } from './card.js';
import { startTour, stopTour } from '../game/tour.js';
import { openMap, openPass } from './map.js';
import { begin } from './title.js';

$('places').innerHTML = Object.keys(VIEWS)
  .map(k => `<button class="chip" data-v="${esc(k)}">${esc(k)}</button>`)
  .join('');
$('places').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) {
    return;
  }
  if (walk.on) {
    setMode(false);
  }
  flyTo(...viewPoints(b.dataset.v));
});
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') {
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) {
    return;
  }
  if (e.target.type === 'range' && e.code.startsWith('Arrow')) {
    return;
  }
  walk.keys[e.code] = true;
  if (e.repeat) {
    return;
  }
  if (document.body.classList.contains('title')) {
    return;
  }
  if (e.code === 'KeyF') {
    stopTour();
    setMode(!walk.on);
    lockMouse();
    showModes();
  }
  if (e.code === 'KeyH') {
    document.body.classList.toggle('clean');
  }
  if (e.code === 'Escape') {
    stopTour();
    document.body.classList.remove('clean');
  }
});
addEventListener('blur', () => {
  walk.keys = {};
});
addEventListener('keyup', e => {
  walk.keys[e.code] = false;
});
canvas.addEventListener('pointerdown', e => {
  state.drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, id: e.pointerId };
  state.cameraMove = null;
  stopTour();
});
canvas.addEventListener(
  'wheel',
  () => {
    state.cameraMove = null;
    stopTour();
  },
  { passive: true },
);
addEventListener('pointercancel', () => {
  state.drag = null;
});
addEventListener('pointermove', e => {
  if (!state.drag || e.pointerId !== state.drag.id) {
    return;
  }
  if (flying()) {
    if (!mouseLocked()) {
      steer(e.clientX - state.drag.x, e.clientY - state.drag.y, 0.0042);
    }
    state.drag.x = e.clientX;
    state.drag.y = e.clientY;
    return;
  }
  if (!walk.on) {
    return;
  }
  walk.yaw += (e.clientX - state.drag.x) * 0.0042;
  walk.pitch = Math.max(-1.2, Math.min(1.2, walk.pitch - (e.clientY - state.drag.y) * 0.0042));
  state.drag.x = e.clientX;
  state.drag.y = e.clientY;
  requestDraw();
});
addEventListener('pointerup', e => {
  if (
    state.drag &&
    Math.hypot(e.clientX - state.drag.x0, e.clientY - state.drag.y0) < 6 &&
    e.target === canvas
  ) {
    if (!flying()) {
      pick(e);
    } else if (mouseLocked()) {
      pick({ clientX: innerWidth / 2, clientY: innerHeight / 2 });
    } else {
      lockMouse();
    }
  }
  state.drag = null;
});

{
  const pad = $('pad');
  const knob = pad.querySelector('i');
  let pid = null;
  const mv = e => {
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const l = Math.min(1, Math.hypot(dx, dy) / 52);
    const a = Math.atan2(dy, dx);
    walk.joy = [Math.cos(a) * l, Math.sin(a) * l];
    knob.style.transform = `translate(${Math.cos(a) * l * 40}px,${Math.sin(a) * l * 40}px)`;
  };
  pad.addEventListener('pointerdown', e => {
    pid = e.pointerId;
    pad.setPointerCapture(pid);
    mv(e);
    e.stopPropagation();
  });
  pad.addEventListener('pointermove', e => {
    if (e.pointerId === pid) {
      mv(e);
    }
  });
  for (const ev of ['pointerup', 'pointercancel']) {
    pad.addEventListener(ev, () => {
      pid = null;
      walk.joy = [0, 0];
      knob.style.transform = '';
    });
  }
}

function interact() {
  if (!walk.on) {
    return;
  }
  if (dash && dash.on) {
    return dashEnd(false);
  }
  if (dash && !walk.air && Math.hypot(walk.x - dash.cps[0].x, walk.z - dash.cps[0].z) < 9) {
    return dashStart();
  }
  if (ride.on) {
    return setRide(false);
  }
  if (ride.x != null && Math.hypot(walk.x - ride.x, walk.z - ride.z) < 4) {
    setRide(true);
  }
}

$('prompt').onclick = () => {
  const t = $('prompt').textContent;
  if (t.includes('Glide')) {
    jump();
  } else {
    interact();
  }
  $('prompt').blur();
};
$('modes').onclick = e => {
  const m = e.target.dataset.m;
  if (!m) {
    return;
  }
  e.target.blur();
  stopTour();
  if (m === 'fly') {
    setMode(false);
    lockMouse();
  }
  if (m === 'walk') {
    if (!walk.on) {
      setMode(true);
    }
    setRide(false);
  }
  if (m === 'bike') {
    if (!walk.on) {
      setMode(true);
    }
    setRide(true);
  }
  if (m === 'tour') {
    startTour();
  }
  showModes();
};
$('bMenu').onclick = () => {
  $('bMenu').setAttribute('aria-expanded', document.body.classList.toggle('menu'));
  $('bMenu').blur();
};
addEventListener('keydown', e => {
  if (document.body.classList.contains('title')) {
    if (e.code === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') {
      begin('walk');
    }
    return;
  }
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') {
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) {
    return;
  }
  if (e.code === 'Space' && walk.on && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    if (!e.repeat) {
      jump();
    }
  }
  if (e.repeat) {
    return;
  }
  if (e.code === 'KeyM') {
    openMap(!$('mapm').classList.contains('show'));
  }
  if (e.code === 'KeyP') {
    openPass(!$('pass').classList.contains('show'));
  }
  if (e.code === 'Escape') {
    openMap(false);
    openPass(false);
  }
  if (e.code === 'KeyE') {
    interact();
  }
  if (e.code === 'KeyB') {
    if (!walk.on) {
      setMode(true);
    }
    setRide(!ride.on);
  }
  if (e.code === 'KeyV') {
    walk.third = !walk.third;
    requestDraw();
  }
});
addEventListener(
  'pointermove',
  () => {
    if (state.drag) {
      state.lastLook = performance.now();
    }
  },
  { passive: true },
);

if (MOBILE) {
  document.body.classList.add('touch');
}

$('tJump').onpointerdown = e => {
  e.preventDefault();
  jump();
};
