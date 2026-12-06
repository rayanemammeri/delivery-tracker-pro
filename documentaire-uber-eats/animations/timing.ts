import timeline from '../timeline/timeline.json';

export type Sentence = { text: string; start: number; end: number; words: { w: string; s: number; e: number }[] };
export type SceneT = { id: string; title: string; start: number; duration: number; voiceStart: number; voiceFrames: number; voiceFile: string; sentences: Sentence[] };

export const TL = timeline as unknown as { fps: number; transition: number; total: number; scenes: SceneT[]; cues: { text: string; lines: string[]; start: number; end: number }[] };

/** Données temporelles d'une scène (images relatives au début de la scène). */
export function sceneTiming(id: string) {
  const s = TL.scenes.find((x) => x.id === id);
  if (!s) throw new Error('scène inconnue ' + id);
  const word = (needle: string, sentence?: number, fallback = 0) => {
    const list = sentence === undefined ? s.sentences : [s.sentences[sentence]];
    for (const se of list) for (const w of se.words) if (w.w.toLowerCase().replace(/[^\p{L}\d]/gu, '').includes(needle.toLowerCase())) return w.s;
    return fallback;
  };
  return { ...s, sent: (i: number) => s.sentences[Math.min(i, s.sentences.length - 1)], word, end: s.duration };
}
