// Finds what is on a page and how far its white edges can go. Boxes are [left, top, right, bottom] in points from the top left of the page as seen.
const Trim = (() => {
  // The part of a picture that is not plain background, in pixels, or null when it is all one colour. d: RGBA. Lone specks of a scan are passed over, anything bigger counts.
  function ink(d, w, h) {
    const n = new Map(), step = Math.max(1, Math.floor(w * h / 60000)); for (let i = 0; i < w * h; i += step) { const k = (d[i * 4] >> 3) << 10 | (d[i * 4 + 1] >> 3) << 5 | d[i * 4 + 2] >> 3; n.set(k, (n.get(k) || 0) + 1); } const top = [...n].sort((a, b) => b[1] - a[1])[0][0], bg = [top >> 10, top >> 5 & 31, top & 31].map(v => v === 31 ? 255 : v * 8 + 4), lim = bg.every(v => v === 255) ? 14 : 34; // clean white shows even pale marks, a scan has a grainy background
    const B = 6, W = Math.ceil(w / B), H = Math.ceil(h / B), cells = Array(W * H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (Math.abs(d[i] - bg[0]) <= lim && Math.abs(d[i + 1] - bg[1]) <= lim && Math.abs(d[i + 2] - bg[2]) <= lim) continue; const c = cells[(y / B | 0) * W + (x / B | 0)] ??= { n: 0, b: [x, y, x, y] }; c.n++; grow(c.b, x, y, x, y); }
    let all = null; const seen = new Uint8Array(W * H); for (let s = 0; s < W * H; s++) { if (!cells[s] || seen[s]) continue; const todo = [s], b = [w, h, 0, 0]; let sum = 0; seen[s] = 1; while (todo.length) { const c = todo.pop(), cx = c % W, cy = c / W | 0; sum += cells[c].n; grow(b, ...cells[c].b); for (let y = Math.max(0, cy - 2); y <= Math.min(H - 1, cy + 2); y++) for (let x = Math.max(0, cx - 2); x <= Math.min(W - 1, cx + 2); x++) { const t = y * W + x; if (cells[t] && !seen[t]) { seen[t] = 1; todo.push(t); } } } if (sum > 3) all = all ? grow(all, ...b) : b; }
    return all && [all[0], all[1], all[2] + 1, all[3] + 1];
  }
  const grow = (b, x0, y0, x1, y1) => { if (x0 < b[0]) b[0] = x0; if (y0 < b[1]) b[1] = y0; if (x1 > b[2]) b[2] = x1; if (y1 > b[3]) b[3] = y1; return b; };
  const clip = (b, W, H) => [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(W, b[2]), Math.min(H, b[3])], size = p => Math.round(p.W / 2) + 'x' + Math.round(p.H / 2);
  // A picture that runs to every edge, like a cover, has no margin to cut and must not stop the other pages.
  const full = p => !!p.box && p.box[0] < p.W * .02 && p.box[1] < p.H * .02 && p.box[2] > p.W * .98 && p.box[3] > p.H * .98;
  // pages: [{ W, H, box }], o: { same, pad, move: i => [l, t, r, b] } where move shifts each edge by hand. Gives the crop box of each page.
  function start(pages, o) { // before anything is moved by hand. null: this page is left whole
    const by = new Map(); for (const p of pages) if (p.box && !full(p)) { const k = size(p); by.has(k) ? grow(by.get(k), ...p.box) : by.set(k, [...p.box]); }
    return pages.map(p => { const b = full(p) ? null : (o.same || !p.box ? by.get(size(p)) : p.box); return b ? clip([b[0] - o.pad, b[1] - o.pad, b[2] + o.pad, b[3] + o.pad], p.W, p.H) : null; });
  }
  const LEAST = 36; function crops(pages, o) {
    return start(pages, o).map((b, i) => { const p = pages[i]; if (!b) return [0, 0, p.W, p.H]; const m = o.move?.(i) || [0, 0, 0, 0], c = clip(b.map((v, k) => v + m[k]), p.W, p.H); for (const [k, far] of [[0, p.W], [1, p.H]]) if (c[k + 2] - c[k] < LEAST) { c[k] = Math.max(0, Math.min(far - LEAST, c[k])); c[k + 2] = Math.min(far, c[k] + LEAST); } return c; });
  }
  const cuts = (p, c) => !!p.box && (c[0] > p.box[0] + .5 || c[1] > p.box[1] + .5 || c[2] < p.box[2] - .5 || c[3] < p.box[3] - .5);
  const gain = (pages, cs) => { const g = pages.map((p, i) => p.W / (cs[i][2] - cs[i][0])).sort((a, b) => a - b); return g[g.length >> 1] || 1; }; // how much bigger a page looks when it fills the same width
  return { ink, start, crops, cuts, gain, full, grow, clip };
})();
if (typeof module !== 'undefined') module.exports = Trim;
