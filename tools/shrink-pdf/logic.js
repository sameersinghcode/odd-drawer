const Shrink = (() => {
  const STEPS = Array.from({ length: 30 }, (_, i) => [Math.round(200 * (42 / 200) ** (i / 29)), +(.86 - .56 * i / 29).toFixed(3)]); // [dots per inch, JPG quality], best first
  // The best step whose result fits. make(step) => { size }. Each miss halves what is left to try.
  async function best(make, limit) { let lo = 0, hi = STEPS.length - 1, ok = null; while (lo <= hi) { const m = (lo + hi) >> 1, r = await make(STEPS[m]); if (r.size <= limit) { ok = r; hi = m - 1; } else lo = m + 1; } return ok; }
  return { STEPS, best };
})();
if (typeof module !== 'undefined') module.exports = Shrink;
