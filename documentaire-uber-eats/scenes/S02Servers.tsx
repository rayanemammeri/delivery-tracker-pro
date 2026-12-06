/** SCÈNE 2 — Le système reçoit la commande. */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { prog, easeOut, easeInOut, inOut } from '../animations/easing';
import { hash, rng } from '../animations/random';
import { Panel, Cinematic, Chapter } from '../components/ui/Cinematic';
import { Glyph } from '../components/ui/Icons';
import { Sfx } from '../components/Sfx';
import { THEME } from '../components/theme';
import { sceneTiming } from '../animations/timing';

const T = sceneTiming('s02');
const VP = { x: 700, y: 500 };
const FOCAL = 900;

/** Couloir de baies de serveurs en perspective (caméra qui avance lentement). */
const ServerHall: React.FC<{ f: number }> = ({ f }) => {
  const camZ = f * 1.6;
  const P = (X: number, Y: number, Z: number) => {
    const z = Math.max(20, Z - camZ);
    return [VP.x + (X * FOCAL) / z, VP.y + (Y * FOCAL) / z] as const;
  };
  const racks: React.ReactNode[] = [];
  // de l'arrière vers l'avant
  for (let i = 26; i >= 0; i--) {
    const z0 = 300 + i * 120;
    const z1 = z0 + 100;
    if (z1 - camZ < 40) continue;
    for (const side of [-1, 1]) {
      const xi = side * 260; // face intérieure
      const a = P(xi, -330, z0), b = P(xi, -330, z1), c = P(xi, 260, z1), d = P(xi, 260, z0);
      const fog = Math.min(1, (z0 - camZ) / 3200);
      const shade = Math.round(26 - fog * 12);
      racks.push(<polygon key={`r${i}${side}`} points={`${a} ${b} ${c} ${d}`} fill={`rgb(${shade},${shade + 8},${shade + 22})`} stroke="#0b1220" strokeWidth={1} />);
      // LED
      for (let k = 0; k < 9; k++) {
        const y = -300 + k * 58;
        for (let j = 0; j < 3; j++) {
          const zz = z0 + 18 + j * 28;
          const on = hash(i * 131 + k * 17 + j * 7 + side * 3 + Math.floor((f + i * 3 + k) / (4 + ((i + k) % 5)))) > 0.45;
          const [x1, y1] = P(xi, y, zz);
          const [x2, y2] = P(xi, y + 8, zz + 10);
          const col = (i + k + j) % 7 === 0 ? '#3ee07f' : '#7cc0ff';
          if (on) racks.push(<rect key={`l${i}${side}${k}${j}`} x={Math.min(x1, x2)} y={y1} width={Math.max(1.2, Math.abs(x2 - x1))} height={Math.max(1.2, y2 - y1)} fill={col} opacity={1 - fog * 0.85} />);
        }
      }
    }
    // néons au plafond
    const l1 = P(-60, -330, z0 + 20), l2 = P(60, -330, z0 + 20), l3 = P(60, -330, z0 + 70), l4 = P(-60, -330, z0 + 70);
    racks.push(<polygon key={`n${i}`} points={`${l1} ${l2} ${l3} ${l4}`} fill="#cfe3ff" opacity={0.5 - Math.min(0.45, (z0 - camZ) / 7000)} />);
  }
  const floorA = P(-260, 260, 2000), floorB = P(260, 260, 2000);
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="hallbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060a14" />
          <stop offset="0.46" stopColor="#0d1a33" />
          <stop offset="1" stopColor="#070b14" />
        </linearGradient>
        <radialGradient id="vpglow" cx={VP.x / 1920} cy={VP.y / 1080} r="0.35">
          <stop offset="0" stopColor="#3b82f6" stopOpacity="0.45" />
          <stop offset="1" stopColor="#3b82f6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#hallbg)" />
      <polygon points={`0,1080 1920,1080 ${floorB} ${floorA}`} fill="#0a1222" />
      {racks}
      <rect width={1920} height={1080} fill="url(#vpglow)" />
    </svg>
  );
};

