// Cars, buses and pedestrians
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE, status, tick } from '../core/dom.js';
import { rng, toPoints } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { campus } from './data.js';
import { groundHeight } from './heights.js';
import { scene } from '../core/renderer.js';
import { inBuilding } from './collision.js';

status(0.82);
await tick();

export const paintGeometry = (g, c) => {
  g = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(g.attributes)) {
    if (!['position', 'normal'].includes(a)) {
      g.deleteAttribute(a);
    }
  }
  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      new Array(g.attributes.position.count).fill(0).flatMap(() => c),
      3,
    ),
  );
  return g;
};
const extrudeProfile = (p, w) => {
  const sh = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2);
  return g;
};
const carGeo = (() => {
  const wheels = [];
  for (const [x, z] of [
    [1.38, 0.84],
    [-1.36, 0.84],
    [1.38, -0.84],
    [-1.36, -0.84],
  ]) {
    const w = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 12);
    w.rotateX(Math.PI / 2);
    w.translate(x, 0.33, z);
    wheels.push(paintGeometry(w, [0.03, 0.03, 0.03]));
  }
  const body = extrudeProfile(
    [
      [-2.2, 0.3],
      [2.18, 0.3],
      [2.26, 0.56],
      [2.1, 0.76],
      [1.05, 0.93],
      [-1.75, 0.97],
      [-2.2, 0.9],
      [-2.26, 0.6],
    ],
    1.8,
  );
  const cab = extrudeProfile(
    [
      [-1.95, 0.94],
      [-1.4, 1.4],
      [0.2, 1.43],
      [1.1, 0.9],
    ],
    1.56,
  );
  const roof = extrudeProfile(
    [
      [-1.42, 1.39],
      [-1.3, 1.46],
      [0.1, 1.48],
      [0.24, 1.42],
    ],
    1.5,
  );
  return mergeGeometries([
    paintGeometry(body, [1, 1, 1]),
    paintGeometry(cab, [0.035, 0.045, 0.055]),
    paintGeometry(roof, [1, 1, 1]),
    ...wheels,
  ]);
})();
const carMat = new Toon({ vertexColors: true });
const CAR_COLORS = [
  '#e8e8e6',
  '#151618',
  '#9ea3a8',
  '#5d6166',
  '#7a1e28',
  '#1f3550',
  '#e4e0d6',
  '#2e4a3a',
  '#c9c3b5',
  '#3c4c66',
  '#861F41',
  '#b8b9bb',
];
const parked = [];

{
  const r = rng(8);
  for (const rd of campus.R) {
    if (rd.k === 'service' && rd.w === 6) {
      const a = rd.p;
      for (let i = 0; i < a.length - 2; i += 2) {
        const x1 = a[i];
        const z1 = a[i + 1];
        const x2 = a[i + 2];
        const z2 = a[i + 3];
        const L = Math.hypot(x2 - x1, z2 - z1);
        const dx = (x2 - x1) / L;
        const dz = (z2 - z1) / L;
        for (let t = 2.8; t < L - 1.4; t += 2.75) {
          for (const s of [-1, 1]) {
            if (r() > 0.62) {
              continue;
            }
            const x = x1 + dx * t - dz * s * 5.6;
            const z = z1 + dz * t + dx * s * 5.6;
            if (inBuilding(x, z, 1) >= 0) {
              continue;
            }
            parked.push([x, z, Math.atan2(dz, dx) + (Math.PI / 2) * s + (r() - 0.5) * 0.06]);
          }
        }
      }
      if (parked.length > (MOBILE ? 1500 : 3500)) {
        break;
      }
    }
  }
}

const vehicleRoads = campus.R.map((rd, i) => ({ rd, i }))
  .filter(
    ({ rd }) =>
      [
        'primary',
        'secondary',
        'tertiary',
        'residential',
        'unclassified',
        'primary_link',
        'secondary_link',
        'tertiary_link',
      ].includes(rd.k) && !rd.br,
  )
  .map(({ rd }) => {
    const p = toPoints(rd.p);
    const cum = [0];
    for (let i = 1; i < p.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    }
    return { p, cum, L: cum[cum.length - 1], w: rd.w, k: rd.k, o: rd.o };
  })
  .filter(v => v.L > 4);
const movers = [];
const roadNodes = new Map();

vehicleRoads.forEach((v, i) =>
  v.p.forEach((q, j) => {
    const k = q[0] + ',' + q[1];
    if (!roadNodes.has(k)) {
      roadNodes.set(k, []);
    }
    roadNodes.get(k).push([i, v.cum[j]]);
  }),
);

