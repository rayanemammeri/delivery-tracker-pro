/** Effet sonore placé à une image donnée de la scène (fichiers générés dans audio/sfx). */
import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';

export const Sfx: React.FC<{ name: string; at: number; volume?: number; dur?: number; loop?: boolean; fadeIn?: number; fadeOut?: number }> = ({
  name, at, volume = 0.6, dur, loop, fadeIn = 0, fadeOut = 0,
}) => (
  <Sequence from={Math.round(at)} durationInFrames={dur ? Math.round(dur) : undefined} layout="none">
    <Audio
      src={staticFile(`sfx/${name}.wav`)}
      loop={loop}
      volume={(f) => {
        let v = volume;
        if (fadeIn > 0) v *= Math.min(1, f / fadeIn);
        if (fadeOut > 0 && dur) v *= Math.min(1, Math.max(0, (dur - f) / fadeOut));
        return v;
      }}
    />
  </Sequence>
);
