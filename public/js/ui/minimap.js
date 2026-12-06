// Minimap
import { $ } from '../core/dom.js';
import { campus } from '../world/data.js';
import { camera } from '../core/renderer.js';
import { makeCanvas } from '../world/textures.js';
import { PATH_COLORS, ROAD_COLORS, traceLine, tracePolygon } from '../world/painting.js';
import { buildings } from '../world/buildings.js';
import { ride, walk } from '../game/player-state.js';
import { controls } from '../game/camera.js';
import { viewer } from '../game/flight.js';
import { landmarks, stamps } from '../game/passport.js';
import { dash } from '../game/dash.js';

export const MAP_RECT = { x: -1150, z: -950, s: 2350 };
const MAP_SIZE = 2048;
export const mapBase = (() => {
  const [c, g] = makeCanvas(MAP_SIZE);
  const s = MAP_SIZE / MAP_RECT.s;
  g.fillStyle = '#e9dcb9';
  g.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
  g.setTransform(s, 0, 0, s, -MAP_RECT.x * s, -MAP_RECT.z * s);
  g.lineCap = g.lineJoin = 'round';
  const fill = {
    farm: '#dccf9d',
    grass: '#c9d48f',
    wood: '#a9bd78',
    scrub: '#b9c885',
    green: '#bfd68a',
    pitch: '#a8cf7c',
    diamond: '#a8cf7c',
    football: '#a8cf7c',
    court: '#9dbcc9',
    parking: '#d9cdb4',
    water: '#86bfd0',
    pool: '#86bfd0',
    track: '#d99a7c',
    playground: '#dcae7c',
    plaza: '#f0e6cc',
  };
  for (const k of Object.keys(fill)) {
    g.fillStyle = fill[k];
    for (const a of campus.A) {
      if (a.k === k) {
        tracePolygon(g, a.p, a.o);
        g.fill('evenodd');
      }
    }
  }
  g.fillStyle = '#b9cf84';
  g.beginPath();
  if (dash) {
    dash.cps.forEach((c, i) => (i ? g.lineTo(c.x, c.z) : g.moveTo(c.x, c.z)));
    g.fill();
  }
  g.strokeStyle = '#f8f1de';
  for (const rd of campus.R) {
    if (PATH_COLORS[rd.k]) {
      g.lineWidth = Math.max(1.8, rd.w * 0.8);
      traceLine(g, rd.p);
      g.stroke();
    }
  }
  g.strokeStyle = '#a89f95';
  for (const rd of campus.R) {
    if (ROAD_COLORS[rd.k]) {
      g.lineWidth = Math.max(2.5, rd.w);
      traceLine(g, rd.p);
      g.stroke();
    }
  }
  for (const b of buildings) {
    if (b.c === 'canopy') {
      continue;
    }
    g.fillStyle = b._g === 'vt' ? (b.n ? '#a8566a' : '#b98390') : '#cdb894';
    tracePolygon(g, b.p);
    g.fill();
  }
  return c;
})();
const miniCanvas = $('mc');
const miniCtx = miniCanvas.getContext('2d');

miniCanvas.width = miniCanvas.height = 300;

export function drawMini() {
  const x = walk.on ? walk.x : viewer().x;
  const z = walk.on ? walk.z : viewer().z;
  const span = walk.on
    ? ride.on || walk.glide
      ? 420
      : 280
    : Math.min(1400, Math.max(400, camera.position.distanceTo(controls.target) * 1.6));
  const yaw = walk.on
    ? walk.yaw
    : Math.atan2(controls.target.x - camera.position.x, -(controls.target.z - camera.position.z));
  miniCtx.fillStyle = '#e9dcb9';
  miniCtx.fillRect(0, 0, 300, 300);
  miniCtx.save();
  miniCtx.translate(150, 150);
  miniCtx.rotate(-yaw);
  const s = 300 / span;
  miniCtx.scale(s, s);
  miniCtx.drawImage(
    mapBase,
    0,
    0,
    MAP_SIZE,
    MAP_SIZE,
    MAP_RECT.x - x,
    MAP_RECT.z - z,
    MAP_RECT.s,
    MAP_RECT.s,
  );
  for (const m of landmarks) {
    if (!stamps.has(m.n)) {
      miniCtx.fillStyle = '#E5751F';
      miniCtx.strokeStyle = '#fff';
      miniCtx.lineWidth = 2 / s;
      const dx = m.x - x;
      const dz = m.z - z;
      const d = Math.hypot(dx, dz);
      const q = Math.min(1, (span * 0.46) / d);
      miniCtx.beginPath();
      miniCtx.arc(dx * q, dz * q, (q < 1 ? 5 : 8) / s, 0, 7);
      miniCtx.fill();
      miniCtx.stroke();
    }
  }
  if (ride.x != null && !ride.on) {
    miniCtx.fillStyle = '#861F41';
    miniCtx.beginPath();
    miniCtx.arc(ride.x - x, ride.z - z, 6 / s, 0, 7);
    miniCtx.fill();
  }
  miniCtx.restore();
  miniCtx.fillStyle = '#861F41';
  miniCtx.strokeStyle = '#fff';
  miniCtx.lineWidth = 4;
  miniCtx.save();
  miniCtx.translate(150, 150);
  if (walk.on) {
    miniCtx.rotate(walk.face - yaw);
  }
  miniCtx.beginPath();
  miniCtx.moveTo(0, -17);
  miniCtx.lineTo(12, 13);
  miniCtx.lineTo(0, 6);
  miniCtx.lineTo(-12, 13);
  miniCtx.closePath();
  miniCtx.stroke();
  miniCtx.fill();
  miniCtx.restore();
  miniCtx.save();
  miniCtx.translate(150 - Math.sin(yaw) * 128, 150 - Math.cos(yaw) * 128);
  miniCtx.fillStyle = '#fff';
  miniCtx.beginPath();
  miniCtx.arc(0, 0, 14, 0, 7);
  miniCtx.fill();
  miniCtx.fillStyle = '#861F41';
  miniCtx.font = '700 19px Barlow';
  miniCtx.textAlign = 'center';
  miniCtx.textBaseline = 'middle';
  miniCtx.fillText('N', 0, 1);
  miniCtx.restore();
}
