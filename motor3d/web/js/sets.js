// Escenarios (cada uno es una THREE.Scene con su iluminación de estudio)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clay, glossy, emissive } from './materials.js';
import * as TX from './textures.js';
import { mulberry32 } from './core.js';
import { Puffs, Debris, Explosion, MachRing, Flame, SpeedLines, Sparks } from './fx.js';

const shadow = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };
function keyLight(scene, color, intensity, pos, target, size = 4) {
  const l = new THREE.DirectionalLight(color, intensity); l.position.set(...pos); l.target.position.set(...target); l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048); const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = 40; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025;
  scene.add(l, l.target); return l;
}
function gradientSky(top, bottom, radius = 600, extra = '') {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { cTop: { value: new THREE.Color(top) }, cBot: { value: new THREE.Color(bottom) }, uDark: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 cTop, cBot; uniform float uDark; varying vec3 vP; void main(){ float k = smoothstep(-0.3, 0.8, vP.y); vec3 c = mix(cBot, cTop, k); c = mix(c, vec3(0.01,0.015,0.05), uDark*smoothstep(-0.5,0.9,vP.y)); gl_FragColor = vec4(c, 1.0); }' });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), m);
}
export function cloudGeometry(seed, n = 8) {
  const r = mulberry32(seed), parts = [];
  for (let i = 0; i < n; i++) { const g = new THREE.IcosahedronGeometry(0.7 + r() * 0.9, 3); g.scale(1, 0.75, 1); g.translate((r() - 0.5) * 3.2, (r() - 0.3) * 0.9, (r() - 0.5) * 1.6); parts.push(g); }
  return mergeGeometries(parts);
}
export function mugModel() {
  const g = new THREE.Group(), m = clay('#f5f1e8', { clearcoat: 0.7 });
  const body = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.18, 32, 1, true), m)); g.add(body);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32).rotateX(Math.PI / 2), m); bottom.position.y = -0.09; g.add(bottom);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.083, 0.035, 32, 1, true), clay('#d83a2e')); stripe.position.y = 0.03; g.add(stripe);
  const handle = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 12, 24), m)); handle.position.x = 0.095; g.add(handle);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.08, 32).rotateX(-Math.PI / 2), glossy('#3b1f0e', { roughness: 0.1 })); coffee.position.y = 0.07; g.add(coffee);
  g.userData.coffee = coffee; return g;
}

