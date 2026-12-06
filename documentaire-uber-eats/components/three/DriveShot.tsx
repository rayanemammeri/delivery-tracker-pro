/** Plan « conduite » : le véhicule suit un itinéraire calculé, caméra de poursuite, interface de navigation. */
import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { CityCanvas } from './CityCanvas';
import { Cam } from './camera';
import { CourierCar, RouteLine, Ring, Glow } from './primitives';
import { Vec2, roundCorners, offsetRight, polylineLength, pointAt } from '../../maps/city';
import { prog, easeOut, easeInOut } from '../../animations/easing';
import { Panel } from '../ui/Cinematic';
import { MapLabel } from '../ui/MapLabel';
import { Glyph } from '../ui/Icons';
import { THEME } from '../theme';

export type DriveProps = {
  f: number;
  route: Vec2[];
  driveStart: number;
  driveEnd: number;
  drawStart: number;
  etaMin: number;
  from: { title: string; kind: 'car' | 'store' | 'home'; color: string };
  to: { title: string; sub: string; kind: 'store' | 'home'; color: string };
  destination: string;
  routeColor?: string;
  highlightRestaurant?: number;
  highlightClient?: number;
  camOverride?: (base: Cam) => Cam;
  t0?: number;
};

export function useDrive(route: Vec2[]) {
  return useMemo(() => {
    const pts = offsetRight(roundCorners(route, 22), 4);
    return { pts, L: polylineLength(pts) };
  }, [route]);
}

/** Cap lissé : moyenne des directions sur les ~120 m à venir (virages de caméra doux). */
function smoothHeading(pts: Vec2[], s: number, L: number) {
  let vx = 0;
  let vy = 0;
  for (let k = -2; k <= 6; k++) {
    const { heading } = pointAt(pts, Math.max(0, Math.min(L, s + k * 20)));
    const w = 1 - Math.abs(k - 2) / 6;
    vx += Math.cos(heading) * w;
    vy += Math.sin(heading) * w;
  }
  return Math.atan2(vy, vx);
}

export const DriveShot: React.FC<DriveProps> = ({ f, route, driveStart, driveEnd, drawStart, etaMin, from, to, destination, routeColor = '#38bdf8', highlightRestaurant = 0, highlightClient = 0, camOverride, t0 = 0 }) => {
  const { pts, L } = useDrive(route);
  const k = interpolate(f, [driveStart, driveEnd], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut });
  const s = k * L;
  const car = pointAt(pts, s);
  const hd = smoothHeading(pts, s, L);
  // azimut caméra (0 = nord) à partir du cap (0 = est)
  const az = 90 - (hd * 180) / Math.PI;
  const intro = prog(f, 0, driveStart, easeInOut);
  const end = pts[pts.length - 1];
  const start = pts[0];
  let cam: Cam = {
    tx: car.p[0] + Math.cos(hd) * 160,
    ty: car.p[1] + Math.sin(hd) * 160,
    dist: interpolate(intro, [0, 1], [2200, 760]) + interpolate(f, [driveEnd - 30, driveEnd + 20], [0, 380], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    az,
    tilt: interpolate(intro, [0, 1], [35, 58]),
    fov: 42,
  };
  if (camOverride) cam = camOverride(cam);
  const draw = prog(f, drawStart, 30, easeInOut) * L;
  const remainingMin = Math.max(0, etaMin * (1 - k));
  const remainingKm = ((1 - k) * L) / 1000;
  const arrived = prog(f, driveEnd, 14, easeOut);
  return (
    <AbsoluteFill>
      <CityCanvas cam={cam} t={f / 30 + t0} dim={0.42} highlightRestaurant={highlightRestaurant} highlightClient={highlightClient}>
        <RouteLine pts={pts} progress={draw} start={s - 10} color={routeColor} t={f / 30} scale={1.1} />
        <RouteLine pts={pts} progress={s} color="#64748b" opacity={0.25} scale={0.6} />
        <CourierCar at={car.p} heading={car.heading} color="#22c55e" scale={3} glow={1.5} />
        <Glow at={[car.p[0], car.p[1], 8]} size={140} color="#3ee07f" opacity={0.7} />
        <Ring at={end} radius={40 + ((f % 45) / 45) * 60} width={6} color={to.color} opacity={1 - (f % 45) / 45} />
      </CityCanvas>
      <MapLabel cam={cam} at={start} h={10} kind={from.kind} color={from.color} title={from.title} appear={prog(f, drawStart, 14) * (1 - prog(f, driveStart + 60, 20))} scale={0.75} />
      <MapLabel cam={cam} at={end} h={20} kind={to.kind} color={to.color} title={to.title} sub={to.sub} appear={prog(f, drawStart + 20, 14)} scale={0.85} />
      {/* navigation */}
      <Panel style={{ position: 'absolute', right: 80, top: 150, width: 470, padding: '22px 26px', opacity: prog(f, drawStart, 16, easeOut) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 18, letterSpacing: 3, color: THEME.blueLight, fontWeight: 600 }}>
          <Glyph name="route" size={22} color={THEME.blueLight} /> ITINÉRAIRE
        </div>
        <div style={{ fontSize: 26, fontWeight: 700, marginTop: 10 }}>{destination}</div>
        <div style={{ display: 'flex', gap: 30, marginTop: 16 }}>
          <div>
            <div style={{ fontSize: 17, color: THEME.textDim }}>Arrivée estimée</div>
            <div style={{ fontSize: 40, fontWeight: 800, color: arrived > 0 ? THEME.greenBright : '#fff', fontVariantNumeric: 'tabular-nums' }}>{arrived > 0.5 ? 'Arrivé' : `${Math.ceil(remainingMin)} min`}</div>
          </div>
          <div>
            <div style={{ fontSize: 17, color: THEME.textDim }}>Distance restante</div>
            <div style={{ fontSize: 40, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{remainingKm.toFixed(1).replace('.', ',')} km</div>
          </div>
        </div>
        <div style={{ height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.1)', marginTop: 16, overflow: 'hidden' }}>
          <div style={{ width: `${k * 100}%`, height: '100%', background: `linear-gradient(90deg, ${THEME.blue}, ${THEME.greenBright})` }} />
        </div>
        <div style={{ marginTop: 12, fontSize: 16, color: THEME.textDim, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: 4, background: THEME.greenBright, opacity: 0.5 + 0.5 * Math.sin(f / 5) }} /> Position mise à jour en temps réel
        </div>
      </Panel>
    </AbsoluteFill>
  );
};
