/** SCÈNE 4 — Recherche du meilleur livreur. */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { CityCanvas } from '../components/three/CityCanvas';
import { arrCam, camArr, project } from '../components/three/camera';
import { CourierCar, Ring, DataArc, Glow } from '../components/three/primitives';
import { RESTAURANT, COURIERS, Vec2 } from '../maps/city';
import { keyframes, prog, easeOut, easeInOut, inOut } from '../animations/easing';
import { Panel, Cinematic, Chapter } from '../components/ui/Cinematic';
import { MapLabel } from '../components/ui/MapLabel';
import { Glyph } from '../components/ui/Icons';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s04');
const S = [0, 1, 2].map((i) => T.sent(i));
const RINGS = 40;
const LINES = S[0].start + 10;
const NEAREST = S[1].start + 10;
const PANEL = S[2].start - 6;
const W_DISPO = T.word('disponibilité', 2, S[2].start + 40);
const W_TEMPS = T.word('temps', 2, S[2].start + 90);
const W_EFF = T.word('efficacité', 2, S[2].start + 150);
const SCORE = W_EFF + 34;
const SEND = SCORE + 46;

type K = 'A' | 'B' | 'C';
const DATA: Record<K, { dist: string; eta: string; dispo: string; dispoOk: boolean; group: string; score: number; heading: number }> = {
  A: { dist: '500 m', eta: '9 min', dispo: 'Termine une livraison', dispoOk: false, group: 'Non', score: 0.46, heading: 0.0 },
  B: { dist: '800 m', eta: '3 min', dispo: 'Disponible', dispoOk: true, group: 'Possible', score: 0.92, heading: Math.PI / 2 },
  C: { dist: '1,5 km', eta: '6 min', dispo: 'Disponible', dispoOk: true, group: 'Non', score: 0.61, heading: Math.PI },
};
const KEYS: K[] = ['A', 'B', 'C'];

/** Position animée des livreurs (léger déplacement le long de leur rue). */
const courierAt = (k: K, f: number): Vec2 => {
  const [x, y] = COURIERS[k];
  if (k === 'A') return [x, y + Math.min(f, 400) * 0.35];
  if (k === 'C') return [x + Math.min(f, 300) * 0.25, y];
  return [x, y];
};

