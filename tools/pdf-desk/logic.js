const Pages = (() => {
  // "1-3, 7, 10-" with 12 pages => 1 2 3 7 10 11 12 as positions from 0, in the order typed. null when it makes no sense.
  function read(t, n) { const out = []; for (const p of t.replace(/\s*[-–]\s*/g, '-').split(/[,;\s]+/).filter(Boolean)) { const m = p.match(/^(\d+)(?:(-)(\d*))?$/); if (!m) return null; const a = +m[1], b = m[2] ? (m[3] ? +m[3] : n) : a; if (a < 1 || b < 1 || a > n || b > n) return null; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) if (!out.includes(i - 1)) out.push(i - 1); } return out.length ? out : null; }
  return { read };
})();
if (typeof module !== 'undefined') module.exports = Pages;
