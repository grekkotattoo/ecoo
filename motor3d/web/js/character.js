// Personaje de plastilina con rig completo controlado por parámetros + física de muelles
// (squash & stretch, anticipación, follow-through en brazos/cejas/párpados).
import * as THREE from 'three';
import { Spring, mulberry32, noise1, clamp, lerp } from './core.js';
import { clay, eyeMaterial, glossy, addBend } from './materials.js';

const PROFILE = [[0.0, 0.0], [0.36, 0.02], [0.56, 0.12], [0.64, 0.32], [0.63, 0.56], [0.58, 0.82], [0.56, 1.02], [0.57, 1.22], [0.55, 1.42], [0.47, 1.62], [0.3, 1.77], [0.0, 1.83]];
const curve = new THREE.SplineCurve(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)));
const PTS = curve.getPoints(64);
export function radiusAt(y) { for (let i = 1; i < PTS.length; i++) if (PTS[i].y >= y) { const a = PTS[i - 1], b = PTS[i]; return lerp(a.x, b.x, (y - a.y) / Math.max(1e-5, b.y - a.y)); } return 0; }
function lathe(y0, y1, grow, seg = 56) {
  const pts = PTS.filter((p) => p.y >= y0 - 1e-6 && p.y <= y1 + 1e-6).map((p) => new THREE.Vector2(p.x + grow, p.y));
  return new THREE.LatheGeometry(pts, seg, Math.PI, Math.PI * 2);
}
const surfZ = (x, y, out = 0) => Math.sqrt(Math.max(0.0001, radiusAt(y) ** 2 - x * x)) + out;

// Valores por defecto y dinámica (k, c) de cada parámetro del rig
const PARAMS = {
  lidL: [1, 900, 52], lidR: [1, 900, 52], lidLow: [0, 600, 40],
  browL: [0, 320, 15], browR: [0, 320, 15], browAngL: [0, 320, 15], browAngR: [0, 320, 15], browBend: [0.02, 300, 14],
  pupil: [0.2, 400, 30], gazeX: [0, 260, 26], gazeY: [0, 260, 26],
  mouthOpen: [0.08, 500, 28], mouthWide: [1, 400, 26], smile: [0.03, 400, 26], tongue: [0, 300, 20], teeth: [0, 600, 40],
  squash: [1, 260, 9], inflate: [0, 90, 13], glutes: [0, 120, 9], lean: [0, 120, 14], twist: [0, 120, 14], tilt: [0, 120, 14],
  armLX: [0.15, 140, 9], armLZ: [0.25, 140, 9], elbowL: [0.4, 160, 10], armRX: [0.15, 140, 9], armRZ: [-0.25, 140, 9], elbowR: [0.4, 160, 10],
  legLX: [0, 120, 12], legRX: [0, 120, 12], kneeL: [0, 120, 12], kneeR: [0, 120, 12],
  heat: [0, 30, 10], cheek: [0, 200, 14], nose: [1, 300, 10],
};
export const EMOTIONS = {
  calm: { lidL: 0.82, lidR: 0.82, browL: 0, browR: 0, browAngL: 0, browAngR: 0, browBend: 0.02, pupil: 0.21, mouthOpen: 0.06, mouthWide: 1, smile: 0.035, teeth: 0, tongue: 0 },
  content: { lidL: 0.7, lidR: 0.7, browL: 0.01, browR: 0.01, browBend: 0.03, pupil: 0.22, mouthOpen: 0.08, smile: 0.06 },
  panic: { lidL: 1.2, lidR: 1.2, browL: 0.09, browR: 0.09, browAngL: -0.35, browAngR: -0.35, browBend: 0.05, pupil: 0.07, mouthOpen: 0.85, mouthWide: 1.25, smile: -0.05, teeth: 1, tongue: 0.4 },
  shock: { lidL: 1.25, lidR: 1.25, browL: 0.12, browR: 0.12, browAngL: -0.1, browAngR: -0.1, browBend: 0.06, pupil: 0.06, mouthOpen: 0.55, mouthWide: 0.7, smile: 0, teeth: 0.4, tongue: 0 },
  effort: { lidL: 0.25, lidR: 0.32, lidLow: 0.5, browL: -0.06, browR: -0.06, browAngL: 0.45, browAngR: 0.45, browBend: -0.03, pupil: 0.13, mouthOpen: 0.35, mouthWide: 1.35, smile: 0.06, teeth: 1, tongue: 0 },
  disappointed: { lidL: 0.45, lidR: 0.45, lidLow: 0.1, browL: -0.02, browR: 0.03, browAngL: -0.18, browAngR: -0.28, browBend: -0.02, pupil: 0.2, mouthOpen: 0.04, mouthWide: 0.85, smile: -0.06, teeth: 0, tongue: 0 },
  determined: { lidL: 0.6, lidR: 0.6, browL: -0.03, browR: -0.03, browAngL: 0.35, browAngR: 0.35, pupil: 0.15, mouthOpen: 0.1, mouthWide: 1.1, smile: -0.02, teeth: 0.5 },
  inhale: { lidL: 0.35, lidR: 0.35, browL: 0.1, browR: 0.1, browAngL: -0.2, browAngR: -0.2, pupil: 0.14, mouthOpen: 0.55, mouthWide: 0.6, smile: 0, teeth: 0, tongue: 0 },
};

