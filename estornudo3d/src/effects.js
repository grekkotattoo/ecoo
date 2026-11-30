// Materiales plastilina + efectos baratos y deterministas (todo es función del tiempo).
import * as THREE from 'three';

// Textura de "huellas" de plastilina generada una vez (relieve sutil)
let clayBump = null;
function getClayBump() {
  if (clayBump || typeof document === 'undefined') return clayBump;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  const rnd = mulberry(7);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 2 + rnd() * 9;
    const v = 110 + rnd() * 40;
    g.fillStyle = `rgba(${v},${v},${v},0.25)`;
    g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rnd()), rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  clayBump = new THREE.CanvasTexture(c);
  clayBump.wrapS = clayBump.wrapT = THREE.RepeatWrapping;
  clayBump.repeat.set(2, 2);
  return clayBump;
}

export function clayMat(color, rough = 0.82, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, bumpMap: getClayBump(), bumpScale: 0.6, ...opts });
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (i, s = 1) => mulberry(i * 9973 + s * 7919)();

export const RAINBOW = [0xff4d6d, 0xffa62b, 0xffe347, 0x5fe37a, 0x3ec7ff, 0xa66bff];

// ---------- Humo cartoon (pool de esferas) ----------
export function createSmoke(scene, n = 46) {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: RAINBOW[i % RAINBOW.length], roughness: 1, flatShading: false }));
    m.visible = false; scene.add(m); puffs.push(m);
  }
  let used = 0;
  return {
    reset() { used = 0; puffs.forEach((p) => (p.visible = false)); },
    // Ráfaga: age = segundos desde la explosión
    burst(age, origin, dir, count, seed, { speed = 3, size = 0.5, life = 1.6, spread = 1.0, palette = RAINBOW } = {}) {
      if (age < 0 || age > life + 0.2) return;
      for (let i = 0; i < count && used < puffs.length; i++) {
        const p = puffs[used++];
        const r1 = hash(i, seed), r2 = hash(i, seed + 1), r3 = hash(i, seed + 2), r4 = hash(i, seed + 3);
        const myLife = life * (0.6 + 0.4 * r4);
        const k = age / myLife;
        if (k > 1) continue;
        const v = new THREE.Vector3(dir.x + (r1 - 0.5) * spread, dir.y + (r2 - 0.5) * spread, dir.z + (r3 - 0.5) * spread).normalize();
        const dist = speed * myLife * (1 - Math.pow(1 - k, 3)) * (0.5 + r4);
        p.position.copy(origin).addScaledVector(v, dist);
        p.position.y += k * k * 0.6;
        const s = size * (0.6 + r1) * Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.6;
        p.scale.setScalar(Math.max(0.001, s));
        p.material.color.setHex(palette[(i + seed) % palette.length]);
        p.visible = true;
      }
    },
    // Puff suelto en una posición
    puff(pos, s, colorHex) {
      if (used >= puffs.length || s <= 0.001) return;
      const p = puffs[used++];
      p.position.copy(pos); p.scale.setScalar(s); p.material.color.setHex(colorHex); p.visible = true;
    },
  };
}

// ---------- Estela arcoíris: posiciones pasadas de una trayectoria ----------
export function createTrail(scene, n = 26) {
  const geo = new THREE.SphereGeometry(1, 14, 10);
  const balls = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: RAINBOW[i % 6], roughness: 0.6, emissive: RAINBOW[i % 6], emissiveIntensity: 0.25 }));
    m.visible = false; scene.add(m); balls.push(m);
  }
  return {
    hide() { balls.forEach((b) => (b.visible = false)); },
    // posFn(t) -> Vector3 ; dibuja la estela hacia atrás en el tiempo
    draw(t, posFn, { dt = 0.025, size = 0.32, minT = -Infinity, offset = null } = {}) {
      balls.forEach((b, i) => {
        const tt = t - (i + 1) * dt;
        if (tt < minT) { b.visible = false; return; }
        b.position.copy(posFn(tt));
        if (offset) b.position.add(offset);
        const k = 1 - i / balls.length;
        b.scale.setScalar(size * (0.35 + 0.65 * k));
        const c = RAINBOW[Math.floor(i / 2 + t * 12) % 6];
        b.material.color.setHex(c); b.material.emissive.setHex(c);
        b.visible = true;
      });
    },
  };
}

