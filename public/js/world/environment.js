// Time of day, season and weather
import * as THREE from 'three';
import { $, MOBILE } from '../core/dom.js';
import { rng } from '../core/math.js';
import { state } from '../core/state.js';
import { requestDraw, scene } from '../core/renderer.js';
import { litShare } from './facades.js';
import { hemi, skyColors, skyUniforms, stars, sun } from './sky.js';
import { groundUniforms } from './ground.js';
import { allWallMats } from './materials.js';
import { floodMat } from './landmarks/stadium.js';
import { season, setSeason } from './trees.js';
import { lampHead } from './lamps.js';
import { carLightMat } from './traffic.js';
import { bloom } from '../core/post.js';

export const clock = { mins: 990, doy: 288, tz: -4, live: false, label: 'mid-October' };
export const SEASONS = {
  spring: { doy: 108, tz: -4, label: 'mid-April' },
  summer: { doy: 196, tz: -4, label: 'mid-July' },
  fall: { doy: 288, tz: -4, label: 'mid-October' },
  winter: { doy: 20, tz: -5, label: 'mid-January' },
};

function blacksburgNow() {
  const now = new Date();
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    })
      .formatToParts(now)
      .map(x => [x.type, +x.value]),
  );
  const md = p.month * 100 + p.day;
  return {
    mins: p.hour * 60 + p.minute,
    doy: Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 0)) / 864e5),
    tz: Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - now) / 36e5),
    label: new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      month: 'short',
      day: 'numeric',
    }).format(now),
    season:
      md >= 320 && md < 610
        ? 'spring'
        : md >= 610 && md < 922
          ? 'summer'
          : md >= 922 && md < 1122
            ? 'fall'
            : 'winter',
  };
}

function sunAt(minutes) {
  // NOAA sun position
  const lat = (37.23 * Math.PI) / 180;
  const lon = -80.42;
  const g = ((2 * Math.PI) / 365) * (clock.doy - 1 + (minutes / 60 - 12) / 24);
  const eqt =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const tst = minutes + eqt + 4 * lon - 60 * clock.tz;
  const ha = ((((((tst / 4 - 180) % 360) + 540) % 360) - 180) * Math.PI) / 180;
  const cz = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
  const zen = Math.acos(Math.max(-1, Math.min(1, cz)));
  const el = Math.PI / 2 - zen;
  let az = Math.acos(
    Math.max(
      -1,
      Math.min(1, (Math.sin(lat) * Math.cos(zen) - Math.sin(decl)) / (Math.cos(lat) * Math.sin(zen))),
    ),
  );
  az = ha > 0 ? (az + Math.PI) % (2 * Math.PI) : (3 * Math.PI - az) % (2 * Math.PI);
  return { el, az };
}

