// Una escena = escenario + material documental + personaje + primer plano,
// todo dentro de la misma cámara (el personaje se mueve con el mundo, no flota encima).
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import {Episode, Scene} from '../core/types';
import {SETS} from '../sets/catalog';
import {SlotFrame, SlotDetails} from '../sets/primitives';
import {resolveLighting, flickerAt} from '../sets/lighting';
import {DocumentaryMedia} from '../media/DocumentaryMedia';
import {CharacterLayer} from '../character/CharacterLayer';
import {smoothNoise} from '../../shared/easing.js';

export const SceneView: React.FC<{scene: Scene; episode: Episode; sceneStart: number}> = ({scene, episode, sceneStart}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const def = SETS[scene.set.id];
  if (!def) throw new Error(`[MALA TINTA] Escenario desconocido: "${scene.set.id}". Disponibles: ${Object.keys(SETS).join(', ')}`);
  const light = resolveLighting(scene.set.lighting, def.lighting);
  const glow = flickerAt(frame + sceneStart, light.flicker) * light.intensity;
  const props = {frame, light, glow, props: scene.set.props ?? {}};
  const dur = Math.round(scene.duration * fps);

  // cámara
  const cam = scene.camera ?? {};
  const p = interpolate(frame, [0, dur], [0, 1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  const f = cam.from ?? {zoom: 1, x: 0, y: 0};
  const t = cam.to ?? {zoom: 1.04, x: 0, y: -10};
  let zoom = (f.zoom ?? 1) + ((t.zoom ?? 1) - (f.zoom ?? 1)) * p;
  let cx = (f.x ?? 0) + ((t.x ?? 0) - (f.x ?? 0)) * p;
  let cy = (f.y ?? 0) + ((t.y ?? 0) - (f.y ?? 0)) * p;
  const rot = (f.rotate ?? 0) + ((t.rotate ?? 0) - (f.rotate ?? 0)) * p;
  for (const s of cam.shakes ?? []) {
    const s0 = Math.round(s.at * fps), sl = Math.round((s.dur ?? 0.35) * fps);
    if (frame >= s0 && frame < s0 + sl) {
      const k = (s.strength ?? 14) * (1 - (frame - s0) / sl);
      cx += smoothNoise(frame * 0.9, 1) * k;
      cy += smoothNoise(frame * 0.9, 2) * k;
      zoom += 0.01 * (k / 14);
    }
  }
  // respiración de cámara en mano (muy sutil)
  cx += smoothNoise(frame / fps * 0.5, 9) * 3;
  cy += smoothNoise(frame / fps * 0.5, 11) * 3;

  const media = scene.media ?? [];
  const slotMedia = media.filter((m) => (m.layout ?? 'slot') !== 'fullbleed');
  const fullMedia = media.filter((m) => m.layout === 'fullbleed');
  const charFront = scene.character?.layer === 'front';
  const dirGrad = light.direction === 'right' ? '85% 25%' : light.direction === 'top' ? '50% 0%' : '15% 25%';

  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${cx}px,${cy}px) scale(${zoom}) rotate(${rot}deg)`, transformOrigin: '50% 60%'}}>
        {/* 1. fondo */}
        {scene.set.backgroundImage ? (
          <Img src={staticFile(scene.set.backgroundImage)} style={{position: 'absolute', inset: 0, width: 1080, height: 1920, objectFit: 'cover'}} />
        ) : (
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}><def.Background {...props} /></svg>
        )}
        {/* 2. hueco documental */}
        {slotMedia.length > 0 && (
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, transform: `rotate(${def.slotTilt ?? 0}deg)`}}>
            <SlotFrame box={def.slot} style={def.slotStyle} /><SlotDetails box={def.slot} style={def.slotStyle} />
          </svg>
        )}
        {slotMedia.map((m, i) => <DocumentaryMedia key={i} item={m} slot={def.slot} tilt={def.slotTilt} sceneFrames={dur} />)}
        {fullMedia.map((m, i) => <DocumentaryMedia key={`f${i}`} item={m} slot={def.slot} sceneFrames={dur} />)}
        {/* 3. personaje (detrás del primer plano salvo layer=front) */}
        {scene.character && !charFront && <CharacterLayer cfg={scene.character} episode={episode} sceneStart={sceneStart} light={light} sceneId={scene.id} />}
        {/* 4. primer plano del escenario (oculta al personaje cuando se agacha) */}
        {!fullMedia.length && <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}><def.Foreground {...props} /></svg>}
        {scene.character && charFront && <CharacterLayer cfg={scene.character} episode={episode} sceneStart={sceneStart} light={light} sceneId={scene.id} />}
      </AbsoluteFill>
      {/* 5. iluminación global: luz principal + ambiente (afecta a todo por igual → integración) */}
      <AbsoluteFill style={{background: `radial-gradient(circle at ${dirGrad}, ${light.key} 0%, transparent 55%)`, mixBlendMode: 'soft-light', opacity: 0.55 * glow}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, transparent 40%, ${light.ambient} 100%)`, mixBlendMode: 'multiply', opacity: 0.85}} />
    </AbsoluteFill>
  );
};
