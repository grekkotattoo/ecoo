// Carga de assets 3D compatible con el render de Remotion.
// <Precarga> descarga todo ANTES de montar el <ThreeCanvas> (bloqueando con delayRender), y los
// hooks useGltf/useTextura/useHdri devuelven el recurso ya resuelto de forma síncrona.
// Así cada frame se renderiza completo, sin depender de estados asíncronos dentro de R3F.
import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

const promesas = new Map<string, Promise<unknown>>();
const resueltos = new Map<string, unknown>();

const cargadores = {
  gltf: (ruta: string) => new GLTFLoader().loadAsync(staticFile(ruta)),
  hdr: async (ruta: string) => {
    const t = await new RGBELoader().loadAsync(staticFile(ruta));
    t.mapping = THREE.EquirectangularReflectionMapping;
    return t;
  },
  tex: async (ruta: string) => {
    const t = await new THREE.TextureLoader().loadAsync(staticFile(ruta));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  },
  dato: async (ruta: string) => {
    const t = await new THREE.TextureLoader().loadAsync(staticFile(ruta));
    t.anisotropy = 8;
    return t;
  },
};
type Tipo = keyof typeof cargadores;

export const cargar = (tipo: Tipo, ruta: string): Promise<unknown> => {
  const clave = `${tipo}:${ruta}`;
  if (!promesas.has(clave)) {
    promesas.set(
      clave,
      cargadores[tipo](ruta).then((v) => {
        resueltos.set(clave, v);
        return v;
      }),
    );
  }
  return promesas.get(clave)!;
};

const leer = <T,>(tipo: Tipo, ruta: string): T => {
  const v = resueltos.get(`${tipo}:${ruta}`);
  if (!v) throw new Error(`Asset no precargado: ${tipo}:${ruta} (añádelo a <Precarga>)`);
  return v as T;
};

/** Tipo de cargador según la ruta (los mapas normal/rough no van en sRGB). */
const tipoDe = (ruta: string): Tipo =>
  ruta.endsWith(".gltf") || ruta.endsWith(".glb") ? "gltf" : ruta.endsWith(".hdr") ? "hdr" : /\/(nor|rough)\.jpg$/.test(ruta) ? "dato" : "tex";

export const pbrRutas = (carpeta: string) => ["diff", "nor", "rough"].map((m) => `3d/texturas/${carpeta}/${m}.jpg`);

export const Precarga: React.FC<{ rutas: string[]; children: React.ReactNode }> = ({ rutas, children }) => {
  const [listo, setListo] = useState(() => rutas.every((r) => resueltos.has(`${tipoDe(r)}:${r}`)));
  const [handle] = useState(() => (listo ? null : delayRender(`Precargando ${rutas.length} assets 3D`, { timeoutInMilliseconds: 180000 })));
  useEffect(() => {
    if (listo) return;
    Promise.all(rutas.map((r) => cargar(tipoDe(r), r)))
      .then(() => {
        setListo(true);
        if (handle !== null) continueRender(handle);
      })
      .catch((e) => {
        console.error("Error precargando", e);
        throw e;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return listo ? <>{children}</> : null;
};

export const useGltf = (ruta: string) => leer<GLTF>("gltf", ruta);
export const useTextura = (ruta: string) => leer<THREE.Texture>(tipoDe(ruta), ruta);
export const useHdri = (ruta: string) => leer<THREE.DataTexture>("hdr", ruta);

/** Material PBR de Poly Haven (diff/nor/rough) con repetición propia (clona las texturas). */
export const usePbr = (carpeta: string, repetir: [number, number] = [1, 1]) => {
  const [d, n, r] = pbrRutas(carpeta).map((x) => leer<THREE.Texture>(tipoDe(x), x));
  return useMemo(() => {
    const [map, normalMap, roughnessMap] = [d, n, r].map((t) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(repetir[0], repetir[1]);
      c.needsUpdate = true;
      return c;
    });
    return { map, normalMap, roughnessMap };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, n, r, repetir[0], repetir[1]]);
};
