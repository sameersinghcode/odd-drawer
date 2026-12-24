const Measure = (() => {
  const SIZES = { a4: ['A4 sheet', 29.7, 21], letter: ['Letter sheet', 27.94, 21.59], card: ['Bank card', 8.56, 5.398] }, IN = 2.54; // long side, short side, in cm
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // corners: top left, top right, bottom right, bottom left of a w by h rectangle, in pixels. Returns a function from a pixel to its place on that flat surface, in the units of w and h, or null near and past the horizon.
  function plane([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], w, h) {
    const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, a = x1 - x2, b = x3 - x2, c = y1 - y2, d = y3 - y2, D = a * d - b * c || 1e-9, g = (sx * d - b * sy) / D, k = (a * sy - sx * c) / D;
    const A = [x1 - x0 + g * x1, x3 - x0 + k * x3, x0], B = [y1 - y0 + g * y1, y3 - y0 + k * y3, y0], C = [g, k, 1], [U, V, Z] = [0, 1, 2].map(i => { const j = (i + 1) % 3, l = (i + 2) % 3; return [B[j] * C[l] - B[l] * C[j], C[j] * A[l] - C[l] * A[j], A[j] * B[l] - A[l] * B[j]]; }); // the inverse of the matrix A, B, C
    const mid = [[x0, y0], [x1, y1], [x2, y2], [x3, y3]].reduce((s, p) => s + dot(Z, [...p, 1]), 0) / 4;
    return ([x, y]) => { const p = [x, y, 1], q = dot(Z, p); return q / mid < .03 ? null : [w * dot(U, p) / q, h * dot(V, p) / q]; };
  }
  const flat = ([a, b], n) => { const k = n / (dist(a, b) || 1e-9); return ([x, y]) => [x * k, y * k]; }; // one known length: right only when the photo was taken straight on
  // A four-sided shape that crosses itself or folds inward is not a rectangle seen in a photo.
  const fair = c => { const s = c.map((p, i) => { const q = c[(i + 1) % 4], r = c[(i + 2) % 4]; return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]); }); return s.every(v => v > 1) || s.every(v => v < -1); };
  // Is the top side of the rectangle its long side? Works out the true shape for a usual phone lens, so a sheet lying far away is not misread.
  function across(c, W, H) { const f = .78 * Math.max(W, H), [a, b, e, d] = c.map(([x, y]) => [(x - W / 2) / f, (y - H / 2) / f, 1]), ae = cross(a, e), k = dot(ae, d) / dot(cross(b, e), d), q = dot(ae, b) / dot(cross(d, e), b), n = b.map((v, i) => k * v - a[i]), m = d.map((v, i) => q * v - a[i]); return Math.hypot(...n) > Math.hypot(...m); }
  // known: { c, w, h } or { c: [p, q], n }. slip: how many pixels a dot may be off. Returns the length and how far it could be out.
  const map = k => k.n ? flat(k.c, k.n) : plane(k.c, k.w, k.h), span = (k, l) => { const f = map(k), [a, b] = l.map(f); return a && b ? dist(a, b) : null; };
  function length(k, line, slip) { const n = span(k, line); if (n === null) return null; let s = 0; const nudge = (l, i, j) => l.map((p, q) => q === i ? p.map((v, r) => r === j ? v + slip : v) : p); for (let j = 0; j < 2; j++) { k.c.forEach((_, i) => { const v = span({ ...k, c: nudge(k.c, i, j) }, line); s += v === null ? Infinity : (v - n) ** 2; }); line.forEach((_, i) => { const v = span(k, nudge(line, i, j)); s += v === null ? Infinity : (v - n) ** 2; }); } return { n, off: Math.sqrt(s) }; }
  function show(cm, unit) { if (unit === 'cm') return `${cm.toFixed(1)} cm`; const t = Math.round(cm / IN * 10) / 10; if (unit === 'in' || t < 12) return `${t.toFixed(1)} in`; const f = Math.floor((t + 1e-9) / 12); return `${f} ft ${Math.abs(t - f * 12).toFixed(1)} in`; }
  const PER = { cm: 1, in: IN, ft: IN * 12 };
  return { SIZES, PER, plane, flat, fair, across, length, show };
})();
if (typeof module !== 'undefined') module.exports = Measure;
