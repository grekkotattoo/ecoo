// Interfaz del generador: lanza el pipeline en el servidor y muestra progreso, estado y resultado.
const $ = (id) => document.getElementById(id);
const STEP_NAMES = { voz: 'Voz', escenas: 'Escenas', render: 'Renderizado', sincronia: 'Sincronía', audio: 'Música y efectos', subtitulos: 'Subtítulos', mp4: 'Exportación MP4', qa: 'Control de calidad' };
let polling = null, status = null;

function set(id, text, cls = '') { const el = $(id); el.textContent = text; el.className = cls; }

function showTab(name) {
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  const video = $('video'), stage = $('stage');
  video.hidden = name !== 'video' || !status?.output;
  stage.hidden = name !== 'preview';
  $('empty').hidden = !(name === 'video' && !status?.output);
  if (name === 'preview') { if (!stage.src) stage.src = '/stage.html?mode=preview'; video.pause(); }
  else if (stage.contentWindow) stage.contentWindow.postMessage('stop', '*');
}

function render(s) {
  status = s;
  const j = s.job;
  const pct = j.running ? Math.round(((j.index + (j.k || 0)) / j.total) * 100) : (j.result ? 100 : 0);
  $('bar').style.width = pct + '%';
  $('msg').textContent = j.running ? `${STEP_NAMES[j.step] || ''}: ${j.msg || ''}` : (j.error ? 'Error: ' + j.error : j.msg || 'Listo.');
  $('btnGen').disabled = j.running;
  $('btnGen').textContent = j.running ? `GENERANDO… ${pct}%` : 'GENERAR VÍDEO';

  set('stVoz', s.apiKey ? `API conectada · voz ${s.voiceId.slice(0, 6)}…` : 'Sin API key (usa caché o sin narración)', s.apiKey ? 'ok' : 'warn');
  const idx = j.running ? j.index : -1;
  set('stAnim', idx === 1 ? 'Preparando escenas…' : (s.timeline ? 'Escenas listas (6)' : 'Pendiente'), idx === 1 ? 'run' : (s.timeline ? 'ok' : ''));
  set('stRender', idx === 2 ? `${Math.round((j.k || 0) * 100)}% · ${j.msg || ''}` : (s.output ? 'MP4 generado' : (s.ffmpeg ? 'Pendiente' : 'Sin FFmpeg → WebM')), idx === 2 ? 'run' : (s.output ? 'ok' : ''));
  set('stAudio', idx === 3 || idx === 4 ? 'Mezclando…' : (s.output ? 'Voz + música + FX mezclados' : 'Pendiente'), idx === 3 || idx === 4 ? 'run' : (s.output ? 'ok' : ''));
  set('stQa', idx === 7 ? 'Comprobando…' : (s.qa ? (s.qa.pass ? 'Todo OK' : 'Revisar avisos') : 'Pendiente'), idx === 7 ? 'run' : (s.qa ? (s.qa.pass ? 'ok' : 'warn') : ''));

  const notes = [];
  if (!s.apiKey) notes.push('Para generar la narración, copia <code>.env.example</code> a <code>.env</code> y pon tu <code>ELEVENLABS_API_KEY</code>. Sin clave se reutilizan las voces en caché o se genera sin narración.');
  if (!s.ffmpeg) notes.push('FFmpeg no está instalado: el MP4 no se puede exportar. Usa <b>GRABAR WEBM</b> (grabación en tiempo real con MediaRecorder).');
  $('notice').hidden = !notes.length; $('notice').innerHTML = notes.join('<br><br>');
  $('btnWebm').hidden = s.ffmpeg;

  if (s.qa) $('qaList').innerHTML = s.qa.checks.map((c) => `<li>${c.pass ? '✔' : '✘'} ${c.name}: ${c.detail}</li>`).join('');
  if (s.output) {
    $('btnDl').hidden = false; $('btnDl').href = s.output + '?download=1';
    const want = s.output + '?v=' + (s.qa ? s.qa.checks.length + (j.result ? Date.now() : 0) : 0);
    if (!$('video').src || (j.result && !$('video').dataset.loaded)) { $('video').src = s.output + '?t=' + Date.now(); $('video').dataset.loaded = j.result ? '1' : ''; }
  }
  if (!j.running && polling) { clearInterval(polling); polling = null; showTab('video'); }
}

async function refresh() { render(await fetch('/api/status').then((r) => r.json())); }

$('btnGen').onclick = async () => {
  $('video').dataset.loaded = '';
  await fetch('/api/generate', { method: 'POST' });
  if (!polling) polling = setInterval(refresh, 1000);
  refresh();
};
$('btnPrev').onclick = () => {
  showTab('preview');
  const st = $('stage');
  st.src = '/stage.html?mode=preview&autoplay=1&t=' + Date.now();
};
$('btnWebm').onclick = async () => {
  showTab('preview');
  const st = $('stage');
  $('msg').textContent = 'Grabando WebM en tiempo real…';
  await new Promise((r) => { st.onload = r; st.src = '/stage.html?mode=record'; });
  await new Promise((r) => { const k = setInterval(() => { if (st.contentWindow.STAGE) { clearInterval(k); r(); } }, 200); });
  const url = await st.contentWindow.STAGE.recordWebM((p) => ($('bar').style.width = Math.round(p * 100) + '%'));
  const a = document.createElement('a'); a.href = url; a.download = 'que_pasaria_si_estornudaras_por_el_culo.webm'; a.click();
  $('msg').textContent = 'WebM descargado.';
};
document.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));

refresh().then(() => { showTab('video'); if (status.job.running) polling = setInterval(refresh, 1000); });
