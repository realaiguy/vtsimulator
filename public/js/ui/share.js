// Share link and photo
import { $, toast } from '../core/dom.js';
import { state } from '../core/state.js';
import { camera, canvas, renderer, scene } from '../core/renderer.js';
import { season } from '../world/trees.js';
import { composer } from '../core/post.js';
import { clock, weather } from '../world/environment.js';
import { walk } from '../game/player-state.js';
import { controls } from '../game/camera.js';

function stateHash() {
  const f = v => Math.round(v * 10) / 10;
  const c = walk.on
    ? ['w', f(walk.x), f(walk.z), walk.yaw.toFixed(2), walk.pitch.toFixed(2)]
    : ['f', ...camera.position.toArray().map(f), ...controls.target.toArray().map(f)];
  return (
    '#v=' +
    c.join(',') +
    (clock.live ? '' : `&t=${Math.round(clock.mins)}&s=${season}`) +
    (weather.mode === 'live' ? '' : `&w=${weather.mode}`)
  );
}

$('share').onclick = async () => {
  const u = location.href.split('#')[0] + stateHash();
  try {
    await navigator.clipboard.writeText(u);
    toast('Link copied');
  } catch (e) {
    history.replaceState(null, '', u);
    toast('Link is in the address bar');
  }
};
$('photo').onclick = () => {
  state.shadowDirty = true;
  if (state.highQuality) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
  canvas.toBlob(b => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'virginia-tech-3d.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Photo saved');
  });
};
