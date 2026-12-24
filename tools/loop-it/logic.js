const Loop = (() => {
  const B = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map(v => (v + .5) / 64 - .5);
  const dims = (w, h, long) => { const k = Math.min(1, long / Math.max(w, h)); return [Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))]; };
  // When to take each picture, in seconds of the video, and how long each stays, in ms. GIF counts time in 1/100 s, so the rounding is carried on and the total stays right.
  function plan(a, b, fps, speed) { const n = Math.max(1, Math.floor((b - a) / speed * fps + 1e-6)), at = [], ms = []; let was = 0; for (let i = 0; i < n; i++) { at.push(a + i * speed / fps); const t = Math.round((i + 1) * 100 / fps); ms.push((t - was) * 10); was = t; } return { n, at, ms }; }
  // Nearest colour in a palette of up to 255, remembered for each of 262,144 shades.
  function matcher(pal) { const seen = new Int16Array(1 << 18).fill(-1), near = (r, g, b) => { let best = 0, d = 1e9; for (let i = 0; i < pal.length; i++) { const p = pal[i], x = (p[0] - r) * (p[0] - r) * 2 + (p[1] - g) * (p[1] - g) * 4 + (p[2] - b) * (p[2] - b) * 3; if (x < d) { d = x; best = i; } } return best; };
    return (r, g, b) => { const k = (r >> 2) << 12 | (g >> 2) << 6 | b >> 2; return seen[k] >= 0 ? seen[k] : (seen[k] = near((r & 252) + 2, (g & 252) + 2, (b & 252) + 2)); }; }
  // How far apart the palette's colours are: the pattern must be about that strong to hide the steps, and no stronger.
  function gap(pal) { if (pal.length < 9) return 0; const d = pal.map((p, i) => { let m = 1e9; pal.forEach((q, j) => { if (i !== j) m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }); return m; }).sort((x, y) => x - y); return Math.min(28, d[d.length >> 1] * 1.3); }
  // One picture to palette numbers. A fixed dot pattern blends the colours; it stays still, so nothing shimmers. shown: the pixels on screen now; where the new ones are nearly the same, the old stay (see-through), which keeps the file small.
  function paint(px, w, h, find, spread, clear, shown) {
    const o = new Uint8Array(w * h), lim = v => v < 0 ? 0 : v > 255 ? 255 : v | 0; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const j = i * 4, r = px[j], g = px[j + 1], b = px[j + 2]; if (shown) { if (shown.on && Math.abs(r - shown.px[j]) + Math.abs(g - shown.px[j + 1]) + Math.abs(b - shown.px[j + 2]) < 13) { o[i] = clear; continue; } shown.px[j] = r; shown.px[j + 1] = g; shown.px[j + 2] = b; } const d = B[(y & 7) << 3 | x & 7] * spread; o[i] = find(lim(r + d), lim(g + d), lim(b + d)); }
    if (shown) shown.on = true; return o;
  }
  return { dims, plan, matcher, gap, paint };
})();
if (typeof module !== 'undefined') module.exports = Loop;
