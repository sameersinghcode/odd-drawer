// Works in the page as people see it: x from the left, y from the bottom, after the page's own rotation. at() turns that into the PDF's own points.
const Num = (() => {
  function box(b, angle = 0) { const x0 = Math.min(b.x, b.x + b.width), y0 = Math.min(b.y, b.y + b.height), w = Math.abs(b.width), h = Math.abs(b.height), rot = ((Math.round(angle / 90) * 90) % 360 + 360) % 360, side = rot % 180 !== 0; return { x0, y0, x1: x0 + w, y1: y0 + h, rot, W: side ? h : w, H: side ? w : h }; }
  const at = (p, x, y) => p.rot === 90 ? { x: p.x1 - y, y: p.y0 + x } : p.rot === 180 ? { x: p.x1 - x, y: p.y1 - y } : p.rot === 270 ? { x: p.x0 + y, y: p.y1 - x } : { x: p.x0 + x, y: p.y0 + y };
  const STYLES = { n: n => `${n}`, page: n => `Page ${n}`, of: (n, t) => `${n} of ${t}`, pageof: (n, t) => `Page ${n} of ${t}`, dash: n => `- ${n} -` };
  // i counts pages from 0. '' on pages that are skipped.
  const label = (i, pages, o) => i < o.skip || !STYLES[o.style] ? '' : STYLES[o.style](o.start + i - o.skip, o.start + pages - o.skip - 1);
  const latin = t => /^[\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2122]*$/.test(t); // what the standard PDF fonts can write; the rest is drawn as a sharp picture
  // Everything to write on one page: [{ text, size, x, y, angle, alpha, bold }], x y at the start of the baseline. wide(text, size, bold) measures.
  function marks(p, i, pages, o, wide) {
    const out = [], k = Math.max(.35, Math.min(12, Math.min(p.W, p.H) / 595)), size = o.size * k, m = 30 * k, gap = 16 * k, no = label(i, pages, o), nw = no ? wide(no, size) : 0, row = v => v === 't' ? p.H - m - size * .72 : m; // sized to the page, so a big scan and a small page look alike
    const put = (text, v, side, room) => { let s = size, w = wide(text, s); if (w > room) { s *= room / w; w = room; } out.push({ text, size: s, x: side === 'l' ? m : side === 'r' ? p.W - m - w : (p.W - w) / 2, y: row(v), angle: 0, alpha: 1, bold: false }); };
    if (no) put(no, o.pos[0], o.pos[1], p.W - 2 * m);
    if (i >= o.skip) for (const [text, v] of [[o.head, 't'], [o.foot, 'b']]) { if (!text) continue; if (!no || o.pos[0] !== v) put(text, v, 'c', p.W - 2 * m); else if (o.pos[1] === 'c') put(text, v, 'l', (p.W - nw) / 2 - m - gap); else put(text, v, o.pos[1] === 'l' ? 'r' : 'l', p.W - 2 * m - nw - gap); } // the text makes room for the number
    if (o.mark) { const a = Math.atan2(p.H, p.W), w1 = wide(o.mark, 100, true), s = Math.min(Math.hypot(p.W, p.H) * .72 / w1 * 100, Math.min(p.W, p.H) * .2), dx = -w1 * s / 200, dy = -s * .34; out.push({ text: o.mark, size: s, x: p.W / 2 + dx * Math.cos(a) - dy * Math.sin(a), y: p.H / 2 + dx * Math.sin(a) + dy * Math.cos(a), angle: a * 180 / Math.PI, alpha: .16, bold: true }); }
    return out;
  }
  const slide = (m, dx, dy) => { const a = m.angle * Math.PI / 180; return [m.x + dx * Math.cos(a) - dy * Math.sin(a), m.y + dx * Math.sin(a) + dy * Math.cos(a)]; }; // a point next to a mark, along its own slope
  return { box, at, label, latin, marks, slide, STYLES };
})();
if (typeof module !== 'undefined') module.exports = Num;
