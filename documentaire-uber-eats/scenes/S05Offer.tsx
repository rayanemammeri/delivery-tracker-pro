/** SCÈNE 5 — Le livreur reçoit la proposition. */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { CityCanvas } from '../components/three/CityCanvas';
import { arrCam, camArr } from '../components/three/camera';
import { CourierCar, Glow, Ring } from '../components/three/primitives';
import { COURIERS, RESTAURANT } from '../maps/city';
import { keyframes, prog, easeOut, easeInOut, inOut, pop } from '../animations/easing';
import { hash } from '../animations/random';
import { Phone, Tap } from '../components/ui/Phone';
import { Check, Glyph } from '../components/ui/Icons';
import { Cinematic, Chapter } from '../components/ui/Cinematic';
import { MapLabel } from '../components/ui/MapLabel';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s05');
const S = [0, 1, 2].map((i) => T.sent(i));
const NOTIF = T.word('proposition', 0, S[0].start + 70);
const TAP = S[1].end + 4;
const ACCEPTED = TAP + 6;
const MAP = S[2].end - 6;

/** Habitacle de nuit : pare-brise avec lumières de la ville floues, tableau de bord. */
const CarInterior: React.FC<{ f: number }> = ({ f }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080">
    <defs>
      <linearGradient id="sky5" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0a1328" />
        <stop offset="1" stopColor="#1b2d4d" />
      </linearGradient>
      <filter id="bokeh"><feGaussianBlur stdDeviation="9" /></filter>
    </defs>
    <rect width="1920" height="1080" fill="url(#sky5)" />
    <g filter="url(#bokeh)">
      {Array.from({ length: 60 }, (_, i) => {
        const x = ((hash(i) * 2400 + f * (0.6 + hash(i + 9))) % 2200) - 140;
        const y = 280 + hash(i * 3) * 360;
        const r = 10 + hash(i * 5) * 30;
        const c = ['#ffcf8a', '#ff8a6a', '#cfe3ff', '#ffe7b0', '#7cc0ff'][i % 5];
        return <circle key={i} cx={x} cy={y} r={r} fill={c} opacity={0.25 + hash(i * 7) * 0.45} />;
      })}
    </g>
    {/* montants du pare-brise et tableau de bord */}
    <path d="M0 0 L260 0 L120 760 L0 800Z" fill="#05080f" />
    <path d="M1920 0 L1700 0 L1830 760 L1920 800Z" fill="#05080f" />
    <path d="M0 0 H1920 V70 Q960 120 0 70Z" fill="#05080f" />
    <path d="M0 720 Q960 640 1920 720 V1080 H0Z" fill="#0b0f18" />
    <path d="M0 720 Q960 640 1920 720" stroke="#1d2635" strokeWidth="6" fill="none" />
    {/* volant */}
    <g transform="translate(560 1080)">
      <circle r="330" fill="none" stroke="#111722" strokeWidth="56" />
      <circle r="330" fill="none" stroke="#1d2635" strokeWidth="6" />
      <rect x="-60" y="-150" width="120" height="150" rx="30" fill="#111722" />
    </g>
    {/* support de téléphone */}
    <rect x="1230" y="780" width="160" height="40" rx="12" fill="#1a2130" />
    <rect x="1295" y="700" width="30" height="100" rx="10" fill="#1a2130" />
  </svg>
);