function nextRoad(m, atEnd) {
  const v = m.v;
  const q = v.p[atEnd ? v.p.length - 1 : 0];
  const opt = [];
  for (const [i, s] of roadNodes.get(q[0] + ',' + q[1]) || []) {
    const w = vehicleRoads[i];
    if (w === v) {
      continue;
    }
    if (s < w.L - 2) {
      opt.push([w, s, 1]);
    }
    if (s > 2 && !w.o) {
      opt.push([w, s, -1]);
    }
  }
  if (opt.length) {
    [m.v, m.s, m.dir] = opt[(Math.random() * opt.length) | 0];
    return;
  }
  m.v = vehicleRoads[(Math.random() * vehicleRoads.length) | 0];
  m.s = Math.random() * m.v.L;
  m.dir = m.v.o || Math.random() < 0.5 ? 1 : -1;
  m.a = null;
}

{
  const r = rng(44);
  const tot = vehicleRoads.reduce(
    (s, v) =>
      s +
      v.L *
        (v.k.startsWith('primary')
          ? 3
          : v.k.startsWith('secondary')
            ? 2.2
            : v.k.startsWith('tertiary')
              ? 1.6
              : 0.6),
    0,
  );
  const N = MOBILE ? 110 : 240;
  for (let k = 0; k < N; k++) {
    let t = r() * tot;
    let v;
    for (v of vehicleRoads) {
      t -=
        v.L *
        (v.k.startsWith('primary')
          ? 3
          : v.k.startsWith('secondary')
            ? 2.2
            : v.k.startsWith('tertiary')
              ? 1.6
              : 0.6);
      if (t <= 0) {
        break;
      }
    }
    movers.push({
      v,
      s: r() * v.L,
      dir: v.o ? 1 : r() < 0.5 ? 1 : -1,
      sp:
        (v.k.startsWith('primary')
          ? 15
          : v.k.startsWith('secondary')
            ? 13
            : v.k.startsWith('tertiary')
              ? 11
              : 8) *
        (0.85 + r() * 0.3),
    });
  }
}

const BUS_COUNT = 7;
const busGeo = (() => {
  const ps = [
    paintGeometry(new THREE.BoxGeometry(11.6, 2.5, 2.5).translate(0, 1.75, 0), [0.86, 0.86, 0.85]),
    paintGeometry(new THREE.BoxGeometry(11.65, 0.45, 2.54).translate(0, 0.85, 0), [0.24, 0.012, 0.05]),
    paintGeometry(new THREE.BoxGeometry(11.64, 0.16, 2.54).translate(0, 1.2, 0), [0.8, 0.18, 0.013]),
    paintGeometry(new THREE.BoxGeometry(10.6, 0.95, 2.54).translate(-0.2, 2.15, 0), [0.02, 0.025, 0.03]),
    paintGeometry(new THREE.BoxGeometry(11.66, 1.2, 2.2).translate(0, 2, 0), [0.02, 0.025, 0.03]),
    paintGeometry(new THREE.BoxGeometry(4, 0.3, 1.8).translate(-1, 3.1, 0), [0.7, 0.7, 0.7]),
  ];
  for (const x of [3.7, -3.4]) {
    for (const z of [1.15, -1.15]) {
      ps.push(
        paintGeometry(
          new THREE.CylinderGeometry(0.48, 0.48, 0.26, 12).rotateX(Math.PI / 2).translate(x, 0.48, z),
          [0.03, 0.03, 0.03],
        ),
      );
    }
  }
  return mergeGeometries(ps);
})();
export const busMesh = new THREE.InstancedMesh(busGeo, carMat, BUS_COUNT);

busMesh.frustumCulled = false;
scene.add(busMesh);

const parkedMesh = new THREE.InstancedMesh(carGeo, carMat, parked.length);

parkedMesh.castShadow = parkedMesh.receiveShadow = true;
scene.add(parkedMesh);

export const carMesh = new THREE.InstancedMesh(carGeo, carMat, movers.length - BUS_COUNT);

carMesh.castShadow = false;
carMesh.receiveShadow = true;
carMesh.frustumCulled = false;

{
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  const r = rng(3);
  parked.forEach(([x, z, a], k) => {
    d.position.set(x, groundHeight(x, z), z);
    d.rotation.set(0, -a, 0);
    d.updateMatrix();
    parkedMesh.setMatrixAt(k, d.matrix);
    parkedMesh.setColorAt(k, c.set(CAR_COLORS[(r() * CAR_COLORS.length) | 0]));
  });
  parkedMesh.computeBoundingSphere();
  for (let k = 0; k < movers.length - BUS_COUNT; k++) {
    carMesh.setColorAt(k, c.set(CAR_COLORS[(r() * CAR_COLORS.length) | 0]));
  }
}

scene.add(carMesh);

