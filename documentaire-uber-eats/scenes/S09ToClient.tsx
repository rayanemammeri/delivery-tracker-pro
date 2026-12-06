/** SCÈNE 9 — Livraison vers le client, puis remise du sac en bas de l'immeuble. */
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { DriveShot } from '../components/three/DriveShot';
import { ROUTE_TO_CLIENT } from '../maps/city';
import { prog, inOut, easeOut, easeInOut } from '../animations/easing';
import { Person, LOOKS, PaperBag, DeliveryBag } from '../components/ui/Person';
import { NightSkyline, StreetLamp, SideCar } from '../components/ui/Street';
import { Cinematic, Chapter, Panel } from '../components/ui/Cinematic';
import { Check } from '../components/ui/Icons';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s09');
const DRIVE0 = 30;
const DRIVE1 = Math.min(T.sent(1).end + 4, T.end - 200);
const DOOR0 = DRIVE1 + 22; // bascule vers l'illustration
const FADE = 18;
// chronologie de la remise (relative à DOOR0)
const WALK_END = 44;
const OPEN = 46;
const GIVE = 78;
const TAKEN = 98;

const GROUND = 900;

const Doorstep: React.FC<{ g: number }> = ({ g }) => {
  const walk = prog(g, 0, WALK_END, easeInOut);
  const cx = interpolate(walk, [0, 1], [380, 820]);
  const walking = g < WALK_END;
  const open = prog(g, OPEN, 18, easeOut);
  const give = inOut(g, GIVE - 14, TAKEN + 30, 12);
  const taken = g >= TAKEN;
  const clientIn = prog(g, OPEN + 4, 14, easeOut);
  const push = interpolate(g, [0, 200], [1.0, 1.07], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: '58% 62%' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        <defs>
          <linearGradient id="lobby" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe2b0" /><stop offset="1" stopColor="#c98a4a" /></linearGradient>
          <radialGradient id="doorspill" cx="0.5" cy="0" r="0.9"><stop offset="0" stopColor="#ffd9a0" stopOpacity={0.45} /><stop offset="1" stopColor="#ffd9a0" stopOpacity="0" /></radialGradient>
          <clipPath id="doorway"><rect x={900} y={470} width={240} height={GROUND - 470} /></clipPath>
        </defs>
        <NightSkyline seed={23} base={420} />
        {/* immeuble du client */}
        <rect x={560} y={120} width={1100} height={GROUND - 120} fill="#1b2436" />
        {Array.from({ length: 4 }, (_, r) =>
          Array.from({ length: 6 }, (_, c) => {
            const lit = Math.sin(r * 17.3 + c * 5.1) > -0.2;
            return <rect key={`${r}-${c}`} x={600 + c * 175} y={160 + r * 74} width={110} height={50} rx={3} fill={lit ? '#ffd28a' : '#0d1422'} opacity={lit ? 0.75 : 1} />;
          }),
        )}
        <rect x={560} y={440} width={1100} height={16} fill="#2a3449" />
        {/* entrée */}
        <rect x={880} y={456} width={280} height={GROUND - 456} fill="#0f1520" />
        <rect x={900} y={470} width={240} height={GROUND - 470} fill="url(#lobby)" />
        <g clipPath="url(#doorway)">
          <rect x={960} y={560} width={120} height={150} rx={6} fill="#b07a45" opacity={0.6} />
          <g opacity={clientIn}>
            <Person
              look={LOOKS.client}
              x={1010}
              y={GROUND - 108}
              scale={0.88}
              pose={{ facing: -1, smile: 0.4 + clientIn * 0.5 + (taken ? 0.2 : 0), armR: [-give * 55, -15], blink: g % 80 > 75, lookX: 0.4, holdR: taken ? <g transform="translate(0 6)"><PaperBag s={0.9} /></g> : undefined }}
            />
          </g>
          {/* battant de porte vitré qui pivote */}
          <g transform={`translate(1140 0) scale(${1 - open * 0.82} 1) translate(-1140 0)`}>
            <rect x={900} y={470} width={240} height={GROUND - 470} fill="#9fc3e6" opacity={0.28} stroke="#0f1520" strokeWidth={10} />
            <rect x={920} y={680} width={10} height={70} rx={4} fill="#cbd5e1" />
          </g>
        </g>
        <text x={1020} y={447} textAnchor="middle" fontSize={22} fontWeight={700} fill="#cbd5e1" fontFamily={THEME.font} letterSpacing={4}>
          N° 24
        </text>
        {/* interphone */}
        <rect x={1180} y={640} width={46} height={80} rx={6} fill="#334155" />
        <circle cx={1203} cy={662} r={7} fill={g > 26 && g < OPEN ? THEME.greenBright : '#475569'} />
        {[0, 1, 2].map((k) => <rect key={k} x={1190} y={680 + k * 11} width={26} height={6} rx={2} fill="#64748b" />)}
        {/* trottoir et rue */}
        <rect x={880} y={GROUND} width={280} height={60} fill="url(#doorspill)" />
        <rect y={GROUND} width={1920} height={30} fill="#273042" />
        <rect y={GROUND + 30} width={1920} height={8} fill="#161c27" />
        <rect y={GROUND + 38} width={1920} height={200} fill="#10141c" />
        <StreetLamp x={420} ground={GROUND} />
        <SideCar x={200} ground={995} lights={0.5} />
        {/* livreur */}
        <Person
          look={LOOKS.courier}
          x={cx}
          y={GROUND - 105}
          scale={0.9}
          pose={{
            facing: 1,
            walk: walking ? g * 0.36 : undefined,
            armR: [-give * 62, -12 + give * 4],
            armL: [10, -20],
            smile: 0.55,
            blink: g % 90 > 85,
            holdR: !taken ? <g transform="translate(0 8)"><PaperBag s={0.95} /></g> : undefined,
            holdL: <g transform="translate(0 4)"><DeliveryBag s={0.7} /></g>,
          }}
        />
      </svg>
    </AbsoluteFill>
  );
};