const CourierScreen: React.FC<{ f: number }> = ({ f }) => {
  const notif = prog(f, NOTIF, 16, easeOut);
  const countdown = interpolate(f, [NOTIF, TAP], [1, 0.55], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const accepted = prog(f, ACCEPTED, 18, easeOut);
  const pulse = 1 + Math.sin((f - NOTIF) / 5) * 0.02 * (f > S[1].start ? 1 : 0);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0b1220' }}>
      {/* carte stylisée en fond */}
      <svg width="390" height="844" style={{ position: 'absolute', inset: 0 }}>
        <rect width="390" height="844" fill="#101a2c" />
        {Array.from({ length: 14 }, (_, i) => <rect key={`h${i}`} x={0} y={i * 64 + 20} width={390} height={i % 3 ? 6 : 12} fill="#1c2a42" />)}
        {Array.from({ length: 8 }, (_, i) => <rect key={`v${i}`} x={i * 56 + 10} y={0} width={i % 3 ? 6 : 12} height={844} fill="#1c2a42" />)}
        <circle cx="195" cy="420" r="16" fill="#22c55e" stroke="#fff" strokeWidth="4" />
        <circle cx="195" cy="420" r={30 + ((f / 2) % 30)} fill="none" stroke="#22c55e" strokeOpacity={1 - ((f / 2) % 30) / 30} strokeWidth="3" />
      </svg>
      <div style={{ position: 'absolute', top: 62, left: 18, right: 18, height: 56, borderRadius: 16, background: 'rgba(15,23,42,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px', color: '#fff', fontSize: 17, fontWeight: 600 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 12, height: 12, borderRadius: 6, background: '#22c55e', boxShadow: '0 0 10px #22c55e' }} /> En ligne
        </span>
        <span style={{ color: '#94a3b8' }}>Secteur nord</span>
      </div>
      {/* carte de proposition */}
      <div style={{ position: 'absolute', left: 12, right: 12, bottom: 22, borderRadius: 26, background: '#fff', padding: '22px 22px 20px', transform: `translateY(${(1 - notif) * 560}px) scale(${pulse})`, boxShadow: '0 -10px 40px rgba(0,0,0,0.5)', opacity: 1 - accepted }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: 2, color: '#06a84f' }}>NOUVELLE LIVRAISON</div>
          <svg width="46" height="46" viewBox="0 0 46 46">
            <circle cx="23" cy="23" r="19" stroke="#e2e8f0" strokeWidth="5" fill="none" />
            <circle cx="23" cy="23" r="19" stroke="#06a84f" strokeWidth="5" fill="none" strokeDasharray={119.4} strokeDashoffset={119.4 * (1 - countdown)} transform="rotate(-90 23 23)" strokeLinecap="round" />
            <text x="23" y="28" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0f172a">{Math.ceil(countdown * 30)}</text>
          </svg>
        </div>
        <div style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>Le Comptoir Burger</div>
        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[
            ['Jusqu’au restaurant', '0,8 km · 3 min'],
            ['Jusqu’au client', '≈ 2,6 km'],
          ].map(([a, b]) => (
            <div key={a} style={{ background: '#f1f5f9', borderRadius: 14, padding: '10px 12px' }}>
              <div style={{ fontSize: 13, color: '#64748b' }}>{a}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{b}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 15, color: '#64748b' }}>Rémunération estimée</span>
          <span style={{ fontSize: 30, fontWeight: 800, color: '#0f172a' }}>6,80 €</span>
        </div>
        <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 10 }}>
          <div style={{ height: 58, borderRadius: 29, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>Refuser</div>
          <div style={{ height: 58, borderRadius: 29, background: '#06a84f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, fontWeight: 800, color: '#fff', transform: `scale(${f >= TAP && f < TAP + 6 ? 0.95 : 1})`, boxShadow: f > S[1].start ? `0 0 ${12 + 10 * Math.sin(f / 4)}px rgba(6,168,79,0.6)` : undefined }}>Accepter</div>
        </div>
      </div>
      {accepted > 0 && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: `rgba(11,18,32,${0.85 * accepted})` }}>
          <div style={{ transform: `scale(${pop(f, ACCEPTED, 20)})` }}>
            <Check size={130} progress={prog(f, ACCEPTED, 22, easeOut)} color="#06a84f" />
          </div>
          <div style={{ fontSize: 27, fontWeight: 800, color: '#fff', marginTop: 20, opacity: accepted }}>Livraison acceptée</div>
          <div style={{ fontSize: 16, color: '#94a3b8', marginTop: 6, opacity: accepted }}>Direction : Le Comptoir Burger</div>
        </div>
      )}
      <Tap x={250} y={792} t={f - TAP} />
    </div>
  );
};

