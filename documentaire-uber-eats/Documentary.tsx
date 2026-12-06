/** Montage principal : enchaîne les scènes avec fondus, place la voix off et la musique (avec « ducking »). */
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from 'remotion';
import { TL } from './animations/timing';
import { SCENES } from './scenes';
import { easeInOut } from './animations/easing';

const SceneFade: React.FC<{ dur: number; first: boolean; last: boolean; children: React.ReactNode }> = ({ dur, first, last, children }) => {
  const f = useCurrentFrame();
  const tr = TL.transition;
  const fadeIn = first ? interpolate(f, [0, 20], [0, 1], { extrapolateRight: 'clamp' }) : interpolate(f, [0, tr], [0, 1], { extrapolateRight: 'clamp', easing: easeInOut });
  const fadeOut = last ? interpolate(f, [dur - 45, dur], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
  const zoom = first ? 1 : interpolate(f, [0, tr], [1.04, 1], { extrapolateRight: 'clamp', easing: easeInOut });
  return <AbsoluteFill style={{ opacity: fadeIn * fadeOut, transform: `scale(${zoom})` }}>{children}</AbsoluteFill>;
};

/** Volume de la musique : baisse pendant la voix, remonte dans les respirations. */
const voiceSpans = TL.scenes.flatMap((s) => s.sentences.map((x) => [s.start + x.start, s.start + x.end] as const));
export const musicVolume = (f: number) => {
  let duck = 0;
  for (const [a, b] of voiceSpans) {
    const d = f < a ? (a - f) / 12 : f > b ? (f - b) / 18 : 0;
    duck = Math.max(duck, Math.max(0, 1 - d));
  }
  const base = 0.30;
  const ducked = 0.11;
  const end = interpolate(f, [TL.total - 60, TL.total], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (base + (ducked - base) * duck) * end;
};

export const Documentary: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    {TL.scenes.map((s, i) => {
      const C = SCENES[s.id];
      return (
        <Sequence key={s.id} from={s.start} durationInFrames={s.duration} name={`${s.id} — ${s.title}`}>
          <SceneFade dur={s.duration} first={i === 0} last={i === TL.scenes.length - 1}>
            {C ? <C /> : <AbsoluteFill style={{ background: '#111', color: '#fff', fontSize: 60, alignItems: 'center', justifyContent: 'center' }}>{s.title}</AbsoluteFill>}
          </SceneFade>
          <Sequence from={s.voiceStart} durationInFrames={s.voiceFrames + 10} layout="none" name="voix">
            <Audio src={staticFile(s.voiceFile)} volume={1} />
          </Sequence>
        </Sequence>
      );
    })}
    <Audio src={staticFile('music/theme.wav')} volume={musicVolume} />
  </AbsoluteFill>
);

/** Prévisualisation d'une seule scène (avec sa voix). */
export const SingleScene: React.FC<{ id: string }> = ({ id }) => {
  const s = TL.scenes.find((x) => x.id === id)!;
  const C = SCENES[id];
  return (
    <AbsoluteFill>
      {C && <C />}
      <Sequence from={s.voiceStart} layout="none">
        <Audio src={staticFile(s.voiceFile)} />
      </Sequence>
    </AbsoluteFill>
  );
};
