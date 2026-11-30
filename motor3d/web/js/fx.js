// Efectos: explosión volumétrica (metaballs MarchingCubes), humo de plastilina, anillo de Mach,
// llamas de reentrada, escombros, líneas de velocidad, chispas. Todo determinista (PRNG con semilla).
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { mulberry32, clamp, lerp } from './core.js';
import { clay } from './materials.js';

const additive = (uniforms, vs, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

// Bola de fuego + nube de humo con metaballs animadas (blanco → naranja → humo)
export class Explosion {
  constructor(seed = 1, size = 3) {
    this.group = new THREE.Group(); this.size = size; this.rng = mulberry32(seed);
    this.fireMat = new THREE.MeshBasicMaterial({ vertexColors: true }); this.fireMat.color.setScalar(1.5);
    this.fire = new MarchingCubes(30, this.fireMat, false, true, 40000); this.fire.scale.setScalar(size); this.group.add(this.fire);
    this.smokeMat = clay('#9a9490', { roughness: 0.9, sheen: 0.8, clearcoat: 0 }); this.smokeMat.vertexColors = true;
    this.smoke = new MarchingCubes(28, this.smokeMat, false, true, 40000); this.smoke.scale.setScalar(size * 1.15); this.smoke.castShadow = true; this.group.add(this.smoke);
    this.balls = Array.from({ length: 14 }, (_, i) => ({ dir: new THREE.Vector3(this.rng() - 0.5, this.rng() * 0.8 - 0.15, this.rng() - 0.5).normalize(), sp: 0.25 + this.rng() * 0.3, ph: this.rng() * 6 }));
    this.light = new THREE.PointLight('#ff9a40', 0, 30, 1.5); this.group.add(this.light);
    this.t = -1; this.group.visible = false; this.dirBias = new THREE.Vector3(0, 0, 0);
  }
  trigger(dirBias = new THREE.Vector3()) { this.t = 0; this.group.visible = true; this.dirBias.copy(dirBias); }
  step(dt) {
    if (this.t < 0) return; this.t += dt; const t = this.t;
    const fireLife = 0.9, k = clamp(t / fireLife);
    this.fire.reset(); this.smoke.reset();
    const cWhite = new THREE.Color('#fff6d8'), cOr = new THREE.Color('#ff7a1a'), cRed = new THREE.Color('#c2301a');
    if (k < 1) for (const b of this.balls) {
      const r = 0.06 + Math.pow(t, 0.45) * b.sp * 0.55; const p = b.dir.clone().multiplyScalar(r).add(this.dirBias.clone().multiplyScalar(Math.pow(t, 0.6) * 0.25));
      const col = k < 0.25 ? cWhite.clone().lerp(cOr, k * 4) : cOr.clone().lerp(cRed, (k - 0.25) / 0.75);
      this.fire.addBall(0.5 + p.x, 0.45 + p.y, 0.5 + p.z, (0.5 + 0.3 * Math.sin(b.ph + t * 9)) * (1 - k) * 0.9, 12, col);
    }
    for (const b of this.balls) {
      const r = 0.05 + Math.pow(t, 0.35) * b.sp * 0.62; const p = b.dir.clone().multiplyScalar(r).add(this.dirBias.clone().multiplyScalar(Math.pow(t, 0.6) * 0.3));
      const g = clamp(t / 0.35) * clamp(1 - (t - 1.6) / 1.6);
      const col = new THREE.Color('#5b5552').lerp(new THREE.Color('#d8d2cc'), clamp(t / 1.2)).multiplyScalar(0.55);
      if (g > 0.01) this.smoke.addBall(0.5 + p.x, 0.42 + p.y + t * 0.05, 0.5 + p.z, 0.38 * g, 12, col);
    }
    this.fire.update(); this.smoke.update();
    this.fire.visible = k < 1;
    this.light.intensity = 60 * Math.max(0, 1 - k) * (k < 0.1 ? k * 10 : 1);
    if (t > 3.3) { this.group.visible = false; this.t = -1; }
  }
}
// Sistema de "bolitas" de plastilina (humo, polvo, nubes de impacto) con InstancedMesh
export class Puffs {
  constructor(max = 200, color = '#d9d2c8', seed = 3) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), clay(color, { roughness: 0.8, clearcoat: 0, sheen: 0.9 }), max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
    this.p = []; this.max = max; this.rng = mulberry32(seed); this.dummy = new THREE.Object3D(); this.mesh.count = 0;
  }
  emit(pos, vel, size, life, spread = 0.3) { if (this.p.length >= this.max) this.p.shift(); const r = this.rng;
    this.p.push({ pos: pos.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(spread)), vel: vel.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(spread * 2)), size: size * (0.6 + r() * 0.8), life, age: 0, rot: r() * 6 }); }
  step(dt, drag = 1.8, grav = 0) {
    for (let i = this.p.length - 1; i >= 0; i--) { const q = this.p[i]; q.age += dt; if (q.age > q.life) { this.p.splice(i, 1); continue; }
      q.vel.multiplyScalar(Math.exp(-drag * dt)); q.vel.y += grav * dt; q.pos.addScaledVector(q.vel, dt); }
    this.p.forEach((q, i) => { const k = q.age / q.life; const s = q.size * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - Math.pow(k, 3)) * (1 + k * 0.8);
      this.dummy.position.copy(q.pos); this.dummy.rotation.set(q.rot, q.rot * 0.7, 0); this.dummy.scale.setScalar(Math.max(0.0001, s)); this.dummy.updateMatrix(); this.mesh.setMatrixAt(i, this.dummy.matrix); });
    this.mesh.count = this.p.length; this.mesh.instanceMatrix.needsUpdate = true;
  }
  clear() { this.p = []; this.mesh.count = 0; }
}
// Escombros (trozos de techo/yeso) con gravedad y rotación
export class Debris {
  constructor(max = 60, color = '#efe6d6', seed = 4) {
    this.mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), clay(color, { roughness: 0.9 }), max); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
    this.p = []; this.rng = mulberry32(seed); this.dummy = new THREE.Object3D(); this.mesh.count = 0; this.max = max;
  }
  burst(pos, n, speed, size, dirY = 1) { const r = this.rng; for (let i = 0; i < n && this.p.length < this.max; i++) this.p.push({ pos: pos.clone().add(new THREE.Vector3((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8)), vel: new THREE.Vector3((r() - 0.5) * speed, dirY * r() * speed, (r() - 0.5) * speed), s: size * (0.4 + r()), rot: new THREE.Vector3(r() * 6, r() * 6, r() * 6), w: new THREE.Vector3(r() * 9, r() * 9, r() * 9), age: 0 }); }
  step(dt, grav = -9.8, floor = 0) {
    this.p.forEach((q, i) => { q.age += dt; q.vel.y += grav * dt; q.pos.addScaledVector(q.vel, dt); if (q.pos.y < floor + q.s) { q.pos.y = floor + q.s; q.vel.multiplyScalar(0.3); q.vel.y = Math.abs(q.vel.y) * 0.3; }
      q.rot.addScaledVector(q.w, dt); this.dummy.position.copy(q.pos); this.dummy.rotation.set(q.rot.x, q.rot.y, q.rot.z); this.dummy.scale.set(q.s, q.s * 0.5, q.s * 0.8); this.dummy.updateMatrix(); this.mesh.setMatrixAt(i, this.dummy.matrix); });
    this.mesh.count = this.p.length; this.mesh.instanceMatrix.needsUpdate = true;
  }
  clear() { this.p = []; this.mesh.count = 0; }
}
// Anillo de Mach + cono de vapor (singularidad de Prandtl-Glauert)
export class MachRing {
  constructor() {
    this.group = new THREE.Group();
    const vs = 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }';
    this.ringMat = additive({ uA: { value: 0 } }, vs, 'uniform float uA; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(vN,vV)), 1.5); gl_FragColor = vec4(vec3(0.85,0.93,1.0)*(0.4+f*1.8)*uA, 1.0); }');
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 16, 64), this.ringMat); this.ring.rotation.x = Math.PI / 2; this.group.add(this.ring);
    this.coneMat = additive({ uA: { value: 0 }, uT: { value: 0 } }, vs, 'uniform float uA; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} void main(){ float f = pow(1.0-abs(dot(vN,vV)), 2.0); float n = h(floor(vUv*vec2(40.0,8.0)+vec2(0.0,uT*20.0))); float a = (0.25+f)*(1.0-vUv.y)*uA*(0.7+0.3*n); gl_FragColor = vec4(vec3(0.92,0.96,1.0)*a, 1.0); }');
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.6, 48, 1, true), this.coneMat); this.cone.position.y = -0.4; this.group.add(this.cone);
    this.t = -1; this.group.visible = false;
  }
  trigger() { this.t = 0; this.group.visible = true; }
  step(dt) { if (this.t < 0) return; this.t += dt; const t = this.t;
    const s = 1 + t * 6; this.ring.scale.setScalar(s); this.ringMat.uniforms.uA.value = Math.max(0, 1 - t / 0.9) * 1.6;
    this.cone.scale.set(1 + t * 0.4, 1, 1 + t * 0.4); this.coneMat.uniforms.uA.value = Math.max(0, 1 - t / 1.4) * 1.1; this.coneMat.uniforms.uT.value = t;
    if (t > 1.5) { this.group.visible = false; this.t = -1; } }
}
// Llamas (propulsión / reentrada): cono aditivo con ruido animado + glow
export class Flame {
  constructor(color1 = '#fff2a0', color2 = '#ff5a14', len = 2.2, rad = 0.6) {
    this.mat = additive({ uT: { value: 0 }, uA: { value: 1 }, c1: { value: new THREE.Color(color1) }, c2: { value: new THREE.Color(color2) } },
      'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      `uniform float uT, uA; uniform vec3 c1, c2; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
       float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
       float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
       void main(){ float y = 1.0 - vUv.y; float fr = abs(dot(vN, vV));
         float nn = n(vec2(vUv.x*10.0, y*6.0 - uT*14.0))*0.6 + n(vec2(vUv.x*22.0, y*12.0 - uT*25.0))*0.4;
         float a = smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.25, 1.0, y + nn*0.4)) * (0.35 + fr) * uA;
         vec3 col = mix(c2, c1, smoothstep(0.3, 1.0, fr) * (1.0 - y));
         gl_FragColor = vec4(col * a * 2.2, 1.0); }`);
    this.mesh = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 40, 8, true).translate(0, -len / 2, 0), this.mat);
    // por defecto: tobera en el origen y la llama se extiende hacia -Y
    this.inner = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.55, len * 0.6, 32, 4, true).translate(0, -len * 0.3, 0), this.mat); this.mesh.add(this.inner);
    this.light = new THREE.PointLight(color2, 0, 12, 1.6); this.mesh.add(this.light);
  }
  step(dt, intensity = 1) { this.mat.uniforms.uT.value += dt; this.mat.uniforms.uA.value = intensity; this.light.intensity = 25 * intensity; this.mesh.visible = intensity > 0.01; }
}
// Líneas de velocidad (streaks) alrededor de la cámara
export class SpeedLines {
  constructor(n = 70, seed = 9) {
    this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), n);
    this.mesh.frustumCulled = false; this.r = mulberry32(seed); this.l = Array.from({ length: n }, () => ({ a: this.r() * 6.28, d: 0.9 + this.r() * 3, y: (this.r() - 0.5) * 20, len: 2 + this.r() * 4, sp: 30 + this.r() * 40 }));
    this.dummy = new THREE.Object3D(); this.mesh.visible = false;
  }
  step(dt, center, speedMul = 1, dirY = -1) {
    this.l.forEach((q, i) => { q.y += dirY * q.sp * speedMul * dt; if (q.y < -10) q.y += 20; if (q.y > 10) q.y -= 20;
      this.dummy.position.set(center.x + Math.cos(q.a) * q.d, center.y + q.y, center.z + Math.sin(q.a) * q.d); this.dummy.scale.set(1, q.len * speedMul, 1); this.dummy.rotation.set(0, 0, 0); this.dummy.updateMatrix(); this.mesh.setMatrixAt(i, this.dummy.matrix); });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export class Sparks {
  constructor(n = 80, seed = 21, color = '#ffb347') {
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color, toneMapped: false }), n); this.mesh.frustumCulled = false;
    this.p = []; this.n = n; this.r = mulberry32(seed); this.dummy = new THREE.Object3D(); this.mesh.count = 0; this.acc = 0;
  }
  step(dt, origin, rate, vel) {
    this.acc += rate * dt; const r = this.r;
    while (this.acc >= 1 && this.p.length < this.n) { this.acc -= 1; this.p.push({ pos: origin.clone().add(new THREE.Vector3((r() - 0.5) * 1.2, (r() - 0.5) * 0.4, (r() - 0.5) * 1.2)), vel: vel.clone().add(new THREE.Vector3((r() - 0.5) * 3, (r() - 0.5) * 3, (r() - 0.5) * 3)), age: 0, life: 0.3 + r() * 0.5 }); }
    if (this.acc > 5) this.acc = 0;
    for (let i = this.p.length - 1; i >= 0; i--) { const q = this.p[i]; q.age += dt; if (q.age > q.life) this.p.splice(i, 1); else q.pos.addScaledVector(q.vel, dt); }
    this.p.forEach((q, i) => { this.dummy.position.copy(q.pos); this.dummy.scale.setScalar(0.035 * (1 - q.age / q.life)); this.dummy.updateMatrix(); this.mesh.setMatrixAt(i, this.dummy.matrix); });
    this.mesh.count = this.p.length; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
