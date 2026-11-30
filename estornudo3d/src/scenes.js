// Escenarios sencillos de plastilina + rig de luces y cámara reutilizables.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clayMat, createStars, labelTexture, mulberry } from './effects.js';

const RB = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 4, r);
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true; return m;
};

function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export const gradientTex = (stops) => canvasTex(16, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

// ---------------- Luces reutilizables ----------------
export function createLights(scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffd9b0, 1.35);
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(3, 7, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -3, near: 1, far: 25 });
  key.shadow.bias = -0.0006; key.shadow.radius = 3;
  const rim = new THREE.DirectionalLight(0xbfe8ff, 1.0);
  rim.position.set(-4, 4, -5);
  scene.add(hemi, key, key.target, rim);
  const presets = {
    room:  { hemiSky: 0xffffff, hemiGround: 0xffd9c4, hemiI: 1.3, keyC: 0xffffff, keyI: 2.1, rimC: 0x9fe3ff, rimI: 1.1 },
    sky:   { hemiSky: 0xffffff, hemiGround: 0x9fd7ff, hemiI: 1.5, keyC: 0xffffff, keyI: 2.0, rimC: 0xffe0a8, rimI: 1.0 },
    space: { hemiSky: 0x8fa8ff, hemiGround: 0x2a1650, hemiI: 0.9, keyC: 0xfff3e0, keyI: 2.6, rimC: 0x6ad5ff, rimI: 1.8 },
    ufo:   { hemiSky: 0xd8b8ff, hemiGround: 0x2f6b4a, hemiI: 1.1, keyC: 0xe9ffe0, keyI: 1.8, rimC: 0x7dffb0, rimI: 1.6 },
  };
  return {
    hemi, key, rim,
    apply(name) {
      const p = presets[name];
      hemi.color.setHex(p.hemiSky); hemi.groundColor.setHex(p.hemiGround); hemi.intensity = p.hemiI;
      key.color.setHex(p.keyC); key.intensity = p.keyI; rim.color.setHex(p.rimC); rim.intensity = p.rimI;
    },
  };
}

