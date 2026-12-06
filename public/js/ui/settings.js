// Menu settings
import { $, store } from '../core/dom.js';
import { state } from '../core/state.js';
import { camera, requestDraw } from '../core/renderer.js';
import { updateTown } from '../world/campus.js';
import { busMesh, carLights, carMesh, pedestrianMesh } from '../world/traffic.js';
import { setQuality } from '../core/post.js';
import {
  SEASONS,
  clock,
  fetchWeather,
  goLive,
  headline,
  pickSeason,
  setTime,
  setWeather,
  weather,
} from '../world/environment.js';
import { walk } from '../game/player-state.js';
import { controls } from '../game/camera.js';

$('labels').addEventListener('change', requestDraw);
$('time').addEventListener('input', e => setTime(+e.target.value));
$('live').onclick = () => goLive();
$('seasons').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) {
    pickSeason(b.dataset.s);
  }
});
$('weather').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) {
    setWeather(b.dataset.w);
  }
});

export const hashParams = new URLSearchParams(location.hash.slice(1));
const savedLive = store.get('live', false);

weather.mode =
  hashParams.get('w') in { clear: 1, cloudy: 1, rain: 1, snow: 1 }
    ? hashParams.get('w')
    : savedLive
      ? 'live'
      : 'clear';
$('tLive').checked = savedLive;

if (hashParams.get('s') in SEASONS) {
  clock.mins = Math.max(0, Math.min(1439, +hashParams.get('t') || 990));
  pickSeason(hashParams.get('s'));
} else if (savedLive || hashParams.get('v')) {
  goLive();
  weather.mode = hashParams.get('w') || 'live';
} else {
  clock.mins = 580;
  pickSeason('fall');
}

setWeather(weather.mode);
headline();
fetchWeather();
setInterval(fetchWeather, 9e5);
$('qual').checked = false;
setQuality(false);
$('qual').addEventListener('change', e => setQuality(e.target.checked));
$('life').addEventListener('change', e => {
  state.life = e.target.checked;
  carMesh.visible = busMesh.visible = pedestrianMesh.visible = state.life;
  carLights.visible = state.life;
  requestDraw();
});
$('town').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) {
    return;
  }
  state.townMode = b.dataset.m;
  $('town')
    .querySelectorAll('button')
    .forEach(x => x.setAttribute('aria-pressed', x === b));
  updateTown(walk.on ? camera.position : controls.target, true);
  requestDraw();
});
