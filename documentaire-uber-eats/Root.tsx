import React from 'react';
import { Composition } from 'remotion';
import { Documentary, SingleScene } from './Documentary';
import { TL } from './animations/timing';

export const Root: React.FC = () => (
  <>
    <Composition id="Documentaire" component={Documentary} durationInFrames={TL.total} fps={30} width={1920} height={1080} />
    {TL.scenes.map((s) => (
      <Composition key={s.id} id={`Scene-${s.id}`} component={SingleScene} defaultProps={{ id: s.id }} durationInFrames={s.duration} fps={30} width={1920} height={1080} />
    ))}
  </>
);
