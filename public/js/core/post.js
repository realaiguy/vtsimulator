// Post-processing and render resolution
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MOBILE } from './dom.js';
import { state } from './state.js';
import { camera, renderer, requestDraw, scene } from './renderer.js';
import { sun } from '../world/sky.js';

export const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(innerWidth, innerHeight, {
    type: THREE.HalfFloatType,
    samples: MOBILE ? 0 : 4,
  }),
);

composer.addPass(new RenderPass(scene, camera));

let aoPass = null;
export const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.0, 0.45, 0.82);

composer.addPass(bloom);
composer.addPass(new OutputPass());

let pixelCap = 1.5;
export let pixelRatio = 1;

export function setPixelRatio(p) {
  pixelRatio = p;
  renderer.setPixelRatio(p);
  composer.setPixelRatio(p);
  resize();
  requestDraw();
}

export async function setQuality(high) {
  state.highQuality = high;
  const nsm = high ? 4096 : 2048;
  if (nsm !== state.shadowSize) {
    state.shadowSize = nsm;
    sun.shadow.mapSize.set(state.shadowSize, state.shadowSize);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  bloom.enabled = state.highQuality && state.nightAmount > 0.05;
  state.shadowDirty = true;
  requestDraw();
  if (high && !aoPass) {
    try {
      const { GTAOPass } = await import('three/addons/postprocessing/GTAOPass.js');
      aoPass = new GTAOPass(scene, camera, innerWidth, innerHeight);
      aoPass.updateGtaoMaterial({ radius: 3, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 16 });
      aoPass.blendIntensity = 0.85;
      composer.insertPass(aoPass, 1);
      resize();
    } catch (e) {
      console.warn('AO unavailable', e);
    }
  }
  if (aoPass) {
    aoPass.enabled = high;
  }
  pixelCap = high ? 2 : MOBILE ? 1.25 : 1.5;
  setPixelRatio(Math.min(devicePixelRatio, pixelCap));
  state.treeAt = null;
}

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

addEventListener('resize', resize);
resize();
