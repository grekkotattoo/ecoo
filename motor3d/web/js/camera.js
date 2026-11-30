// CameraRig cinematográfico: muelles amortiguados, Dolly Zoom (vértigo) y Camera Shake traumático.
import * as THREE from 'three';
import { Spring, Spring3, noise1 } from './core.js';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.pos = new Spring3(0, 1.5, 4, 40, 12); this.tgt = new Spring3(0, 1.5, 0, 40, 12);
    this.fov = new Spring(50, 40, 12); this.roll = new Spring(0, 40, 12);
    this.trauma = 0; this.shakeAmp = 0.12; this.shakeRot = 0.05; this.t = 0;
    this.dolly = null;
  }
  cut(p, t, fov = this.fov.value, roll = 0) { this.pos.set(...p); this.tgt.set(...t); this.fov.set(fov); this.roll.set(roll); this.dolly = null; }
  to(p, t, fov, k = 40, c = 12) { if (p) this.pos.setTarget(...p); if (t) this.tgt.setTarget(...t); if (fov != null) this.fov.target = fov; this.pos.config(k, c); this.tgt.config(k, c); }
  addTrauma(v) { this.trauma = Math.min(1.4, this.trauma + v); }
  // Dolly zoom: mantiene el tamaño del sujeto (ancho w en el plano de foco) mientras cambia el fov
  dollyZoom(subject, width, fovTo) { this.dolly = { subject: subject.clone(), width, }; this.fov.target = fovTo; }
  update(dt) {
    this.t += dt; this.pos.step(dt); this.tgt.step(dt); this.fov.step(dt); this.roll.step(dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.3);
    const cam = this.camera; const tg = new THREE.Vector3(this.tgt.x, this.tgt.y, this.tgt.z);
    let p = new THREE.Vector3(this.pos.x, this.pos.y, this.pos.z);
    if (this.dolly) { // recoloca a la distancia exacta para el fov actual
      const dir = p.clone().sub(this.dolly.subject).normalize();
      const d = this.dolly.width / (2 * Math.tan(THREE.MathUtils.degToRad(this.fov.value) / 2));
      p = this.dolly.subject.clone().addScaledVector(dir, d);
    }
    const s = this.trauma * this.trauma, t = this.t;
    p.x += noise1(t * 23, 11) * this.shakeAmp * s; p.y += noise1(t * 21, 12) * this.shakeAmp * s; p.z += noise1(t * 19, 13) * this.shakeAmp * s * 0.5;
    cam.position.copy(p); cam.fov = this.fov.value; cam.up.set(0, 1, 0); cam.lookAt(tg);
    cam.rotateZ(this.roll.value + noise1(t * 17, 14) * this.shakeRot * s);
    cam.rotateX(noise1(t * 15, 15) * this.shakeRot * s * 0.6);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
}