// ---------- Destellos (cosquilleo) ----------
export function createSparkles(parent, n = 10) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.35 : 1;
    i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(r, 0);
  }
  const geo = new THREE.ShapeGeometry(shape);
  const items = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xfff27a : 0xff9de0, side: THREE.DoubleSide, transparent: true }));
    m.visible = false; parent.add(m); items.push(m);
  }
  return {
    draw(age, center, life = 1.2, radius = 0.6, seed = 3) {
      items.forEach((m, i) => {
        const k = age / life;
        if (age < 0 || k > 1) { m.visible = false; return; }
        const a = hash(i, seed) * Math.PI * 2 + age * 3;
        const r = radius * (0.4 + 0.6 * hash(i, seed + 5)) * (0.5 + k);
        m.position.set(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r * 0.7 + k * 0.3, center.z + 0.1);
        m.scale.setScalar(0.09 * Math.sin(k * Math.PI) * (0.6 + hash(i, seed + 9)));
        m.rotation.z = age * 5 + i;
        m.visible = true;
      });
    },
    hide() { items.forEach((m) => (m.visible = false)); },
  };
}

// ---------- Estrellas ----------
export function createStars(n = 900, radius = 60) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const rnd = mulberry(42);
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, r = radius * (0.8 + rnd() * 0.2);
    const s = Math.sqrt(1 - u * u);
    pos.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
    const c = new THREE.Color().setHSL(0.55 + rnd() * 0.25, 0.6, 0.75 + rnd() * 0.25);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, sizeAttenuation: true }));
}

// ---------- Líneas de velocidad (cielo) ----------
export function createSpeedLines(parent, n = 18) {
  const geo = new THREE.BoxGeometry(0.05, 2.2, 0.05);
  const items = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
    parent.add(m); items.push(m);
  }
  return {
    draw(t, speed = 14, area = [7, 12], z = -1) {
      items.forEach((m, i) => {
        const x = (hash(i, 11) - 0.5) * area[0];
        const ph = (t * speed / area[1] + hash(i, 12)) % 1;
        m.position.set(x, area[1] / 2 - ph * area[1] + 2, z - hash(i, 13) * 3);
        m.visible = true;
      });
    },
    hide() { items.forEach((m) => (m.visible = false)); },
  };
}

// ---------- Señal de peligro cartoon ----------
export function createWarningSign() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const R = 0.9;
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    i ? s.lineTo(Math.cos(a) * R, Math.sin(a) * R) : s.moveTo(Math.cos(a) * R, Math.sin(a) * R);
  }
  const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.08, bevelSegments: 4 }), clayMat(0xffd400, 0.6));
  const border = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.04, bevelSegments: 2 }), clayMat(0x1d1720, 0.6));
  border.position.z = -0.06;
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.38, 6, 12), clayMat(0x1d1720, 0.5));
  bar.position.set(0, 0.0, 0.26);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), clayMat(0x1d1720, 0.5));
  dot.position.set(0, -0.38, 0.26);
  g.add(border, tri, bar, dot);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- Texto/etiquetas sobre plano (texturas canvas) ----------
export function labelTexture(lines, { w = 512, h = 256, bg = '#ffffff', fg = '#1d1720', font = 'LuckiestGuy', size = 90, stroke = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${size}px ${font}`;
  lines.forEach((ln, i) => {
    const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.05;
    if (stroke) { g.lineWidth = size * 0.14; g.strokeStyle = stroke; g.strokeText(ln, w / 2, y); }
    g.fillStyle = fg; g.fillText(ln, w / 2, y);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
