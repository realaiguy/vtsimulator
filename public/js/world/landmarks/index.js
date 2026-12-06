// Builds the landmarks
import * as THREE from 'three';
import { scene } from '../../core/renderer.js';
import { landmarkQueue } from '../buildings.js';
import { landmarkMeshes } from './shared.js';
import { buildBurruss } from './burruss.js';
import { buildCassell } from './cassell.js';
import { buildBridge } from './bridge.js';
import { buildChapel } from './chapel.js';

const BUILDERS = { burruss: buildBurruss, cassell: buildCassell, bridge: buildBridge, chapel: buildChapel };

for (const { type, b, id } of landmarkQueue) {
  BUILDERS[type]?.(b, id);
}
for (const [g, m] of landmarkMeshes) {
  const q = new THREE.Mesh(g, m);
  q.castShadow = !m.transparent;
  q.receiveShadow = true;
  scene.add(q);
}
