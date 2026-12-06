// Full map and passport windows
import { $ } from '../core/dom.js';
import { buildings } from '../world/buildings.js';
import { walk } from '../game/player-state.js';
import { flight, unlockMouse, viewer } from '../game/flight.js';
import { teleport } from '../game/player.js';
import { landmarks, renderPassport, stamps } from '../game/passport.js';
import { MAP_RECT, mapBase } from './minimap.js';

const mapCanvas = $('mapc');
const mapCtx = mapCanvas.getContext('2d');
let mapPin = null;
const LABELS = [...landmarks.map(m => [m.n, m.x, m.z]), ['Downtown Blacksburg', 760, -330]];

function drawMap() {
  const N = 1600;
  const k = N / MAP_RECT.s;
  const P = (x, z) => [(x - MAP_RECT.x) * k, (z - MAP_RECT.z) * k];
  mapCtx.drawImage(mapBase, 0, 0, N, N);
  mapCtx.textAlign = 'center';
  mapCtx.textBaseline = 'bottom';
  mapCtx.font = '600 25px "Barlow Semi Condensed", sans-serif';
  mapCtx.lineJoin = 'round';
  const used = [];
  for (const [n, x, z] of LABELS) {
    const [u, v] = P(x, z);
    const w = mapCtx.measureText(n).width;
    const m = landmarks.find(m => m.n === n);
    if (m) {
      mapCtx.fillStyle = stamps.has(n) ? '#861F41' : '#E5751F';
      mapCtx.strokeStyle = '#fff';
      mapCtx.lineWidth = 4;
      mapCtx.beginPath();
      mapCtx.arc(u, v, 9, 0, 7);
      mapCtx.stroke();
      mapCtx.fill();
    }
    let best = null;
    for (const [ox, oy] of [
      [0, -14],
      [0, 40],
      [w / 2 + 16, 13],
      [-w / 2 - 16, 13],
      [0, -42],
      [0, 68],
    ]) {
      if (!used.some(([a, b, c]) => Math.abs(a - u - ox) < (c + w) / 2 + 4 && Math.abs(b - v - oy) < 27)) {
        best = [u + ox, v + oy];
        break;
      }
    }
    if (!best) {
      best = [u, v - 14];
    }
    used.push([...best, w]);
    mapCtx.strokeStyle = 'rgba(251,244,228,.95)';
    mapCtx.lineWidth = 7;
    mapCtx.strokeText(n, ...best);
    mapCtx.fillStyle = '#3a1420';
    mapCtx.fillText(n, ...best);
  }
  const [u, v] = P(walk.on ? walk.x : viewer().x, walk.on ? walk.z : viewer().z);
  mapCtx.save();
  mapCtx.translate(u, v);
  mapCtx.rotate(walk.on ? walk.face : flight.yaw);
  mapCtx.fillStyle = '#861F41';
  mapCtx.strokeStyle = '#fff';
  mapCtx.lineWidth = 6;
  mapCtx.beginPath();
  mapCtx.moveTo(0, -24);
  mapCtx.lineTo(17, 18);
  mapCtx.lineTo(0, 8);
  mapCtx.lineTo(-17, 18);
  mapCtx.closePath();
  mapCtx.stroke();
  mapCtx.fill();
  mapCtx.restore();
  if (mapPin) {
    const [a, b] = P(...mapPin);
    mapCtx.strokeStyle = '#861F41';
    mapCtx.lineWidth = 6;
    mapCtx.fillStyle = '#E5751F';
    mapCtx.beginPath();
    mapCtx.arc(a, b - 30, 17, Math.PI * 0.85, Math.PI * 0.15);
    mapCtx.lineTo(a, b);
    mapCtx.closePath();
    mapCtx.fill();
    mapCtx.stroke();
  }
  $('mGo').disabled = $('mDrop').disabled = !mapPin;
}

export const openMap = on => {
  if (on) {
    unlockMouse();
  }
  walk.keys = {};
  $('pass').classList.remove('show');
  $('mapm').classList.toggle('show', on);
  if (on) {
    mapPin = null;
    drawMap();
    document.fonts?.ready.then(drawMap);
  }
};
export const openPass = on => {
  if (on) {
    unlockMouse();
  }
  walk.keys = {};
  $('mapm').classList.remove('show');
  $('pass').classList.toggle('show', on);
  if (on) {
    renderPassport();
  }
};

mapCanvas.addEventListener('click', e => {
  const r = mapCanvas.getBoundingClientRect();
  mapPin = [
    MAP_RECT.x + ((e.clientX - r.left) / r.width) * MAP_RECT.s,
    MAP_RECT.z + ((e.clientY - r.top) / r.height) * MAP_RECT.s,
  ];
  drawMap();
});
$('mapq').addEventListener('input', e => {
  const b = buildings.find(b => b.n && b.n.toLowerCase() === e.target.value.trim().toLowerCase());
  if (b) {
    mapPin = b._c.slice();
    drawMap();
  }
});
$('mGo').onclick = () => {
  openMap(false);
  teleport(...mapPin);
};
$('mDrop').onclick = () => {
  openMap(false);
  teleport(...mapPin, true);
};
$('mClose').onclick = () => openMap(false);
$('bMap').onclick = () => {
  $('bMap').blur();
  openMap(true);
};
$('mini').onclick = () => openMap(true);
$('bPass').onclick = () => {
  $('bPass').blur();
  openPass(true);
};
$('pass').querySelector('.close').onclick = () => openPass(false);

for (const id of ['mapm', 'pass']) {
  $(id).addEventListener('click', e => {
    if (e.target.id === id) {
      $(id).classList.remove('show');
    }
  });
}

$('plist').addEventListener('click', e => {
  const i = e.target.dataset.i;
  if (i == null) {
    return;
  }
  const m = landmarks[i];
  openPass(false);
  const a = Math.random() * 6.28;
  const o = m.poly ? 70 : (m.r || 20) + 40;
  teleport(m.x + Math.cos(a) * o, m.z + Math.sin(a) * o);
  walk.yaw = walk.face = Math.atan2(m.x - walk.x, -(m.z - walk.z));
});
