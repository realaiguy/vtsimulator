// Trees and seasons
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE, status, tick } from '../core/dom.js';
import { pointInPolygon, rng } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { state } from '../core/state.js';
import { CHAPEL, campus } from './data.js';
import { WATER, groundHeight } from './heights.js';
import { asColor, repeat, requestDraw, scene } from '../core/renderer.js';
import { makeCanvas } from './textures.js';
import { groundUniforms } from './ground.js';
import { roofFlatMat, roofSlopeMat } from './materials.js';
import { memorialCourt } from './landmarks/chapel.js';
import { cellKey, inBuilding, nearRoad } from './collision.js';

status(0.72);
await tick();

export const trees = [];

{
  const a = new Int16Array(Uint8Array.from(atob(campus.TL), c => c.charCodeAt(0)).buffer);
  const have = new Set();
  const cell = (x, z) => cellKey(Math.floor(x / 5), Math.floor(z / 5));
  const r = rng(77); // [x*10, z*10, height*10 (+1000 if evergreen)]
  const wet = (x, z) =>
    WATER.some(w => pointInPolygon(x, z, w.p) && !w.holes.some(h => pointInPolygon(x, z, h)));
  const shore = (x, z) =>
    [
      [8, 0],
      [-8, 0],
      [0, 8],
      [0, -8],
      [14, 14],
      [-14, -14],
    ].some(([a, c]) => wet(x + a, z + c));
  const ok = (x, z) =>
    !wet(x, z) &&
    inBuilding(x, z, 0.6) < 0 &&
    !nearRoad(x, z, 0.1) &&
    !(
      memorialCourt &&
      Math.abs(CHAPEL.inv(x, z)[1]) < 12 &&
      CHAPEL.inv(x, z)[0] > -16 &&
      CHAPEL.inv(x, z)[0] < 45
    );
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i] / 10;
    const z = a[i + 1] / 10;
    const con = a[i + 2] >= 1000 ? 1 : 0;
    const h = (a[i + 2] - con * 1000) / 10;
    have.add(cell(x, z));
    if (!ok(x, z) || (MOBILE && i % 2)) {
      continue;
    }
    trees.push([x, z, con && !shore(x, z) ? 1 : 0, 1, h]);
  }
  for (const t of campus.T) {
    let near = false;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        if (have.has(cell(t[0] + i * 5, t[1] + j * 5))) {
          near = true;
        }
      }
    }
    if (!near && ok(t[0], t[1])) {
      trees.push([t[0], t[1], t[2] ? 1 : 0, 1, 5 + r() * 3.5]);
    }
  }
}

