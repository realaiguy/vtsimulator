// Renderer, scene and camera
import * as THREE from 'three';
import { $ } from './dom.js';
import { state } from './state.js';

export const canvas = $('c');
export const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  logarithmicDepthBuffer: false,
});

renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

export const requestDraw = () => {
  state.pendingDraws = 2;
};
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 40000);
export const maxAniso = renderer.capabilities.getMaxAnisotropy();
export const MAX_TEXTURE = renderer.capabilities.maxTextureSize;
export const asColor = t => {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  return t;
};
export const repeat = t => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
