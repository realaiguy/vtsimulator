// Values shared and changed across modules
import { store } from './dom.js';

export const state = {
  highQuality: false,
  pendingDraws: 3,
  shadowDirty: true,
  shadowSize: 2048,
  townMode: 'near',
  tuftAt: null,
  treeAt: null,
  nightAmount: 0,
  cameraMove: null,
  drag: null,
  camSnap: true,
  lastLook: 0,
  audioContext: null,
  muted: store.get('muted', false),
  tour: null,
  life: true,
};
