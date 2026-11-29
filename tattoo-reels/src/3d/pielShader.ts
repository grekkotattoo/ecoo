// Shader de piel para el personaje Quaternius: añade ropa (camiseta + vaqueros) y el tatuaje
// proyectado en el antebrazo derecho, usando las coordenadas de la pose de reposo (bind pose,
// T-pose, Y arriba, mirando a +Z). Así el tatuaje "va pegado" a la piel aunque el brazo se mueva.
import * as THREE from "three";

export type EstadoTatuaje = {
  visible: number; // 0..1 (permite "aparecer" el tatuaje)
  rojez: number; // día 1: piel roja e inflamada alrededor
  brillo: number; // húmedo / plasma / crema (baja la rugosidad)
  niebla: number; // día 4: capa lechosa, apagado y algo borroso
  pelado: number; // día 7: escamitas claras levantándose
  crema: number; // capa fina brillante recién aplicada
};

export const TATUAJE_LIMPIO: EstadoTatuaje = { visible: 1, rojez: 0, brillo: 0, niebla: 0, pelado: 0, crema: 0 };

export type Ropa = { camiseta: string; pantalon: string; sinCamiseta?: boolean; guantes?: boolean; delantal?: string };

// Antebrazo derecho en bind pose: codo x=-0.463, muñeca x=-0.706, eje en y=1.455, z≈-0.072.
const RECT = new THREE.Vector4(-0.515, -0.655, 2.5, Math.PI); // x codo, x muñeca, abarque (rad), centro (rad): π = cara interna

