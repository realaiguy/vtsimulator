// Wall and roof textures
import * as THREE from 'three';
import { rng } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { asColor, repeat } from '../core/renderer.js';
import { makeCanvas } from './textures.js';

export const FACADES = {
  stone: { bay: 4.2, fl: 4.0 },
  brick: { bay: 3.6, fl: 3.6 },
  siding: { bay: 3.6, fl: 3.0 },
  glass: { bay: 3.0, fl: 4.2 },
  concrete: { bay: 4.5, fl: 4.0 },
  metal: { bay: 6.0, fl: 4.5 },
  deck: { bay: 6.0, fl: 3.1 },
  stand: { bay: 5, fl: 4 },
  canopy: { bay: 6, fl: 4 },
};
const STONES = ['#a59c90', '#978f86', '#b2a898', '#8d8882', '#aaa193', '#9d958a', '#938d88', '#b9ae9c'];
export const litShare = { value: 0.4 };

function stoneFill(g, N, r, sc = 1) {
  g.fillStyle = '#857e76';
  g.fillRect(0, 0, N, N);
  for (let y = 0; y < N;) {
    let h = (5.5 + r() * 5.5) * sc;
    if (N - y - h < 4 * sc) {
      h = N - y;
    }
    for (let x = -r() * 12 * sc; x < N;) {
      const w = (10 + r() * 17) * sc;
      g.fillStyle = STONES[(r() * STONES.length) | 0];
      g.fillRect(x + 0.4 * sc, y + 0.4 * sc, w - 0.8 * sc, h - 0.8 * sc);
      g.fillStyle = 'rgba(255,248,232,.10)';
      g.fillRect(x + 0.4 * sc, y + 0.4 * sc, w - 0.8 * sc, h * 0.22);
      x += w;
    }
    y += h;
  }
}

function brickFill(g, N, r) {
  g.fillStyle = '#b98b73';
  g.fillRect(0, 0, N, N);
  for (let y = 0, k = 0; y < N; y += 6.4, k++) {
    for (let x = (k % 2) * -8; x < N; x += 16) {
      g.fillStyle = ['#a9523f', '#b25a45', '#a04a3a', '#b8634c'][(r() * 4) | 0];
      g.fillRect(x + 0.5, y + 0.5, 15, 5.4);
    }
  }
}

