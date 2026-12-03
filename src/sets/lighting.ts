import {Lighting, LightingPreset} from '../core/types';

export type ResolvedLighting = {key: string; ambient: string; secondary: string; intensity: number; flicker: number; direction: 'left' | 'right' | 'top'};

export const LIGHT_PRESETS: Record<LightingPreset, Omit<ResolvedLighting, 'direction'> & {direction?: ResolvedLighting['direction']}> = {
  tungsten: {key: '#ffb469', ambient: '#1d1410', secondary: '#4a6b7a', intensity: 1, flicker: 0.05},
  neon: {key: '#ff3d6e', ambient: '#120a1f', secondary: '#29d3c8', intensity: 1.1, flicker: 0.12},
  clinical: {key: '#d8f3ff', ambient: '#0f1a1f', secondary: '#7fd1c7', intensity: 0.9, flicker: 0.03, direction: 'top'},
  candle: {key: '#ff9a3c', ambient: '#140a05', secondary: '#5a2a12', intensity: 1, flicker: 0.35},
  moon: {key: '#9fb7ff', ambient: '#070b18', secondary: '#2b3f6b', intensity: 0.8, flicker: 0},
  darkroom: {key: '#ff2a1f', ambient: '#120404', secondary: '#5a0d0a', intensity: 1, flicker: 0.04},
  daylight: {key: '#fff3d8', ambient: '#2a2a30', secondary: '#9cc7e8', intensity: 0.8, flicker: 0},
  alpine: {key: '#e4f1ff', ambient: '#1a2a3f', secondary: '#9fc3e6', intensity: 0.85, flicker: 0, direction: 'right'},
  surreal: {key: '#c86bff', ambient: '#10061c', secondary: '#3dffc5', intensity: 1.2, flicker: 0.15},
};

export function resolveLighting(l: Lighting | undefined, fallback: LightingPreset): ResolvedLighting {
  const base = LIGHT_PRESETS[l?.preset ?? fallback] ?? LIGHT_PRESETS.tungsten;
  return {
    key: l?.key ?? base.key,
    ambient: l?.ambient ?? base.ambient,
    secondary: base.secondary,
    intensity: l?.intensity ?? base.intensity,
    flicker: l?.flicker ?? base.flicker,
    direction: l?.direction ?? base.direction ?? 'left',
  };
}

/** Parpadeo determinista de la luz (0..1 multiplicador). */
export function flickerAt(frame: number, amount: number) {
  if (amount <= 0) return 1;
  const n = Math.sin(frame * 1.7) * 0.5 + Math.sin(frame * 0.37 + 2) * 0.35 + Math.sin(frame * 5.3) * 0.15;
  const drop = Math.sin(frame * 0.13) > 0.97 ? 0.5 : 0; // caída ocasional
  return 1 - amount * (0.5 + 0.5 * n) * 0.6 - amount * drop;
}
