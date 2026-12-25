const Report = (() => {
  const GRID = { 1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3] };
  function lay(per, W, H, top) { // boxes on a page, in points
    const [c, r] = GRID[per], m = 40, g = 18, w = (W - m * 2 - g * (c - 1)) / c, h = (H - top - 44 - g * (r - 1)) / r; return Array.from({ length: per }, (_, i) => ({ x: m + (i % c) * (w + g), y: top + (i / c | 0) * (h + g), w, h })); }
  function lines(text, wide, max, most) { // note text cut into lines that fit; the last one ends in … if there was more
    const out = []; for (const para of text.split('\n')) { let l = ''; for (const w of para.split(/\s+/)) { const t = l ? l + ' ' + w : w; if (wide(t) <= max) { l = t; continue; } if (l) out.push(l); l = w; while (wide(l) > max) { const s = [...new Intl.Segmenter().segment(l)].map(x => x.segment); let k = s.length; while (k > 1 && wide(s.slice(0, k).join('')) > max) k--; out.push(s.slice(0, k).join('')); l = s.slice(k).join(''); if (k === s.length) break; } } out.push(l); }
    while (out.length && !out.at(-1)) out.pop(); if (out.length <= most) return out; const o = out.slice(0, most); let e = o[most - 1]; while (e && wide(e + '…') > max) e = [...e].slice(0, -1).join(''); o[most - 1] = e.trimEnd() + '…'; return o; }
  return { lay, lines };
})();
if (typeof module !== 'undefined') module.exports = Report;
