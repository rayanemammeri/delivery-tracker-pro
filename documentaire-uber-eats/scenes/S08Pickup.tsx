/** SCÈNE 8 — Récupération de la commande au restaurant. */
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { prog, easeOut, easeInOut, easeIn, inOut } from '../animations/easing';
import { Person, LOOKS, PaperBag } from '../components/ui/Person';
import { NightSkyline, StreetLamp, SideCar } from '../components/ui/Street';
import { Cinematic, Chapter, Panel } from '../components/ui/Cinematic';
import { Check, Glyph } from '../components/ui/Icons';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s08');
// chronologie (images relatives à la scène)
const PARK = 48; // la voiture est garée
const OUT_CAR = 56; // le livreur sort
const AT_DOOR = 100; // arrive à la porte
const INSIDE = 108; // visible à travers la vitrine
const HANDOFF = 126; // le sac change de mains
const EXIT = 146; // ressort avec le sac
const BACK_CAR = 204; // remonte en voiture
const SWITCH = Math.max(EXIT + 6, T.word('actualise', 1, 160)); // statut « Commande récupérée »
const STEPS = SWITCH + 34;
const LEAVE = Math.max(BACK_CAR + 40, T.end - 110);

const GROUND = 880; // trottoir (pieds)
const ROAD = 968; // bas des roues
const SHIFT = -300; // décalage de la façade (laisse la place au panneau de statut)
const DOOR_X = 890 + SHIFT;
const CAR_X = 300;

