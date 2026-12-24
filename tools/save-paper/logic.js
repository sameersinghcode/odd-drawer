// Several pages on one sheet of paper. All sizes in points, x from the left and y from the bottom.
const Nup = (() => {
  const EDGE = 22, GAP = 12, NOTE = 13, SHAPES = { 2: [[1, 2], [2, 1]], 4: [[2, 2]], 6: [[2, 3], [3, 2]], 9: [[3, 3]] }; // across, down. EDGE: most printers cannot print closer to the side
  const cell = (W, H, [c, r]) => [(W - 2 * EDGE - (c - 1) * GAP) / c, (H - 2 * EDGE - (r - 1) * GAP) / r], scale = (p, w, h, note) => Math.min(w / p.W, (h - (note ? NOTE : 0)) / p.H);
  // Paper upright or on its side, and the shape of the grid: whichever makes the pages largest over the whole file. pages: [{ W, H }] as seen.
  function plan(pages, per, [S, L], note) {
    let best = null; for (const [W, H] of [[S, L], [L, S]]) for (const shape of SHAPES[per]) { const [w, h] = cell(W, H, shape); let k = 0; for (const p of pages) k += scale(p, w, h, note); if (!best || k > best.k + 1e-6) best = { k, W, H, shape, w, h, note, per }; }
    return { ...best, k: best.k / pages.length, sheets: Math.ceil(pages.length / per) };
  }
  // Where page i goes: left to right, then down. note is the middle of the line for its number.
  function spot(g, i, p) {
    const n = i % g.per, x0 = EDGE + n % g.shape[0] * (g.w + GAP), top = g.H - EDGE - Math.floor(n / g.shape[0]) * (g.h + GAP), k = scale(p, g.w, g.h, g.note), w = p.W * k, h = p.H * k, x = x0 + (g.w - w) / 2, y = top - (g.h - (g.note ? NOTE : 0) - h) / 2 - h;
    return { sheet: Math.floor(i / g.per), k, x, y, w, h, note: [x + w / 2, y - NOTE + 3.5] };
  }
  return { plan, spot };
})();
if (typeof module !== 'undefined') module.exports = Nup;
