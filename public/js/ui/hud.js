// Heads-up display
import { $ } from '../core/dom.js';
import { segmentDistance } from '../core/math.js';
import { campus } from '../world/data.js';
import { buildings } from '../world/buildings.js';
import { season } from '../world/trees.js';
import { clock, formatTime, weather } from '../world/environment.js';
import { ride, walk } from '../game/player-state.js';
import { groundY } from '../game/surfaces.js';
import { viewer } from '../game/flight.js';
import { checkLandmarks } from '../game/passport.js';
import { dash } from '../game/dash.js';

const ZONES = [
  ['The Drillfield', '', -40, 25, 110],
  ['Alumni Mall', '', 205, -215, 55],
  ['Duck Pond', '', -560, 150, 120],
  ['Lane Stadium', '', 340, 830, 120],
  ['April 16 Memorial', '', -87, -87, 16],
];
const namedBuildings = buildings.filter(b => b.n);
const namedRoads = campus.R.filter(r => r.n);

function placeName() {
  const x = walk.on ? walk.x : viewer().x;
  const z = walk.on ? walk.z : viewer().z;
  for (const n of ['April 16 Memorial']) {
    const q = ZONES.find(q => q[0] === n);
    if (Math.hypot(x - q[2], z - q[3]) < q[4]) {
      return [q[0], q[1]];
    }
  }
  let b = null;
  let bd = 38;
  for (const q of namedBuildings) {
    const e = q._q;
    const d = Math.hypot(Math.max(e[0] - x, 0, x - e[2]), Math.max(e[1] - z, 0, z - e[3]));
    if (d < 24) {
      const c = Math.hypot(q._c[0] - x, q._c[1] - z) * 0.15 + d;
      if (c < bd) {
        bd = c;
        b = q;
      }
    }
  }
  let road = '';
  let rd = 14;
  for (const q of namedRoads) {
    if (x < q._q[0] - 14 || x > q._q[2] + 14 || z < q._q[1] - 14 || z > q._q[3] + 14) {
      continue;
    }
    for (let i = 0; i < q.p.length - 2; i += 2) {
      const d = segmentDistance(x, z, [q.p[i], q.p[i + 1]], [q.p[i + 2], q.p[i + 3]]);
      if (d < rd) {
        rd = d;
        road = q.n;
      }
    }
  }
  const zn = ZONES.find(q => Math.hypot(x - q[2], z - q[3]) < q[4]);
  if (rd < 5 && road) {
    return [road, b ? 'near ' + b.n : zn ? zn[0] : ''];
  }
  if (b) {
    return [b.n, road];
  }
  if (zn) {
    return [zn[0], zn[1]];
  }
  return [road || 'Blacksburg', road ? 'Blacksburg' : ''];
}

export function updateHud() {
  const [a, b] = placeName();
  $('place').firstElementChild.textContent = a;
  $('place').lastElementChild.textContent = b;
  $('clk').firstElementChild.textContent = formatTime(clock.mins);
  $('clk').lastElementChild.textContent =
    clock.live && weather.mode === 'live' && weather.text
      ? weather.text
      : `${season[0].toUpperCase() + season.slice(1)} · ${weather.mode === 'live' ? weather.text || 'clear' : weather.mode}`;
  let p = '';
  if (walk.on) {
    if (dash && !dash.on && !walk.air && Math.hypot(walk.x - dash.cps[0].x, walk.z - dash.cps[0].z) < 9) {
      p = '<kbd>E</kbd>Start the Drillfield Dash';
    } else if (walk.air && !walk.glide && !ride.on && walk.y - groundY(walk.x, walk.z, walk.y) > 4) {
      p = '<kbd>Space</kbd>Glide';
    } else if (!ride.on && ride.x != null && Math.hypot(walk.x - ride.x, walk.z - ride.z) < 4) {
      p = '<kbd>E</kbd>Ride';
    }
  }
  if (dash && dash.on) {
    p = '<kbd>E</kbd>Give up';
  }
  if ($('prompt').innerHTML !== p) {
    $('prompt').innerHTML = p;
  }
  $('prompt').classList.toggle('show', !!p);
  if (walk.on) {
    checkLandmarks();
  }
}
