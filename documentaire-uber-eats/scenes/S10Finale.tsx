/** SCÈNE 10 — Livraison terminée, synthèse des acteurs et fin. */
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { prog, easeOut, easeInOut, inOut, pop } from '../animations/easing';
import { Person, LOOKS, PaperBag } from '../components/ui/Person';
import { Phone } from '../components/ui/Phone';
import { Check, Glyph, StoreIcon, HomeIcon, CarIcon } from '../components/ui/Icons';
import { Cinematic } from '../components/ui/Cinematic';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';
import { hash } from '../animations/random';

const T = sceneTiming('s10');
const DONE = 14; // écran « Livraison terminée »
const NET0 = T.sent(1).start - 14; // réseau des acteurs
const W = (needle: string, fb: number) => T.word(needle, 1, fb);
const CUE = {
  servers: W('serveurs', NET0 + 60),
  geo: W('géographiques', NET0 + 120),
  algo: W('algorithmes', NET0 + 170),
  resto: W('restaurant', NET0 + 220),
  courier: W('livreur', NET0 + 260),
};
const SCALE0 = T.sent(2).start - 6; // passage à grande échelle
const FINAL = Math.max(SCALE0 + 150, T.sent(2).end + 10); // carton final

/** Plan A : le client reçoit sa commande, l'application confirme. */
const Delivered: React.FC<{ f: number }> = ({ f }) => {
  const ph = prog(f, 4, 22, easeOut);
  const chk = prog(f, DONE, 26, easeOut);
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="hall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2a3a" /><stop offset="1" stopColor="#16182a" /></linearGradient>
          <radialGradient id="warm" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stopColor="#ffcf8a" stopOpacity="0.45" /><stop offset="1" stopColor="#ffcf8a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#hall)" />
        <rect width="1920" height="1080" fill="url(#warm)" />
        {/* cadres au mur */}
        <rect x={180} y={180} width={220} height={160} rx={8} fill="#334155" stroke="#4b5563" strokeWidth={8} />
        <path d="M200 320 l60 -70 l40 40 l30 -30 l50 60z" fill="#22c55e" opacity={0.5} />
        <rect x={1080} y={220} width={160} height={200} rx={8} fill="#334155" stroke="#4b5563" strokeWidth={8} />
        <circle cx={1160} cy={300} r={40} fill="#3b82f6" opacity={0.5} />
        <rect y={880} width="1920" height="200" fill="#1a1e2c" />
        <rect y={880} width="1920" height="6" fill="#0c0f18" />
        <Person
          look={LOOKS.client}
          x={720}
          y={760}
          scale={1.5}
          pose={{ smile: 0.6 + 0.4 * prog(f, DONE + 6, 20), headTilt: -4 + Math.sin(f / 30) * 2, blink: f % 80 > 75, lookX: 0.3, armR: [-30, -95], armL: [-20, -60], holdR: <g transform="translate(0 4)"><PaperBag s={1.1} /></g> }}
        />
      </svg>
      <div style={{ position: 'absolute', left: 1180, top: 110, transform: `translateY(${(1 - ph) * 400}px) rotate(${(1 - ph) * 6 + Math.sin(f / 40) * 1.5}deg) scale(0.92)`, transformOrigin: '50% 50%' }}>
        <Phone time="21:07">
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #f0fdf4 0%, #ffffff 55%)', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 150 }}>
            <div style={{ transform: `scale(${0.6 + 0.4 * pop(f, DONE, 20)})` }}>
              <Check size={150} progress={chk} />
            </div>
            <div style={{ marginTop: 28, fontSize: 30, fontWeight: 800, color: '#0f172a', opacity: prog(f, DONE + 14, 12) }}>Livraison terminée</div>
            <div style={{ marginTop: 10, fontSize: 19, color: '#475569', opacity: prog(f, DONE + 20, 12) }}>Bon appétit !</div>
            <div style={{ marginTop: 40, width: 310, borderRadius: 20, background: '#f8fafc', border: '1px solid #e2e8f0', padding: '18px 20px', opacity: prog(f, DONE + 26, 14), color: '#0f172a' }}>
              <div style={{ fontSize: 15, color: '#64748b' }}>Commande #UE-48291</div>
              <div style={{ fontSize: 19, fontWeight: 700, marginTop: 6 }}>Le Comptoir Burger</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: 16, color: '#334155' }}>
                <span>Livrée à 21:07</span>
                <span style={{ color: '#16a34a', fontWeight: 700 }}>✓ Remise</span>
              </div>
            </div>
            <div style={{ marginTop: 30, display: 'flex', gap: 10, opacity: prog(f, DONE + 36, 12) }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <svg key={i} width="34" height="34" viewBox="0 0 24 24" style={{ transform: `scale(${pop(f, DONE + 40 + i * 4, 12)})` }}>
                  <path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" fill="#fbbf24" />
                </svg>
              ))}
            </div>
          </div>
        </Phone>
      </div>
    </AbsoluteFill>
  );
};

