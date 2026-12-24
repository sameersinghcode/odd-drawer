const Scan = (() => {
  // Finds the page: the largest bright area, and its four most extreme corners. g: greyscale, returns points from 0 to 1.
  function corners(g, w, h) {
    const hist = new Array(256).fill(0); for (const v of g) hist[v]++; let sum = 0, wb = 0, sb = 0, best = 0, cut = 128; hist.forEach((n, i) => (sum += n * i));
    for (let i = 0; i < 256; i++) { wb += hist[i]; const wf = g.length - wb; if (!wb || !wf) continue; sb += hist[i] * i; const d = sb / wb - (sum - sb) / wf, v = wb * wf * d * d; if (v > best) { best = v; cut = i; } }
    const seen = new Uint8Array(w * h); let top = []; for (let s = 0; s < g.length; s++) { if (seen[s] || g[s] <= cut) continue; const q = [s]; seen[s] = 1; for (let i = 0; i < q.length; i++) { const p = q[i], x = p % w; for (const n of [x && p - 1, x < w - 1 && p + 1, p - w, p + w]) if (n !== false && n >= 0 && n < g.length && !seen[n] && g[n] > cut) { seen[n] = 1; q.push(n); } } if (q.length > top.length) top = q; }
    const m = .03, all = [[m, m], [1 - m, m], [1 - m, 1 - m], [m, 1 - m]]; if (top.length < w * h * .12) return all;
    const find = set => [(x, y) => -x - y, (x, y) => x - y, (x, y) => x + y, (x, y) => y - x].map(f => { let b = -1e9, o; for (const p of set) { const x = p % w, y = (p / w) | 0, v = f(x, y); if (v > b) { b = v; o = [(x + .5) / w, (y + .5) / h]; } } return o; }); let c = find(top);
    // Paper in shadow is darker than the cut but fades slowly, while the page edge is a sudden step. So grow through slow changes only, and trust it only if the result is a full four-sided shape.
    const b = new Float32Array(g.length), at = (x, y) => b[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) t += g[Math.max(0, Math.min(h - 1, y + j)) * w + Math.max(0, Math.min(w - 1, x + k))]; b[y * w + x] = t / 9; }
    const flat = p => { const x = p % w, y = (p / w) | 0, v = b[p]; return Math.abs(at(x + 2, y) - at(x - 2, y)) < v * .17 && Math.abs(at(x, y + 2) - at(x, y - 2)) < v * .17; }, q = top.slice(), on = new Uint8Array(w * h); for (const p of q) on[p] = 1;
    for (let i = 0; i < q.length; i++) { const p = q[i], x = p % w; for (const n of [x && p - 1, x < w - 1 && p + 1, p - w, p + w]) if (n !== false && n >= 0 && n < g.length && !on[n] && flat(n)) { on[n] = 1; q.push(n); } }
    const wide = find(q); if (q.length > top.length * 1.02 && q.length < w * h * .9 && q.length > area(wide) * w * h * .86) { const m = wide.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); c = wide.map(([x, y]) => [x + Math.sign(x - m[0]) * .4 / w, y + Math.sign(y - m[1]) * .4 / h]); }
    return area(c) > .1 ? c : all;
  }
  const area = c => Math.abs(c.reduce((a, [x, y], i) => { const [u, v] = c[(i + 1) % 4]; return a + x * v - u * y; }, 0)) / 2;
  // Maps the unit square on to four corners. Returns f(u, v) => [x, y].
  function warp([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
    const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, a = x1 - x2, b = x3 - x2, c = y1 - y2, d = y3 - y2, D = a * d - b * c || 1e-9, g = (sx * d - b * sy) / D, h = (a * sy - sx * c) / D;
    return (u, v) => { const w = g * u + h * v + 1; return [((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w, ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w]; };
  }
  function shape(c, long = 1754) { const d = (a, b) => Math.hypot(c[a][0] - c[b][0], c[a][1] - c[b][1]); let r = (d(0, 1) + d(3, 2)) / (d(0, 3) + d(1, 2)); for (const p of [1 / Math.SQRT2, Math.SQRT2]) if (Math.abs(r / p - 1) < .12) r = p; return r < 1 ? [Math.round(long * r), long] : [long, Math.round(long / r)]; } // near A4 means A4
  // Removes shadows: every pixel is divided by the paper brightness around it. look: clean, ink, or photo (light only).
  function clean(px, w, h, look) {
    const s = 24, gw = Math.ceil(w / s) + 1, gh = Math.ceil(h / s) + 1; let grid = [0, 1, 2].map(() => new Float32Array(gw * gh));
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const v = [[], [], []]; for (let y = gy * s - s; y < gy * s + s; y += 4) for (let x = gx * s - s; x < gx * s + s; x += 4) { const i = (Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))) * 4; for (let c = 0; c < 3; c++) v[c].push(px[i + c]); } for (let c = 0; c < 3; c++) grid[c][gy * gw + gx] = v[c].sort((a, b) => a - b)[Math.floor(v[c].length * .88)]; }
    grid = grid.map(g => { const max = new Float32Array(g), o = new Float32Array(g), near = (a, f) => { const r = new Float32Array(a.length); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const l = []; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) l.push(a[Math.max(0, Math.min(gh - 1, y + j)) * gw + Math.max(0, Math.min(gw - 1, x + i))]); r[y * gw + x] = f(l); } return r; }; o.set(near(near(max, l => l.sort((a, b) => b - a)[5]), l => l.reduce((a, b) => a + b) / l.length)); return o; });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, fx = x / s, fy = y / s, ix = fx | 0, iy = fy | 0, a = fx - ix, b = fy - iy, k = iy * gw + ix, v = [0, 0, 0];
      for (let c = 0; c < 3; c++) { const g = grid[c], p = (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + gw] * (1 - a) + g[k + gw + 1] * a) * b; v[c] = Math.min(1, px[i + c] / Math.max(40, p)); }
      if (look === 'ink') v[0] = v[1] = v[2] = .3 * v[0] + .59 * v[1] + .11 * v[2]; const [lo, hi] = { ink: [.42, .8], photo: [0, 1] }[look] || [.22, .9]; for (let c = 0; c < 3; c++) { const t = Math.max(0, Math.min(1, (v[c] - lo) / (hi - lo))); px[i + c] = 255 * (look === 'ink' ? t * t * (3 - 2 * t) : t); }
    }
    return px;
  }
  return { corners, warp, shape, clean, area };
})();
if (typeof module !== 'undefined') module.exports = Scan;