const SEASON_COLORS = {
  spring: ['#9cc453', '#8fbb4c', '#aacb62', '#86b04a'],
  summer: ['#6ba043', '#5f943c', '#7bac4b', '#558a38'],
  fall: ['#d1502b', '#e57f2a', '#efa83a', '#c43e2e', '#a93036', '#f0bf4b', '#dc6a2a', '#8fa048'],
  winter: ['#8d7a6a', '#7c6b5e', '#9a8675'],
};
const leafTexture = twig => {
  const N = 256;
  const [c, g] = makeCanvas(N);
  const r = rng(twig ? 21 : 22);
  g.clearRect(0, 0, N, N);
  g.lineCap = 'round';
  if (twig) {
    const br = (x, y, a, l, w) => {
      if (l < 5) {
        return;
      }
      const x2 = x + Math.cos(a) * l;
      const y2 = y + Math.sin(a) * l;
      g.strokeStyle = '#e4e0da';
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      const n = 2 + (r() < 0.45);
      for (let k = 0; k < n; k++) {
        br(x2, y2, a + (r() - 0.5) * 1.25, l * (0.68 + r() * 0.16), Math.max(1.3, w * 0.72));
      }
    };
    br(N / 2, N - 6, -Math.PI / 2, 54, 6);
    br(N / 2 - 30, N - 10, -2, 42, 4);
    br(N / 2 + 30, N - 10, -1.1, 42, 4);
  } else {
    for (let k = 0; k < 190; k++) {
      const a = r() * 6.283;
      const q = Math.sqrt(r()) * 88;
      const x = N / 2 + Math.cos(a) * q;
      const y = N / 2 + Math.sin(a) * q * 0.96;
      const v = k < 110 ? 238 : 255;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.save();
      g.translate(x, y);
      g.rotate(a + (r() - 0.5) * 1.2);
      g.beginPath();
      g.ellipse(0, 0, 13 + r() * 7, 6 + r() * 3.5, 0, 0, 7);
      g.fill();
      g.restore();
    }
  }
  const d = g.getImageData(0, 0, N, N);
  for (let i = 0; i < d.data.length; i += 4) {
    if (d.data[i + 3] < 8) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = twig ? 225 : 245;
      d.data[i + 3] = 1;
    }
  }
  g.putImageData(d, 0, 0);
  if (!twig) {
    g.fillStyle = '#f2f2f2';
    g.fillRect(0, 0, 18, 18);
  }
  return asColor(new THREE.CanvasTexture(c));
};
const leafMap = leafTexture(false);
const twigMap = leafTexture(true);
export const windUniform = { value: 0 };
const leafy = (map, cut) => {
  const m = new THREE.MeshLambertMaterial({
    map,
    alphaTest: cut,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = windUniform;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17; transformed.x += sin(uWind * 1.1 + ph + position.y * 3.0) * 0.016 * position.y; transformed.z += cos(uWind * 0.9 + ph * 1.3 + position.x * 4.0) * 0.012 * position.y; }
      #endif`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      { vec2 tx = vMapUv * 256.0; float ml = 0.5 * log2(max(max(dot(dFdx(tx),dFdx(tx)), dot(dFdy(tx),dFdy(tx))), 1.0)); diffuseColor.a *= 1.0 + ml * 0.28; }`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
      );
  };
  return m;
};
const leafMat = leafy(leafMap, 0.42);
const farLeafMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: false });
const coniferMat = leafy(
  (() => {
    const N = 256;
    const [c, g] = makeCanvas(N);
    const r = rng(14);
    for (let k = 0; k < 900; k++) {
      const x = r() * N;
      const y = r() * N;
      const v = (120 + r() * 120) | 0;
      g.strokeStyle = `rgb(${v},${v},${v})`;
      g.lineWidth = 1.6;
      const a = 1.57 + (r() - 0.5) * 1.7;
      const l = 10 + r() * 16;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    const t = repeat(asColor(new THREE.CanvasTexture(c)));
    return t;
  })(),
  0.3,
);
const trunkMat = new Toon({ color: 0x6f5744 });

function noiseDisp(g, amp, sd) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const f = 1 + amp * Math.sin(x * 9.1 + sd) * Math.cos(y * 7.3 + z * 8.7 + sd * 1.7);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  return g;
}

function shade(g, y0, y1) {
  const P = g.attributes.position;
  const C = [];
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i);
    const rr = Math.hypot(P.getX(i), P.getZ(i));
    const v = Math.min(1.05, 0.5 + 0.42 * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))) + 0.24 * rr);
    C.push(v, v, v * 0.95);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

