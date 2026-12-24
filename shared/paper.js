// Pages of text drawn as pictures, so Hindi and emoji print right everywhere, with the same words kept unseen underneath for search and copy. Needs files.js.
const Paper = (() => {
  const letters = typeof Intl !== 'undefined' && Intl.Segmenter ? (g => s => Array.from(g.segment(s), x => x.segment))(new Intl.Segmenter(undefined, { granularity: 'grapheme' })) : s => [...s];
  // Breaks text into lines no wider than width. wide(s) gives the width of a piece. Too-long words are cut between whole letters, never inside a joined one.
  function wrap(text, width, wide) {
    const out = [];
    for (const para of text.split('\n')) {
      let line = '', w = 0;
      for (const bit of para.replace(/\t/g, '    ').match(/\s+|\S+/g) || []) {
        const b = wide(bit); if (w + b <= width) { line += bit; w += b; continue; } if (/^\s/.test(bit)) { out.push(line); line = ''; w = 0; continue; }
        if (line.trim()) out.push(line.trimEnd()); line = ''; w = 0; if (b <= width) { line = bit; w = b; continue; }
        for (const ch of letters(bit)) { const k = wide(ch); if (w + k > width && line) { out.push(line); line = ''; w = 0; } line += ch; w += k; }
      }
      out.push(line.trimEnd());
    }
    return out;
  }
  let pen; const memo = new Map(); // widths of words, remembered: a long chat asks for the same ones again and again
  function wide(s, font, size) { pen ??= Files.canvas(9, 9).getContext('2d'); const f = font.replace('$', '100px'), key = f + s; let w = memo.get(key); if (w === undefined) { if (memo.size > 2e5) memo.clear(); if (pen.font0 !== f) pen.font = pen.font0 = f; memo.set(key, w = pen.measureText(s).width / 100); } return w * size; }
  // One page, everything in points from the top left. k: pixels to a point.
  function sheet(pw, ph, k = 2) {
    const cv = Files.canvas(pw * k, ph * k), c = cv.getContext('2d'), words = []; c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.scale(k, k);
    return { cv, c, words, pw, ph, text(s, x, y, font, size, col = '#111', side = 'left') { if (!s) return 0; const w = wide(s, font, size), X = side === 'right' ? x - w : side === 'center' ? x - w / 2 : x; c.font = font.replace('$', size + 'px'); c.fillStyle = col; c.fillText(s, X, y); words.push({ s, x: X, y, size, w }); return w; }, line(x, y, w, h = .7, col = '#111') { c.fillStyle = col; c.fillRect(x, y, w, h); } };
  }
  async function pdf(n, make, on = () => {}) { // make(i) draws page i. One page is held at a time
    const out = []; for (let i = 0; i < n; i++) { const p = make(i); out.push({ flat: await Files.squeeze(p.cv), w: p.cv.width, h: p.cv.height, pw: p.pw, ph: p.ph, words: p.words }); p.cv.width = 0; if (i % 5 === 4) { on(i + 1); await new Promise(r => setTimeout(r)); } } return Files.pdf(out);
  }
  return { wrap, wide, sheet, pdf, letters };
})();
if (typeof module !== 'undefined') module.exports = Paper;