export const S05Offer: React.FC = () => {
  const f = useCurrentFrame();
  const intro = prog(f, 0, 30, easeInOut);
  const phoneIn = prog(f, 6, 26, easeOut);
  const mapO = prog(f, MAP, 16, easeOut);
  const cam = arrCam(
    keyframes(f, [
      { f: MAP, v: camArr({ tx: COURIERS.B[0] - 300, ty: COURIERS.B[1] - 500, dist: 2600, az: 8, tilt: 46, fov: 40 }) },
      { f: T.end, v: camArr({ tx: COURIERS.B[0] - 250, ty: COURIERS.B[1] - 400, dist: 2000, az: 16, tilt: 52, fov: 40 }), ease: easeInOut },
    ]),
  );
  const fadeOthers = 1 - prog(f, MAP + 10, 24);
  return (
    <AbsoluteFill style={{ background: THEME.bg0, fontFamily: THEME.font }}>
      {f < MAP + 20 && (
        <AbsoluteFill style={{ transform: `scale(${1.25 - 0.25 * intro})`, filter: `blur(${(1 - intro) * 10}px)` }}>
          <CarInterior f={f} />
        </AbsoluteFill>
      )}
      {f < MAP + 20 && (
        <div style={{ position: 'absolute', left: 1130, top: 96, transform: `perspective(2200px) translateY(${(1 - phoneIn) * 300}px) scale(${(0.9 + 0.1 * phoneIn) * 0.9}) rotateY(${-8 + Math.sin(f / 80) * 3}deg) rotateX(${3 + Math.cos(f / 100) * 2}deg)`, opacity: phoneIn, transformOrigin: '50% 50%' }}>
          <Phone dark time="20:43">
            <CourierScreen f={f} />
          </Phone>
        </div>
      )}
      {/* légende à gauche */}
      {f < MAP + 20 && (
        <div style={{ position: 'absolute', left: 120, top: 330, width: 720, opacity: inOut(f, NOTIF + 10, MAP, 16) }}>
          <div style={{ fontSize: 20, letterSpacing: 4, color: THEME.greenBright, fontWeight: 600 }}>LIVREUR B · TÉLÉPHONE</div>
          <div style={{ fontSize: 46, fontWeight: 800, color: '#fff', marginTop: 12, lineHeight: 1.15 }}>Une proposition, quelques secondes pour décider</div>
          <div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
            {[
              { t: 'Accepter', c: THEME.green, on: f >= TAP },
              { t: 'ou refuser', c: '#94a3b8', on: false },
            ].map((b) => (
              <div key={b.t} style={{ padding: '10px 20px', borderRadius: 22, border: `2px solid ${b.c}`, color: b.on ? '#0b1220' : b.c, background: b.on ? b.c : 'transparent', fontSize: 22, fontWeight: 700 }}>{b.t}</div>
            ))}
          </div>
        </div>
      )}
      {mapO > 0 && (
        <AbsoluteFill style={{ opacity: mapO }}>
          <CityCanvas cam={cam} t={f / 30 + 100} dim={0.5} highlightRestaurant={1}>
            <CourierCar at={COURIERS.A} heading={0} color="#fbbf24" scale={7} opacity={fadeOthers} />
            <CourierCar at={COURIERS.C} heading={Math.PI} color="#7cc0ff" scale={7} opacity={fadeOthers} />
            <CourierCar at={COURIERS.B} heading={Math.PI / 2} color="#22c55e" scale={7} glow={2} />
            <Ring at={COURIERS.B} radius={120 + ((f - MAP) % 40) * 4} width={8} color="#3ee07f" opacity={1 - ((f - MAP) % 40) / 40} />
            <Glow at={[COURIERS.B[0], COURIERS.B[1], 15]} size={360} color="#3ee07f" opacity={0.7} />
          </CityCanvas>
          <MapLabel cam={cam} at={COURIERS.B} h={20} kind="car" color={THEME.green} title="Livreur B" sub="Mission attribuée" appear={prog(f, MAP + 8, 14, easeOut)} />
          <MapLabel cam={cam} at={RESTAURANT} h={40} kind="store" color={THEME.green} title="Restaurant" appear={prog(f, MAP + 16, 14, easeOut)} side="left" />
        </AbsoluteFill>
      )}
      <Chapter n={5} label="Le livreur reçoit la proposition" opacity={inOut(f, 6, T.end - 10, 14)} />
      <Cinematic />
      <Sfx name="engine_loop" at={0} dur={MAP + 20} volume={0.25} loop fadeIn={15} fadeOut={20} />
      <Sfx name="traffic_amb" at={0} dur={T.end} volume={0.15} loop fadeIn={15} fadeOut={20} />
      <Sfx name="notif" at={NOTIF} volume={0.65} />
      <Sfx name="ui_tap" at={TAP} volume={0.6} />
      <Sfx name="confirm" at={ACCEPTED} volume={0.5} />
      <Sfx name="whoosh" at={MAP - 8} volume={0.4} />
      <Sfx name="ding" at={MAP + 10} volume={0.3} />
    </AbsoluteFill>
  );
};
