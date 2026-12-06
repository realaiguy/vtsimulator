// Grass near the viewer
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE } from '../core/dom.js';
import { pointInPolygon, rng } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { state } from '../core/state.js';
import { groundHeight } from './heights.js';
import { asColor, requestDraw, scene } from '../core/renderer.js';
import { makeCanvas } from './textures.js';
import { INNER } from './painting.js';
import { innerCanvas } from './ground.js';
import { memorialCourt } from './landmarks/chapel.js';
import { tuftTint } from './trees.js';
import { dummy } from './traffic.js';

const grassMask = (() => {
  const N = 1024;
  const [, g] = makeCanvas(N);
  g.drawImage(innerCanvas, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data;
  const m = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    m[i] = d[i * 4 + 1] - Math.max(d[i * 4], d[i * 4 + 2]) > 14 ? 1 : 0;
  }
  return m;
})();
const isGrass = (x, z) => {
  const u = Math.floor(((x - INNER.x) / INNER.s) * 1024);
  const v = Math.floor(((z - INNER.z) / INNER.s) * 1024);
  return u >= 0 && v >= 0 && u < 1024 && v < 1024 && grassMask[v * 1024 + u] === 1;
};
const tuftTex = (() => {
  const [c, g] = makeCanvas(128);
  const r = rng(8);
  for (let i = 0; i < 54; i++) {
    const x = 4 + r() * 120;
    const h = 40 + r() * 84;
    const lean = (r() - 0.5) * 36;
    const w = 1.6 + r() * 1.8;
    const v = (190 + r() * 65) | 0;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath();
    g.moveTo(x - w, 128);
    g.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.6, x + lean, 128 - h);
    g.quadraticCurveTo(x + lean * 0.3 + w * 0.3, 128 - h * 0.6, x + w, 128);
    g.fill();
  }
  return asColor(new THREE.CanvasTexture(c));
})();
const tuftGeo = (() => {
  const ps = [];
  for (let k = 0; k < 3; k++) {
    const p = new THREE.PlaneGeometry(0.46, 0.24);
    p.translate(0, 0.11, 0);
    p.rotateY((k * Math.PI) / 3);
    ps.push(p.toNonIndexed());
  }
  const g = mergeGeometries(ps);
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) {
    n.setXYZ(i, 0, 1, 0);
  }
  return g;
})();
const upLit = m => {
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
    );
  };
  return m;
};
const TUFT_COUNT = MOBILE ? 2500 : 11000;
const tufts = new THREE.InstancedMesh(
  tuftGeo,
  upLit(new Toon({ map: tuftTex, alphaTest: 0.5, side: THREE.DoubleSide })),
  TUFT_COUNT,
);

tufts.receiveShadow = true;
tufts.frustumCulled = false;
tufts.count = 0;
scene.add(tufts);

export function updateTufts(px, pz, on) {
  if (!on) {
    if (tufts.count) {
      tufts.count = 0;
      requestDraw();
    }
    state.tuftAt = null;
    return;
  }
  if (state.tuftAt && Math.hypot(px - state.tuftAt[0], pz - state.tuftAt[1]) < 3) {
    return;
  }
  state.tuftAt = [px, pz];
  const Rr = MOBILE ? 14 : 22;
  const st = 0.34;
  const c = new THREE.Color();
  let n = 0;
  for (let i = Math.floor((px - Rr) / st); i <= Math.ceil((px + Rr) / st) && n < TUFT_COUNT; i++) {
    for (let j = Math.floor((pz - Rr) / st); j <= Math.ceil((pz + Rr) / st) && n < TUFT_COUNT; j++) {
      let h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      h -= Math.floor(h);
      if (h > 0.8) {
        continue;
      }
      let h2 = Math.sin(i * 269.5 + j * 183.3) * 43758.5453;
      h2 -= Math.floor(h2);
      const x = (i + h2) * st;
      const z = (j + h) * st;
      if (
        Math.hypot(x - px, z - pz) > Rr ||
        !isGrass(x, z) ||
        (memorialCourt && pointInPolygon(x, z, memorialCourt.poly))
      ) {
        continue;
      }
      const fd = 1 - (Math.hypot(x - px, z - pz) / Rr) ** 3;
      if (h2 > fd * 1.15) {
        continue;
      }
      dummy.position.set(x, groundHeight(x, z) - 0.03, z);
      dummy.rotation.set(0, h * 6.28, 0);
      const sc = 0.6 + h2 * 0.7;
      dummy.scale.set(sc, sc * (0.5 + h * 0.7) * (0.4 + 0.6 * fd), sc);
      dummy.updateMatrix();
      tufts.setMatrixAt(n, dummy.matrix);
      tufts.setColorAt(n, c.copy(tuftTint).multiplyScalar(0.82 + h2 * 0.3));
      n++;
    }
  }
  tufts.count = n;
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) {
    tufts.instanceColor.needsUpdate = true;
  }
  requestDraw();
}