export class Character {
  constructor(opts = {}) {
    this.opts = Object.assign({ skin: '#f3a77d', shirt: '#f2c037', shirt2: '#e2a21c', pants: '#3a5aa8', shoes: '#5a3420', brows: '#4a2a16', iris: '#3d7bd6', alien: false, seed: 1, scale: 1 }, opts);
    const o = this.opts;
    this.rng = mulberry32(o.seed);
    this.root = new THREE.Group(); this.root.scale.setScalar(o.scale);
    this.squashG = new THREE.Group(); this.root.add(this.squashG);
    this.hips = new THREE.Group(); this.squashG.add(this.hips);
    this.torso = new THREE.Group(); this.torso.position.y = 0.45; this.squashG.add(this.torso);
    this.p = {}; for (const [k, [v, kk, c]] of Object.entries(PARAMS)) this.p[k] = new Spring(v, kk, c);
    this.baseSkin = new THREE.Color(o.skin);
    this.skinMat = clay(o.skin, { mapSet: 0 });
    const T = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
    // cuerpo
    const body = T(new THREE.Mesh(lathe(0, 1.83, 0), this.skinMat)); body.position.y = -0.45; this.torso.add(body); this.body = body;
    if (!o.alien) {
      const shirtMat = clay('#ffffff', { mapSet: 1, map: stripesTex(o.shirt, o.shirt2) });
      const shirt = T(new THREE.Mesh(lathe(0.42, 0.86, 0.014), shirtMat)); shirt.position.y = -0.45; this.torso.add(shirt);
      const pants = T(new THREE.Mesh(lathe(0, 0.5, 0.02), clay(o.pants, { mapSet: 1 }))); this.hips.add(pants); this.pants = pants;
    } else {
      const belt = T(new THREE.Mesh(lathe(0.3, 0.52, 0.016), glossy('#b8c4d6', { metalness: 0.6, roughness: 0.25 }))); belt.position.y = -0.45; this.torso.add(belt);
    }
    // glúteos (inflables)
    const gm = o.alien ? this.skinMat : clay(o.pants, { mapSet: 1 });
    this.glutes = [-1, 1].map((s) => { const g = T(new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 24), gm)); g.position.set(0.21 * s, 0.3, -0.34); this.hips.add(g); return g; });
    // cara
    this.face = new THREE.Group(); this.face.position.y = -0.45; this.torso.add(this.face);
    const eyeR = o.alien ? 0.2 : 0.165, eyeY = o.alien ? 1.38 : 1.36, eyeX = o.alien ? 0.22 : 0.19;
    this.eyes = [-1, 1].map((s) => {
      const g = new THREE.Group(); g.position.set(eyeX * s, eyeY, surfZ(eyeX, eyeY) - eyeR * 0.55); this.face.add(g);
      const mat = eyeMaterial(o.iris); const ball = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 48, 32), mat); ball.castShadow = true; g.add(ball);
      const lidGeo = new THREE.SphereGeometry(eyeR * 1.07, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
      const lowGeo = new THREE.SphereGeometry(eyeR * 1.05, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      const lid = T(new THREE.Mesh(lidGeo, this.skinMat)); g.add(lid);
      const low = T(new THREE.Mesh(lowGeo, this.skinMat)); g.add(low);
      return { g, ball, mat, lid, low, r: eyeR };
    });
    // cejas gruesas expresivas (curvables)
    if (!o.alien) this.brows = [-1, 1].map((s) => {
      const m = addBend(clay(o.brows, { mapSet: 1, bump: 2 }), 0.16);
      const mesh = T(new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.2, 8, 16).rotateZ(Math.PI / 2), m));
      const y = 1.6; mesh.position.set(0.2 * s, y, surfZ(0.2, y) + 0.02); mesh.rotation.y = 0.35 * s; this.face.add(mesh);
      return { mesh, m, s, y0: y };
    });
    else this.brows = [];
    // nariz
    this.nose = T(new THREE.Mesh(new THREE.SphereGeometry(o.alien ? 0.05 : 0.105, 32, 24), clay(o.alien ? o.skin : '#ee8a64'))); this.nose.position.set(0, 1.2, surfZ(0, 1.2) + 0.03); this.nose.scale.set(1, 0.85, 0.9); this.face.add(this.nose);
    // mejillas
    this.cheeks = [-1, 1].map((s) => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), clay(o.alien ? '#7fd36a' : '#f08a7a', { transparent: true, opacity: 0.9 })); c.position.set(0.32 * s, 1.12, surfZ(0.32, 1.12) - 0.03); c.scale.set(1, 0.7, 0.4); this.face.add(c); return c; });
    // boca 3D: interior oscuro + labios + dientes + lengua
    this.mouth = new THREE.Group(); const my = o.alien ? 1.08 : 1.04; this.mouthR = radiusAt(my); this.mouth.position.set(0, my, surfZ(0, my) + 0.004); this.face.add(this.mouth);
    this.mouthCav = new THREE.Mesh(new THREE.CircleGeometry(1, 48, 0, Math.PI * 2), new THREE.MeshPhysicalMaterial({ color: '#2a0508', roughness: 0.55, clearcoat: 0.5, side: THREE.DoubleSide }));
    this.lips = T(new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 10, 56), clay(o.alien ? '#3f9a3a' : '#c8605a', { mapSet: 1, bump: 0.5 })));
    this.cavBase = this.mouthCav.geometry.attributes.position.array.slice();
    { const g = this.lips.geometry, n = g.parameters, uv = []; for (let j = 0; j <= n.radialSegments; j++) for (let i = 0; i <= n.tubularSegments; i++) uv.push([i / n.tubularSegments * Math.PI * 2, j / n.radialSegments * Math.PI * 2]); this.lipUV = uv; }
    this.teeth = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 6, 12).rotateZ(Math.PI / 2), glossy('#fffdf2', { roughness: 0.2 }));
    this.teethLow = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.13, 6, 12).rotateZ(Math.PI / 2), glossy('#fffdf2', { roughness: 0.2 }));
    this.tongue = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 16), clay('#e0566a', { clearcoat: 0.8 }));
    this.mouth.add(this.mouthCav, this.lips, this.teeth, this.teethLow, this.tongue);
    // alien: antenas
    if (o.alien) { this.antennae = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(0.18 * s, 1.72, 0); g.rotation.z = -0.35 * s; this.face.add(g);
      const st = T(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.4, 8), this.skinMat)); st.position.y = 0.2; g.add(st);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), glossy('#ff4fd8', { emissive: '#ff2fc8', emissiveIntensity: 1.6 })); b.position.y = 0.42; g.add(b); return g; }); }
    // brazos (hombro + codo + mano) con follow-through
    this.arms = [-1, 1].map((s) => {
      const sh = new THREE.Group(); sh.position.set(0.53 * s, 0.4, 0.02); this.torso.add(sh);
      const up = T(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.2, 8, 16), o.alien ? this.skinMat : clay(o.shirt, { mapSet: 1 }))); up.position.y = -0.14; sh.add(up);
      const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
      const fo = T(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.18, 8, 16), this.skinMat)); fo.position.y = -0.13; el.add(fo);
      const hand = new THREE.Group(); hand.position.y = -0.3; el.add(hand);
      const palm = T(new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 16), this.skinMat)); palm.scale.set(1, 1.05, 0.8); hand.add(palm);
      const thumb = T(new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), this.skinMat)); thumb.position.set(-0.08 * s, 0.02, 0.07); hand.add(thumb);
      return { sh, el, hand, s };
    });
    // piernas
    this.legs = [-1, 1].map((s) => {
      const hp = new THREE.Group(); hp.position.set(0.24 * s, 0.2, 0.12); this.hips.add(hp);
      const th = T(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 8, 16), o.alien ? this.skinMat : clay(o.pants, { mapSet: 1 }))); th.position.y = -0.16; hp.add(th);
      const kn = new THREE.Group(); kn.position.y = -0.32; hp.add(kn);
      const sn = T(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 8, 16), this.skinMat)); sn.position.y = -0.12; kn.add(sn);
      const shoe = T(new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), clay(o.alien ? '#cfd8e6' : o.shoes, { clearcoat: 0.6 }))); shoe.scale.set(0.9, 0.6, 1.4); shoe.position.set(0, -0.27, 0.07); kn.add(shoe);
      return { hp, kn, s };
    });
    // sudor
    this.sweatMat = glossy('#bfe6ff', { transparent: true, opacity: 0.8, roughness: 0.02 });
    this.sweat = []; this.sweatGeo = new THREE.SphereGeometry(0.02, 12, 10);
    this.sweatRate = 0; this.sweatAcc = 0; this.shake = 0; this.time = 0; this.blinkOverride = false;
    this.emotion('calm', true);
  }
  set(name, v) { this.p[name].target = v; }
  snap(name, v) { this.p[name].set(v); }
  emotion(name, snap = false) { const e = EMOTIONS[name]; for (const [k, v] of Object.entries(e)) snap ? this.p[k].set(v) : (this.p[k].target = v); }
  pose(obj, snap = false) { for (const [k, v] of Object.entries(obj)) snap ? this.p[k].set(v) : (this.p[k].target = v); }
  // Pose base sentado con taza (fotograma 0 del bucle)
  sitPose(snap = false) { this.pose({ legLX: -1.45, legRX: -1.45, kneeL: 1.35, kneeR: 1.35, armLX: -0.2, armLZ: 0.35, elbowL: -0.9, armRX: -0.55, armRZ: -0.3, elbowR: -1.25, lean: -0.05, twist: 0, tilt: 0, squash: 1, inflate: 0, glutes: 0 }, snap); }
  kickSquash(v) { this.p.squash.kick(v); }
  step(dt) {
    this.time += dt; const P = this.p; for (const k in P) P[k].step(dt);
    const v = (k) => P[k].value;
    // squash & stretch con conservación de volumen + inflado tipo globo
    const s = Math.max(0.35, v('squash')), inf = 1 + Math.max(0, v('inflate')) * 0.55;
    this.squashG.scale.set(inf / Math.sqrt(s), s * inf, inf / Math.sqrt(s));
    const gl = 1 + Math.max(-0.2, v('glutes')) * 0.8; this.glutes.forEach((g) => g.scale.setScalar(gl));
    if (this.pants) this.pants.scale.set(1 + v('glutes') * 0.12, 1, 1 + v('glutes') * 0.2);
    this.torso.rotation.set(v('lean'), v('twist'), v('tilt'));
    // vibración (presión interna)
    const sh = this.shake, t = this.time;
    this.torso.position.x = noise1(t * 40, 1) * 0.02 * sh; this.torso.position.z = noise1(t * 37, 2) * 0.015 * sh; this.torso.position.y = 0.45 + noise1(t * 45, 3) * 0.012 * sh;
    // ojos: párpados, pupila, mirada (+ parpadeo automático determinista)
    const blinkPhase = (t + this.opts.seed * 0.7) % 3.7, blink = !this.blinkOverride && P.lidL.target < 1.0 && P.lidL.target > 0.3 && blinkPhase < 0.14 ? Math.sin(blinkPhase / 0.14 * Math.PI) : 0;
    this.eyes.forEach((e, i) => {
      const open = clamp((i ? v('lidR') : v('lidL')) * (1 - blink), 0, 1.3);
      e.lid.rotation.x = Math.max(-1.3, lerp(1.52, -0.95, open));
      e.low.rotation.x = lerp(1.3, 0.55, clamp(v('lidLow')));
      e.ball.rotation.set(-v('gazeY') * 0.5, v('gazeX') * 0.6, 0);
      e.mat.userData.uPupil.value = clamp(v('pupil'), 0.04, 0.4);
      const sc = 1 + Math.max(0, open - 1) * 0.35; e.g.scale.setScalar(sc);
    });
    // cejas con inercia (muelles subamortiguados = follow-through)
    this.brows.forEach((b) => { const L = b.s < 0; b.mesh.position.y = b.y0 + (L ? v('browL') : v('browR')) * 1.0 + (Math.max(0, (L ? v('lidL') : v('lidR')) - 1)) * 0.08;
      b.mesh.rotation.z = (L ? -v('browAngL') : v('browAngR')) * 1.0; b.m.userData.uBend.value = v('browBend'); });
    // boca
    const op = clamp(v('mouthOpen'), 0, 1.2), w = v('mouthWide');
    const cw = 0.14 * w, ch = 0.008 + op * 0.13; this.updateMouth(cw, ch, v('smile'));
    this.teeth.visible = v('teeth') > 0.2 && op > 0.12; this.teethLow.visible = v('teeth') > 0.6 && op > 0.3; this.tongue.visible = op > 0.15;
    // mejillas, nariz (vibración de cosquilleo)
    const ck = v('cheek'); this.cheeks.forEach((c) => c.scale.set(1 + ck * 0.5, 0.7 + ck * 0.35, 0.4 + ck * 0.6));
    const nz = v('nose'); this.nose.scale.set(nz, 0.85 * nz, 0.9 * nz);
    // color por presión: normal -> rojo -> morado
    const heat = clamp(v('heat'), 0, 2); const c = this.baseSkin.clone();
    if (heat <= 1) c.lerp(new THREE.Color('#e8382a'), heat * 0.85); else c.copy(this.baseSkin).lerp(new THREE.Color('#e8382a'), 0.85).lerp(new THREE.Color('#7a2f9e'), (heat - 1) * 0.9);
    this.skinMat.color.copy(c); this.skinMat.sheenColor.copy(c).lerp(new THREE.Color('#fff'), 0.4);
    // brazos y piernas
    this.arms.forEach((a) => { const L = a.s < 0; a.sh.rotation.set(L ? v('armLX') : v('armRX'), 0, L ? -v('armLZ') : -v('armRZ')); a.el.rotation.x = L ? v('elbowL') : v('elbowR'); });
    this.legs.forEach((l) => { const L = l.s < 0; l.hp.rotation.x = L ? v('legLX') : v('legRX'); l.kn.rotation.x = L ? v('kneeL') : v('kneeR'); });
    // gotas de sudor
    this.sweatAcc += this.sweatRate * dt;
    while (this.sweatAcc >= 1) { this.sweatAcc -= 1; this.spawnSweat(); }
    for (let i = this.sweat.length - 1; i >= 0; i--) { const d = this.sweat[i]; d.life += dt; d.ang += dt * d.speed * (0.6 + d.life);
      const y = d.y0 - d.ang * 0.6, r = radiusAt(Math.max(0.3, y)) + 0.02; d.m.position.set(Math.sin(d.phi) * r, y, Math.cos(d.phi) * r); d.m.scale.set(1, 1.4 + d.life * 0.5, 0.8);
      if (d.life > 1.6 || y < 0.5) { this.face.remove(d.m); this.sweat.splice(i, 1); } }
  }
  // Boca 3D: disco interior oscuro + labios tubulares de grosor constante, curvados sobre la superficie y con sonrisa
  updateMouth(cw, ch, smile) {
    const R = this.mouthR, bend = (x) => smile * 0.9 * Math.pow(x / cw, 2) * cw - smile * 0.25 * cw, zc = (x) => -x * x / (2 * R);
    const cp = this.mouthCav.geometry.attributes.position, b = this.cavBase;
    for (let i = 0; i < cp.count; i++) { const x = b[i * 3] * cw, y = b[i * 3 + 1] * ch, rr = b[i * 3] ** 2 + b[i * 3 + 1] ** 2; cp.setXYZ(i, x, y + bend(x), zc(x) - 0.012 * (1 - rr) * Math.min(1, ch * 20)); }
    cp.needsUpdate = true; this.mouthCav.geometry.computeBoundingSphere();
    const lp = this.lips.geometry.attributes.position, lr = 0.026;
    this.lipUV.forEach(([u, vv], i) => { const ex = Math.cos(u), ey = Math.sin(u); const t = lr * (ey < 0 ? 1.25 : 1); const x = (cw + t * Math.cos(vv)) * ex, y = (ch + t * Math.cos(vv)) * ey; lp.setXYZ(i, x, y + bend(x), zc(x) + t * Math.sin(vv) * 0.9); });
    lp.needsUpdate = true; this.lips.geometry.computeVertexNormals(); this.lips.geometry.computeBoundingSphere();
    this.teeth.position.set(0, ch * 0.55 + bend(0), 0.006); this.teeth.scale.set(cw / 0.15, Math.min(1, ch / 0.07), 0.5);
    this.teethLow.position.set(0, -ch * 0.6 + bend(0), 0.006); this.teethLow.scale.set(cw / 0.17, Math.min(1, ch / 0.08), 0.5);
    this.tongue.position.set(0, -ch * 0.45 + bend(0), 0.004 + this.p.tongue.value * 0.05); this.tongue.scale.set(cw * 4.2, Math.max(0.1, ch * 3.2), 0.3 + this.p.tongue.value * 0.8);
  }
  spawnSweat() { const r = this.rng; const phi = (r() - 0.5) * 1.6, y0 = 1.45 + r() * 0.25; const m = new THREE.Mesh(this.sweatGeo, this.sweatMat); this.face.add(m); this.sweat.push({ m, phi, y0, ang: 0, life: 0, speed: 0.3 + r() * 0.5 }); }
  clearSweat() { this.sweat.forEach((d) => this.face.remove(d.m)); this.sweat = []; this.sweatAcc = 0; }
  // Estado "en reposo" exacto (fotograma 0 del bucle)
  rest() { for (const [k, [v]] of Object.entries(PARAMS)) this.p[k].set(v); this.emotion('calm', true); this.sitPose(true); this.shake = 0; this.sweatRate = 0; this.clearSweat(); this.blinkOverride = false; }
}
function stripesTex(a, b) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, i * 32, 64, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
