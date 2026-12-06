/** Contrôle visuel : node scripts/stills.mjs <compositionId> <image> [image...] (images JPEG dans out/stills) */
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [id, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'index.ts'), publicDir: path.join(ROOT, 'audio') });
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = { gl: 'swangle' };
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
fs.mkdirSync(path.join(ROOT, 'out/stills'), { recursive: true });
for (const fr of frames) {
  const output = path.join(ROOT, `out/stills/${id}_${fr}.jpg`);
  await renderStill({ composition, serveUrl, frame: Number(fr), output, imageFormat: 'jpeg', jpegQuality: 80, browserExecutable, chromiumOptions, scale: 0.5 });
  console.log(output);
}
