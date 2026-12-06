import { Easing, interpolate } from 'remotion';

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeIn = Easing.bezier(0.5, 0, 0.75, 0);
export const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** Progression 0→1 entre deux images, avec easing. */
export const prog = (frame: number, start: number, dur: number, ease: (t: number) => number = easeInOut) =>
  interpolate(frame, [start, start + Math.max(1, dur)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });

/** Apparition / disparition douce (0→1→0). */
export const inOut = (frame: number, start: number, end: number, fade = 12) =>
  Math.min(prog(frame, start, fade, easeOut), 1 - prog(frame, end - fade, fade, easeIn));

export type Key<T> = { f: number; v: T; ease?: (t: number) => number };

/** Interpolation de clés numériques (tableaux) avec easing par segment. */
export function keyframes(frame: number, keys: Key<number[]>[]): number[] {
  if (frame <= keys[0].f) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (frame <= b.f) {
      const t = (b.ease ?? easeInOut)((frame - a.f) / (b.f - a.f));
      return a.v.map((x, k) => x + (b.v[k] - x) * t);
    }
  }
  return keys[keys.length - 1].v;
}

/** Ressort amorti simple pour des apparitions « pop ». */
export const pop = (frame: number, start: number, dur = 18) => {
  const t = clamp01((frame - start) / dur);
  if (t <= 0) return 0;
  return 1 - Math.exp(-6 * t) * Math.cos(t * 9);
};
