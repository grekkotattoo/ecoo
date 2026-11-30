// Post-procesado de estudio: RenderPass → DOF por profundidad → UnrealBloom → OutputPass (ACES + sRGB)
// → pase final custom (aberración cromática dinámica, viñeta, gradación vibrante, ojo de pez, grano).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const DOFShader = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uFocus: { value: 4 }, uRange: { value: 3 }, uMaxBlur: { value: 6 }, uRes: { value: new THREE.Vector2(1080, 1920) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `#include <packing>
    uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform float uNear, uFar, uFocus, uRange, uMaxBlur; uniform vec2 uRes; varying vec2 vUv;
    float dist(vec2 uv){ float d = texture2D(tDepth, uv).x; return -perspectiveDepthToViewZ(d, uNear, uFar); }
    float coc(float z){ return smoothstep(uFocus, uFocus + uRange, z) * uMaxBlur + (1.0 - smoothstep(uFocus*0.35, uFocus*0.7, z)) * uMaxBlur * 0.5; }
    void main(){
      float c0 = coc(dist(vUv)); vec4 col = texture2D(tDiffuse, vUv);
      if (c0 < 0.4) { gl_FragColor = col; return; }
      vec4 acc = col; float wsum = 1.0;
      const int N = 16; float ga = 2.39996;
      for (int i = 0; i < N; i++) { float fi = float(i) + 0.5; float r = sqrt(fi / float(N)) * c0; float a = fi * ga;
        vec2 o = vec2(cos(a), sin(a)) * r / uRes; float cs = coc(dist(vUv + o)); float w = clamp(cs / max(c0, 0.001), 0.0, 1.0);
        acc += texture2D(tDiffuse, vUv + o) * w; wsum += w; }
      gl_FragColor = acc / wsum; }`,
};
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uCA: { value: 0.0015 }, uVig: { value: 0.32 }, uBarrel: { value: 0 }, uSat: { value: 1.18 }, uContrast: { value: 1.06 }, uTime: { value: 0 }, uFlash: { value: 0 }, uWarm: { value: 0.03 }, uGrain: { value: 0.025 }, uFlashColor: { value: new THREE.Color(1, 0.95, 0.85) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uCA, uVig, uBarrel, uSat, uContrast, uTime, uFlash, uWarm, uGrain; uniform vec3 uFlashColor; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 17.0) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5; c.x *= 0.5625; float r2 = dot(c, c);
      vec2 uv = 0.5 + (vUv - 0.5) * (1.0 + uBarrel * r2 * 2.2) / (1.0 + uBarrel * 0.3);
      vec2 dir = (uv - 0.5); float ca = uCA * (0.3 + r2 * 6.0);
      vec3 col; col.r = texture2D(tDiffuse, uv + dir * ca).r; col.g = texture2D(tDiffuse, uv).g; col.b = texture2D(tDiffuse, uv - dir * ca).b;
      float l = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(l), col, uSat);
      col = (col - 0.5) * uContrast + 0.5; col += vec3(uWarm, uWarm * 0.4, -uWarm * 0.5);
      float v = smoothstep(0.85, 0.2, length((vUv - 0.5) * vec2(1.0, 0.75))); col *= mix(1.0 - uVig, 1.0, v);
      col = mix(col, uFlashColor, uFlash);
      col += (h(vUv * 1000.0) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0); }`,
};
export function createPost(renderer, W, H) {
  const depthTex = new THREE.DepthTexture(W, H); depthTex.type = THREE.UnsignedIntType;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: depthTex });
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(W, H);
  const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const dof = new ShaderPass(DOFShader); dof.uniforms.uRes.value.set(W, H);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.32, 0.45, 0.88);
  const output = new OutputPass();
  const fin = new ShaderPass(FinalShader);
  composer.addPass(renderPass); composer.addPass(dof); composer.addPass(bloom); composer.addPass(output); composer.addPass(fin);
  return {
    composer, renderPass, dof, bloom, fin,
    render(scene, camera) {
      renderPass.scene = scene; renderPass.camera = camera;
      dof.uniforms.tDepth.value = composer.readBuffer.depthTexture;
      dof.uniforms.uNear.value = camera.near; dof.uniforms.uFar.value = camera.far;
      composer.render();
    },
  };
}
