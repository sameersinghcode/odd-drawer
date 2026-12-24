// node dev/prores.mjs : writes a transparent clip, reads it back with ffmpeg and compares every pixel.
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import { writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import assert from 'node:assert';
const P = createRequire(import.meta.url)('../tools/paper-scrap/prores.js'), dir = mkdtempSync(tmpdir() + '/pr-');
for (const [w, h] of [[200, 120], [1080, 1350]]) {
  const px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - w / 2, y - h / 2) - h * .4; px.set([128 + 110 * Math.sin(x / 19), 128 + 100 * Math.cos(y / 13), (x * 255 / w), Math.max(0, Math.min(255, 128 - d * 40))], (y * w + x) * 4); }
  const t = Date.now(), f = P.frame(px, w, h), ms = Date.now() - t; writeFileSync(dir + '/a.mov', Buffer.concat(P.mov([f, f, f], w, h, 24)));
  const info = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,profile,pix_fmt,nb_frames,duration', '-of', 'csv=p=0', dir + '/a.mov']).toString().trim();
  const back = execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', dir + '/a.mov', '-frames:v', '1', '-vf', 'scale=in_color_matrix=bt709:in_range=tv', '-pix_fmt', 'rgba', '-f', 'rawvideo', '-'], { maxBuffer: 1e9 }); let e = 0, n = 0, ea = 0;
  for (let i = 0; i < px.length; i += 4) { ea = Math.max(ea, Math.abs(px[i + 3] - back[i + 3])); if (px[i + 3] === 255) for (let k = 0; k < 3; k++) { e += Math.abs(px[i + k] - back[i + k]); n++; } }
  console.log(info, 'colour error', (e / n).toFixed(2), 'alpha error', ea, ms + 'ms', (f.length / 1e6).toFixed(2) + 'MB'); assert(e / n < 2.5 && ea <= 1);
}
