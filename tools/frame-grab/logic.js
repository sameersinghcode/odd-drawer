const Grab = (() => {
  // How crisp a small grey picture is: blur leaves no sharp steps between neighbours.
  function sharp(g, w, h) { let s = 0, q = 0, n = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += v; q += v * v; n++; } return q / n - (s / n) ** 2; }
  const apart = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
  // frames: [{ t, sharp, tiny }]. The crispest first, skipping near copies, then back in time order.
  function best(frames, n, diff = 9) { const left = [...frames].sort((a, b) => b.sharp - a.sharp), out = []; for (let d = diff; out.length < Math.min(n, frames.length); d = d < 1 ? -1 : d * .6) { for (const f of left) if (out.length < n && !out.includes(f) && out.every(o => apart(o.tiny, f.tiny) > d)) out.push(f); if (d < 0) break; } return out.sort((a, b) => a.t - b.t); }
  return { sharp, best, apart };
})();
if (typeof module !== 'undefined') module.exports = Grab;
