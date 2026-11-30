// DIRECTOR: coreografía por planos. Cada golpe visual está anclado a un cue derivado de los timestamps reales.
import * as THREE from 'three';
import { Spring, Spring3, clamp, lerp, smooth, pulse, noise1, easeInCubic, easeOutCubic, mulberry32 } from './core.js';
import { Character } from './character.js';
import { RoomSet, SkySet, SpaceSet, UfoSet, ReentrySet, mugModel, shakeCup } from './sets.js';
import { CameraRig } from './camera.js';
import { clay, glossy, emissive } from './materials.js';

export const SIT = new THREE.Vector3(0, 0.7, -1.0);
export const CAM0 = { p: [0.35, 1.95, 3.2], t: [0, 1.62, -1.0], fov: 42 };

export class Director {
  constructor(tl, env, camera, post) {
    this.tl = tl; this.C = tl.cues; this.camera = camera; this.post = post;
    this.rig = new CameraRig(camera);
    this.room = new RoomSet(env); this.room.loopD = tl.duration;
    this.sky = new SkySet(env); this.space = new SpaceSet(env); this.ufo = new UfoSet(env); this.reentry = new ReentrySet(env);
    this.hero = new Character({ seed: 3 });
    this.mug = mugModel(); this.hero.arms[1].hand.add(this.mug); this.mugTilt = new Spring(0, 160, 6);
    this.aliens = [new Character({ alien: true, skin: '#6fd04f', iris: '#1d1d1d', seed: 7, scale: 0.78 }), new Character({ alien: true, skin: '#52b8a0', iris: '#5a1d6a', seed: 13, scale: 0.72 })];
    this.aliens.forEach((a, i) => { a.root.position.set(i ? 1.15 : -1.15, 0.5, -0.35); a.root.rotation.y = i ? -0.6 : 0.6; this.ufo.scene.add(a.root); a.sitPose(true); a.cup = shakeCup(); a.arms[i ? 0 : 1].hand.add(a.cup); a.cup.position.set(0, -0.05, 0.1); a.emotion('content', true); });
    this.heroVel = new THREE.Vector3(); this.heroPos = new THREE.Vector3().copy(SIT);
    this.rot = new Spring(0, 60, 9); // giro de volteo en reentrada
    this.post = post; this.fx = { ca: new Spring(0.0015, 120, 14), flash: 0, barrel: new Spring(0, 60, 14) };
    this.gauge = this.makeGauge(); this.camera.add(this.gauge.g);
    this.eyeLight = new THREE.PointLight('#ffffff', 1.2, 6, 2); this.camera.add(this.eyeLight); this.eyeLight.position.set(0.3, 0.2, 0);
    this.shot = null; this.scene = this.room.scene; this.rng = mulberry32(1234); this.flags = {};
    this.cloudSpeed = new Spring(60, 20, 9);
    this.enterShot('s1_main', 0);
  }
  makeGauge() {
    const g = new THREE.Group(); g.visible = false;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 48).rotateX(Math.PI / 2), clay('#d8382c', { clearcoat: 0.6 })); g.add(body);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.84, 48), clay('#fbf4e6')); face.position.z = 0.16; g.add(face);
    const red = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 32, 1, -0.35, 1.25), new THREE.MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff1a0a', emissiveIntensity: 0.6 })); red.position.z = 0.17; g.add(red);
    const grn = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 32, 1, 1.9, 1.6), clay('#46b04a')); grn.position.z = 0.17; g.add(grn);
    const ylw = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 32, 1, 0.9, 1.0), clay('#f2c037')); ylw.position.z = 0.17; g.add(ylw);
    const needle = new THREE.Group(); needle.position.z = 0.2; g.add(needle);
    const nm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.03), clay('#1a1a1a')); nm.position.y = 0.33; needle.add(nm);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), glossy('#222')); hub.position.z = 0.2; g.add(hub);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.3), glossy('#ffffff', { transparent: true, opacity: 0.18, roughness: 0.02 })); glass.position.z = 0.16; g.add(glass);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.25, 16), glossy('#c0c0c0', { metalness: 1, roughness: 0.2 })); cap.position.y = 1.08; g.add(cap);
    return { g, needle, glass, scale: new Spring(0, 220, 11), ang: new Spring(2.4, 90, 8), burst: -1 };
  }
  setScene(set) { this.scene = set.scene; set.scene.add(this.camera); }
  placeHero(set, pos) { set.scene.add(this.hero.root); this.heroPos.copy(pos); this.hero.root.position.copy(pos); }
  enterShot(id, t) {
    this.shot = id; this.shotStart = t; const C = this.C, H = this.hero, R = this.room;
    const cut = (p, tg, fov, roll = 0) => this.rig.cut(p, tg, fov, roll);
    this.hero.root.rotation.set(0, 0, 0); this.hero.root.scale.setScalar(1); this.hero.root.visible = true; this.rig.dolly = null; this.fx.barrel.target = 0;
    switch (id) {
      case 's1_main':
        this.setScene(R); this.placeHero(R, SIT); H.rest(); this.mug.visible = true; R.mugFree.visible = false;
        R.resetCeiling(); R.setCracks(0); R.explosion.smoke.visible = true; R.puffs.clear(); R.debris.clear(); R.dustFall.clear(); R.painting.rotation.z = 0.13; this.gauge.g.visible = false;
        cut(CAM0.p, CAM0.t, CAM0.fov); break;
      case 's2_close':
        this.setScene(R); this.placeHero(R, SIT); cut([0.3, 2.2, 1.25], [0, 2.05, -0.6], 56, -0.07); this.fx.barrel.set(0.22); this.fx.barrel.target = 0.22;
        H.emotion('effort'); break;
      case 's3_boom':
        this.setScene(R); this.placeHero(R, SIT); this.gauge.g.visible = false; cut([0.2, 1.25, 3.7], [0, 1.75, -1.0], 52); this.fx.barrel.set(0.05);
        break;
      case 's3_ceiling':
        this.setScene(R); R.explosion.smoke.visible = false; R.puffs.clear(); cut([1.3, 1.1, 2.4], [0, 4.0, -1.0], 56, 0.1); this.heroPos.set(SIT.x, 2.0, SIT.z); this.heroVel.set(0, 8, 0); H.root.position.copy(this.heroPos); break;
      case 's3_sky': {
        const S = this.sky; this.setScene(S); S.groundG.visible = false; this.placeHero(S, new THREE.Vector3(0, 24, 0)); this.heroVel.set(0, 34, 0);
        cut([3.0, 21.5, 6.2], [0, 25, 0], 50, 0.06); S.flame.mesh.visible = true; S.lines.mesh.visible = true; S.sun.target.position.set(0, 24, 0);
        H.emotion('shock'); H.pose({ armLX: 0.1, armLZ: 0.15, elbowL: 0, armRX: 0.1, armRZ: -0.15, elbowR: 0, legLX: 0, legRX: 0, kneeL: 0, kneeR: 0 }); this.mug.visible = false; H.sweatRate = 0; H.clearSweat(); H.shake = 0.6; break; }
      case 's3_house': {
        const S = this.sky; this.setScene(S); S.groundG.visible = true; S.flame.mesh.visible = false; S.lines.mesh.visible = false; S.trail.clear(); H.root.visible = false;
        S.sun.target.position.set(0, 0, 0); S.sun.position.set(20, 40, 25); const sh = S.sun.shadow.camera; sh.left = sh.bottom = -20; sh.right = sh.top = 20; sh.far = 120; sh.updateProjectionMatrix();
        S.skyDome.material.uniforms.uDark.value = 0;
        for (let k = 0; k < 120; k++) { this.houseSmoke(1 / 30); S.smoke.step(1 / 30, 0.4, 1.2); }
        cut([16, 26, 30], [0, 4, 0], 38, 0); this.rig.to([12, 22, 25], [0, 4.5, 0], 36, 4, 4); break; }
      case 's4_orbit': {
        const S = this.space; H.root.visible = true; this.setScene(S); this.placeHero(S, new THREE.Vector3(0, 0, 0)); H.rest(); H.emotion('disappointed', true);
        H.pose({ armLX: -0.4, armLZ: 1.1, elbowL: -0.6, armRX: -0.3, armRZ: -1.2, elbowR: -0.5, legLX: -0.6, legRX: -0.3, kneeL: 0.9, kneeR: 0.7, lean: 0.1 }, true);
        H.snap('heat', 0.25); this.mug.visible = false; cut([0.5, 0.95, 5.2], [0, 1.0, 0], 38); this.rig.to([0.25, 1.05, 3.9], [0, 1.15, 0], 38, 2.5, 3.5); break; }
      case 's5_ufo': {
        const U = this.ufo; this.setScene(U); U.scene.add(H.root); H.root.visible = false; H.rest(); H.emotion('shock', true); this.mug.visible = false;
        cut([0, 1.8, 3.4], [0, 1.72, -2.5], 56); this.rig.to([0, 1.7, 3.0], [0, 1.7, -2.5], 54, 3, 4); break; }
      case 's6_fall': {
        const E = this.reentry; H.root.visible = true; this.setScene(E); this.placeHero(E, new THREE.Vector3(0, 0, 0)); H.rest(); this.mug.visible = false;
        this.rot.set(Math.PI); this.heroPos.set(0, 0.9, 0); H.root.position.copy(this.heroPos); H.pose({ lidL: 0.05, lidR: 0.05, mouthOpen: 0.3, armLZ: 2.6, armRZ: -2.6, armLX: 0, armRX: 0, elbowL: 0, elbowR: 0, legLX: 0.2, legRX: -0.2, kneeL: 0, kneeR: 0 }, true); H.blinkOverride = true;
        H.snap('heat', 0.9); this.cloudSpeed.set(70);
        cut([2.3, -0.9, 3.4], [0, -0.1, 0], 46, -0.12); break; }
      case 's6_hole':
        this.setScene(R); this.placeHero(R, new THREE.Vector3(SIT.x, 5.6, SIT.z)); H.root.rotation.set(0, 0, 0); R.setCracks(0); R.debris.clear(); R.dustFall.clear(); R.puffs.clear();
        R.cushions.forEach((c) => { c.m.scale.set(1, 1, 1); c.m.position.y = c.y0; }); R.painting.rotation.z = 0.13;
        H.sitPose(); H.emotion('shock'); H.snap('inflate', 0.1); H.snap('heat', 0.4);
        cut([0.55, 1.35, 0.95], [0, 4.1, -1.0], 64, -0.08); this.heroVel.set(0, -6, 0); break;
      case 's6_land':
        this.setScene(R); this.placeHero(R, new THREE.Vector3(SIT.x, SIT.y + 2.6, SIT.z)); cut(CAM0.p, CAM0.t, CAM0.fov); this.fx.barrel.set(0);
        R.mugFree.visible = true; R.mugFree.position.set(0.35, 4.6, -0.55); R.mugFree.rotation.set(0.6, 0, 0.8); this.mug.visible = false; H.sitPose(); H.emotion('shock'); H.blinkOverride = false; break;
    }
  }
  houseSmoke(dt) { const S = this.sky; this.acc = (this.acc || 0) + dt * 22; while (this.acc >= 1) { this.acc -= 1; S.smoke.emit(new THREE.Vector3(0, 6.7, 0), new THREE.Vector3(0.4, 4.5, 0.2), 1.1, 3.2, 0.5); } }
  // -------- paso de simulación (determinista) --------
  step(t, dt) {
    const shot = this.tl.shots.find((s) => t >= s.start && t < s.end) || this.tl.shots[this.tl.shots.length - 1];
    if (shot.id !== this.shot) this.enterShot(shot.id, t);
    const C = this.C, H = this.hero, R = this.room, lt = t - this.shotStart;
    const fired = (name, at) => { const k = name; if (!this.flags[k] && t >= at) { this.flags[k] = true; return true; } return false; };
    let flash = 0; H.blinkOverride = false;
    switch (this.shot) {
      case 's1_main': {
        // subgrave → el trasero se infla y lo levanta
        if (fired('s1rumble', C['s1.lift'])) { H.set('glutes', 0.55); this.rig.addTrauma(0.45); H.kickSquash(-2.5); this.mugTilt.kick(6); }
        if (fired('s1shock', C['s1.lift'] + 0.25)) { H.emotion('shock'); H.set('pupil', 0.08); }
        const lift = clamp(H.p.glutes.value) * 0.32; this.heroPos.set(SIT.x, SIT.y + lift, SIT.z);
        if (fired('s1terror', C['s1.terror'] - 0.08)) { H.emotion('panic'); H.set('pupil', 0.05); H.pose({ armLZ: 1.3, armRZ: -1.0, elbowL: -1.2, armRX: -0.8 }); this.mugTilt.kick(-9);
          this.rig.dollyZoom(new THREE.Vector3(0, 2.0, -0.5), 3.0, 74); this.rig.fov.k = 26; this.rig.fov.c = 10; }
        if (fired('s1terrorOut', C['s1.terror'] + 1.0)) { this.rig.fov.target = CAM0.fov; this.rig.fov.k = 12; this.rig.fov.c = 7; H.pose({ armLZ: 0.35, armRZ: -0.3, elbowL: -0.9, armRX: -0.55 }); H.emotion('shock'); }
        if (fired('s1terrorEnd', C['s1.terror'] + 2.0)) { this.rig.dolly = null; const cp = this.camera.position; this.rig.pos.set(cp.x, cp.y, cp.z); this.rig.to(CAM0.p, CAM0.t, CAM0.fov, 10, 7); }
        if (fired('s1fatal', C['s1.fatal'] - 0.1)) { H.pose({ mouthOpen: 0.05, smile: -0.06, lidL: 1.15, lidR: 1.15, gazeX: 0, gazeY: 0.05, browL: 0.1, browR: 0.1 }); H.kickSquash(1.6); this.rig.to([0.25, 2.0, 2.4], [0, 1.85, -1.0], 40, 30, 11); }
        if (fired('s1estor', C['s1.estornudas'] - 0.05)) { H.set('glutes', 1.0); H.kickSquash(-4); this.rig.addTrauma(0.7); this.fx.ca.kick(0.08); H.emotion('panic'); H.set('pupil', 0.05); this.mugTilt.kick(12);
          R.cushions.forEach((c, i) => { c.kick = 1; }); this.rig.to([0.3, 2.05, 1.9], [0, 1.95, -1.0], 36, 50, 10); }
        if (fired('s1atras', C['s1.atras'] - 0.1)) { H.set('twist', -0.55); H.set('gazeX', -1.2); H.set('lean', 0.12); H.pose({ browAngL: 0.3, browAngR: -0.2, mouthOpen: 0.3 }); }
        H.shake = t > C['s1.estornudas'] ? 0.6 : (t < 1.2 && t > 0.1 ? 0.5 : 0);
        break;
      }
      case 's2_close': {
        const k = clamp((t - C['s2.start']) / (C['s2.gravedad'] - C['s2.start']));
        H.set('heat', k * 2.05); H.sweatRate = 2 + k * 9; H.shake = 0.3 + k * 1.8; H.set('glutes', 0.35 - k * 0.6); H.set('cheek', 0.3 + k * 0.7);
        H.set('lidL', 0.5 + 0.12 * Math.sin(t * 9)); H.set('lidR', 0.62); H.set('pupil', 0.1); H.set('mouthOpen', 0.25 + k * 0.35); H.set('lean', 0.05 + k * 0.08);
        this.heroPos.set(SIT.x, SIT.y + 0.12 - k * 0.1, SIT.z); this.rig.addTrauma(dt * (0.3 + k * 1.2));
        if (fired('s2cos', C['s2.cosquilleo'])) { H.p.nose.kick(14); H.p.browL.kick(3); H.set('gazeX', 0.3); H.set('gazeY', -0.5); }
        if (t > C['s2.cosquilleo'] && t < C['s2.cosquilleo'] + 0.8) H.p.nose.kick(Math.sin(t * 70) * 3);
        if (fired('s2pres', C['s2.presion'] - 0.05)) { this.gauge.g.visible = true; this.gauge.scale.target = 1; this.gauge.scale.kick(10); this.rig.addTrauma(0.3); H.set('gazeX', 0); H.set('gazeY', 0); }
        const gk = clamp((t - C['s2.presion']) / (C['s2.gravedad'] - C['s2.presion']));
        this.gauge.ang.target = lerp(1.2, -0.75, gk) + Math.sin(t * 40) * 0.05 * gk;
        R.setCracks(clamp((t - C['s2.presion'] + 0.2) / (C['s2.gravedad'] - C['s2.presion'] + 0.3)));
        R.painting.rotation.z = 0.13 + Math.sin(t * 31) * 0.04 * k + k * 0.25;
        if (t > C['s2.cancelar'] && this.rng() < 0.5) R.dustFall.emit(new THREE.Vector3((this.rng() - 0.5) * 2.2, 3.9, -1.4 + (this.rng() - 0.5)), new THREE.Vector3(0, -0.5, 0), 0.035, 1.6, 0.4);
        if (fired('s2canc', C['s2.cancelar'])) { this.rig.addTrauma(0.4); this.fx.ca.kick(0.05); }
        if (fired('s2grav', C['s2.gravedad'])) { this.gauge.burst = t; this.gauge.ang.kick(-40); this.gauge.scale.kick(14); this.rig.addTrauma(0.8); this.fx.ca.kick(0.12); H.pose({ lidL: 1.25, lidR: 1.25, pupil: 0.05 }); flash = 0.15; }
        R.cushions.forEach((c) => { c.m.position.y = c.y0 + noise1(t * 30 + c.x * 10, 5) * 0.012 * k; });
        this.rig.roll.target = -0.07 + Math.sin(t * 1.3) * 0.03;
        this.rig.trauma = Math.max(this.rig.trauma, 0.12 + k * 0.5); this.rig.to([0.3 - k * 0.1, 2.2, 1.25 - k * 0.25], [0, 2.05, -0.6], 56 - k * 4, 8, 6);
        break;
      }
      case 's3_boom': {
        const a = C['s3.anticip'], b = C['s3.boom'];
        if (t < a) { H.set('heat', 2); H.shake = 2; H.sweatRate = 18; this.rig.addTrauma(dt * 1.5); }
        if (fired('s3ant', a)) { H.shake = 0; H.set('squash', 0.68); H.set('inflate', 0.35); H.pose({ lidL: 0, lidR: 0, mouthOpen: 0.02, browAngL: 0.5, browAngR: 0.5, cheek: 1.2 }); H.sweatRate = 0; this.rig.to([0.15, 1.3, 3.2], [0, 1.6, -1.0], 48, 40, 12); }
        if (t >= a && t < b) { H.shake = 0.4; }
        if (fired('s3boom', b)) {
          R.explosion.trigger(new THREE.Vector3(0, -0.2, 0.3)); flash = 0.55; this.rig.addTrauma(1.3); this.fx.ca.kick(0.35);
          H.set('squash', 1); H.p.squash.set(1.7); H.set('inflate', 0); H.emotion('shock'); H.set('pupil', 0.05); H.shake = 0;
          H.pose({ armLZ: 0.2, armRZ: -0.2, armLX: 0.3, armRX: 0.3, elbowL: 0, elbowR: 0, legLX: 0, legRX: 0, kneeL: 0, kneeR: 0 });
          this.heroVel.set(0, 2.0, 0); this.mug.visible = false; R.mugFree.visible = true; R.mugFree.position.set(0.4, 1.5, -0.5);
          for (let i = 0; i < 30; i++) R.puffs.emit(new THREE.Vector3(0, 0.6, -1.0), new THREE.Vector3((this.rng() - 0.5) * 9, this.rng() * 3, (this.rng() - 0.2) * 7), 0.35, 2.4, 0.6);
          R.cushions.forEach((c) => { c.kick = 2; });
          this.rig.to([0.2, 1.6, 3.9], [0, 3.2, -1.0], 58, 30, 10);
        }
        if (t >= b) { this.heroVel.y += 14 * dt; this.heroPos.addScaledVector(this.heroVel, dt); R.flame.mesh.visible = true; R.flame.mesh.position.set(this.heroPos.x, this.heroPos.y + 0.05, this.heroPos.z - 0.2); R.flame.step(dt, clamp(1 - (t - b) / 0.5)); }
        if (R.mugFree.visible) { R.mugFree.position.y += dt * 2; R.mugFree.rotation.z += dt * 8; R.mugFree.rotation.x += dt * 5; }
        break;
      }
      case 's3_ceiling': {
        this.heroVel.y += 30 * dt; this.heroPos.addScaledVector(this.heroVel, dt); R.flame.mesh.position.set(this.heroPos.x, this.heroPos.y + 0.05, this.heroPos.z - 0.2); R.flame.step(dt, 0.6);
        if (this.heroPos.y > 3.4 && fired('punch', 0)) { R.punchHole(this.heroPos.x, this.heroPos.z - 0.1); R.debris.burst(new THREE.Vector3(0, 3.95, -1.0), 40, 5, 0.16, -0.4); this.rig.addTrauma(0.8); this.fx.ca.kick(0.15); flash = 0.25;
          for (let i = 0; i < 26; i++) R.puffs.emit(new THREE.Vector3(0, 3.9, -1.0), new THREE.Vector3((this.rng() - 0.5) * 5, -this.rng() * 2, (this.rng() - 0.5) * 5), 0.4, 2.2, 1.0); }
        H.p.squash.target = 1.35; R.mugFree.visible = false;
        break;
      }
      case 's3_sky': {
        const S = this.sky; const mach = C['s3.mach'];
        if (fired('s3mach', mach - 0.05)) { S.mach.trigger(); this.heroVel.y = 75; this.rig.addTrauma(1.0); this.fx.ca.kick(0.25); flash = 0.35; H.p.squash.set(1.6); }
        if (fired('s3felic', C['s3.sky'] + 0.25)) { H.emotion('shock'); }
        if (fired('s3nasa', C['s3.nasa'])) { H.emotion('content'); H.pose({ smile: 0.09, mouthOpen: 0.25, armRX: -1.6, armRZ: -0.4, elbowR: -0.3 }); }
        if (fired('s3pero', C['s3.nasa'] + 1.2)) { H.emotion('panic'); H.pose({ armRX: 0.1, armRZ: -0.15, elbowR: 0 }); }
        this.heroVel.y = Math.min(this.heroVel.y + 5 * dt, 90); this.heroPos.addScaledVector(this.heroVel, dt);
        H.set('squash', 1.25); H.set('cheek', 0.6 + Math.sin(t * 38) * 0.5); H.set('mouthOpen', H.p.mouthOpen.target);
        const hp = this.heroPos; S.flame.mesh.position.set(hp.x, hp.y + 0.12, hp.z - 0.3); S.flame.step(dt, 1); S.mach.group.position.set(hp.x, hp.y + 0.8, hp.z);
        if (this.rng() < 0.9) S.trail.emit(new THREE.Vector3(hp.x, hp.y - 1.6, hp.z - 0.3), new THREE.Vector3(0, -6, 0), 0.45, 1.4, 0.3);
        S.lines.step(dt, hp, this.heroVel.y / 40, -1);
        const alt = clamp((hp.y - 24) / 600); S.skyDome.material.uniforms.uDark.value = alt * 0.6;
        S.sun.target.position.copy(hp); S.sun.position.set(hp.x + 8, hp.y + 14, hp.z + 10);
        this.rig.cut([hp.x + 3.0 + Math.sin(lt * 0.8) * 0.5, hp.y - 2.2, 6.0], [hp.x, hp.y + 1.0, 0], this.rig.fov.value, this.rig.roll.value); this.rig.fov.target = this.heroVel.y > 60 ? 62 : 50; this.rig.trauma = Math.max(this.rig.trauma, 0.4);
        break;
      }
      case 's3_house': { this.houseSmoke(dt); break; }
      case 's4_orbit': {
        const S = this.space;
        H.root.rotation.set(Math.sin(lt * 0.35) * 0.08, Math.sin(lt * 0.25) * 0.15, Math.sin(lt * 0.3) * 0.12);
        this.heroPos.set(Math.sin(lt * 0.4) * 0.05, Math.sin(lt * 0.6) * 0.08, 0);
        H.set('armLZ', 1.1 + Math.sin(lt * 0.9) * 0.15); H.set('armRZ', -1.2 + Math.sin(lt * 0.8 + 1) * 0.15); H.set('kneeL', 0.9 + Math.sin(lt * 0.7) * 0.2);
        if (fired('s4tierra', C['s4.tierra'])) { H.set('gazeY', -0.8); H.set('gazeX', 0.2); }
        if (fired('s4back', C['s4.tierra'] + 0.8)) { H.set('gazeY', 0.05); H.set('gazeX', 0); H.emotion('disappointed'); }
        if (fired('s4dig', C['s4.dignidad'])) { H.kickSquash(-1.6); H.pose({ lidL: 0.35, lidR: 0.35, smile: -0.09, browAngL: -0.3, browAngR: -0.35 }); this.rig.to([0.15, 1.1, 3.2], [0, 1.2, 0], 34, 6, 5); }
        // sofá quemado y taza a la deriva
        const k = (t - C['s4.start']) / (C['s4.end'] - C['s4.start']);
        S.sofaChunk.position.set(lerp(-3.2, 3.0, k), 0.15 + Math.sin(lt) * 0.1, 1.1); S.sofaChunk.rotation.set(lt * 0.3, lt * 0.5, lt * 0.2);
        if (this.rng() < 0.15) S.puffs.emit(S.sofaChunk.position.clone().add(new THREE.Vector3(0.5, 0, 0)), new THREE.Vector3(-0.2, 0.3, 0), 0.12, 2.5, 0.1);
        S.mug.position.set(lerp(2.6, -2.2, k), 2.15 + Math.sin(lt * 0.7) * 0.15, -1.2); S.mug.rotation.set(lt * 0.6, lt * 0.4, lt * 0.9);
        S.coffeeBlob.position.copy(S.mug.position).add(new THREE.Vector3(0.35 + Math.sin(lt * 2) * 0.05, 0.1, 0.1)); S.coffeeBlob.scale.set(1 + Math.sin(lt * 5) * 0.2, 1 - Math.sin(lt * 5) * 0.15, 1);
        const ks = clamp((t - (C['s4.familia'] - 0.3)) / (C['s4.end'] - C['s4.familia'] + 0.2));
        S.sign.scale.setScalar(0.6); S.sign.position.set(lerp(2.6, 0.95, easeOutCubic(ks)), lerp(1.0, 1.45, ks), 0.4); S.sign.rotation.set(0.1, -0.35 + ks * 0.2, -0.12 + Math.sin(lt * 0.8) * 0.1);
        if (fired('s4pull', C['s4.familia'] - 0.2)) this.rig.to([0.35, 1.2, 4.6], [0.35, 1.3, 0], 40, 5, 5);
        if (fired('s4fam', C['s4.familia'] + 0.3)) { H.set('gazeX', 0.7); H.set('gazeY', 0.3); }
        if (fired('s4alq', C['s4.alquiler'])) { H.pose({ gazeX: 0.55, gazeY: 0.45, lidL: 1.15, lidR: 1.15, mouthOpen: 0.45, browL: 0.1, browR: 0.1 }); H.kickSquash(2); }
        break;
      }
      case 's5_ufo': {
        const U = this.ufo, sm = C['s5.smack'];
        // blip del radar (el personaje pasando)
        const bk = clamp((t - C['s5.start']) / (sm - C['s5.start']));
        U.radarMat.uniforms.uBlip.value.set(lerp(-0.85, 0.0, bk), lerp(0.85, 0.15, bk) - Math.max(0, t - sm) * 0.35);
        U.radarMat.uniforms.uHit.value = pulse(t, sm + 0.05, 0.12);
        if (fired('s5smack', sm)) { H.root.visible = true; H.rest(); H.emotion('shock', true); H.pose({ armLZ: 2.0, armRZ: -2.0, armLX: -0.3, armRX: -0.3, elbowL: -0.4, elbowR: -0.4, legLX: -0.3, legRX: 0.2 }, true); this.rig.addTrauma(0.55); this.fx.ca.kick(0.12); flash = 0.12; }
        if (t >= sm) { const st = t - sm; const slide = st < 0.9 ? st * 0.15 : 0.135 + (st - 0.9) * (st - 0.9) * 2.4;
          this.heroPos.set(0.05, 1.3 - slide, -3.86); H.root.rotation.set(0, 0, Math.min(0.5, st * 0.25));
          const sq = st < 0.08 ? st / 0.08 : 1; H.root.scale.set(1 + 0.32 * sq, 1 + 0.12 * sq, 1 - 0.62 * sq);
          H.set('mouthOpen', 0.6); H.set('mouthWide', 1.6); H.set('cheek', 1.3);
          if (st > 2.6) H.root.visible = false; }
        // alienígenas
        const [a1, a2] = this.aliens;
        if (fired('s5look', sm + 0.08)) { a1.set('twist', 0.55); a2.set('twist', -0.55); a1.emotion('shock'); a2.emotion('shock'); a1.kickSquash(3); a2.kickSquash(3); }
        if (fired('s5back', sm + 1.3)) { a1.set('twist', -0.15); a2.set('twist', 0.15); a1.emotion('content'); a2.emotion('disappointed'); }
        if (fired('s5cta', C['s5.comentarios'] - 0.2)) { a1.set('twist', -0.5); a1.pose({ gazeX: 0, gazeY: 0, browL: 0.08, browAngR: 0.3, smile: 0.08, mouthOpen: 0.3 }); a1.set('armRX', -1.0); }
        if (fired('s5asc', C['s5.ascensor'])) { a1.emotion('shock'); a1.set('twist', 0.2); a2.set('twist', -0.2); }
        if (fired('s5nav', C['s5.navidad'])) { a2.emotion('panic'); a1.emotion('panic'); a1.kickSquash(2); a2.kickSquash(2); }
        const sip = (a, at, side) => { const s = clamp(1 - Math.abs(t - at) / 0.6); a.set(side ? 'armLX' : 'armRX', lerp(-0.2, -1.5, s)); a.set(side ? 'elbowL' : 'elbowR', lerp(-0.9, -1.4, s)); if (s > 0.6) a.set('mouthOpen', 0.12); };
        sip(a1, C['s5.comentarios'] + 0.8, false); sip(a2, C['s5.letal'] + 0.3, true); sip(a1, C['s5.ascensor'] + 0.7, false);
        this.aliens.forEach((a, i) => { a.step(dt); a.root.position.y = 0.5 + Math.sin(t * 2 + i) * 0.005; });
        break;
      }
      case 's6_fall': {
        const E = this.reentry, sn = C['s6.sneeze'];
        H.blinkOverride = true;
        if (fired('s6open', C['s6.eyesopen'])) { H.emotion('shock'); H.pose({ lidL: 1.25, lidR: 1.25, pupil: 0.06 }); H.p.lidL.kick(20); H.p.lidR.kick(20); this.fx.ca.kick(0.06); }
        if (t > C['s6.otro'] && t < C['s6.inhale']) { H.p.nose.kick(Math.sin(t * 80) * 4); H.set('glutes', 0.25 + Math.sin(t * 45) * 0.2); H.shake = 0.8; }
        if (fired('s6inh', C['s6.inhale'])) { this.rot.target = 0; H.emotion('inhale'); H.set('inflate', 1.0); H.set('glutes', 0.6); H.pose({ armLZ: 1.6, armRZ: -1.6, legLX: -1.45, legRX: -1.45, kneeL: 1.35, kneeR: 1.35 }); this.cloudSpeed.target = 25; }
        if (fired('s6sn', sn)) { E.explosion.group.position.set(0, -1.5, 0); E.explosion.trigger(new THREE.Vector3(0, -1, 0)); flash = 0.45; this.rig.addTrauma(1.2); this.fx.ca.kick(0.3);
          H.set('inflate', 0); H.p.squash.set(0.55); H.emotion('shock'); H.shake = 0; this.cloudSpeed.target = -18; this.cloudSpeed.k = 60; }
        this.rot.step(dt); H.root.rotation.z = this.rot.value; const th = this.rot.value; this.heroPos.set(0.9 * Math.sin(th), -0.9 * Math.cos(th), 0);
        // plasma de reentrada en el lado de avance (cabeza) mientras cae boca abajo
        const plasmaI = t < C['s6.inhale'] ? 1 : clamp(1 - (t - C['s6.inhale']) / 0.4);
        E.plasma.mesh.position.set(0, -1.15, 0); E.plasma.step(dt, plasmaI); E.sparks.step(dt, new THREE.Vector3(0, -1.0, 0), plasmaI * 90, new THREE.Vector3(0, 9, 0));
        E.thrust.mesh.position.set(0, -0.95, -0.1); E.thrust.step(dt, t >= sn ? clamp(1.3 - (t - sn) / 0.35) : 0);
        this.cloudSpeed.step(dt); E.clouds.children.forEach((c) => { c.position.y += this.cloudSpeed.value * dt; if (c.position.y > 60) c.position.y -= 120; if (c.position.y < -60) c.position.y += 120; });
        E.lines.mesh.visible = true; E.lines.step(dt, new THREE.Vector3(0, 0, 0), Math.abs(this.cloudSpeed.value) / 60, Math.sign(this.cloudSpeed.value) || 1);
        if (this.rng() < 0.7) E.trail.emit(new THREE.Vector3(0, 1.2, -0.2), new THREE.Vector3(0, this.cloudSpeed.value * 0.3, 0), 0.4, 1.0, 0.4);
        H.set('heat', t < C['s6.inhale'] ? 0.9 : 0.4); this.rig.trauma = Math.max(this.rig.trauma, 0.35);
        this.rig.roll.target = -0.12 + this.rot.value * 0.03;
        break;
      }
      case 's6_hole': {
        const k = clamp(lt / (C['s6.land'] - C['s6.hole']));
        this.heroVel.y = lerp(-7, -3.2, k); this.heroPos.addScaledVector(this.heroVel, dt);
        R.flame.mesh.visible = true; R.flame.mesh.position.set(this.heroPos.x, this.heroPos.y + 0.05, this.heroPos.z - 0.2); R.flame.step(dt, 0.6 * (1 - k));
        if (this.rng() < 0.6) R.puffs.emit(new THREE.Vector3(0, 4.15, -1.0), new THREE.Vector3((this.rng() - 0.5) * 2, -1.5, (this.rng() - 0.5) * 2), 0.3, 1.2, 0.8);
        break;
      }
      case 's6_land': {
        const L0 = C['s6.land'], tl = t - L0, landAt = 0.32, end = this.tl.duration;
        R.flame.mesh.visible = false;
        if (tl < landAt) { const k = tl / landAt; this.heroPos.set(SIT.x, SIT.y + 2.6 * (1 - easeInCubic(k)), SIT.z); }
        else this.heroPos.copy(SIT);
        if (fired('s6land', L0 + landAt)) { H.p.squash.set(0.62); H.p.squash.vel = 0; this.rig.addTrauma(0.35); R.cushions.forEach((c) => { c.kick = 1.5; }); H.emotion('shock');
          for (let i = 0; i < 18; i++) R.puffs.emit(new THREE.Vector3((this.rng() - 0.5) * 1.6, 0.6, -1.0), new THREE.Vector3((this.rng() - 0.5) * 4, this.rng() * 1.2, this.rng() * 2), 0.18, 0.9, 0.3); }
        // la taza cae justo en su mano
        const mk = clamp((tl - 0.08) / 0.5); const hand = new THREE.Vector3(); this.mug.getWorldPosition(hand);
        if (R.mugFree.visible) { R.mugFree.position.lerpVectors(new THREE.Vector3(0.35, 4.6, -0.55), hand, easeInCubic(mk)); R.mugFree.rotation.set(0.6 * (1 - mk), 0, 0.8 * (1 - mk)); }
        if (fired('s6mug', L0 + 0.58)) { R.mugFree.visible = false; this.mug.visible = true; this.mugTilt.kick(10); H.kickSquash(-1); }
        if (fired('s6calm', L0 + 0.7)) { H.emotion('calm'); H.sitPose(); }
        // convergencia exacta al fotograma 0 (bucle perfecto)
        const rem = end - t;
        if (rem < 0.3) H.blinkOverride = true;
        if (rem < 0.5) { const w = 1 - rem / 0.5; R.puffs.p.forEach((q) => { q.life = Math.min(q.life, q.age + rem); });
          for (const k in H.p) { const s = H.p[k]; s.k = Math.max(s.k, 400 * w); s.c = 2 * Math.sqrt(s.k); } this.rig.trauma *= (1 - w); }
        if (rem < 1.5 / 30) { H.rest(); this.rig.cut(CAM0.p, CAM0.t, CAM0.fov); this.rig.trauma = 0; R.puffs.clear(); this.mugTilt.set(0); R.cushions.forEach((c) => c.sq && c.sq.set(1)); }
        break;
      }
    }
    // cojines con muelle (deformación)
    R.cushions.forEach((c) => { c.sq = c.sq || new Spring(1, 180, 7); if (c.kick) { c.sq.kick(-c.kick * 4); c.kick = 0; } c.sq.step(dt); const s = c.sq.value; c.m.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); });
    // personaje
    this.hero.root.position.copy(this.heroPos);
    this.hero.step(dt);
    this.mugTilt.step(dt);
    this.hero.root.updateMatrixWorld(true);
    if (this.mug.visible) { const q = new THREE.Quaternion(); this.mug.parent.getWorldQuaternion(q); this.mug.quaternion.copy(q.invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.6, this.mugTilt.value * 0.05)));
      this.mug.position.set(0.0, -0.06, 0.1); }
    // sets
    this.room.step(dt, t); this.sky.step(dt); this.space.step(dt, t); this.ufo.step(dt); this.reentry.step(dt);
    // medidor de presión pegado a la cámara (esquina superior derecha)
    const G = this.gauge; G.scale.step(dt); G.ang.step(dt);
    if (G.g.visible) { const d = 0.6, hh = d * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2), hw = hh * 0.5625; const sc = hw * 0.26 * Math.max(0, G.scale.value);
      G.g.position.set(hw - sc * 1.25, hh - sc * 1.6, -d); G.g.scale.setScalar(sc); G.g.rotation.set(0.12, -0.25, -0.08 + Math.sin(t * 50) * 0.03 * (G.burst > 0 ? 1 : 0.4));
      G.needle.rotation.z = G.ang.value; G.glass.visible = G.burst < 0; }
    // cámara + post
    this.rig.update(dt);
    this.fx.ca.target = 0.0015; this.fx.ca.step(dt); this.fx.barrel.step(dt);
    this.fx.flash = Math.max(flash, this.fx.flash - dt * 7);
    const F = this.post.fin.uniforms; F.uCA.value = Math.max(0.0008, this.fx.ca.value) + this.rig.trauma * 0.004; F.uBarrel.value = this.fx.barrel.value; F.uFlash.value = this.fx.flash; F.uTime.value = t;
    const D = this.post.dof.uniforms; const focus = this.camera.position.distanceTo(this.focusPoint()); D.uFocus.value = focus; D.uRange.value = Math.max(1.5, focus * 0.9); D.uMaxBlur.value = this.shot === 's3_house' ? 2 : 7;
    this.post.bloom.strength = this.shot.startsWith('s5') ? 0.55 : this.shot === 's4_orbit' ? 0.5 : 0.32;
  }
  focusPoint() { if (this.shot === 's3_house') return new THREE.Vector3(0, 4, 0); if (this.shot === 's5_ufo') return new THREE.Vector3(0, 1.3, -0.8); const p = new THREE.Vector3(); this.hero.eyes[0].g.getWorldPosition(p); return p; }
}
