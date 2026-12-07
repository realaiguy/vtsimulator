// Player and bike models
import * as THREE from 'three';
import { store } from '../core/dom.js';
import { Toon } from '../core/toon.js';
import { scene } from '../core/renderer.js';

export const LOOK_OPTIONS = {
  Shirt: ['#861F41', '#E5751F', '#f1ece0', '#2f4d7d', '#3f7d58', '#2a2a30'],
  Hair: ['#2a1d16', '#5b3a22', '#a8742f', '#d8b368', '#8a3524', '#8d8a88'],
  Skin: ['#f0c5a0', '#d9a27c', '#b57a52', '#8a5636', '#5b3725'],
};
export const look = store.get('look', { Shirt: '#861F41', Hair: '#2a1d16', Skin: '#d9a27c' });
export const avatarMats = {
  Shirt: new Toon({ color: look.Shirt }),
  Hair: new Toon({ color: look.Hair }),
  Skin: new Toon({ color: look.Skin }),
  jean: new Toon({ color: '#3d5a8c' }),
  shoe: new Toon({ color: '#f3efe6' }),
  pack: new Toon({ color: '#E5751F' }),
  dark: new Toon({ color: '#2b2a30' }),
  metal: new Toon({ color: '#861F41' }),
  rim: new Toon({ color: '#c9ccd2' }),
};
export const addMesh = (p, g, m, x = 0, y = 0, z = 0) => {
  const q = new THREE.Mesh(g, m);
  q.position.set(x, y, z);
  p.add(q);
  return q;
};
const addGroup = (p, x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
};
export const THIGH = 0.42;
export const SHIN = 0.4;
export const CRANK = 0.16;
export const hero = new THREE.Group();

hero.visible = false;
scene.add(hero);

export const body = addGroup(hero, 0, 0, 0);
export const hips = addGroup(body, 0, 0.92, 0);
export const joints = (() => {
  const tr = addGroup(hips, 0, 0, 0);
  addMesh(tr, new THREE.CapsuleGeometry(0.19, 0.3, 4, 14).scale(1.12, 1, 0.74), avatarMats.Shirt, 0, 0.33, 0);
  addMesh(
    tr,
    new THREE.CapsuleGeometry(0.175, 0.06, 4, 12).scale(1.02, 1, 0.78),
    avatarMats.jean,
    0,
    0.03,
    0,
  );
  addMesh(tr, new THREE.TorusGeometry(0.115, 0.055, 8, 16).rotateX(1.25), avatarMats.Shirt, 0, 0.64, 0.05);
  addMesh(tr, new THREE.CylinderGeometry(0.06, 0.07, 0.14, 10), avatarMats.Skin, 0, 0.66, 0);
  const head = addGroup(tr, 0, 0.84, 0);
  addMesh(head, new THREE.SphereGeometry(0.158, 18, 14).scale(0.95, 1.12, 1), avatarMats.Skin);
  addMesh(
    head,
    new THREE.SphereGeometry(0.174, 18, 12, 0, 6.29, 0, 1.75).rotateX(0.42).scale(0.98, 1.08, 1.02),
    avatarMats.Hair,
    0,
    0.025,
    0.012,
  );
  addMesh(head, new THREE.SphereGeometry(0.07, 10, 8).scale(1.6, 0.55, 0.8), avatarMats.Hair, 0, 0.135, -0.1);
  for (const s of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(0.018, 8, 6), avatarMats.dark, s * 0.055, 0.01, -0.15);
    addMesh(head, new THREE.SphereGeometry(0.03, 8, 6), avatarMats.Skin, s * 0.155, 0, 0.01);
  }
  addMesh(tr, new THREE.CapsuleGeometry(0.14, 0.2, 4, 12).scale(1.1, 1, 0.62), avatarMats.pack, 0, 0.33, 0.2);
  addMesh(tr, new THREE.BoxGeometry(0.2, 0.15, 0.06), avatarMats.Shirt, 0, 0.24, 0.29);
  for (const s of [-1, 1]) {
    addMesh(tr, new THREE.BoxGeometry(0.045, 0.36, 0.02), avatarMats.pack, s * 0.115, 0.42, -0.142);
  }
  const limb = s => {
    const sh = addGroup(tr, s * 0.26, 0.56, 0);
    addMesh(sh, new THREE.CapsuleGeometry(0.068, 0.2, 4, 10), avatarMats.Shirt, 0, -0.13, 0);
    const el = addGroup(sh, 0, -0.29, 0);
    addMesh(el, new THREE.CapsuleGeometry(0.056, 0.17, 4, 10), avatarMats.Shirt, 0, -0.1, 0);
    addMesh(el, new THREE.SphereGeometry(0.06, 10, 8), avatarMats.Skin, 0, -0.25, 0);
    sh.rotation.z = s * 0.1;
    const hp = addGroup(hips, s * 0.1, 0, 0);
    addMesh(hp, new THREE.CapsuleGeometry(0.092, 0.25, 4, 10), avatarMats.jean, 0, -0.18, 0);
    const kn = addGroup(hp, 0, -THIGH, 0);
    addMesh(kn, new THREE.CapsuleGeometry(0.074, 0.25, 4, 10), avatarMats.jean, 0, -0.17, 0);
    const ft = addGroup(kn, 0, -SHIN, 0);
    addMesh(ft, new THREE.BoxGeometry(0.125, 0.1, 0.27), avatarMats.shoe, 0, -0.04, -0.05);
    return { side: s, sh, el, hp, kn, ft };
  };
  return { tr, head, R: limb(1), L: limb(-1) };
})();
const tube = (p, a, b, r, m) => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const q = addMesh(p, new THREE.CylinderGeometry(r, r, d.length(), 8), m);
  q.position.copy(A).addScaledVector(d, 0.5);
  q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return q;
};
export const bike = new THREE.Group();

