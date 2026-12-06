/** Illustrations vectorielles (nourriture, pictogrammes). */
import React from 'react';

type P = { size?: number; style?: React.CSSProperties };

export const Burger: React.FC<P> = ({ size = 120, style }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" style={style}>
    <ellipse cx="60" cy="104" rx="46" ry="6" fill="rgba(0,0,0,0.18)" />
    <path d="M14 52 Q16 18 60 16 Q104 18 106 52 Z" fill="#e8a54b" />
    <path d="M14 52 Q16 18 60 16 Q104 18 106 52 Z" fill="url(#bunShade)" />
    {[[36, 30], [54, 24], [72, 28], [86, 38], [46, 40], [66, 40]].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx="2.6" ry="1.5" fill="#fff4d6" />
    ))}
    <path d="M10 58 Q20 50 30 58 Q40 50 50 58 Q60 50 70 58 Q80 50 90 58 Q100 50 110 58 L110 64 L10 64Z" fill="#6cc04a" />
    <path d="M16 62 L104 62 L98 74 L22 74Z" fill="#f6c343" />
    <rect x="12" y="68" width="96" height="14" rx="7" fill="#7a3e22" />
    <rect x="12" y="68" width="96" height="5" rx="2.5" fill="#94502e" />
    <path d="M14 86 L106 86 Q106 100 60 100 Q14 100 14 86Z" fill="#dd9640" />
    <defs>
      <linearGradient id="bunShade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.25" />
        <stop offset="1" stopColor="#000" stopOpacity="0.1" />
      </linearGradient>
    </defs>
  </svg>
);

export const Fries: React.FC<P> = ({ size = 120, style }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" style={style}>
    {[30, 40, 50, 60, 70, 80, 88].map((x, i) => (
      <rect key={i} x={x} y={14 + (i % 3) * 6} width="9" height="56" rx="3" fill={i % 2 ? '#f9d66b' : '#f3c64f'} transform={`rotate(${(i - 3) * 4} ${x} 70)`} />
    ))}
    <path d="M24 50 L96 50 L88 108 L32 108Z" fill="#e23b3b" />
    <path d="M24 50 L96 50 L94 60 L26 60Z" fill="#c42d2d" />
    <circle cx="60" cy="82" r="11" fill="#fff" opacity="0.9" />
    <path d="M55 82 l4 4 l7 -8" stroke="#e23b3b" strokeWidth="3" fill="none" />
  </svg>
);

export const Drink: React.FC<P> = ({ size = 120, style }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" style={style}>
    <rect x="62" y="4" width="6" height="40" rx="3" fill="#22c55e" transform="rotate(12 65 24)" />
    <path d="M34 30 L86 30 L80 110 L40 110Z" fill="#fef3c7" />
    <path d="M37 52 L83 52 L80 110 L40 110Z" fill="#fde047" opacity="0.85" />
    <rect x="30" y="24" width="60" height="10" rx="5" fill="#e2e8f0" />
    <circle cx="52" cy="70" r="4" fill="#fff" opacity="0.7" />
    <circle cx="66" cy="86" r="3" fill="#fff" opacity="0.7" />
  </svg>
);

export const Sushi: React.FC<P> = ({ size = 120, style }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" style={style}>
    <ellipse cx="60" cy="92" rx="44" ry="10" fill="rgba(0,0,0,0.15)" />
    {[0, 1].map((i) => (
      <g key={i} transform={`translate(${i * 40 - 20} 0)`}>
        <rect x="26" y="56" width="44" height="32" rx="12" fill="#f8fafc" />
        <path d="M24 60 Q48 36 72 60 L72 66 Q48 46 24 66Z" fill="#fb7185" />
        <path d="M30 56 l8 -6 M42 52 l8 -6 M54 52 l8 -4" stroke="#fecdd3" strokeWidth="2" />
        <rect x="44" y="56" width="8" height="32" fill="#1e293b" />
      </g>
    ))}
  </svg>
);

export const Pizza: React.FC<P> = ({ size = 120, style }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" style={style}>
    <circle cx="60" cy="60" r="48" fill="#e7a54c" />
    <circle cx="60" cy="60" r="41" fill="#ef4444" />
    <circle cx="60" cy="60" r="38" fill="#fcd34d" />
    {[[44, 44], [74, 46], [58, 66], [40, 72], [78, 76], [62, 34]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="7" fill="#b91c1c" />
    ))}
    {[[52, 52], [70, 62], [48, 82]].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx="4" ry="2" fill="#16a34a" />
    ))}
  </svg>
);

