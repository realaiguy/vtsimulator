// Walking directions
import * as THREE from 'three';
import { $, esc } from '../core/dom.js';
import { campus } from '../world/data.js';
import { groundHeight } from '../world/heights.js';
import { camera, requestDraw, scene } from '../core/renderer.js';
import { buildings } from '../world/buildings.js';
import { walk } from '../game/player-state.js';
import { controls, flyTo } from '../game/camera.js';
import { viewer } from '../game/flight.js';
import { selectedId } from './card.js';
import { namedIds } from './search.js';

const nodeIds = new Map();
const nodes = [];
const links = [];

{
  const node = (x, z) => {
    const k = x + ',' + z;
    let i = nodeIds.get(k);
    if (i == null) {
      i = nodes.length;
      nodeIds.set(k, i);
      nodes.push([x, z]);
      links.push([]);
    }
    return i;
  };
  for (const rd of campus.R) {
    if (/motorway|trunk/.test(rd.k)) {
      continue;
    }
    const big = /primary|secondary/.test(rd.k)
      ? 1.35
      : /tertiary|residential|unclassified|service/.test(rd.k)
        ? 1.12
        : 1;
    const st = rd.k === 'steps';
    for (let i = 0; i < rd.p.length - 2; i += 2) {
      const a = node(rd.p[i], rd.p[i + 1]);
      const b = node(rd.p[i + 2], rd.p[i + 3]);
      const l = Math.hypot(rd.p[i + 2] - rd.p[i], rd.p[i + 3] - rd.p[i + 1]);
      if (!l) {
        continue;
      }
      links[a].push([b, l, l * big, st]);
      links[b].push([a, l, l * big, st]);
    }
  }
}

const mainComponent = (() => {
  const c = new Int32Array(nodes.length).fill(-1);
  let best = 0;
  let bs = 0;
  let id = 0;
  for (let i = 0; i < nodes.length; i++) {
    if (c[i] >= 0) {
      continue;
    }
    const st = [i];
    c[i] = id;
    let n = 0;
    while (st.length) {
      const q = st.pop();
      n++;
      for (const [m] of links[q]) {
        if (c[m] < 0) {
          c[m] = id;
          st.push(m);
        }
      }
    }
    if (n > bs) {
      bs = n;
      best = id;
    }
    id++;
  }
  return { c, best };
})();

function nearNode(x, z, poly) {
  let b = -1;
  let bd = 1e9;
  for (let i = 0; i < nodes.length; i++) {
    if (mainComponent.c[i] !== mainComponent.best) {
      continue;
    }
    const [px, pz] = nodes[i];
    if (Math.abs(px - x) > 400 || Math.abs(pz - z) > 400) {
      continue;
    }
    let d = Math.hypot(px - x, pz - z);
    if (poly) {
      d = 1e9;
      for (let j = 0; j < poly.length; j++) {
        const a = poly[j];
        const c = poly[(j + 1) % poly.length];
        const dx = c[0] - a[0];
        const dz = c[1] - a[1];
        const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        d = Math.min(d, Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz));
      }
    }
    if (d < bd) {
      bd = d;
      b = i;
    }
  }
  return b;
}

function findPath(a, b, flat) {
  const N = nodes.length;
  const dist = new Float64Array(N).fill(1e18);
  const prev = new Int32Array(N).fill(-1);
  const hp = [];
  const push = (f, i) => {
    hp.push([f, i]);
    let k = hp.length - 1;
    while (k) {
      const p = (k - 1) >> 1;
      if (hp[p][0] <= hp[k][0]) {
        break;
      }
      [hp[p], hp[k]] = [hp[k], hp[p]];
      k = p;
    }
  };
  const pop = () => {
    const t = hp[0];
    const l = hp.pop();
    if (hp.length) {
      hp[0] = l;
      let k = 0;
      for (;;) {
        let m = k;
        for (const c of [2 * k + 1, 2 * k + 2]) {
          if (c < hp.length && hp[c][0] < hp[m][0]) {
            m = c;
          }
        }
        if (m === k) {
          break;
        }
        [hp[m], hp[k]] = [hp[k], hp[m]];
        k = m;
      }
    }
    return t;
  };
  const h = i => Math.hypot(nodes[i][0] - nodes[b][0], nodes[i][1] - nodes[b][1]);
  dist[a] = 0;
  push(h(a), a);
  const done = new Uint8Array(N);
  while (hp.length) {
    const [, i] = pop();
    if (i === b) {
      break;
    }
    if (done[i]) {
      continue;
    }
    done[i] = 1;
    for (const [j, , c, st] of links[i]) {
      if (flat && st) {
        continue;
      }
      const d = dist[i] + c;
      if (d < dist[j]) {
        dist[j] = d;
        prev[j] = i;
        push(d + h(j), j);
      }
    }
  }
  if (prev[b] < 0 && a !== b) {
    return null;
  }
  const out = [];
  for (let i = b; i >= 0; i = prev[i]) {
    out.push(i);
  }
  return out.reverse();
}

