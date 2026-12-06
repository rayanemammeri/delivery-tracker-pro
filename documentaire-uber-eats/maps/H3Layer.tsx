/** Affichage 3D d'une couche de cellules H3 : contours tracés progressivement + remplissage. */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Hex } from './h3';
import { Vec2 } from './city';

const VS = /* glsl */ `
  attribute float aDelay; attribute float aT; attribute float aSide;
  varying float vDelay; varying float vT; varying float vSide;
  void main(){ vDelay = aDelay; vT = aT; vSide = aSide; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const FS_LINE = /* glsl */ `
  uniform vec3 uColor; uniform float uReveal; uniform float uOpacity; uniform float uDraw;
  varying float vDelay; varying float vT; varying float vSide;
  void main(){
    float local = clamp((uReveal - vDelay) / uDraw, 0.0, 1.0);
    if (vT > local) discard;
    float edge = 1.0 - abs(vSide);
    float a = smoothstep(0.0, 0.5, edge);
    float head = smoothstep(0.06, 0.0, local - vT) * step(local, 0.999);
    gl_FragColor = vec4(uColor + head*0.8, a * uOpacity * (0.75 + head));
  }`;
const FS_FILL = /* glsl */ `
  uniform vec3 uColor; uniform float uReveal; uniform float uOpacity; uniform float uDraw;
  varying float vDelay; varying float vT; varying float vSide;
  void main(){
    float local = clamp((uReveal - vDelay - uDraw*0.6) / (uDraw*0.8), 0.0, 1.0);
    float rim = smoothstep(0.55, 1.0, vT);
    gl_FragColor = vec4(uColor, local * uOpacity * (0.05 + 0.3*rim*rim));
  }`;

/**
 * @param reveal  temps de révélation (s) ; chaque cellule démarre après un délai proportionnel à sa distance à `origin`
 * @param speed   m/s de propagation de la vague de révélation
 */
export const H3Layer: React.FC<{
  hexes: Hex[]; color: string; width: number; reveal: number; origin: Vec2; speed: number; draw?: number; opacity?: number; fill?: number; y?: number; shrink?: number;
}> = ({ hexes, color, width, reveal, origin, speed, draw = 0.8, opacity = 1, fill = 0.5, y = 3, shrink = 0 }) => {
  const { line, area } = useMemo(() => {
    const LP: number[] = [], LD: number[] = [], LT: number[] = [], LS: number[] = [], LI: number[] = [];
    const FP: number[] = [], FD: number[] = [], FT: number[] = [], FS: number[] = [], FI: number[] = [];
    hexes.forEach((h) => {
      const delay = Math.hypot(h.center[0] - origin[0], h.center[1] - origin[1]) / speed;
      const ring = h.ring.map(([x, yy]) => [h.center[0] + (x - h.center[0]) * (1 - shrink), h.center[1] + (yy - h.center[1]) * (1 - shrink)] as Vec2);
      const n = ring.length;
      // contour : un quad par arête, aT = position le long du périmètre
      for (let i = 0; i < n; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % n];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        const nx = (-dy / l) * (width / 2), ny = (dx / l) * (width / 2);
        // prolonge légèrement l'arête pour fermer les angles
        const ex = (dx / l) * (width / 2), ey = (dy / l) * (width / 2);
        const base = LP.length / 3;
        LP.push(a[0] - ex + nx, y, -(a[1] - ey + ny), a[0] - ex - nx, y, -(a[1] - ey - ny), b[0] + ex + nx, y, -(b[1] + ey + ny), b[0] + ex - nx, y, -(b[1] + ey - ny));
        const t0 = i / n, t1 = (i + 1) / n;
        LT.push(t0, t0, t1, t1);
        LS.push(1, -1, 1, -1);
        LD.push(delay, delay, delay, delay);
        LI.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
      // remplissage : éventail de triangles, aT = 0 au centre, 1 au bord
      const c = FP.length / 3;
      FP.push(h.center[0], y - 0.5, -h.center[1]);
      FT.push(0); FS.push(0); FD.push(delay);
      ring.forEach((p) => { FP.push(p[0], y - 0.5, -p[1]); FT.push(1); FS.push(0); FD.push(delay); });
      for (let i = 0; i < n; i++) FI.push(c, c + 1 + i, c + 1 + ((i + 1) % n));
    });
    const mk = (P: number[], D: number[], T: number[], S: number[], I: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('aDelay', new THREE.Float32BufferAttribute(D, 1));
      g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1));
      g.setAttribute('aSide', new THREE.Float32BufferAttribute(S, 1));
      g.setIndex(I);
      return g;
    };
    return { line: mk(LP, LD, LT, LS, LI), area: mk(FP, FD, FT, FS, FI) };
  }, [hexes, width, origin, speed, y, shrink]);

  const mats = useMemo(() => {
    const u = () => ({ uColor: { value: new THREE.Color(color) }, uReveal: { value: 0 }, uOpacity: { value: 1 }, uDraw: { value: draw } });
    const common = { vertexShader: VS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    return {
      line: new THREE.ShaderMaterial({ ...common, uniforms: u(), fragmentShader: FS_LINE }),
      fill: new THREE.ShaderMaterial({ ...common, uniforms: u(), fragmentShader: FS_FILL }),
    };
  }, [color, draw]);
  mats.line.uniforms.uReveal.value = reveal;
  mats.fill.uniforms.uReveal.value = reveal;
  mats.line.uniforms.uOpacity.value = opacity;
  mats.fill.uniforms.uOpacity.value = opacity * fill;
  return (
    <>
      {fill > 0 && <mesh geometry={area} material={mats.fill} renderOrder={6} frustumCulled={false} />}
      <mesh geometry={line} material={mats.line} renderOrder={7} frustumCulled={false} />
    </>
  );
};
