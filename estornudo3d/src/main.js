// Escenario: monta la escena 3D, compone la capa 2D y expone STAGE para el render fotograma a fotograma.
import * as THREE from 'three';
import { createCharacter } from './character.js';
import { createRoom, createSky, createSpace, createUFO, createLights } from './scenes.js';
import { createSmoke, createTrail, createSparkles, createSpeedLines, createWarningSign } from './effects.js';
import { createAnimator } from './animations.js';
import { buildBeats } from './timeline.js';
import { buildChunks, drawTitle, drawSubtitles, drawQuestion, drawSellSign, drawRewind, drawFlash, drawPow } from './subtitles.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(location.search);
const MODE = params.get('mode') || 'preview';

async function boot() {
  const bust = `?v=${Date.now()}`;
  const [tl, script] = await Promise.all([
    fetch('/timeline.json' + bust).then((r) => r.json()),
    fetch('/script.json' + bust).then((r) => r.json()),
  ]);
  await document.fonts.load('80px LuckiestGuy');

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);
  const lights = createLights(scene);
  const char = createCharacter();
  const room = createRoom(), sky = createSky(), space = createSpace(), ufo = createUFO();
  const warn = createWarningSign();
  scene.add(char.root, room.group, sky.group, space.group, ufo.group, warn);
  const fx = { smoke: createSmoke(scene), trail: createTrail(scene), sparkles: createSparkles(scene), speed: createSpeedLines(scene) };
  const sets = { room, sky, space, ufo, warn };
  const beats = buildBeats(tl);
  const anim = createAnimator({ scene, camera, char, sets, fx, tl, beats, lights });
  const chunks = buildChunks(tl, script.keywords);

  const out = document.getElementById('stage');
  out.width = W; out.height = H;
  const ctx = out.getContext('2d');
  const lastT = (tl.frames - 1) / tl.fps;

  function renderAt(t) {
    const st = anim.update(t, lastT);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0, W, H);
    drawFlash(ctx, st.flash || 0);
    if (!st.rewind) {
      const ach = t - beats.sneeze;
      if (ach >= 0 && ach < 0.5) drawPow(ctx, '¡ACHÚÚS!', Math.min(1, ach / 0.35), 540, 820, -0.12);
      const boing = t - beats.lampHit;
      if (boing >= 0 && boing < 0.6) drawPow(ctx, '¡BOING!', Math.min(1, boing / 0.3), 760, 640, 0.15, '#7dff6a');
      if (st.sellSign) drawSellSign(ctx, st.sellSign, st.sellT, t);
      if (st.question) drawQuestion(ctx, script.question, st.question, st.qT, t, beats);
      if (st.subs) drawSubtitles(ctx, chunks, t);
    }
    drawRewind(ctx, st.rewind, t);
    drawTitle(ctx, script.title, 1);
    return st;
  }

  window.STAGE = {
    tl, beats, chunks,
    renderFrame(i, quality = 0.93) { renderAt(i / tl.fps); return out.toDataURL('image/jpeg', quality); },
    renderTime(t) { renderAt(t); },
    async recordWebM(onProgress) { return recordWebM(out, tl, renderAt, onProgress); },
  };

  if (MODE === 'preview') setupPreview(out, tl, renderAt);
  else renderAt(0);
  document.body.dataset.ready = '1';
}

// ---------- Previsualización en tiempo real ----------
function setupPreview(canvas, tl, renderAt) {
  const audio = tl.audio && tl.audio.preview ? new Audio(tl.audio.preview + `?v=${Date.now()}`) : null;
  if (audio) audio.loop = true;
  let playing = false, t0 = 0;
  const btn = document.getElementById('play');
  const clock = () => (audio ? audio.currentTime : (performance.now() - t0) / 1000) % tl.duration;
  function loop() {
    if (!playing) return;
    const t = Math.min(clock(), (tl.frames - 1) / tl.fps);
    renderAt(t);
    requestAnimationFrame(loop);
  }
  function play() {
    playing = true; t0 = performance.now(); btn && (btn.style.display = 'none');
    if (audio) audio.play().catch(() => { playing = false; if (btn) btn.style.display = ''; });
    loop();
  }
  window.addEventListener('message', (e) => { if (e.data === 'play') play(); if (e.data === 'stop') { playing = false; audio && audio.pause(); } });
  btn && btn.addEventListener('click', play);
  renderAt(0);
  if (params.get('autoplay')) play();
}

// ---------- Alternativa sin FFmpeg: grabación WebM con MediaRecorder ----------
async function recordWebM(canvas, tl, renderAt, onProgress) {
  const stream = canvas.captureStream(tl.fps);
  let audio = null;
  if (tl.audio && tl.audio.preview) {
    audio = new Audio(tl.audio.preview);
    const ac = new AudioContext();
    const src = ac.createMediaElementSource(audio);
    const dest = ac.createMediaStreamDestination();
    src.connect(dest); src.connect(ac.destination);
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  }
  const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm' });
  const parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  rec.start(250);
  const start = performance.now();
  if (audio) await audio.play();
  await new Promise((resolve) => {
    const step = () => {
      const t = audio ? audio.currentTime : (performance.now() - start) / 1000;
      if (t >= tl.duration) return resolve();
      renderAt(Math.min(t, (tl.frames - 1) / tl.fps));
      onProgress && onProgress(t / tl.duration);
      requestAnimationFrame(step);
    };
    step();
  });
  rec.stop(); audio && audio.pause();
  await done;
  return URL.createObjectURL(new Blob(parts, { type: 'video/webm' }));
}

boot().catch((e) => { console.error(e); document.body.dataset.error = String(e && e.stack || e); });
