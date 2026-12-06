// Title screen
import { $, MOBILE, store, toast } from '../core/dom.js';
import { state } from '../core/state.js';
import { camera, requestDraw } from '../core/renderer.js';
import { clock, goLive, pickSeason, setWeather } from '../world/environment.js';
import { walk } from '../game/player-state.js';
import { controls, flyTo, groundPoint, viewPoints } from '../game/camera.js';
import { freeSpot } from '../game/surfaces.js';
import { lockMouse } from '../game/flight.js';
import { setMode, showModes } from '../game/modes.js';
import { LOOK_OPTIONS, avatarMats, look } from '../game/avatar.js';
import { startTour } from '../game/tour.js';

$('look').innerHTML = Object.entries(LOOK_OPTIONS)
  .map(
    ([k, cs]) =>
      `<span><i>${k}</i>${cs.map(c => `<button data-k="${k}" data-c="${c}" style="background:${c}" aria-label="${k} colour ${c}" aria-pressed="${look[k] === c}"></button>`).join('')}</span>`,
  )
  .join('');
$('look').onclick = e => {
  const { k, c } = e.target.dataset;
  if (!k) {
    return;
  }
  look[k] = c;
  avatarMats[k].color.set(c);
  store.set('look', look);
  for (const b of $('look').querySelectorAll(`[data-k="${k}"]`)) {
    b.setAttribute('aria-pressed', b.dataset.c === c);
  }
};

export function useLive(on) {
  store.set('live', on);
  if (on) {
    goLive();
    setWeather('live');
  } else {
    clock.mins = 580;
    pickSeason('fall');
    setWeather('clear');
  }
  $('tLive').checked = on;
}

$('tLive').onchange = e => useLive(e.target.checked);

export function begin(m) {
  document.body.classList.remove('title');
  document.activeElement?.blur();
  try {
    state.audioContext = state.audioContext || new (window.AudioContext || window.webkitAudioContext)();
    state.audioContext.resume();
  } catch (e) {}
  state.cameraMove = null;
  if (m === 'walk') {
    [walk.x, walk.z] = freeSpot(-58, -62);
    walk.y = null;
    walk.face = walk.yaw = Math.atan2(-133 - walk.x, -(-137 - walk.z));
    walk.pitch = -0.02;
    walk.placed = true;
    setMode(true);
    toast(MOBILE ? 'Drag to look' : 'WASD move · drag to look · Space jump · B bike · F fly');
  } else if (m === 'tour') {
    startTour();
  } else {
    camera.near = 0.5;
    flyTo(...viewPoints('Drillfield'), 1600);
    lockMouse();
  }
  showModes();
  requestDraw();
}

$('tPlay').onclick = () => begin('walk');
$('tFly').onclick = () => begin('fly');
$('tTour').onclick = () => begin('tour');

export function stepTitle(now) {
  const a = 0.82 + Math.sin(now * 0.00006) * 0.5;
  const c = groundPoint(-95, -85, 16);
  camera.position.set(c.x + Math.sin(a) * 235, c.y + 58, c.z + Math.cos(a) * 235);
  controls.target.copy(c);
  state.pendingDraws = 1;
}
