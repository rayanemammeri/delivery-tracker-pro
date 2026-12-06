/** Étiquette HTML ancrée sur un point 3D projeté (épingle + cartouche). */
import React from 'react';
import { THEME } from '../theme';
import { Cam, project } from '../three/camera';
import { Pin, StoreIcon, HomeIcon, CarIcon } from './Icons';

export const MapLabel: React.FC<{
  cam: Cam; at: [number, number]; h?: number; kind: 'store' | 'home' | 'car'; color: string; title?: string; sub?: string; appear: number; scale?: number; side?: 'right' | 'left'; children?: React.ReactNode;
}> = ({ cam, at, h = 0, kind, color, title, sub, appear, scale = 1, side = 'right', children }) => {
  const p = project(cam, at[0], at[1], h);
  if (!p.visible || appear <= 0) return null;
  const s = scale * (0.6 + 0.4 * Math.min(1, appear));
  return (
    <div style={{ position: 'absolute', left: p.x, top: p.y, transform: `translate(-50%, -100%) scale(${s})`, transformOrigin: '50% 100%', opacity: Math.min(1, appear * 1.5), fontFamily: THEME.font }}>
      <div style={{ position: 'relative', width: 64 }}>
        <Pin size={64} color={color} icon={kind === 'store' ? <StoreIcon color={color} /> : kind === 'home' ? <HomeIcon color={color} /> : <CarIcon color={color} />} />
        {(title || children) && (
          <div
            style={{
              position: 'absolute', top: 4, [side === 'right' ? 'left' : 'right']: 74, whiteSpace: 'nowrap', background: 'rgba(8,14,26,0.86)', border: `1.5px solid ${color}88`,
              borderRadius: 14, padding: '10px 16px', color: '#fff', boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
            }}
          >
            {title && <div style={{ fontSize: 22, fontWeight: 700 }}>{title}</div>}
            {sub && <div style={{ fontSize: 17, color: THEME.textDim, marginTop: 2 }}>{sub}</div>}
            {children}
          </div>
        )}
      </div>
    </div>
  );
};