/** Réseau de nœuds avec paquets de données circulant sur les liens. */
const r = rng(42);
const NODES = Array.from({ length: 20 }, (_, i) => {
  const a = (i / 20) * Math.PI * 2 + r() * 0.4;
  const rad = i === 0 ? 0 : 120 + r() * 230;
  return { x: VP.x + Math.cos(a) * rad * 1.35, y: VP.y + Math.sin(a) * rad * 0.8 };
});
const EDGES: [number, number][] = [];
NODES.forEach((_, i) => {
  if (i === 0) return;
  EDGES.push([0, i]);
  const j = (i % 19) + 1;
  if (r() < 0.6) EDGES.push([i, j]);
});

const Network: React.FC<{ f: number; appear: number; burst: number }> = ({ f, appear, burst }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
    {EDGES.map(([a, b], k) => {
      const A = NODES[a], B = NODES[b];
      const show = Math.min(1, Math.max(0, appear * 1.6 - k / EDGES.length));
      return <line key={k} x1={A.x} y1={A.y} x2={A.x + (B.x - A.x) * show} y2={A.y + (B.y - A.y) * show} stroke="#7cc0ff" strokeOpacity={0.35} strokeWidth={1.6} />;
    })}
    {EDGES.map(([a, b], k) => {
      if (appear < 1) return null;
      const A = NODES[a], B = NODES[b];
      const speed = 0.012 + hash(k) * 0.02;
      const tt = (f * speed + hash(k * 7)) % 1;
      const dir = k % 2 ? tt : 1 - tt;
      return <circle key={`p${k}`} cx={A.x + (B.x - A.x) * dir} cy={A.y + (B.y - A.y) * dir} r={3.2} fill={k % 5 === 0 ? '#3ee07f' : '#bfe0ff'} />;
    })}
    {NODES.map((n, i) => (
      <g key={i} opacity={Math.min(1, appear * 2)}>
        <circle cx={n.x} cy={n.y} r={i === 0 ? 30 + burst * 10 : 7} fill={i === 0 ? '#1d4ed8' : '#0f2547'} stroke={i === 0 ? '#bfe0ff' : '#7cc0ff'} strokeWidth={i === 0 ? 3 : 2} />
        {i === 0 && <circle cx={n.x} cy={n.y} r={40 + burst * 240} fill="none" stroke="#7cc0ff" strokeOpacity={(1 - burst) * 0.8} strokeWidth={4} />}
      </g>
    ))}
    {appear > 0 && (
      <g transform={`translate(${VP.x - 14} ${VP.y - 14})`} opacity={Math.min(1, appear * 2)}>
        <Glyph name="server" size={28} color="#fff" />
      </g>
    )}
  </svg>
);

const FIELDS: { icon: Parameters<typeof Glyph>[0]['name']; label: string; value: string }[] = [
  { icon: 'id', label: 'Identifiant de commande', value: '#UE-48291' },
  { icon: 'store', label: 'Restaurant', value: 'Le Comptoir Burger' },
  { icon: 'map', label: 'Adresse du client', value: '12 rue des Lilas, 3e ét.' },
  { icon: 'bag', label: 'Contenu', value: 'Burger · Frites · Citronnade' },
  { icon: 'clock', label: 'Temps estimé', value: '25 – 35 min' },
];

