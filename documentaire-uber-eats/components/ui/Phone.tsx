/** Smartphone réaliste (cadre, îlot, reflets). L'écran mesure 390 × 844 px logiques. */
import React from 'react';
import { THEME } from '../theme';

export const SCREEN_W = 390;
export const SCREEN_H = 844;

export const Phone: React.FC<{ children?: React.ReactNode; dark?: boolean; time?: string; style?: React.CSSProperties; glare?: number }> = ({
  children, dark = false, time = '20:41', style, glare = 0.5,
}) => (
  <div
    style={{
      position: 'relative',
      width: SCREEN_W + 28,
      height: SCREEN_H + 28,
      borderRadius: 68,
      background: 'linear-gradient(145deg, #3b4250 0%, #1a1e26 30%, #0b0d12 60%, #2b313c 100%)',
      padding: 14,
      boxShadow: '0 50px 120px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.08) inset, 0 0 0 1px rgba(0,0,0,0.9)',
      ...style,
    }}
  >
    <div
      style={{
        position: 'relative',
        width: SCREEN_W,
        height: SCREEN_H,
        borderRadius: 54,
        overflow: 'hidden',
        background: dark ? '#0b1220' : '#ffffff',
        fontFamily: THEME.font,
      }}
    >
      {children}
      {/* barre d'état */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 34px 0 44px', fontSize: 16, fontWeight: 600, color: dark ? '#fff' : '#0f172a', zIndex: 20 }}>
        <span>{time}</span>
        <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <svg width="18" height="12" viewBox="0 0 18 12">{[0, 1, 2, 3].map((i) => <rect key={i} x={i * 4.6} y={9 - i * 3} width="3.4" height={3 + i * 3} rx="1" fill="currentColor" />)}</svg>
          <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11 L1 4 A10 10 0 0 1 15 4Z" fill="currentColor" /></svg>
          <svg width="27" height="13" viewBox="0 0 27 13"><rect x="0.5" y="0.5" width="23" height="12" rx="3.5" stroke="currentColor" fill="none" opacity="0.5" /><rect x="2.5" y="2.5" width="17" height="8" rx="2" fill="currentColor" /><rect x="24.5" y="4" width="2" height="5" rx="1" fill="currentColor" opacity="0.5" /></svg>
        </span>
      </div>
      {/* îlot */}
      <div style={{ position: 'absolute', top: 11, left: '50%', marginLeft: -62, width: 124, height: 36, borderRadius: 20, background: '#000', zIndex: 30 }} />
      {/* barre d'accueil */}
      <div style={{ position: 'absolute', bottom: 9, left: '50%', marginLeft: -70, width: 140, height: 5, borderRadius: 3, background: dark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.75)', zIndex: 30 }} />
      {/* reflet */}
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(115deg, rgba(255,255,255,${0.16 * glare}) 0%, rgba(255,255,255,0) 38%)`, pointerEvents: 'none', zIndex: 40 }} />
    </div>
    {/* boutons latéraux */}
    <div style={{ position: 'absolute', left: -3, top: 180, width: 4, height: 64, borderRadius: 2, background: '#2b313c' }} />
    <div style={{ position: 'absolute', left: -3, top: 260, width: 4, height: 64, borderRadius: 2, background: '#2b313c' }} />
    <div style={{ position: 'absolute', right: -3, top: 220, width: 4, height: 100, borderRadius: 2, background: '#2b313c' }} />
  </div>
);

/** Indicateur de toucher (doigt) : cercle qui se resserre puis onde. */
export const Tap: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  // t en images depuis le toucher (négatif = pas encore)
  if (t < -10 || t > 22) return null;
  const approach = Math.min(1, Math.max(0, (t + 10) / 10));
  const ripple = Math.max(0, t) / 22;
  return (
    <div style={{ position: 'absolute', left: x, top: y, zIndex: 50, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: -22, top: -22, width: 44, height: 44, borderRadius: 22, background: 'rgba(15,23,42,0.28)', border: '2px solid rgba(255,255,255,0.8)', transform: `scale(${t < 0 ? 1.4 - approach * 0.4 : 1 - ripple * 0.2})`, opacity: t < 0 ? approach : 1 - ripple }} />
      {t >= 0 && <div style={{ position: 'absolute', left: -40, top: -40, width: 80, height: 80, borderRadius: 40, border: '3px solid rgba(34,197,94,0.8)', transform: `scale(${0.4 + ripple * 1.2})`, opacity: 1 - ripple }} />}
    </div>
  );
};
