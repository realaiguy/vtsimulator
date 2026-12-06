// Merges building geometry into meshes
import * as THREE from 'three';
import { orientedBox, pointInPolygon, rng, toPoints } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { state } from '../core/state.js';
import { requestDraw, scene } from '../core/renderer.js';
import { landmarkMats, roofFlatMat, roofSlopeMat, seatMat, wallMats } from './materials.js';
import { buckets } from './geometry.js';
import { buildings } from './buildings.js';

export const buildingMeshes = [];
const townMeshes = [];
const ROOF_MATS = { rs: roofSlopeMat, rf: roofFlatMat, seat: seatMat, ...landmarkMats };

for (const [k, a] of buckets) {
  if (!a.p.length) {
    continue;
  }
  const [kind, c2, g2] = k.split('|');
  const grp = kind === 'w' ? g2 : c2;
  const m = new THREE.Mesh(a.geo(), kind === 'w' ? wallMats[c2] : ROOF_MATS[kind]);
  m.castShadow = m.receiveShadow = true;
  m.userData.grp = grp;
  scene.add(m);
  buildingMeshes.push(m);
  if (grp !== 'vt') {
    townMeshes.push(m);
  }
}

let townAt = null;

export function updateTown(f, force) {
  if (!force && townAt && Math.hypot(f.x - townAt.x, f.z - townAt.z) < 40) {
    return;
  }
  townAt = f.clone();
  let ch = false;
  for (const m of townMeshes) {
    const bs = m.geometry.boundingSphere;
    const d = Math.hypot(bs.center.x - f.x, bs.center.z - f.z) - bs.radius;
    const v = state.townMode === 'all' || (state.townMode === 'near' && d < 700);
    if (m.visible !== v) {
      m.visible = v;
      ch = true;
    }
  }
  if (ch) {
    state.shadowDirty = true;
    requestDraw();
  }
}

{
  const rt = [];
  for (let id = 0; id < buildings.length; id++) {
    const b = buildings[id];
    if (
      b.r ||
      b.custom ||
      b.n === 'Burruss Hall' ||
      !['stone', 'brick', 'concrete', 'glass'].includes(b.c) ||
      b.h < 9
    ) {
      continue;
    }
    const o = orientedBox(b._p);
    if (o.A < 900) {
      continue;
    }
    const r = rng(id);
    const n = Math.min(6, Math.floor(o.A / 1500) + 1);
    for (let k = 0; k < n; k++) {
      const u = (r() - 0.5) * o.L * 0.6;
      const v = (r() - 0.5) * o.W * 0.5;
      const x = o.cx + u * Math.cos(o.a) - v * Math.sin(o.a);
      const z = o.cz + u * Math.sin(o.a) + v * Math.cos(o.a);
      const tier = b.v
        ? b.v.find(
            q =>
              pointInPolygon(x, z, toPoints(q.p)) &&
              !(q.o || []).some(h => pointInPolygon(x, z, toPoints(h))),
          )
        : b;
      if (tier && pointInPolygon(x, z, b._p)) {
        rt.push([x, b.b + tier.h, z, o.a, 2 + r() * 3, 1.2 + r() * 1.4, 2 + r() * 3]);
      }
    }
  }
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(g, new Toon({ color: 0xb5b8ba }), rt.length);
  const d = new THREE.Object3D();
  rt.forEach(([x, y, z, a, w, h, dd], k) => {
    d.position.set(x, y, z);
    d.rotation.set(0, -a, 0);
    d.scale.set(w, h, dd);
    d.updateMatrix();
    im.setMatrixAt(k, d.matrix);
  });
  im.castShadow = true;
  im.receiveShadow = true;
  scene.add(im);
}