// ---------------- Salón ----------------
export function createRoom() {
  const g = new THREE.Group();
  const floorTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#e29a5c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#d98d4f' : '#e8a466'; c.fillRect(0, i * 64, w, 60); }
    c.fillStyle = 'rgba(120,60,20,0.35)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * 64 + 60, w, 4);
  }, [4, 4]);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), clayMat(0xffffff, 0.9, { map: floorTex }), 0, 0, 2, false);
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);

  const wallTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#39b8ad'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#4fd0c3';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.beginPath(); c.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 9, 0, 7); c.fill(); }
  }, [3, 3]);
  const wallMat = clayMat(0xffffff, 0.95, { map: wallTex });
  // Pared trasera con hueco para la ventana (x -2.1..-0.6, y 2.4..4.1)
  const WZ = -2.6;
  const wx0 = -2.1, wx1 = -0.6, wy0 = 2.4, wy1 = 4.1;
  const wall = new THREE.Group();
  const piece = (x0, x1, y0, y1) => { const m = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.2), wallMat, (x0 + x1) / 2, (y0 + y1) / 2, WZ, false); wall.add(m); };
  piece(-8, wx0, 0, 9); piece(wx1, 8, 0, 9); piece(wx0, wx1, 0, wy0); piece(wx0, wx1, wy1, 9);
  g.add(wall);
  const skirting = mesh(new THREE.BoxGeometry(16, 0.25, 0.1), clayMat(0xfff4df), 0, 0.12, WZ + 0.13, false);
  g.add(skirting);

  // Ventana: marco + cielo + dos hojas con bisagra
  const frameMat = clayMat(0xfff4df, 0.7);
  const wcx = (wx0 + wx1) / 2, wcy = (wy0 + wy1) / 2, ww = wx1 - wx0, wh = wy1 - wy0;
  const win = new THREE.Group();
  win.add(mesh(new THREE.BoxGeometry(ww + 0.3, 0.16, 0.3), frameMat, wcx, wy0 - 0.05, WZ + 0.05));
  win.add(mesh(new THREE.BoxGeometry(ww + 0.3, 0.16, 0.3), frameMat, wcx, wy1 + 0.05, WZ + 0.05));
  win.add(mesh(new THREE.BoxGeometry(0.16, wh + 0.2, 0.3), frameMat, wx0 - 0.05, wcy, WZ + 0.05));
  win.add(mesh(new THREE.BoxGeometry(0.16, wh + 0.2, 0.3), frameMat, wx1 + 0.05, wcy, WZ + 0.05));
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({ map: gradientTex([[0, '#3aa0ff'], [1, '#bfe9ff']]) }));
  outside.position.set(wcx, wcy, WZ - 2.2);
  win.add(outside);
  for (const [x, y, s] of [[-2.2, 3.7, 0.5], [-0.7, 3.0, 0.38], [-1.4, 2.6, 0.3]]) {
    const cloud = new THREE.Group();
    [[0, 0, 1], [0.8, -0.1, 0.8], [-0.8, -0.1, 0.75], [0.3, 0.4, 0.75]].forEach(([dx, dy, r]) => cloud.add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }))));
    cloud.scale.setScalar(s); cloud.position.set(x, y, WZ - 2.0); win.add(cloud);
  }
  const paneMat = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, roughness: 0.15, transparent: true, opacity: 0.35 });
  const hinges = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(s < 0 ? wx0 : wx1, wcy, WZ + 0.12);
    const pane = mesh(new THREE.BoxGeometry(ww / 2, wh, 0.04), paneMat, -s * ww / 4, 0, 0, false);
    const bar = mesh(new THREE.BoxGeometry(0.07, wh, 0.08), frameMat, -s * (ww / 2 - 0.035), 0, 0.02);
    hinge.add(pane, bar); win.add(hinge); hinges.push({ hinge, s });
  }
  g.add(win);

  // Sofá
  const sofaMat = clayMat(0xff5a4e, 0.85);
  const sofa = new THREE.Group();
  sofa.position.set(0, 0, -1.55);
  sofa.add(mesh(RB(3.0, 0.5, 1.2, 0.18), sofaMat, 0, 0.42, 0));
  sofa.add(mesh(RB(1.42, 0.24, 1.05, 0.11), clayMat(0xff7b62), -0.72, 0.78, 0.05));
  sofa.add(mesh(RB(1.42, 0.24, 1.05, 0.11), clayMat(0xff7b62), 0.72, 0.78, 0.05));
  sofa.add(mesh(RB(3.0, 1.15, 0.38, 0.18), sofaMat, 0, 1.2, -0.48));
  sofa.add(mesh(RB(0.38, 0.85, 1.25, 0.17), sofaMat, -1.62, 0.72, 0));
  sofa.add(mesh(RB(0.38, 0.85, 1.25, 0.17), sofaMat, 1.62, 0.72, 0));
  for (const x of [-1.4, 1.4]) for (const z of [-0.45, 0.45]) sofa.add(mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.2, 10), clayMat(0x6b3b22), x, 0.1, z));
  g.add(sofa);

  // Lámpara de pie (pivota en la base para tambalearse)
  const lamp = new THREE.Group();
  lamp.position.set(2.15, 0, -1.75);
  lamp.add(mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.12, 24), clayMat(0x3a2f5c), 0, 0.06, 0));
  lamp.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 12), clayMat(0x3a2f5c), 0, 1.35, 0));
  const shade = mesh(new THREE.CylinderGeometry(0.3, 0.6, 0.62, 28, 1, true), clayMat(0xffd23f, 0.8, { side: THREE.DoubleSide }), 0, 2.75, 0);
  const bulb = mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6c0 }), 0, 2.6, 0, false);
  lamp.add(shade, bulb);
  g.add(lamp);

  // Detalles: alfombra, planta, cuadro
  const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 40), clayMat(0xff8fc8, 0.95), 0, 0.015, -0.2, false);
  rug.scale.z = 0.55; g.add(rug);
  const plant = new THREE.Group(); plant.position.set(-2.5, 0, -2.0);
  plant.add(mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.6, 18), clayMat(0xb45cff), 0, 0.3, 0));
  [[0, 1.0, 0, 0.42], [0.25, 1.35, 0.05, 0.3], [-0.25, 1.3, 0, 0.32], [0, 1.6, 0, 0.25]].forEach(([x, y, z, r]) => plant.add(mesh(new THREE.SphereGeometry(r, 16, 12), clayMat(0x37c45a), x, y, z)));
  g.add(plant);
  const pic = new THREE.Group(); pic.position.set(0.95, 2.95, WZ + 0.12);
  pic.add(mesh(RB(1.05, 0.8, 0.08, 0.04), clayMat(0x6b3b22), 0, 0, 0));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.6), new THREE.MeshStandardMaterial({ roughness: 0.9, map: labelTexture(['HOGAR', 'DULCE HOGAR'], { w: 256, h: 180, bg: '#fff3c4', fg: '#ff5a4e', size: 44 }) }));
  art.position.z = 0.05; pic.add(art); g.add(pic);

  return { group: g, sofa, lamp, hinges, window: { x: wcx, y: wcy, z: WZ } };
}