export function facade(cls) {
  const N = 512;
  const B = 128;
  const r = rng(cls.length * 131 + 7);
  const hi = cls === 'stone' || cls === 'brick' || cls === 'siding' || cls === 'glass';
  const S = hi ? 2 : 1;
  const [c, g] = makeCanvas(N * S);
  const [e, ge] = makeCanvas(N);
  g.scale(S, S);
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, N, N);
  const bars = [];
  const bar = (x, y, w, h) => {
    g.fillRect(x, y, w, h);
    bars.push([x, y, w, h]);
  };
  const win = (x, y, w, h) => {
    const gr = ge.createLinearGradient(0, y, 0, y + h);
    const t = ['#ffd99a', '#ffe2b0', '#fff0d4', '#ffcf82', '#e6ecff'][(r() * 5) | 0];
    gr.addColorStop(0, t);
    gr.addColorStop(1, '#b98a4c');
    ge.fillStyle = gr;
    ge.fillRect(x, y, w, h);
    ge.fillStyle = '#000';
    for (const [a, b, p, q] of bars) {
      ge.fillRect(a, b, p, q);
    }
    bars.length = 0;
  };
  const glass = (x, y, w, h) => {
    g.fillStyle = '#2c3f5a';
    g.fillRect(x, y, w, h);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = '#3d5677';
    g.beginPath();
    const q = x + w * (0.1 + r() * 0.5);
    g.moveTo(q, y);
    g.lineTo(q + w * 0.34, y);
    g.lineTo(q - w * 0.1, y + h);
    g.lineTo(q - w * 0.44, y + h);
    g.fill();
    if (r() < 0.3) {
      g.fillStyle = '#d9cfbb';
      g.fillRect(x, y, w, h * (0.15 + r() * 0.3));
    }
    g.restore();
  };
  if (cls === 'stone') {
    stoneFill(g, N, r);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        const x = i * B + 36;
        const y = j * B + 26;
        const w = 56;
        const h = 74;
        g.fillStyle = '#cbc2b0';
        g.fillRect(x - 7, y - 8, w + 14, h + 14);
        g.fillStyle = 'rgba(0,0,0,.18)';
        for (let q = y - 8; q < y + h; q += 14) {
          g.fillRect(x - 7, q, 7, 0.7);
          g.fillRect(x + w, q, 7, 0.7);
        }
        g.fillStyle = '#bdb4a2';
        g.fillRect(x - 9, y + h + 3, w + 18, 5);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(x - 9, y + h + 8, w + 18, 1.6);
        glass(x, y, w, h);
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillRect(x, y, w, 2.5);
        g.fillStyle = '#c9c0ae';
        bar(x + w / 3 - 1.5, y, 3, h);
        bar(x + (w * 2) / 3 - 1.5, y, 3, h);
        bar(x, y + h * 0.4, w, 3);
        g.fillStyle = '#555a5c';
        for (let k = 1; k < 4; k++) {
          bar(x, y + h * 0.4 + k * ((h * 0.6) / 4), w, 0.8);
        }
        win(x, y, w, h);
      }
    }
  } else if (cls === 'brick') {
    brickFill(g, N, r);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        const x = i * B + 38;
        const y = j * B + 26;
        const w = 52;
        const h = 76;
        g.fillStyle = '#d9d1c2';
        g.fillRect(x - 7, y - 11, w + 14, 8);
        g.fillRect(x - 7, y + h + 2, w + 14, 5);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(x - 7, y + h + 7, w + 14, 1.5);
        g.fillStyle = '#ece6da';
        g.fillRect(x - 3, y - 3, w + 6, h + 6);
        glass(x, y, w, h);
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillRect(x, y, w, 2.5);
        g.fillStyle = '#ece6da';
        bar(x + w / 2 - 1.5, y, 3, h);
        bar(x, y + h / 2 - 2, w, 3.5);
        bar(x + w / 4 - 0.6, y, 1.2, h);
        bar(x + (w * 3) / 4 - 0.6, y, 1.2, h);
        bar(x, y + h / 4, w, 1.2);
        bar(x, y + h * 0.75, w, 1.2);
        win(x, y, w, h);
      }
    }
  } else if (cls === 'siding') {
    g.fillStyle = '#efece5';
    g.fillRect(0, 0, N, N);
    for (let y = 0; y < N; y += 5) {
      g.fillStyle = 'rgba(0,0,0,.13)';
      g.fillRect(0, y, N, 1);
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.fillRect(0, y + 1, N, 0.8);
    }
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        if (r() < 0.18) {
          continue;
        }
        const x = i * B + 42;
        const y = j * B + 28;
        const w = 44;
        const h = 68;
        g.fillStyle = '#3c423f';
        g.fillRect(x - 15, y - 2, 10, h + 4);
        g.fillRect(x + w + 5, y - 2, 10, h + 4);
        g.fillStyle = 'rgba(255,255,255,.08)';
        for (let q = y; q < y + h; q += 3) {
          g.fillRect(x - 14, q, 8, 1);
          g.fillRect(x + w + 6, q, 8, 1);
        }
        g.fillStyle = '#ffffff';
        g.fillRect(x - 5, y - 5, w + 10, h + 10);
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(x - 6, y + h + 5, w + 12, 1.5);
        glass(x, y, w, h);
        g.fillStyle = '#fff';
        bar(x + w / 2 - 1.5, y, 3, h);
        bar(x, y + h / 2 - 1.5, w, 3);
        bar(x, y + h / 4, w, 1);
        bar(x, y + h * 0.75, w, 1);
        win(x, y, w, h);
      }
    }
  } else if (cls === 'glass') {
    stoneFill(g, N, r);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        const x = i * B + 2;
        const y = j * B + 2;
        const w = B - 4;
        const h = B - 30;
        const gr = g.createLinearGradient(x, y, x + w, y + h);
        gr.addColorStop(0, '#9db4c2');
        gr.addColorStop(0.5, '#9db4c2');
        gr.addColorStop(0.5, '#7d99ac');
        gr.addColorStop(1, '#7d99ac');
        g.fillStyle = gr;
        g.fillRect(x, y, w, h);
        g.fillStyle = '#9ea4a8';
        bar(x + w / 2 - 1.5, y, 3, h);
        bar(x, y + h * 0.7, w, 2);
        bar(i * B - 2, y, 4, h);
        win(x, y, w, h);
      }
    }
    g.fillStyle = '#8b9094';
    for (let j = 0; j < 4; j++) {
      g.fillRect(0, j * B + B - 28, N, 2.5);
      g.fillRect(0, j * B, N, 2.5);
    }
  } else if (cls === 'concrete' || cls === 'stand' || cls === 'deck') {
    g.fillStyle = cls === 'stand' ? '#b4ada1' : '#b8b2a8';
    g.fillRect(0, 0, N, N);
    for (let k = 0; k < 600; k++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.05})`;
      g.fillRect(r() * N, r() * N, r() * 20, r() * 20);
    }
    for (let j = 0; j < 4; j++) {
      if (cls === 'deck') {
        g.fillStyle = '#1b1d20';
        g.fillRect(0, j * B + 30, N, 70);
        g.fillStyle = '#a8a39a';
        for (let i = 0; i < 4; i++) {
          g.fillRect(i * B, j * B + 30, 10, 70);
        }
        ge.fillStyle = '#5a4a2c';
        ge.fillRect(0, j * B + 32, N, 20);
        continue;
      }
      if (cls === 'stand') {
        g.fillStyle = 'rgba(20,20,24,.62)';
        for (let i = 0; i < 4; i++) {
          g.fillRect(i * B + 26, j * B + 22, B - 26, B - 34);
        }
        g.fillStyle = '#9b9488';
        g.fillRect(0, j * B + 8, N, 10);
        continue;
      }
      g.fillStyle = '#26303a';
      g.fillRect(0, j * B + 40, N, 54);
      g.fillStyle = '#a9a39a';
      for (let i = 0; i < 8; i++) {
        bar(i * 64, j * B + 40, 5, 54);
      }
      const kb = bars.splice(0);
      for (let i = 0; i < 4; i++) {
        bars.push(...kb);
        win(i * B + 5, j * B + 40, B - 10, 54);
      }
    }
  } else if (cls === 'metal') {
    g.fillStyle = '#d0d3d4';
    g.fillRect(0, 0, N, N);
    for (let x = 0; x < N; x += 8) {
      g.fillStyle = 'rgba(0,0,0,.12)';
      g.fillRect(x, 0, 3, N);
    }

    for (let i = 0; i < 4; i += 2) {
      g.fillStyle = '#2a3036';
      g.fillRect(i * B + 40, 3 * B + 40, 60, 40);
      win(i * B + 40, 3 * B + 40, 60, 40);
    }
  } else {
    g.fillStyle = '#b8b6b0';
    g.fillRect(0, 0, N, N);
  }
  const map = repeat(asColor(new THREE.CanvasTexture(c)));
  const em = repeat(asColor(new THREE.CanvasTexture(e)));
  const m = new Toon({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });

  m.onBeforeCompile = sh => {
    sh.uniforms.uLit = litShare;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float bid; varying float vBid;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBid = mod(bid, 211.0);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBid; uniform float uLit;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      { vec2 wc = floor(vEmissiveMapUv * 4.0 + 0.001); float wh = fract(sin(dot(vec3(wc, floor(vBid + 0.5)), vec3(12.9898, 78.233, 37.719))) * 43758.5453); totalEmissiveRadiance *= step(wh, uLit) * (0.45 + 0.9 * fract(wh * 31.7)); }`,
      );
  };
  return m;
}

