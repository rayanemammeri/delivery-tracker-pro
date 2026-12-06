/** Cellules H3 réelles (bibliothèque h3-js d'Uber) projetées sur la ville. */
import { polygonToCells, cellToBoundary, cellToLatLng, latLngToCell, gridDisk } from 'h3-js';
import { fromLatLng, toLatLng, Vec2, RESTAURANT, COURIERS, CLIENT } from './city';

export type Hex = { id: string; center: Vec2; ring: Vec2[] };

const toHex = (id: string): Hex => ({
  id,
  center: fromLatLng(cellToLatLng(id) as Vec2),
  ring: cellToBoundary(id).map((ll) => fromLatLng(ll as Vec2)),
});

function cellsAround(center: Vec2, halfSize: number, res: number): Hex[] {
  const corners: Vec2[] = [
    [center[0] - halfSize, center[1] - halfSize],
    [center[0] + halfSize, center[1] - halfSize],
    [center[0] + halfSize, center[1] + halfSize],
    [center[0] - halfSize, center[1] + halfSize],
  ];
  return polygonToCells([corners.map(toLatLng)], res).map(toHex);
}

const cache: Record<string, Hex[]> = {};
/** Résolution 7 (≈ 5 km²), 8 (≈ 0,7 km²), 9 (≈ 0,1 km²). */
export const hexLayer = (res: 7 | 8 | 9) =>
  (cache[res] ??= cellsAround(res === 9 ? RESTAURANT : [0, 0], res === 7 ? 6500 : res === 8 ? 4200 : 2300, res));

export const cellOf = (p: Vec2, res: number) => latLngToCell(toLatLng(p)[0], toLatLng(p)[1], res);
export const hexOf = (p: Vec2, res: number) => toHex(cellOf(p, res));
export const diskOf = (p: Vec2, res: number, k: number) => gridDisk(cellOf(p, res), k).map(toHex);

export const KEY_CELLS = {
  restaurant: cellOf(RESTAURANT, 9),
  client: cellOf(CLIENT, 9),
  A: cellOf(COURIERS.A, 9),
  B: cellOf(COURIERS.B, 9),
  C: cellOf(COURIERS.C, 9),
};