export const crearMaterialPiel = (base: THREE.MeshStandardMaterial, tatuaje: THREE.Texture, ropa: Ropa) => {
  const m = base.clone();
  const uniforms = {
    uTat: { value: tatuaje },
    uRect: { value: RECT },
    uVisible: { value: 1 },
    uRojez: { value: 0 },
    uBrillo: { value: 0 },
    uNiebla: { value: 0 },
    uPelado: { value: 0 },
    uCrema: { value: 0 },
    uCamiseta: { value: new THREE.Color(ropa.camiseta) },
    uPantalon: { value: new THREE.Color(ropa.pantalon) },
    uSinCamiseta: { value: ropa.sinCamiseta ? 1 : 0 },
    uGuantes: { value: ropa.guantes ? 1 : 0 },
    uDelantal: { value: new THREE.Color(ropa.delantal ?? '#000') },
    uConDelantal: { value: ropa.delantal ? 1 : 0 },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBind;\nvarying vec3 vBindN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBind = position;\nvBindN = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vBind;
varying vec3 vBindN;
uniform sampler2D uTat;
uniform vec4 uRect;
uniform float uVisible, uRojez, uBrillo, uNiebla, uPelado, uCrema, uSinCamiseta, uGuantes, uConDelantal;
uniform vec3 uCamiseta, uPantalon, uDelantal;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5; } return s; }
// máscaras de ropa en bind pose
float mCamiseta(vec3 p){
  float torso = step(0.975, p.y) * step(p.y, 1.535) * step(abs(p.x), 0.215);
  float manga = step(0.18, abs(p.x)) * step(abs(p.x), 0.335) * step(1.375, p.y);
  float cuello = step(1.465, p.y) * (1.0 - step(0.075, length(vec2(p.x, (p.z - 0.01) * 1.25)))) * step(-0.02, p.z);
  return clamp(max(torso, manga) - cuello, 0.0, 1.0) * (1.0 - uSinCamiseta);
}
float mPantalon(vec3 p){ return step(0.11, p.y) * step(p.y, 1.0) * step(abs(p.x), 0.27); }
float mZapato(vec3 p){ return step(p.y, 0.118); }
float mGuante(vec3 p){ return step(0.672, abs(p.x)) * step(1.30, p.y) * uGuantes; }
float mDelantal(vec3 p){ return step(0.55, p.y) * step(p.y, 1.36) * step(abs(p.x), 0.205) * step(-0.01, p.z) * uConDelantal; }
// coordenadas del tatuaje: mapeo cilíndrico alrededor del eje del antebrazo (eje X en bind pose).
// uRect = (x codo, x muñeca, ángulo abarcado en rad, centro angular). Arriba del diseño → codo.
const vec2 EJE = vec2(1.455, -0.072); // (y, z) del eje del antebrazo
vec2 tatUV(vec3 p){
  float th = atan(p.z - EJE.y, p.y - EJE.x) - uRect.w; // 0 = dorso (+Y), π = cara interna
  th = mod(th + PI, 2.0 * PI) - PI;
  return vec2(0.5 + th / uRect.z, (p.x - uRect.y) / (uRect.x - uRect.y));
}
float zonaTat(vec3 p, vec3 n){
  vec2 uv = tatUV(p);
  return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0) * step(p.x, -0.44) * step(-0.73, p.x);
}
// halo alrededor del tatuaje (para rojez / brillo)
float halo(vec3 p, vec3 n){
  vec2 uv = tatUV(p) - 0.5;
  float d = length(uv * vec2(0.85, 1.0));
  return (1.0 - smoothstep(0.45, 0.8, d)) * step(p.x, -0.44) * step(-0.73, p.x);
}`
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
{
  vec3 p = vBind; vec3 n = normalize(vBindN);
  // ---- ropa
  float cam = mCamiseta(p);
  float pan = mPantalon(p) * (1.0 - cam);
  float tejido = fbm(vec2(p.x*90.0 + p.z*40.0, p.y*160.0));
  vec3 colCam = uCamiseta * (0.88 + 0.18 * tejido);
  float sarga = 0.5 + 0.5*sin((p.y*900.0 + p.x*900.0));
  vec3 colPan = uPantalon * (0.78 + 0.14 * tejido + 0.10 * sarga);
  diffuseColor.rgb = mix(diffuseColor.rgb, colCam, cam);
  diffuseColor.rgb = mix(diffuseColor.rgb, colPan, pan);
  float del = mDelantal(p);
  diffuseColor.rgb = mix(diffuseColor.rgb, uDelantal * (0.8 + 0.3 * fbm(p.xy * 40.0)), del);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025, 0.025, 0.03), mGuante(p));
  float zap = mZapato(p);
  vec3 colZap = mix(vec3(0.05, 0.05, 0.06), vec3(0.92), step(p.y, 0.028));
  colZap = mix(colZap, vec3(0.92), step(0.085, p.y) * step(0.0, p.z) * 0.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, colZap, zap);
  // ---- tatuaje
  float z = zonaTat(p, n) * uVisible;
  float hl = halo(p, n);
  vec2 uv = tatUV(p);
  vec4 t = texture2D(uTat, uv);
  if (uNiebla > 0.0) {
    vec2 o = vec2(0.006);
    t = (t*2.0 + texture2D(uTat, uv+o) + texture2D(uTat, uv-o) + texture2D(uTat, uv+vec2(o.x,-o.y)) + texture2D(uTat, uv+vec2(-o.x,o.y))) / 6.0;
  }
  vec3 tinta = t.rgb * 0.94;
  float lum = dot(tinta, vec3(0.299,0.587,0.114));
  tinta = mix(tinta, vec3(lum) * 0.7 + vec3(0.30,0.27,0.26), uNiebla * 0.62);
  // la piel se ve a través de la tinta un poco (realismo)
  diffuseColor.rgb = mix(diffuseColor.rgb, tinta * mix(vec3(1.0), diffuseColor.rgb*1.4, 0.18), t.a * z);
  // rojez e inflamación
  float rj = uRojez * hl * (0.7 + 0.3 * fbm(p.xz * 60.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.15, 0.5, 0.45) + vec3(0.06, 0.0, 0.0), rj);
  // escamitas (día 7)
  float esc = 0.0;
  if (uPelado > 0.0) {
    // escamitas pequeñas, más densas sobre la tinta; tono piel clara con borde fino oscuro
    float nz = fbm(uv * vec2(46.0, 34.0));
    float umbral = 0.74 - uPelado * 0.12;
    float sobreTinta = mix(0.35, 1.0, t.a * z);
    esc = smoothstep(umbral, umbral + 0.02, nz) * hl * sobreTinta;
    float borde = (smoothstep(umbral - 0.02, umbral, nz) - smoothstep(umbral, umbral + 0.02, nz)) * hl * sobreTinta;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.6 + vec3(0.36, 0.30, 0.27), esc * 0.9);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.5, clamp(borde, 0.0, 1.0) * 0.7);
  }
}`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
{
  vec3 p = vBind; vec3 n = normalize(vBindN);
  float hl = halo(p, n);
  float tela = max(max(mCamiseta(p), mPantalon(p)), max(mDelantal(p), mZapato(p) * 0.7));
  roughnessFactor = mix(roughnessFactor, 0.92, tela);
  roughnessFactor = mix(roughnessFactor, 0.32, mGuante(p));
  roughnessFactor = mix(roughnessFactor, 0.16, max(uBrillo, uCrema) * hl);
  roughnessFactor = mix(roughnessFactor, 0.85, uNiebla * hl * 0.8);
}`
      );
    m.userData.shader = sh;
  };
  m.userData.uniforms = uniforms;
  m.customProgramCacheKey = () => "piel-greko-v1";
  return m;
};

export const aplicarEstado = (m: THREE.Material, e: EstadoTatuaje) => {
  const u = m.userData.uniforms;
  if (!u) return;
  u.uVisible.value = e.visible;
  u.uRojez.value = e.rojez;
  u.uBrillo.value = e.brillo;
  u.uNiebla.value = e.niebla;
  u.uPelado.value = e.pelado;
  u.uCrema.value = e.crema;
};