export class RoomSet {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.45; s.background = new THREE.Color('#1c120c');
    s.add(new THREE.HemisphereLight('#ffe9d0', '#40261a', 0.35));
    this.key = keyLight(s, '#fff1dc', 2.1, [-2.8, 5.2, 4.2], [0, 1, -1.3], 3.5);
    const rim = new THREE.DirectionalLight('#ffd6a0', 1.6); rim.position.set(1.8, 4, -6); s.add(rim);
    const fill = new THREE.DirectionalLight('#b9d4ff', 0.5); fill.position.set(4, 2, 3); s.add(fill);
    // suelo, alfombra, paredes, techo
    const floor = shadow(new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: TX.woodFloor(), roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3, bumpMap: TX.clayMaps(3).bump, bumpScale: 0.6 })), false, true); s.add(floor);
    const rug = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.03, 64), clay('#c8553d', { map: TX.stripes('#ffffff', '#f3d9b0', 9) })), false, true); rug.position.set(0, 0.015, -0.5); rug.scale.z = 0.6; s.add(rug);
    const wallMat = new THREE.MeshPhysicalMaterial({ map: TX.wallpaper(), roughness: 0.8, sheen: 0.3, bumpMap: TX.clayMaps(8).bump, bumpScale: 0.8 });
    const back = shadow(new THREE.Mesh(new THREE.PlaneGeometry(12, 6), wallMat), false, true); back.position.set(0, 3, -2.3); s.add(back);
    for (const x of [-2.7, 2.7]) { const w = shadow(new THREE.Mesh(new THREE.PlaneGeometry(8, 6), clay('#c98f58', { roughness: 0.8 })), false, true); w.position.set(x, 3, 1); w.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; s.add(w); }
    const base = shadow(new THREE.Mesh(new RoundedBoxGeometry(12, 0.18, 0.06, 2, 0.02), clay('#f4ece0'))); base.position.set(0, 0.09, -2.27); s.add(base);
    // techo con máscara alfa (el agujero con silueta se dibuja en tiempo de ejecución)
    this.ceilCanvas = document.createElement('canvas'); this.ceilCanvas.width = this.ceilCanvas.height = 1024; this.resetCeiling();
    this.ceilTex = new THREE.CanvasTexture(this.ceilCanvas);
    this.ceiling = shadow(new THREE.Mesh(new THREE.BoxGeometry(12, 0.25, 12), new THREE.MeshPhysicalMaterial({ color: '#f1e8da', roughness: 0.9, alphaMap: this.ceilTex, alphaTest: 0.5, bumpMap: TX.clayMaps(12).bump, bumpScale: 1.2 })), false, true);
    this.ceiling.position.set(0, 4.12, 0); s.add(this.ceiling);
    const skyAbove = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fd3ff').multiplyScalar(1.6) })); skyAbove.position.y = 5.5; s.add(skyAbove);
    // ventana con luz volumétrica
    const win = new THREE.Group(); win.position.set(1.15, 2.55, -2.27); s.add(win);
    const sky = document.createElement('canvas'); sky.width = 64; sky.height = 128; const g = sky.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#6fb6ff'); gr.addColorStop(1, '#ffe7b0'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ map: skyTex, color: new THREE.Color(1.8, 1.8, 1.8) })); glass.position.z = 0.005; win.add(glass);
    const fm = clay('#f7f1e6', { clearcoat: 0.4 });
    for (const [w, h, x, y] of [[1.3, 0.1, 0, 0.8], [1.3, 0.12, 0, -0.8], [0.1, 1.7, -0.6, 0], [0.1, 1.7, 0.6, 0], [0.05, 1.5, 0, 0], [1.1, 0.05, 0, 0.1]]) { const b = shadow(new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.1, 2, 0.02), fm)); b.position.set(x, y, 0.04); win.add(b); }
    const val = shadow(new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.22, 0.14, 3, 0.05), clay('#b8323a'))); val.position.set(0, 0.95, 0.1); win.add(val);
    this.shaftMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: 0.07 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float uT, uA; varying vec2 vUv; void main(){ float e = smoothstep(0.0,0.25,vUv.x)*smoothstep(1.0,0.75,vUv.x); float f = smoothstep(0.0,0.2,vUv.y)*smoothstep(1.0,0.5,vUv.y); float st = 0.75+0.25*sin(vUv.x*31.0+uT*0.7)*sin(vUv.x*13.0-uT*0.4); gl_FragColor = vec4(vec3(1.0,0.86,0.6)*e*f*st*uA,1.0); }' });
    this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.3, 4.6, 24, 1, true), this.shaftMat); this.shaft.position.set(1.35, 1.6, -1.2); this.shaft.rotation.set(-0.5, 0, -0.25); s.add(this.shaft);
    // motas de polvo en el haz
    const dp = new Float32Array(300 * 3), r = mulberry32(42); for (let i = 0; i < 300; i++) { dp[i * 3] = -0.6 + r() * 1.8; dp[i * 3 + 1] = 0.4 + r() * 3; dp[i * 3 + 2] = -2 + r() * 2.2; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); this.dustBase = dp.slice();
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.018, map: TX.radialGlow(), color: '#ffe4b0', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); s.add(this.dust);
    // cuadro torcido
    this.painting = new THREE.Group(); this.painting.position.set(-0.6, 2.65, -2.26); this.painting.rotation.z = 0.13; s.add(this.painting);
    const pf = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.78, 0.06, 2, 0.02), clay('#8a5a2b', { clearcoat: 0.6 }))); this.painting.add(pf);
    const pc = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.64), new THREE.MeshStandardMaterial({ map: TX.painting(), roughness: 0.7 })); pc.position.z = 0.032; this.painting.add(pc);
    // sofá (cojines deformables)
    this.sofa = new THREE.Group(); this.sofa.position.set(0, 0, -1.45); s.add(this.sofa);
    const sm = clay('#2e8c86', { mapSet: 1, sheen: 0.8 }), sm2 = clay('#37a39b', { mapSet: 0, sheen: 0.8 });
    const box = (w, h, d, r, m, x, y, z) => { const b = shadow(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m)); b.position.set(x, y, z); this.sofa.add(b); return b; };
    box(2.6, 0.42, 1.0, 0.1, sm, 0, 0.26, 0); box(2.6, 1.15, 0.32, 0.14, sm, 0, 0.95, -0.42);
    box(0.32, 0.78, 1.04, 0.14, sm, -1.2, 0.48, 0.02); box(0.32, 0.78, 1.04, 0.14, sm, 1.2, 0.48, 0.02);
    for (const x of [-0.85, 0.85]) { const l = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.12, 8), clay('#5a3420'))); l.position.set(x * 1.3, 0.06, 0.35); this.sofa.add(l); }
    this.cushions = [];
    for (const x of [-0.53, 0.53]) { const c = box(1.02, 0.24, 0.86, 0.11, sm2, x, 0.56, 0.06); this.cushions.push({ m: c, y0: 0.56, x }); }
    for (const x of [-0.53, 0.53]) { const c = box(1.0, 0.68, 0.24, 0.12, sm2, x, 1.1, -0.2); c.rotation.x = -0.12; this.cushions.push({ m: c, y0: 1.1, x, back: true }); }
    const pillow = box(0.42, 0.42, 0.16, 0.08, clay('#f2c037', { map: TX.stripes('#f2c037', '#e8a91c', 4) }), -0.88, 0.85, -0.05); pillow.rotation.set(-0.3, 0.3, 0.35);
    // grietas progresivas (alphaTest = 1 - progreso)
    this.crackMats = [];
    const crack = (w, h, x, y, z, seed) => { const m = new THREE.MeshBasicMaterial({ map: TX.crackTexture(512, seed), transparent: true, alphaTest: 0.999, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); s.add(p); this.crackMats.push(m); return p; };
    crack(2.4, 1.6, 0, 2.2, -2.29, 5); crack(1.4, 0.9, -0.6, 1.25, -1.58, 9); crack(1.4, 0.9, 0.6, 1.2, -1.58, 13);
    // lámpara de pie cálida
    this.lamp = new THREE.Group(); this.lamp.position.set(1.5, 0, -1.75); s.add(this.lamp);
    const lm = glossy('#2a2a2a', { metalness: 0.7, roughness: 0.3 });
    const lb = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 32), lm)); lb.position.y = 0.025; this.lamp.add(lb);
    const lp = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.85, 12), lm)); lp.position.y = 0.95; this.lamp.add(lp);
    const shade = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.38, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: '#f6d9a2', emissive: '#ffb04a', emissiveIntensity: 0.9, side: THREE.DoubleSide, roughness: 0.8, sheen: 0.5 })), true, false); shade.position.y = 1.95; this.lamp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), emissive('#fff0c8', 6)); bulb.position.y = 1.85; this.lamp.add(bulb);
    this.lampLight = new THREE.PointLight('#ffb35a', 9, 7, 1.6); this.lampLight.position.y = 1.8; this.lamp.add(this.lampLight);
    // mesita + planta
    const tab = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 32), clay('#8a5a2b', { clearcoat: 0.6 }))); tab.position.set(-1.75, 0.6, -1.5); s.add(tab);
    const tl = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 12), clay('#8a5a2b'))); tl.position.set(-1.75, 0.3, -1.5); s.add(tl);
    const pot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.25, 24), clay('#c8553d'))); pot.position.set(-1.75, 0.75, -1.5); s.add(pot);
    for (let i = 0; i < 7; i++) { const lf = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), clay('#3f8f3a'))); lf.scale.set(0.6, 1.8, 0.4); lf.position.set(-1.75 + Math.cos(i) * 0.08, 1.0 + (i % 3) * 0.07, -1.5 + Math.sin(i) * 0.08); lf.rotation.set(Math.sin(i * 2) * 0.6, i, Math.cos(i * 3) * 0.6); s.add(lf); }
    // FX locales
    this.explosion = new Explosion(7, 2.6); this.explosion.group.position.set(0, 0.3, -1.35); s.add(this.explosion.group);
    this.puffs = new Puffs(220, '#d9d2c8', 5); s.add(this.puffs.mesh);
    this.debris = new Debris(80, '#efe6d6', 4); s.add(this.debris.mesh);
    this.dustFall = new Puffs(80, '#efe6d6', 15); s.add(this.dustFall.mesh);
    this.mugFree = mugModel(); this.mugFree.visible = false; s.add(this.mugFree);
    this.flame = new Flame('#fff6c0', '#ff6a1a', 1.6, 0.45); this.flame.mesh.visible = false; s.add(this.flame.mesh);
    this.t = 0;
  }
  resetCeiling() { const g = this.ceilCanvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); if (this.ceilTex) this.ceilTex.needsUpdate = true; }
  // Agujero con la silueta del personaje (vista cenital) en (x,z) del mundo
  punchHole(x, z) {
    const g = this.ceilCanvas.getContext('2d'); const u = (x + 6) / 12 * 1024, v = (z + 6) / 12 * 1024, k = 1024 / 12; const r = mulberry32(99);
    g.fillStyle = '#000'; g.beginPath();
    const N = 40; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; let rr = 0.72 + 0.1 * Math.cos(a * 2) + (r() - 0.5) * 0.18; if (Math.abs(Math.cos(a)) > 0.92) rr += 0.38; // brazos
      g.lineTo(u + Math.cos(a) * rr * k, v + Math.sin(a) * rr * k * 0.8); }
    g.fill(); this.ceilTex.needsUpdate = true;
  }
  setCracks(p) { this.crackMats.forEach((m, i) => { m.alphaTest = Math.min(0.999, Math.max(0.001, 1 - p * (i === 0 ? 1 : 1.1))); m.visible = p > 0.01; }); }
  step(dt, t) {
    this.t += dt; const L = this.loopD || 40, ph = (this.t % L) / L * Math.PI * 2; this.shaftMat.uniforms.uT.value = Math.sin(ph) * 4;
    const a = this.dust.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i] = this.dustBase[i] + Math.sin(ph * 2 + i) * 0.05; a[i + 1] = this.dustBase[i + 1] + Math.sin(ph * 3 + i * 0.7) * 0.08; }
    this.dust.geometry.attributes.position.needsUpdate = true;
    this.explosion.step(dt); this.puffs.step(dt, 1.6, 0.25); this.debris.step(dt, -9.8, 0); this.dustFall.step(dt, 0.5, -1.2);
  }
}