const lightGeo = (() => {
  const f = [];
  for (const [x, z, c] of [
    [2.21, 0.6, [1, 0.95, 0.8]],
    [2.21, -0.6, [1, 0.95, 0.8]],
    [-2.21, 0.6, [1, 0.1, 0.08]],
    [-2.21, -0.6, [1, 0.1, 0.08]],
  ]) {
    const g = new THREE.BoxGeometry(0.05, 0.16, 0.34).toNonIndexed();
    g.translate(x, 0.82, z);
    g.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(
        new Array(g.attributes.position.count).fill(0).flatMap(() => c),
        3,
      ),
    );
    f.push(g);
  }
  return mergeGeometries(f);
})();
export const carLightMat = new THREE.MeshBasicMaterial({
  vertexColors: true,
  toneMapped: false,
  transparent: true,
  opacity: 0,
});
export const carLights = new THREE.InstancedMesh(lightGeo, carLightMat, movers.length);

carLights.frustumCulled = false;
scene.add(carLights);

const walkways = campus.R.filter(
  rd =>
    ['footway', 'pedestrian'].includes(rd.k) &&
    rd.p[0] > -800 &&
    rd.p[0] < 800 &&
    rd.p[1] > -700 &&
    rd.p[1] < 1000,
)
  .map(rd => {
    const p = toPoints(rd.p);
    const cum = [0];
    for (let i = 1; i < p.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    }
    return { p, cum, L: cum[cum.length - 1], w: rd.w };
  })
  .filter(v => v.L > 25);
const pedestrians = [];

{
  const r = rng(91);
  const N = MOBILE ? 180 : 420;
  for (let k = 0; k < N && walkways.length; k++) {
    const v = walkways[(r() * walkways.length) | 0];
    pedestrians.push({
      v,
      s: r() * v.L,
      dir: r() < 0.5 ? 1 : -1,
      sp: 1.1 + r() * 0.5,
      off: (r() - 0.5) * v.w * 0.6,
      ph: r() * 6,
    });
  }
}

const pedestrianTime = { value: 0 };
const pedestrianGeo = (() => {
  const part = (g, id, sw, piv) => {
    g = g.index ? g.toNonIndexed() : g;
    for (const a of Object.keys(g.attributes)) {
      if (!['position', 'normal'].includes(a)) {
        g.deleteAttribute(a);
      }
    }
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(1), 3));
    g.setAttribute(
      'aP',
      new THREE.Float32BufferAttribute(
        new Array(n).fill(0).flatMap(() => [id, sw, piv]),
        3,
      ),
    );
    return g;
  };
  const ps = [];
  for (const s of [1, -1]) {
    ps.push(
      part(new THREE.CylinderGeometry(0.095, 0.065, 0.86, 7).translate(0, 0.45, s * 0.095), 1, s, 0.88),
    );
    ps.push(part(new THREE.BoxGeometry(0.25, 0.08, 0.1).translate(0.04, 0.04, s * 0.095), 3, s, 0.88));
    ps.push(
      part(new THREE.CylinderGeometry(0.055, 0.045, 0.6, 6).translate(0, 1.12, s * 0.25), 0, -s * 0.8, 1.4),
    );
    ps.push(part(new THREE.SphereGeometry(0.05, 6, 5).translate(0, 0.8, s * 0.25), 2, -s * 0.8, 1.4));
  }
  ps.push(
    part(new THREE.CylinderGeometry(0.21, 0.165, 0.6, 10).scale(0.72, 1, 1).translate(0, 1.14, 0), 0, 0, 0),
  );
  ps.push(part(new THREE.SphereGeometry(0.21, 10, 5).scale(0.7, 0.36, 1).translate(0, 1.43, 0), 0, 0, 0));
  ps.push(part(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 7).translate(0, 1.5, 0), 2, 0, 0));
  ps.push(
    part(new THREE.SphereGeometry(0.115, 12, 9).scale(1, 1.18, 0.92).translate(0.01, 1.64, 0), 2, 0, 0),
  );
  ps.push(
    part(
      new THREE.SphereGeometry(0.125, 10, 7, 0, 6.29, 0, 1.75).rotateZ(0.35).translate(-0.015, 1.67, 0),
      3,
      0,
      0,
    ),
  );
  ps.push(part(new THREE.BoxGeometry(0.16, 0.42, 0.3).translate(-0.21, 1.2, 0), 4, 0, 0));
  return mergeGeometries(ps);
})();
const pedestrianMat = new Toon({ vertexColors: true });

