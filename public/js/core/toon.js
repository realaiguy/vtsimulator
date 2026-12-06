// Two-tone cartoon lighting
import * as THREE from 'three';

{
  const C = THREE.ShaderChunk;
  const k = 'lights_lambert_pars_fragment';
  const was = C[k];
  C[k] = C[k].replace(
    'saturate( dot( geometryNormal, directLight.direction ) )',
    'smoothstep( -0.02, 0.10, dot( geometryNormal, directLight.direction ) ) * mix( 0.88, 1.0, saturate( dot( geometryNormal, directLight.direction ) ) )',
  );
  if (C[k] === was) {
    console.warn('cartoon ramp not applied');
  }
  C.colorspace_fragment =
    'gl_FragColor.rgb = max( mix( vec3( dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), gl_FragColor.rgb, 1.16 ), 0.0 );\n' +
    C.colorspace_fragment;
}

export class Toon extends THREE.MeshLambertMaterial {}