export let routeMesh = null;
export const routeUniforms = { uT: { value: 0 } };
const routeMat = new THREE.ShaderMaterial({
  uniforms: routeUniforms,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -4,
  vertexShader:
    'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader:
    'varying vec2 vU; uniform float uT; void main(){ float s = fract(vU.x/7.0 - uT*0.55 + abs(vU.y-0.5)*0.35); float e = smoothstep(0.0,0.14,vU.y)*smoothstep(1.0,0.86,vU.y); vec3 c = mix(vec3(0.92,0.36,0.06), vec3(1.0,0.86,0.62), smoothstep(0.55,0.75,s)*smoothstep(1.0,0.85,s)); gl_FragColor = vec4(c, 0.35+0.6*e); }',
});
export const route = { from: null, to: null }; // building id, or 'here'

function clearRoute() {
  if (routeMesh) {
    scene.remove(routeMesh);
    routeMesh.geometry.dispose();
    routeMesh = null;
  }
  requestDraw();
}

export function openRoute(id) {
  route.to = id;
  route.from = route.from ?? 'here';
  $('route').classList.add('show');
  $('rTo').value = buildings[id].n || 'Selected building';
  $('rFrom').value = route.from === 'here' ? 'My location' : buildings[route.from].n;
  runRoute();
}

function runRoute() {
  clearRoute();
  if (route.to == null) {
    return;
  }
  const end = k => {
    if (k === 'here') {
      const x = walk.on ? walk.x : viewer().x;
      const z = walk.on ? walk.z : viewer().z;
      return nearNode(x, z);
    }
    return nearNode(buildings[k]._c[0], buildings[k]._c[1], buildings[k]._p);
  };
  const a = end(route.from);
  const b = end(route.to);
  const p = a >= 0 && b >= 0 ? findPath(a, b, $('rFlat').checked) : null;
  if (!p || p.length < 2) {
    $('rOut').textContent = p ? 'You’re here' : 'No path found';
    return;
  }
  let len = 0;
  const P = [];
  const U = [];
  const I = [];
  const W = 1.5;
  const Q = [];
  for (let k = 0; k < p.length; k++) {
    const q = nodes[p[k]];
    if (k) {
      const o = nodes[p[k - 1]];
      const l = Math.hypot(q[0] - o[0], q[1] - o[1]);
      const n = Math.ceil(l / 4);
      for (let i = 1; i <= n; i++) {
        Q.push([o[0] + ((q[0] - o[0]) * i) / n, o[1] + ((q[1] - o[1]) * i) / n]);
      }
    } else {
      Q.push(q);
    }
  }
  Q.forEach((q, k) => {
    const o = Q[Math.max(0, k - 1)];
    const e = Q[Math.min(Q.length - 1, k + 1)];
    const l = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1;
    const nx = (-(e[1] - o[1]) / l) * W;
    const nz = ((e[0] - o[0]) / l) * W;
    if (k) {
      len += Math.hypot(q[0] - o[0], q[1] - o[1]);
    }
    for (const s of [1, -1]) {
      const x = q[0] + nx * s;
      const z = q[1] + nz * s;
      P.push(x, Math.max(groundHeight(x, z), groundHeight(q[0], q[1])) + 0.35, z);
      U.push(len, s > 0 ? 1 : 0);
    }
    if (k) {
      I.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  routeMesh = new THREE.Mesh(g, routeMat);
  routeMesh.renderOrder = 5;
  scene.add(routeMesh);
  route.pts = Q;
  let up = 0;
  for (let k = 1; k < Q.length; k++) {
    up += Math.max(0, groundHeight(...Q[k]) - groundHeight(...Q[k - 1]));
  }
  const mi = len / 1609.34;
  const min = Math.max(1, Math.round(len / 1.35 / 60 + up / 10));
  $('rOut').innerHTML =
    `<b>${min} min walk</b> · ${mi < 0.1 ? Math.round(len * 3.281) + ' ft' : mi.toFixed(2) + ' mi'} · ${Math.round(up * 3.281)} ft uphill`;
  if (!walk.on) {
    g.computeBoundingSphere();
    const c = g.boundingSphere.center;
    const r = Math.max(60, g.boundingSphere.radius);
    const d = camera.position.clone().sub(controls.target).setY(0).normalize();
    flyTo(
      c
        .clone()
        .addScaledVector(d, r * 1.25)
        .add(new THREE.Vector3(0, r * 1.25, 0)),
      c,
      1600,
    );
  }
  requestDraw();
}

for (const [inp, key] of [
  ['rFrom', 'from'],
  ['rTo', 'to'],
]) {
  $(inp).addEventListener('change', e => {
    const v = e.target.value.trim().toLowerCase();
    if (key === 'from' && (!v || /^(here|cent|my)/.test(v))) {
      route.from = 'here';
      e.target.value = 'My location';
    } else {
      const i =
        namedIds.find(i => buildings[i].n.toLowerCase() === v) ??
        namedIds.find(i => buildings[i].n.toLowerCase().includes(v));
      if (i == null || !v) {
        $('rOut').textContent = 'No match';
        return;
      }
      route[key] = i;
      e.target.value = buildings[i].n;
    }
    runRoute();
  });
}
for (const id of ['rFrom', 'rTo']) {
  $(id).addEventListener('focus', e => e.target.select());
}

$('rFlat').addEventListener('change', runRoute);
$('cDir').onclick = () => openRoute(selectedId);
$('rX').onclick = () => {
  $('route').classList.remove('show');
  route.from = route.to = null;
  clearRoute();
};
$('names').innerHTML = [...new Set(namedIds.map(i => buildings[i].n))]
  .map(n => `<option value="${esc(n)}">`)
  .join('');