bike.visible = false;
scene.add(bike);

export const bikeIn = addGroup(bike, 0, 0, 0);
export const crank = addGroup(bikeIn, 0, 0.3, 0.06);
export const wheels = [];

for (const z of [-0.54, 0.54]) {
  const w = addGroup(bikeIn, 0, 0.35, z);
  addMesh(w, new THREE.TorusGeometry(0.32, 0.032, 8, 26).rotateY(Math.PI / 2), avatarMats.dark);
  addMesh(w, new THREE.TorusGeometry(0.285, 0.012, 6, 26).rotateY(Math.PI / 2), avatarMats.rim);
  for (let k = 0; k < 4; k++) {
    addMesh(w, new THREE.BoxGeometry(0.008, 0.57, 0.012).rotateX((k * Math.PI) / 4), avatarMats.rim);
  }
  wheels.push(w);
}
for (const [a, b, r] of [
  [[0, 0.3, 0.06], [0, 0.86, 0.22], 0.022],
  [[0, 0.3, 0.06], [0, 0.74, -0.36], 0.026],
  [[0, 0.8, 0.2], [0, 0.82, -0.38], 0.022],
  [[0, 0.35, 0.54], [0, 0.3, 0.06], 0.015],
  [[0, 0.35, 0.54], [0, 0.78, 0.2], 0.015],
  [[0, 0.35, -0.54], [0, 0.98, -0.35], 0.02],
]) {
  tube(bikeIn, a, b, r, avatarMats.metal);
}

tube(bikeIn, [-0.27, 1.04, -0.3], [0.27, 1.04, -0.3], 0.018, avatarMats.dark);
tube(bikeIn, [0, 0.96, -0.36], [0, 1.04, -0.32], 0.018, avatarMats.dark);
addMesh(bikeIn, new THREE.BoxGeometry(0.15, 0.06, 0.27), avatarMats.dark, 0, 0.92, 0.24);
addMesh(bikeIn, new THREE.BoxGeometry(0.34, 0.2, 0.22), avatarMats.pack, 0, 0.88, -0.56);
export const pedals = [-1, 1].map(s => {
  tube(crank, [s * 0.04, 0, 0], [s * 0.04, s * CRANK, 0], 0.012, avatarMats.rim);
  return addMesh(crank, new THREE.BoxGeometry(0.1, 0.025, 0.08), avatarMats.dark, s * 0.1, s * CRANK, 0);
});

export const wing = new THREE.Group();

wing.visible = false;
body.add(wing);

for (let k = 0; k < 9; k++) {
  const a0 = (-0.5 + k / 9) * 1.9;
  const a1 = (-0.5 + (k + 1) / 9) * 1.9;
  const R0 = 3.1;
  const g = new THREE.BufferGeometry();
  const y = a => 1.1 + Math.cos(a) * R0;
  const x = a => Math.sin(a) * R0 * 1.15;
  const v = [
    x(a0),
    y(a0),
    -0.9,
    x(a1),
    y(a1),
    -0.9,
    x(a1),
    y(a1) - 0.12,
    0.8,
    x(a0),
    y(a0),
    -0.9,
    x(a1),
    y(a1) - 0.12,
    0.8,
    x(a0),
    y(a0) - 0.12,
    0.8,
  ];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  wing.add(
    new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({ color: k % 2 ? '#E5751F' : '#861F41', side: THREE.DoubleSide }),
    ),
  );
  if (k % 2 === 0) {
    for (const s of [-1, 1]) {
      const l = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(s * 0.26, 1.5, 0),
          new THREE.Vector3(x(a0), y(a0), 0),
        ]),
        new THREE.LineBasicMaterial({ color: 0x3a3340 }),
      );
      wing.add(l);
    }
  }
}

export const blob = new THREE.Mesh(
  new THREE.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({
    color: 0x1b2448,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  }),
);

blob.visible = false;
scene.add(blob);
