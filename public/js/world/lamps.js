// Street lamps
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { campus } from './data.js';
import { groundHeight } from './heights.js';
import { scene } from '../core/renderer.js';
import { INNER } from './painting.js';
import { lampCanvas, lampTexture } from './ground.js';
import { inBuilding, nearRoad } from './collision.js';

export const lampHead = new Toon({ color: 0xcfcabd, emissive: 0xffd39a, emissiveIntensity: 0 });

{
  const L = [];
  const r = rng(12);
  for (const rd of campus.R) {
    const veh = ['primary', 'secondary', 'tertiary', 'residential', 'unclassified'].includes(rd.k);
    const ped =
      rd.k === 'footway' &&
      rd.w >= 2.3 &&
      rd.p[0] > INNER.x &&
      rd.p[0] < INNER.x + INNER.s &&
      rd.p[1] > INNER.z &&
      rd.p[1] < INNER.z + INNER.s;
    if (!veh && !ped) {
      continue;
    }
    const p = rd.p;
    const sp = veh ? 34 : 30;
    const off = veh ? rd.w / 2 + 1.2 : 1.6;
    let carry = r() * sp;
    for (let i = 0; i < p.length - 2; i += 2) {
      const x1 = p[i];
      const z1 = p[i + 1];
      const x2 = p[i + 2];
      const z2 = p[i + 3];
      const Ls = Math.hypot(x2 - x1, z2 - z1);
      for (let t = carry; t < Ls; t += sp) {
        const x = x1 + ((x2 - x1) * t) / Ls - ((z2 - z1) / Ls) * off;
        const z = z1 + ((z2 - z1) * t) / Ls + ((x2 - x1) / Ls) * off;
        if (inBuilding(x, z, 1) < 0 && !nearRoad(x, z, 0.2) && !(Math.hypot(x - 108, z + 133) < 14)) {
          L.push([x, z, veh]);
        }
      }
      carry = carry >= Ls ? carry - Ls : sp - ((Ls - carry) % sp);
      if (L.length > 4200) {
        break;
      }
    }
  }
  {
    const g = lampCanvas[1];
    const k = 2048 / INNER.s;
    g.globalCompositeOperation = 'lighter';
    for (const [x, z, veh] of L) {
      const u = (x - INNER.x) * k;
      const v = (z - INNER.z) * k;
      const rad = (veh ? 15 : 10) * k;
      if (u < -9 || v < -9 || u > 2057 || v > 2057) {
        continue;
      }
      const gr = g.createRadialGradient(u, v, 0, u, v, rad);
      gr.addColorStop(0, 'rgba(255,255,255,.85)');
      gr.addColorStop(0.35, 'rgba(255,255,255,.32)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(u - rad, v - rad, rad * 2, rad * 2);
    }
    lampTexture.needsUpdate = true;
  }
  const pole = new THREE.CylinderGeometry(0.07, 0.1, 1, 6);
  pole.translate(0, 0.5, 0);
  const head = mergeGeometries([
    new THREE.SphereGeometry(0.24, 10, 8).scale(1, 1.35, 1).translate(0, 0.32, 0),
    new THREE.CylinderGeometry(0.2, 0.13, 0.16, 10),
  ]);
  const pm = new THREE.InstancedMesh(pole, new Toon({ color: 0x1f2326 }), L.length);
  const hm = new THREE.InstancedMesh(head, lampHead, L.length);
  const d = new THREE.Object3D();
  L.forEach(([x, z, veh], k) => {
    const y = groundHeight(x, z);
    const h = veh ? 8 : 4.2;
    d.position.set(x, y, z);
    d.scale.set(1, h, 1);
    d.rotation.set(0, 0, 0);
    d.updateMatrix();
    pm.setMatrixAt(k, d.matrix);
    d.position.set(x, y + h, z);
    d.scale.set(1, 1, 1);
    d.updateMatrix();
    hm.setMatrixAt(k, d.matrix);
  });
  pm.castShadow = true;
  scene.add(pm, hm);
}
