/**
 * Ville procédurale déterministe.
 * Repère « carte » : x = est, y = nord, en mètres. Origine = centre-ville.
 * Repère Three.js : (x, hauteur, -y).
 */
import { rng } from '../animations/random';

export type Vec2 = [number, number];
export type Building = { x: number; y: number; w: number; d: number; h: number; seed: number; tone: number };
export type Block = { x0: number; y0: number; x1: number; y1: number; kind: 'built' | 'park' | 'plaza' };
export type Car = { axis: 'x' | 'y'; line: number; lane: number; offset: number; speed: number; dir: 1 | -1 };

export const CITY_HALF = 3200; // la ville couvre 6,4 km × 6,4 km
export const ORIGIN_LATLNG: Vec2 = [48.8566, 2.3522]; // repère géographique servant au calcul des cellules H3

const r = rng(20251206);

function makeLines(): { pos: number[]; width: number[] } {
  const pos: number[] = [];
  const width: number[] = [];
  let p = -CITY_HALF;
  let i = 0;
  while (p <= CITY_HALF) {
    pos.push(Math.round(p));
    width.push(i % 4 === 0 ? 26 : 14); // une avenue toutes les 4 rues
    p += [130, 150, 170, 190, 210][Math.floor(r() * 5)];
    i++;
  }
  return { pos, width };
}

export const XL = makeLines(); // rues nord-sud (x constant)
export const YL = makeLines(); // rues est-ouest (y constant)

// Rivière : courbe sinueuse au nord-est
export const RIVER: Vec2[] = Array.from({ length: 80 }, (_, i) => {
  const t = i / 79;
  const x = -CITY_HALF - 400 + t * (2 * CITY_HALF + 800);
  const y = 1650 + 380 * Math.sin(t * 5.2 + 0.6) + 160 * Math.sin(t * 13.1);
  return [x, y];
});
export const RIVER_WIDTH = 150;

function riverYAt(x: number) {
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i];
    const [bx, by] = RIVER[i + 1];
    if (x >= ax && x <= bx) return ay + ((x - ax) / (bx - ax)) * (by - ay);
  }
  return 99999;
}
export const inRiver = (x: number, y: number, pad = 0) => Math.abs(y - riverYAt(x)) < RIVER_WIDTH / 2 + pad;

export const blocks: Block[] = [];
export const buildings: Building[] = [];
export const trees: Vec2[] = [];

for (let i = 0; i < XL.pos.length - 1; i++) {
  for (let j = 0; j < YL.pos.length - 1; j++) {
    const x0 = XL.pos[i] + XL.width[i] / 2 + 5;
    const x1 = XL.pos[i + 1] - XL.width[i + 1] / 2 - 5;
    const y0 = YL.pos[j] + YL.width[j] / 2 + 5;
    const y1 = YL.pos[j + 1] - YL.width[j + 1] / 2 - 5;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    if (inRiver(cx, cy, 90)) continue;
    const roll = r();
    const kind: Block['kind'] = roll < 0.07 ? 'park' : roll < 0.1 ? 'plaza' : 'built';
    blocks.push({ x0, y0, x1, y1, kind });
    if (kind === 'park') {
      const n = Math.floor(((x1 - x0) * (y1 - y0)) / 900);
      for (let k = 0; k < n; k++) trees.push([x0 + 8 + r() * (x1 - x0 - 16), y0 + 8 + r() * (y1 - y0 - 16)]);
      continue;
    }
    if (kind === 'plaza') continue;
    // Hauteur selon la distance au centre (quartier d'affaires au centre)
    const dc = Math.hypot(cx - 250, cy + 150);
    const downtown = Math.exp(-((dc / 900) ** 2));
    const nx = Math.max(1, Math.round((x1 - x0) / (45 + r() * 30)));
    const ny = Math.max(1, Math.round((y1 - y0) / (45 + r() * 30)));
    const lw = (x1 - x0) / nx;
    const ld = (y1 - y0) / ny;
    for (let a = 0; a < nx; a++) {
      for (let b = 0; b < ny; b++) {
        // Les îlots profonds gardent une cour intérieure
        const inner = a > 0 && a < nx - 1 && b > 0 && b < ny - 1;
        if (inner && r() < 0.7) continue;
        const gap = 2.5 + r() * 3;
        const w = lw - gap * 2;
        const d = ld - gap * 2;
        if (w < 8 || d < 8) continue;
        let h = 9 + r() * 18 + downtown * (30 + r() * 150);
        if (r() < 0.02 + downtown * 0.12) h *= 1.6;
        buildings.push({ x: x0 + lw * (a + 0.5), y: y0 + ld * (b + 0.5), w, d, h, seed: r(), tone: r() });
      }
    }
  }
}

