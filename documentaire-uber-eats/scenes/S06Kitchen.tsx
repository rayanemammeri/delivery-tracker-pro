/** SCÈNE 6 — Préparation du repas. */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { prog, easeOut, easeInOut, inOut, keyframes, pop } from '../animations/easing';
import { hash } from '../animations/random';
import { Person, LOOKS, PaperBag } from '../components/ui/Person';
import { Burger, Fries, Drink, Check } from '../components/ui/Icons';
import { Panel, Cinematic, Chapter } from '../components/ui/Cinematic';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s06');
const S = [0, 1].map((i) => T.sent(i));
const STEP2 = 130;
const STEP3 = T.end - 120;
const PACK = STEP3 - 110;

const Steam: React.FC<{ x: number; y: number; f: number; n?: number }> = ({ x, y, f, n = 6 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const life = ((f + i * 13) % 60) / 60;
      return <circle key={i} cx={x + Math.sin(life * 6 + i) * 18 + (i - n / 2) * 10} cy={y - life * 160} r={10 + life * 26} fill="#e2e8f0" opacity={(1 - life) * 0.18} />;
    })}
  </g>
);

const Kitchen: React.FC<{ f: number }> = ({ f }) => {
  const flip = Math.sin(f / 7);
  const pk = (i: number) => prog(f, PACK + i * 16, 14, easeInOut);
  const bagFold = prog(f, PACK + 60, 14, easeInOut);
  const toShelf = prog(f, STEP3 - 10, 24, easeInOut);
  return (
    <svg width={3800} height={1080} viewBox="0 0 3800 1080">
      <defs>
        <pattern id="tiles" width="80" height="40" patternUnits="userSpaceOnUse">
          <rect width="80" height="40" fill="#1f2b3f" />
          <rect x="2" y="2" width="76" height="36" rx="4" fill="#24344d" />
        </pattern>
        <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9aa8bb" />
          <stop offset="1" stopColor="#5d6b7e" />
        </linearGradient>
        <radialGradient id="warm" cx="0.5" cy="0" r="0.8">
          <stop offset="0" stopColor="#ffcf8a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffcf8a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fire" cx="0.5" cy="1" r="0.8">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="0.5" stopColor="#f97316" />
          <stop offset="1" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="3800" height="1080" fill="url(#tiles)" />
      {/* lampes suspendues */}
      {[500, 1500, 2300, 3100].map((x) => (
        <g key={x}>
          <rect x={x - 2} y={0} width={4} height={150} fill="#0f172a" />
          <path d={`M${x - 60} 150 L${x + 60} 150 L${x + 36} 110 L${x - 36} 110Z`} fill="#0f172a" />
          <ellipse cx={x} cy={152} rx={50} ry={8} fill="#ffe2b0" />
          <rect x={x - 500} y={150} width={1000} height={800} fill="url(#warm)" />
        </g>
      ))}
      {/* plan de travail */}
      <rect x={0} y={700} width={3800} height={380} fill="#2a3446" />
      <rect x={0} y={680} width={3800} height={40} fill="url(#steel)" />
      {/* ---------- Poste 1 : réception ---------- */}
      <g transform="translate(250 330)">
        <rect x="0" y="0" width="420" height="300" rx="20" fill="#0f172a" stroke="#334155" strokeWidth="8" />
        <rect x="18" y="18" width="384" height="264" rx="10" fill="#f8fafc" />
        <rect x="18" y="18" width="384" height="56" rx="10" fill="#06a84f" opacity={0.6 + 0.4 * Math.abs(Math.sin(f / 6)) * (f < STEP2 ? 1 : 0)} />
        <text x="40" y="56" fontSize="26" fontWeight="800" fill="#fff" fontFamily="Inter">Nouvelle commande</text>
        <text x="40" y="112" fontSize="24" fontWeight="700" fill="#0f172a" fontFamily="Inter">#UE-48291 · Livreur B</text>
        {['1 × Classic Burger', '1 × Frites maison', '1 × Citronnade'].map((l, i) => (
          <text key={l} x="40" y={160 + i * 38} fontSize="23" fill="#334155" fontFamily="Inter" opacity={prog(f, 20 + i * 8, 10)}>{l}</text>
        ))}
        <rect x="190" y="300" width="40" height="80" fill="#334155" />
      </g>
      {/* ticket imprimé */}
      <g transform="translate(760 560)">
        <rect x="0" y="0" width="170" height="120" rx="10" fill="#1e293b" />
        <rect x="20" y={-interpolate(f, [16, 50], [0, 150], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} width="130" height={interpolate(f, [16, 50], [0, 150], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} fill="#f8fafc" />
      </g>
      <Person look={LOOKS.chef2} x={1060} y={760} scale={1.5} pose={{ armR: [-40, -60], armL: [10, -20], headTilt: -6, lookX: -0.8, smile: 0.4, blink: f % 80 > 75 }} />
      {/* ---------- Poste 2 : cuisson ---------- */}
      <g transform="translate(1500 420)">
        <rect x="-40" y="-330" width="900" height="120" rx="10" fill="#4b5563" />
        <rect x="0" y="180" width="560" height="90" rx="8" fill="#111827" />
        <rect x="0" y="170" width="560" height="16" fill="#374151" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <ellipse key={i} cx={40 + i * 80} cy={182} rx={34} ry={12 + 4 * Math.sin(f / 3 + i)} fill="url(#fire)" opacity={0.6 + 0.4 * hash(i + Math.floor(f / 3))} />
        ))}
        {[0, 1, 2].map((i) => {
          const fl = i === 1 ? Math.max(0, flip) : 0;
          return (
            <g key={i} transform={`translate(${110 + i * 160} ${150 - fl * 60}) rotate(${fl * 180})`}>
              <ellipse cx={0} cy={0} rx={58} ry={16} fill="#6b3416" />
              <ellipse cx={0} cy={-4} rx={52} ry={10} fill="#8a4a22" />
            </g>
          );
        })}
        <Steam x={280} y={130} f={f} n={8} />
        {/* friteuse */}
        <rect x="640" y="60" width="220" height="210" rx="12" fill="url(#steel)" />
        <rect x="660" y="80" width="180" height="60" rx="6" fill="#facc15" opacity={0.85} />
        {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={680 + hash(i) * 140} cy={110 + Math.sin(f / 2 + i) * 10} r={4} fill="#fff7c2" opacity={0.7} />)}
        <g transform={`translate(700 ${40 - Math.max(0, Math.sin(f / 20)) * 30})`}>
          <rect x="0" y="0" width="100" height="60" rx="6" fill="none" stroke="#cbd5e1" strokeWidth="5" />
          <rect x="100" y="20" width="80" height="10" rx="5" fill="#1f2937" />
        </g>
        <Steam x={750} y={60} f={f + 20} n={5} />
      </g>
      <Person look={LOOKS.chef1} x={2020} y={760} scale={1.5} pose={{ armR: [-70 + flip * 25, -40], armL: [-30, -40], headTilt: 4, lookX: -0.4, smile: 0.5, blink: f % 70 > 65, holdR: <rect x={-6} y={0} width={12} height={70} rx={4} fill="#94a3b8" /> }} />
      {/* ---------- Poste 3 : emballage ---------- */}
      <g transform="translate(2600 540)">
        <rect x="-40" y="130" width="560" height="14" fill="#cbd5e1" />
        {/* sac */}
        <g transform={`translate(${260 + toShelf * 590} ${60 - toShelf * 160 - Math.sin(toShelf * Math.PI) * 80}) scale(${1.8 - bagFold * 0.1})`}>
          <PaperBag s={1} sealed={f >= PACK + 74} />
          {f >= PACK + 74 && <circle cx={0} cy={-7} r={20 * (1 - prog(f, PACK + 74, 12))} fill="none" stroke="#22c55e" strokeWidth={3} />}
        </g>
        {/* éléments qui tombent dans le sac */}
        {[
          { el: <Burger size={110} />, x: 0 },
          { el: <Fries size={100} />, x: -150 },
          { el: <Drink size={100} />, x: -280 },
        ].map((it, i) => {
          const p = pk(i);
          if (p >= 1) return null;
          return (
            <g key={i} transform={`translate(${it.x + (260 - it.x) * p - 55} ${20 - Math.sin(p * Math.PI) * 140 - p * 20}) scale(${1 - p * 0.5})`} opacity={1 - Math.max(0, p - 0.85) * 6}>
              {it.el}
            </g>
          );
        })}
      </g>
      {/* étagère de retrait */}
      <g transform="translate(3220 330)">
        <rect x="0" y="0" width="460" height="330" rx="14" fill="#1e293b" stroke="#334155" strokeWidth="6" />
        <rect x="0" y="200" width="460" height="12" fill="#475569" />
                <rect x="90" y="-60" width="280" height="50" rx="12" fill="#06a84f" />
        <text x="230" y="-26" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff" fontFamily="Inter">RETRAIT LIVREURS</text>
      </g>
      <Person look={LOOKS.chef2} x={2700} y={760} scale={1.5} pose={{ facing: -1, armR: [-50 - Math.sin(f / 9) * 10, -50], armL: [-30, -60], headTilt: 6, smile: 0.6, lookX: -0.6 }} />
    </svg>
  );
};

