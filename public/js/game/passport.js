// Landmark passport
import * as THREE from 'three';
import { $, esc, store } from '../core/dom.js';
import { pointInPolygon, segmentDistance } from '../core/math.js';
import { CHAPEL } from '../world/data.js';
import { groundHeight } from '../world/heights.js';
import { scene } from '../core/renderer.js';
import { buildings } from '../world/buildings.js';
import { walk } from './player-state.js';
import { addMesh } from './avatar.js';
import { playSound } from './sound.js';

const buildingSpot = n => {
  const b = buildings.find(b => b.n === n);
  return b ? { x: b._c[0], z: b._c[1], poly: b._p, y: b._top || b.b + b.h } : null;
};
export const landmarks = [
  ['Drillfield', { x: -40, z: 20, r: 45 }, ''],
  ['Burruss Hall', buildingSpot('Burruss Hall'), ''],
  [
    'War Memorial Chapel',
    { x: CHAPEL.P(12, 0)[0], z: CHAPEL.P(12, 0)[1], r: 13, y: 641 },
    'Brotherhood, Honor, Leadership, Sacrifice, Service, Loyalty, Duty, Ut Prosim.',
  ],
  ['Torgersen Bridge', { x: 219, z: -218, r: 17, y: 647 }, ''],
  ['Newman Library', buildingSpot('Newman Library'), ''],
  ['Squires Student Center', buildingSpot('Squires Student Center'), ''],
  ['Moss Arts Center', buildingSpot('Center for the Arts at Virginia Tech'), ''],
  ['Lane Stadium', { x: 340, z: 830, r: 60 }, 'You can climb the stands.'],
  ['Cassell Coliseum', buildingSpot('Cassell Coliseum'), ''],
  ['Duck Pond', { x: -560, z: 150, r: 75 }, ''],
  ['Goodwin Hall', buildingSpot('Goodwin Hall'), ''],
  ['McComas Hall', buildingSpot('McComas Hall'), ''],
  ['Dietrick Hall', buildingSpot('Dietrick Hall'), ''],
  ['The Inn at Virginia Tech', buildingSpot('The Inn at Virginia Tech'), ''],
  ['Hahn Horticulture Garden', buildingSpot('Hahn Garden Pavilion'), ''],
]
  .filter(m => m[1])
  .map(([n, p, t]) => ({ n, t, ...p }));
export const stamps = new Set(store.get('stamps', []).filter(n => landmarks.some(m => m.n === n)));
const markerGeo = new THREE.OctahedronGeometry(0.8).scale(1, 1.35, 1);
const markerMat = new THREE.MeshBasicMaterial({ color: 0xff8a2b });
const beamMat = new THREE.MeshBasicMaterial({
  color: 0xffb066,
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  side: THREE.DoubleSide,
  fog: false,
});

for (const m of landmarks) {
  const y = Math.max(m.y || 0, groundHeight(m.x, m.z) + 4);
  m.g = new THREE.Group();
  m.g.position.set(m.x, y + 4, m.z);
  m.d = addMesh(m.g, markerGeo, markerMat);
  addMesh(m.g, new THREE.CylinderGeometry(0.35, 0.35, 70, 8, 1, true), beamMat, 0, 36, 0);
  scene.add(m.g);
}

export function renderPassport() {
  $('pCount').textContent = `${stamps.size}/${landmarks.length}`;
  $('plist').innerHTML = landmarks
    .map(
      (m, i) =>
        `<li class="${stamps.has(m.n) ? 'got' : ''}"><span>${esc(m.n)}</span>${stamps.has(m.n) ? '<span style="color:var(--maroon)">Stamped</span>' : `<button data-i="${i}">Go</button>`}</li>`,
    )
    .join('');
  const best = store.get('dash', 0);
  $('pBest').textContent = best
    ? `Drillfield Dash best: ${best.toFixed(1)} s`
    : 'Drillfield Dash: start at the orange gate.';
  for (const m of landmarks) {
    m.g.visible = !stamps.has(m.n);
  }
}

let stampTimer = 0;

export function showStamp(seal, h, p, ms = 5200) {
  const s = $('stamp');
  s.querySelector('.seal').textContent = seal;
  s.querySelector('b').textContent = h;
  s.querySelector('p').textContent = p;
  s.classList.add('show');
  clearTimeout(stampTimer);
  stampTimer = setTimeout(() => s.classList.remove('show'), ms);
}

function isNearLandmark(m) {
  if (m.poly) {
    if (pointInPolygon(walk.x, walk.z, m.poly)) {
      return true;
    }
    for (let i = 0; i < m.poly.length; i++) {
      if (segmentDistance(walk.x, walk.z, m.poly[i], m.poly[(i + 1) % m.poly.length]) < 9) {
        return true;
      }
    }
    return false;
  }
  return Math.hypot(walk.x - m.x, walk.z - m.z) < m.r;
}

export function checkLandmarks() {
  for (const m of landmarks) {
    if (!stamps.has(m.n) && isNearLandmark(m) && walk.y < groundHeight(walk.x, walk.z) + 45) {
      stamps.add(m.n);
      store.set('stamps', [...stamps]);
      renderPassport();
      playSound('stamp');
      showStamp(stamps.size, m.n, stamps.size === landmarks.length ? 'Passport complete.' : m.t);
      break;
    }
  }
}
