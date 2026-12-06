/** Personnage vectoriel paramétrable (style illustration documentaire, aplats + ombrages doux). */
import React from 'react';

export type Look = { skin: string; hair: string; top: string; topDark: string; pants: string; shoes: string; hairStyle?: 'short' | 'long' | 'bun' | 'curly'; hat?: 'chef' | 'cap' | null; apron?: string; beard?: boolean };

export const LOOKS: Record<string, Look> = {
  client: { skin: '#e9b894', hair: '#2b1d16', top: '#3b82f6', topDark: '#2563eb', pants: '#1e293b', shoes: '#f8fafc', hairStyle: 'long' },
  courier: { skin: '#a8714f', hair: '#111827', top: '#22c55e', topDark: '#15803d', pants: '#334155', shoes: '#0f172a', hairStyle: 'short', hat: 'cap' },
  chef1: { skin: '#f1c8a5', hair: '#7c4a2a', top: '#f8fafc', topDark: '#cbd5e1', pants: '#1f2937', shoes: '#111827', hairStyle: 'short', hat: 'chef', apron: '#0f172a', beard: true },
  chef2: { skin: '#c68e67', hair: '#1c1917', top: '#f8fafc', topDark: '#cbd5e1', pants: '#1f2937', shoes: '#111827', hairStyle: 'bun', hat: null, apron: '#166534' },
};

export type Pose = {
  armL?: [number, number]; // [épaule, coude] en degrés (0 = bras le long du corps)
  armR?: [number, number];
  walk?: number; // phase du cycle de marche (radians) ; undefined = immobile
  sit?: boolean;
  headTilt?: number;
  smile?: number; // 0..1
  blink?: boolean;
  lookX?: number; // direction du regard (-1..1)
  holdR?: React.ReactNode; // objet tenu dans la main droite
  holdL?: React.ReactNode;
  facing?: 1 | -1;
  bob?: number;
};

const Arm: React.FC<{ x: number; y: number; a: [number, number]; color: string; dark: string; skin: string; hold?: React.ReactNode; back?: boolean }> = ({ x, y, a, color, dark, skin, hold, back }) => (
  <g transform={`translate(${x} ${y}) rotate(${a[0]})`}>
    <rect x={-11} y={-6} width={22} height={58} rx={11} fill={back ? dark : color} />
    <g transform={`translate(0 48) rotate(${a[1]})`}>
      <rect x={-9.5} y={-6} width={19} height={52} rx={9.5} fill={back ? dark : color} />
      <rect x={-9.5} y={30} width={19} height={14} rx={6} fill={back ? dark : color} opacity={0.0} />
      <circle cx={0} cy={48} r={10.5} fill={skin} />
      {hold && <g transform="translate(0 52)">{hold}</g>}
    </g>
  </g>
);

const Leg: React.FC<{ x: number; y: number; a: number; knee: number; color: string; shoe: string }> = ({ x, y, a, knee, color, shoe }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}>
    <rect x={-13} y={-6} width={26} height={66} rx={12} fill={color} />
    <g transform={`translate(0 56) rotate(${knee})`}>
      <rect x={-12} y={-4} width={24} height={62} rx={11} fill={color} />
      <path d={`M-13 54 h30 a8 8 0 0 1 8 8 v4 h-38z`} fill={shoe} />
    </g>
  </g>
);