export const weather = {
  mode: 'clear',
  cloud: 0.22,
  rain: 0,
  snow: 0,
  fog: 0,
  ground: 0,
  text: '',
  live: null,
};
const tmpColor = new THREE.Color();
export const sunDir = new THREE.Vector3();
export const formatTime = m => {
  const h = Math.floor(m / 60) % 24;
  const q = Math.floor(m % 60);
  return `${((h + 11) % 12) + 1}:${String(q).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

function applyTime(mins) {
  clock.mins = mins;
  const { el, az } = sunAt(mins);
  sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
  $('tOut').textContent = formatTime(mins);
  $('tLbl').textContent = clock.live ? `Now in Blacksburg · ${clock.label}` : `Time of day · ${clock.label}`;
  if (document.activeElement !== $('time') || clock.live) {
    $('time').value = mins;
  }
  $('live').setAttribute('aria-pressed', clock.live);
  const elD = (el * 180) / Math.PI;
  const cl = Math.max(weather.cloud, (weather.rain + weather.snow) * 0.95);
  state.nightAmount = Math.max(0, Math.min(1, (1 - elD) / 9));
  const golden = Math.max(0, Math.min(1, (13 - elD) / 13)) * (1 - state.nightAmount) * (1 - cl * 0.8);
  skyColors.uSun.value.copy(sunDir);
  const moon = new THREE.Vector3(
    -sunDir.x * 0.8,
    Math.max(0.42, -sunDir.y * 0.8),
    -sunDir.z * 0.8 + 0.2,
  ).normalize();
  skyUniforms.uNight.value = state.nightAmount;
  skyUniforms.uDay.value = Math.max(0.0, 1 - state.nightAmount * 1.02);
  skyUniforms.uCloud.value = cl;
  skyUniforms.uGold.value = Math.min(1, golden * 1.1);
  skyUniforms.uMoon.value.copy(moon);
  sun.userData.dir = (state.nightAmount > 0.6 ? moon : sunDir).clone();
  const day = 1 - state.nightAmount;
  const mixC = (t, dayC, goldC, nightC, cloudC) =>
    t
      .set(dayC)
      .lerp(tmpColor.set(cloudC), cl * 0.75)
      .lerp(tmpColor.set(goldC), Math.min(1, golden * 1.15))
      .lerp(tmpColor.set(nightC), state.nightAmount);
  mixC(sun.color, 0xfff0d2, 0xffb878, 0x9db2ff, 0xf2f2f0);
  sun.intensity =
    1.95 * (1 - cl * 0.62) * Math.min(1, 0.35 + Math.max(0, elD) / 14) * day +
    state.nightAmount * 0.55 * (1 - cl * 0.5);
  mixC(hemi.color, 0xc2d4f6, 0xc4b4da, 0x5a72c8, 0xcdd5e0);
  mixC(hemi.groundColor, 0xa79fa8, 0xa88a98, 0x2f3a6c, 0xa5a8ae);
  hemi.intensity = (1.75 + cl * 0.6 + golden * 0.15) * day + 1.25 * state.nightAmount;
  mixC(skyColors.uZen.value, 0x2470c2, 0x4a6bb0, 0x070d2a, 0x7f93a8);
  mixC(skyColors.uHor.value, 0xb6def2, 0xffc793, 0x22305c, 0xbcc7d0);
  mixC(skyColors.uGlowC.value, 0xffe9b8, 0xff9a55, 0x000000, 0x555555);
  mixC(skyColors.uCl1.value, 0xffffff, 0xffd9b5, 0x2a3660, 0xd4dae0);
  mixC(skyColors.uCl2.value, 0xc9dcf0, 0xd79a9c, 0x161e40, 0x9eabb8);
  mixC(scene.fog.color, 0xa9d0ea, 0xf0bb92, 0x1a2650, 0xb4c0ca);
  scene.fog.density = 0.00021 + cl * 0.00008 + (weather.rain + weather.snow) * 0.0006 + weather.fog * 0.0022;
  const glow = Math.min(1, state.nightAmount * 1.25 + golden * 0.22 + cl * 0.12 * day);
  litShare.value = mins < 330 || mins > 1410 ? 0.16 : mins > 1320 ? 0.3 : 0.44;
  for (const m of allWallMats) {
    if (m.emissiveMap) {
      m.emissiveIntensity = glow * 1.15;
    }
  }
  lampHead.emissiveIntensity = state.nightAmount > 0.12 ? 3.4 * state.nightAmount + 0.6 : 0;
  groundUniforms.uLampI.value = state.nightAmount * 1.9;
  floodMat.emissiveIntensity = state.nightAmount * 5;
  carLightMat.opacity = Math.min(1, state.nightAmount * 1.4 + golden * 0.3 + weather.rain * 0.6);
  stars.material.opacity = Math.max(0, state.nightAmount - 0.35) * 1.2 * (1 - cl);
  bloom.strength = 0.12 + state.nightAmount * 0.4;
  bloom.enabled = state.highQuality && (state.nightAmount > 0.05 || golden > 0.4);
  state.shadowDirty = true;
  requestDraw();
}

export function setTime(mins) {
  clock.live = false;
  applyTime(mins);
}

export function pickSeason(sn) {
  clock.live = false;
  Object.assign(clock, SEASONS[sn]);
  showSeason(sn);
  applyTime(clock.mins);
}

function showSeason(sn) {
  setSeason(sn, weather.ground);
  $('seasons')
    .querySelectorAll('button')
    .forEach(b => b.setAttribute('aria-pressed', b.dataset.s === sn));
}

export function goLive() {
  const n = blacksburgNow();
  clock.live = true;
  clock.doy = n.doy;
  clock.tz = n.tz;
  clock.label = n.label;
  if (n.season !== season || !goLive.did) {
    goLive.did = 1;
    showSeason(n.season);
  } else {
    $('seasons')
      .querySelectorAll('button')
      .forEach(b => b.setAttribute('aria-pressed', b.dataset.s === n.season));
  }
  applyTime(n.mins);
}

setInterval(() => {
  headline();
  if (clock.live) {
    const n = blacksburgNow();
    if (n.mins !== clock.mins) {
      goLive();
    }
  }
}, 10000);

export function headline() {
  const n = blacksburgNow();
  $('stat').textContent = `${formatTime(n.mins)} in Blacksburg${weather.text ? ' · ' + weather.text : ''}`;
}

// Live weather from Open-Meteo
export function setWeather(mode) {
  weather.mode = mode;
  const L = weather.live;
  const pre = {
    clear: [0.16, 0, 0, 0, 0],
    cloudy: [0.78, 0, 0, 0, 0],
    rain: [0.95, 1, 0, 0.12, 0],
    snow: [0.95, 0, 1, 0.15, 1],
  };
  const v = mode === 'live' ? L || pre.clear : pre[mode];
  [weather.cloud, weather.rain, weather.snow, weather.fog, weather.ground] = v;
  $('weather')
    .querySelectorAll('button')
    .forEach(b => b.setAttribute('aria-pressed', b.dataset.w === mode));
  setSeason(season, weather.ground);
  rainMesh.visible = weather.rain > 0;
  snowMesh.visible = weather.snow > 0;
  applyTime(clock.mins);
}

export async function fetchWeather() {
  try {
    const r = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=37.2296&longitude=-80.4139&current=temperature_2m,weather_code,cloud_cover,snow_depth&temperature_unit=fahrenheit&timezone=America%2FNew_York',
    );
    if (!r.ok) {
      throw new Error(r.status);
    }
    const c = (await r.json()).current;
    const k = c.weather_code;
    const rain = (k >= 51 && k <= 67) || (k >= 80 && k <= 82) || k >= 95;
    const snow = (k >= 71 && k <= 77) || k === 85 || k === 86;
    const fog = k === 45 || k === 48;
    const name = snow
      ? 'snow'
      : k >= 95
        ? 'thunderstorm'
        : rain
          ? 'rain'
          : fog
            ? 'fog'
            : k >= 3
              ? 'overcast'
              : k === 2
                ? 'partly cloudy'
                : k === 1
                  ? 'mostly clear'
                  : 'clear';
    weather.live = [
      Math.min(0.95, 0.1 + c.cloud_cover / 118),
      rain ? 1 : 0,
      snow ? 1 : 0,
      fog ? 1 : rain || snow ? 0.1 : 0,
      snow || c.snow_depth > 0.02 ? 1 : 0,
    ];
    weather.text = `${Math.round(c.temperature_2m)}°F, ${name}`;
    headline();
    if (weather.mode === 'live') {
      setWeather('live');
    }
  } catch (e) {
    weather.text = '';
    headline();
    const b = $('weather').querySelector('[data-w=live]');
    b.disabled = !weather.live;
    b.title = 'Live weather could not be reached';
    if (weather.mode === 'live' && !weather.live) {
      setWeather('clear');
    }
  }
}

export const weatherUniforms = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uA: { value: 1 } };
const rainMesh = (() => {
  const n = MOBILE ? 1500 : 4000;
  const p = [];
  const e = [];
  const r = rng(70);
  for (let i = 0; i < n; i++) {
    const v = [r(), r(), r()];
    p.push(...v, ...v);
    e.push(0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1));
  const m = new THREE.LineSegments(
    g,
    new THREE.ShaderMaterial({
      uniforms: weatherUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        'attribute float e; uniform float uT; uniform vec3 uCam; void main(){ vec3 S = vec3(46.0,30.0,46.0); vec3 q = mod(position*S + vec3(uT*2.0,-uT*19.0,0.0) - uCam, S) - S*0.5 + uCam; q.y += e*0.55; q.x -= e*0.06; gl_Position = projectionMatrix*viewMatrix*vec4(q,1.0); }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.75,0.8,0.88,0.22); }',
    }),
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
})();
const snowMesh = (() => {
  const n = MOBILE ? 2000 : 6000;
  const p = [];
  const r = rng(71);
  for (let i = 0; i < n; i++) {
    p.push(r(), r(), r());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: weatherUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        'uniform float uT; uniform vec3 uCam; void main(){ vec3 S = vec3(52.0,30.0,52.0); vec3 q = mod(position*S + vec3(uT*0.7+sin(uT+position.z*40.0)*0.5,-uT*1.5,cos(uT*0.8+position.x*40.0)*0.5) - uCam, S) - S*0.5 + uCam; vec4 mv = viewMatrix*vec4(q,1.0); gl_PointSize = clamp(46.0/-mv.z, 1.2, 7.0); gl_Position = projectionMatrix*mv; }',
      fragmentShader:
        'void main(){ float d = length(gl_PointCoord-0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.96,0.97,1.0,0.8*(1.0-d*1.6)); }',
    }),
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
})();