// ---------------- Cielo ----------------
export function createSky() {
  const g = new THREE.Group();
  const clouds = [];
  const rnd = mulberry(5);
  const white = clayMat(0xffffff, 1);
  for (let i = 0; i < 12; i++) {
    const c = new THREE.Group();
    const n = 4 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) {
      const r = 0.5 + rnd() * 0.5;
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), white);
      m.position.set((k - n / 2) * 0.6, rnd() * 0.4, rnd() * 0.3);
      c.add(m);
    }
    c.userData = { x: (rnd() - 0.5) * 9, z: -2 - rnd() * 6, ph: rnd(), s: 0.6 + rnd() * 0.8 };
    g.add(c); clouds.push(c);
  }
  // Tejado de la casa (se aleja al principio del plano)
  const house = new THREE.Group();
  house.add(mesh(RB(5, 3, 3, 0.2), clayMat(0xffd27a), 0, -1.5, 0));
  const roof = mesh(new THREE.ConeGeometry(3.6, 1.8, 4), clayMat(0xd94a3a), 0, 0.9, 0);
  roof.rotation.y = Math.PI / 4; house.add(roof);
  g.add(house);
  return { group: g, clouds, house };
}

// ---------------- Espacio ----------------
export function createSpace() {
  const g = new THREE.Group();
  g.add(createStars());
  const earth = new THREE.Group();
  earth.position.set(0, -7.2, -7);
  earth.add(mesh(new THREE.SphereGeometry(6, 48, 32), clayMat(0x2f8cff, 0.75), 0, 0, 0, false));
  const rnd = mulberry(9);
  for (let i = 0; i < 14; i++) {
    const v = new THREE.Vector3(rnd() - 0.5, rnd() * 0.9 + 0.1, rnd() - 0.2).normalize();
    const land = mesh(new THREE.SphereGeometry(0.8 + rnd() * 1.4, 16, 12), clayMat(i % 4 ? 0x46c75a : 0xf2d06b, 0.9), 0, 0, 0, false);
    land.position.copy(v.multiplyScalar(5.75)); land.scale.set(1, 1, 0.35); land.lookAt(0, 0, 0);
    earth.add(land);
  }
  for (let i = 0; i < 6; i++) {
    const v = new THREE.Vector3(rnd() - 0.5, rnd() * 0.8 + 0.2, rnd() - 0.1).normalize();
    const cl = mesh(new THREE.SphereGeometry(0.6 + rnd() * 0.6, 12, 10), clayMat(0xffffff, 1), 0, 0, 0, false);
    cl.position.copy(v.multiplyScalar(6.1)); cl.scale.set(1.6, 1, 0.25); cl.lookAt(0, 0, 0); earth.add(cl);
  }
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(6.45, 48, 32), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.28, side: THREE.BackSide }));
  earth.add(atmo);
  g.add(earth);
  const moon = mesh(new THREE.SphereGeometry(0.6, 24, 16), clayMat(0xd9d4e8), -2.6, 4.2, -9, false);
  g.add(moon);

  // Satélite con ojo (nos mira)
  const sat = new THREE.Group();
  const gold = clayMat(0xffc23d, 0.45);
  sat.add(mesh(RB(0.7, 0.7, 0.9, 0.08), gold));
  for (const s of [-1, 1]) {
    const panel = mesh(new THREE.BoxGeometry(1.3, 0.55, 0.04), clayMat(0x3d6bff, 0.4), s * 1.05, 0, 0);
    sat.add(panel);
    const rod = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), clayMat(0x888888), s * 0.45, 0, 0);
    rod.rotation.z = Math.PI / 2; sat.add(rod);
  }
  const eyeG = new THREE.Group(); eyeG.position.set(0, 0, 0.5);
  eyeG.add(mesh(new THREE.SphereGeometry(0.26, 24, 16), clayMat(0xffffff, 0.3)));
  const satPupil = mesh(new THREE.SphereGeometry(0.12, 16, 12), clayMat(0x1d1720, 0.4), 0, 0, 0.2);
  satPupil.scale.z = 0.5; eyeG.add(satPupil);
  const satLid = mesh(new THREE.SphereGeometry(0.275, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), gold);
  eyeG.add(satLid);
  sat.add(eyeG);
  g.add(sat);
  return { group: g, earth, sat, satEye: eyeG, satPupil, satLid, moon };
}

