/** Construction (une seule fois) des géométries Three.js de la ville. */
import * as THREE from 'three';
import { buildings, blocks, trees, XL, YL, CITY_HALF, RIVER, RIVER_WIDTH, inRiver, CLIENT_BUILDING, RESTAURANT_BUILDING } from './city';
import { THEME } from '../components/theme';

const E = CITY_HALF + 600; // bord du sol

function quad(arr: number[], x0: number, y0: number, x1: number, y1: number, h: number) {
  // rectangle horizontal (repère carte) -> deux triangles Three.js
  arr.push(x0, h, -y0, x1, h, -y0, x1, h, -y1, x0, h, -y0, x1, h, -y1, x0, h, -y1);
}
const geo = (pos: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
};

let cache: ReturnType<typeof build> | null = null;
export const getCityGeometry = () => (cache ??= build());

function build() {
  // --- Sol, îlots, parcs ---
  const ground = geo((() => { const a: number[] = []; quad(a, -E * 6, -E * 6, E * 6, E * 6, -0.2); return a; })());
  const blk: number[] = [];
  const park: number[] = [];
  blocks.forEach((b) => quad(b.kind === 'park' ? park : blk, b.x0 - 4, b.y0 - 4, b.x1 + 4, b.y1 + 4, 0.15));
  // --- Routes ---
  const road: number[] = [];
  const marks: number[] = [];
  XL.pos.forEach((x, i) => {
    const w = XL.width[i];
    quad(road, x - w / 2, -E, x + w / 2, E, 0.05);
    if (w > 20) for (let y = -E; y < E; y += 14) if (!inRiver(x, y, 0)) quad(marks, x - 0.25, y, x + 0.25, y + 6, 0.3);
  });
  YL.pos.forEach((y, j) => {
    const w = YL.width[j];
    quad(road, -E, y - w / 2, E, y + w / 2, 0.06);
    if (w > 20) for (let x = -E; x < E; x += 14) if (!inRiver(x, y, 0)) quad(marks, x, y - 0.25, x + 6, y + 0.25, 0.3);
  });
  // --- Rivière ---
  const river: number[] = [];
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i];
    const [bx, by] = RIVER[i + 1];
    const h = RIVER_WIDTH / 2;
    river.push(ax, 0.1, -(ay - h), bx, 0.1, -(by - h), bx, 0.1, -(by + h), ax, 0.1, -(ay - h), bx, 0.1, -(by + h), ax, 0.1, -(ay + h));
  }
  // --- Lampadaires (points lumineux) ---
  const lamps: number[] = [];
  XL.pos.forEach((x, i) => {
    const w = XL.width[i] / 2 + 1.5;
    for (let y = -CITY_HALF; y < CITY_HALF; y += XL.width[i] > 20 ? 32 : 45) {
      if (inRiver(x, y, 5) && XL.width[i] < 20) continue;
      lamps.push(x - w, 6, -y, x + w, 6, -(y + 16));
    }
  });
  YL.pos.forEach((y, j) => {
    const w = YL.width[j] / 2 + 1.5;
    for (let x = -CITY_HALF; x < CITY_HALF; x += YL.width[j] > 20 ? 32 : 45) {
      if (inRiver(x, y, 5) && YL.width[j] < 20) continue;
      lamps.push(x, 6, -(y - w), x + 16, 6, -(y + w));
    }
  });

  // --- Bâtiments : géométrie fusionnée avec attributs personnalisés ---
  const n = buildings.length;
  const P = new Float32Array(n * 20 * 3);
  const N = new Float32Array(n * 20 * 3);
  const UV = new Float32Array(n * 20 * 2);
  const S = new Float32Array(n * 20 * 3); // seed, tone, hauteur
  const HL = new Float32Array(n * 20);
  const idx: number[] = [];
  buildings.forEach((b, k) => {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.d / 2, y1 = b.y + b.d / 2;
    // 5 faces : sud, est, nord, ouest, toit
    const faces: [number[][], number[]][] = [
      [[[x0, 0, y0], [x1, 0, y0], [x1, b.h, y0], [x0, b.h, y0]], [0, 0, 1]],
      [[[x1, 0, y0], [x1, 0, y1], [x1, b.h, y1], [x1, b.h, y0]], [1, 0, 0]],
      [[[x1, 0, y1], [x0, 0, y1], [x0, b.h, y1], [x1, b.h, y1]], [0, 0, -1]],
      [[[x0, 0, y1], [x0, 0, y0], [x0, b.h, y0], [x0, b.h, y1]], [-1, 0, 0]],
      [[[x0, b.h, y0], [x1, b.h, y0], [x1, b.h, y1], [x0, b.h, y1]], [0, 1, 0]],
    ];
    faces.forEach(([vs, nrm], f) => {
      const base = k * 20 + f * 4;
      const width = f === 4 ? 0 : f % 2 === 0 ? b.w : b.d;
      vs.forEach(([x, h, y], v) => {
        const o = (base + v) * 3;
        P[o] = x; P[o + 1] = h; P[o + 2] = -y;
        N[o] = nrm[0]; N[o + 1] = nrm[1]; N[o + 2] = nrm[2];
        UV[(base + v) * 2] = v === 1 || v === 2 ? width : 0;
        UV[(base + v) * 2 + 1] = f === 4 ? -1 : h;
        S[o] = b.seed; S[o + 1] = b.tone; S[o + 2] = b.h;
        HL[base + v] = k === RESTAURANT_BUILDING ? 1 : k === CLIENT_BUILDING ? 2 : 0;
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
  });
  const bgeo = new THREE.BufferGeometry();
  bgeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  bgeo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  bgeo.setAttribute('aUV', new THREE.BufferAttribute(UV, 2));
  bgeo.setAttribute('aS', new THREE.BufferAttribute(S, 3));
  bgeo.setAttribute('aHL', new THREE.BufferAttribute(HL, 1));
  bgeo.setIndex(idx);

  return {
    ground, blocks: geo(blk), parks: geo(park), roads: geo(road), marks: geo(marks), river: geo(river),
    lamps: geo(lamps), buildings: bgeo, trees,
  };
}

export const buildingMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      uDim: { value: 0 },
      uFog: { value: new THREE.Color(THEME.fog) },
      uFogNear: { value: 1500 },
      uFogFar: { value: 7000 },
      uHL1: { value: 0 },
      uHL2: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aUV; attribute vec3 aS; attribute float aHL;
      varying vec2 vUV; varying vec3 vS; varying vec3 vN; varying float vHL; varying float vDist; varying float vY;
      void main(){
        vUV = aUV; vS = aS; vN = normal; vHL = aHL; vY = position.y;
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDim; uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar; uniform float uHL1; uniform float uHL2; uniform float uTime;
      varying vec2 vUV; varying vec3 vS; varying vec3 vN; varying float vHL; varying float vDist; varying float vY;
      float h1(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      void main(){
        vec3 n = normalize(vN);
        float seed = vS.x, tone = vS.y, H = vS.z;
        vec3 wall = mix(vec3(0.06,0.085,0.14), vec3(0.12,0.15,0.22), tone*tone);
        float light = 0.62 + 0.38*max(dot(n, normalize(vec3(-0.45,0.75,0.5))),0.0);
        vec3 col;
        if (n.y > 0.5) {
          col = mix(vec3(0.065,0.08,0.11), vec3(0.11,0.13,0.17), tone);
        } else {
          float grad = 0.55 + 0.6*pow(clamp(vY / max(H,1.0), 0.0, 1.0), 0.8);
          col = wall * light * grad;
          // Fenêtres procédurales
          vec2 cell = vec2(3.3, 3.6);
          vec2 g = vUV / cell;
          vec2 f = fract(g);
          vec2 id = floor(g);
          float win = step(0.2,f.x)*step(f.x,0.8)*step(0.28,f.y)*step(f.y,0.82);
          float r = h1(vec3(id, seed*91.0 + dot(n, vec3(3.0,5.0,7.0))));
          float lit = step(0.7 - tone*0.12, r);
          vec3 wc = mix(vec3(1.0,0.80,0.55), vec3(0.78,0.88,1.0), step(0.72, h1(vec3(id.yx, seed*13.0))));
          float inten = 0.65 + 0.5*h1(vec3(id*1.7, seed));
          vec3 glass = col*0.45 + vec3(0.04,0.07,0.12)*(0.6+0.4*f.y);
          vec3 detail = mix(col, glass, win) + win*lit*wc*inten*0.95;
          // rez-de-chaussée commerçant
          if (vY < 4.2) detail = mix(detail, vec3(0.9,0.72,0.45)*0.55, step(0.55, h1(vec3(floor(vUV.x/6.0), seed, 1.0))) * step(0.6,vY));
          // atténuation à distance (anti-scintillement)
          float fw = max(fwidth(vUV.x), fwidth(vUV.y));
          // niveau intermédiaire : grappes de fenêtres éclairées (reste lisible de loin)
          vec2 g2 = vUV / vec2(9.9, 10.8);
          vec2 f2 = fract(g2); vec2 id2 = floor(g2);
          float w2 = step(0.12,f2.x)*step(f2.x,0.88)*step(0.2,f2.y)*step(f2.y,0.8);
          float r2 = h1(vec3(id2, seed*57.0 + dot(n, vec3(3.0,5.0,7.0))));
          float lit2 = step(0.62, r2);
          vec3 wc2 = mix(vec3(1.0,0.80,0.55), vec3(0.78,0.88,1.0), step(0.75, h1(vec3(id2.yx, seed*7.0))));
          vec3 mid = col*0.8 + w2*lit2*wc2*(0.35 + 0.3*h1(vec3(id2*3.1, seed)));
          vec3 avg = col*0.75 + vec3(1.0,0.82,0.58)*0.05*(0.7+0.6*h1(vec3(seed,tone,3.0)));
          col = mix(detail, mid, smoothstep(0.22, 0.6, fw));
          col = mix(col, avg, smoothstep(1.2, 2.6, fw));
        }
        // mise en évidence (restaurant = vert, client = bleu)
        vec3 hl = vHL > 1.5 ? vec3(0.35,0.62,1.0) : vec3(0.02,0.76,0.40);
        float hs = vHL > 1.5 ? uHL2 : (vHL > 0.5 ? uHL1 : 0.0);
        float edge = n.y > 0.5 ? 0.85 : 0.35 + 0.65*clamp(vY/max(H,1.0),0.0,1.0);
        col = mix(col, hl*edge + col*0.3, hs*0.85);
        col *= 1.0 - 0.68*uDim*(1.0 - hs);
        float fog = smoothstep(uFogNear, uFogFar, vDist);
        gl_FragColor = vec4(mix(col, uFog, fog), 1.0);
      }`,
    extensions: { derivatives: true } as never,
  });