export class SkySet {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.55;
    this.skyDome = gradientSky('#1d5fd8', '#cfe9ff', 800); s.add(this.skyDome);
    s.add(new THREE.HemisphereLight('#dff0ff', '#6a9a5a', 0.9));
    this.sun = keyLight(s, '#fff3dd', 3.0, [8, 14, 10], [0, 0, 0], 6); this.sunTarget = this.sun.target;
    // nubes de plastilina
    const cm = clay('#ffffff', { roughness: 0.75, sheen: 1, clearcoat: 0, bump: 0.6 }); const r = mulberry32(5);
    this.clouds = new THREE.Group(); s.add(this.clouds);
    for (let i = 0; i < 46; i++) { const m = shadow(new THREE.Mesh(cloudGeometry(100 + i, 7 + (i % 4)), cm), false, false); let x = (r() - 0.5) * 50; if (Math.abs(x) < 3.5) x += Math.sign(x || 1) * 4; m.position.set(x, 12 + r() * 300, -8 - r() * 40); m.scale.setScalar(1.2 + r() * 2.2); this.clouds.add(m); }
    // suelo con la casa (plano "tu salón ya no existe")
    this.groundG = new THREE.Group(); s.add(this.groundG);
    const ground = shadow(new THREE.Mesh(new THREE.CircleGeometry(400, 64).rotateX(-Math.PI / 2), clay('#6fae4f', { roughness: 0.9 })), false, true); this.groundG.add(ground);
    const road = shadow(new THREE.Mesh(new THREE.PlaneGeometry(4, 400).rotateX(-Math.PI / 2), clay('#555a60')), false, true); road.position.set(9, 0.02, 0); this.groundG.add(road);
    this.house = new THREE.Group(); this.groundG.add(this.house);
    const walls = shadow(new THREE.Mesh(new RoundedBoxGeometry(6, 4, 6, 3, 0.2), clay('#f1dfc0'))); walls.position.y = 2; this.house.add(walls);
    const roof = shadow(new THREE.Mesh(new THREE.ConeGeometry(5, 2.6, 4), clay('#c8553d'))); roof.position.y = 5.3; roof.rotation.y = Math.PI / 4; this.house.add(roof);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1a0f08' })); hole.position.set(0, 6.62, 0); this.house.add(hole);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2), clay('#7a4a25')); door.position.set(0, 1, 3.02); this.house.add(door);
    for (const x of [-1.8, 1.8]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), emissive('#ffd27a', 1.4)); w.position.set(x, 2.4, 3.02); this.house.add(w); }
    for (let i = 0; i < 24; i++) { const tr = new THREE.Group(); const a = r() * 6.28, d = 10 + r() * 40; tr.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      const tk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2, 8), clay('#7a4a25'))); tk.position.y = 1; tr.add(tk);
      const cr = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), clay('#3f8f3a'))); cr.position.y = 3; tr.add(cr); tr.scale.setScalar(0.8 + r()); this.groundG.add(tr); }
    this.smoke = new Puffs(160, '#8a8580', 77); s.add(this.smoke.mesh);
    // propulsión
    this.flame = new Flame('#fff6c0', '#ff6a1a', 2.6, 0.55); s.add(this.flame.mesh);
    this.mach = new MachRing(); s.add(this.mach.group);
    this.lines = new SpeedLines(80, 9); s.add(this.lines.mesh);
    this.trail = new Puffs(160, '#e9e4dc', 31); s.add(this.trail.mesh);
  }
  step(dt) { this.mach.step(dt); this.smoke.step(dt, 0.4, 1.2); this.trail.step(dt, 1.2, 0); }
}

