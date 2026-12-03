// Coloca al Dr. Greko Tatu en la escena a partir de su pista de acciones,
// con luz de recorte del escenario, sombreado ambiental y lipsync.
import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {resolveCharacter, LOCAL_FEET} from '../core/shared';
import {CharacterConfig, Episode} from '../core/types';
import {GrekoTatu, resolveRig} from './GrekoTatu';
import {MOUTHS} from './design';
import {mixMouth} from './parts';
import {ResolvedLighting} from '../sets/lighting';
import {useViseme} from '../audio/lipsync';
import {chainPose, idleMotion, blinkAt as naturalBlink} from './motion';


export const CharacterLayer: React.FC<{cfg: CharacterConfig; episode: Episode; sceneStart: number; light: ResolvedLighting; sceneId: string}> = ({cfg, episode, sceneStart, light, sceneId}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const st = resolveCharacter(cfg.base ?? {}, cfg.track ?? [], frame, fps);
  const visemeNow = useViseme(episode, sceneStart + frame);
  const visemePrev = useViseme(episode, sceneStart + frame - 1);
  if (cfg.visible === false || st.opacity <= 0.001) return null;

  const rig = resolveRig({pose: st.pose, expression: st.expression});
  // pose con solapamiento por cadena, anticipación y sobrepaso
  let pose = chainPose(st.pose.from, st.pose.to, st.pose.age ?? 999, st.pose.len ?? 7);
  const speaking = (visemeNow && visemeNow !== 'X') || st.talking;
  const viseme = visemeNow ? mixMouth(MOUTHS[visemePrev ?? visemeNow] ?? MOUTHS.X, MOUTHS[visemeNow] ?? MOUTHS.X, 0.6) : st.talking ? MOUTHS[['B', 'C', 'D', 'C', 'X'][Math.floor(frame / 3) % 5]] : null;
  if (speaking && st.pose.to === 'idle') {
    const w = 0.5 + 0.5 * Math.sin(frame / 9);
    const g = Math.sin(frame / 23) > 0 ? 'gestureA' : 'gestureB';
    pose = resolveRig({pose: {from: 'idle', to: g, t: w * 0.8}, expression: st.expression}).pose;
  }
  // idle vivo, inercia de la bata (velocidad horizontal real) y pulso de la voz
  const seed = sceneId.length * 7 + sceneId.charCodeAt(0);
  const idle = idleMotion((sceneStart + frame) / fps, seed);
  const prev = resolveCharacter(cfg.base ?? {}, cfg.track ?? [], Math.max(0, frame - 3), fps);
  const vx = (st.x - prev.x) / Math.max(0.5, st.scale);
  const vy = (st.y - prev.y) / Math.max(0.5, st.scale);
  const coatSwing = Math.max(-9, Math.min(9, -vx * 0.18 + vy * 0.03 + (st.rotation - prev.rotation) * 0.6)) + Math.sin((sceneStart + frame) / 11) * 0.6;
  const talkPulse = speaking && viseme ? Math.min(1, (viseme.h ?? 0) / 18) : 0;
  // coordenadas locales del objetivo para la IK de señalar / mirada
  const toLocal = (p: {x: number; y: number}) => ({
    x: LOCAL_FEET.x + (p.x - st.x) / st.scale,
    y: LOCAL_FEET.y + (p.y - st.y) / st.scale,
  });
  const pointAt = st.pointAt ? {...toLocal(st.pointAt), blend: st.pointAt.blend} : null;
  let look: {x: number; y: number} | undefined;
  const lookTarget = st.lookAt ?? st.pointAt;
  if (lookTarget) {
    const l = toLocal(lookTarget);
    const dx = l.x - 300, dy = l.y - 190;
    const n = Math.hypot(dx, dy) || 1;
    look = {x: dx / n, y: dy / n};
  }
  const id = `ch-${sceneId}`;
  const dirX = light.direction === 'right' ? 1 : light.direction === 'top' ? 0 : -1;
  const transform = `translate(${st.x} ${st.y}) rotate(${st.rotation}) scale(${st.scale * st.squashX} ${st.scale * st.squashY}) translate(${-LOCAL_FEET.x} ${-LOCAL_FEET.y})`;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible', opacity: st.opacity}}>
      <defs>
        {/* Integración: luz de recorte del color de la luz del escenario + sombreado ambiental */}
        <filter id={`${id}-light`} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feOffset in="SourceAlpha" dx={-dirX * 7} dy={light.direction === 'top' ? 7 : 2} result="off" />
          <feComposite in="SourceAlpha" in2="off" operator="out" result="edge" />
          <feGaussianBlur in="edge" stdDeviation="1.6" result="edgeBlur" />
          <feFlood floodColor={light.key} floodOpacity={Math.min(1, 0.9 * light.intensity)} />
          <feComposite in2="edgeBlur" operator="in" result="rim" />
          <feFlood floodColor={light.ambient} floodOpacity={0.28} />
          <feComposite in2="SourceAlpha" operator="in" result="amb" />
          <feBlend in="SourceGraphic" in2="amb" mode="multiply" result="shaded" />
          <feMerge><feMergeNode in="shaded" /><feMergeNode in="rim" /></feMerge>
        </filter>
      </defs>
      <g transform={transform} filter={`url(#${id}-light)`}>
        <GrekoTatu
          id={id}
          turn={st.turn}
          pose={pose}
          expression={rig.expression}
          viseme={speaking ? viseme : null}
          blink={naturalBlink(frame + sceneStart, fps, seed)}
          idle={idle}
          coatSwing={coatSwing}
          talkPulse={talkPulse}
          poseAge={st.pose.age ?? 999}
          time={(sceneStart + frame) / fps}
          look={look}
          pointAt={pointAt}
          prop={st.prop}
          showFeet={false}
        />
      </g>
    </svg>
  );
};
