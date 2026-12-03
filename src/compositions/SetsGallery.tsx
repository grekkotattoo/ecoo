// Catálogo visual de escenarios (still 3×3, cada celda 1080×1920 reducida).
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SETS} from '../sets/catalog';
import {SlotFrame, SlotDetails} from '../sets/primitives';
import {resolveLighting} from '../sets/lighting';
import {FONTS, ensureFonts} from '../core/fonts';

ensureFonts();

export const SetsGallery: React.FC = () => (
  <AbsoluteFill style={{background: '#111', display: 'flex', flexWrap: 'wrap', padding: 20, gap: 20}}>
    {Object.values(SETS).map((def) => {
      const light = resolveLighting(undefined, def.lighting);
      const props = {frame: 0, light, glow: 1, props: {}};
      return (
        <div key={def.id} style={{width: 540, height: 1010}}>
          <svg viewBox="0 0 1080 1920" width={500} height={889}>
            <def.Background {...props} />
            <g transform={`rotate(${def.slotTilt ?? 0} 540 960)`}><SlotFrame box={def.slot} style={def.slotStyle} /><SlotDetails box={def.slot} style={def.slotStyle} /></g>
            <def.Foreground {...props} />
          </svg>
          <div style={{color: '#efe6d2', fontFamily: FONTS.display, fontSize: 40}}>{def.name}</div>
          <div style={{color: '#aaa', fontFamily: FONTS.mono, fontSize: 18}}>{def.id} · luz {def.lighting}</div>
        </div>
      );
    })}
  </AbsoluteFill>
);