export class SpaceSet {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.18; s.background = new THREE.Color('#010208');
    // estrellas
    const n = 2600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), r = mulberry32(8);
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, R = 300; const q = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * q * R, u * R, Math.sin(a) * q * R], i * 3); const w = 0.6 + r() * 0.4, b = r(); col.set([w * (b > 0.8 ? 0.8 : 1), w * 0.95, w * (b < 0.2 ? 0.75 : 1.1)], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, map: TX.radialGlow(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false })); s.add(this.stars);
    // Tierra + nubes + atmósfera
    this.earth = new THREE.Group(); this.earth.position.set(0, -46, -12); s.add(this.earth);
    const e = new THREE.Mesh(new THREE.SphereGeometry(40, 128, 64), new THREE.MeshPhysicalMaterial({ map: TX.earthTexture(), roughness: 0.75, clearcoat: 0.3, bumpMap: TX.clayMaps(55).bump, bumpScale: 3 })); e.receiveShadow = true; this.earth.add(e); this.earthMesh = e;
    this.cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(40.4, 96, 48), new THREE.MeshStandardMaterial({ map: TX.cloudTexture(), transparent: true, roughness: 1, depthWrite: false })); this.earth.add(this.cloudsMesh);
    const atm = new THREE.Mesh(new THREE.SphereGeometry(42.5, 96, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 0.0) ; float rim = pow(clamp(1.0 + dot(vN, vV), 0.0, 1.0), 3.0); gl_FragColor = vec4(vec3(0.3,0.6,1.0)*rim*2.2, 1.0); }' })); this.earth.add(atm);
    this.sun = keyLight(s, '#fff6ea', 3.4, [9, 4, 2], [0, 0, 0], 4);
    s.add(new THREE.AmbientLight('#3a4a7a', 0.25));
    const earthGlow = new THREE.DirectionalLight('#6aa8ff', 0.8); earthGlow.position.set(0, -10, 2); s.add(earthGlow);
    const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.radialGlow(256, 'rgba(255,250,235,1)', 'rgba(255,200,120,0)'), color: new THREE.Color(4, 4, 4), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sunSprite.position.set(180, 80, -200); sunSprite.scale.setScalar(60); s.add(sunSprite);
    // objetos flotantes
    this.sofaChunk = new THREE.Group(); s.add(this.sofaChunk);
    const burnt = clay('#3a2a24', { roughness: 0.9, emissive: '#ff4a10', emissiveIntensity: 0.0 });
    const c1 = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.35, 0.7, 3, 0.1), clay('#2e8c86', { mapSet: 1 }))); this.sofaChunk.add(c1);
    const c2 = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), burnt)); c2.position.set(0.42, 0.05, 0); c2.scale.set(1, 0.6, 1); this.sofaChunk.add(c2);
    const ember = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 1), emissive('#ff5a10', 2.5)); ember.position.set(0.55, 0.05, 0.05); ember.scale.set(0.7, 0.4, 0.8); this.sofaChunk.add(ember);
    const spring = new THREE.Mesh(new THREE.TorusKnotGeometry(0.08, 0.012, 64, 8, 2, 7), glossy('#c0c0c0', { metalness: 1, roughness: 0.2 })); spring.position.set(0.5, 0.25, 0); this.sofaChunk.add(spring);
    this.mug = mugModel(); this.mug.scale.setScalar(1.3); s.add(this.mug);
    this.coffeeBlob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), glossy('#3b1f0e', { roughness: 0.05 })); s.add(this.coffeeBlob);
    this.sign = new THREE.Group(); s.add(this.sign);
    const board = shadow(new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.5, 0.05, 2, 0.02), clay('#f4e9d0'))); this.sign.add(board);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.46), new THREE.MeshStandardMaterial({ map: TX.signTexture('SE ALQUILA', 'HABITACIÓN · 450 €'), roughness: 0.8 })); face.position.z = 0.027; this.sign.add(face);
    const stick = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), clay('#8a5a2b'))); stick.position.y = -0.6; this.sign.add(stick);
    this.puffs = new Puffs(60, '#6a6560', 12); s.add(this.puffs.mesh);
  }
  step(dt, t) { this.cloudsMesh.rotation.y += dt * 0.01; this.earthMesh.rotation.y += dt * 0.006; this.puffs.step(dt, 0.3, 0); }
}