const Storefront: React.FC<{ f: number; doorOpen: number; children?: React.ReactNode }> = ({ f, doorOpen, children }) => (
  <g transform={`translate(${SHIFT} 0)`}>
    <defs>
      <linearGradient id="interior" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffcf8a" />
        <stop offset="0.6" stopColor="#f0a85a" />
        <stop offset="1" stopColor="#8a5a2b" />
      </linearGradient>
      <filter id="neon" x="-20%" y="-50%" width="140%" height="200%">
        <feGaussianBlur stdDeviation="6" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <clipPath id="vitrine"><rect x={1000} y={480} width={520} height={330} rx={6} /></clipPath>
      <radialGradient id="spill" cx="0.5" cy="0" r="0.8"><stop offset="0" stopColor="#ffcf8a" stopOpacity="0.35" /><stop offset="1" stopColor="#ffcf8a" stopOpacity="0" /></radialGradient>
    </defs>
    {/* façade */}
    <rect x={740} y={240} width={840} height={GROUND - 240} fill="#1a2234" />
    <rect x={740} y={240} width={840} height={30} fill="#141b2a" />
    {Array.from({ length: 3 }, (_, i) => <rect key={i} x={800 + i * 260} y={140} width={180} height={70} fill="#0e1625" />)}
    <rect x={720} y={210} width={880} height={36} fill="#232d42" />
    {/* enseigne néon */}
    <rect x={800} y={300} width={720} height={110} rx={12} fill="#0c1220" stroke="#2c3a52" strokeWidth={4} />
    <text x={1160} y={372} textAnchor="middle" fontSize={56} fontWeight={800} letterSpacing={6} fill="#bbf7d0" filter="url(#neon)" fontFamily={THEME.font} opacity={0.9 + 0.1 * Math.sin(f / 3)}>
      LE COMPTOIR BURGER
    </text>
    {/* store (auvent) */}
    <path d="M760 430 L1560 430 L1530 470 L790 470Z" fill="#15803d" />
    {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${790 + i * 46} 470 q23 22 46 0`} fill={i % 2 ? '#15803d' : '#f8fafc'} />)}
    {/* vitrine : intérieur chaud */}
    <rect x={1000} y={480} width={520} height={330} rx={6} fill="url(#interior)" />
    <g clipPath="url(#vitrine)">
      {/* étagères et menu au mur */}
      <rect x={1040} y={510} width={200} height={90} rx={6} fill="#1f2937" />
      {[0, 1, 2].map((k) => <rect key={k} x={1056} y={526 + k * 24} width={120 - k * 20} height={10} rx={4} fill="#fbbf24" opacity={0.8} />)}
      <rect x={1290} y={530} width={200} height={8} fill="#7c4a1e" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={1300 + k * 46} y={500} width={30} height={30} rx={4} fill={k % 2 ? '#fde68a' : '#fca5a5'} opacity={0.8} />)}
      {children}
      {/* comptoir */}
      <rect x={1000} y={720} width={520} height={100} fill="#3f2a1a" />
      <rect x={1000} y={712} width={520} height={14} fill="#5b3a22" />
      <rect x={1030} y={680} width={60} height={34} rx={6} fill="#0f172a" />
      <rect x={1036} y={686} width={48} height={22} rx={3} fill="#38bdf8" opacity={0.7} />
    </g>
    {/* reflets de vitre */}
    <path d="M1000 480 L1120 480 L1000 640Z" fill="#fff" opacity={0.08} />
    <path d="M1300 480 L1360 480 L1180 810 L1120 810Z" fill="#fff" opacity={0.05} />
    <rect x={1000} y={480} width={520} height={330} rx={6} fill="none" stroke="#0f1520" strokeWidth={14} />
    <rect x={1250} y={480} width={10} height={330} fill="#0f1520" />
    {/* porte vitrée (coulissante) */}
    <rect x={820} y={500} width={150} height={GROUND - 500} fill="url(#interior)" opacity={0.85} />
    <g transform={`translate(${-doorOpen * 120} 0)`}>
      <rect x={820} y={500} width={150} height={GROUND - 500} fill="#ffd9a0" opacity={0.25} stroke="#0f1520" strokeWidth={10} />
      <rect x={940} y={660} width={8} height={60} rx={3} fill="#cbd5e1" />
    </g>
    <rect x={810} y={490} width={170} height={14} fill="#0f1520" />
    {/* halo au sol devant la vitrine */}
    <rect x={720} y={GROUND} width={900} height={80} fill="url(#spill)" />
  </g>
);

export const S08Pickup: React.FC = () => {
  const f = useCurrentFrame();
  // voiture : arrivée, stationnement, départ
  const arrive = prog(f, 0, PARK, easeOut);
  const leave = prog(f, LEAVE, 80, easeIn);
  const carX = interpolate(arrive, [0, 1], [-420, CAR_X]) + leave * 2000;
  const wheel = carX * 1.6;
  const door = Math.max(inOut(f, OUT_CAR - 6, OUT_CAR + 10, 6), inOut(f, BACK_CAR - 6, BACK_CAR + 10, 6));

  // livreur à l'extérieur
  const walkIn = prog(f, OUT_CAR, AT_DOOR - OUT_CAR, easeInOut);
  const walkOut = prog(f, EXIT, BACK_CAR - EXIT, easeInOut);
  const outside1 = f >= OUT_CAR - 4 && f < AT_DOOR + 10;
  const outside2 = f >= EXIT - 4 && f < BACK_CAR + 8;
  const cx = outside1 ? interpolate(walkIn, [0, 1], [CAR_X + 90, DOOR_X]) : interpolate(walkOut, [0, 1], [DOOR_X, CAR_X + 90]);
  const cOpacity = outside1
    ? Math.min(prog(f, OUT_CAR - 4, 8), 1 - prog(f, AT_DOOR, 10))
    : Math.min(prog(f, EXIT - 4, 8), 1 - prog(f, BACK_CAR, 8));
  const doorOpen = Math.max(inOut(f, AT_DOOR - 12, AT_DOOR + 14, 10), inOut(f, EXIT - 10, EXIT + 16, 10));

  // à l'intérieur (vu à travers la vitrine)
  const inX = interpolate(f, [INSIDE, HANDOFF - 6, EXIT - 10, EXIT], [1040, 1170, 1170, 1060], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const inVis = f >= INSIDE - 4 && f < EXIT + 4;
  const inWalking = (f < HANDOFF - 6 || f > EXIT - 12) && inVis;
  const reach = inOut(f, HANDOFF - 16, HANDOFF + 8, 10);
  const hasBag = f >= HANDOFF;

  // statut
  const statusIn = prog(f, 18, 16, easeOut);
  const sw = prog(f, SWITCH, 14, easeOut);
  const steps = prog(f, STEPS, 18, easeOut);
  const push = interpolate(f, [0, T.end], [1.08, 1.0]);
  const pan = interpolate(f, [0, T.end], [40, -30]);

  return (
    <AbsoluteFill style={{ background: THEME.bg0, fontFamily: THEME.font }}>
      <AbsoluteFill style={{ transform: `scale(${push}) translateX(${pan}px)` }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080">
          <NightSkyline seed={11} base={560} parallax={-pan * 0.5} />
          <Storefront f={f} doorOpen={doorOpen}>
            {/* cheffe derrière le comptoir */}
            <Person
              look={LOOKS.chef2}
              x={1380}
              y={720}
              scale={0.72}
              pose={{ facing: -1, armR: [-reach * 70, -20 + reach * 10], smile: 0.6, blink: f % 70 > 65, holdR: !hasBag ? <g transform="translate(0 6)"><PaperBag s={0.8} /></g> : undefined }}
            />
            {inVis && (
              <Person
                look={LOOKS.courier}
                x={inX}
                y={720}
                scale={0.72}
                pose={{
                  facing: f > EXIT - 12 ? -1 : 1,
                  walk: inWalking ? f * 0.38 : undefined,
                  armR: [-reach * 60, -10],
                  smile: 0.5,
                  holdR: hasBag ? <g transform="translate(0 6)"><PaperBag s={0.8} /></g> : undefined,
                }}
              />
            )}
          </Storefront>
          {/* trottoir et chaussée */}
          <rect y={GROUND} width={1920} height={30} fill="#273042" />
          <rect y={GROUND + 30} width={1920} height={8} fill="#161c27" />
          <rect y={GROUND + 38} width={1920} height={200} fill="#10141c" />
          {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 200 - 40} y={1030} width={110} height={8} fill="#e2e8f0" opacity={0.35} />)}
          <StreetLamp x={150} ground={GROUND} />
          <StreetLamp x={1500} ground={GROUND} />
          {/* livreur à l'extérieur */}
          {(outside1 || outside2) && (
            <g opacity={cOpacity}>
              <Person
                look={LOOKS.courier}
                x={cx}
                y={GROUND - 105}
                scale={0.85}
                pose={{
                  facing: outside1 ? 1 : -1,
                  walk: f * 0.36,
                  smile: 0.5,
                  holdR: outside2 ? <g transform="translate(0 8)"><PaperBag s={0.95} /></g> : undefined,
                }}
              />
            </g>
          )}
          <SideCar x={carX} ground={ROAD} wheel={wheel} door={door} lights={f < PARK + 10 || f > LEAVE - 20 ? 1 : 0.4} />
        </svg>
      </AbsoluteFill>

      {/* panneau de statut */}
      <Panel style={{ position: 'absolute', right: 80, top: 130, width: 540, padding: '24px 28px', opacity: statusIn, transform: `translateY(${(1 - statusIn) * 20}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, letterSpacing: 3, color: THEME.blueLight, fontWeight: 600 }}>
          <Glyph name="bag" size={22} color={THEME.blueLight} /> COMMANDE #UE-48291
        </div>
        <div style={{ position: 'relative', height: 64, marginTop: 16 }}>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 14, padding: '0 20px', borderRadius: 32, background: 'rgba(251,191,36,0.14)', border: '1.5px solid rgba(251,191,36,0.6)', opacity: 1 - sw, transform: `scale(${1 - sw * 0.05})` }}>
            <span style={{ width: 14, height: 14, borderRadius: 7, background: THEME.amber, opacity: 0.5 + 0.5 * Math.sin(f / 4) }} />
            <span style={{ fontSize: 26, fontWeight: 700, color: '#fde68a' }}>En attente de récupération</span>
          </div>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 14, padding: '0 14px', borderRadius: 32, background: 'rgba(34,197,94,0.16)', border: '1.5px solid rgba(62,224,127,0.7)', opacity: sw, transform: `scale(${0.92 + sw * 0.08})`, boxShadow: `0 0 ${30 * sw}px rgba(34,197,94,0.35)` }}>
            <Check size={40} progress={prog(f, SWITCH, 18)} />
            <span style={{ fontSize: 26, fontWeight: 700, color: '#bbf7d0' }}>Commande récupérée</span>
          </div>
        </div>
        {/* suivi */}
        <div style={{ overflow: 'hidden', maxHeight: steps * 320, opacity: steps }}>
          <div style={{ height: 1, background: 'rgba(255,255,255,0.12)', margin: '20px 0 16px' }} />
          {[
            ['Commande reçue', true],
            ['Préparation terminée', true],
            ['Commande récupérée', true],
            ['En route vers le client', false],
          ].map(([label, done], i) => {
            const a = prog(f, STEPS + 6 + i * 7, 12, easeOut);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10, opacity: a, transform: `translateX(${(1 - a) * 16}px)` }}>
                {done ? (
                  <Check size={26} progress={a} />
                ) : (
                  <span style={{ width: 26, height: 26, borderRadius: 13, border: `3px solid ${THEME.cyan}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ width: 10, height: 10, borderRadius: 5, background: THEME.cyan, opacity: 0.4 + 0.6 * Math.abs(Math.sin(f / 8)) }} />
                  </span>
                )}
                <span style={{ fontSize: 22, fontWeight: done ? 500 : 700, color: done ? THEME.textDim : '#fff' }}>{label as string}</span>
              </div>
            );
          })}
          <div style={{ marginTop: 18, fontSize: 16, color: THEME.textDim, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: 4, background: THEME.greenBright, opacity: 0.5 + 0.5 * Math.sin(f / 5) }} /> Suivi de la livraison en temps réel
          </div>
        </div>
      </Panel>

      <Chapter n={8} label="Récupération de la commande" opacity={inOut(f, 6, T.end - 10, 14)} />
      <Cinematic />
      <Sfx name="traffic_amb" at={0} dur={T.end} volume={0.22} loop fadeIn={10} fadeOut={20} />
      <Sfx name="car_arrive" at={0} volume={0.38} />
      <Sfx name="car_door" at={OUT_CAR - 4} volume={0.45} />
      <Sfx name="footsteps" at={OUT_CAR + 4} dur={AT_DOOR - OUT_CAR} volume={0.35} loop fadeOut={6} />
      <Sfx name="door_bell" at={AT_DOOR - 6} volume={0.35} />
      <Sfx name="restaurant_amb" at={AT_DOOR - 8} dur={EXIT - AT_DOOR + 26} volume={0.28} fadeIn={8} fadeOut={14} />
      <Sfx name="bag_rustle" at={HANDOFF - 4} volume={0.45} />
      <Sfx name="footsteps" at={EXIT + 2} dur={BACK_CAR - EXIT - 4} volume={0.35} loop fadeOut={6} />
      <Sfx name="confirm" at={SWITCH} volume={0.5} />
      <Sfx name="ui_swipe" at={STEPS} volume={0.25} />
      <Sfx name="car_door" at={BACK_CAR - 2} volume={0.45} />
      <Sfx name="car_depart" at={LEAVE - 12} volume={0.4} />
    </AbsoluteFill>
  );
};