// ---------- Graphe routier ----------
export type Node = { i: number; j: number };
export const nodePos = (n: Node): Vec2 => [XL.pos[n.i], YL.pos[n.j]];

function crossesRiver(a: Vec2, b: Vec2) {
  // Seules les avenues traversent la rivière (ponts)
  return inRiver((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 10);
}

export function nearestNode(p: Vec2): Node {
  let best: Node = { i: 0, j: 0 };
  let bd = Infinity;
  XL.pos.forEach((x, i) =>
    YL.pos.forEach((y, j) => {
      const d = Math.hypot(x - p[0], y - p[1]);
      if (d < bd) {
        bd = d;
        best = { i, j };
      }
    }),
  );
  return best;
}

/** Plus court chemin (Dijkstra) avec pénalité de virage et avenues plus rapides. */
export function route(from: Node, to: Node): Vec2[] {
  const key = (i: number, j: number, dir: number) => `${i},${j},${dir}`;
  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const open: [number, number, number, number][] = [[0, from.i, from.j, -1]];
  dist.set(key(from.i, from.j, -1), 0);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  let endKey = '';
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [c, i, j, d] = open.shift()!;
    if (i === to.i && j === to.j) {
      endKey = key(i, j, d);
      break;
    }
    if (c > (dist.get(key(i, j, d)) ?? Infinity)) continue;
    dirs.forEach(([di, dj], nd) => {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= XL.pos.length || nj >= YL.pos.length) return;
      const a = nodePos({ i, j });
      const b = nodePos({ i: ni, j: nj });
      const isAvenue = di !== 0 ? YL.width[j] > 20 : XL.width[i] > 20;
      if (crossesRiver(a, b) && !isAvenue) return;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const cost = c + len * (isAvenue ? 0.75 : 1) + (d !== -1 && d !== nd ? 60 : 0);
      const k = key(ni, nj, nd);
      if (cost < (dist.get(k) ?? Infinity)) {
        dist.set(k, cost);
        prev.set(k, key(i, j, d));
        open.push([cost, ni, nj, nd]);
      }
    });
  }
  const pts: Vec2[] = [];
  let k: string | undefined = endKey;
  while (k) {
    const [i, j] = k.split(',').map(Number);
    pts.unshift(nodePos({ i, j }));
    k = prev.get(k);
  }
  // supprime les points alignés
  return pts.filter((p, idx) => {
    if (idx === 0 || idx === pts.length - 1) return true;
    const a = pts[idx - 1];
    const b = pts[idx + 1];
    return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1]));
  });
}

// ---------- Trafic ambiant ----------
export const traffic: Car[] = Array.from({ length: 520 }, () => {
  const axis: 'x' | 'y' = r() < 0.5 ? 'x' : 'y';
  const lines = axis === 'x' ? XL : YL;
  // davantage de voitures sur les avenues
  let line = Math.floor(r() * lines.pos.length);
  if (r() < 0.55) line = Math.floor(r() * Math.ceil(lines.pos.length / 4)) * 4;
  line = Math.min(line, lines.pos.length - 1);
  const dir: 1 | -1 = r() < 0.5 ? 1 : -1;
  return { axis, line, lane: dir * (lines.width[line] > 20 ? 6 : 3.2), offset: r() * CITY_HALF * 2, speed: 9 + r() * 7, dir };
});

export function carPosition(c: Car, t: number): { p: Vec2; heading: number } {
  const L = CITY_HALF * 2;
  const s = (((c.offset + c.dir * c.speed * t) % L) + L) % L - CITY_HALF;
  if (c.axis === 'x') return { p: [XL.pos[c.line] + c.lane, s], heading: c.dir > 0 ? 0 : Math.PI };
  return { p: [s, YL.pos[c.line] - c.lane], heading: c.dir > 0 ? Math.PI / 2 : -Math.PI / 2 };
}

