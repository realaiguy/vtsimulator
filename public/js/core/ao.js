// Soft contact shadows for high quality mode
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

const CUTOUT_LAYER = 30;
const normalMats = new Map();

// Draws surface normals, turned towards the camera, while keeping the material's cut-out shape
function normalMaterial(source) {
  let m = normalMats.get(source);
  if (!m) {
    m = source.clone();
    m.fog = false;
    m.onBeforeCompile = (shader, renderer) => {
      source.onBeforeCompile(shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        'vec3 n = normalize(vNormal); n.z = abs(n.z); gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);',
      );
    };
    m.customProgramCacheKey = () => 'ao' + source.customProgramCacheKey();
    normalMats.set(source, m);
  }
  m.map = source.map;
  m.alphaTest = source.alphaTest;
  return m;
}

// The stock pass treats every mesh as solid, which shades the empty corners of leaves and grass
export class AOPass extends GTAOPass {
  hidden = [];
  cutouts = [];

  overrideVisibility() {
    this.scene.traverseVisible(o => {
      const m = o.material;
      if (!m) {
        return;
      }
      if (o.isPoints || o.isLine || m.transparent || m.depthWrite === false) {
        this.hidden.push(o);
      } else if (m.alphaTest > 0) {
        this.cutouts.push({ mesh: o, material: m });
        this.hidden.push(o);
      }
    });
    for (const o of this.hidden) {
      o.visible = false;
    }
  }

  restoreVisibility() {
    for (const o of this.hidden) {
      o.visible = true;
    }
    this.hidden.length = this.cutouts.length = 0;
  }

  renderOverride(renderer, ...rest) {
    super.renderOverride(renderer, ...rest);
    for (const { mesh, material } of this.cutouts) {
      mesh.visible = true;
      mesh.layers.enable(CUTOUT_LAYER);
      mesh.material = normalMaterial(material);
    }
    const { mask } = this.camera.layers;
    const { autoClear } = renderer;
    this.camera.layers.set(CUTOUT_LAYER);
    renderer.autoClear = false;
    renderer.render(this.scene, this.camera);
    renderer.autoClear = autoClear;
    this.camera.layers.mask = mask;
    for (const { mesh, material } of this.cutouts) {
      mesh.material = material;
    }
  }
}
