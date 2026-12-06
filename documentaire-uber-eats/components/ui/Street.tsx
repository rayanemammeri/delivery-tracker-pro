/** Décors de rue nocturne (illustration 2D) : ciel, silhouettes d'immeubles, voiture vue de profil, lampadaire. */
import React from 'react';
import { rng } from '../../animations/random';

/** Ciel nocturne + skyline lointaine avec fenêtres éclairées. */
export const NightSkyline: React.FC<{ seed?: number; base?: number; parallax?: number }> = ({ seed = 7, base = 640, parallax = 0 }) => {
  const r = rng(seed);
  const towers = Array.from({ length: 26 }, (_, i) => ({ x: i * 82 - 60 + r() * 30, w: 60 + r() * 50, h: 180 + r() * 300, lit: r() }));
  return (
    <g>
      <defs>
        <linearGradient id={`sky${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#050912" />
          <stop offset="0.7" stopColor="#13233d" />
          <stop offset="1" stopColor="#1d3354" />
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill={`url(#sky${seed})`} />
      <g transform={`translate(${parallax} 0)`}>
        {towers.map((t, i) => (
          <g key={i}>
            <rect x={t.x} y={base - t.h} width={t.w} height={t.h + 400} fill={i % 2 ? '#0c1526' : '#0e1a2e'} />
            {Array.from({ length: Math.floor(t.h / 26) }, (_, k) =>
              Array.from({ length: Math.floor(t.w / 16) }, (_, c) => {
                const v = Math.sin(i * 91.7 + k * 13.3 + c * 7.1) * 0.5 + 0.5;
                return v > 0.72 - t.lit * 0.15 ? <rect key={`${k}-${c}`} x={t.x + 6 + c * 16} y={base - t.h + 12 + k * 26} width={7} height={10} fill={v > 0.9 ? '#cfe3ff' : '#ffd28a'} opacity={0.55} /> : null;
              }),
            )}
          </g>
        ))}
      </g>
    </g>
  );
};

/** Lampadaire avec halo de lumière au sol. */
export const StreetLamp: React.FC<{ x: number; ground: number; h?: number }> = ({ x, ground, h = 520 }) => (
  <g>
    <defs>
      <radialGradient id={`lampglow${x}`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx={x + 60} cy={ground + 30} rx={260} ry={60} fill={`url(#lampglow${x})`} />
    <rect x={x - 5} y={ground - h} width={10} height={h} fill="#1f2733" />
    <path d={`M${x} ${ground - h} q0 -40 60 -40 h20`} stroke="#1f2733" strokeWidth={10} fill="none" />
    <rect x={x + 60} y={ground - h - 48} width={50} height={14} rx={4} fill="#2b3442" />
    <circle cx={x + 85} cy={ground - h - 30} r={70} fill={`url(#lampglow${x})`} />
    <rect x={x + 66} y={ground - h - 34} width={38} height={6} rx={3} fill="#fff2d6" />
  </g>
);

/** Voiture de livreur vue de profil (orientée vers la droite). `x` = centre, `ground` = bas des roues. */
export const SideCar: React.FC<{ x: number; ground: number; wheel?: number; door?: number; lights?: number; scale?: number; flip?: boolean }> = ({ x, ground, wheel = 0, door = 0, lights = 1, scale = 1, flip = false }) => (
  <g transform={`translate(${x} ${ground}) scale(${flip ? -scale : scale} ${scale})`}>
    <ellipse cx={0} cy={4} rx={210} ry={14} fill="rgba(0,0,0,0.45)" />
    {/* faisceau des phares */}
    <path d="M196 -62 L520 -110 L520 10 Z" fill="#fff6dd" opacity={0.08 * lights} />
    {/* carrosserie */}
    <path d="M-200 -40 Q-204 -86 -170 -92 L-120 -98 Q-80 -160 -20 -164 L70 -164 Q120 -160 150 -104 L188 -96 Q208 -90 206 -56 L204 -34 Q200 -22 180 -22 L-186 -22 Q-200 -24 -200 -40Z" fill="#e2e8f0" />
    <path d="M-200 -52 L206 -52 L204 -34 Q200 -22 180 -22 L-186 -22 Q-200 -24 -200 -40Z" fill="#cbd5e1" />
    {/* bande verte livreur */}
    <rect x={-196} y={-74} width={400} height={9} fill="#22c55e" />
    {/* vitres */}
    <path d="M-104 -100 Q-70 -150 -26 -152 L22 -152 L22 -100Z" fill="#1e3a5f" />
    <path d="M32 -152 L66 -152 Q104 -148 128 -100 L32 -100Z" fill="#1e3a5f" />
    <path d="M-96 -104 Q-70 -142 -40 -146 L-60 -104Z" fill="#fff" opacity={0.12} />
    {/* portière avant (s'ouvre légèrement) */}
    <g transform={`translate(28 0) skewY(${door * -6}) scale(${1 - door * 0.35} 1)`}>
      <path d="M0 -100 L0 -24" stroke="#94a3b8" strokeWidth={3} />
    </g>
    <path d="M-110 -100 L-110 -24 M28 -100 L28 -24" stroke="#94a3b8" strokeWidth={2.5} opacity={0.8} />
    <rect x={-20} y={-90} width={22} height={6} rx={3} fill="#64748b" />
    <rect x={110} y={-90} width={22} height={6} rx={3} fill="#64748b" />
    {/* feux */}
    <rect x={190} y={-84} width={16} height={14} rx={4} fill="#fff6dd" opacity={0.6 + 0.4 * lights} />
    <rect x={-202} y={-84} width={10} height={16} rx={3} fill="#ef4444" opacity={0.5 + 0.5 * lights} />
    {/* roues */}
    {[-120, 120].map((wx) => (
      <g key={wx} transform={`translate(${wx} -30)`}>
        <circle r={36} fill="#0b0f16" />
        <circle r={20} fill="#475569" />
        <g transform={`rotate(${wheel})`}>
          {[0, 72, 144, 216, 288].map((a) => <rect key={a} x={-3} y={-19} width={6} height={16} rx={2} fill="#1e293b" transform={`rotate(${a})`} />)}
        </g>
        <circle r={5} fill="#94a3b8" />
      </g>
    ))}
  </g>
);
