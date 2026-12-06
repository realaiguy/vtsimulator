// Sky, sun and fog
import * as THREE from 'three';
import { random } from '../core/math.js';
import { state } from '../core/state.js';
import { scene } from '../core/renderer.js';

export const skyUniforms = {
  uNight: { value: 0 },
  uCloud: { value: 0.25 },
  uSkyT: { value: 0 },
  uDay: { value: 1 },
  uGold: { value: 0 },
  uMoon: { value: new THREE.Vector3(0, 1, 0) },
};
export const skyColors = {
  uZen: { value: new THREE.Color() },
  uHor: { value: new THREE.Color() },
  uGlowC: { value: new THREE.Color() },
  uCl1: { value: new THREE.Color() },
  uCl2: { value: new THREE.Color() },
  uSun: { value: new THREE.Vector3(0, 1, 0) },
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(20000, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { ...skyUniforms, ...skyColors },
    vertexShader:
      'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uNight, uCloud, uSkyT, uDay; uniform vec3 uMoon, uSun, uZen, uHor, uGlowC, uCl1, uCl2;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i=0;i<4;i++){ s += a*vn(p); p = p*2.07 + 17.1; a *= 0.5; } return s; }
    void main(){ vec3 d = normalize(vD); float up = max(d.y, 0.0);
      vec3 c = mix(uHor, uZen, 1.0 - exp(-up * 3.4));
      float sd = max(dot(d, uSun), 0.0); c += uGlowC * (pow(sd, 6.0) * 0.22 + pow(sd, 40.0) * 0.35);
      c = mix(c, vec3(1.0, 0.97, 0.86), smoothstep(0.99915, 0.99935, sd) * uDay * (1.0 - uCloud * 0.8));
      float md = dot(d, normalize(uMoon)); c = mix(c, vec3(0.93, 0.94, 0.88), smoothstep(0.99940, 0.99955, md) * uNight); c += pow(max(md, 0.0), 60.0) * 0.07 * uNight;
      if (d.y > 0.01) { vec2 cp = d.xz / (d.y + 0.34) * 1.7 + vec2(uSkyT, uSkyT * 0.4);
        float n = fbm(cp), th = mix(0.66, 0.22, uCloud), m = smoothstep(th, th + 0.035, n) * smoothstep(0.015, 0.09, d.y);
        float n2 = fbm(cp + normalize(uSun.xz + vec2(1e-3)) * 0.11), lit = smoothstep(-0.015, 0.03, n - n2 + (th + 0.16 - n) * 0.25);
        vec3 cc = mix(uCl2, uCl1, lit); cc = mix(cc, uHor, (1.0 - smoothstep(0.0, 0.22, d.y)) * 0.6); c = mix(c, cc, m * 0.96); }
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
  }),
);

sky.frustumCulled = false;
sky.renderOrder = -10;
scene.add(sky);

export const sun = new THREE.DirectionalLight(0xffffff, 3);

sun.castShadow = true;
sun.shadow.mapSize.set(state.shadowSize, state.shadowSize);
sun.shadow.bias = -0.00015;
sun.shadow.normalBias = 0.35;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 6000;
scene.add(sun, sun.target);

export const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x4d5a3a, 0.35);

scene.add(hemi);
scene.fog = new THREE.FogExp2(0xb9cde0, 0.00016);

export let stars;

{
  const g = new THREE.BufferGeometry();
  const p = [];
  for (let i = 0; i < 2500; i++) {
    const u = random() * 2 - 1;
    const t = random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    if (u < 0.05) {
      continue;
    }
    p.push(s * Math.cos(t) * 15000, u * 15000, s * Math.sin(t) * 15000);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  stars = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 1.4,
      sizeAttenuation: false,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    }),
  );
  scene.add(stars);
}
