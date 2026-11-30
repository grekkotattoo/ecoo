// Arranque del motor 3D + API de render determinista (window.STAGE) + modo preview en tiempo real.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createPost } from './post.js';
import { Director } from './director.js';
import { Overlay } from './overlay.js';

const params = new URLSearchParams(location.search);
const MODE = params.get('mode') || 'render';
const SCALE = parseFloat(params.get('scale') || (MODE === 'preview' ? '0.5' : '1'));

async function boot() {
  const tl = await (await fetch('/build/timeline.json', { cache: 'no-store' })).json();
  await document.fonts.load('900 92px Montserrat'); await document.fonts.load('800 34px Montserrat');
  const W = Math.round(tl.width * SCALE), H = Math.round(tl.height * SCALE);
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.05, 2000);
  const post = createPost(renderer, W, H);
  const director = new Director(tl, env, camera, post);
  const overlay = new Overlay(tl, tl.width, tl.height);
  // lienzo compuesto: WebGL + subtítulos 2D
  const comp = document.createElement('canvas'); comp.width = tl.width; comp.height = tl.height; const g = comp.getContext('2d');
  comp.id = 'out'; document.getElementById('stage').appendChild(comp);
  const dt = 1 / tl.fps; let simFrame = -1;
  function stepTo(frame) { while (simFrame < frame) { simFrame++; director.step(simFrame * dt, dt); } }
  function draw(frame) {
    post.render(director.scene, camera);
    g.drawImage(renderer.domElement, 0, 0, tl.width, tl.height);
    overlay.draw(g, frame * dt);
  }
  // compila shaders de todos los sets por adelantado (evita tirones)
  for (const s of [director.room, director.sky, director.space, director.ufo, director.reentry]) renderer.compile(s.scene, camera);
  window.STAGE = {
    tl, ready: true,
    stepTo,
    renderFrame(frame, quality = 0.95) { stepTo(frame); draw(frame); return comp.toDataURL('image/jpeg', quality).slice(23); },
    renderStill(frame) { stepTo(frame); draw(frame); return true; },
  };
  if (MODE === 'preview') {
    const audio = new Audio('/build/master.wav'); audio.preload = 'auto';
    const btn = document.getElementById('play'); btn.style.display = 'block';
    btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play(); loop(); };
    audio.onended = () => { location.reload(); };
    function loop() { const f = Math.min(tl.frames - 1, Math.floor(audio.currentTime * tl.fps)); if (f > simFrame) { stepTo(f); draw(f); } if (!audio.paused) requestAnimationFrame(loop); }
    stepTo(0); draw(0);
  }
  document.title = 'STAGE READY';
}
boot().catch((e) => { console.error(e); document.title = 'STAGE ERROR: ' + e.message; window.STAGE_ERROR = String(e && e.stack || e); });