export const Bowl: React.FC<P> = ({ size = 120, style }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" style={style}>
    <ellipse cx="60" cy="56" rx="48" ry="14" fill="#16a34a" />
    <circle cx="42" cy="50" r="10" fill="#f97316" />
    <circle cx="70" cy="48" r="9" fill="#a3e635" />
    <circle cx="58" cy="58" r="8" fill="#fde68a" />
    <circle cx="82" cy="58" r="7" fill="#ef4444" />
    <path d="M12 58 Q60 120 108 58Z" fill="#f1f5f9" />
    <path d="M12 58 Q60 120 108 58" stroke="#cbd5e1" strokeWidth="2" fill="none" />
  </svg>
);

export const Check: React.FC<P & { color?: string; progress?: number }> = ({ size = 80, color = '#22c55e', progress = 1, style }) => (
  <svg width={size} height={size} viewBox="0 0 80 80" style={style}>
    <circle cx="40" cy="40" r="36" fill={color} opacity={Math.min(1, progress * 2)} />
    <path d="M24 41 L35 52 L57 29" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="50" strokeDashoffset={50 * (1 - Math.max(0, progress * 2 - 1))} />
  </svg>
);

export const Pin: React.FC<P & { color?: string; icon?: React.ReactNode }> = ({ size = 64, color = '#22c55e', icon, style }) => (
  <svg width={size} height={size * 1.25} viewBox="0 0 64 80" style={style}>
    <path d="M32 78 C32 78 6 48 6 30 A26 26 0 1 1 58 30 C58 48 32 78 32 78Z" fill={color} stroke="#fff" strokeWidth="3" />
    <circle cx="32" cy="30" r="15" fill="#fff" />
    {icon}
  </svg>
);

export const StoreIcon: React.FC<{ color?: string; s?: number }> = ({ color = '#22c55e', s = 1 }) => (
  <g transform={`translate(32 30) scale(${s}) translate(-12 -12)`}>
    <path d="M3 9 L5 3 H19 L21 9 Z" fill={color} />
    <rect x="4" y="10" width="16" height="10" rx="1" fill="none" stroke={color} strokeWidth="2.4" />
    <rect x="10" y="14" width="4" height="6" fill={color} />
  </g>
);
export const HomeIcon: React.FC<{ color?: string; s?: number }> = ({ color = '#3b82f6', s = 1 }) => (
  <g transform={`translate(32 30) scale(${s}) translate(-12 -12)`}>
    <path d="M3 11 L12 3 L21 11" stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <path d="M6 10 V20 H18 V10" stroke={color} strokeWidth="2.6" fill="none" />
    <rect x="10" y="14" width="4" height="6" fill={color} />
  </g>
);
export const CarIcon: React.FC<{ color?: string; s?: number }> = ({ color = '#22c55e', s = 1 }) => (
  <g transform={`translate(32 30) scale(${s}) translate(-12 -12)`}>
    <path d="M3 14 L5 8 Q6 6 8 6 H16 Q18 6 19 8 L21 14 V18 H3 Z" fill={color} />
    <rect x="6" y="9" width="12" height="4" rx="1" fill="#fff" />
    <circle cx="7" cy="18" r="2.4" fill="#0f172a" />
    <circle cx="17" cy="18" r="2.4" fill="#0f172a" />
  </g>
);

/** Pictogramme générique en ligne (svg 24×24). */
export const Glyph: React.FC<{ name: 'clock' | 'route' | 'user' | 'bolt' | 'layers' | 'server' | 'id' | 'cart' | 'map' | 'euro' | 'store' | 'bag'; size?: number; color?: string }> = ({
  name, size = 28, color = 'currentColor',
}) => {
  const p: Record<string, React.ReactNode> = {
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    route: <><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
    bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
    layers: <><path d="M12 3 2 8l10 5 10-5z" /><path d="m2 13 10 5 10-5" /></>,
    server: <><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></>,
    id: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 10h4M7 14h7" /></>,
    cart: <><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.5 12h12l2-8H6" /></>,
    map: <><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14M15 6v14" /></>,
    euro: <><path d="M17 6a7 7 0 1 0 0 12" /><path d="M4 10h9M4 14h9" /></>,
    store: <><path d="M3 9l2-5h14l2 5" /><path d="M4 10v10h16V10" /><path d="M10 20v-5h4v5" /></>,
    bag: <><path d="M5 8h14l-1 13H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {p[name]}
    </svg>
  );
};
