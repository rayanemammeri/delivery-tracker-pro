/** SCÈNE 1 — Le client passe commande. */
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { CityCanvas } from '../components/three/CityCanvas';
import { arrCam, camArr } from '../components/three/camera';
import { DataArc, Beacon, Glow } from '../components/three/primitives';
import { CLIENT, RESTAURANT, buildings, CLIENT_BUILDING, RESTAURANT_BUILDING } from '../maps/city';
import { keyframes, prog, easeOut, easeInOut, inOut, easeIn } from '../animations/easing';
import { Phone } from '../components/ui/Phone';
import { OrderApp, APP_T } from '../components/ui/OrderApp';
import { Person, LOOKS, PhoneInHand } from '../components/ui/Person';
import { MapLabel } from '../components/ui/MapLabel';
import { Cinematic } from '../components/ui/Cinematic';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s01');
const APP0 = 205; // début de l'interface
const PULSE = APP0 + APP_T.confirmed + 30; // l'impulsion quitte le téléphone
const MAP2 = PULSE + 62; // retour sur la carte
const cb = buildings[CLIENT_BUILDING];
const rb = buildings[RESTAURANT_BUILDING];
const SERVER: [number, number, number] = [(CLIENT[0] + RESTAURANT[0]) / 2 + 200, (CLIENT[1] + RESTAURANT[1]) / 2 + 380, 520];

/** Salon de nuit (illustration). */
const LivingRoom: React.FC<{ f: number }> = ({ f }) => {
  const lift = prog(f, 175, 30, easeInOut);
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b2740" /><stop offset="1" stopColor="#0f1626" /></linearGradient>
        <radialGradient id="lamp" cx="0.22" cy="0.38" r="0.55"><stop offset="0" stopColor="#ffcf8a" stopOpacity="0.45" /><stop offset="1" stopColor="#ffcf8a" stopOpacity="0" /></radialGradient>
        <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a1326" /><stop offset="1" stopColor="#1d3456" /></linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#wall)" />
      {/* fenêtre sur la ville */}
      <g transform="translate(1060 150)">
        <rect width="700" height="520" rx="8" fill="url(#night)" />
        {Array.from({ length: 22 }, (_, i) => {
          const x = i * 34 - 10; const h = 120 + ((i * 97) % 230);
          return (
            <g key={i}>
              <rect x={x} y={520 - h} width={30} height={h} fill="#0b1424" />
              {Array.from({ length: Math.floor(h / 22) }, (_, k) => ((i * 7 + k * 13) % 5 < 2 ? <rect key={k} x={x + 6 + ((k * 5) % 12)} y={520 - h + 10 + k * 22} width={5} height={7} fill={(i + k) % 3 ? '#ffd28a' : '#cfe3ff'} opacity={0.85} /> : null))}
            </g>
          );
        })}
        <rect width="700" height="520" rx="8" fill="none" stroke="#2a3a55" strokeWidth="18" />
        <line x1="350" y1="0" x2="350" y2="520" stroke="#2a3a55" strokeWidth="12" />
      </g>
      <path d="M1020 120 Q1060 400 1030 700 L980 700 Q1000 400 980 120Z" fill="#30486b" />
      <path d="M1800 120 Q1760 400 1790 700 L1840 700 Q1820 400 1840 120Z" fill="#30486b" />
      {/* lampadaire */}
      <rect x="380" y="300" width="8" height="560" fill="#2a2f3a" />
      <path d="M320 300 L448 300 L420 220 L348 220Z" fill="#f5d7a1" />
      <rect width="1920" height="1080" fill="url(#lamp)" />
      {/* sol */}
      <rect y="860" width="1920" height="220" fill="#151d2c" />
      <rect y="860" width="1920" height="6" fill="#0c111b" />
      {/* plante */}
      <g transform="translate(1850 860)">
        <path d="M-40 0 L40 0 L30 -70 L-30 -70Z" fill="#c2733f" />
        {[-50, -25, 0, 25, 50].map((a, i) => <ellipse key={i} cx={Math.sin((a * Math.PI) / 180) * 70} cy={-140 - (i % 2) * 30} rx="22" ry="70" fill={i % 2 ? '#166534' : '#15803d'} transform={`rotate(${a} 0 -70)`} />)}
      </g>
      {/* canapé */}
      <g transform="translate(520 640)">
        <rect x="0" y="40" width="760" height="200" rx="40" fill="#34506f" />
        <rect x="40" y="-60" width="680" height="170" rx="40" fill="#3d5d80" />
        <rect x="-30" y="40" width="110" height="210" rx="40" fill="#2c4562" />
        <rect x="680" y="40" width="110" height="210" rx="40" fill="#2c4562" />
        <rect x="80" y="90" width="300" height="70" rx="26" fill="#44678d" />
        <rect x="390" y="90" width="300" height="70" rx="26" fill="#44678d" />
      </g>
      {/* personnage assis */}
      <Person
        look={LOOKS.client}
        x={760}
        y={742}
        scale={1.55}
        pose={{
          sit: true,
          armR: [-60 - lift * 60, -70 + lift * 10],
          armL: [20, -40],
          headTilt: 6 + lift * 6,
          smile: 0.45,
          blink: f % 90 > 84,
          lookX: 0.6,
          holdR: <PhoneInHand s={1.4} glow={0.4 + lift * 0.6} />,
        }}
      />
      {/* table basse */}
      <rect x="1180" y="850" width="320" height="22" rx="8" fill="#5b4636" />
      <rect x="1210" y="872" width="14" height="80" fill="#4a382b" />
      <rect x="1456" y="872" width="14" height="80" fill="#4a382b" />
    </svg>
  );
};

