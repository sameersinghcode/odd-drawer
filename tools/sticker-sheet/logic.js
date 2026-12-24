// The white border and cut line round any shape, and where each sticker goes on the page.
const Sticker = (() => {
  // How far each pixel is from the shape (Felzenszwalb and Huttenlocher, 2012). mask: 1 inside.
  function dist(mask, w, h) {
    const FAR = 1e12, n = Math.max(w, h), g = new Float64Array(w * h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let i = 0; i < g.length; i++) g[i] = mask[i] ? 0 : FAR;
    const pass = (at, step, len) => { for (let i = 0; i < len; i++) f[i] = g[at + i * step]; let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity; for (let q = 1; q < len; q++) { let s; while ((s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k]) k--; v[++k] = q; z[k] = s; z[k + 1] = Infinity; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; g[at + q * step] = (q - v[k]) ** 2 + f[v[k]]; } };
    for (let x = 0; x < w; x++) pass(x, w, h); for (let y = 0; y < h; y++) pass(y * w, 1, w); return Float32Array.from(g, Math.sqrt);
  }
  // Pixels of the white backing with its cut line, to go under the picture. r: border, line: width of the line, both in pixels. Holes in the shape are filled, as nobody can cut them out.
  function backing(mask, w, h, r, line) {
    const d = dist(mask, w, h), out = new Uint8ClampedArray(w * h * 4), open = new Uint8Array(w * h), todo = []; const see = i => { if (!open[i] && d[i] > r) { open[i] = 1; todo.push(i); } }; for (let x = 0; x < w; x++) { see(x); see((h - 1) * w + x); } for (let y = 0; y < h; y++) { see(y * w); see(y * w + w - 1); }
    while (todo.length) { const i = todo.pop(), x = i % w; if (x) see(i - 1); if (x < w - 1) see(i + 1); if (i >= w) see(i - w); if (i < w * (h - 1)) see(i + w); }
    const edge = dist(open, w, h); // measured from the outside in, so filled holes get no line
    for (let i = 0; i < d.length; i++) { const e = open[i] ? d[i] - r : -edge[i], white = Math.max(0, Math.min(1, .5 - e)), ink = line ? Math.max(0, Math.min(1, line / 2 + .5 - Math.abs(e))) : 0, a = Math.max(white, ink); out.set([255 - 125 * ink, 255 - 125 * ink, 255 - 125 * ink, a * 255], i * 4); } return out;
  }
  function bounds(px, w, h) { let a = w, b = h, c = -1, d = -1, clear = 0; for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) { if (px[i] < 128) { clear++; continue; } if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return c < 0 ? null : { x: a, y: b, w: c - a + 1, h: d - b + 1, cut: clear > w * h * .002 }; } // cut: it has see-through parts, so it is a cut-out
  // Rows of stickers, tallest first. items: [{ w, h, i }] in mm. Returns [{ i, page, x, y }], or null if one is bigger than the page.
  function pack(items, W, H, gap = 3) {
    const rows = [], pages = [], out = []; for (const s of [...items].sort((a, b) => b.h - a.h || a.i - b.i)) { if (s.w > W + 1e-6 || s.h > H + 1e-6) return null; let r = rows.find(r => r.x + s.w <= W + 1e-6 && s.h <= r.h + 1e-6); if (!r) { let p = pages.findIndex(y => y + s.h <= H + 1e-6); if (p < 0) p = pages.push(0) - 1; rows.push(r = { page: p, x: 0, y: pages[p], h: s.h }); pages[p] += s.h + gap; } out.push({ i: s.i, page: r.page, x: r.x, y: r.y }); r.x += s.w + gap; } return out;
  }
  const sheet = (sizes, counts) => sizes.flatMap((s, i) => Array(counts[i]).fill({ ...s, i }));
  function most(sizes, W, H, gap) { let n = 0; while (n < 200) { const p = pack(sheet(sizes, sizes.map(() => n + 1)), W, H, gap); if (!p || p.some(x => x.page)) break; n++; } return n; } // the most of each that fit on one page
  return { dist, backing, bounds, pack, sheet, most };
})();
if (typeof module !== 'undefined') module.exports = Sticker;
