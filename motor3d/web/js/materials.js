// Materiales PBR de plastilina / juguete premium + ojos húmedos con pupila dinámica.
import * as THREE from 'three';
import { clayMaps } from './textures.js';

let MAPS = null;
export function maps() { if (!MAPS) MAPS = [clayMaps(11), clayMaps(29)]; return MAPS; }

export function clay(color, opts = {}) {
  const m = maps()[opts.mapSet || 0];
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color), roughness: opts.roughness ?? 0.45, metalness: 0,
    clearcoat: opts.clearcoat ?? 0.2, clearcoatRoughness: 0.55,
    sheen: opts.sheen ?? 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.45),
    bumpMap: m.bump, bumpScale: opts.bump ?? 1.4, roughnessMap: m.rough,
    map: opts.map || null, emissive: new THREE.Color(opts.emissive || '#000000'), emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide,
  });
  if (opts.bend) addBend(mat);
  return mat;
}
// Deformación paramétrica en vértice: y += bend * (1 - (x/halfLen)^2)  (cejas que se arquean, boca que sonríe)
export function addBend(mat, halfLen = 0.16) {
  mat.userData.uBend = { value: 0 }; mat.userData.uHalf = { value: halfLen };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uBend = mat.userData.uBend; sh.uniforms.uHalf = mat.userData.uHalf;
    sh.vertexShader = 'uniform float uBend; uniform float uHalf;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n float bx = clamp(position.x / uHalf, -1.0, 1.0); transformed.y += uBend * (1.0 - bx*bx) - uBend*0.5;');
  };
  mat.customProgramCacheKey = () => 'bend';
  return mat;
}
// Ojo: esclerótica húmeda + iris estriado + pupila dilatable (uniform) en espacio objeto.
export function eyeMaterial(irisColor = '#3d7bd6') {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#fbfbf6', roughness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.02, metalness: 0, sheen: 0, specularIntensity: 1 });
  mat.userData.uPupil = { value: 0.2 }; mat.userData.uIris = { value: new THREE.Color(irisColor) };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPupil = mat.userData.uPupil; sh.uniforms.uIris = mat.userData.uIris;
    sh.vertexShader = 'varying vec3 vObjN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObjN = normal;');
    sh.fragmentShader = 'varying vec3 vObjN; uniform float uPupil; uniform vec3 uIris;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 en = normalize(vObjN); float ang = acos(clamp(en.z, -1.0, 1.0)); float az = atan(en.y, en.x);
      float irisR = 0.47;
      vec3 sclera = mix(vec3(0.99,0.98,0.95), vec3(0.96,0.80,0.78), smoothstep(1.1, 1.6, ang));
      vec3 iris = mix(uIris * 0.45, uIris * 1.35, smoothstep(uPupil, irisR, ang));
      iris *= 0.82 + 0.18 * sin(az * 22.0 + ang * 30.0);
      iris = mix(iris, uIris * 0.25, smoothstep(irisR - 0.07, irisR, ang));
      vec3 c = mix(iris, sclera, smoothstep(irisR - 0.012, irisR + 0.012, ang));
      c = mix(vec3(0.01), c, smoothstep(uPupil - 0.015, uPupil + 0.015, ang));
      diffuseColor.rgb = c;`);
  };
  mat.customProgramCacheKey = () => 'eye';
  return mat;
}
export function glossy(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: opts.roughness ?? 0.15, clearcoat: 1, clearcoatRoughness: 0.05, metalness: opts.metalness ?? 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, emissive: opts.emissive || '#000', emissiveIntensity: opts.emissiveIntensity ?? 1 });
}
export function emissive(color, intensity = 2, opts = {}) {
  return new THREE.MeshStandardMaterial({ color: '#000', emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 1, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, toneMapped: opts.toneMapped ?? true });
}
