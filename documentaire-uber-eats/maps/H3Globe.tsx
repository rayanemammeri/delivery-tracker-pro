/** Globe terrestre découpé en cellules H3 (résolutions 1 et 2), continents issus de Natural Earth (world-atlas). */
import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { getRes0Cells, cellToChildren, cellToBoundary, cellToLatLng } from 'h3-js';
import { feature } from 'topojson-client';
import landTopo from 'world-atlas/land-110m.json';
import { W, H } from '../components/theme';
import { glowTexture } from '../components/three/glow';
import { hash } from '../animations/random';

const R = 1000;
const toV = (lat: number, lng: number, r = R) => {
  const la = (lat * Math.PI) / 180;
  const lo = (lng * Math.PI) / 180;
  return new THREE.Vector3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo));
};

let landCtx: CanvasRenderingContext2D | null = null;
function landMask() {
  if (landCtx) return landCtx;
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 2048, 1024);
  g.fillStyle = '#fff';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const land = feature(landTopo as any, (landTopo as any).objects.land) as any;
  const polys: number[][][][] = land.features
    ? land.features.flatMap((f: any) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates))
    : land.geometry.type === 'Polygon' ? [land.geometry.coordinates] : land.geometry.coordinates;
  polys.forEach((poly) => {
    g.beginPath();
    poly.forEach((ringPts) => {
      ringPts.forEach(([lng, lat], i) => {
        const x = ((lng + 180) / 360) * 2048;
        const y = ((90 - lat) / 180) * 1024;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.closePath();
    });
    g.fill('evenodd');
  });
  landCtx = g;
  return g;
}
const isLand = (lat: number, lng: number) => {
  const g = landMask();
  const x = Math.floor(((lng + 180) / 360) * 2048) % 2048;
  const y = Math.min(1023, Math.floor(((90 - lat) / 180) * 1024));
  return g.getImageData(x, y, 1, 1).data[0] > 128;
};

function buildGlobe() {
  const res1 = getRes0Cells().flatMap((c) => cellToChildren(c, 1));
  const res2 = res1.flatMap((c) => cellToChildren(c, 2));
  // contours res 1
  const L: number[] = [];
  res1.forEach((id) => {
    const b = cellToBoundary(id);
    b.forEach((p, i) => {
      const q = b[(i + 1) % b.length];
      const a = toV(p[0], p[1], R * 1.004);
      const c = toV(q[0], q[1], R * 1.004);
      L.push(a.x, a.y, a.z, c.x, c.y, c.z);
    });
  });
  // cellules res 2 sur terre (légèrement réduites), couleur selon latitude
  const F: number[] = [];
  const C: number[] = [];
  const D: number[] = [];
  res2.forEach((id) => {
    const [lat, lng] = cellToLatLng(id);
    if (!isLand(lat, lng)) return;
    const center = toV(lat, lng, R * 1.006);
    const b = cellToBoundary(id).map(([la, lo]) => toV(la, lo, R * 1.006).lerp(center, 0.16));
    const col = new THREE.Color().setHSL(0.58 - Math.abs(lat) / 900, 0.75, 0.42 + ((Math.abs(Math.sin(lat * 7 + lng * 3)) * 0.12)));
    const delay = hash(lat * 13.7 + lng * 3.1);
    for (let i = 0; i < b.length; i++) {
      const p = b[i];
      const q = b[(i + 1) % b.length];
      F.push(center.x, center.y, center.z, p.x, p.y, p.z, q.x, q.y, q.z);
      for (let k = 0; k < 3; k++) {
        C.push(col.r, col.g, col.b);
        D.push(delay);
      }
    }
  });
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
  const fills = new THREE.BufferGeometry();
  fills.setAttribute('position', new THREE.Float32BufferAttribute(F, 3));
  fills.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  fills.setAttribute('aDelay', new THREE.Float32BufferAttribute(D, 1));
  return { lines, fills, n1: res1.length, n2: res2.length };
}
let globeCache: ReturnType<typeof buildGlobe> | null = null;

const Rig: React.FC<{ dist: number }> = ({ dist }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(0, 0, dist);
    cam.lookAt(0, 0, 0);
    cam.fov = 35;
    cam.aspect = W / H;
    cam.near = 1;
    cam.far = 20000;
    cam.updateProjectionMatrix();
  }, [camera, dist]);
  return null;
};

/**
 * @param lat,lng  point du globe face caméra
 * @param dist     distance caméra
 * @param reveal   0..1 apparition des cellules de terre
 * @param lines    opacité des contours de la résolution 1
 */
export const H3Globe: React.FC<{ lat: number; lng: number; dist: number; reveal: number; lines: number; opacity?: number; highlight?: number }> = ({
  lat, lng, dist, reveal, lines, opacity = 1, highlight = 0,
}) => {
  const g = (globeCache ??= buildGlobe());
  const fillMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uReveal: { value: 0 }, uOpacity: { value: 1 } },
        vertexShader: `attribute float aDelay; varying vec3 vC; varying float vD; varying vec3 vN;
          void main(){ vC = color; vD = aDelay; vN = normalize(normalMatrix * normalize(position)); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform float uReveal; uniform float uOpacity; varying vec3 vC; varying float vD; varying vec3 vN;
          void main(){ float a = clamp((uReveal*1.6 - vD*0.6)*3.0, 0.0, 1.0); float l = 0.45 + 0.75*max(vN.z,0.0); gl_FragColor = vec4(vC*l, a*uOpacity); }`,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  fillMat.uniforms.uReveal.value = reveal;
  fillMat.uniforms.uOpacity.value = opacity;
  const rotY = ((-90 - lng) * Math.PI) / 180;
  const rotX = (lat * Math.PI) / 180;
  const fr = toV(48.8566, 2.3522, R * 1.01);
  return (
    <ThreeCanvas width={W} height={H} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}>
      <Rig dist={dist} />
      <group rotation={[rotX, 0, 0]}>
        <group rotation={[0, rotY, 0]}>
          <mesh>
            <sphereGeometry args={[R, 96, 64]} />
            <meshBasicMaterial color="#081426" transparent opacity={opacity} />
          </mesh>
          <mesh geometry={g.fills} material={fillMat} />
          <lineSegments geometry={g.lines}>
            <lineBasicMaterial color="#7cc0ff" transparent opacity={lines * opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
          </lineSegments>
          {highlight > 0 && (
            <sprite position={fr} scale={[160 * highlight, 160 * highlight, 1]}>
              <spriteMaterial map={glowTexture()} color="#3ee07f" transparent opacity={highlight * opacity} blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
          )}
        </group>
      </group>
      {/* atmosphère */}
      <sprite position={[0, 0, -10]} scale={[2600, 2600, 1]} renderOrder={-1}>
        <spriteMaterial map={glowTexture()} color="#2f6fd6" transparent opacity={0.8 * opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </ThreeCanvas>
  );
};
