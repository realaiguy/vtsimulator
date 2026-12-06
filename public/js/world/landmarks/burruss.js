// Burruss Hall
import * as THREE from 'three';
import { Toon } from '../../core/toon.js';
import { groundHeight } from '../heights.js';
import { asColor } from '../../core/renderer.js';
import { makeCanvas } from '../textures.js';
import { addBox, addPanel, addQuad, addTriangle, cross3, sub3, toRgb } from '../geometry.js';
import { LIMESTONE } from '../buildings.js';
import { WHITE, landmarkMeshes } from './shared.js';

export function buildBurruss(b, id) {
  const M = [-133.75, -137.75];
  const ev = [-0.735, 0.678];
  const fv = [0.678, 0.735];
  const fr = (a, o) => [M[0] + ev[0] * a + fv[0] * o, M[1] + ev[1] * a + fv[1] * o];
  const YG = 629.5;
  const Y = 624.2;
  const ye = 643.6;
  const PQ = v => YG + v * 0.72;
  const V = (a, o, y) => {
    const q = fr(a, o);
    return [q[0], y, q[1]];
  };
  const slate = toRgb('#8a94a4');
  for (const s of [1, -1]) {
    const A = V(-35.4, s > 0 ? 0.5 : -17, ye + 0.5);
    const B = V(35.4, s > 0 ? 0.5 : -17, ye + 0.5);
    const C = V(35.4, -8.2, ye + 3.7);
    const Q = V(-35.4, -8.2, ye + 3.7);
    const n0 = cross3(sub3(B, A), sub3(C, A));
    const l = Math.hypot(...n0) * (n0[1] < 0 ? -1 : 1);
    addQuad(
      'rs|vt',
      A,
      B,
      C,
      Q,
      n0.map(v => v / l),
      slate,
      id,
    );
  }
  for (const s of [-1, 1]) {
    addTriangle(
      'hk|vt',
      V(s * 35, 0.2, ye),
      V(s * 35, -16.6, ye),
      V(s * 35, -8.2, ye + 3.9),
      [ev[0] * s, 0, ev[1] * s],
      WHITE,
      id,
    );
  }
  for (const s of [-1, 1]) {
    const c = s * 29;
    addTriangle(
      'hk|vt',
      V(c - 5.4, 0.35, ye - 0.2),
      V(c + 5.4, 0.35, ye - 0.2),
      V(c, 0.35, ye + 4.3),
      [fv[0], 0, fv[1]],
      WHITE,
      id,
    );
    addPanel('gw|vt', fr, c, 0.45, 2, ye + 0.2, ye + 2.4, 1, WHITE, id);
    for (const q of [-1, 1]) {
      const A = V(c + q * 5.6, 0.5, ye);
      const B = V(c, 0.5, ye + 4.4);
      const C = V(c, -8.2, ye + 4.4);
      const Q = V(c + q * 5.6, -8.2, ye);
      const n0 = cross3(sub3(B, A), sub3(C, A));
      const l = Math.hypot(...n0) * (n0[1] < 0 ? -1 : 1);
      addQuad(
        'rs|vt',
        A,
        B,
        C,
        Q,
        n0.map(v => v / l),
        slate,
        id,
      );
    }
  }

  const T0 = Y - 3;
  addBox('hk|vt', fr, -6.2, 6.2, -6, 6.6, T0, Y + 32, WHITE, id, 'rf|vt');
  for (const sa of [-1, 1]) {
    for (const so of [-1, 1]) {
      const ca = sa * 5.5;
      const co = so > 0 ? 5 : -4.2;
      addBox('hk|vt', fr, ca - 2.95, ca + 2.95, co - 2.95, co + 2.95, T0, Y + 20, WHITE, id);
      addBox('lm|vt', fr, ca - 3.05, ca + 3.05, co - 3.05, co + 3.05, Y + 20, Y + 20.6, LIMESTONE, id);
      addBox('hk|vt', fr, ca - 2.6, ca + 2.6, co - 2.6, co + 2.6, Y + 20.6, Y + 34.6, WHITE, id, 'rf|vt');
      addBox('lm|vt', fr, ca - 2.72, ca + 2.72, co - 2.72, co + 2.72, Y + 33.2, Y + 33.6, LIMESTONE, id);
      addBox('lm|vt', fr, ca - 2.72, ca + 2.72, co - 2.72, co + 2.72, Y + 34.6, Y + 35, LIMESTONE, id);

      for (const k of [-0.75, 0.75]) {
        addBox(
          'lm|vt',
          fr,
          ca + k - 0.55,
          ca + k + 0.55,
          co + so * 2.6 - 0.08,
          co + so * 2.6 + 0.08,
          Y + 26.6,
          Y + 32,
          LIMESTONE,
          id,
        );
        addBox(
          'cp|vt',
          fr,
          ca + k - 0.2,
          ca + k + 0.2,
          co + so * 2.66 - 0.06,
          co + so * 2.66 + 0.06,
          Y + 27.2,
          Y + 31.4,
          [0.1, 0.1, 0.11],
          id,
        );
        addBox(
          'lm|vt',
          fr,
          ca + sa * 2.6 - 0.08,
          ca + sa * 2.6 + 0.08,
          co + k - 0.55,
          co + k + 0.55,
          Y + 26.6,
          Y + 32,
          LIMESTONE,
          id,
        );
        addBox(
          'cp|vt',
          fr,
          ca + sa * 2.66 - 0.06,
          ca + sa * 2.66 + 0.06,
          co + k - 0.2,
          co + k + 0.2,
          Y + 27.2,
          Y + 31.4,
          [0.1, 0.1, 0.11],
          id,
        );
      }
    }
  }
  addBox('lm|vt', fr, -3, 3, 6.5, 6.75, Y + 25.4, Y + 31.2, LIMESTONE, id);
  addPanel('gw|vt', fr, -1.3, 6.8, 1.7, Y + 26, Y + 30.6, 1, WHITE, id);
  addPanel('gw|vt', fr, 1.3, 6.8, 1.7, Y + 26, Y + 30.6, 1, WHITE, id);
  addPanel('gw|vt', fr, 0, 6.72, 3, Y + 20.4, Y + 24, 1, WHITE, id);
  addPanel('gw|vt', fr, 0, 6.72, 3.2, Y + 15.2, Y + 18.8, 1, WHITE, id);
  addBox('lm|vt', fr, -3, 3, 6.3, 6.8, Y + 31.8, Y + 32.5, LIMESTONE, id);

  addBox('lm|vt', fr, -4.2, 4.2, 6.6, 8.5, T0, PQ(13.4), LIMESTONE, id);
  addBox('lm|vt', fr, -4.6, -3.4, 6.6, 9, T0, PQ(11.5), LIMESTONE, id);
  addBox('lm|vt', fr, 3.4, 4.6, 6.6, 9, T0, PQ(11.5), LIMESTONE, id);
  addPanel('gw|vt', fr, 0, 8.58, 5.2, PQ(6.6), PQ(11.8), 1, WHITE, id);
  addPanel('wd|vt', fr, 0, 8.6, 5, PQ(0.9), PQ(5.8), 1, [0.75, 0.6, 0.5], id);
  for (let k = 0; k < 6; k++) {
    addBox(
      'lm|vt',
      fr,
      -4.2 - k * 0.35,
      4.2 + k * 0.35,
      8.4,
      9.2 + k * 0.42,
      T0,
      PQ(0.9) - k * 0.17,
      LIMESTONE,
      id,
    );
  }
  addBox('lm|vt', fr, -35.1, 35.1, -0.1, 0.18, PQ(4.4), PQ(4.75), LIMESTONE, id);
  b._top = Y + 35;
  b._tag = fr(0, 0);

  for (const s of [-1, 1]) {
    const q = fr(s * 17, 30);
    const y = groundHeight(...q);
    const pg = new THREE.CylinderGeometry(0.06, 0.12, 17, 8);
    pg.translate(q[0], y + 8.5, q[1]);
    landmarkMeshes.push([pg, new Toon({ color: 0xd8dadb })]);
    const [c, g] = makeCanvas(128, 72);
    if (s < 0) {
      for (let i = 0; i < 13; i++) {
        g.fillStyle = i % 2 ? '#f4f1ee' : '#a3243b';
        g.fillRect(0, (i * 72) / 13, 128, 72 / 13 + 1);
      }
      g.fillStyle = '#26335f';
      g.fillRect(0, 0, 52, 39);
      g.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 6; j++) {
          g.fillRect(4 + j * 8, 4 + i * 7, 2, 2);
        }
      }
    } else {
      g.fillStyle = '#1d3a7c';
      g.fillRect(0, 0, 128, 72);
      g.fillStyle = '#efeee8';
      g.beginPath();
      g.arc(64, 36, 20, 0, 7);
      g.fill();
      g.fillStyle = '#8aa0c4';
      g.beginPath();
      g.arc(64, 36, 12, 0, 7);
      g.fill();
    }
    const fg = new THREE.PlaneGeometry(3.4, 1.9, 16, 4);
    const fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = fp.getX(i) + 1.7;
      fp.setX(i, x + 0.08);
      fp.setZ(i, (Math.sin(x * 2.1) * 0.16 * x) / 1.7);
      fp.setY(i, fp.getY(i) - x * x * 0.03);
    }
    fg.computeVertexNormals();
    fg.rotateY(-0.5);
    fg.translate(q[0], y + 15.8, q[1]);
    landmarkMeshes.push([fg, new Toon({ map: asColor(new THREE.CanvasTexture(c)), side: THREE.DoubleSide })]);
  }
}
