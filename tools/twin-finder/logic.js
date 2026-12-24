const Twin = (() => {
  const N = 32, COS = Array.from({ length: 9 }, (_, u) => Float64Array.from({ length: N }, (_, x) => Math.cos((2 * x + 1) * u * Math.PI / (2 * N))));
  // rgba: the photo squeezed to 32 by 32. Gives a print of its light and dark pattern, one of its edges, and its colours on a 4 by 4 grid.
  function print(rgba) {
    const g = new Float64Array(N * N), col = new Float64Array(48); for (let i = 0; i < N * N; i++) { const r = rgba[i * 4], q = rgba[i * 4 + 1], b = rgba[i * 4 + 2]; g[i] = .299 * r + .587 * q + .114 * b; const k = ((i / N / 8 | 0) * 4 + (i % N / 8 | 0)) * 3; col[k] += r / 64; col[k + 1] += q / 64; col[k + 2] += b / 64; }
    const rows = []; for (let u = 0; u < 9; u++) rows.push(Float64Array.from({ length: N }, (_, y) => { let s = 0; for (let x = 0; x < N; x++) s += g[y * N + x] * COS[u][x]; return s; })); const v = []; for (let w = 0; w < 9; w++) for (let u = 0; u < 9; u++) if (u + w && u + w < 13) { let s = 0; for (let y = 0; y < N; y++) s += rows[u][y] * COS[w][y]; v.push(s); } const mid = [...v].sort((a, b) => a - b)[v.length >> 1], wave = v.map(x => x > mid ? 1 : 0), edge = [];
    const c = (x, y) => { let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) s += g[(y * 4 + j) * N + Math.min(N - 1, Math.floor(x * 3.5) + i)]; return s / 12; }; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) edge.push(c(x + 1, y) > c(x, y) + .5 ? 1 : 0); const m = g.reduce((a, b) => a + b, 0) / g.length; return { wave, edge, col, flat: Math.sqrt(g.reduce((a, b) => a + (b - m) ** 2, 0) / g.length) };
  }
  const off = (a, b) => a.reduce((n, x, i) => n + (x !== b[i]), 0) / a.length;
  function apart(a, b) { // 0 is the same picture, 1 or more is a different one
    if (a.sum !== undefined && a.sum === b.sum && a.size === b.size) return 0; const r = Math.abs(Math.log(a.w / a.h / (b.w / b.h))); if (r > .06) return 9; let c = 0, lit = 0; const sum = v => v.reduce((x, y) => x + y, 0) + 1, ka = sum(a.p.col), kb = sum(b.p.col); for (let i = 0; i < 48; i++) { lit += Math.abs(a.p.col[i] - b.p.col[i]) / 48; c += Math.abs(a.p.col[i] / ka - b.p.col[i] / kb) * 128; } /* c forgives a brighter or darker copy */ if (Math.min(a.p.flat, b.p.flat) < 6) return lit < 2 && Math.abs(a.p.flat - b.p.flat) < 1 ? .9 : 9; /* nearly plain pictures have no pattern to compare */ return off(a.p.wave, b.p.wave) * 2 + off(a.p.edge, b.p.edge) * 1.2 + c / 60;
  }
  const LIMIT = { same: .42, like: .8 };
  function groups(list, how = 'same') { // closest pairs first; two groups join only if every photo in one is close to every photo in the other, so a long burst does not drag in strangers
    const max = LIMIT[how], n = list.length, d = new Float32Array(n * n), pairs = [], of = list.map((_, i) => i), sets = list.map((_, i) => [i]); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const v = apart(list[i], list[j]); d[i * n + j] = d[j * n + i] = v; if (v <= max) pairs.push([v, i, j]); } pairs.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of pairs) { const a = of[i], b = of[j]; if (a === b || !sets[a].every(x => sets[b].every(y => d[x * n + y] <= max * 1.25))) continue; for (const y of sets[b]) of[y] = a; sets[a].push(...sets[b]); sets[b] = []; } return sets.filter(s => s.length > 1).map(s => s.sort((a, b) => a - b));
  }
  function sharp(g, w, h) { // how crisp the edges are, from grey values; divided by brightness, which blur does not change, so a dark photo is not marked down
    let s = 0, m = 0, n = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l * l; m += g[i]; n++; } return n ? s / n / Math.max(20, m / n) ** 2 : 0;
  }
  const score = p => Math.log(p.sharp + 1e-6) + .7 * Math.log(p.w * p.h); // twice the pixels is worth about two thirds more crispness
  function best(set) { return set.reduce((a, b) => { const d = score(b) - score(a); return d > .02 || (d > -.02 && b.size > a.size) ? b : a; }); }
  function why(p, set) { const o = []; if (set.every(q => q === p || p.sharp > q.sharp * 1.05)) o.push('sharpest'); if (set.every(q => q === p || p.w * p.h > q.w * q.h)) o.push('largest'); return o.length ? 'Best: ' + o.join(' and ') : set.every(q => q.sum !== undefined && q.sum === p.sum && q.size === p.size) ? 'Exact copies: any will do' : 'Best overall'; }
  function names(list) { const had = new Set(); return list.map(n => { const [, a, e] = n.match(/^(.*?)(\.[^.]*)?$/s), b = a.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').trim() || 'photo'; let s = b + (e || ''); for (let k = 2; had.has(s.toLowerCase()); k++) s = `${b} (${k})${e || ''}`; had.add(s.toLowerCase()); return s; }); }
  return { print, apart, groups, sharp, best, why, names, LIMIT, N };
})();
if (typeof module !== 'undefined') module.exports = Twin;