export const Person: React.FC<{ look: Look; pose?: Pose; scale?: number; x?: number; y?: number }> = ({ look, pose = {}, scale = 1, x = 0, y = 0 }) => {
  const { armL = [8, -10], armR = [-8, -10], walk, sit, headTilt = 0, smile = 0.3, blink, lookX = 0, holdR, holdL, facing = 1, bob = 0 } = pose;
  const w = walk ?? 0;
  const walking = walk !== undefined;
  const legA = walking ? Math.sin(w) * 26 : 0;
  const legB = walking ? -Math.sin(w) * 26 : 0;
  const kneeA = walking ? Math.max(0, -Math.cos(w)) * 32 : 0;
  const kneeB = walking ? Math.max(0, Math.cos(w)) * 32 : 0;
  const armSwing = walking ? Math.sin(w) * 22 : 0;
  const bounce = walking ? Math.abs(Math.cos(w)) * -5 : 0;
  const mouth = 6 + smile * 6;
  return (
    <g transform={`translate(${x} ${y + bob + bounce}) scale(${scale * facing} ${scale})`}>
      {/* ombre au sol */}
      {!sit && <ellipse cx={0} cy={124} rx={52} ry={9} fill="rgba(0,0,0,0.25)" />}
      {/* jambes */}
      {sit ? (
        <>
          <Leg x={-12} y={0} a={-82} knee={82} color={look.pants} shoe={look.shoes} />
          <Leg x={12} y={0} a={-78} knee={78} color={look.pants} shoe={look.shoes} />
        </>
      ) : (
        <>
          <Leg x={-10} y={0} a={legB} knee={kneeB} color={look.pants} shoe={look.shoes} />
          <Leg x={10} y={0} a={legA} knee={kneeA} color={look.pants} shoe={look.shoes} />
        </>
      )}
      {/* bras arrière */}
      <Arm x={-30} y={-112} a={[armL[0] - armSwing, armL[1]]} color={look.top} dark={look.topDark} skin={look.skin} hold={holdL} back />
      {/* torse */}
      <path d="M-34 -118 Q-36 -128 -24 -130 L24 -130 Q36 -128 34 -118 L32 4 Q0 12 -32 4 Z" fill={look.top} />
      <path d="M-34 -118 Q-36 -128 -24 -130 L-10 -130 L-14 6 Q-24 6 -32 4 Z" fill={look.topDark} opacity={0.35} />
      {look.apron && <path d="M-24 -96 L24 -96 L28 6 Q0 12 -28 6 Z" fill={look.apron} />}
      {look.apron && <path d="M-24 -96 L-30 -128 M24 -96 L30 -128" stroke={look.apron} strokeWidth={4} />}
      {/* cou + tête */}
      <rect x={-9} y={-146} width={18} height={20} rx={6} fill={look.skin} />
      <g transform={`translate(0 -176) rotate(${headTilt})`}>
        {look.hairStyle === 'long' && <path d="M-30 -8 Q-34 34 -20 44 L20 44 Q34 34 30 -8 Z" fill={look.hair} />}
        <ellipse cx={0} cy={0} rx={28} ry={32} fill={look.skin} />
        <ellipse cx={-27} cy={4} rx={5} ry={8} fill={look.skin} />
        {/* cheveux */}
        {look.hairStyle === 'bun' && <circle cx={0} cy={-38} r={13} fill={look.hair} />}
        {look.hat !== 'chef' && <path d="M-29 -4 Q-30 -36 0 -35 Q30 -36 29 -4 Q22 -22 0 -22 Q-16 -22 -29 -4Z" fill={look.hair} />}
        {look.beard && <path d="M-24 8 Q-22 34 0 36 Q22 34 24 8 Q18 22 0 22 Q-18 22 -24 8Z" fill={look.hair} opacity={0.85} />}
        {/* visage */}
        {blink ? (
          <>
            <path d={`M${-12 + lookX * 4} 2 h8`} stroke="#1f2937" strokeWidth={3} strokeLinecap="round" />
            <path d={`M${6 + lookX * 4} 2 h8`} stroke="#1f2937" strokeWidth={3} strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx={-8 + lookX * 4} cy={2} rx={3.4} ry={4.2} fill="#1f2937" />
            <ellipse cx={10 + lookX * 4} cy={2} rx={3.4} ry={4.2} fill="#1f2937" />
          </>
        )}
        <path d={`M-12 -8 q4 -3 8 0 M6 -8 q4 -3 8 0`} stroke={look.hair} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <path d={`M${-mouth + 2 + lookX * 3} 16 Q${1 + lookX * 3} ${16 + smile * 9} ${mouth + lookX * 3} 16`} stroke="#7f1d1d" strokeWidth={3} fill={smile > 0.6 ? '#fff' : 'none'} strokeLinecap="round" />
        <circle cx={-16} cy={12} r={5} fill="#f87171" opacity={0.18 + smile * 0.15} />
        <circle cx={18} cy={12} r={5} fill="#f87171" opacity={0.18 + smile * 0.15} />
        {/* coiffes */}
        {look.hat === 'chef' && (
          <g>
            <rect x={-26} y={-34} width={52} height={14} rx={3} fill="#fff" />
            <path d="M-28 -32 Q-40 -60 -16 -62 Q-8 -80 8 -70 Q30 -78 32 -56 Q44 -40 28 -32Z" fill="#fff" />
            <path d="M-26 -22 L26 -22" stroke="#e2e8f0" strokeWidth={2} />
          </g>
        )}
        {look.hat === 'cap' && (
          <g>
            <path d="M-29 -10 Q-28 -40 2 -38 Q30 -36 29 -10Z" fill={look.top} />
            <path d="M8 -12 Q34 -14 46 -6 L28 -6Z" fill={look.topDark} />
          </g>
        )}
      </g>
      {/* bras avant */}
      <Arm x={30} y={-112} a={[armR[0] + armSwing, armR[1]]} color={look.top} dark={look.topDark} skin={look.skin} hold={holdR} />
    </g>
  );
};

