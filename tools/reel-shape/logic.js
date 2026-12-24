const Reel = (() => {
  const SHAPES = { '9:16': [9, 16], '4:5': [4, 5], '1:1': [1, 1], '16:9': [16, 9] }, even = n => Math.max(2, Math.round(n / 2) * 2);
  const size = (shape, short = 1080) => { const [a, b] = SHAPES[shape], k = short / Math.min(a, b); return [even(a * k), even(b * k)]; };
  // Where the picture goes: [sx, sy, sw, sh, dx, dy, dw, dh] for drawImage. cover fills the frame and pos (0 to 1) picks which part stays; otherwise all of it is kept.
  function place(w, h, W, H, cover, pos = .5) { const k = cover ? Math.max(W / w, H / h) : Math.min(W / w, H / h); if (cover) { const a = W / k, b = H / k; return [(w - a) * pos, (h - b) * pos, a, b, 0, 0, W, H]; } const a = Math.round(w * k), b = Math.round(h * k); return [0, 0, w, h, Math.round((W - a) / 2), Math.round((H - b) / 2), a, b]; }
  // Whole-number bitrate that looks clean for this size, without making a file far bigger than the one that came in. from: bits a second of the source.
  const rate = (w, h, fps, from = Infinity) => Math.round(Math.max(2e6, Math.min(4e7, w * h * Math.min(60, fps || 30) * .11, from * 1.8)));
  // Softens a tiny picture in place, three passes, and dims it a little so the real picture stands out.
  function soften(px, w, h, r = 3) {
    const line = (at, step, n) => { const t = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = -r; j <= r; j++) s += px[at + step * Math.max(0, Math.min(n - 1, i + j))]; t[i] = s / (2 * r + 1); } for (let i = 0; i < n; i++) px[at + step * i] = t[i]; };
    for (let p = 0; p < 3; p++) for (let c = 0; c < 3; c++) { for (let y = 0; y < h; y++) line(y * w * 4 + c, 4, w); for (let x = 0; x < w; x++) line(x * 4 + c, w * 4, h); }
    for (let i = 0; i < px.length; i++) if (i % 4 < 3) px[i] *= .82;
  }
  // put(ctx, ...place) draws the source, whatever kind it is. tiny: a small canvas kept between frames.
  function paint(ctx, put, w, h, W, H, cover, pos, tiny) {
    const at = place(w, h, W, H, cover, pos); ctx.imageSmoothingQuality = 'high';
    if (!cover && at[6] * at[7] < W * H * .995) { const a = Math.round(W / 24), b = Math.round(H / 24); if (tiny.width !== a || tiny.height !== b) { tiny.width = a; tiny.height = b; } const t = tiny.getContext('2d', { willReadFrequently: true }); t.imageSmoothingQuality = 'medium'; put(t, ...place(w, h, a, b, true)); const d = t.getImageData(0, 0, a, b); soften(d.data, a, b); t.putImageData(d, 0, 0); ctx.drawImage(tiny, 1, 1, a - 2, b - 2, 0, 0, W, H); }
    put(ctx, ...at);
  }
  return { SHAPES, size, place, rate, soften, paint, even };
})();
if (typeof module !== 'undefined') module.exports = Reel;
