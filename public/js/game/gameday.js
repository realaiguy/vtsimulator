// Stadium crowd and music
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { $, MOBILE, store, toast } from '../core/dom.js';
import { boundsOf, pointInPolygon, rng } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { state } from '../core/state.js';
import { camera, requestDraw, scene } from '../core/renderer.js';
import { buildings, standDistance, standKind, standTop } from '../world/buildings.js';
import { dummy, paintGeometry } from '../world/traffic.js';

export const song = {
  id: 'CD-E-LDc384',
  cx: 340,
  cz: 832,
  near: 290,
  full: 120,
  on: false,
  off: false,
  kind: null,
  vol: 0,
  yt: null,
  audio: null,
  ready: false,
};
export const crowd = (() => {
  const spots = [];
  const r = rng(707);
  for (const b of buildings) {
    if (b.c !== 'stand') {
      continue;
    }
    const e = boundsOf(b.p);
    for (let z = e[1]; z < e[3]; z += 1.35) {
      for (let x = e[0]; x < e[2]; x += 1.2) {
        if (spots.length >= (MOBILE ? 2500 : 16000) || r() < 0.16) {
          continue;
        }
        const X = x + r() * 0.6;
        const Z = z + r() * 0.5;
        if (!pointInPolygon(X, Z, b._p) || standDistance(X, Z) < 11) {
          continue;
        }
        if (standKind(b) === 'w' && X < 266) {
          continue;
        }
        spots.push([X, standTop(b, X, Z), Z]);
      }
    }
  }
  const g = mergeGeometries([
    paintGeometry(new THREE.CylinderGeometry(0.22, 0.17, 0.8, 6, 1, true).translate(0, 0.45, 0), [1, 1, 1]),
    paintGeometry(new THREE.OctahedronGeometry(0.17).translate(0, 1.02, 0), [0.62, 0.44, 0.34]),
  ]);
  const m = new Toon({ vertexColors: true });
  const U = { uT: { value: 0 }, uJump: { value: 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT, uJump;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n{ float p = fract(sin(float(gl_InstanceID)*12.9898)*43758.5453); transformed.y += abs(sin(uT*6.43 + p*0.9)) * uJump * (0.30 + 0.30*p); }',
      );
  };
  const im = new THREE.InstancedMesh(g, m, spots.length);
  const c = new THREE.Color();
  const pal = ['#861F41', '#861F41', '#7a1a3a', '#E5751F', '#E5751F', '#f2efe8', '#5a1830'];
  spots.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    im.setColorAt(i, c.set(pal[(r() * pal.length) | 0]));
  });
  im.computeBoundingSphere();
  im.visible = false;
  scene.add(im);
  return { im, U };
})();
let roar = null;

function startRoar() {
  if (roar || !state.audioContext) {
    return;
  }
  const n = state.audioContext.sampleRate * 4;
  const buf = state.audioContext.createBuffer(1, n, state.audioContext.sampleRate);
  const d = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < n; i++) {
    b = b * 0.96 + (Math.random() * 2 - 1) * 0.14;
    d[i] = b * (0.75 + 0.25 * Math.sin((i / n) * Math.PI * 6));
  }
  const s = state.audioContext.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  const f = state.audioContext.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 780;
  f.Q.value = 0.5;
  const g = state.audioContext.createGain();
  g.gain.value = 0;
  s.connect(f).connect(g).connect(state.audioContext.destination);
  s.start();
  roar = g;
}

const sendToPlayer = (func, ...args) => {
  try {
    song.yt?.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      'https://www.youtube-nocookie.com',
    );
  } catch (e) {}
};

addEventListener('message', e => {
  if (!song.yt || e.source !== song.yt.contentWindow || e.origin !== 'https://www.youtube-nocookie.com') {
    return;
  }
  let d;
  try {
    d = JSON.parse(e.data);
  } catch (x) {
    return;
  }
  if (d.event === 'onReady' || d.event === 'initialDelivery') {
    song.ready = true;
    song.vol = -1;
  }
  if (d.info && d.info.playerState != null) {
    song.state = d.info.playerState;
  }
  if (d.event === 'onError') {
    songFallback();
  }
});

function songFallback() {
  song.kind = 'link';
  song.yt = null;
  $('songBox').innerHTML =
    `<a class="btn" href="https://www.youtube.com/watch?v=${song.id}" target="_blank" rel="noopener">Play it on YouTube</a><label class="btn alt">Use my own file<input id="songFile" type="file" accept="audio/*" hidden></label>`;
  $('songFile').onchange = e => {
    const f = e.target.files[0];
    if (f) {
      songAudio(URL.createObjectURL(f));
    }
  };
}

