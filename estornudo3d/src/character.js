// Personaje "Pepe Pompis": blanco, redondeado, plastilina. Un único rig reutilizado en todas las escenas.
import * as THREE from 'three';
import { clayMat } from './effects.js';

const lerp = (a, b, k) => a + (b - a) * k;

// Expresiones base (todas las claves deben existir en NEUTRAL)
export const EXPR = {
  neutral:  { lid: 0.18, pupil: 1.0, lookX: 0, lookY: 0, browY: 0, browTilt: 0, mouthOpen: 0, mouthWide: 1, mouthCurve: 0.55, teeth: 0, blush: 0.5, cheekPuff: 0 },
  curious:  { lid: 0.1, pupil: 1.0, lookX: 0, lookY: -0.6, browY: 0.04, browTilt: -0.25, mouthOpen: 0, mouthWide: 0.7, mouthCurve: 0.1, teeth: 0, blush: 0.4, cheekPuff: 0 },
  surprise: { lid: -0.15, pupil: 0.55, lookX: 0, lookY: 0, browY: 0.13, browTilt: 0.15, mouthOpen: 0.85, mouthWide: 0.7, mouthCurve: 0, teeth: 0, blush: 0.2, cheekPuff: 0 },
  fear:     { lid: -0.05, pupil: 0.5, lookX: 0, lookY: 0, browY: 0.09, browTilt: 0.55, mouthOpen: 0.25, mouthWide: 1.25, mouthCurve: -0.5, teeth: 1, blush: 0, cheekPuff: 0 },
  pain:     { lid: 1.0, pupil: 0.8, lookX: 0, lookY: 0, browY: -0.02, browTilt: -0.6, mouthOpen: 0.6, mouthWide: 1.5, mouthCurve: -0.3, teeth: 1, blush: 0.9, cheekPuff: 0 },
  regret:   { lid: 0.5, pupil: 1.1, lookX: 0, lookY: -0.25, browY: -0.01, browTilt: 0.6, mouthOpen: 0, mouthWide: 0.8, mouthCurve: -0.75, teeth: 0, blush: 0.15, cheekPuff: 0 },
  shock:    { lid: -0.3, pupil: 0.38, lookX: 0, lookY: 0, browY: 0.17, browTilt: 0.1, mouthOpen: 0.1, mouthWide: 0.45, mouthCurve: -0.2, teeth: 0, blush: 0, cheekPuff: 0 },
  inhale:   { lid: -0.2, pupil: 0.45, lookX: 0, lookY: 0.1, browY: 0.15, browTilt: 0.35, mouthOpen: 0.55, mouthWide: 0.45, mouthCurve: 0, teeth: 0, blush: 0.6, cheekPuff: 0.6 },
};

export function mixExpr(a, b, k) {
  const o = {};
  for (const key in a) o[key] = lerp(a[key], b[key], k);
  return o;
}

