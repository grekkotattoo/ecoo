import React from 'react';
import {P, DISPLAY, BODY} from './theme';
import {S, wt, ramp, clamp, impulse, rand, CLIPS} from './data';

const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const back = (x: number) => { const c1 = 1.8, c3 = c1 + 1; x = clamp(x); return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

/** Cierre: logo con anillo de tinta + tarjeta de Instagram @tattoos.malaga */
export const Cta: React.FC<{t: number}> = ({t}) => {
  const t0 = S[6];
  if (t < t0 - 0.05) return null;
  const lt = t - t0;
  const ring = ease(lt / 0.9);
  const logo = back((lt - 0.2) / 0.5);
  const tIg = wt(6, 'sígueme') - 0.25;
  const card = back((t - tIg) / 0.5);
  const tTap = CLIPS[6].end + 0.08;
  const tap = t - tTap;
  const R = rand(321);
  const gran = Array.from({length: 46}).map((_, i) => {
    const a = (i / 46) * Math.PI * 2 + lt * 0.35 + R() * 0.1;
    const rr = (240 + R() * 40) * (0.4 + 0.6 * ring) + Math.sin(lt * 3 + i) * 6;
    const s = 6 + R() * 9;
    return <rect key={i} x={Math.cos(a) * rr - s / 2} y={Math.sin(a) * rr - s / 2} width={s} height={s} rx={2} transform={`rotate(${R() * 90} ${Math.cos(a) * rr} ${Math.sin(a) * rr})`} fill={i % 4 ? P.ink2 : P.inkHi} opacity={ring * (0.6 + 0.4 * R())} />;
  });
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 33%, rgba(140,30,40,${0.55 * ring}) 0%, rgba(18,3,10,${0.85 * ring}) 55%)`}} />
      <svg style={{position: 'absolute', left: 0, top: 0}} width={1080} height={1920}>
        <defs><filter id="ctaGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter></defs>
        <g transform="translate(540 620)">
          <circle r={230 * ring} fill="none" stroke={P.amber} strokeWidth={10} opacity={0.35 * ring} filter="url(#ctaGlow)" />
          <circle r={230 * ring} fill="none" stroke={P.amber} strokeWidth={2.5} opacity={0.8 * ring} />
          {gran}
        </g>
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 500, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${logo})`, opacity: clamp(logo)}}>
        <div style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 176, lineHeight: 1, color: P.white, letterSpacing: 4, textShadow: '0 8px 40px rgba(0,0,0,0.7)'}}>GREKKO</div>
        <div style={{fontFamily: DISPLAY, fontWeight: 600, fontSize: 54, letterSpacing: 26, color: P.amber, marginTop: 6, paddingLeft: 26}}>TATTOO</div>
        <div style={{width: 160, height: 5, background: P.amber, marginTop: 14, borderRadius: 3}} />
      </div>
      {t > tIg && (
        <div style={{position: 'absolute', left: 90, right: 90, top: 980, transform: `translateY(${(1 - card) * 160}px) scale(${0.9 + 0.1 * card})`, opacity: clamp(card * 1.5)}}>
          <div style={{background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.22)', borderRadius: 34, padding: '26px 30px', display: 'flex', alignItems: 'center', gap: 28, boxShadow: '0 20px 60px rgba(0,0,0,0.55)'}}>
            <svg width={128} height={128} viewBox="0 0 128 128">
              <defs>
                <linearGradient id="igG" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0" stopColor="#ffb547" /><stop offset="0.5" stopColor="#ff3b6b" /><stop offset="1" stopColor="#8a4dff" />
                </linearGradient>
              </defs>
              <rect x={4} y={4} width={120} height={120} rx={34} fill="url(#igG)" />
              <rect x={28} y={28} width={72} height={72} rx={22} fill="none" stroke="#fff" strokeWidth={9} />
              <circle cx={64} cy={64} r={17} fill="none" stroke="#fff" strokeWidth={9} />
              <circle cx={89} cy={39} r={6} fill="#fff" />
            </svg>
            <div style={{display: 'flex', flexDirection: 'column'}}>
              <div style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 76, color: P.white, lineHeight: 1.05}}>@tattoos.malaga</div>
              <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 30, color: P.dim, marginTop: 6}}>Descubre mi trabajo · Pide tu cita</div>
            </div>
          </div>
          <div style={{display: 'flex', justifyContent: 'center', marginTop: 34}}>
            <div style={{position: 'relative', transform: `scale(${1 + 0.05 * Math.sin(t * 7) - (tap > 0 && tap < 0.25 ? 0.08 : 0)})`}}>
              <div style={{background: P.amber, color: '#1a0509', fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, letterSpacing: 6, padding: '12px 70px', borderRadius: 50, boxShadow: `0 0 ${30 + 20 * Math.sin(t * 7)}px rgba(255,181,71,0.85)`}}>SÍGUEME</div>
              {tap > 0 && (
                <div style={{position: 'absolute', left: '50%', top: '50%', width: 60 + tap * 500, height: 60 + tap * 500, marginLeft: -(30 + tap * 250), marginTop: -(30 + tap * 250), borderRadius: '50%', border: `6px solid ${P.amber}`, opacity: clamp(1 - tap / 0.7)}} />
              )}
              {/* mano que pulsa */}
              <svg style={{position: 'absolute', left: 250, top: 40 + (tap < 0 ? 0 : 0), transform: `translate(${Math.max(0, -tap) * 300}px, ${Math.max(0, -tap) * 200 - (tap > 0 && tap < 0.25 ? -10 : 0)}px)`, opacity: clamp((t - tIg - 0.2) * 3)}} width={120} height={150} viewBox="0 0 120 150">
                <path d="M40 10 Q52 0 60 12 L60 62 L68 58 Q78 54 82 64 L84 70 Q94 64 100 74 L102 80 Q112 76 116 88 L116 118 Q112 146 80 148 L58 148 Q36 146 26 122 L8 86 Q4 74 16 72 Q24 72 32 84 L40 96Z" fill="#fff" stroke="#1a0509" strokeWidth={5} strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      )}
      <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: impulse(t, tTap, 12) * 0.25}} />
    </div>
  );
};
