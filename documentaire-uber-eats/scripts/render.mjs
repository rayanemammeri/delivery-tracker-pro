/**
 * Rendu de la composition « Documentaire ».
 *  - image : par segments de 600 images (H.264, CRF 14) dans renders/parts/ — reprise possible si un segment existe déjà ;
 *  - son : mixage voix + musique + effets exporté en WAV (renders/parts/audio.wav).
 * L'assemblage final (concaténation, normalisation sonore, sous-titres) est fait par scripts/assemble.sh.
 * Usage : node scripts/render.mjs [--force]
 */
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT = path.join(ROOT, 'renders/parts');
const force = process.argv.includes('--force');
const CHUNK = 600;
fs.mkdirSync(OUT, { recursive: true });

const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = { gl: 'swangle' };
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'index.ts'), publicDir: path.join(ROOT, 'audio') });
const composition = await selectComposition({ serveUrl, id: 'Documentaire', browserExecutable, chromiumOptions });
const total = composition.durationInFrames;
console.log(`Composition : ${total} images (${(total / composition.fps).toFixed(2)} s)`);

const t0 = Date.now();
const list = [];
for (let start = 0, k = 0; start < total; start += CHUNK, k++) {
  const end = Math.min(total, start + CHUNK) - 1;
  const file = path.join(OUT, `video_${String(k).padStart(2, '0')}.mp4`);
  list.push(file);
  if (!force && fs.existsSync(file)) {
    console.log(`segment ${k} déjà présent, ignoré`);
    continue;
  }
  const tmp = file.replace('.mp4', '.tmp.mp4');
  await renderMedia({
    composition, serveUrl, codec: 'h264', outputLocation: tmp, frameRange: [start, end], muted: true,
    crf: 14, pixelFormat: 'yuv420p', imageFormat: 'jpeg', jpegQuality: 95, concurrency: 4,
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 120000,
    onProgress: ({ progress }) => {
      if (Math.round(progress * 100) % 20 === 0) process.stdout.write(`\r segment ${k} [${start}-${end}] ${(progress * 100).toFixed(0)} %   `);
    },
  });
  fs.renameSync(tmp, file);
  console.log(`\nsegment ${k} terminé — ${((Date.now() - t0) / 60000).toFixed(1)} min écoulées`);
}
fs.writeFileSync(path.join(OUT, 'list.txt'), list.map((f) => `file '${f}'`).join('\n') + '\n');

const audio = path.join(OUT, 'audio.wav');
if (force || !fs.existsSync(audio)) {
  await renderMedia({ composition, serveUrl, codec: 'wav', outputLocation: audio, browserExecutable, chromiumOptions, concurrency: 4 });
}
console.log(`Rendu terminé en ${((Date.now() - t0) / 60000).toFixed(1)} min`);