export const S04Dispatch: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30 + 80;
  const cam = arrCam(
    keyframes(f, [
      { f: 0, v: camArr({ tx: RESTAURANT[0] + 700, ty: RESTAURANT[1] - 700, dist: 6200, az: -6, tilt: 28, fov: 40 }) },
      { f: 70, v: camArr({ tx: RESTAURANT[0] + 1060, ty: RESTAURANT[1] - 560, dist: 4300, az: 0, tilt: 40, fov: 40 }), ease: easeInOut },
      { f: SEND, v: camArr({ tx: RESTAURANT[0] + 1040, ty: RESTAURANT[1] - 520, dist: 4100, az: 4, tilt: 43, fov: 40 }), ease: easeInOut },
      { f: T.end, v: camArr({ tx: COURIERS.B[0] + 200, ty: COURIERS.B[1] - 380, dist: 2300, az: 16, tilt: 52, fov: 40 }), ease: easeInOut },
    ]),
  );
  const ring = (i: number) => prog(f, RINGS + i * 12, 30, easeOut);
  const line = (i: number) => prog(f, LINES + i * 10, 26, easeInOut);
  const panelO = prog(f, PANEL, 18, easeOut);
  const chosen = prog(f, SCORE + 10, 16, easeOut);
  const others = 1 - prog(f, SEND, 20) * 0.75;
  const sendP = prog(f, SEND, 36, easeInOut);
  const scan = ((f - RINGS) / 70) * Math.PI * 2;
  const criteria = [
    { key: 'dist', label: 'Distance', icon: 'map' as const, at: PANEL + 8 },
    { key: 'eta', label: 'Temps estimé jusqu’au restaurant', icon: 'clock' as const, at: W_TEMPS },
    { key: 'dispo', label: 'Disponibilité', icon: 'user' as const, at: W_DISPO },
    { key: 'group', label: 'Regroupement de commandes', icon: 'layers' as const, at: W_EFF - 10 },
  ];
  const pos = (k: K) => project(cam, courierAt(k, f)[0], courierAt(k, f)[1], 20);
  return (
    <AbsoluteFill style={{ background: THEME.bg0, fontFamily: THEME.font }}>
      <CityCanvas cam={cam} t={t} dim={0.55} highlightRestaurant={1}>
        {[500, 1000, 1500].map((r, i) => (
          <Ring key={r} at={RESTAURANT} radius={r * ring(i)} width={10} color={i === 0 ? '#3ee07f' : '#7cc0ff'} opacity={0.7 * (1 - prog(f, SEND, 30) * 0.6)} fill={0.05} y={2 + i * 0.1} />
        ))}
        {/* balayage radar */}
        {f > RINGS && f < SCORE && (
          <group position={[RESTAURANT[0], 3, -RESTAURANT[1]]} rotation={[-Math.PI / 2, 0, -scan]}>
            <mesh renderOrder={4}>
              <circleGeometry args={[1500 * ring(2), 64, 0, 0.5]} />
              <meshBasicMaterial color="#7cc0ff" transparent opacity={0.12} depthWrite={false} />
            </mesh>
          </group>
        )}
        {KEYS.map((k, i) => {
          const p = courierAt(k, f);
          const isB = k === 'B';
          return (
            <React.Fragment key={k}>
              <CourierCar at={p} heading={DATA[k].heading} color={isB && chosen > 0 ? '#22c55e' : DATA[k].dispoOk ? '#7cc0ff' : '#fbbf24'} scale={12} opacity={(isB ? 1 : others) * prog(f, LINES + 16 + i * 10, 10)} glow={isB ? 1 + chosen : 0.8} />
              <Glow at={[p[0], p[1], 15]} size={260} color={isB && chosen > 0 ? '#3ee07f' : DATA[k].dispoOk ? '#7cc0ff' : '#fbbf24'} opacity={(isB ? 1 : others) * prog(f, LINES + 16 + i * 10, 10) * 0.8} />
              <DataArc from={[RESTAURANT[0], RESTAURANT[1], 10]} to={[p[0], p[1], 10]} height={120 + i * 40} progress={line(i)} tail={1} width={isB && chosen > 0 ? 9 : 6} color={isB && chosen > 0 ? '#3ee07f' : '#7cc0ff'} opacity={isB ? 1 : others * (1 - chosen * 0.5)} />
            </React.Fragment>
          );
        })}
        {f >= SEND && <DataArc from={[RESTAURANT[0] + 300, RESTAURANT[1] + 600, 900]} to={[COURIERS.B[0], COURIERS.B[1], 15]} height={200} progress={sendP} color="#3ee07f" width={10} tail={0.4} />}
        {f >= SEND + 30 && <Glow at={[COURIERS.B[0], COURIERS.B[1], 20]} size={500 * prog(f, SEND + 30, 20, easeOut)} color="#3ee07f" opacity={1 - prog(f, SEND + 50, 30) * 0.6} />}
      </CityCanvas>
      {/* étiquettes des anneaux */}
      {['500 m', '1 km', '1,5 km'].map((l, i) => {
        const p = project(cam, RESTAURANT[0], RESTAURANT[1] - [500, 1000, 1500][i], 0);
        return (
          <div key={l} style={{ position: 'absolute', left: p.x - 40, top: p.y - 16, width: 80, textAlign: 'center', fontSize: 20, fontWeight: 700, color: i ? THEME.blueLight : THEME.greenBright, opacity: ring(i) * (1 - prog(f, SEND, 30) * 0.7), textShadow: '0 2px 8px #000' }}>{l}</div>
        );
      })}
      <MapLabel cam={cam} at={RESTAURANT} h={40} kind="store" color={THEME.green} title="Restaurant" appear={prog(f, 10, 16, easeOut)} side="right" />
      {/* cartouches des livreurs */}
      {KEYS.map((k, i) => {
        const p = pos(k);
        const o = prog(f, LINES + 16 + i * 10, 14, easeOut) * (k === 'B' ? 1 : others);
        const d = DATA[k];
        const isNearest = k === 'A' && f >= NEAREST;
        return (
          <div key={k} style={{ position: 'absolute', left: p.x + (k === 'B' ? 40 : -300), top: p.y - 70, width: 260, opacity: o, transform: `scale(${0.9 + 0.1 * o})`, color: '#fff' }}>
            <div style={{ background: 'rgba(6,12,24,0.88)', border: `1.5px solid ${k === 'B' && chosen > 0 ? THEME.green : d.dispoOk ? '#7cc0ff88' : '#fbbf2499'}`, borderRadius: 14, padding: '10px 14px', boxShadow: k === 'B' && chosen > 0 ? `0 0 ${30 * chosen}px rgba(34,197,94,0.5)` : undefined }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 22, fontWeight: 800 }}>Livreur {k}</span>
                <span style={{ fontSize: 20, fontWeight: 700, color: THEME.blueLight }}>{d.dist}</span>
              </div>
              <div style={{ fontSize: 17, color: d.dispoOk ? THEME.greenBright : THEME.amber, marginTop: 3 }}>● {d.dispo}</div>
              {isNearest && (
                <div style={{ marginTop: 6, display: 'inline-block', fontSize: 15, fontWeight: 700, color: '#0b1220', background: THEME.amber, borderRadius: 8, padding: '2px 8px', opacity: prog(f, NEAREST, 10) }}>LE PLUS PROCHE</div>
              )}
            </div>
          </div>
        );
      })}
      {/* panneau d'analyse */}
      <Panel style={{ position: 'absolute', right: 70, top: 150, width: 640, padding: '26px 30px', opacity: panelO, transform: `translateX(${(1 - panelO) * 60}px)` }} glow="rgba(59,130,246,0.2)">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 18, letterSpacing: 3, color: THEME.blueLight, fontWeight: 600 }}>
          <Glyph name="bolt" size={22} color={THEME.blueLight} /> ANALYSE ALGORITHMIQUE
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1fr', marginTop: 18, fontSize: 18, rowGap: 0 }}>
          <div />
          {KEYS.map((k) => (
            <div key={k} style={{ textAlign: 'center', fontWeight: 800, fontSize: 21, color: k === 'B' && chosen > 0 ? THEME.greenBright : '#fff', paddingBottom: 10 }}>{k}</div>
          ))}
          {criteria.map((c) => {
            const o = prog(f, c.at, 14, easeOut);
            const active = f >= c.at && f < c.at + 50;
            return (
              <React.Fragment key={c.key}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0', borderTop: '1px solid rgba(148,197,255,0.12)', color: active ? '#fff' : THEME.textDim, opacity: 0.35 + 0.65 * o }}>
                  <Glyph name={c.icon} size={22} color={active ? THEME.cyan : THEME.textDim} />
                  <span style={{ fontWeight: active ? 700 : 500 }}>{c.label}</span>
                </div>
                {KEYS.map((k) => {
                  const d = DATA[k];
                  const v = c.key === 'dist' ? d.dist : c.key === 'eta' ? d.eta : c.key === 'dispo' ? (d.dispoOk ? 'Oui' : 'Dans 6 min') : d.group;
                  const good = c.key === 'dist' ? k === 'A' : c.key === 'eta' ? k === 'B' : c.key === 'dispo' ? d.dispoOk : k === 'B';
                  return (
                    <div key={k} style={{ textAlign: 'center', padding: '12px 0', borderTop: '1px solid rgba(148,197,255,0.12)', opacity: o, fontWeight: 600, color: good ? THEME.greenBright : c.key === 'dispo' && !d.dispoOk ? THEME.amber : THEME.text }}>
                      {v}
                    </div>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
        <div style={{ marginTop: 18, borderTop: '1px solid rgba(148,197,255,0.2)', paddingTop: 16 }}>
          <div style={{ fontSize: 18, color: THEME.textDim, marginBottom: 10 }}>Efficacité globale du trajet</div>
          {KEYS.map((k) => {
            const v = DATA[k].score * prog(f, W_EFF, 40, easeInOut);
            const best = k === 'B' && chosen > 0;
            return (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 9 }}>
                <span style={{ width: 22, fontWeight: 800, color: best ? THEME.greenBright : '#fff' }}>{k}</span>
                <div style={{ flex: 1, height: 14, borderRadius: 7, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <div style={{ width: `${v * 100}%`, height: '100%', borderRadius: 7, background: best ? `linear-gradient(90deg, ${THEME.green}, ${THEME.greenBright})` : 'linear-gradient(90deg, #2563eb, #7cc0ff)' }} />
                </div>
                <span style={{ width: 54, textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{Math.round(v * 100)}</span>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 14, height: 52, borderRadius: 14, background: `rgba(34,197,94,${0.18 * chosen})`, border: `1.5px solid rgba(34,197,94,${chosen})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 21, fontWeight: 700, opacity: chosen, color: THEME.greenBright }}>
          {f >= SEND + 20 ? '✓ Proposition envoyée au livreur B' : 'Meilleur choix : livreur B'}
        </div>
        <div style={{ marginTop: 12, fontSize: 14, color: THEME.textDim, textAlign: 'right' }}>Illustration simplifiée · valeurs fictives</div>
      </Panel>
      <Chapter n={4} label="Recherche du meilleur livreur" opacity={inOut(f, 6, T.end - 10, 14)} />
      <Cinematic />
      <Sfx name="traffic_amb" at={0} dur={T.end} volume={0.18} loop fadeIn={20} fadeOut={20} />
      <Sfx name="scan" at={RINGS} volume={0.4} />
      <Sfx name="scan" at={RINGS + 70} volume={0.25} />
      {KEYS.map((_, i) => <Sfx key={i} name="hex_tick" at={LINES + 16 + i * 10} volume={0.4} />)}
      <Sfx name="ui_swipe" at={PANEL} volume={0.35} />
      <Sfx name="riser" at={W_DISPO - 10} volume={0.3} />
      <Sfx name="data_blips" at={W_TEMPS} volume={0.25} />
      <Sfx name="confirm" at={SCORE + 10} volume={0.4} />
      <Sfx name="pulse_send" at={SEND} volume={0.5} />
    </AbsoluteFill>
  );
};
