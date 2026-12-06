/** SCÈNE 3 — La ville est découpée en zones géographiques (H3). */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { CityCanvas } from '../components/three/CityCanvas';
import { arrCam, camArr, project } from '../components/three/camera';
import { CourierCar, Glow } from '../components/three/primitives';
import { H3Layer } from '../maps/H3Layer';
import { H3Globe } from '../maps/H3Globe';
import { hexLayer, hexOf, diskOf, KEY_CELLS } from '../maps/h3';
import { RESTAURANT, COURIERS } from '../maps/city';
import { keyframes, prog, easeOut, easeInOut, inOut, easeIn } from '../animations/easing';
import { Panel, Cinematic, Chapter } from '../components/ui/Cinematic';
import { MapLabel } from '../components/ui/MapLabel';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s03');
const S = [0, 1, 2, 3].map((i) => T.sent(i));
const GLOBE_IN = S[1].start - 26;
const GLOBE_OUT = S[2].start - 12;
const L7 = GLOBE_OUT + 8;
const L8 = L7 + 34;
const L9 = L8 + 34;
const IDS = S[2].start + 40;
const POI = S[3].start + 6;
const NOTE = S[3].end - 30;

const restHex = hexOf(RESTAURANT, 9);
const ring1 = diskOf(RESTAURANT, 9, 1);
const ring2 = diskOf(RESTAURANT, 9, 2);
const courierHex = (['A', 'B', 'C'] as const).map((k) => hexOf(COURIERS[k], 9));

const LayerTag: React.FC<{ res: number; label: string; area: string; color: string; o: number; y: number }> = ({ res, label, area, color, o, y }) => (
  <div style={{ position: 'absolute', left: 90, top: y, opacity: o, transform: `translateX(${(1 - o) * -30}px)`, display: 'flex', alignItems: 'center', gap: 18, fontFamily: THEME.font }}>
    <svg width="54" height="54" viewBox="-30 -30 60 60">
      <polygon points={Array.from({ length: 6 }, (_, i) => `${26 * Math.cos((Math.PI / 3) * i + Math.PI / 6)},${26 * Math.sin((Math.PI / 3) * i + Math.PI / 6)}`).join(' ')} fill={`${color}33`} stroke={color} strokeWidth="3" />
      <text x="0" y="7" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff">{res}</text>
    </svg>
    <div>
      <div style={{ fontSize: 26, fontWeight: 700, color: '#fff' }}>{label}</div>
      <div style={{ fontSize: 19, color: THEME.textDim }}>Résolution {res} · {area}</div>
    </div>
  </div>
);

