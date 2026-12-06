/** SCÈNE 7 — Le livreur rejoint le restaurant. */
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { DriveShot } from '../components/three/DriveShot';
import { ROUTE_TO_RESTAURANT } from '../maps/city';
import { inOut } from '../animations/easing';
import { Cinematic, Chapter } from '../components/ui/Cinematic';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s07');
const DRIVE0 = 34;
const DRIVE1 = T.end - 46;

export const S07ToRestaurant: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: THEME.bg0, fontFamily: THEME.font }}>
      <DriveShot
        f={f}
        route={ROUTE_TO_RESTAURANT}
        driveStart={DRIVE0}
        driveEnd={DRIVE1}
        drawStart={4}
        etaMin={3}
        from={{ title: 'Départ', kind: 'car', color: THEME.green }}
        to={{ title: 'Le Comptoir Burger', sub: 'Commande en préparation', kind: 'store', color: THEME.green }}
        destination="Le Comptoir Burger"
        highlightRestaurant={1}
        t0={120}
      />
      <Chapter n={7} label="Le livreur rejoint le restaurant" opacity={inOut(f, 6, T.end - 10, 14)} />
      <Cinematic />
      <Sfx name="car_depart" at={DRIVE0 - 10} volume={0.4} />
      <Sfx name="engine_loop" at={DRIVE0 + 20} dur={DRIVE1 - DRIVE0 - 20} volume={0.32} loop fadeIn={20} fadeOut={30} />
      <Sfx name="traffic_amb" at={0} dur={T.end} volume={0.3} loop fadeIn={15} fadeOut={20} />
      <Sfx name="ui_swipe" at={4} volume={0.3} />
      <Sfx name="car_arrive" at={DRIVE1 - 50} volume={0.35} />
      <Sfx name="ding" at={DRIVE1} volume={0.35} />
    </AbsoluteFill>
  );
};
