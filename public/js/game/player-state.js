// Player and bike state

export const walk = { on: false, x: 0, z: 0, yaw: 0, pitch: 0, keys: {}, joy: [0, 0], vy: 0 };

Object.assign(walk, { y: null, vy: 0, face: 0, air: false, glide: false, third: true, sp: 0, ph: 0 });

export const ride = { on: false, x: null, z: 0, face: 0 };
export const walkActive = () => walk.on;
