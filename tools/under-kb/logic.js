const KB = (() => {
  // size(scale, quality) => Promise<bytes>. Finds the best quality that fits, and only shrinks the picture when quality alone is not enough.
  async function best(size, max, fixed, low = .5) {
    let s = 1; for (let k = 0; k < 24; k++) { if (await size(s, .95) <= max) return { s, q: .95 }; const floor = fixed ? .02 : low, f = await size(s, floor); if (f <= max) { let a = floor, b = .95; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; (await size(s, m)) <= max ? (a = m) : (b = m); } return { s, q: a }; } if (fixed) return null; s *= Math.max(.5, Math.min(.92, Math.sqrt(max / f) * .98)); } return null;
  }
  return { best };
})();
if (typeof module !== 'undefined') module.exports = KB;