export function createCharacter() {
  const root = new THREE.Group();     // posición/rotación global
  const body = new THREE.Group();     // squash & stretch
  root.add(body);

  const white = clayMat(0xffffff, 0.78);
  const dark = clayMat(0x1d1720, 0.5);
  const pink = clayMat(0xff7f9e);
  const mouthIn = clayMat(0x5a1730, 0.6);

  // Cuerpo tipo pera (cabeza integrada)
  const prof = [];
  const P = [[0, 0], [0.42, 0.02], [0.6, 0.12], [0.7, 0.35], [0.71, 0.6], [0.67, 0.9], [0.6, 1.18], [0.48, 1.42], [0.3, 1.6], [0, 1.68]];
  const curve = new THREE.SplineCurve(P.map((p) => new THREE.Vector2(p[0], p[1])));
  for (const p of curve.getPoints(40)) prof.push(new THREE.Vector2(Math.max(0, p.x), p.y));
  prof[0].x = 0; prof[prof.length - 1].x = 0;
  const torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), white);
  torso.castShadow = true; torso.receiveShadow = true;
  body.add(torso);

  // Pompis cartoon (dos esferas suaves por detrás)
  const cheekGeo = new THREE.SphereGeometry(0.34, 32, 20);
  const buttL = new THREE.Mesh(cheekGeo, white); buttL.position.set(-0.19, 0.36, -0.42);
  const buttR = new THREE.Mesh(cheekGeo, white); buttR.position.set(0.19, 0.36, -0.42);
  [buttL, buttR].forEach((m) => { m.castShadow = true; body.add(m); });

  // Ojos
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(0.215 * s, 1.17, 0.47);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.235, 32, 24), clayMat(0xffffff, 0.35));
    const pupilG = new THREE.Group();
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), dark);
    pupil.scale.z = 0.5;
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(0.035, 0.04, 0.05);
    pupil.add(shine);
    pupilG.add(pupil);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.252, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), white);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.2, 6, 12), dark);
    brow.rotation.z = Math.PI / 2;
    const browG = new THREE.Group(); browG.add(brow);
    browG.position.set(0, 0.33, 0.08);
    eye.add(ball, pupilG, lid, browG);
    body.add(eye);
    eyes.push({ eye, pupilG, pupil, lid, browG, side: s });
  }

  // Boca: agujero (elipsoide) + línea curva + dientes
  const mouth = new THREE.Group();
  mouth.position.set(0, 0.8, 0.66);
  mouth.rotation.x = -0.12;
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 16), mouthIn);
  hole.scale.set(1, 0.6, 0.35);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), pink);
  tongue.position.set(0, -0.06, 0.02); tongue.scale.set(1, 0.5, 0.6);
  hole.add(tongue);
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.05), clayMat(0xffffff, 0.4));
  teeth.position.set(0, 0.055, 0.04);
  const line = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 10, 32, Math.PI), dark);
  mouth.add(hole, teeth, line);
  body.add(mouth);

  // Mofletes rosados
  const blushes = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), new THREE.MeshStandardMaterial({ color: 0xff8fa8, roughness: 0.9, transparent: true, opacity: 0.6 }));
    b.position.set(0.43 * s, 0.93, 0.5); b.scale.set(1, 0.6, 0.35);
    b.lookAt(b.position.clone().multiplyScalar(3));
    body.add(b); blushes.push(b);
  }

  // Brazos cortos
  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.64 * s, 0.82, 0.02);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.26, 6, 12), white);
    arm.position.set(0.0, -0.2, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), white);
    hand.position.set(0, -0.42, 0);
    arm.castShadow = hand.castShadow = true;
    pivot.add(arm, hand);
    body.add(pivot); arms.push({ pivot, hand, side: s });
  }

  // Piernas cortas
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.26 * s, 0.2, 0.12);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 6, 12), white);
    leg.position.y = -0.14;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), white);
    foot.scale.set(1, 0.6, 1.4); foot.position.set(0, -0.3, 0.08);
    leg.castShadow = foot.castShadow = true;
    pivot.add(leg, foot);
    root.add(pivot); legs.push({ pivot, side: s });
  }

  // Taza (atrezo de la escena 1)
  const mug = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.24, 20), clayMat(0xffd23f));
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.115, 20), clayMat(0x8a4b2a));
  tea.rotation.x = -Math.PI / 2; tea.position.y = 0.11;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16), clayMat(0xffd23f));
  handle.position.x = 0.14;
  mug.add(cup, tea, handle);
  root.add(mug);

  // Gotas de sudor
  const sweat = [];
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshStandardMaterial({ color: 0x7fd3ff, roughness: 0.2, metalness: 0.1 }));
    d.scale.set(0.8, 1.2, 0.8);
    body.add(d); sweat.push(d);
  }

  const api = {
    root, body, mug, arms, legs,
    setExpr(e) {
      for (const E of eyes) {
        E.lid.rotation.x = e.lid <= 0 ? lerp(-1.25, -1.9, -e.lid / 0.3) : lerp(-1.25, 1.62, e.lid);
        const ps = e.pupil;
        E.pupil.scale.set(ps, ps, 0.5);
        E.pupilG.position.set(e.lookX * 0.07, e.lookY * 0.07, 0.2);
        E.browG.position.y = 0.31 + e.browY;
        E.browG.rotation.z = -E.side * e.browTilt * 0.5;
        const wide = 1 + Math.max(0, -e.lid) * 0.5;
        E.eye.scale.set(wide, wide, 1);
      }
      const open = Math.max(0, e.mouthOpen);
      hole.visible = open > 0.03;
      hole.scale.set(0.55 * e.mouthWide + 0.25, 0.08 + 0.85 * open, 0.35);
      teeth.visible = e.teeth > 0.5 && open > 0.15;
      teeth.scale.x = e.mouthWide * 0.9;
      teeth.position.y = 0.02 + 0.09 * open;
      line.visible = open < 0.35;
      const c = e.mouthCurve;
      line.rotation.z = c >= 0 ? Math.PI : 0;
      line.scale.set(0.75 * e.mouthWide, 0.15 + Math.abs(c) * 0.8, 1);
      line.position.y = c >= 0 ? 0.07 * Math.abs(c) : -0.07 * Math.abs(c);
      for (const b of blushes) { b.material.opacity = 0.65 * e.blush; b.visible = e.blush > 0.02; }
      const puff = 1 + e.cheekPuff * 0.12;
      torso.scale.set(puff, 1, puff);
    },
    // squash > 0 achata, < 0 estira; tremble = amplitud de temblor
    setBody({ squash = 0, inflate = 0 } = {}) {
      const sy = 1 - squash, sxz = 1 / Math.sqrt(Math.max(0.2, sy));
      body.scale.set(sxz * (1 + inflate), sy * (1 + inflate * 0.6), sxz * (1 + inflate));
    },
    setArms(l, r, fwdL = 0, fwdR = 0) {
      arms[0].pivot.rotation.set(fwdL, 0, -l); arms[1].pivot.rotation.set(fwdR, 0, r);
    },
    setLegs(sit, kick = 0, t = 0) {
      legs[0].pivot.rotation.x = -sit * 1.45 + Math.sin(t * 22) * kick;
      legs[1].pivot.rotation.x = -sit * 1.45 - Math.sin(t * 22) * kick;
    },
    setSweat(k, t) {
      sweat.forEach((d, i) => {
        const ph = (t * 0.9 + i * 0.37) % 1;
        d.visible = k > 0.05;
        d.position.set((i % 2 ? 0.55 : -0.58) + (i === 2 ? 0.08 : 0), 1.35 - ph * 0.5, 0.25);
        d.scale.setScalar(k * (1 - ph * 0.4));
      });
    },
    setMug(mode, t = 0) {
      // mode: 'hand' | 'hidden' | {pos: Vector3}
      if (mode === 'hidden') { mug.visible = false; return; }
      mug.visible = true;
      if (mode === 'hand') {
        const h = arms[1].hand.getWorldPosition(new THREE.Vector3());
        root.worldToLocal(h);
        mug.position.copy(h).add(new THREE.Vector3(0.0, 0.12, 0.12));
        mug.rotation.set(0, 0, 0);
      } else {
        mug.position.copy(mode.pos); mug.rotation.set(mode.rx || 0, 0, mode.rz || 0);
      }
    },
  };
  api.setExpr(EXPR.neutral);
  return api;
}
