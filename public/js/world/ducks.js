// Ducks
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boundsOf, pointInPolygon, rng, signedArea } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { WATER } from './heights.js';
import { scene } from '../core/renderer.js';
import { dummy, paintGeometry } from './traffic.js';

const ducks = (() => {
  const w = WATER.filter(w => Math.hypot(w.p[0][0] + 560, w.p[0][1] - 150) < 260).sort(
    (a, b) => Math.abs(signedArea(b.p)) - Math.abs(signedArea(a.p)),
  )[0];
  if (!w) {
    return null;
  }
  const g = mergeGeometries([
    paintGeometry(
      new THREE.SphereGeometry(0.2, 10, 8).scale(1.5, 0.8, 1).translate(0, 0.1, 0),
      [0.42, 0.34, 0.27],
    ),
    paintGeometry(new THREE.SphereGeometry(0.1, 8, 7).translate(0.27, 0.33, 0), [0.03, 0.22, 0.11]),
    paintGeometry(
      new THREE.ConeGeometry(0.045, 0.13, 6).rotateZ(-1.57).translate(0.41, 0.32, 0),
      [0.85, 0.5, 0.05],
    ),
    paintGeometry(
      new THREE.SphereGeometry(0.1, 8, 6).scale(1, 0.6, 1).translate(-0.27, 0.17, 0),
      [0.85, 0.83, 0.8],
    ),
  ]);
  const list = [];
  const r = rng(515);
  const bb = boundsOf(w.p.flat());
  for (let k = 0; k < 900 && list.length < 22; k++) {
    const x = bb[0] + r() * (bb[2] - bb[0]);
    const z = bb[1] + r() * (bb[3] - bb[1]);
    if (
      [0, 1, 2, 3].every(q => {
        const X = x + Math.cos(q * 1.57) * 5;
        const Z = z + Math.sin(q * 1.57) * 5;
        return pointInPolygon(X, Z, w.p) && !w.holes.some(h => pointInPolygon(X, Z, h));
      })
    ) {
      list.push({ x, z, p: r() * 6, s: (r() < 0.5 ? -1 : 1) * (0.1 + r() * 0.12), r: 1.5 + r() * 3 });
    }
  }
  const im = new THREE.InstancedMesh(g, new Toon({ vertexColors: true }), list.length);
  im.frustumCulled = false;
  scene.add(im);
  return { im, list, y: w.lvl };
})();

export function stepDucks(now) {
  if (!ducks) {
    return;
  }
  ducks.list.forEach((d, i) => {
    const a = d.p + now * 0.001 * d.s;
    dummy.position.set(
      d.x + Math.cos(a) * d.r,
      ducks.y - 0.02 + Math.sin(now * 0.002 + d.p) * 0.02,
      d.z + Math.sin(a) * d.r,
    );
    dummy.rotation.set(0, -(a + (Math.sign(d.s) * Math.PI) / 2), 0);
    dummy.scale.setScalar(1.25);
    dummy.updateMatrix();
    ducks.im.setMatrixAt(i, dummy.matrix);
  });
  dummy.scale.setScalar(1);
  ducks.im.instanceMatrix.needsUpdate = true;
}
