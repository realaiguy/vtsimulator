// Detail textures drawn on canvas
import * as THREE from 'three';
import { rng } from '../core/math.js';
import { maxAniso, repeat } from '../core/renderer.js';

export function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function noiseTex(n = 256) {
  const [c, g] = makeCanvas(n);
  const d = g.createImageData(n, n);
  const r = rng(9);
  const v = new Float32Array(n * n);
  for (let o = 0; o < 4; o++) {
    const s = 2 ** (o + 2);
    const A = 0.5 ** o;
    const grid = [];
    for (let i = 0; i <= s; i++) {
      grid.push([]);
      for (let j = 0; j <= s; j++) {
        grid[i].push(r());
      }
    }
    for (let i = 0; i <= s; i++) {
      grid[i][s] = grid[i][0];
    }
    for (let j = 0; j <= s; j++) {
      grid[s][j] = grid[0][j];
    }
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * s;
        const fy = (y / n) * s;
        const i = Math.floor(fx);
        const j = Math.floor(fy);
        const tx = fx - i;
        const ty = fy - j;
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);
        v[y * n + x] +=
          A *
          ((grid[i][j] * (1 - sx) + grid[i + 1][j] * sx) * (1 - sy) +
            (grid[i][j + 1] * (1 - sx) + grid[i + 1][j + 1] * sx) * sy);
      }
    }
  }
  for (let i = 0; i < n * n; i++) {
    const k = Math.max(0, Math.min(255, (v[i] / 1.875) * 255 + (r() - 0.5) * 40));
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = k;
    d.data[i * 4 + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return repeat(new THREE.CanvasTexture(c));
}

export const detailTex = noiseTex(256);

detailTex.anisotropy = maxAniso;

function detailCanvas(kind) {
  const N = 512;
  const [c, g] = makeCanvas(N);
  const r = rng(kind.length * 91 + 5);
  g.fillStyle = 'rgb(128,128,128)';
  g.fillRect(0, 0, N, N);
  if (kind === 'grass') {
    for (let i = 0; i < 16000; i++) {
      const x = r() * N;
      const y = r() * N;
      const l = 4 + r() * 11;
      const a = (r() - 0.5) * 0.9;
      const v = (80 + r() * 100) | 0;
      g.strokeStyle = `rgba(${(v - 12) | 0},${(v + 18 + r() * 30) | 0},${(v - 45) | 0},${0.35 + r() * 0.45})`;
      g.lineWidth = 0.8 + r() * 1.3;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l);
      g.stroke();
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${(150 + r() * 60) | 0},${(140 + r() * 40) | 0},80,.13)`;
      g.beginPath();
      g.arc(r() * N, r() * N, 2 + r() * 7, 0, 7);
      g.fill();
    }
  }
  if (kind === 'asph') {
    for (let i = 0; i < 70000; i++) {
      const v = (55 + r() * 160) | 0;
      g.fillStyle = `rgba(${v},${v},${v},.5)`;
      g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2);
    }
    for (let i = 0; i < 7; i++) {
      g.strokeStyle = 'rgba(35,35,35,.4)';
      g.lineWidth = 1.2;
      g.beginPath();
      let x = r() * N;
      let y = r() * N;
      g.moveTo(x, y);
      for (let k = 0; k < 14; k++) {
        x += (r() - 0.5) * 38;
        y += (r() - 0.5) * 38;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  if (kind === 'conc') {
    for (let i = 0; i < 24000; i++) {
      const v = (95 + r() * 70) | 0;
      g.fillStyle = `rgba(${v},${v},${v},.35)`;
      g.fillRect(r() * N, r() * N, 2, 2);
    }
    g.fillStyle = 'rgba(70,70,70,.45)';
    for (const q of [0, N / 2]) {
      g.fillRect(q, 0, 2, N);
      g.fillRect(0, q, N, 2);
    }
  }
  const t = repeat(new THREE.CanvasTexture(c));
  t.anisotropy = maxAniso;
  return t;
}

export const grassDetail = detailCanvas('grass');
export const asphaltDetail = detailCanvas('asph');
export const concreteDetail = detailCanvas('conc');
