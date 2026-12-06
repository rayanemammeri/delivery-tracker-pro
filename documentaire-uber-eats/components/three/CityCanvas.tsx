import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { AbsoluteFill } from 'remotion';
import { applyCam, Cam } from './camera';
import { buildingMaterial, getCityGeometry } from '../../maps/cityGeometry';
import { traffic, carPosition } from '../../maps/city';
import { THEME, W, H } from '../theme';
import { glowTexture } from './glow';

const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    applyCam(camera as THREE.PerspectiveCamera, cam);
  }, [camera, cam]);
  return null;
};

const dummy = new THREE.Object3D();

/** Trafic ambiant : carrosseries + phares (blancs) et feux arrière (rouges). */
const Traffic: React.FC<{ t: number; dim: number }> = ({ t, dim }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 1.5, 1.9), new THREE.MeshBasicMaterial({ color: '#ffffff' }), traffic.length);
    const palette = ['#cbd5e1', '#94a3b8', '#475569', '#1e293b', '#e2e8f0', '#3b82f6', '#9f1239', '#f8fafc'];
    traffic.forEach((_, i) => m.setColorAt(i, new THREE.Color(palette[i % palette.length]).multiplyScalar(0.55)));
    m.frustumCulled = false;
    return m;
  }, []);
  const lights = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(traffic.length * 2 * 3), 3));
    const col = new Float32Array(traffic.length * 2 * 3);
    traffic.forEach((_, i) => {
      col.set([1, 0.95, 0.85], i * 6);
      col.set([1, 0.15, 0.12], i * 6 + 3);
    });
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, []);
  const pos = lights.getAttribute('position') as THREE.BufferAttribute;
  traffic.forEach((c, i) => {
    const { p, heading } = carPosition(c, t);
    dummy.position.set(p[0], 0.9, -p[1]);
    dummy.rotation.set(0, heading, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    const hx = Math.cos(heading) * 2.4;
    const hy = Math.sin(heading) * 2.4;
    pos.setXYZ(i * 2, p[0] + hx, 1.0, -(p[1] + hy));
    pos.setXYZ(i * 2 + 1, p[0] - hx, 1.0, -(p[1] - hy));
  });
  mesh.instanceMatrix.needsUpdate = true;
  pos.needsUpdate = true;
  return (
    <>
      <primitive object={mesh} />
      <points geometry={lights} frustumCulled={false}>
        <pointsMaterial vertexColors size={9} map={glowTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={1 - dim * 0.6} />
      </points>
    </>
  );
};

const Trees: React.FC = () => {
  const mesh = useMemo(() => {
    const { trees } = getCityGeometry();
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(4, 0), new THREE.MeshBasicMaterial({ color: '#1d4a36' }), trees.length);
    trees.forEach(([x, y], i) => {
      const s = 0.8 + ((i * 7919) % 100) / 160;
      dummy.position.set(x, 4 * s, -y);
      dummy.scale.set(s, s * 1.2, s);
      dummy.rotation.set(0, i, 0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, new THREE.Color().setHSL(0.40 + (i % 7) * 0.008, 0.35, 0.13 + (i % 5) * 0.015));
    });
    return m;
  }, []);
  return <primitive object={mesh} />;
};

export type CityProps = {
  cam: Cam;
  t: number; // temps en secondes (trafic)
  dim?: number; // 0..1 assombrit la ville (mode « données »)
  highlightRestaurant?: number;
  highlightClient?: number;
  children?: React.ReactNode;
  overlay?: React.ReactNode;
  lampsOpacity?: number;
};

export const CityCanvas: React.FC<CityProps> = ({ cam, t, dim = 0, highlightRestaurant = 0, highlightClient = 0, children, overlay, lampsOpacity = 1 }) => {
  const g = getCityGeometry();
  const bmat = useMemo(() => buildingMaterial(), []);
  bmat.uniforms.uDim.value = dim;
  bmat.uniforms.uHL1.value = highlightRestaurant;
  bmat.uniforms.uHL2.value = highlightClient;
  bmat.uniforms.uFogFar.value = Math.max(5000, cam.dist * 3.2);
  bmat.uniforms.uFogNear.value = Math.max(900, cam.dist * 0.9);
  const k = 1 - dim * 0.55;
  const fog = useMemo(() => new THREE.Fog(THEME.fog, 1000, 7000), []);
  fog.near = Math.max(900, cam.dist * 0.9);
  fog.far = Math.max(5000, cam.dist * 3.2);
  const col = (c: string) => new THREE.Color(c).multiplyScalar(k);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #050912 0%, #0b1526 45%, #13233b 100%)` }}>
      <ThreeCanvas width={W} height={H} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 1, far: 30000 }}>
        <CameraRig cam={cam} />
        <primitive attach="fog" object={fog} />
        <mesh geometry={g.ground}><meshBasicMaterial color={col(THEME.ground)} /></mesh>
        <mesh geometry={g.blocks}><meshBasicMaterial color={col(THEME.block)} /></mesh>
        <mesh geometry={g.parks}><meshBasicMaterial color={col(THEME.park)} /></mesh>
        <mesh geometry={g.river}><meshBasicMaterial color={col(THEME.river)} /></mesh>
        <mesh geometry={g.roads}><meshBasicMaterial color={col(THEME.road)} /></mesh>
        <mesh geometry={g.marks}><meshBasicMaterial color={col('#3a4558')} /></mesh>
        <mesh geometry={g.buildings} material={bmat} />
        <Trees />
        <points geometry={g.lamps}>
          <pointsMaterial color="#ffc98a" size={16} map={glowTexture()} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.55 * lampsOpacity * (1 - dim * 0.7)} />
        </points>
        <Traffic t={t} dim={dim} />
        {children}
      </ThreeCanvas>
      {overlay}
    </AbsoluteFill>
  );
};