function crownGeo(kind, seed) {
  const r = rng(seed);
  const P = [];
  const N = [];
  const U = [];
  const C = [];
  const n = kind === 'bush' ? 16 : MOBILE ? 40 : 64;
  const rad = kind === 'wide' ? 0.5 : kind === 'tall' ? 0.36 : 0.44;
  const cy = kind === 'bush' ? 0.42 : kind === 'tall' ? 0.62 : 0.66;
  const ry = kind === 'bush' ? 0.4 : kind === 'tall' ? 0.42 : kind === 'wide' ? 0.3 : 0.35;
  const size = kind === 'bush' ? 0.62 : kind === 'tall' ? 0.3 : 0.36;
  for (let k = 0; k < n; k++) {
    const u = 1 - (2 * (k + 0.5)) / n;
    const th = k * 2.39996;
    const s = Math.sqrt(1 - u * u);
    const q = k % 3 ? 0.74 + r() * 0.2 : 0.25 + r() * 0.4;
    const lump = 1 + 0.16 * Math.sin(th * 1.7 + seed) * Math.cos(u * 4 + seed);
    const c = [Math.cos(th) * s * rad * q * lump, cy + u * ry * q * lump, Math.sin(th) * s * rad * q * lump];
    const a = r() * 6.283;
    const b = (r() - 0.5) * 1.6;
    const ax = [Math.cos(a), 0, Math.sin(a)];
    const up = [-Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)];
    const z = (size * (0.85 + r() * 0.45)) / 2;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => [
      c[0] + ax[0] * i * z + up[0] * j * z,
      c[1] + (ax[1] * i + up[1] * j) * z * 0.9,
      c[2] + ax[2] * i * z + up[2] * j * z,
    ]);
    const ao = Math.min(1.04, 0.74 + 0.32 * q * (0.5 + (0.5 * (u + 1)) / 2));
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const v = corners[i];
      P.push(...v);
      const nx = v[0] / rad;
      const ny = (v[1] - cy) / ry + 0.35;
      const nz = v[2] / rad;
      const l = Math.hypot(nx, ny, nz) || 1;
      N.push(nx / l, ny / l, nz / l);
      U.push(i === 1 || i === 2 ? 0.92 : 0.08, i >= 2 ? 0.92 : 0.08);
      C.push(ao, ao, ao);
    }
  }
  if (kind !== 'bush') {
    const k = noiseDisp(new THREE.IcosahedronGeometry(1, 2), 0.12, seed);
    const kp = k.attributes.position;
    for (let i = 0; i < kp.count; i++) {
      const x = kp.getX(i);
      const y = kp.getY(i);
      const z = kp.getZ(i);
      const l = Math.hypot(x, y + 0.25, z) || 1;
      P.push(x * rad * 0.74, cy + y * ry * 0.8, z * rad * 0.74);
      N.push(x / l, (y + 0.25) / l, z / l);
      U.push(0.03, 0.97);
      const v = 0.8 + 0.14 * y;
      C.push(v, v, v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

const coniferGeo = (() => {
  const P = [];
  const N = [];
  const U = [];
  const C = [];
  const r = rng(77);
  const L = 11;
  for (let k = 0; k < L; k++) {
    const t = k / (L - 1);
    const y = 0.1 + t * 0.82;
    const R0 = 0.47 * (1 - t) + 0.03;
    const seg = 9;
    const rot = r() * 6;
    for (let i = 0; i < seg; i++) {
      const a0 = rot + (i / seg) * 6.283;
      const a1 = rot + ((i + 1) / seg) * 6.283;
      const d0 = 0.09 + 0.05 * ((i + k) % 2);
      const jr = R0 * (0.88 + r() * 0.24);
      const A = [0, y + 0.17, 0];
      const B = [Math.cos(a0) * jr, y - d0 + 0.04, Math.sin(a0) * jr];
      const Q = [Math.cos(a1) * jr, y - (0.14 - d0) + 0.04, Math.sin(a1) * jr];
      for (const [v, u, w, ao] of [
        [A, 0.5, 1, 0.5],
        [Q, 1, 0, 1],
        [B, 0, 0, 1],
      ]) {
        P.push(...v);
        const a = (a0 + a1) / 2;
        const nx = Math.cos(a) * 0.8;
        const nz = Math.sin(a) * 0.8;
        N.push(nx, 0.6, nz);
        U.push(u * 1.5 + k * 0.3, w * 0.8);
        C.push(ao * (0.7 + 0.3 * t), ao * (0.7 + 0.3 * t), ao * (0.7 + 0.3 * t));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
})();
const trunkGeo = (() => {
  const t = new THREE.CylinderGeometry(0.018, 0.042, 1, 7);
  t.translate(0, 0.5, 0);
  const parts = [t.toNonIndexed()];
  for (let k = 0; k < 7; k++) {
    const l = 0.34 + 0.1 * ((k * 7) % 3);
    const b = new THREE.CylinderGeometry(0.005, 0.017, l, 5);
    b.translate(0, l / 2, 0);
    b.rotateZ(0.55 + 0.12 * (k % 3));
    b.rotateY(k * 2.4);
    b.translate(0, 0.42 + k * 0.06, 0);
    parts.push(b.toNonIndexed());
  }
  return mergeGeometries(parts);
})();
const farBlob = (() => {
  const g = mergeGeometries(
    [
      [0, 0.72, 0, 0.34],
      [0.2, 0.56, 0.08, 0.27],
      [-0.18, 0.58, 0.13, 0.27],
      [0.02, 0.55, -0.21, 0.27],
    ].map(([x, y, z, q]) => noiseDisp(new THREE.IcosahedronGeometry(q, 1), 0.1, x * 9).translate(x, y, z)),
  );
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(0.95), 3));
  return g;
})();
const farCone = shade(new THREE.ConeGeometry(0.4, 1, 7).translate(0, 0.55, 0).toNonIndexed(), 0.1, 1);
const treeGeo = {
  round: crownGeo('round', 11),
  tall: crownGeo('tall', 23),
  wide: crownGeo('wide', 37),
  small: crownGeo('small', 41),
  con: coniferGeo,
  bush: crownGeo('bush', 53),
};
const treeTiles = [];
const tinted = [];

{
  const r = rng(5);
  const td = new THREE.Object3D();
  const byTile = new Map();
  for (const t of trees) {
    const k = Math.floor(t[0] / 200) + '_' + Math.floor(t[1] / 200);
    if (!byTile.has(k)) {
      byTile.set(k, []);
    }
    byTile.get(k).push(t);
  }
  for (const list of byTile.values()) {
    const recs = list.map(([x, z, k, sc, t5]) => {
      const kind =
        k === 1
          ? 'con'
          : k === 2
            ? 'bush'
            : ['round', 'round', 'tall', 'wide', 'wide', 'small'][(r() * 6) | 0];
      const h = t5
        ? t5
        : (kind === 'con'
            ? 9 + r() * 9
            : kind === 'bush'
              ? 1.4 + r() * 1.2
              : kind === 'small'
                ? 5 + r() * 3
                : 9 + r() * 8) * sc;
      const w =
        kind === 'con'
          ? h * 0.46
          : kind === 'bush'
            ? h * 1.4
            : kind === 'tall'
              ? h * 0.74
              : h * (h > 17 ? 0.7 : 0.86) * (0.9 + r() * 0.25);
      const c = {};
      const v = 0.85 + r() * 0.3;
      const turn = r();
      const q = r();
      const q2 = r();
      const mk = hex => new THREE.Color(hex).multiplyScalar(v);
      if (kind === 'con') {
        const g = mk(['#3f6b45', '#4a7848', '#376040'][(q * 3) | 0]);
        c.spring = c.summer = c.fall = c.winter = g;
      } else {
        const pick = s => SEASON_COLORS[s][(q * SEASON_COLORS[s].length) | 0];
        c.summer = mk(pick('summer'));
        c.spring = turn < 0.1 ? mk(q2 < 0.5 ? '#e3b7c4' : '#efe9e4') : mk(pick('spring'));
        c.fall =
          turn < (kind === 'bush' ? 0.2 : 0.78)
            ? mk(pick('fall'))
            : mk(pick('summer')).lerp(mk('#8f8a3c'), q2 * 0.6);
        c.winter = mk(pick('winter'));
      }
      return { x, z, y: groundHeight(x, z) - 0.15, kind, h, w, rot: r() * 6.28, c };
    });
    const tile = { near: [], far: [], cx: 0, cz: 0 };
    for (const q of recs) {
      tile.cx += q.x / recs.length;
      tile.cz += q.z / recs.length;
    }
    const mk = (geo, mat, arr, scl, tint) => {
      if (!arr.length) {
        return null;
      }
      const im = new THREE.InstancedMesh(geo, mat, arr.length);
      arr.forEach((q, i) => {
        td.position.set(q.x, q.y, q.z);
        td.rotation.set(0, q.rot, 0);
        td.scale.set(...scl(q));
        td.updateMatrix();
        im.setMatrixAt(i, td.matrix);
        if (tint) {
          im.setColorAt(i, q.c.fall);
        }
      });
      im.computeBoundingSphere();
      im.castShadow = true;
      im.receiveShadow = true;
      scene.add(im);
      if (tint) {
        tinted.push([im, arr]);
        im.receiveShadow = false;
      }
      return im;
    };
    for (const kind of Object.keys(treeGeo)) {
      const arr = recs.filter(q => q.kind === kind);
      const m = mk(treeGeo[kind], kind === 'con' ? coniferMat : leafMat, arr, q => [q.w, q.h, q.w], true);
      if (m) {
        tile.near.push(m);
      }
    }
    const withTrunk = recs.filter(q => q.kind !== 'bush');
    const tm = mk(
      trunkGeo,
      trunkMat,
      withTrunk,
      q => [q.h * 0.72, q.kind === 'con' ? q.h * 0.4 : q.h * 0.82, q.h * 0.72],
      false,
    );
    if (tm) {
      tile.near.push(tm);
    }
    const fb = mk(
      farBlob,
      farLeafMat,
      recs.filter(q => q.kind !== 'con' && q.kind !== 'bush'),
      q => [q.w, q.h, q.w],
      true,
    );
    const fc = mk(
      farCone,
      farLeafMat,
      recs.filter(q => q.kind === 'con'),
      q => [q.w, q.h, q.w],
      true,
    );
    for (const m of [fb, fc]) {
      if (m) {
        m.visible = false;
        tile.far.push(m);
      }
    }
    treeTiles.push(tile);
  }
}

export let season = 'fall';

export function setSeason(sn, snow = 0) {
  season = sn;
  for (const [im, arr] of tinted) {
    arr.forEach((q, i) => im.setColorAt(i, q.c[sn]));
    im.instanceColor.needsUpdate = true;
  }
  const t = sn === 'winter' ? twigMap : leafMap;
  if (leafMat.map !== t) {
    leafMat.map = t;
    leafMat.alphaTest = sn === 'winter' ? 0.25 : 0.42;
    leafMat.needsUpdate = true;
  }
  groundUniforms.uGrassTint.value.setRGB(
    ...{
      spring: [0.95, 1.08, 0.85],
      summer: [0.94, 1.02, 0.9],
      fall: [1.04, 0.99, 0.92],
      winter: [1.2, 1.0, 1.0],
    }[sn],
  );
  tuftTint.setRGB(
    ...{
      spring: [0.19, 0.4, 0.11],
      summer: [0.17, 0.36, 0.11],
      fall: [0.22, 0.39, 0.11],
      winter: [0.3, 0.36, 0.16],
    }[sn],
  );
  state.tuftAt = null;
  groundUniforms.uForest.value.set(
    { spring: 0x7fa04c, summer: 0x4d7a3a, fall: 0x7f7f45, winter: 0x83766c }[sn],
  );
  groundUniforms.uSnow.value = snow;
  for (const m of [roofFlatMat, roofSlopeMat]) {
    m.color.setScalar(1).lerp(new THREE.Color(2.1, 2.15, 2.2), snow * 0.75);
  }
  state.shadowDirty = true;
  requestDraw();
}

export const tuftTint = new THREE.Color(0.46, 0.52, 0.22);

export function updateTrees(cam, force) {
  if (!force && state.treeAt && Math.hypot(cam.x - state.treeAt.x, cam.z - state.treeAt.z) < 25) {
    return;
  }
  state.treeAt = cam.clone();
  let ch = false;
  for (const t of treeTiles) {
    const d = Math.hypot(t.cx - cam.x, t.cz - cam.z);
    const near = d < (state.highQuality ? 620 : MOBILE ? 260 : 460);
    const far = !near && d < 4000;
    for (const m of t.near) {
      if (m.visible !== near) {
        m.visible = near;
        ch = true;
      }
    }
    for (const m of t.far) {
      if (m.visible !== far) {
        m.visible = far;
        ch = true;
      }
    }
  }
  if (ch) {
    state.shadowDirty = true;
    requestDraw();
  }
}