export function plainTex(kind) {
  const N = 512;
  const [c, g] = makeCanvas(N);
  const r = rng(kind.charCodeAt(0) * 7 + kind.length);
  if (kind === 'hk') {
    stoneFill(g, N, r, 3);
  }
  if (kind === 'bk') {
    g.scale(2, 2);
    brickFill(g, N / 2, r);
  }
  if (kind === 'lm' || kind === 'pv') {
    g.fillStyle = '#8f8672';
    g.fillRect(0, 0, N, N);
    const rows = kind === 'lm' ? 8 : 7;
    for (let j = 0; j < rows; j++) {
      const y = (j * N) / rows;
      const h = N / rows;
      for (let x = kind === 'lm' ? (j % 2) * -64 : -r() * 70; x < N;) {
        const w = kind === 'lm' ? 128 : 60 + r() * 80;
        const v = r();
        const cc =
          kind === 'lm'
            ? `hsl(${36 + v * 8},${14 + v * 6}%,${68 + r() * 7}%)`
            : `hsl(${28 + v * 14},${8 + v * 7}%,${56 + r() * 9}%)`;
        g.fillStyle = cc;
        g.fillRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6);
        x += w;
      }
    }
    for (let k = 0; k < 2600; k++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.05})`;
      g.fillRect(r() * N, r() * N, 1 + r() * 5, 1 + r() * 9);
    }
  }
  if (kind === 'py') {
    g.fillStyle = '#857d6c';
    g.fillRect(0, 0, N, N);
    for (let j = 0; j < 6; j++) {
      const y = (j * N) / 6;
      const h = N / 6;
      let x = -r() * 120;
      while (x < N) {
        const w = 110 + r() * 150;
        const v = r();
        g.fillStyle = `hsl(${35 + v * 7},${9 + v * 5}%,${59 + r() * 6}%)`;
        g.fillRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
        x += w;
      }
    }
    for (let k = 0; k < 46; k++) {
      const x = r() * N;
      const w = 10 + r() * 46;
      const y = r() * N * 0.6;
      const l = 90 + r() * 200;
      const gr = g.createLinearGradient(0, y, 0, y + l);
      gr.addColorStop(0, `rgba(40,38,36,${0.02 + r() * 0.05})`);
      gr.addColorStop(1, 'rgba(40,38,36,0)');
      g.fillStyle = gr;
      g.fillRect(x, y, w, l);
    }
    for (let k = 0; k < 3000; k++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,250,240'},${r() * 0.06})`;
      g.fillRect(r() * N, r() * N, 1 + r() * 3, 1 + r() * 3);
    }
  }
  if (kind === 'mb') {
    g.fillStyle = '#5c5a58';
    g.fillRect(0, 0, N, N);
    for (let k = 0; k < 70; k++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '210,205,200' : '25,24,24'},${0.1 + r() * 0.35})`;
      g.lineWidth = 1 + r() * 7;
      g.beginPath();
      let x = r() * N;
      let y = r() * N;
      g.moveTo(x, y);
      for (let q = 0; q < 7; q++) {
        x += (r() - 0.3) * 110;
        y += (r() - 0.5) * 60;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  if (kind === 'wd') {
    g.fillStyle = '#b9b09c';
    g.fillRect(0, 0, N, N);
    g.fillStyle = '#a8722f';
    g.beginPath();
    g.moveTo(80, N);
    g.lineTo(80, 150);
    g.quadraticCurveTo(N / 2, 50, N - 80, 150);
    g.lineTo(N - 80, N);
    g.fill();
    g.save();
    g.clip();
    for (let x = 80; x < N - 80; x += 3) {
      g.fillStyle = `rgba(${r() < 0.5 ? '70,35,5' : '255,200,120'},${r() * 0.12})`;
      g.fillRect(x, 0, 3, N);
    }
    for (const sx of [90, N / 2 + 6]) {
      for (const [y, h] of [
        [165, 90],
        [268, 110],
        [392, 100],
      ]) {
        for (const k of [0, 1]) {
          g.strokeStyle = 'rgba(60,30,5,.75)';
          g.lineWidth = 4;
          g.strokeRect(sx + 8 + k * 78, y, 66, h);
          g.fillStyle = 'rgba(255,205,130,.16)';
          g.fillRect(sx + 12 + k * 78, y + 4, 58, h - 8);
        }
      }
    }
    g.fillStyle = '#4a2a0c';
    g.fillRect(N / 2 - 2, 0, 4, N);
    g.fillStyle = '#d8c07a';
    g.fillRect(N / 2 - 14, 350, 6, 28);
    g.fillRect(N / 2 + 8, 350, 6, 28);
    g.restore();
  }
  if (kind === 'gw') {
    g.fillStyle = '#c6bda9';
    g.fillRect(0, 0, N, N);
    const path = () => {
      g.beginPath();
      g.moveTo(70, 490);
      g.lineTo(70, 120);
      g.quadraticCurveTo(N / 2, -10, N - 70, 120);
      g.lineTo(N - 70, 490);
      g.closePath();
    };
    path();
    const gr = g.createLinearGradient(0, 0, N, N);
    gr.addColorStop(0, '#3d5677');
    gr.addColorStop(0.5, '#3d5677');
    gr.addColorStop(0.5, '#2c3f5a');
    gr.addColorStop(1, '#2c3f5a');
    g.fillStyle = gr;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#c6bda9';
    g.fillRect(N / 3 + 16, 0, 14, N);
    g.fillRect((N * 2) / 3 - 30, 0, 14, N);
    g.fillRect(0, 250, N, 14);
    g.fillStyle = '#4e5357';
    for (let y = 20; y < N; y += 46) {
      g.fillRect(0, y, N, 3);
    }
    g.restore();
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.lineWidth = 6;
    path();
    g.stroke();
  }
  const map = repeat(asColor(new THREE.CanvasTexture(c)));
  let em = null;
  if (kind === 'gw') {
    const [ec, eg] = makeCanvas(64);
    eg.fillStyle = '#000';
    eg.fillRect(0, 0, 64, 64);
    eg.fillStyle = '#ffd596';
    for (const [x, w] of [
      [10, 12],
      [26, 13],
      [43, 12],
    ]) {
      eg.fillRect(x, 9, w, 22);
      eg.fillRect(x, 33, w, 27);
    }
    em = asColor(new THREE.CanvasTexture(ec));
  }
  const m = new Toon({ map, vertexColors: true });
  if (em) {
    m.emissiveMap = em;
    m.emissive = new THREE.Color(0xffffff);
    m.emissiveIntensity = 0;
  }
  return m;
}

export function roofTex(kind) {
  const N = 256;
  const [c, g] = makeCanvas(N);
  const r = rng(kind.length * 17);
  if (kind === 'slope') {
    g.fillStyle = '#8a8a8a';
    g.fillRect(0, 0, N, N);
    for (let y = 0, k = 0; y < N; y += 10, k++) {
      for (let x = (k % 2) * 8 - 8; x < N; x += 16) {
        const v = (150 + r() * 70) | 0;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x + 1, y + 1, 14, 8);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(x, y + 8, 16, 2);
      }
    }
  } else if (kind === 'flat') {
    g.fillStyle = '#bdbdbd';
    g.fillRect(0, 0, N, N);
    for (let k = 0; k < 4000; k++) {
      const v = (150 + r() * 90) | 0;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(r() * N, r() * N, 2, 2);
    }
    g.fillStyle = 'rgba(0,0,0,.12)';
    for (let x = 0; x < N; x += 64) {
      g.fillRect(x, 0, 2, N);
    }
  } else if (kind === 'seats') {
    for (let y = 0; y < N; y += 16) {
      g.fillStyle = '#777a7c';
      g.fillRect(0, y, N, 16);
      g.fillStyle = '#d9dbdc';
      g.fillRect(0, y + 3, N, 7);
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.fillRect(0, y + 10, N, 2.5);
    }
    g.fillStyle = '#a9a7a0';
    g.fillRect(0, 0, 22, N);
  }
  return repeat(asColor(new THREE.CanvasTexture(c)));
}
