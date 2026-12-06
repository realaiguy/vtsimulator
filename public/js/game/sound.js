// Sound effects
import { state } from '../core/state.js';

export function playSound(kind) {
  if (!state.audioContext || state.muted) {
    return;
  }
  const t = state.audioContext.currentTime;
  const tone = (f, t0, d, g, type = 'sine') => {
    const o = state.audioContext.createOscillator();
    const a = state.audioContext.createGain();
    o.type = type;
    o.frequency.value = f;
    a.gain.setValueAtTime(0, t + t0);
    a.gain.linearRampToValueAtTime(g, t + t0 + 0.012);
    a.gain.exponentialRampToValueAtTime(0.0001, t + t0 + d);
    o.connect(a).connect(state.audioContext.destination);
    o.start(t + t0);
    o.stop(t + t0 + d + 0.02);
  };
  if (kind === 'step') {
    tone(90 + Math.random() * 40, 0, 0.07, 0.035, 'triangle');
  }
  if (kind === 'jump') {
    tone(320, 0, 0.12, 0.05, 'triangle');
  }
  if (kind === 'land') {
    tone(70, 0, 0.14, 0.12, 'triangle');
  }
  if (kind === 'stamp') {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, 0.07));
  }
  if (kind === 'gate') {
    tone(660, 0, 0.18, 0.07);
    tone(880, 0.07, 0.25, 0.07);
  }
}