export const S03H3: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30 + 40;

  // Partie 1 : la caméra prend de la hauteur
  const cam1 = arrCam(
    keyframes(f, [
      { f: 0, v: camArr({ tx: RESTAURANT[0] + 300, ty: RESTAURANT[1] - 200, dist: 1100, az: 30, tilt: 60, fov: 40 }) },
      { f: GLOBE_IN + 10, v: camArr({ tx: RESTAURANT[0], ty: RESTAURANT[1], dist: 6800, az: 0, tilt: 8, fov: 40 }), ease: easeInOut },
    ]),
  );
  // Partie 3 : grille sur la ville
  const cam3 = arrCam(
    keyframes(f, [
      { f: GLOBE_OUT - 10, v: camArr({ tx: RESTAURANT[0], ty: RESTAURANT[1], dist: 9800, az: 0, tilt: 2, fov: 40 }) },
      { f: L7 + 20, v: camArr({ tx: RESTAURANT[0], ty: RESTAURANT[1], dist: 7600, az: 0, tilt: 6, fov: 40 }), ease: easeOut },
      { f: L9 + 10, v: camArr({ tx: RESTAURANT[0], ty: RESTAURANT[1], dist: 4200, az: 4, tilt: 12, fov: 40 }), ease: easeInOut },
      { f: POI + 10, v: camArr({ tx: RESTAURANT[0] + 150, ty: RESTAURANT[1] - 250, dist: 2600, az: 12, tilt: 40, fov: 40 }), ease: easeInOut },
      { f: T.end, v: camArr({ tx: RESTAURANT[0] + 150, ty: RESTAURANT[1] - 150, dist: 2900, az: 24, tilt: 48, fov: 40 }), ease: easeInOut },
    ]),
  );
  const part1 = f < GLOBE_IN + 14;
  const globeO = Math.min(prog(f, GLOBE_IN, 16), 1 - prog(f, GLOBE_OUT - 6, 14));
  const part3O = prog(f, GLOBE_OUT - 6, 16);
  const rev = (start: number) => (f - start) / 30;
  const titleO = inOut(f, S[0].words.length ? S[0].words[S[0].words.length - 1].s - 8 : 150, GLOBE_IN + 8, 12);
  const idO = inOut(f, IDS, POI + 40, 12);
  const poiO = prog(f, POI, 16, easeOut);
  const kring = prog(f, POI + 50, 30, easeOut);
  const fade7 = 1 - prog(f, L8 + 20, 30) * 0.65;
  const fade8 = 1 - prog(f, POI, 30) * 0.6;
  const idCells = [restHex, ring1[2], ring1[4]];

  return (
    <AbsoluteFill style={{ background: THEME.bg0, fontFamily: THEME.font }}>
      {part1 && (
        <AbsoluteFill style={{ opacity: 1 - prog(f, GLOBE_IN, 14) }}>
          <CityCanvas cam={cam1} t={t} dim={prog(f, 90, 60) * 0.4} />
        </AbsoluteFill>
      )}
      {globeO > 0 && (
        <AbsoluteFill style={{ opacity: globeO, background: 'radial-gradient(ellipse at 50% 50%, #0b1730 0%, #04070e 70%)' }}>
          <H3Globe
            lat={interpolate(f, [GLOBE_IN, GLOBE_OUT], [18, 47], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut })}
            lng={interpolate(f, [GLOBE_IN, GLOBE_OUT], [-70, 2.35], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut })}
            dist={interpolate(f, [GLOBE_IN, GLOBE_OUT - 30, GLOBE_OUT + 6], [5200, 3900, 1500], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeIn })}
            reveal={prog(f, GLOBE_IN + 10, 70)}
            lines={prog(f, GLOBE_IN + 30, 40)}
            highlight={prog(f, GLOBE_OUT - 40, 20)}
          />
          <div style={{ position: 'absolute', right: 120, top: 420, width: 420, opacity: inOut(f, GLOBE_IN + 50, GLOBE_OUT - 8, 14) }}>
            <div style={{ fontSize: 20, letterSpacing: 4, color: THEME.blueLight, fontWeight: 600 }}>LA TERRE EN HEXAGONES</div>
            <div style={{ fontSize: 30, color: '#fff', fontWeight: 600, marginTop: 10, lineHeight: 1.3 }}>Le globe entier est pavé de cellules, sur plusieurs niveaux de finesse.</div>
          </div>
        </AbsoluteFill>
      )}
      {f >= GLOBE_OUT - 6 && (
        <AbsoluteFill style={{ opacity: part3O }}>
          <CityCanvas cam={cam3} t={t} dim={0.72} highlightRestaurant={poiO}>
            <H3Layer hexes={hexLayer(7)} color="#2563eb" width={55} reveal={rev(L7)} origin={RESTAURANT} speed={9000} draw={0.7} fill={0.5} opacity={fade7} />
            {f >= L8 && <H3Layer hexes={hexLayer(8)} color="#38bdf8" width={22} reveal={rev(L8)} origin={RESTAURANT} speed={7000} draw={0.6} fill={0.35} opacity={fade8} />}
            {f >= L9 && <H3Layer hexes={hexLayer(9)} color="#a5d8ff" width={9} reveal={rev(L9)} origin={RESTAURANT} speed={5000} draw={0.5} fill={0.2} opacity={0.9} />}
            {f >= POI && <H3Layer hexes={ring2} color="#22c55e" width={10} reveal={rev(POI + 50)} origin={RESTAURANT} speed={1200} draw={0.4} fill={1.4} opacity={kring * 0.6} y={4} />}
            {f >= POI && <H3Layer hexes={ring1} color="#3ee07f" width={12} reveal={rev(POI + 40)} origin={RESTAURANT} speed={1200} draw={0.4} fill={2} opacity={kring} y={5} />}
            {f >= POI && <H3Layer hexes={[restHex]} color="#3ee07f" width={16} reveal={rev(POI)} origin={RESTAURANT} speed={1000} draw={0.5} fill={3.5} y={6} />}
            {f >= POI &&
              courierHex.map((h, i) => <H3Layer key={i} hexes={[h]} color="#7cc0ff" width={14} reveal={rev(POI + 20 + i * 8)} origin={h.center} speed={1000} draw={0.5} fill={3} y={6} />)}
            {f >= POI &&
              (['A', 'B', 'C'] as const).map((k, i) => <CourierCar key={k} at={COURIERS[k]} heading={i * 1.3} color="#7cc0ff" scale={6} opacity={prog(f, POI + 20 + i * 8, 12)} />)}
            {f >= IDS && idCells.map((h, i) => <Glow key={i} at={[h.center[0], h.center[1], 10]} size={200} color="#a5d8ff" opacity={idO * (0.5 + 0.5 * Math.sin((f - IDS) / 6 + i))} />)}
          </CityCanvas>
          {/* légendes des résolutions */}
          <LayerTag res={7} label="Grandes régions" area="≈ 5 km²" color="#2563eb" o={inOut(f, L7 + 6, POI + 10, 14)} y={300} />
          <LayerTag res={8} label="Secteurs" area="≈ 0,7 km²" color="#38bdf8" o={inOut(f, L8 + 6, POI + 10, 14)} y={390} />
          <LayerTag res={9} label="Cellules fines" area="≈ 0,1 km²" color="#a5d8ff" o={inOut(f, L9 + 6, POI + 10, 14)} y={480} />
          {/* identifiants uniques */}
          {idO > 0 &&
            idCells.map((h, i) => {
              const p = project(cam3, h.center[0], h.center[1], 0);
              const chars = Math.floor(interpolate(f, [IDS + i * 10, IDS + i * 10 + 18], [0, 15], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
              return (
                <div key={i} style={{ position: 'absolute', left: p.x + [40, -330, 40][i], top: p.y + [-70, -20, 30][i], opacity: idO * prog(f, IDS + i * 10, 8), background: 'rgba(6,12,24,0.85)', border: '1.5px solid #a5d8ff88', borderRadius: 12, padding: '8px 14px' }}>
                  <div style={{ fontSize: 15, color: THEME.textDim, letterSpacing: 2 }}>IDENTIFIANT H3</div>
                  <div style={{ fontSize: 26, color: '#fff', fontFamily: THEME.mono, letterSpacing: 1 }}>{h.id.slice(0, chars)}</div>
                </div>
              );
            })}
          {/* restaurant et livreurs dans leurs cellules */}
          <MapLabel cam={cam3} at={RESTAURANT} h={40} kind="store" color={THEME.green} title="Restaurant" sub={`Cellule ${KEY_CELLS.restaurant.slice(0, 9)}…`} appear={poiO} />
          {(['A', 'B', 'C'] as const).map((k, i) => (
            <MapLabel key={k} cam={cam3} at={COURIERS[k]} h={20} kind="car" color={THEME.blueLight} title={`Livreur ${k}`} appear={prog(f, POI + 24 + i * 8, 14, easeOut)} scale={0.8} side={i === 2 ? 'left' : 'right'} />
          ))}
          <Panel style={{ position: 'absolute', left: 90, bottom: 150, width: 560, padding: '20px 26px', opacity: inOut(f, POI + 60, T.end, 16) }}>
            <div style={{ fontSize: 18, letterSpacing: 3, color: THEME.greenBright, fontWeight: 600 }}>PROXIMITÉ</div>
            <div style={{ fontSize: 24, marginTop: 8, lineHeight: 1.35 }}>Les cellules voisines du restaurant permettent de repérer rapidement ce qui se trouve à proximité.</div>
          </Panel>
          <div style={{ position: 'absolute', right: 90, bottom: 150, width: 560, opacity: inOut(f, NOTE, T.end, 16), fontSize: 19, lineHeight: 1.45, color: 'rgba(230,237,247,0.9)', borderLeft: `3px solid ${THEME.blueLight}`, padding: '14px 20px', background: 'rgba(6,12,24,0.82)', borderRadius: '0 14px 14px 0' }}>
            H3 est l’un des outils géospatiaux d’Uber. L’attribution d’une course combine aussi d’autres données et algorithmes.
          </div>
        </AbsoluteFill>
      )}
      {/* titre H3 */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 360, textAlign: 'center', opacity: titleO, transform: `scale(${0.94 + 0.06 * titleO})` }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 34, background: 'rgba(6,12,24,0.75)', border: `1.5px solid ${THEME.panelBorder}`, borderRadius: 28, padding: '30px 48px' }}>
          <svg width="120" height="120" viewBox="-60 -60 120 120">
            <polygon points={Array.from({ length: 6 }, (_, i) => `${54 * Math.cos((Math.PI / 3) * i)},${54 * Math.sin((Math.PI / 3) * i)}`).join(' ')} fill="rgba(59,130,246,0.2)" stroke="#7cc0ff" strokeWidth="4" />
            <text x="0" y="16" textAnchor="middle" fontSize="46" fontWeight="800" fill="#fff" fontFamily="Inter">H3</text>
          </svg>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 50, fontWeight: 800, color: '#fff' }}>H3</div>
            <div style={{ fontSize: 26, color: THEME.text, marginTop: 4 }}>Système d’indexation géospatiale hexagonal</div>
            <div style={{ fontSize: 21, color: THEME.textDim, marginTop: 6 }}>Développé initialement par Uber · open source</div>
          </div>
        </div>
      </div>
      <Chapter n={3} label="La ville découpée en zones" opacity={inOut(f, 6, T.end - 10, 14)} />
      <Cinematic />
      <Sfx name="traffic_amb" at={0} dur={GLOBE_IN + 10} volume={0.25} fadeOut={30} loop />
      <Sfx name="whoosh_deep" at={GLOBE_IN - 10} volume={0.45} />
      <Sfx name="hex_shimmer" at={GLOBE_IN + 20} volume={0.4} />
      <Sfx name="whoosh" at={GLOBE_OUT - 14} volume={0.45} />
      <Sfx name="hex_shimmer" at={L7} volume={0.4} />
      <Sfx name="hex_shimmer" at={L8} volume={0.3} />
      <Sfx name="hex_shimmer" at={L9} volume={0.25} />
      {idCells.map((_, i) => <Sfx key={i} name="data_blips" at={IDS + i * 10} volume={0.18} dur={30} />)}
      <Sfx name="ding" at={POI} volume={0.35} />
      {[0, 1, 2].map((i) => <Sfx key={i} name="hex_tick" at={POI + 22 + i * 8} volume={0.4} />)}
      <Sfx name="scan" at={POI + 44} volume={0.35} />
    </AbsoluteFill>
  );
};
