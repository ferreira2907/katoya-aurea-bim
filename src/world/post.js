// Pós-processamento leve e cinematográfico: bloom nas luzes quentes,
// vinheta, granulação estática e um toque de cor. Só nos níveis medium/high.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Finish = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.32 }, uGrain: { value: 0.035 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uVig; uniform float uGrain; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5; float v = smoothstep(0.85, 0.2, dot(d, d) * 2.2);
      c.rgb *= mix(1.0 - uVig, 1.0, v);
      c.rgb *= vec3(1.03, 1.0, 0.96);                 // leve calor (luz de fim de tarde)
      c.rgb += (h(gl_FragCoord.xy) - 0.5) * uGrain * max(c.r, 0.15);
      gl_FragColor = c;
    }`,
};

export function makePost(renderer, scene, camera, quality) {
  if (quality === 'low') return null;
  const size = renderer.getSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: quality === 'medium' ? 2 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.38, 0.55, 0.96);
  composer.addPass(bloom);
  composer.addPass(new ShaderPass(Finish));
  composer.addPass(new OutputPass());
  return {
    composer, bloom,
    resize(w, h, ratio) { composer.setPixelRatio(ratio); composer.setSize(w, h); bloom.resolution.set(w * ratio / 2, h * ratio / 2); },
    render() { composer.render(); },
  };
}