export const S09ToClient: React.FC = () => {
  const f = useCurrentFrame();
  const g = f - DOOR0;
  const doorO = prog(f, DOOR0 - FADE, FADE, easeInOut);
  const badge = prog(g, TAKEN + 8, 16, easeOut);
  return (
    <AbsoluteFill style={{ background: THEME.bg0, fontFamily: THEME.font }}>
      {f < DOOR0 + 2 && (
        <DriveShot
          f={f}
          route={ROUTE_TO_CLIENT}
          driveStart={DRIVE0}
          driveEnd={DRIVE1}
          drawStart={4}
          etaMin={8}
          from={{ title: 'Le Comptoir Burger', kind: 'store', color: THEME.green }}
          to={{ title: 'Client', sub: 'Adresse de livraison', kind: 'home', color: THEME.blue }}
          destination="Adresse du client"
          routeColor="#3ee07f"
          highlightRestaurant={0.5}
          highlightClient={1}
          t0={260}
        />
      )}
      {f >= DOOR0 - FADE && (
        <AbsoluteFill style={{ opacity: doorO }}>
          <Doorstep g={g} />
          <Panel style={{ position: 'absolute', right: 90, top: 150, padding: '18px 26px', display: 'flex', alignItems: 'center', gap: 16, opacity: badge, transform: `translateY(${(1 - badge) * 16}px)` }}>
            <Check size={44} progress={badge} />
            <div>
              <div style={{ fontSize: 26, fontWeight: 700 }}>Commande remise au client</div>
              <div style={{ fontSize: 18, color: THEME.textDim, marginTop: 2 }}>#UE-48291</div>
            </div>
          </Panel>
        </AbsoluteFill>
      )}
      <Chapter n={9} label="Livraison au client" opacity={inOut(f, 6, T.end - 10, 14)} />
      <Cinematic />
      <Sfx name="car_depart" at={DRIVE0 - 12} volume={0.35} />
      <Sfx name="engine_loop" at={DRIVE0 + 16} dur={DRIVE1 - DRIVE0 - 16} volume={0.3} loop fadeIn={20} fadeOut={30} />
      <Sfx name="traffic_amb" at={0} dur={DOOR0} volume={0.28} loop fadeIn={10} fadeOut={20} />
      <Sfx name="ui_swipe" at={4} volume={0.3} />
      <Sfx name="car_arrive" at={DRIVE1 - 50} volume={0.35} />
      <Sfx name="ding" at={DRIVE1} volume={0.32} />
      <Sfx name="whoosh" at={DOOR0 - FADE} volume={0.3} />
      <Sfx name="footsteps" at={DOOR0} dur={WALK_END} volume={0.35} loop fadeOut={6} />
      <Sfx name="door_bell" at={DOOR0 + 26} volume={0.3} />
      <Sfx name="bag_rustle" at={DOOR0 + GIVE} volume={0.45} />
      <Sfx name="ui_tap" at={DOOR0 + TAKEN + 8} volume={0.35} />
    </AbsoluteFill>
  );
};