pedestrianMat.onBeforeCompile = sh => {
  sh.uniforms.uPed = pedestrianTime;
  sh.vertexShader = sh.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nattribute vec3 aP; uniform float uPed; float ph1(float n){ return fract(sin(n*12.9898)*43758.5453); }',
    )
    .replace(
      '#include <color_vertex>',
      `#include <color_vertex>
    { float a = ph1(float(gl_InstanceID)+1.0), b = ph1(float(gl_InstanceID)+37.0); if (aP.x > 3.5) vColor = b < .5 ? vec3(.02,.02,.025) : vec3(.05,.06,.10); else if (aP.x > 2.5) vColor = mix(vec3(.012,.009,.007), vec3(.22,.13,.06), b*b); else if (aP.x > 1.5) vColor = mix(vec3(.60,.38,.27), vec3(.11,.055,.034), a); else if (aP.x > .5) vColor = b < .45 ? vec3(.03,.045,.09) : b < .75 ? vec3(.02,.02,.022) : vec3(.23,.18,.12); }`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
    { float a = ph1(float(gl_InstanceID)+1.0); transformed.x += sin(uPed*6.4 + a*6.283)*aP.y*(aP.z - position.y)*.52*step(.01, aP.z); if (aP.x > 3.5 && a > .6) transformed.x = -.08; transformed *= .93 + .14*a; }`,
    );
};

export const pedestrianMesh = new THREE.InstancedMesh(pedestrianGeo, pedestrianMat, pedestrians.length);

pedestrianMesh.castShadow = false;
pedestrianMesh.frustumCulled = false;

{
  const c = new THREE.Color();
  const r = rng(19);
  pedestrians.forEach((p, k) =>
    pedestrianMesh.setColorAt(
      k,
      c.set(
        [
          '#861F41',
          '#E5751F',
          '#1f2a44',
          '#e9e6df',
          '#3a5a40',
          '#5b6770',
          '#c23b3b',
          '#2d2d30',
          '#7a6c5d',
          '#86a5c9',
        ][(r() * 10) | 0],
      ),
    ),
  );
}

scene.add(pedestrianMesh);

function along(v, s) {
  const cum = v.cum;
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (cum[m] > s) {
      hi = m;
    } else {
      lo = m;
    }
  }
  const a = v.p[lo];
  const b = v.p[hi];
  const L = cum[hi] - cum[lo] || 1;
  const t = (s - cum[lo]) / L;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / L, (b[1] - a[1]) / L];
}

export const dummy = new THREE.Object3D();

export function stepLife(dt, now) {
  pedestrianTime.value = now * 0.001;
  movers.forEach((m, k) => {
    m.s += m.sp * dt * m.dir;
    if (m.s > m.v.L) {
      nextRoad(m, true);
    } else if (m.s < 0) {
      nextRoad(m, false);
    }
    const [x, z, dx, dz] = along(m.v, m.s);
    const sd = m.v.o ? 0 : m.v.w / 4;
    const ox = x - dz * sd * m.dir;
    const oz = z + dx * sd * m.dir;
    dummy.position.set(ox, groundHeight(ox, oz), oz);
    const ta = Math.atan2(dz * m.dir, dx * m.dir);
    if (m.a == null) {
      m.a = ta;
      m.px = ox;
      m.pz = oz;
    }
    let da = ta - m.a;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    m.a += da * Math.min(1, dt * 5);
    const f = Math.hypot(ox - m.px, oz - m.pz) > 25 ? 1 : Math.min(1, dt * 7);
    m.px += (ox - m.px) * f;
    m.pz += (oz - m.pz) * f;
    dummy.position.set(m.px, groundHeight(m.px, m.pz), m.pz);
    dummy.rotation.set(0, -m.a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    if (k < BUS_COUNT) {
      busMesh.setMatrixAt(k, dummy.matrix);
    } else {
      carMesh.setMatrixAt(k - BUS_COUNT, dummy.matrix);
    }
    carLights.setMatrixAt(k, dummy.matrix);
  });
  busMesh.instanceMatrix.needsUpdate = true;
  carMesh.instanceMatrix.needsUpdate = true;
  carLights.instanceMatrix.needsUpdate = true;
  pedestrians.forEach((p, k) => {
    p.s += p.sp * dt * p.dir;
    if (p.s > p.v.L || p.s < 0) {
      p.dir *= -1;
      p.s = Math.max(0, Math.min(p.v.L, p.s));
    }
    const [x, z, dx, dz] = along(p.v, p.s);
    const px = x - dz * p.off;
    const pz = z + dx * p.off;
    dummy.position.set(px, groundHeight(px, pz) + Math.abs(Math.sin(now * 0.0055 * p.sp + p.ph)) * 0.05, pz);
    dummy.rotation.set(0, -Math.atan2(dz * p.dir, dx * p.dir), 0);
    dummy.updateMatrix();
    pedestrianMesh.setMatrixAt(k, dummy.matrix);
  });
  pedestrianMesh.instanceMatrix.needsUpdate = true;
}