// ---------------- OVNI con radar y alienígenas ----------------
export function createUFO() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 9, 40, 1, true), clayMat(0x5b3fa0, 0.95, { side: THREE.BackSide }));
  wall.position.set(0, 3, -1); wall.receiveShadow = true; g.add(wall);
  const floor = mesh(new THREE.CylinderGeometry(7, 7, 0.2, 40), clayMat(0x3a2a6b), 0, -0.1, -1, false);
  g.add(floor);
  // Ojos de buey
  for (const [x, y] of [[-2.6, 3.4], [0, 4.0], [2.6, 3.4]]) {
    const ring = mesh(new THREE.TorusGeometry(0.55, 0.12, 12, 28), clayMat(0xc0c0d8, 0.4), x, y, -5.6, false);
    const glass = mesh(new THREE.CircleGeometry(0.55, 28), new THREE.MeshBasicMaterial({ color: 0x0d0a2a }), x, y, -5.65, false);
    g.add(glass, ring);
  }
  // Consola
  const consoleMat = clayMat(0x2fd3b5, 0.7);
  g.add(mesh(RB(3.2, 1.0, 1.6, 0.2), consoleMat, 0, 0.5, 0.2));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: [0xff4d6d, 0xffe347, 0x5fe37a][i % 3] }), -1.3 + i * 0.12 + (i > 2 ? 1.9 : 0), 1.02, 0.85, false));
  // Pantalla de radar (textura dibujada cada fotograma)
  const rc = document.createElement('canvas'); rc.width = rc.height = 512;
  const radarTex = new THREE.CanvasTexture(rc); radarTex.colorSpace = THREE.SRGBColorSpace;
  const radar = new THREE.Group();
  radar.position.set(0, 1.12, 0.55);
  radar.scale.setScalar(0.82);
  radar.rotation.x = -0.55;
  const rim = mesh(new THREE.CylinderGeometry(0.86, 0.9, 0.12, 40), clayMat(0x1d1720), 0, 0, 0);
  rim.rotation.x = Math.PI / 2; radar.add(rim);
  const screen = new THREE.Mesh(new THREE.CircleGeometry(0.8, 48), new THREE.MeshBasicMaterial({ map: radarTex }));
  screen.position.z = 0.075; radar.add(screen);
  g.add(radar);

  // Alienígenas (diseño propio: gota verde, un ojo, antenas)
  const aliens = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(1.05 * s, 0.35, -0.9);
    const skin = clayMat(s < 0 ? 0x7dff6a : 0xb4ff4a, 0.8);
    const bodyM = mesh(new THREE.SphereGeometry(0.75, 32, 24), skin, 0, 1.3, 0); bodyM.scale.set(1, 1.35, 0.95);
    a.add(bodyM);
    const eye = new THREE.Group(); eye.position.set(0, 1.85, 0.55);
    eye.add(mesh(new THREE.SphereGeometry(0.34, 24, 16), clayMat(0xffffff, 0.3)));
    const pupil = mesh(new THREE.SphereGeometry(0.15, 16, 12), clayMat(0x1d1720, 0.4), 0, 0, 0.27); pupil.scale.z = 0.5;
    eye.add(pupil);
    const lid = mesh(new THREE.SphereGeometry(0.36, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin);
    eye.add(lid);
    a.add(eye);
    const mouth = mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20, Math.PI), clayMat(0x1d1720), 0, 1.35, 0.7);
    a.add(mouth);
    for (const k of [-1, 1]) {
      const ant = new THREE.Group(); ant.position.set(0.25 * k, 2.25, 0);
      ant.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), skin, 0, 0.3, 0));
      ant.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), clayMat(0xff4dd2), 0, 0.62, 0));
      ant.rotation.z = -k * 0.35; a.add(ant);
    }
    const armL = new THREE.Group(); armL.position.set(-0.7 * s, 1.2, 0.25);
    armL.add(mesh(new THREE.CapsuleGeometry(0.09, 0.45, 4, 10), skin, 0, -0.25, 0));
    a.add(armL);
    g.add(a);
    aliens.push({ group: a, eye, pupil, lid, mouth, arm: armL, side: s });
  }
  return { group: g, radar, radarCanvas: rc, radarTex, aliens };
}