// ---------- Points d'intérêt de l'histoire ----------
function nodeNear(p: Vec2) {
  return nearestNode(p);
}
function nodeAtDistance(center: Vec2, dist: number, angleDeg: number): Node {
  const a = (angleDeg * Math.PI) / 180;
  return nearestNode([center[0] + Math.cos(a) * dist, center[1] + Math.sin(a) * dist]);
}

export const RESTAURANT_NODE = nodeNear([-180, 120]);
export const RESTAURANT: Vec2 = nodePos(RESTAURANT_NODE);
export const CLIENT_NODE = nodeNear([1250, -1150]);
export const CLIENT: Vec2 = nodePos(CLIENT_NODE);
export const COURIER_NODES = {
  A: nodeAtDistance(RESTAURANT, 500, 150),
  B: nodeAtDistance(RESTAURANT, 800, 35),
  C: nodeAtDistance(RESTAURANT, 1500, 250),
};
export const COURIERS = {
  A: nodePos(COURIER_NODES.A),
  B: nodePos(COURIER_NODES.B),
  C: nodePos(COURIER_NODES.C),
};
export const ROUTE_TO_RESTAURANT = route(COURIER_NODES.B, RESTAURANT_NODE);
export const ROUTE_TO_CLIENT = route(RESTAURANT_NODE, CLIENT_NODE);

/** Bâtiment le plus proche d'un point (pour mettre en valeur restaurant et immeuble du client). */
export function nearestBuilding(p: Vec2, minH = 0, maxH = 1e9): number {
  let best = 0;
  let bd = Infinity;
  buildings.forEach((b, i) => {
    if (b.h < minH || b.h > maxH) return;
    const d = Math.hypot(b.x - p[0], b.y - p[1]);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}
export const CLIENT_BUILDING = nearestBuilding([CLIENT[0] + 30, CLIENT[1] + 30], 18, 45);
export const RESTAURANT_BUILDING = nearestBuilding([RESTAURANT[0] + 25, RESTAURANT[1] - 25], 8, 30);

// ---------- Géométrie de parcours ----------
export function polylineLength(pts: Vec2[]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}

/** Arrondit les angles d'une polyligne (virages réalistes). */
export function roundCorners(pts: Vec2[], radius = 18, seg = 8): Vec2[] {
  if (pts.length < 3) return pts;
  const out: Vec2[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay);
    const l2 = Math.hypot(cx - bx, cy - by);
    const rr = Math.min(radius, l1 / 2, l2 / 2);
    const p1: Vec2 = [bx + ((ax - bx) / l1) * rr, by + ((ay - by) / l1) * rr];
    const p2: Vec2 = [bx + ((cx - bx) / l2) * rr, by + ((cy - by) / l2) * rr];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      const u = 1 - t;
      out.push([u * u * p1[0] + 2 * u * t * bx + t * t * p2[0], u * u * p1[1] + 2 * u * t * by + t * t * p2[1]]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Position et cap à une distance s le long d'une polyligne. */
export function pointAt(pts: Vec2[], s: number): { p: Vec2; heading: number } {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const l = Math.hypot(bx - ax, by - ay);
    if (acc + l >= s || i === pts.length - 1) {
      const t = l === 0 ? 0 : Math.min(1, Math.max(0, (s - acc) / l));
      return { p: [ax + (bx - ax) * t, ay + (by - ay) * t], heading: Math.atan2(by - ay, bx - ax) };
    }
    acc += l;
  }
  return { p: pts[0], heading: 0 };
}

/** Décale une polyligne sur la voie de droite. */
export function offsetRight(pts: Vec2[], off: number): Vec2[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [p[0] + (dy / l) * off, p[1] - (dx / l) * off];
  });
}

// ---------- Conversion géographique (pour H3) ----------
const M_PER_DEG_LAT = 110574;
const M_PER_DEG_LNG = 111320 * Math.cos((ORIGIN_LATLNG[0] * Math.PI) / 180);
export const toLatLng = (p: Vec2): Vec2 => [ORIGIN_LATLNG[0] + p[1] / M_PER_DEG_LAT, ORIGIN_LATLNG[1] + p[0] / M_PER_DEG_LNG];
export const fromLatLng = (ll: Vec2): Vec2 => [(ll[1] - ORIGIN_LATLNG[1]) * M_PER_DEG_LNG, (ll[0] - ORIGIN_LATLNG[0]) * M_PER_DEG_LAT];