/** Sac de livraison isotherme (marque générique). */
export const DeliveryBag: React.FC<{ s?: number; color?: string }> = ({ s = 1, color = '#16a34a' }) => (
  <g transform={`scale(${s})`}>
    <path d="M-14 -10 Q0 -30 14 -10" stroke="#0f172a" strokeWidth={4} fill="none" />
    <rect x={-34} y={-10} width={68} height={58} rx={8} fill={color} />
    <rect x={-34} y={-10} width={68} height={14} rx={6} fill="#15803d" />
    <path d="M-12 18 h24 l-3 18 h-18z" fill="#fff" opacity={0.9} />
    <path d="M-7 18 v-4 a7 7 0 0 1 14 0 v4" stroke="#fff" strokeWidth={3} fill="none" opacity={0.9} />
  </g>
);

/** Sac en papier kraft du restaurant. */
export const PaperBag: React.FC<{ s?: number; sealed?: boolean }> = ({ s = 1, sealed = true }) => (
  <g transform={`scale(${s})`}>
    <path d="M-30 -20 L30 -20 L34 50 L-34 50Z" fill="#c8955a" />
    <path d="M-30 -20 L30 -20 L28 -8 L-28 -8Z" fill="#a8763f" />
    <path d="M-34 50 L34 50 L32 46 L-32 46Z" fill="#a8763f" />
    {sealed && <rect x={-12} y={-14} width={24} height={14} rx={3} fill="#22c55e" />}
    {sealed && <path d="M-5 -7 l3 3 l6 -6" stroke="#fff" strokeWidth={2} fill="none" />}
    <circle cx={0} cy={18} r={11} fill="none" stroke="#7c4a1e" strokeWidth={2.5} opacity={0.6} />
  </g>
);

export const PhoneInHand: React.FC<{ s?: number; glow?: number }> = ({ s = 1, glow = 0.8 }) => (
  <g transform={`scale(${s}) rotate(-8)`}>
    <rect x={-14} y={-26} width={28} height={50} rx={5} fill="#0f172a" />
    <rect x={-11.5} y={-22} width={23} height={42} rx={3} fill={`rgba(125,211,252,${glow})`} />
    <rect x={-8} y={-16} width={16} height={4} rx={2} fill="#fff" opacity={0.9} />
    <rect x={-8} y={-8} width={16} height={10} rx={2} fill="#22c55e" opacity={0.9} />
  </g>
);