export const S01Order: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;

  // ---------- Phase A : vue aérienne → immeuble du client ----------
  const camA = arrCam(
    keyframes(f, [
      { f: 0, v: camArr({ tx: CLIENT[0] - 900, ty: CLIENT[1] + 700, dist: 4300, az: -35, tilt: 52, fov: 38 }) },
      { f: 120, v: camArr({ tx: cb.x - 60, ty: cb.y + 40, dist: 900, az: 15, tilt: 63, fov: 38 }), ease: easeInOut },
      { f: 175, v: camArr({ tx: cb.x, ty: cb.y, dist: 190, az: 25, tilt: 72, fov: 38 }), ease: easeIn },
    ]),
  );
  camA.tz = interpolate(f, [100, 175], [0, cb.h * 0.7], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const titleO = inOut(f, 18, 118, 16);
  const interiorO = prog(f, 150, 24, easeOut);

  // ---------- Phase D : téléphone ----------
  const phoneIn = prog(f, APP0 - 25, 30, easeOut);
  const phoneOut = prog(f, PULSE + 6, 26, easeIn);
  const appF = f - APP0;

  // ---------- Phase F : retour sur la carte, impulsions ----------
  const mapO = prog(f, MAP2 - 10, 16, easeOut);
  const camF = arrCam(
    keyframes(f, [
      { f: MAP2 - 10, v: camArr({ tx: (CLIENT[0] + RESTAURANT[0]) / 2 + 200, ty: (CLIENT[1] + RESTAURANT[1]) / 2 - 300, dist: 2300, az: -10, tilt: 58, fov: 40 }) },
      { f: T.end, v: camArr({ tx: (CLIENT[0] + RESTAURANT[0]) / 2 + 150, ty: (CLIENT[1] + RESTAURANT[1]) / 2 - 100, dist: 3300, az: 6, tilt: 52, fov: 40 }), ease: easeInOut },
    ]),
  );
  const arc1 = prog(f, MAP2 + 8, 42, easeInOut);
  const arc2 = prog(f, MAP2 + 20, 48, easeInOut);
  const lblO = (s: number) => prog(f, s, 14, easeOut);

  return (
    <AbsoluteFill style={{ background: THEME.bg0 }}>
      {/* Phase A */}
      {f < 180 && (
        <AbsoluteFill>
          <CityCanvas cam={camA} t={t} highlightClient={prog(f, 70, 40)} />
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,9,18,0.55), rgba(5,9,18,0) 40%, rgba(5,9,18,0) 70%, rgba(5,9,18,0.6))' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', opacity: titleO, fontFamily: THEME.fontDisplay, transform: `translateY(${(1 - titleO) * 20}px)` }}>
            <div style={{ fontSize: 26, letterSpacing: 12, color: THEME.greenBright, fontWeight: 600 }}>DOCUMENTAIRE</div>
            <div style={{ fontSize: 92, fontWeight: 800, color: '#fff', letterSpacing: -1, marginTop: 14, textShadow: '0 10px 40px rgba(0,0,0,0.6)' }}>Comment fonctionne Uber Eats ?</div>
            <div style={{ width: 120 * titleO, height: 3, background: THEME.green, margin: '26px auto 0' }} />
            <div style={{ fontSize: 30, color: 'rgba(255,255,255,0.8)', marginTop: 22, fontWeight: 400 }}>Dans les coulisses d’une livraison</div>
          </div>
        </AbsoluteFill>
      )}
      {/* Phase B/C : intérieur */}
      {f >= 150 && f < PULSE + 40 && (
        <AbsoluteFill style={{ opacity: interiorO }}>
          <AbsoluteFill
            style={{
              transform: `scale(${1.15 - 0.15 * interiorO + prog(f, 185, 40, easeInOut) * 0.5}) translate(${prog(f, 185, 40, easeInOut) * 120}px, ${prog(f, 185, 40, easeInOut) * 40}px)`,
              filter: `blur(${prog(f, APP0 - 20, 25) * 14}px) brightness(${1 - prog(f, APP0 - 20, 25) * 0.45})`,
            }}
          >
            <LivingRoom f={f} />
          </AbsoluteFill>
        </AbsoluteFill>
      )}
      {/* Phase D : interface du téléphone */}
      {f >= APP0 - 25 && f < PULSE + 40 && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ transform: `perspective(2400px) translateY(${(1 - phoneIn) * 500 - phoneOut * 60}px) scale(${(0.86 + 0.14 * phoneIn) * (1 - phoneOut * 0.35)}) rotate(${(1 - phoneIn) * 8}deg) rotateY(${Math.sin(f / 70) * 6 - 4}deg) rotateX(${Math.cos(f / 90) * 3 + 2}deg)`, opacity: 1 - phoneOut }}>
            <Phone time="20:41">
              <OrderApp f={appF} />
            </Phone>
          </div>
          {/* impulsion lumineuse qui quitte le téléphone */}
          {f >= PULSE - 4 && (
            <div
              style={{
                position: 'absolute', left: 960 - 160, top: interpolate(f, [PULSE, PULSE + 40], [520, -260], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeIn }) - 160,
                width: 320, height: 320, borderRadius: 160, background: 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(124,192,255,1) 22%, rgba(59,130,246,0.55) 45%, rgba(59,130,246,0) 70%)', boxShadow: '0 0 120px 40px rgba(59,130,246,0.35)',
                transform: `scale(${interpolate(f, [PULSE - 4, PULSE + 8, PULSE + 40], [0.1, 1.2, 0.6], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })})`, 
              }}
            />
          )}
        </AbsoluteFill>
      )}
      {/* Phase F : carte, l'impulsion rejoint le restaurant et les serveurs */}
      {f >= MAP2 - 10 && (
        <AbsoluteFill style={{ opacity: mapO }}>
          <CityCanvas cam={camF} t={t} dim={0.15} highlightClient={1} highlightRestaurant={prog(f, MAP2 + 30, 20)}>
            <Beacon at={[cb.x, cb.y]} height={420} color="#3b82f6" opacity={0.8} width={10} />
            <DataArc from={[cb.x, cb.y, cb.h]} to={[rb.x, rb.y, rb.h]} height={700} progress={arc1} color="#3ee07f" width={10} tail={0.45} />
            <DataArc from={[cb.x, cb.y, cb.h]} to={SERVER} height={300} progress={arc2} color="#7cc0ff" width={10} tail={0.45} />
            <Glow at={SERVER} size={420 * prog(f, MAP2 + 50, 20, easeOut)} color="#7cc0ff" opacity={0.9} />
            <Glow at={[rb.x, rb.y, rb.h + 10]} size={260 * prog(f, MAP2 + 44, 16, easeOut)} color="#3ee07f" opacity={0.9} />
          </CityCanvas>
          <MapLabel cam={camF} at={[cb.x, cb.y]} h={cb.h + 30} kind="home" color={THEME.blue} title="Client" sub="Commande n° 48291" appear={lblO(MAP2)} />
          <MapLabel cam={camF} at={[rb.x, rb.y]} h={rb.h + 30} kind="store" color={THEME.green} title="Restaurant" sub="Le Comptoir Burger" appear={lblO(MAP2 + 46)} side="left" />
          <MapLabel cam={camF} at={[SERVER[0], SERVER[1]]} h={SERVER[2] + 120} kind="store" color={THEME.blueLight} title="Serveurs" sub="Plateforme de commande" appear={lblO(MAP2 + 56)} />
        </AbsoluteFill>
      )}
      <Cinematic />

      {/* ---------- Son ---------- */}
      <Sfx name="traffic_amb" at={0} dur={185} volume={0.35} fadeIn={20} fadeOut={40} loop />
      <Sfx name="impact" at={14} volume={0.55} />
      <Sfx name="whoosh_deep" at={128} volume={0.45} />
      <Sfx name="ui_swipe" at={APP0 - 22} volume={0.4} />
      {[APP_T.tapIcon, APP_T.tapResto, APP_T.add1, APP_T.add2, APP_T.add3, APP_T.tapCart, APP_T.tapValidate, APP_T.tapPay].map((k, i) => (
        <Sfx key={i} name="ui_tap" at={APP0 + k} volume={0.55} />
      ))}
      <Sfx name="ui_swipe" at={APP0 + APP_T.resto} volume={0.3} />
      <Sfx name="ui_swipe" at={APP0 + APP_T.pay} volume={0.3} />
      <Sfx name="confirm" at={APP0 + APP_T.confirmed} volume={0.5} />
      <Sfx name="pulse_send" at={PULSE - 4} volume={0.6} />
      <Sfx name="whoosh" at={MAP2 - 16} volume={0.45} />
      <Sfx name="traffic_amb" at={MAP2 - 10} dur={T.end - MAP2 + 10} volume={0.22} fadeIn={20} fadeOut={20} loop />
      <Sfx name="data_blips" at={MAP2 + 10} volume={0.35} />
      <Sfx name="ding" at={MAP2 + 50} volume={0.3} />
    </AbsoluteFill>
  );
};