export const S02Servers: React.FC = () => {
  const f = useCurrentFrame();
  const arrive = 10; // l'impulsion arrive au cœur du réseau
  const burst = prog(f, arrive + 8, 30, easeOut);
  const net = prog(f, arrive, 50, easeInOut);
  const s0 = T.sent(0);
  const s1 = T.sent(1);
  const cardIn = prog(f, s0.start + 40, 22, easeOut);
  const fieldAt = (i: number) => s0.start + 62 + i * 20;
  const tasksIn = s1.start + 30;
  const streak = interpolate(f, [-6, arrive + 4], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: THEME.bg0, fontFamily: THEME.font }}>
      <ServerHall f={f} />
      <Network f={f} appear={net} burst={burst} />
      {/* impulsion entrante */}
      {f < arrive + 10 && (
        <div style={{ position: 'absolute', left: interpolate(streak, [0, 1], [-200, VP.x]) - 60, top: interpolate(streak, [0, 1], [-120, VP.y]) - 60, width: 120, height: 120, borderRadius: 60, background: 'radial-gradient(circle, #fff 0%, #7cc0ff 25%, rgba(59,130,246,0) 70%)', opacity: 1 - prog(f, arrive, 10) }} />
      )}
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(5,9,18,0) 45%, rgba(5,9,18,0.75) 75%)' }} />
      {/* Fiche commande */}
      <Panel style={{ position: 'absolute', right: 110, top: 190, width: 600, padding: '30px 34px', opacity: cardIn, transform: `translateX(${(1 - cardIn) * 60}px)` }} glow="rgba(59,130,246,0.25)">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 18, letterSpacing: 3, color: THEME.blueLight, fontWeight: 600 }}>
          <div style={{ width: 10, height: 10, borderRadius: 5, background: THEME.greenBright, boxShadow: `0 0 12px ${THEME.greenBright}`, opacity: 0.5 + 0.5 * Math.sin(f / 4) }} />
          NOUVELLE COMMANDE REÇUE
        </div>
        <div style={{ marginTop: 20 }}>
          {FIELDS.map((fd, i) => {
            const p = prog(f, fieldAt(i), 14, easeOut);
            const chars = Math.floor(interpolate(f, [fieldAt(i) + 4, fieldAt(i) + 22], [0, fd.value.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
            return (
              <div key={fd.label} style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '13px 0', borderTop: i ? '1px solid rgba(148,197,255,0.12)' : undefined, opacity: p, transform: `translateY(${(1 - p) * 12}px)` }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: THEME.blueLight }}>
                  <Glyph name={fd.icon} size={26} />
                </div>
                <div>
                  <div style={{ fontSize: 17, color: THEME.textDim }}>{fd.label}</div>
                  <div style={{ fontSize: 27, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>
                    {fd.value.slice(0, chars)}
                    {chars < fd.value.length && p > 0 && <span style={{ color: THEME.cyan }}>▍</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
      {/* Deux missions déclenchées */}
      {[
        { label: 'Organiser la préparation du repas', sub: 'Envoi de la commande au restaurant', color: THEME.green, icon: 'store' as const, at: tasksIn },
        { label: 'Trouver un livreur disponible', sub: 'Recherche dans le secteur…', color: THEME.blue, icon: 'user' as const, at: tasksIn + 26 },
      ].map((tk, i) => {
        const p = prog(f, tk.at, 18, easeOut);
        const bar = ((f - tk.at) / 50) % 1;
        return (
          <Panel key={i} style={{ position: 'absolute', left: 110 + i * 560, bottom: 120, width: 520, padding: '22px 26px', opacity: p, transform: `translateY(${(1 - p) * 30}px)`, borderColor: `${tk.color}66` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 52, height: 52, borderRadius: 26, background: `${tk.color}26`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: tk.color }}>
                <Glyph name={tk.icon} size={28} />
              </div>
              <div>
                <div style={{ fontSize: 24, fontWeight: 700 }}>{tk.label}</div>
                <div style={{ fontSize: 17, color: THEME.textDim, marginTop: 2 }}>{tk.sub}</div>
              </div>
            </div>
            <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.08)', marginTop: 18, overflow: 'hidden' }}>
              <div style={{ width: '35%', height: '100%', background: `linear-gradient(90deg, transparent, ${tk.color}, transparent)`, transform: `translateX(${bar * 380 - 100}%)` }} />
            </div>
          </Panel>
        );
      })}
      <Chapter n={2} label="Le système reçoit la commande" opacity={inOut(f, 6, T.end - 10, 14)} />
      <Cinematic />
      <Sfx name="server_hum" at={0} dur={T.end} volume={0.3} fadeIn={15} fadeOut={20} loop />
      <Sfx name="impact" at={arrive} volume={0.3} />
      <Sfx name="data_blips" at={fieldAt(0) - 4} volume={0.35} />
      {FIELDS.map((_, i) => <Sfx key={i} name="hex_tick" at={fieldAt(i)} volume={0.35} />)}
      <Sfx name="ding" at={tasksIn} volume={0.35} />
      <Sfx name="ding" at={tasksIn + 26} volume={0.3} />
      <Sfx name="whoosh" at={T.end - 20} volume={0.35} />
    </AbsoluteFill>
  );
};