const HUB = { x: 960, y: 500 };
const ACTORS = [
  { key: 'resto', label: 'Restaurant', x: 520, y: 330, color: THEME.green, icon: <StoreIcon s={2.6} color="#22c55e" /> },
  { key: 'courier', label: 'Livreur', x: 1400, y: 330, color: THEME.greenBright, icon: <CarIcon s={2.6} color="#3ee07f" /> },
  { key: 'client', label: 'Client', x: 960, y: 860, color: THEME.blue, icon: <HomeIcon s={2.6} color="#7cc0ff" /> },
] as const;
const TECH = [
  { key: 'servers', label: 'Serveurs', glyph: 'server' as const, a: -150 },
  { key: 'geo', label: 'Données géographiques', glyph: 'map' as const, a: -90 },
  { key: 'algo', label: 'Algorithmes', glyph: 'bolt' as const, a: -30 },
];

/** Plan B : réseau plateforme ↔ acteurs. */
const Network: React.FC<{ f: number; zoom: number }> = ({ f, zoom }) => {
  const appear = (k: string) => (k === 'client' ? prog(f, NET0 + 6, 16, easeOut) : prog(f, CUE[k as keyof typeof CUE] - 4, 16, easeOut));
  const hubIn = prog(f, NET0, 20, easeOut);
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <radialGradient id="hubglow"><stop offset="0" stopColor="#3b82f6" stopOpacity="0.55" /><stop offset="1" stopColor="#3b82f6" stopOpacity="0" /></radialGradient>
      </defs>
      <g transform={`translate(960 540) scale(${zoom}) translate(-960 -540)`}>
        {/* liens acteurs ↔ plateforme, avec paquets de données */}
        {ACTORS.map((a, i) => {
          const o = appear(a.key);
          const len = Math.hypot(a.x - HUB.x, a.y - HUB.y);
          return (
            <g key={a.key} opacity={o}>
              <line x1={HUB.x} y1={HUB.y} x2={a.x} y2={a.y} stroke={a.color} strokeWidth={3} strokeOpacity={0.5} strokeDasharray={len} strokeDashoffset={len * (1 - o)} />
              {[0, 1, 2].map((k) => {
                const t = ((f + k * 20 + i * 9) % 60) / 60;
                const out = (k + i) % 2 === 0;
                const tt = out ? t : 1 - t;
                return <circle key={k} cx={HUB.x + (a.x - HUB.x) * tt} cy={HUB.y + (a.y - HUB.y) * tt} r={6} fill={a.color} opacity={Math.sin(t * Math.PI)} />;
              })}
            </g>
          );
        })}
        {/* liens entre acteurs (pointillés) */}
        {[[0, 1], [1, 2], [0, 2]].map(([p, q], i) => {
          const o = Math.min(appear(ACTORS[p].key), appear(ACTORS[q].key)) * 0.6;
          return <line key={i} x1={ACTORS[p].x} y1={ACTORS[p].y} x2={ACTORS[q].x} y2={ACTORS[q].y} stroke="#94a3b8" strokeWidth={2} strokeDasharray="6 14" strokeDashoffset={-f} opacity={o} />;
        })}
        {/* plateforme centrale */}
        <circle cx={HUB.x} cy={HUB.y} r={240} fill="url(#hubglow)" opacity={hubIn * (0.8 + 0.2 * Math.sin(f / 10))} />
        {[0, 1, 2].map((k) => {
          const t = ((f + k * 30) % 90) / 90;
          return <circle key={k} cx={HUB.x} cy={HUB.y} r={90 + t * 160} fill="none" stroke="#7cc0ff" strokeWidth={2} opacity={(1 - t) * 0.5 * hubIn} />;
        })}
        <g opacity={hubIn} transform={`translate(${HUB.x} ${HUB.y}) scale(${0.7 + 0.3 * hubIn})`}>
          <circle r={92} fill="#0d1a30" stroke="#3b82f6" strokeWidth={4} />
          <g transform="translate(-30 -46) scale(2.5)">
            <g fill="none" stroke="#e6edf7" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="7" rx="2" />
              <rect x="3" y="13" width="18" height="7" rx="2" />
              <path d="M7 7.5h.01M7 16.5h.01" />
            </g>
          </g>
          <text y={140} textAnchor="middle" fontSize={26} fontWeight={700} fill="#fff" fontFamily={THEME.font} letterSpacing={3}>PLATEFORME</text>
        </g>
        {/* technologies autour de la plateforme */}
        {TECH.map((t) => {
          const o = prog(f, CUE[t.key as keyof typeof CUE] - 4, 14, easeOut);
          const r = 230;
          const x = HUB.x + Math.cos((t.a * Math.PI) / 180) * r;
          const y = HUB.y + Math.sin((t.a * Math.PI) / 180) * r * 0.75;
          const w = t.label.length * 13 + 70;
          return (
            <g key={t.key} opacity={o} transform={`translate(${x} ${y}) scale(${0.8 + 0.2 * o})`}>
              <line x1={0} y1={0} x2={(HUB.x - x) * 0.45} y2={(HUB.y - y) * 0.45} stroke="#7cc0ff" strokeWidth={2} opacity={0.4} />
              <rect x={-w / 2} y={-24} width={w} height={48} rx={24} fill="#0f1d34" stroke="#3b82f6" strokeWidth={2} />
              <foreignObject x={-w / 2 + 14} y={-14} width={28} height={28}>
                <Glyph name={t.glyph} size={26} color="#7cc0ff" />
              </foreignObject>
              <text x={-w / 2 + 50} y={8} fontSize={21} fontWeight={600} fill="#e6edf7" fontFamily={THEME.font}>{t.label}</text>
            </g>
          );
        })}
        {/* acteurs */}
        {ACTORS.map((a) => {
          const o = appear(a.key);
          const lit = a.key === 'client' ? 0 : inOut(f, CUE[a.key as 'resto' | 'courier'] - 4, CUE[a.key as 'resto' | 'courier'] + 30, 10);
          return (
            <g key={a.key} opacity={o} transform={`translate(${a.x} ${a.y}) scale(${(0.7 + 0.3 * o) * (1 + lit * 0.08)})`}>
              <circle r={120} fill={a.color} opacity={0.08 + lit * 0.12} />
              <circle r={78} fill="#0d1626" stroke={a.color} strokeWidth={4} />
              <g transform="translate(-32 -30)">{a.icon}</g>
              <text y={116} textAnchor="middle" fontSize={28} fontWeight={700} fill="#fff" fontFamily={THEME.font}>{a.label}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
};

/** Plan C : la même coordination, répétée des milliers de fois (champ de cellules hexagonales). */
const Scale: React.FC<{ f: number; o: number }> = ({ f, o }) => {
  const s = 46;
  const cells: React.ReactNode[] = [];
  const g = f - SCALE0;
  for (let r = -14; r <= 14; r++) {
    for (let q = -24; q <= 24; q++) {
      const x = 960 + s * Math.sqrt(3) * (q + (r & 1) / 2);
      const y = 540 + s * 1.5 * r;
      const d = Math.hypot(x - 960, y - 540);
      const a = prog(g, d / 18, 20, easeOut);
      if (a <= 0) continue;
      const h = hash(q * 131 + r * 977);
      const blink = 0.5 + 0.5 * Math.sin(f / 7 + h * 40);
      const pts = Array.from({ length: 6 }, (_, k) => {
        const an = ((60 * k - 30) * Math.PI) / 180;
        return `${x + Math.cos(an) * s * 0.94},${y + Math.sin(an) * s * 0.94}`;
      }).join(' ');
      cells.push(
        <g key={`${q},${r}`} opacity={a}>
          <polygon points={pts} fill={h > 0.82 ? 'rgba(34,197,94,0.10)' : 'rgba(59,130,246,0.05)'} stroke="#3b82f6" strokeOpacity={0.28} strokeWidth={1.4} />
          {h > 0.55 && <circle cx={x} cy={y} r={3.5} fill={h > 0.82 ? '#3ee07f' : '#7cc0ff'} opacity={0.4 + 0.6 * blink} />}
        </g>,
      );
    }
  }
  // arcs de commandes qui apparaissent partout
  const arcs = Array.from({ length: 26 }, (_, i) => {
    const h1 = hash(i * 7.3 + 1);
    const h2 = hash(i * 3.1 + 9);
    const period = 70 + Math.floor(h1 * 50);
    const t = ((g + h2 * period) % period) / period;
    const x1 = 960 + (h1 - 0.5) * 1800;
    const y1 = 540 + (h2 - 0.5) * 1000;
    const x2 = x1 + (hash(i + 0.5) - 0.5) * 320;
    const y2 = y1 + (hash(i + 1.7) - 0.5) * 220;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 - 90;
    const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    return (
      <g key={i} opacity={prog(g, 20 + i * 2, 16) * Math.sin(t * Math.PI)}>
        <path d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`} stroke="#7cc0ff" strokeWidth={2} fill="none" opacity={0.45} />
        <circle cx={px} cy={py} r={5} fill="#fff" />
      </g>
    );
  });
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, opacity: o }}>
      {cells}
      {arcs}
    </svg>
  );
};

/** Plan D : carton final avec les trois acteurs. */
const Final: React.FC<{ f: number }> = ({ f }) => {
  const g = f - FINAL;
  const items = [
    { label: 'Client', icon: <HomeIcon s={3.2} color="#7cc0ff" />, color: THEME.blue },
    { label: 'Restaurant', icon: <StoreIcon s={3.2} color="#22c55e" />, color: THEME.green },
    { label: 'Livreur', icon: <CarIcon s={3.2} color="#3ee07f" />, color: THEME.greenBright },
  ];
  const line = prog(g, 20, 40, easeInOut);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', fontFamily: THEME.font }}>
      <div style={{ position: 'relative', display: 'flex', gap: 220, marginTop: -80 }}>
        <div style={{ position: 'absolute', left: 90, right: 90, top: 89, height: 3, background: `linear-gradient(90deg, ${THEME.blue}, ${THEME.green}, ${THEME.greenBright})`, transform: `scaleX(${line})`, transformOrigin: 'left', opacity: 0.7 }} />
        {items.map((it, i) => {
          const a = prog(g, 4 + i * 10, 20, easeOut);
          return (
            <div key={it.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>
              <div style={{ width: 180, height: 180, borderRadius: 90, background: '#0d1626', border: `4px solid ${it.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 60px ${it.color}55` }}>
                <svg width={130} height={130} viewBox="-50 -50 100 100"><g transform="translate(-32 -30)">{it.icon}</g></svg>
              </div>
              <div style={{ marginTop: 26, fontSize: 34, fontWeight: 700, color: '#fff' }}>{it.label}</div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 90, fontSize: 52, fontWeight: 800, color: '#fff', letterSpacing: 1, opacity: prog(g, 40, 24, easeOut), transform: `translateY(${(1 - prog(g, 40, 24, easeOut)) * 20}px)` }}>
        Une commande, trois acteurs, une plateforme.
      </div>
      <div style={{ marginTop: 22, fontSize: 24, color: THEME.textDim, letterSpacing: 6, textTransform: 'uppercase', opacity: prog(g, 62, 24, easeOut) }}>
        Comment fonctionne Uber Eats
      </div>
    </AbsoluteFill>
  );
};

export const S10Finale: React.FC = () => {
  const f = useCurrentFrame();
  const aO = 1 - prog(f, NET0 - 6, 22, easeInOut);
  const netO = prog(f, NET0 - 6, 22, easeInOut) * (1 - prog(f, FINAL - 10, 24, easeInOut));
  const zoom = interpolate(f, [NET0, SCALE0, SCALE0 + 90], [1.04, 1.0, 0.16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut });
  const netInner = 1 - prog(f, SCALE0 + 50, 40, easeInOut);
  const scaleO = prog(f, SCALE0 + 10, 30) * (1 - prog(f, FINAL - 10, 24, easeInOut));
  const finalO = prog(f, FINAL, 24, easeInOut);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, ${THEME.bg2} 0%, ${THEME.bg0} 70%)`, fontFamily: THEME.font }}>
      {aO > 0 && (
        <AbsoluteFill style={{ opacity: aO, transform: `scale(${1 + prog(f, 0, NET0, easeInOut) * 0.05})` }}>
          <Delivered f={f} />
        </AbsoluteFill>
      )}
      {f >= SCALE0 && scaleO > 0 && <Scale f={f} o={scaleO} />}
      {netO > 0 && (
        <AbsoluteFill style={{ opacity: netO * (0.25 + 0.75 * netInner) }}>
          <Network f={f} zoom={zoom} />
        </AbsoluteFill>
      )}
      {finalO > 0 && (
        <AbsoluteFill style={{ opacity: finalO }}>
          <Final f={f} />
        </AbsoluteFill>
      )}
      <Cinematic />
      <Sfx name="confirm" at={DONE} volume={0.55} />
      <Sfx name="notif" at={DONE + 2} volume={0.3} />
      <Sfx name="whoosh" at={NET0 - 6} volume={0.32} />
      {(['servers', 'geo', 'algo', 'resto', 'courier'] as const).map((k) => (
        <Sfx key={k} name="hex_tick" at={CUE[k] - 4} volume={0.28} />
      ))}
      <Sfx name="data_blips" at={NET0 + 10} dur={SCALE0 - NET0} volume={0.12} loop fadeIn={20} fadeOut={30} />
      <Sfx name="whoosh_deep" at={SCALE0 + 20} volume={0.35} />
      <Sfx name="hex_shimmer" at={SCALE0 + 30} volume={0.3} />
      <Sfx name="swell" at={FINAL - 20} volume={0.45} />
    </AbsoluteFill>
  );
};
