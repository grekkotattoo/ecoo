// Animación: todo el estado del mundo es una función pura del tiempo t (render determinista y bucle perfecto).
import * as THREE from 'three';
import { EXPR, mixExpr } from './character.js';
import { RAINBOW } from './effects.js';
import { drawRadar, gradientTex } from './scenes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const lerp = (a, b, k) => a + (b - a) * k;
const elastic = (x) => { x = clamp01(x); return x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1; };
const noise = (t, s = 1) => Math.sin(t * 31.7 * s + 1.3) * 0.5 + Math.sin(t * 53.1 * s + 4.1) * 0.3 + Math.sin(t * 77.9 * s) * 0.2;
const bez = (a, c, b, k) => { const u = 1 - k; return V(u * u * a.x + 2 * u * k * c.x + k * k * b.x, u * u * a.y + 2 * u * k * c.y + k * k * b.y, u * u * a.z + 2 * u * k * c.z + k * k * b.z); };
const pulse = (t, at, d) => (t >= at && t < at + d ? Math.sin(((t - at) / d) * Math.PI) : 0);

// Expresión por fotogramas clave [{t, e, d}]
function exprAt(keys, t) {
  let cur = 0;
  for (let i = 0; i < keys.length; i++) if (t >= keys[i].t) cur = i;
  const k = keys[cur];
  if (cur === 0 || t < k.t) return { ...keys[0].e };
  return mixExpr(keys[cur - 1].e, k.e, smooth((t - k.t) / (k.d || 0.15)));
}
function blinkAt(t, times) { let b = 0; for (const bt of times) b = Math.max(b, pulse(t, bt, 0.16)); return b; }

export const SEAT = V(0, 0.9, -1.35);
const BG = {};

