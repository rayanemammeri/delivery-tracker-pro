/**
 * Construit la ligne de temps du film à partir des durées réelles de la voix off.
 * Entrées : audio/voice/voice_manifest.json
 * Sorties : timeline/timeline.json, subtitles/documentaire_uber_eats.srt, subtitles/documentaire_uber_eats.ass
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FPS = 30;
const TRANSITION = 18; // images de chevauchement entre deux scènes (fondu)

// Respiration avant et après la voix de chaque scène (secondes)
const PACING = {
  s01: { leadIn: 5.4, tail: 9.6 },
  s02: { leadIn: 1.2, tail: 2.6 },
  s03: { leadIn: 1.2, tail: 5.4 },
  s04: { leadIn: 1.6, tail: 6.4 },
  s05: { leadIn: 1.2, tail: 3.0 },
  s06: { leadIn: 1.6, tail: 4.6 },
  s07: { leadIn: 0.9, tail: 2.6 },
  s08: { leadIn: 0.9, tail: 2.4 },
  s09: { leadIn: 1.0, tail: 7.2 },
  s10: { leadIn: 1.0, tail: 8.0 },
};

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'audio/voice/voice_manifest.json'), 'utf8'));
const narration = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/narration.json'), 'utf8'));
const f = (s) => Math.round(s * FPS);

let cursor = 0;
const scenes = narration.scenes.map((sc, i) => {
  const m = manifest.scenes[sc.id];
  if (!m) throw new Error(`Voix manquante pour ${sc.id}`);
  const p = PACING[sc.id];
  const voiceStart = f(p.leadIn);
  const duration = voiceStart + Math.ceil(m.duration * FPS) + f(p.tail);
  const start = i === 0 ? 0 : cursor - TRANSITION;
  cursor = start + duration;
  return {
    id: sc.id,
    title: sc.title,
    start,
    duration,
    voiceStart,
    voiceFrames: Math.ceil(m.duration * FPS),
    voiceFile: `voice/${sc.id}.wav`,
    sentences: m.sentences.map((s) => ({
      text: s.text,
      start: voiceStart + f(s.start),
      end: voiceStart + f(s.end),
      words: s.words.map((w) => ({ w: w.w, s: voiceStart + f(w.s), e: voiceStart + f(w.e) })),
    })),
  };
});
const total = cursor;

// ---------- Sous-titres ----------
// Découpe chaque phrase en blocs lisibles (≤ 2 lignes de 42 caractères), calés sur l'horodatage des mots.
const MAXLINE = 42;
const cues = [];
scenes.forEach((sc) => {
  sc.sentences.forEach((s) => {
    const words = s.text.split(/\s+/);
    // aligne les mots du texte de référence sur les mots reconnus (même nombre en général)
    const asr = s.words;
    // alignement séquentiel texte ↔ mots reconnus (normalisés), repli proportionnel
    const nz = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    const map = [];
    let j = 0;
    words.forEach((w, k) => {
      const t = nz(w);
      let found = -1;
      for (let q = j; q < Math.min(asr.length, j + 4); q++) {
        const a = nz(asr[q].w);
        if (a && t && (a === t || a.startsWith(t.slice(0, 4)) || t.startsWith(a.slice(0, 4)))) { found = q; break; }
      }
      if (found >= 0) { map[k] = found; j = found + 1; }
      else map[k] = Math.min(asr.length - 1, Math.round((k / Math.max(1, words.length - 1)) * (asr.length - 1)));
    });
    const timeOf = (k, edge) => (asr.length === 0 ? (edge === 's' ? s.start : s.end) : asr[map[k]][edge]);
    // découpe équilibrée : n blocs de longueur voisine, coupure de préférence après une ponctuation
    const L = s.text.length;
    const n = Math.ceil(L / 80);
    const cum = [];
    let acc = 0;
    words.forEach((w) => { acc += w.length + 1; cum.push(acc); });
    const breaks = [];
    for (let c = 1; c < n; c++) {
      const target = (L * c) / n;
      let best = -1, bestScore = Infinity;
      words.forEach((w, k) => {
        if (k >= words.length - 2 || (breaks.length && k <= breaks[breaks.length - 1] + 1)) return;
        const score = Math.abs(cum[k] - target) - (/[,;:]$/.test(w) ? 18 : 0) + (/^(le|la|les|un|une|des|de|du|à|et|qui|en|au|aux|sa|son|ses)$/i.test(w) ? 30 : 0);
        if (score < bestScore) { bestScore = score; best = k; }
      });
      if (best >= 0) breaks.push(best);
    }
    let startK = 0;
    [...breaks, words.length - 1].forEach((endK) => {
      cues.push({ text: words.slice(startK, endK + 1).join(' '), start: sc.start + timeOf(startK, 's'), end: sc.start + timeOf(endK, 'e') });
      startK = endK + 1;
    });
  });
});
// durées minimales, pas de chevauchement
cues.forEach((c, i) => {
  c.start = Math.max(0, c.start - 3);
  c.end = Math.max(c.end + 8, c.start + 36);
  if (cues[i + 1]) c.end = Math.min(c.end, cues[i + 1].start - 3);
});
const wrap = (t) => {
  if (t.length <= MAXLINE) return [t];
  const ws = t.split(' ');
  let best = [t, ''];
  let bestScore = Infinity;
  for (let k = 1; k < ws.length; k++) {
    const a = ws.slice(0, k).join(' ');
    const b = ws.slice(k).join(' ');
    const score = Math.abs(a.length - b.length) + (a.length > MAXLINE + 4 || b.length > MAXLINE + 4 ? 1000 : 0) + (/^(le|la|les|un|une|des|de|du|à|et|qui|en|au|aux|sa|son|ses|d’|l’)$/i.test(ws[k - 1]) ? 25 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = [a, b];
    }
  }
  return best;
};
cues.forEach((c) => (c.lines = wrap(c.text)));

const ts = (fr, sep) => {
  const ms = Math.round((fr / FPS) * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return sep === ','
    ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(r).padStart(3, '0')}`
    : `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(Math.floor(r / 10)).padStart(2, '0')}`;
};
const srt = cues.map((c, i) => `${i + 1}\n${ts(c.start, ',')} --> ${ts(c.end, ',')}\n${c.lines.join('\n')}\n`).join('\n');
fs.mkdirSync(path.join(ROOT, 'subtitles'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'subtitles/documentaire_uber_eats.srt'), srt);

const ass = `[Script Info]
Title: Uber Eats - documentaire
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Doc,Inter,44,&H00FFFFFF,&H00FFFFFF,&H64000000,&H8C0A0F1A,0,0,0,0,100,100,0.3,0,3,14,0,2,200,200,62,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${cues.map((c) => `Dialogue: 0,${ts(c.start)},${ts(c.end)},Doc,,0,0,0,,{\\fad(120,120)}${c.lines.join('\\N')}`).join('\n')}
`;
fs.writeFileSync(path.join(ROOT, 'subtitles/documentaire_uber_eats.ass'), ass);

fs.mkdirSync(path.join(ROOT, 'timeline'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'timeline/timeline.json'), JSON.stringify({ fps: FPS, transition: TRANSITION, total, scenes, cues }, null, 1));
console.log(`Durée totale : ${(total / FPS).toFixed(2)} s (${total} images)`);
scenes.forEach((s) => console.log(`  ${s.id}  début ${(s.start / FPS).toFixed(2)} s  durée ${(s.duration / FPS).toFixed(2)} s  — ${s.title}`));
console.log(`${cues.length} sous-titres`);
