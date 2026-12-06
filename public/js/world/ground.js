// Terrain mesh and ground material
import * as THREE from 'three';
import { MOBILE, tick } from '../core/dom.js';
import { Toon } from '../core/toon.js';
import { elevation, heights, terrainCols, terrainRows } from './heights.js';
import { MAX_TEXTURE, asColor, requestDraw, scene } from '../core/renderer.js';
import { asphaltDetail, concreteDetail, detailTex, grassDetail, makeCanvas } from './textures.js';
import { INNER, INNER_SIZE, OUTER, OUTER_SIZE, paintGround } from './painting.js';

export const [innerCanvas] = paintGround(INNER_SIZE, INNER, true);

await tick();

const [outerCanvas] = paintGround(OUTER_SIZE, OUTER, false);

await tick();

const innerTexture = asColor(new THREE.CanvasTexture(innerCanvas));
const outerTexture = asColor(new THREE.CanvasTexture(outerCanvas));

innerTexture.generateMipmaps = outerTexture.generateMipmaps = true;

const NEAR_SIZE = Math.min(MAX_TEXTURE, MOBILE ? 1024 : 2048);
const nearCanvas = makeCanvas(NEAR_SIZE);
const nearTexture = asColor(new THREE.CanvasTexture(nearCanvas[0]));
const nearBounds = { value: new THREE.Vector4(0, 0, 1, 0) };
let nearRect = null;

export function updateNear(x, z, size) {
  if (
    nearRect &&
    nearRect.s === size &&
    Math.hypot(nearRect.x + size / 2 - x, nearRect.z + size / 2 - z) < size * 0.2
  ) {
    return;
  }
  nearRect = { x: x - size / 2, z: z - size / 2, s: size };
  paintGround(NEAR_SIZE, nearRect, true, nearCanvas);
  nearTexture.needsUpdate = true;
  nearBounds.value.set(nearRect.x, nearRect.z, size, 1);
  requestDraw();
}

export const lampCanvas = makeCanvas(2048);
export const lampTexture = new THREE.CanvasTexture(lampCanvas[0]);

lampCanvas[1].fillStyle = '#000';
lampCanvas[1].fillRect(0, 0, 2048, 2048);

export const groundUniforms = {
  uLampI: { value: 0 },
  uSnow: { value: 0 },
  uGrassTint: { value: new THREE.Color(1, 1, 1) },
  uForest: { value: new THREE.Color(0.1, 0.2, 0.06) },
};
const groundMat = new Toon({ color: 0xffffff });

groundMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, groundUniforms, {
    tNear: { value: nearTexture },
    rNear: nearBounds,
    tLamp: { value: lampTexture },
    tIn: { value: innerTexture },
    tOut: { value: outerTexture },
    tDet: { value: detailTex },
    tGrass: { value: grassDetail },
    tAsph: { value: asphaltDetail },
    tConc: { value: concreteDetail },
    rIn: { value: new THREE.Vector4(INNER.x, INNER.z, INNER.s, INNER.s) },
    rOut: { value: new THREE.Vector4(OUTER.x, OUTER.z, OUTER.s, OUTER.s) },
  });
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vW; varying float vWy;')
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvec4 gwp = modelMatrix * vec4(position,1.0); vW = gwp.xz; vWy = gwp.y;',
    );
  sh.fragmentShader = sh.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\nvarying vec2 vW; varying float vWy; uniform sampler2D tIn, tOut, tDet, tGrass, tAsph, tConc, tNear, tLamp; uniform vec4 rIn, rOut, rNear; uniform float uLampI, uSnow; uniform vec3 uGrassTint, uForest;',
    )
    .replace(
      '#include <map_fragment>',
      `
    vec2 ui = (vW - rIn.xy) / rIn.zw, uo = (vW - rOut.xy) / rOut.zw;
    vec3 ci = texture2D(tIn, vec2(ui.x, 1.0 - ui.y)).rgb, co = texture2D(tOut, vec2(uo.x, 1.0 - uo.y)).rgb;
    float e = smoothstep(0.0, 0.02, min(min(ui.x, ui.y), min(1.0 - ui.x, 1.0 - ui.y)));
    float eo = smoothstep(0.0, 0.02, min(min(uo.x, uo.y), min(1.0 - uo.x, 1.0 - uo.y)));
    co = mix(vec3(0.212, 0.381, 0.076), co, eo);
    vec3 gc = mix(co, ci, e);
    vec2 un = (vW - rNear.xy) / rNear.z; float en = rNear.w * smoothstep(0.0, 0.05, min(min(un.x, un.y), min(1.0 - un.x, 1.0 - un.y)));
    if (en > 0.0) gc = mix(gc, texture2D(tNear, vec2(un.x, 1.0 - un.y)).rgb, en);
    if (eo < 1.0) { float f1 = texture2D(tDet, vW * 0.00022).r, f2 = texture2D(tDet, vW * 0.0011 + 0.3).r;
      float wood = clamp(smoothstep(0.46, 0.50, f1 * 0.6 + f2 * 0.4) + smoothstep(640.0, 680.0, vWy), 0.0, 1.0);
      vec3 cty = mix(gc * mix(vec3(0.9), vec3(1.18, 1.08, 0.95), f2), mix(uForest, uForest * vec3(1.34, 0.92, 0.72), smoothstep(0.47, 0.55, texture2D(tDet, vW * 0.0052).r)) * (0.86 + 0.26 * smoothstep(0.46, 0.54, texture2D(tDet, vW * 0.0017 + 0.2).r)), wood); gc = mix(cty, gc, eo); }
    float dn = texture2D(tDet, vW * 0.031).r;
    float lum = dot(gc, vec3(0.2126, 0.7152, 0.0722));
    float mx = max(gc.r, max(gc.g, gc.b)), mn = min(gc.r, min(gc.g, gc.b)), sat = (mx - mn) / (mx + 1e-4);
    float grassW = smoothstep(0.02, 0.07, gc.g - max(gc.r, gc.b));
    float flatW = (1.0 - grassW) * (1.0 - smoothstep(0.18, 0.35, sat));
    float asphW = flatW * (1.0 - smoothstep(0.11, 0.17, lum));
    float concW = flatW * smoothstep(0.22, 0.34, lum);
    float p1 = texture2D(tDet, vW * 0.0093).r, p2 = texture2D(tDet, vW * 0.021 + 0.37).r;
    gc *= mix(1.0, 0.91, grassW * smoothstep(0.50, 0.535, p1 * 0.65 + p2 * 0.35));
    gc = mix(gc, gc * vec3(1.12, 1.05, 0.88), grassW * smoothstep(0.56, 0.60, p2 * 0.6 + texture2D(tDet, vW * 0.0041 + 0.7).r * 0.4));
    gc *= mix(1.0, 1.09, grassW * smoothstep(0.58, 0.66, texture2D(tGrass, vW * 0.23).g)); gc *= mix(1.0, 0.93, grassW * smoothstep(0.42, 0.34, texture2D(tGrass, vW * 0.17 + 0.4).g));
    gc *= mix(1.0, 0.95 + 0.08 * smoothstep(0.48, 0.52, dn), (asphW + concW) * 0.8);
    gc = mix(gc, gc * uGrassTint, grassW);
    float sn = uSnow * smoothstep(0.15, 0.45, grassW * 0.75 + 0.35 * texture2D(tDet, vW * 0.021).r + concW * 0.10 - asphW * 0.35); gc = mix(gc, vec3(0.80, 0.83, 0.88) * (0.92 + 0.12 * dn), sn);
    diffuseColor.rgb *= gc;`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
    if (uLampI > 0.001) { vec2 ul = (vW - rIn.xy) / rIn.zw; if (ul.x > 0.0 && ul.y > 0.0 && ul.x < 1.0 && ul.y < 1.0) totalEmissiveRadiance += diffuseColor.rgb * texture2D(tLamp, vec2(ul.x, 1.0 - ul.y)).r * uLampI * vec3(1.0, 0.74, 0.44); }`,
    );
};

{
  const g = new THREE.BufferGeometry();
  const P = new Float32Array(terrainCols * terrainRows * 3);
  for (let j = 0; j < terrainRows; j++) {
    for (let i = 0; i < terrainCols; i++) {
      const k = (j * terrainCols + i) * 3;
      P[k] = elevation.x0 + i * elevation.step;
      P[k + 1] = heights[j * terrainCols + i];
      P[k + 2] = elevation.z0 + j * elevation.step;
    }
  }
  const I = new Uint32Array((terrainCols - 1) * (terrainRows - 1) * 6);
  let n = 0;
  for (let j = 0; j < terrainRows - 1; j++) {
    for (let i = 0; i < terrainCols - 1; i++) {
      const a = j * terrainCols + i;
      const b = a + 1;
      const c = a + terrainCols;
      const d = c + 1;
      I[n++] = a;
      I[n++] = c;
      I[n++] = b;
      I[n++] = b;
      I[n++] = c;
      I[n++] = d;
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeVertexNormals();
  var terrain = new THREE.Mesh(g, groundMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  const cx0 = elevation.x0 + ((terrainCols - 1) * elevation.step) / 2;
  const cz0 = elevation.z0 + ((terrainRows - 1) * elevation.step) / 2;
  const rimP = [];
  for (let i = 0; i < terrainCols; i++) {
    rimP.push([i, 0]);
  }
  for (let j = 1; j < terrainRows; j++) {
    rimP.push([terrainCols - 1, j]);
  }
  for (let i = terrainCols - 2; i >= 0; i--) {
    rimP.push([i, terrainRows - 1]);
  }
  for (let j = terrainRows - 2; j > 0; j--) {
    rimP.push([0, j]);
  }
  const outs = [0];
  for (let k = 1; k <= 58; k++) {
    outs.push(8 * Math.pow(1.153, k));
  }
  const fP = [];
  const fI = [];
  const nr = rimP.length;
  const nrm = [-0.64, -0.77];
  const alg = [0.77, -0.64];
  const wob = (a, f, p) =>
    Math.sin(a * f + p) + 0.5 * Math.sin(a * f * 2.3 + p * 1.7) + 0.25 * Math.sin(a * f * 5.1 + p * 0.6);
  const ridge = (x, z) => {
    const d = x * nrm[0] + z * nrm[1];
    const a = x * alg[0] + z * alg[1];
    const g = (c, w, h, f, p) => {
      const dd = (d - c - 260 * wob(a, f * 0.6, p)) / w;
      return h * Math.exp(-dd * dd) * (0.82 + 0.13 * wob(a, f, p + 2));
    };
    return (
      612 +
      14 * wob(x, 0.0021, 1) +
      12 * wob(z, 0.0027, 2) +
      g(5600, 900, 270, 0.0007, 0.4) +
      g(9800, 1300, 360, 0.0005, 2.1) +
      g(15000, 1700, 430, 0.0004, 4) +
      g(-7600, 1200, 190, 0.0006, 1.2) * Math.exp(-(((a + 3500) / 5200) ** 2)) +
      g(-12500, 1900, 300, 0.0004, 3.3) +
      60 * Math.max(0, wob(x + z * 0.6, 0.0009, 5) - 0.6)
    );
  };
  for (let k = 0; k < outs.length; k++) {
    for (const [i, j] of rimP) {
      const x = elevation.x0 + i * elevation.step;
      const z = elevation.z0 + j * elevation.step;
      const h = heights[j * terrainCols + i];
      const dx = x - cx0;
      const dz = z - cz0;
      const l = Math.hypot(dx, dz);
      const X = x + (dx / l) * outs[k];
      const Z = z + (dz / l) * outs[k];
      const t = Math.min(1, outs[k] / 1100);
      const e = t * t * (3 - 2 * t);
      fP.push(X, h * (1 - e) + ridge(X, Z) * e, Z);
    }
  }
  for (let k = 0; k < outs.length - 1; k++) {
    for (let i = 0; i < nr; i++) {
      const a = k * nr + i;
      const b = k * nr + ((i + 1) % nr);
      const c = a + nr;
      const d = b + nr;
      fI.push(a, b, c, b, d, c);
    }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fP, 3));
  fg.setIndex(fI);
  fg.computeVertexNormals();
  {
    const n = fg.attributes.normal;
    let up = 0;
    for (let i = 0; i < n.count; i += 97) {
      up += n.getY(i);
    }
    if (up < 0) {
      const ix = fg.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const t = ix[i];
        ix[i] = ix[i + 1];
        ix[i + 1] = t;
      }
      fg.computeVertexNormals();
    }
  }
  const far = new THREE.Mesh(fg, groundMat);
  scene.add(far);
  terrain.renderOrder = 1;
}
