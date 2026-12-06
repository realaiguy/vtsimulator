// Ponds and streams
import * as THREE from 'three';
import { Toon } from '../core/toon.js';
import { WATER } from './heights.js';
import { scene } from '../core/renderer.js';

const waterMat = new Toon({ color: 0x58a5b8 });

for (const w of WATER) {
  const sh = new THREE.Shape(w.p.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of w.holes) {
    sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  }
  const g = new THREE.ShapeGeometry(sh, 2);
  g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, p.getX(i), p.getZ(i));
  }
  const m = new THREE.Mesh(g, waterMat);
  m.position.y = w.lvl;
  m.receiveShadow = true;
  scene.add(m);
}