export function drawRadar(ctx, t, { blip = 0.5, alert = false } = {}) {
  const S = 512, C = S / 2;
  ctx.fillStyle = '#062a17'; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(80,255,140,0.55)'; ctx.lineWidth = 4;
  for (let r = 60; r < C; r += 60) { ctx.beginPath(); ctx.arc(C, C, r, 0, 7); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(C, 0); ctx.lineTo(C, S); ctx.moveTo(0, C); ctx.lineTo(S, C); ctx.stroke();
  const a = t * 3.2;
  const gr = ctx.createConicGradient ? ctx.createConicGradient(a - 0.9, C, C) : null;
  if (gr) {
    gr.addColorStop(0, 'rgba(80,255,140,0)'); gr.addColorStop(0.14, 'rgba(80,255,140,0.55)'); gr.addColorStop(0.141, 'rgba(80,255,140,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(C, C, C, 0, 7); ctx.fill();
  }
  // Blip: el personaje acercándose como un proyectil
  const ang = -2.3, d = (1 - blip) * 210 + 20;
  const bx = C + Math.cos(ang) * d, by = C + Math.sin(ang) * d;
  for (let i = 6; i > 0; i--) {
    const dd = d + i * 16;
    ctx.fillStyle = ['#ff4d6d', '#ffa62b', '#ffe347', '#5fe37a', '#3ec7ff', '#a66bff'][i - 1];
    ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(C + Math.cos(ang) * dd, C + Math.sin(ang) * dd, 12 - i, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 22, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d1720'; ctx.beginPath(); ctx.arc(bx - 7, by - 4, 5, 0, 7); ctx.arc(bx + 7, by - 4, 5, 0, 7); ctx.fill();
  if (alert && Math.floor(t * 4) % 2 === 0) {
    ctx.fillStyle = '#ff3355'; ctx.font = '64px LuckiestGuy'; ctx.textAlign = 'center';
    ctx.fillText('¡ALERTA!', C, 120);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.ellipse(C - 80, C - 110, 120, 60, -0.5, 0, 7); ctx.fill();
}
