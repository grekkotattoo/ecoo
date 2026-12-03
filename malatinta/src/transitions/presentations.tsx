// Transiciones de la serie. Las estándar vienen de @remotion/transitions;
// "inkBleed" y "flash" son propias de MALA TINTA.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {TransitionPresentation, TransitionPresentationComponentProps, linearTiming, springTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {Transition} from '../core/types';

type NoProps = Record<string, never>;

// Mancha de tinta que se expande y revela la escena siguiente.
const InkBleed: React.FC<TransitionPresentationComponentProps<NoProps>> = ({children, presentationDirection, presentationProgress}) => {
  if (presentationDirection === 'exiting') return <AbsoluteFill>{children}</AbsoluteFill>;
  const r = presentationProgress * 1400;
  const blobs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const a = (i / 8) * Math.PI * 2;
    const rr = r * (0.75 + ((i * 37) % 10) / 30);
    return `${540 + Math.cos(a) * rr * 0.35}px ${900 + Math.sin(a) * rr * 0.35}px`;
  });
  return (
    <AbsoluteFill>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <defs>
          <clipPath id="ink-bleed">
            <circle cx={540} cy={900} r={r} />
            {blobs.map((b, i) => {
              const [x, y] = b.split(' ').map((v) => parseFloat(v));
              return <circle key={i} cx={x} cy={y} r={r * 0.55} />;
            })}
          </clipPath>
        </defs>
      </svg>
      <AbsoluteFill style={{clipPath: 'url(#ink-bleed)'}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
export const inkBleed = (): TransitionPresentation<NoProps> => ({component: InkBleed, props: {} as NoProps});

// Destello blanco de flash fotográfico (corte con golpe).
const Flash: React.FC<TransitionPresentationComponentProps<NoProps>> = ({children, presentationDirection, presentationProgress}) => {
  const p = presentationProgress;
  const visible = presentationDirection === 'entering' ? p >= 0.5 : p < 0.5;
  return (
    <AbsoluteFill>
      {visible && children}
      {presentationDirection === 'entering' && <AbsoluteFill style={{background: '#fff8e6', opacity: 1 - Math.abs(p - 0.5) * 2}} />}
    </AbsoluteFill>
  );
};
export const flash = (): TransitionPresentation<NoProps> => ({component: Flash, props: {} as NoProps});

export function buildTransition(t: Transition | undefined, fps: number) {
  if (!t || t.type === 'cut') return null;
  const frames = Math.max(1, Math.round((t.duration ?? 0.4) * fps));
  switch (t.type) {
    case 'fade': return {presentation: fade(), timing: linearTiming({durationInFrames: frames})};
    case 'whip': return {presentation: slide({direction: t.direction === 'right' ? 'from-left' : 'from-right'}), timing: springTiming({durationInFrames: frames, config: {damping: 200}})};
    case 'flash': return {presentation: flash(), timing: linearTiming({durationInFrames: frames})};
    case 'pushCut': return {presentation: slide({direction: 'from-bottom'}), timing: linearTiming({durationInFrames: frames})};
    case 'inkBleed':
    default: return {presentation: inkBleed(), timing: linearTiming({durationInFrames: frames})};
  }
}
