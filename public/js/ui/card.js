// Building card and labels
import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { orientedBox } from '../core/math.js';
import { CHAPEL, toLatLon } from '../world/data.js';
import { WATER, groundHeight } from '../world/heights.js';
import { camera, canvas, requestDraw, scene } from '../core/renderer.js';
import { MATERIAL_NAMES, TYPE_NAMES, buildings } from '../world/buildings.js';
import { memorialCourt } from '../world/landmarks/chapel.js';
import { buildingMeshes } from '../world/campus.js';
import { inBuilding } from '../world/collision.js';
import { walk } from '../game/player-state.js';
import { controls, flyTo } from '../game/camera.js';
import { setMode } from '../game/modes.js';

export const INFO = {
  'War Memorial Chapel':
    'The eight pylons stand for Brotherhood, Honor, Leadership, Sacrifice, Service, Loyalty, Duty and Ut Prosim, and carry the names of alumni who died in military service. The chapel is underneath. Completed in 1960.',
  'Torgersen Bridge': 'Joins Torgersen Hall to Newman Library over Alumni Mall.',
};
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
export let selectedId = -1;
let selectedOutline = null;

export function pick(e) {
  const r = canvas.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const h = raycaster.intersectObjects(
    buildingMeshes.filter(m => m.visible),
    false,
  )[0];
  if (!h) {
    return select(-1);
  }
  const id = h.object.geometry.attributes.bid.getX(h.face.a);
  select(id >= 0 ? id : -1);
}

export function select(id, move) {
  selectedId = id;
  if (selectedOutline) {
    scene.remove(selectedOutline);
    selectedOutline.geometry.dispose();
    selectedOutline = null;
  }
  if (selectedTag) {
    selectedTag.el.remove();
    tags.splice(tags.indexOf(selectedTag), 1);
    selectedTag = null;
  }
  requestDraw();
  if (id < 0) {
    $('card').classList.remove('show');
    return;
  }
  const b = buildings[id];
  const p = b._p;
  const lp = [];
  for (const [x, z] of p) {
    lp.push(x, (b._top || b.b + b.h) + 0.3, z);
  }
  lp.push(p[0][0], (b._top || b.b + b.h) + 0.3, p[0][1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  selectedOutline = new THREE.Line(
    g,
    new THREE.LineBasicMaterial({ color: 0xe5751f, depthTest: false, transparent: true }),
  );
  selectedOutline.renderOrder = 10;
  scene.add(selectedOutline);
  $('cN').textContent = b.n || TYPE_NAMES[b.t] || 'Building';
  $('cM').textContent = b.n ? TYPE_NAMES[b.t] || 'Building' : '';
  $('cI').textContent = INFO[b.n] || '';
  $('cI').style.display = INFO[b.n] ? '' : 'none';
  $('cH').textContent = `${Math.round(b._h0 * 3.281)} ft`;
  for (const [id, v] of [
    ['cF', b.l],
    ['cE', b.mt && MATERIAL_NAMES[b.c]],
  ]) {
    $(id).textContent = v || '';
    $(id).style.display = $(id).previousElementSibling.style.display = v ? '' : 'none';
  }
  const [lat, lon] = toLatLon(...b._c);
  $('cMap').href = `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}`;
  $('card').classList.add('show');
  $('cWalk').onclick = () => walkTo(id);
  if (b.n) {
    const tp = b._tag || b._c;
    selectedTag = addTag(b.n, tp[0], (b._top || b.b + b.h) + 4, tp[1], id);
    selectedTag.el.classList.add('sel');
  }
  if (move) {
    const span = Math.max(40, Math.sqrt(Math.abs(orientedBox(p).A)) * 1.4);
    const t = new THREE.Vector3(b._c[0], b.b + b.h * 0.4, b._c[1]);
    const dir = camera.position.clone().sub(controls.target).setY(0).normalize();
    flyTo(
      t
        .clone()
        .addScaledVector(dir, span * 1.6)
        .add(new THREE.Vector3(0, span * 0.9 + b.h, 0)),
      t,
      1400,
    );
  }
}

export function walkTo(id) {
  const b = buildings[id];
  if (memorialCourt && id === memorialCourt.id) {
    [walk.x, walk.z] = CHAPEL.P(38, 0);
    walk.yaw = Math.atan2(b._c[0] - walk.x, -(b._c[1] - walk.z));
    walk.pitch = 0.08;
    walk.placed = true;
    return setMode(true);
  }
  let best = null;
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    for (let d = 4; d < 160; d += 3) {
      const x = b._c[0] + Math.cos(ang) * d;
      const z = b._c[1] + Math.sin(ang) * d;
      if (inBuilding(x, z, 0.6) < 0) {
        if (!best || d < best[2]) {
          best = [x, z, d, ang];
        }
        break;
      }
    }
  }
  if (!best) {
    return;
  }
  walk.x = best[0] + Math.cos(best[3]) * 8;
  walk.z = best[1] + Math.sin(best[3]) * 8;
  if (inBuilding(walk.x, walk.z, 0.6) >= 0) {
    walk.x = best[0];
    walk.z = best[1];
  }
  walk.yaw = Math.atan2(b._c[0] - walk.x, -(b._c[1] - walk.z));
  walk.pitch = 0.12;
  walk.placed = true;
  setMode(true);
}

$('x').onclick = () => select(-1);

const tagLayer = $('tags');
export const tags = [];
export let selectedTag = null;

function addTag(text, x, y, z, id) {
  const el = document.createElement('div');
  el.className = 'tg';
  el.textContent = text;
  tagLayer.appendChild(el);
  const t = { el, p: new THREE.Vector3(x, y, z), id };
  el.addEventListener('click', () => select(id, !walk.on));
  tags.push(t);
  return t;
}

for (const n of [
  'Burruss Hall',
  'War Memorial Chapel',
  'Newman Library',
  'Torgersen Bridge',
  'Squires Student Center',
  'Torgersen Hall',
  'Goodwin Hall',
  'Center for the Arts at Virginia Tech',
  'McComas Hall',
  'Pamplin Hall',
  'Hitt Hall',
  'The Inn at Virginia Tech',
  'Cassell Coliseum',
  'War Memorial Hall',
  'The Pylons',
  'Owens Hall',
  'Pritchard Hall',
  'McBryde Hall',
  'Davidson Hall',
  'Holtzman Alumni Center',
  'Kelly Hall',
  'Lavery Hall',
  'Burchard Hall',
]) {
  const id = buildings.findIndex(b => b.n === n);
  if (id >= 0) {
    const b = buildings[id];
    const tp = b._tag || b._c;
    addTag(
      n === 'Center for the Arts at Virginia Tech' ? 'Moss Arts Center' : n,
      tp[0],
      (b._top || b.b + b.h) + 4,
      tp[1],
      id,
    );
  }
}

addTag('April 16 Memorial', -86, groundHeight(-86, -86) + 5, -86, -1).el.style.pointerEvents = 'none';

{
  const st = buildings.findIndex(b => b.c === 'stand');
  if (st >= 0) {
    addTag('Lane Stadium', 340, buildings[st].b + 42, 830, st);
  }
}

addTag('Drillfield', -40, groundHeight(-40, 20) + 6, 20, -1).el.style.pointerEvents = 'none';
addTag('Duck Pond', -580, WATER[0] ? WATER[0].lvl + 6 : 620, 160, -1).el.style.pointerEvents = 'none';