export function createAnimator(ctx) {
  const { scene, camera, char, sets, fx, tl, beats } = ctx;
  const S = tl.scenes;
  const B = beats;
  BG.room = new THREE.Color(0x39b8ad);
  BG.sky1 = new THREE.Color(0x58b6ff); BG.sky2 = new THREE.Color(0x0b0830);
  BG.space = gradientTex([[0, '#07051c'], [0.6, '#1a0f4a'], [1, '#2a1660']]);
  BG.ufo = new THREE.Color(0x24164f);

  // La taza vive en el mundo (no en la mano) para poder quedarse flotando
  scene.attach(char.mug);
  const handWorld = () => { char.root.updateMatrixWorld(true); return char.arms[1].hand.getWorldPosition(V(0, 0, 0)); };

  // Trayectoria del despegue (escena 3)
  const P0 = SEAT.clone().add(V(0, 0.25, 0));
  const PL = V(1.62, 2.55, -1.65), CL = V(0.5, 3.9, -0.4);
  const PW = V(sets.room.window.x, sets.room.window.y - 0.2, -2.55), CW = V(0.6, 4.9, -0.6);
  const PO = V(sets.room.window.x - 0.2, sets.room.window.y + 0.8, -7.5);
  const flightPos = (t) => {
    if (t <= B.sneeze) return P0.clone();
    if (t < B.lampHit) return bez(P0, CL, PL, easeOut((t - B.sneeze) / (B.lampHit - B.sneeze)) * 0.6 + 0.4 * ((t - B.sneeze) / (B.lampHit - B.sneeze)));
    if (t < B.windowCrash) return bez(PL, CW, PW, (t - B.lampHit) / (B.windowCrash - B.lampHit));
    return PW.clone().lerp(PO, clamp01((t - B.windowCrash) / (B.skyCut - B.windowCrash)));
  };

  // Posición donde la taza se queda flotando tras el estornudo (constante => determinista)
  let MUGH = null;
  const mugHoldPos = () => {
    if (MUGH) return MUGH;
    resetChar(); char.root.position.y += 0.22; char.root.rotation.x = -0.25; char.setArms(1.0, 0.9, 0, -0.5);
    MUGH = handWorld().add(V(0, 0.15, 0.1));
    return MUGH;
  };

  function setVisible(name) {
    for (const k of ['room', 'sky', 'space', 'ufo']) sets[k].group.visible = k === name;
  }

  function setCam(pos, target, fov, shake = 0, t = 0) {
    camera.position.copy(pos);
    if (shake) camera.position.add(V(noise(t, 1) * shake, noise(t + 3, 1.3) * shake, 0));
    camera.lookAt(target);
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  function resetChar() {
    char.root.position.copy(SEAT); char.root.rotation.set(0, 0, 0); char.root.scale.setScalar(1);
    char.setBody({ squash: 0, inflate: 0 }); char.setArms(0.25, 0.3, 0, -0.95); char.setLegs(1);
    char.setSweat(0, 0); char.root.visible = true; char.mug.visible = true;
  }

  // Taza en la mano (o flotando/cayendo tras el estornudo)
  function updateMug(t) {
    if (t < B.sneeze) {
      const h = handWorld();
      char.mug.position.copy(h).add(V(0, 0.15, 0.1)); char.mug.rotation.set(0, 0, 0); char.mug.visible = true;
      return;
    }
    const a = t - B.sneeze;
    const p = MUGH.clone();
    if (a > 0.55) { const f = a - 0.55; p.y = Math.max(0.13, p.y - 0.5 * 9.8 * f * f); }
    char.mug.position.copy(p);
    char.mug.rotation.z = a > 0.55 ? Math.min(1.4, (a - 0.55) * 4) : Math.sin(a * 20) * 0.08;
    char.mug.visible = true;
  }

  // ---------------- Escenas ----------------
  function scene1(t, out) {
    setVisible('room'); ctx.lights.apply('room'); scene.background = BG.room;
    resetChar();
    const s = S[0];
    const push = smooth((t - s.start) / (B.eyesSnap1 - s.start));
    const snap = easeOut((t - B.eyesSnap1) / 0.25) * (t >= B.eyesSnap1 ? 1 : 0);
    const camPos = V(0, lerp(2.15, 2.05, push), lerp(5.4, 4.7, push) - snap * 0.9);
    setCam(camPos, V(0, 1.8, -1.35), 40, t > B.eyesSnap1 ? 0.04 * (1 - snap * 0.5) : 0, t);
    // respiración + "tic" del pompis
    const tw = pulse(t, B.twitch1, 0.35) + pulse(t, B.tickle0, 0.35) * 0.7;
    const breath = Math.sin(t * 2.6) * 0.015;
    char.setBody({ squash: breath + Math.sin(t * 40) * 0.04 * tw - snap * 0.12 });
    char.root.position.y = SEAT.y + snap * 0.12 + tw * 0.03;
    const e = exprAt([
      { t: 0, e: EXPR.neutral },
      { t: B.twitch1, e: EXPR.curious, d: 0.2 },
      { t: B.twitch1 + 0.9, e: EXPR.neutral, d: 0.3 },
      { t: B.tickle0, e: EXPR.curious, d: 0.2 },
      { t: B.eyesSnap1, e: EXPR.shock, d: 0.08 },
    ], t);
    e.lid = Math.max(e.lid, blinkAt(t, [1.9]));
    char.setExpr(e);
    char.setArms(0.25 + snap * 0.6, 0.3 + snap * 0.5, 0, -0.95 + snap * 0.3);
    updateMug(t);
    fx.sparkles.draw(t - B.twitch1, V(0, 1.1, -1.45), 0.9, 0.55, 3);
    if (t > B.tickle0) fx.sparkles.draw(t - B.tickle0, V(0, 1.15, -1.45), 1.2, 0.7, 5);
    out.hookMark = t >= B.eyesSnap1 ? easeOut((t - B.eyesSnap1) / 0.2) : 0;
  }

  function scene2(t, out) {
    setVisible('room'); ctx.lights.apply('room'); scene.background = BG.room;
    resetChar();
    const s = S[1];
    const pr = clamp01((t - B.pressure) / (B.sneeze - B.pressure));
    const trem = t > B.pressure ? 0.012 + pr * 0.05 : (t > B.tickle1 ? 0.005 : 0);
    const lev = smooth((t - B.levitate) / 0.8) * 0.22;
    const inh = smooth((t - B.inhale1) / (B.sneeze - B.inhale1));
    // cámara: primer plano, se abre un poco durante la inspiración
    const camPos = V(0, 2.25 + inh * 0.2, lerp(3.1, 4.6, inh));
    setCam(camPos, V(0, 1.95 + lev * 0.5, -1.35), 38, trem * 0.6, t);
    char.root.position.set(noise(t, 1.1) * trem, SEAT.y + lev + Math.abs(noise(t + 7)) * trem, SEAT.z);
    char.root.rotation.x = -inh * 0.25;
    char.setBody({ squash: -inh * 0.12 + noise(t + 2) * trem * 0.6, inflate: pr * 0.06 });
    sets.room.sofa.position.set(noise(t + 1, 1.4) * trem * 0.8, Math.abs(noise(t + 5, 1.2)) * trem * 0.5, -1.55);
    const e = exprAt([
      { t: s.start, e: EXPR.shock },
      { t: B.tickle1, e: EXPR.curious, d: 0.25 },
      { t: B.pressure, e: EXPR.fear, d: 0.2 },
      { t: B.inhale1, e: EXPR.inhale, d: 0.3 },
    ], t);
    char.setExpr(e);
    char.setSweat(t > B.pressure ? 0.6 + pr * 0.6 : 0, t);
    char.setArms(0.4 + pr * 0.5 + inh * 0.6, 0.4 + pr * 0.4 + inh * 0.5, 0, -0.95 + pr * 0.4);
    char.setLegs(1, t > B.pressure ? 0.08 + pr * 0.15 : 0, t);
    updateMug(t);
    fx.sparkles.draw(t - B.tickle1, V(0, 1.15, -1.45), 1.4, 0.75, 8);
    // señal de peligro
    const w = sets.warn;
    const wk = t >= B.warnSign ? elastic((t - B.warnSign) / 0.6) : 0;
    w.visible = wk > 0.001;
    w.position.set(0.5, 2.62 + lev * 0.5, -0.3);
    w.scale.setScalar(0.25 * wk);
    w.rotation.z = Math.sin(t * 9) * 0.12 * (t > B.warnSign ? 1 : 0);
    out.alarm = t >= B.warnSign;
  }

  function scene3(t, out) {
    const s = S[2];
    if (t < B.skyCut) {
      setVisible('room'); ctx.lights.apply('room'); scene.background = BG.room;
      resetChar();
      const a = t - B.sneeze;
      const shake = a > 0 ? 0.25 * Math.exp(-a * 3) : 0.02;
      setCam(V(0, 2.7, 8.6), V(0, 2.25, -1.5), 46, shake, t);
      const p = flightPos(t);
      char.root.position.copy(p);
      if (a > 0) {
        char.root.rotation.set(a * 6, 0, -a * 13);
        const hit = pulse(t, B.lampHit, 0.12);
        char.setBody({ squash: -0.22 + hit * 0.5 });
        char.setExpr(mixExpr(EXPR.pain, EXPR.shock, smooth((t - B.lampHit) / 0.2)));
        char.setArms(1.9, 1.9, 0, 0); char.setLegs(0.2, 0.3, t);
      } else {
        // anticipación máxima antes del estornudo
        char.root.position.y += 0.22 * smooth(1 + t - B.sneeze);
        char.root.rotation.x = -0.25;
        char.setBody({ squash: -0.12, inflate: 0.08 }); char.setExpr(EXPR.inhale);
        char.setArms(1.0, 0.9, 0, -0.5); char.setLegs(1, 0.2, t);
      }
      updateMug(t);
      // lámpara tambaleándose
      const la = t - B.lampHit;
      sets.room.lamp.rotation.z = la > 0 ? -0.55 * Math.exp(-la * 2.5) * Math.cos(la * 11) : 0;
      // ventana que se abre de golpe
      const wa = smooth((t - B.windowCrash + 0.05) / 0.15);
      sets.room.hinges.forEach(({ hinge, s: sd }) => (hinge.rotation.y = -sd * wa * 1.9));
      sets.room.sofa.position.set(0, 0, -1.55);
      // humo + estela
      fx.smoke.burst(a, V(0, 1.2, -1.75), V(0, -0.3, -0.2), 30, 1, { speed: 2.4, size: 0.5, life: 2.0, spread: 1.7 });
      if (t > B.lampHit) fx.smoke.burst(t - B.lampHit, PL, V(0.5, 0.3, 0), 6, 4, { speed: 1.2, size: 0.35, life: 0.8 });
      if (a > 0) fx.trail.draw(t, flightPos, { minT: B.sneeze, dt: 0.022, size: 0.3 });
      out.flash = a > 0 ? Math.max(0, 1 - a / 0.12) * 0.9 : 0;
    } else {
      // Plano de cielo: sube como un cohete
      setVisible('sky'); ctx.lights.apply('sky');
      const a = t - B.skyCut;
      const dk = smooth((t - B.darken) / (s.end - B.darken));
      scene.background = BG.sky1.clone().lerp(BG.sky2, dk);
      setCam(V(0, 0.4, 8), V(0, 0.4, 0), 45, 0.05, t);
      resetChar(); char.mug.visible = false;
      char.root.position.set(Math.sin(t * 5) * 0.12, -0.45 + Math.sin(t * 9) * 0.05, 0);
      char.root.rotation.set(0.15, Math.sin(t * 2) * 0.3, Math.sin(t * 7) * 0.12);
      char.setBody({ squash: -0.2 + Math.sin(t * 30) * 0.03 });
      char.setExpr(mixExpr(EXPR.pain, { ...EXPR.shock, mouthOpen: 0.7, mouthWide: 0.9 }, smooth(a / 0.8)));
      char.setArms(2.3 + Math.sin(t * 25) * 0.15, 2.3 + Math.sin(t * 25 + 1) * 0.15, 0, 0); char.setLegs(0.1, 0.25, t);
      const speed = 9;
      sets.sky.clouds.forEach((c) => {
        const H = 18, u = c.userData;
        c.position.set(u.x, 9 - (((a * speed + u.ph * H) % H)), u.z);
        c.scale.setScalar(u.s); c.visible = dk < 0.85;
      });
      sets.sky.house.position.set(0, -4 - a * 7, -3);
      sets.sky.house.visible = a < 1.2;
      // chorro arcoíris + humo bajo el personaje
      const base = char.root.position.clone().add(V(0, 0.05, -0.2));
      fx.trail.draw(t, (tt) => V(base.x + Math.sin(tt * 5) * 0.12 - Math.sin(t * 5) * 0.12, base.y - (t - tt) * speed * 0.9, -0.3), { dt: 0.03, size: 0.36 });
      for (let i = 0; i < 14; i++) {
        const age = ((a * 8 + i / 14) % 1);
        fx.smoke.puff(V(base.x + Math.sin(i * 7.1) * age * 0.9, base.y - 0.3 - age * 4.5, -0.4 - age), 0.25 + age * 0.75, RAINBOW[i % 6]);
      }
      fx.speed.draw(t, 16, [8, 14], -2);
    }
  }

  function floatChar(t, base, k = 1) {
    char.mug.visible = false;
    char.root.position.copy(base).add(V(Math.sin(t * 0.7) * 0.15 * k, Math.sin(t * 1.1) * 0.12 * k, 0));
    char.root.rotation.set(Math.sin(t * 0.5) * 0.12 * k, Math.sin(t * 0.37) * 0.35 * k, Math.sin(t * 0.6) * 0.18 * k);
    char.setArms(1.1 + Math.sin(t * 1.3) * 0.25, 1.1 + Math.sin(t * 1.1 + 2) * 0.25, Math.sin(t) * 0.2, Math.sin(t + 1) * 0.2);
    char.setLegs(0.25 + Math.sin(t * 0.9) * 0.1);
  }

  function spaceSet(t) {
    setVisible('space'); ctx.lights.apply('space'); scene.background = BG.space;
    sets.space.earth.rotation.y = t * 0.05;
    const sat = sets.space.sat;
    sat.position.set(1.45 + Math.sin(t * 0.3) * 0.15, 2.45, -1.6);
    sat.lookAt(char.root.position.clone().add(V(0, 1, 0)));
    sat.rotateZ(Math.sin(t * 0.4) * 0.2);
    sets.space.satLid.rotation.x = -0.2 + Math.sin(t * 0.8) * 0.05; // mirada de juicio
  }

  function scene4(t, out) {
    const s = S[3];
    resetChar();
    const a = t - s.start;
    floatChar(t, V(-0.15, 0.05, 0));
    spaceSet(t);
    setCam(V(lerp(0.4, -0.2, a / 8), 1.2, lerp(7.4, 6.4, a / 8)), V(0, 0.95, 0), 42, 0, t);
    const e = exprAt([
      { t: s.start, e: { ...EXPR.shock, mouthOpen: 0.3 } },
      { t: s.start + 0.8, e: EXPR.regret, d: 0.6 },
      { t: B.dignidad, e: { ...EXPR.regret, lid: 0.62, mouthCurve: -1, browTilt: 0.85 }, d: 0.3 },
    ], t);
    e.lid = Math.max(e.lid, blinkAt(t, [s.start + 2.6, s.start + 5.9]));
    e.lookX = Math.sin(t * 0.5) * 0.4;
    char.setExpr(e);
    // pedetes residuales de humo
    for (const pt of [s.start + 1.6, s.start + 4.2, s.start + 6.4]) {
      const pa = t - pt;
      if (pa > 0 && pa < 1.2) for (let i = 0; i < 4; i++) fx.smoke.puff(char.root.position.clone().add(V((i - 1.5) * 0.15, 0.3 - pa * 0.4, -0.6 - pa * (1 + i * 0.3))), 0.18 * Math.sin((pa / 1.2) * Math.PI) * (1 + i * 0.2), RAINBOW[(i + 2) % 6]);
    }
    out.sellSign = t >= B.sellSign ? clamp01((t - B.sellSign) / 0.35) : 0;
    out.sellT = t - B.sellSign;
  }

  function ufoSet(t, blip, alert) {
    setVisible('ufo'); ctx.lights.apply('ufo'); scene.background = BG.ufo;
    char.root.visible = false; char.mug.visible = false;
    const u = sets.ufo;
    drawRadar(u.radarCanvas.getContext('2d'), t, { blip, alert });
    u.radarTex.needsUpdate = true;
  }

  function scene5(t, out) {
    const s = S[4];
    const a = t - s.start;
    ufoSet(t, lerp(0.15, 0.62, clamp01(a / (s.end - s.start))), false);
    setCam(V(0, lerp(3.0, 2.8, a / 8), lerp(7.6, 6.9, a / 8)), V(0, 1.55, -0.3), 42, 0, t);
    sets.ufo.aliens.forEach((al, i) => {
      const s2 = al.side;
      al.group.position.y = Math.sin(t * 2 + i) * 0.04;
      al.group.rotation.y = -s2 * 0.35;
      al.group.rotation.x = 0.2;
      // miran el radar, luego se miran, luego a cámara
      let lx = -s2 * 0.0, ly = -0.8;
      if (t > B.questionPop) { lx = -s2 * 0.9; ly = 0; }
      if (t > B.comenta) { lx = s2 * 0.25; ly = 0.1; }
      al.pupil.position.set(lx * 0.13, ly * 0.13, 0.27);
      const gasp = i === 0 ? pulse(t, B.ascensor, 1.0) : pulse(t, B.reunion, 1.0);
      al.lid.rotation.x = lerp(-1.0, -1.7, gasp);
      al.mouth.rotation.z = gasp > 0.3 ? 0 : Math.PI;
      al.mouth.scale.set(1, 0.5 + gasp, 1);
      al.arm.rotation.z = -s2 * (0.3 + gasp * 1.6 + Math.sin(t * 3 + i) * 0.1);
    });
    out.question = t >= B.questionPop ? clamp01((t - B.questionPop) / 0.3) : 0;
    out.qT = t - B.questionPop;
    out.radar = true;
  }

  function scene6(t, out) {
    const s = S[5];
    if (t < B.closeCut) {
      const a = t - s.start;
      ufoSet(t, lerp(0.62, 0.9, clamp01(a / (B.closeCut - s.start))), true);
      setCam(V(-0.35, 2.6, 5.4), V(0.25, 1.4, -0.3), 40, 0.012, t);
      sets.ufo.aliens.forEach((al, i) => {
        al.group.position.y = Math.sin(t * 2 + i) * 0.04;
        al.group.rotation.set(0.25, -al.side * 0.35, 0);
        al.pupil.position.set(0, -0.1, 0.27); al.pupil.scale.set(0.6, 0.6, 0.5);
        al.lid.rotation.x = -1.7; al.mouth.rotation.z = 0; al.mouth.scale.set(1, 1.3, 1);
        al.arm.rotation.z = -al.side * (1.6 + Math.sin(t * 20) * 0.2);
      });
      out.radar = true;
      return;
    }
    sets.ufo.aliens.forEach((al) => al.pupil.scale.set(1, 1, 0.5));
    resetChar();
    const a = t - B.closeCut;
    floatChar(t, V(0, 0.0, 0), 0.6);
    spaceSet(t);
    const inh = smooth((t - B.bigInhale) / (B.rewind - B.bigInhale));
    const snap = t >= B.eyesSnap2 ? easeOut((t - B.eyesSnap2) / 0.12) : 0;
    setCam(V(0, 1.25, lerp(5.6, 4.9, smooth(a / 3)) - snap * 0.25 - inh * 0.1), V(0, 1.05, 0), 38, snap ? 0.025 + inh * 0.04 : 0, t);
    let e = exprAt([
      { t: B.closeCut, e: { ...EXPR.regret, lid: 0.55 } },
      { t: B.eyesSnap2, e: EXPR.shock, d: 0.06 },
      { t: B.bigInhale, e: EXPR.inhale, d: 0.25 },
    ], t);
    if (t < B.eyesSnap2) e.lid = Math.max(e.lid, blinkAt(t, [B.closeCut + 1.0]));
    char.setExpr(e);
    char.setBody({ squash: -snap * 0.08 - inh * 0.08, inflate: inh * 0.1 });
    char.root.rotation.x += -inh * 0.3;
    char.setSweat(snap * 0.9, t);
    if (snap) char.setArms(1.6 + inh * 0.6, 1.6 + inh * 0.6, -0.3, -0.3);
    fx.sparkles.draw(t - (B.eyesSnap2 - 0.7), V(0, 0.35, -0.6), 1.1, 0.6, 21);
    out.suspense = clamp01((t - B.suspense) / (B.eyesSnap2 - B.suspense));
  }

  mugHoldPos();
  const SCENES = [scene1, scene2, scene3, scene4, scene5, scene6];

  // t: tiempo global; lastT: tiempo del último fotograma (que debe ser idéntico al primero)
  function update(t, lastT = tl.duration - 1 / tl.fps) {
    const out = { t, rewind: 0, subs: true };
    let tt = t;
    if (t >= B.rewind) {
      // Rebobinado: la inspiración lo absorbe de vuelta hasta el sofá. u=1 => t=0 exacto.
      const u = clamp01((t - B.rewind) / (lastT - B.rewind));
      const from = S[3].start + 1.2;
      tt = from * Math.pow(1 - u, 2.6);
      out.rewind = u >= 1 ? 0 : Math.pow(1 - u, 0.6);
      out.subs = false;
      out.rewindU = u;
    }
    fx.smoke.reset(); fx.trail.hide(); fx.sparkles.hide(); fx.speed.hide();
    sets.warn.visible = false;
    sets.room.lamp.rotation.z = 0; sets.room.hinges.forEach((h) => (h.hinge.rotation.y = 0));
    sets.room.sofa.position.set(0, 0, -1.55);
    let idx = 0;
    for (let i = 0; i < S.length; i++) if (tt >= S[i].start) idx = i;
    out.scene = idx;
    SCENES[idx](tt, out);
    if (out.rewind) out.flash = 0;
    return out;
  }
  return { update, flightPos };
}
