// Hoja de personaje maestra del Dr. Greko Tatu (still 2160×3240).
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {GrekoTatu} from '../character/GrekoTatu';
import {Hand, PropItem} from '../character/parts';
import {PALETTE, POSES, EXPRESSIONS, MOUTHS, CONTINUITY, HandShape} from '../character/design';
import {ensureFonts, FONTS} from '../core/fonts';

ensureFonts();

const Label: React.FC<{children: React.ReactNode; size?: number}> = ({children, size = 30}) => (
  <div style={{fontFamily: FONTS.typewriter, fontSize: size, color: '#2b2420', textAlign: 'center', marginTop: 6}}>{children}</div>
);
const Section: React.FC<{title: string; children: React.ReactNode}> = ({title, children}) => (
  <div style={{marginBottom: 34}}>
    <div style={{fontFamily: FONTS.display, fontSize: 54, color: PALETTE.oxblood, letterSpacing: 2, borderBottom: '4px solid #2b2420', marginBottom: 16}}>{title}</div>
    <div style={{display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-end'}}>{children}</div>
  </div>
);

const Body: React.FC<{turn?: number; pose?: string; expr?: string; w: number; prop?: string; id: string}> = ({turn = 0.35, pose = 'idle', expr = 'deadpan', w, prop, id}) => (
  <svg viewBox="40 0 520 1020" width={w} height={(w * 980) / 440}>
    <GrekoTatu id={id} turn={turn} pose={POSES[pose]} expression={EXPRESSIONS[expr]} prop={prop} />
  </svg>
);
const HeadOnly: React.FC<{turn?: number; expr?: string; viseme?: string; w: number; id: string}> = ({turn = 0.2, expr = 'deadpan', viseme, w, id}) => (
  <svg viewBox="200 50 200 250" width={w} height={(w * 250) / 200} style={{background: '#efe6d2', borderRadius: 12}}>
    <GrekoTatu id={id} turn={turn} pose={POSES.idle} expression={EXPRESSIONS[expr]} viseme={viseme ? MOUTHS[viseme] : null} showFeet={false} />
  </svg>
);

export const CharacterSheet: React.FC = () => (
  <AbsoluteFill style={{background: '#f4ecda', padding: 60, fontFamily: FONTS.mono}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
      <div style={{fontFamily: FONTS.display, fontSize: 110, color: '#1b1a1f', lineHeight: 1}}>DR. GREKO TATU</div>
      <div style={{fontFamily: FONTS.typewriter, fontSize: 34, color: PALETTE.oxblood}}>MALA TINTA · MODELO MAESTRO v2 · 5,6 cabezas</div>
    </div>
    <Section title="GIRO (FRENTE · 3/4 · PERFIL · 3/4 INV.)">
      {[{t: 0, l: 'Frente'}, {t: 0.45, l: '3/4'}, {t: 1, l: 'Perfil'}, {t: -0.45, l: '3/4 inverso'}].map((v, i) => (
        <div key={i}><Body id={`turn${i}`} turn={v.t} w={360} /><Label>{v.l}</Label></div>
      ))}
      <div style={{width: 280, fontSize: 22, color: '#2b2420', lineHeight: 1.35}}>
        {Object.entries({Tinta: PALETTE.ink, Piel: PALETTE.skin, Bata: PALETTE.coat, Sudadera: PALETTE.tee, Gorra: PALETTE.cap, Pelo: PALETTE.hair, Barba: PALETTE.beard, Ojos: PALETTE.iris, Oro: PALETTE.gold, Sangre: PALETTE.oxblood}).map(([k, c]) => (
          <div key={k} style={{display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6}}>
            <div style={{width: 44, height: 30, background: c, border: '3px solid #141116'}} />
            <span>{k} {c}</span>
          </div>
        ))}
      </div>
    </Section>
    <Section title="EXPRESIONES">
      {Object.keys(EXPRESSIONS).map((e, i) => (
        <div key={e}><HeadOnly id={`ex${i}`} expr={e} w={190} /><Label size={24}>{e}</Label></div>
      ))}
    </Section>
    <Section title="BOCAS / VISEMAS (Rhubarb A–H, X)">
      {['X', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((v, i) => (
        <div key={v}><HeadOnly id={`vi${i}`} viseme={v} w={196} turn={0} /><Label size={24}>{v} · {({X: 'reposo', A: 'M B P', B: 'consonante', C: 'E', D: 'A I', E: 'O', F: 'U', G: 'F V', H: 'L'} as Record<string, string>)[v]}</Label></div>
      ))}
    </Section>
    <Section title="POSES Y GESTOS">
      {['idle', 'lecture', 'point', 'shrug', 'hips', 'hold', 'present', 'recoil', 'think', 'magnify', 'queDices', 'escuchame', 'meParto', 'facepalm', 'teLoExplico', 'tomaYa'].map((p, i) => (
        <div key={p}><Body id={`po${i}`} pose={p} w={180} expr={({recoil: 'alarm', present: 'smug', queDices: 'contempt', escuchame: 'smug', meParto: 'maniac', facepalm: 'disgust', tomaYa: 'maniac'} as Record<string, string>)[p] ?? 'deadpan'} prop={p === 'hold' ? 'skull' : p === 'magnify' ? 'magnifier' : undefined} /><Label size={24}>{p}</Label></div>
      ))}
    </Section>
    <div style={{display: 'flex', gap: 40}}>
      <div style={{flex: 1}}>
        <Section title="MANOS">
          {(['relaxed', 'open', 'point', 'fist', 'grip', 'spread', 'pinch'] as HandShape[]).map((h) => (
            <div key={h}>
              <svg viewBox="-45 -10 90 90" width={110} height={110} style={{background: '#efe6d2', borderRadius: 10}}><Hand shape={h} /></svg>
              <Label size={22}>{h}</Label>
            </div>
          ))}
        </Section>
        <Section title="OBJETOS">
          {['tattooMachine', 'magnifier', 'skull', 'flask', 'scroll'].map((p) => (
            <div key={p}>
              <svg viewBox="-80 -80 160 160" width={130} height={130} style={{background: '#efe6d2', borderRadius: 10}}><PropItem name={p} /></svg>
              <Label size={20}>{p}</Label>
            </div>
          ))}
        </Section>
      </div>
      <div style={{flex: 1, fontSize: 25, lineHeight: 1.4, color: '#2b2420'}}>
        <div style={{fontFamily: FONTS.display, fontSize: 54, color: PALETTE.oxblood, borderBottom: '4px solid #2b2420', marginBottom: 14}}>REGLAS DE CONTINUIDAD</div>
        {CONTINUITY.map((c, i) => <div key={i} style={{marginBottom: 8}}>· {c}</div>)}
      </div>
    </div>
  </AbsoluteFill>
);