export class UfoSet {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.3; s.background = new THREE.Color('#020309');
    s.add(new THREE.HemisphereLight('#a9b8ff', '#3a1450', 0.5));
    this.key = keyLight(s, '#e8f0ff', 2.0, [2, 5, 4], [0, 1, -1], 4);
    const floor = shadow(new THREE.Mesh(new THREE.CircleGeometry(5, 64).rotateX(-Math.PI / 2), glossy('#3b2a5e', { metalness: 0.5, roughness: 0.35 })), false, true); s.add(floor);
    const rings = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.5, 64).rotateX(-Math.PI / 2), emissive('#36f0ff', 2)); rings.position.y = 0.01; s.add(rings);
    // pared trasera con ventana circular
    const shape = new THREE.Shape(); shape.moveTo(-6, -1); shape.lineTo(6, -1); shape.lineTo(6, 6); shape.lineTo(-6, 6); shape.lineTo(-6, -1);
    const holeP = new THREE.Path(); holeP.absarc(0, 2.1, 1.75, 0, Math.PI * 2, true); shape.holes.push(holeP);
    const wallM = glossy('#1d1838', { metalness: 0.6, roughness: 0.35 });
    const wall = shadow(new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), wallM), false, true); wall.position.z = -3.6; s.add(wall);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.09, 16, 96), glossy('#9aa4c0', { metalness: 0.9, roughness: 0.2 })); frame.position.set(0, 2.1, -3.55); s.add(frame);
    const neonW = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.03, 8, 96), emissive('#ff3fd2', 3)); neonW.position.set(0, 2.1, -3.52); s.add(neonW);
    this.glass = new THREE.Mesh(new THREE.CircleGeometry(1.75, 64), new THREE.MeshPhysicalMaterial({ color: '#9fc6ff', transparent: true, opacity: 0.12, roughness: 0.02, clearcoat: 1, metalness: 0 })); this.glass.position.set(0, 2.1, -3.58); s.add(this.glass);
    for (const x of [-3.2, 3.2]) { const sw = shadow(new THREE.Mesh(new THREE.PlaneGeometry(6, 6), wallM), false, true); sw.position.set(x, 2.5, -0.6); sw.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; s.add(sw);
      for (const y of [0.6, 3.6]) { const tube = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 5, 4, 8).rotateX(Math.PI / 2), emissive(y < 1 ? '#36f0ff' : '#ff3fd2', 3)); tube.position.set(x * 0.98, y, -0.6); s.add(tube); } }
    const ceil = new THREE.Mesh(new THREE.CircleGeometry(5, 48).rotateX(Math.PI / 2), wallM); ceil.position.y = 4.4; s.add(ceil);
    const ceilRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.05, 8, 96).rotateX(Math.PI / 2), emissive('#ff3fd2', 3)); ceilRing.position.set(0, 4.3, -1); s.add(ceilRing);
    for (const [c, x] of [['#ff3fd2', -2], ['#36f0ff', 2]]) { const l = new THREE.PointLight(c, 14, 8, 1.4); l.position.set(x, 3, 0.5); s.add(l); }
    // exterior: estrellas + Tierra
    const out = new THREE.Group(); s.add(out);
    const n = 900, pos = new Float32Array(n * 3), r = mulberry32(3); for (let i = 0; i < n; i++) pos.set([(r() - 0.5) * 120, -10 + r() * 70, -40 - r() * 20], i * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.5, map: TX.radialGlow(), color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    const earth = new THREE.Mesh(new THREE.SphereGeometry(40, 64, 32), new THREE.MeshStandardMaterial({ map: TX.earthTexture(512, 256), roughness: 0.8, emissive: '#0a2a5a', emissiveIntensity: 0.4 })); earth.position.set(10, -38, -60); out.add(earth);
    const eSun = new THREE.DirectionalLight('#ffffff', 1.5); eSun.position.set(30, 20, -30); eSun.target = earth; s.add(eSun);
    // consola + radar holográfico
    const con = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.9, 48), glossy('#6b7896', { metalness: 0.8, roughness: 0.25 }))); con.position.set(0, 0.45, -1.4); s.add(con);
    this.radarMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uBlip: { value: new THREE.Vector2(0.6, 0.0) }, uHit: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform float uT, uHit; uniform vec2 uBlip; varying vec2 vUv;
        void main(){ vec2 p = vUv*2.0-1.0; float r = length(p); if (r>1.0) discard; float a = atan(p.y,p.x);
          float rings = smoothstep(0.03,0.0,abs(fract(r*4.0)-0.5)-0.46) * 0.6; float cross = (smoothstep(0.012,0.0,abs(p.x)) + smoothstep(0.012,0.0,abs(p.y)))*0.4;
          float sw = mod(a - uT*2.5, 6.2831); float sweep = exp(-sw*2.2) * 0.9;
          float blip = exp(-pow(length(p-uBlip)*14.0, 2.0)) * 3.0;
          float edge = smoothstep(0.96,1.0,r)*1.2;
          vec3 col = vec3(0.2,1.0,0.7)*(rings+cross+sweep+edge) + vec3(1.0,0.35,0.3)*blip + vec3(1.0,0.4,0.4)*uHit*0.5;
          gl_FragColor = vec4(col, 1.0); }` });
    this.radar = new THREE.Mesh(new THREE.CircleGeometry(0.7, 64), this.radarMat); this.radar.position.set(0, 1.28, -1.4); this.radar.rotation.x = -0.55; s.add(this.radar);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.55, 0.38, 48, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.6, 0.4), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(0, 1.08, -1.4); s.add(beam);
    // taburetes
    for (const x of [-1.15, 1.15]) { const st = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.5, 32), glossy('#ff3fd2', { roughness: 0.3 }))); st.position.set(x, 0.25, -0.35); s.add(st); }
    this.t = 0;
  }
  step(dt) { this.t += dt; this.radarMat.uniforms.uT.value = this.t; }
}
export function shakeCup() {
  const g = new THREE.Group();
  const cup = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.065, 0.24, 24), clay('#ff8fc8', { clearcoat: 0.8 }))); g.add(cup);
  const cream = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 12), clay('#fff7f0'))); cream.position.y = 0.13; cream.scale.y = 0.7; g.add(cream);
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), glossy('#e01e3a')); cherry.position.y = 0.2; g.add(cherry);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), clay('#36f0ff')); straw.position.set(0.03, 0.2, 0.02); straw.rotation.z = -0.25; g.add(straw);
  return g;
}

export class ReentrySet {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.35;
    this.dome = gradientSky('#0b1a4a', '#ff7a2a', 600); s.add(this.dome);
    s.add(new THREE.HemisphereLight('#7aa0ff', '#ff6a2a', 0.8));
    this.key = keyLight(s, '#ffd2a0', 2.4, [3, 4, 5], [0, 0, 0], 3);
    const cm = clay('#ffe9dc', { roughness: 0.8, sheen: 1, clearcoat: 0, bump: 0.6 }); const r = mulberry32(17);
    this.clouds = new THREE.Group(); s.add(this.clouds);
    for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(cloudGeometry(300 + i, 7), cm); let x = (r() - 0.5) * 30; if (Math.abs(x) < 3) x += Math.sign(x || 1) * 3.5; m.position.set(x, (r() - 0.5) * 120, -6 - r() * 30); m.scale.setScalar(1 + r() * 1.8); this.clouds.add(m); }
    this.plasma = new Flame('#fff3c0', '#ff4a10', 3.6, 1.15); this.plasma.mesh.rotation.x = Math.PI; s.add(this.plasma.mesh);
    this.thrust = new Flame('#ffffff', '#ff8a2a', 3.0, 0.7); s.add(this.thrust.mesh);
    this.sparks = new Sparks(120, 5); s.add(this.sparks.mesh);
    this.lines = new SpeedLines(60, 33); s.add(this.lines.mesh);
    this.explosion = new Explosion(19, 3.2); s.add(this.explosion.group);
    this.trail = new Puffs(120, '#bfb6ad', 41); s.add(this.trail.mesh);
  }
  step(dt) { this.explosion.step(dt); this.trail.step(dt, 1.4, 0); }
}
