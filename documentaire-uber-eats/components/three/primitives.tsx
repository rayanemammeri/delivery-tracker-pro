/** Éléments 3D réutilisables : trajets lumineux, anneaux, arcs de données, véhicules, halos. */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Vec2 } from '../../maps/city';
import { glowTexture } from './glow';

const ribbonVS = /* glsl */ `
  attribute float aS; attribute float aSide;
  varying float vS; varying float vSide;
  void main(){ vS = aS; vSide = aSide; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const ribbonFS = /* glsl */ `
  uniform vec3 uColor; uniform float uProgress; uniform float uStart; uniform float uOpacity; uniform float uTime; uniform float uDash; uniform float uHalo;
  varying float vS; varying float vSide;
  void main(){
    if (vS > uProgress || vS < uStart) discard;
    float side = 1.0 - abs(vSide);
    float core = uHalo > 0.5 ? pow(side, 2.2) * 0.45 : smoothstep(0.0, 0.35, side);
    float head = exp(-pow((uProgress - vS) / 40.0, 2.0)) * 1.2;
    float dash = uDash > 0.0 ? 0.65 + 0.35 * step(0.5, fract((vS - uTime * 60.0) / uDash)) : 1.0;
    vec3 c = uColor * (dash + head) + vec3(1.0) * head * 0.6 * side;
    gl_FragColor = vec4(c, core * uOpacity);
  }`;

/** Ruban plat lumineux le long d'une polyligne (repère carte). */
export const Ribbon: React.FC<{
  pts: Vec2[]; width: number; color: string; progress: number; start?: number; opacity?: number; t?: number; dash?: number; halo?: boolean; y?: number;
}> = ({ pts, width, color, progress, start = -1, opacity = 1, t = 0, dash = 0, halo = false, y = 1.2 }) => {
  const geom = useMemo(() => {
    const P: number[] = [];
    const S: number[] = [];
    const SD: number[] = [];
    const idx: number[] = [];
    let acc = 0;
    pts.forEach((p, i) => {
      if (i > 0) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l;
      const ny = dx / l;
      const w = width / 2;
      P.push(p[0] + nx * w, y, -(p[1] + ny * w), p[0] - nx * w, y, -(p[1] - ny * w));
      S.push(acc, acc);
      SD.push(1, -1);
      if (i > 0) {
        const k = i * 2;
        idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1));
    g.setAttribute('aSide', new THREE.Float32BufferAttribute(SD, 1));
    g.setIndex(idx);
    return g;
  }, [pts, width, y]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uProgress: { value: 0 }, uStart: { value: -1 }, uOpacity: { value: 1 }, uTime: { value: 0 }, uDash: { value: 0 }, uHalo: { value: 0 } },
        vertexShader: ribbonVS,
        fragmentShader: ribbonFS,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [color],
  );
  mat.uniforms.uProgress.value = progress;
  mat.uniforms.uStart.value = start;
  mat.uniforms.uOpacity.value = opacity;
  mat.uniforms.uTime.value = t;
  mat.uniforms.uDash.value = dash;
  mat.uniforms.uHalo.value = halo ? 1 : 0;
  return <mesh geometry={geom} material={mat} renderOrder={5} frustumCulled={false} />;
};

/** Trajet complet : halo large + cœur lumineux. */
export const RouteLine: React.FC<{ pts: Vec2[]; progress: number; start?: number; color?: string; opacity?: number; t?: number; scale?: number }> = ({
  pts, progress, start, color = '#38bdf8', opacity = 1, t = 0, scale = 1,
}) => (
  <>
    <Ribbon pts={pts} width={44 * scale} color={color} progress={progress} start={start} opacity={0.55 * opacity} halo />
    <Ribbon pts={pts} width={9 * scale} color={color} progress={progress} start={start} opacity={opacity} t={t} dash={70} y={1.4} />
  </>
);

/** Anneau au sol (cercle de proximité). */
export const Ring: React.FC<{ at: Vec2; radius: number; width?: number; color?: string; opacity?: number; y?: number; fill?: number }> = ({
  at, radius, width = 6, color = '#7cc0ff', opacity = 1, y = 1, fill = 0,
}) => (
  <group position={[at[0], y, -at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
    <mesh renderOrder={4}>
      <ringGeometry args={[Math.max(0, radius - width / 2), radius + width / 2, 128]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </mesh>
    {fill > 0 && (
      <mesh renderOrder={3}>
        <circleGeometry args={[radius, 96]} />
        <meshBasicMaterial color={color} transparent opacity={fill * opacity} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </mesh>
    )}
  </group>
);

/** Halo (sprite) toujours face caméra. */
export const Glow: React.FC<{ at: [number, number, number]; size: number; color?: string; opacity?: number }> = ({ at, size, color = '#ffffff', opacity = 1 }) => (
  <sprite position={[at[0], at[2], -at[1]]} scale={[size, size, 1]} renderOrder={10}>
    <spriteMaterial map={glowTexture()} color={color} transparent opacity={opacity} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} fog={false} />
  </sprite>
);

/** Arc parabolique (impulsion de données) entre deux points, avec tête lumineuse. */
export const DataArc: React.FC<{ from: [number, number, number]; to: [number, number, number]; height: number; progress: number; color?: string; tail?: number; width?: number; opacity?: number }> = ({
  from, to, height, progress, color = '#7cc0ff', tail = 0.35, width = 5, opacity = 1,
}) => {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(from[0], from[2], -from[1]);
    const b = new THREE.Vector3(to[0], to[2], -to[1]);
    const m = a.clone().lerp(b, 0.5);
    m.y += height;
    return new THREE.QuadraticBezierCurve3(a, m, b);
  }, [from, to, height]);
  const p = Math.max(0, Math.min(1, progress));
  const t0 = Math.max(0, p - tail);
  const seg = useMemo(() => {
    if (p <= 0.001) return null;
    const pts = Array.from({ length: 40 }, (_, i) => curve.getPoint(t0 + ((p - t0) * i) / 39));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, width, 6, false);
  }, [curve, p, t0, width]);
  const head = curve.getPoint(p);
  return (
    <>
      {seg && (
        <mesh geometry={seg} renderOrder={8}>
          <meshBasicMaterial color={color} transparent opacity={0.85 * opacity} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
        </mesh>
      )}
      {p > 0 && p < 1 && (
        <sprite position={head} scale={[width * 18, width * 18, 1]} renderOrder={11}>
          <spriteMaterial map={glowTexture()} color={color} transparent opacity={opacity} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      )}
    </>
  );
};

/** Voiture de livreur stylisée (≈ 4,6 m), avec phares et halo au sol. */
export const CourierCar: React.FC<{ at: Vec2; heading: number; color?: string; scale?: number; glow?: number; opacity?: number }> = ({
  at, heading, color = '#22c55e', scale = 1, glow = 1, opacity = 1,
}) => (
  <group position={[at[0], 0, -at[1]]} rotation={[0, heading, 0]} scale={scale}>
    <mesh position={[0, 0.75, 0]}>
      <boxGeometry args={[4.6, 1.0, 2.0]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} />
    </mesh>
    <mesh position={[-0.3, 1.55, 0]}>
      <boxGeometry args={[2.4, 0.75, 1.8]} />
      <meshBasicMaterial color="#e2f7ea" transparent opacity={opacity} />
    </mesh>
    <sprite position={[2.5, 0.9, 0.6]} scale={[5, 5, 1]}>
      <spriteMaterial map={glowTexture()} color="#fff6dd" transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
    </sprite>
    <sprite position={[2.5, 0.9, -0.6]} scale={[5, 5, 1]}>
      <spriteMaterial map={glowTexture()} color="#fff6dd" transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
    </sprite>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]} renderOrder={4}>
      <circleGeometry args={[9, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0.35 * glow * opacity} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
    </mesh>
  </group>
);

/** Colonne lumineuse verticale (repère d'un lieu sur la carte). */
export const Beacon: React.FC<{ at: Vec2; height: number; color: string; opacity?: number; width?: number }> = ({ at, height, color, opacity = 1, width = 6 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 1 } },
        vertexShader: `varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vY; void main(){ gl_FragColor = vec4(uColor, (1.0-vY)*(1.0-vY)*uOpacity); }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color],
  );
  mat.uniforms.uOpacity.value = opacity;
  return (
    <mesh position={[at[0], height / 2, -at[1]]} material={mat} renderOrder={9}>
      <cylinderGeometry args={[width, width, height, 24, 1, true]} />
    </mesh>
  );
};
