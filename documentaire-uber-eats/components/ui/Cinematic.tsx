import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { THEME } from '../theme';

/** Vignette + grain léger + reflet : finition « cinéma » commune à toutes les scènes. */
export const Cinematic: React.FC<{ vignette?: number; grain?: number }> = ({ vignette = 0.55, grain = 0.05 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${vignette}) 100%)` }} />
      <AbsoluteFill style={{ opacity: grain, mixBlendMode: 'overlay' }}>
        <svg width="100%" height="100%">
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 12} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Pastille de chapitre discrète en haut à gauche. */
export const Chapter: React.FC<{ n: number; label: string; opacity: number }> = ({ n, label, opacity }) => (
  <div style={{ position: 'absolute', left: 72, top: 60, display: 'flex', alignItems: 'center', gap: 18, opacity, fontFamily: THEME.font, transform: `translateY(${(1 - opacity) * -12}px)` }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: THEME.green, letterSpacing: 2, fontVariantNumeric: 'tabular-nums' }}>{String(n).padStart(2, '0')}</div>
    <div style={{ width: 46, height: 2, background: 'rgba(255,255,255,0.5)' }} />
    <div style={{ fontSize: 22, fontWeight: 500, color: 'rgba(255,255,255,0.88)', letterSpacing: 3, textTransform: 'uppercase' }}>{label}</div>
  </div>
);

/** Panneau « verre » des interfaces d'analyse. */
export const Panel: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode; glow?: string }> = ({ style, children, glow }) => (
  <div
    style={{
      background: 'linear-gradient(160deg, rgba(20,34,58,0.86), rgba(9,16,30,0.86))',
      border: `1.5px solid ${THEME.panelBorder}`,
      borderRadius: 22,
      boxShadow: `0 24px 60px rgba(0,0,0,0.45)${glow ? `, 0 0 40px ${glow}` : ''}`,
      backdropFilter: 'blur(8px)',
      color: THEME.text,
      fontFamily: THEME.font,
      ...style,
    }}
  >
    {children}
  </div>
);
