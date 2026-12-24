const Cutout = (() => {
  const S = 320, MEAN = [.485, .456, .406], DEV = [.229, .224, .225];
  // RGBA pixels of a 320 x 320 picture to the numbers the model wants.
  function tensor(px) { let top = 1; for (let i = 0; i < px.length; i++) if (i % 4 < 3 && px[i] > top) top = px[i]; const n = px.length / 4, t = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) t[c * n + i] = (px[i * 4 + c] / top - MEAN[c]) / DEV[c]; return t; }
  // Model answer to 0..1. best: the strongest value, low when nothing stood out.
  function level(d) { let lo = Infinity, hi = -Infinity; for (const v of d) { if (v < lo) lo = v; if (v > hi) hi = v; } const k = hi - lo || 1; return { mask: Float32Array.from(d, v => (v - lo) / k), best: hi }; }
  // The part of the picture that holds the subject, with room around it, as fractions. A second look at only this part finds finer edges.
  function box(m, w, h, room = .12) { let a = w, b = h, c = -1, d = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] > .3) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } if (c < 0) return null; const q = Math.max(c - a, d - b) * room + 2; return { x: Math.max(0, a - q) / w, y: Math.max(0, b - q) / h, r: Math.min(w, c + 1 + q) / w, b: Math.min(h, d + 1 + q) / h }; }
  function blur(src, w, h, r) { // mean over a square, any radius at the same cost
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let s = 0, n = 0; const p = y * w; for (let x = 0; x < Math.min(w, r); x++) { s += src[p + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += src[p + x + r]; n++; } if (x - r > 0) { s -= src[p + x - r - 1]; n--; } t[p + x] = s / n; } }
    for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y < Math.min(h, r); y++) { s += t[y * w + x]; n++; } for (let y = 0; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r > 0) { s -= t[(y - r - 1) * w + x]; n--; } o[y * w + x] = s / n; } }
    return o;
  }
  // Pulls a soft mask onto the real edges of the photo (guided filter, He 2010). guide and mask: 0..1, same size.
  function snap(guide, mask, w, h, r, eps = 1e-3) {
    const n = w * h, mul = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return o; }, I = blur(guide, w, h, r), P = blur(mask, w, h, r), II = blur(mul(guide, guide), w, h, r), IP = blur(mul(guide, mask), w, h, r), a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) { a[i] = (IP[i] - I[i] * P[i]) / (II[i] - I[i] * I[i] + eps); b[i] = P[i] - a[i] * I[i]; } const A = blur(a, w, h, r), B = blur(b, w, h, r), o = new Float32Array(n);
    for (let i = 0; i < n; i++) o[i] = Math.max(0, Math.min(1, (A[i] * guide[i] + B[i] - .2) / .64)); return o; // the ends are pushed to fully clear and fully solid
  }
  // Soft edge pixels still carry the old background's colour. This gives them the colour of the solid subject beside them: RGBA, see-through where nothing changes.
  function edge(px, m, w, h, r) { const n = w * h, s = new Float32Array(n), out = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) s[i] = m[i] > .97 ? 1 : 0; const near = blur(s, w, h, r); for (let c = 0; c < 3; c++) { const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = s[i] * px[i * 4 + c]; const b = blur(v, w, h, r); for (let i = 0; i < n; i++) if (near[i] > .004) out[i * 4 + c] = b[i] / near[i]; } for (let i = 0; i < n; i++) if (near[i] > .004 && m[i] > 0) out[i * 4 + 3] = Math.min(1, (1 - m[i]) * 2.5) * 255; return out; }
  const firm = v => { const x = Math.max(0, Math.min(1, (v - .15) / .6)); return x * x * (3 - 2 * x); }; // fewer half-there patches
  // True when the cutout is not to be trusted. first: the model's own answer for the whole photo; in good photos its half-sure area is under half of the sure area. kept: the final mask, 0..1.
  function unsure(first, kept) { let sure = 0, half = 0, left = 0; for (const v of first) { if (v > .5) sure++; if (v > .15 && v < .75) half++; } for (const v of kept) if (v > .5) left++; return half > sure * .75 || left < kept.length * .015; }
  return { S, tensor, level, box, firm, blur, snap, edge, unsure };
})();
if (typeof module !== 'undefined') module.exports = Cutout;