const STATUS = ['Commande reçue', 'Préparation en cours', 'Prête à être récupérée'];

export const S06Kitchen: React.FC = () => {
  const f = useCurrentFrame();
  const panX = keyframes(f, [
    { f: 0, v: [-80] },
    { f: STEP2 - 30, v: [-200] },
    { f: STEP2 + 30, v: [-1220] },
    { f: PACK - 40, v: [-1380] },
    { f: PACK + 10, v: [-1880] },
    { f: T.end, v: [-1960] },
  ])[0];
  const step = f < STEP2 ? 0 : f < STEP3 ? 1 : 2;
  const stepAt = [16, STEP2, STEP3];
  const sync = prog(f, S[1].start + 10, 70, easeInOut);
  return (
    <AbsoluteFill style={{ background: '#0b1220', fontFamily: THEME.font, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: panX, top: 0, transform: `scale(${1.02 + Math.sin(f / 90) * 0.01})`, transformOrigin: '50% 60%' }}>
        <Kitchen f={f} />
      </div>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,9,18,0.7) 0%, rgba(5,9,18,0) 30%, rgba(5,9,18,0) 75%, rgba(5,9,18,0.55) 100%)' }} />
      {/* suivi de commande */}
      <Panel style={{ position: 'absolute', left: '50%', top: 120, width: 1060, marginLeft: -530, padding: '22px 34px', opacity: prog(f, 8, 16, easeOut) }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
          <div style={{ position: 'absolute', left: 30, right: 30, top: 23, height: 4, background: 'rgba(255,255,255,0.12)', borderRadius: 2 }} />
          <div style={{ position: 'absolute', left: 30, top: 23, height: 4, borderRadius: 2, background: THEME.green, width: `${interpolate(f, [STEP2, STEP2 + 20, STEP3, STEP3 + 20], [0, 50, 50, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) * 0.94}%` }} />
          {STATUS.map((s, i) => {
            const on = f >= stepAt[i];
            const p = pop(f, stepAt[i], 18);
            return (
              <div key={s} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 300, position: 'relative' }}>
                <div style={{ width: 50, height: 50, borderRadius: 25, background: on ? THEME.green : '#1e293b', border: `3px solid ${on ? THEME.greenBright : '#334155'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${on ? 0.8 + 0.2 * p : 1})`, boxShadow: step === i ? `0 0 24px ${THEME.green}` : undefined }}>
                  {on && i < step ? <Check size={34} progress={1} color="transparent" /> : <span style={{ color: '#fff', fontWeight: 800, fontSize: 20 }}>{i + 1}</span>}
                </div>
                <div style={{ marginTop: 10, fontSize: 23, fontWeight: step === i ? 800 : 600, color: on ? '#fff' : THEME.textDim }}>{s}</div>
              </div>
            );
          })}
        </div>
      </Panel>
      {/* synchronisation préparation / arrivée du livreur */}
      <Panel style={{ position: 'absolute', right: 90, bottom: 130, width: 560, padding: '22px 26px', opacity: inOut(f, S[1].start, T.end, 16) }}>
        <div style={{ fontSize: 18, letterSpacing: 3, color: THEME.blueLight, fontWeight: 600 }}>SYNCHRONISATION</div>
        {[
          { l: 'Préparation du repas', v: 12, c: THEME.green },
          { l: 'Arrivée du livreur', v: 11, c: THEME.blueLight },
        ].map((r, i) => (
          <div key={r.l} style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20 }}>
              <span>{r.l}</span>
              <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{Math.max(0, Math.round(r.v * (1 - sync * 0.92)))} min</span>
            </div>
            <div style={{ height: 12, borderRadius: 6, background: 'rgba(255,255,255,0.08)', marginTop: 8 }}>
              <div style={{ width: `${(i ? 0.25 : 0.15) * 100 + sync * (i ? 75 : 85)}%`, height: '100%', borderRadius: 6, background: r.c }} />
            </div>
          </div>
        ))}
        <div style={{ marginTop: 14, fontSize: 19, color: THEME.greenBright, opacity: prog(f, S[1].start + 70, 12), fontWeight: 600 }}>✓ Le repas sera prêt à l’arrivée du livreur</div>
      </Panel>
      <Chapter n={6} label="Préparation du repas" opacity={inOut(f, 6, T.end - 10, 14)} />
      <Cinematic />
      <Sfx name="restaurant_amb" at={0} dur={T.end} volume={0.5} loop fadeIn={15} fadeOut={20} />
      <Sfx name="notif" at={14} volume={0.4} />
      <Sfx name="printer" at={16} volume={0.45} />
      <Sfx name="sizzle" at={STEP2 - 40} dur={PACK - STEP2 + 60} volume={0.45} loop fadeIn={30} fadeOut={30} />
      <Sfx name="ding" at={STEP2} volume={0.3} />
      <Sfx name="bag_rustle" at={PACK + 10} volume={0.5} />
      <Sfx name="bag_rustle" at={PACK + 58} volume={0.45} />
      <Sfx name="confirm" at={STEP3} volume={0.4} />
    </AbsoluteFill>
  );
};