function songAudio(src, fail) {
  const a = new Audio(src);
  a.loop = true;
  a.volume = 0;
  a.onerror = () => {
    if (song.audio === a) {
      song.audio = null;
    }
    if (fail) {
      fail();
    }
  };
  a.oncanplay = () => {
    a.oncanplay = null;
    song.audio = a;
    song.kind = 'audio';
    song.vol = -1;
    $('songBox').innerHTML = '';
    if (song.on) {
      a.play().catch(() => {});
    }
  };
  a.load();
}

function songStart() {
  song.on = true;
  $('song').classList.add('show');
  document.body.classList.add('gameday');
  if (song.kind === 'yt') {
    return sendToPlayer('playVideo');
  }
  if (song.kind === 'audio') {
    return song.audio.play().catch(() => {});
  }
  if (song.kind) {
    return;
  }
  song.kind = 'wait';
  songAudio('enter-sandman.mp3', () => {
    song.kind = 'yt';
    const f = document.createElement('iframe');
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.title = 'Enter Sandman, official music video';
    f.src = `https://www.youtube-nocookie.com/embed/${song.id}?autoplay=1&enablejsapi=1&playsinline=1&rel=0&loop=1&playlist=${song.id}&origin=${encodeURIComponent(location.origin)}`;
    f.onload = () => {
      const hi = () => {
        try {
          f.contentWindow.postMessage(
            JSON.stringify({ event: 'listening', id: 1 }),
            'https://www.youtube-nocookie.com',
          );
        } catch (e) {}
      };
      hi();
      let n = 0;
      const t = setInterval(() => {
        if (song.ready || ++n > 20) {
          clearInterval(t);
        } else {
          hi();
        }
      }, 400);
    };
    $('songBox').replaceChildren(f);
    song.yt = f;
  });
}

function songStop() {
  song.on = false;
  $('song').classList.remove('show');
  document.body.classList.remove('gameday');
  if (song.kind === 'yt') {
    sendToPlayer('pauseVideo');
  }
  if (song.audio) {
    song.audio.pause();
  }
}

$('songX').onclick = () => {
  song.off = true;
  songStop();
  toast('Music off');
  $('music').checked = false;
};
$('music').checked = !state.muted;
$('music').onchange = e => {
  state.muted = !e.target.checked;
  store.set('muted', state.muted);
  song.off = state.muted;
  if (state.muted && song.on) {
    songStop();
  }
};

let songTimer = 0;

export function stepSong(now) {
  const x = camera.position.x;
  const z = camera.position.z;
  const d = Math.hypot(x - song.cx, z - song.cz);
  const up = Math.max(0, camera.position.y - 660);
  const show = d < 900;
  if (crowd.im.visible !== show) {
    crowd.im.visible = show;
    requestDraw();
  }
  const k = Math.max(0, Math.min(1, (song.near + 40 - Math.hypot(d, up)) / (song.near - song.full)));
  crowd.U.uT.value = now * 0.001;
  crowd.U.uJump.value += ((song.on ? 1 : k * 0.35) - crowd.U.uJump.value) * 0.03;
  if (k > 0 && state.life) {
    state.pendingDraws = Math.max(state.pendingDraws, 1);
  }
  if (now - songTimer < 200) {
    return;
  }
  songTimer = now;
  if (document.body.classList.contains('title')) {
    return;
  }
  if (state.audioContext && !state.muted) {
    startRoar();
  }
  if (roar) {
    roar.gain.setTargetAtTime(state.muted || song.off ? 0 : k * 0.09, state.audioContext.currentTime, 0.4);
  }
  const inside = Math.hypot(d, up) < song.near;
  if (!song.on && inside && !song.off && !state.muted && state.audioContext) {
    songStart();
  } else if (song.on && Math.hypot(d, up) > song.near + 60) {
    songStop();
  }
  if (song.on) {
    const v = Math.round(Math.max(0.06, Math.min(1, (song.near + 20 - d) / (song.near - song.full))) * 100);
    if (v !== song.vol) {
      song.vol = v;
      if (song.kind === 'yt' && song.ready) {
        sendToPlayer('unMute');
        sendToPlayer('setVolume', v);
      } else if (song.kind === 'yt') {
        song.vol = -1;
      }
      if (song.audio) {
        song.audio.volume = v / 100;
      }
    }
  }
}
