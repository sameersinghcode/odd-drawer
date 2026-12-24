// Notes to cards, cards to sheets that match front and back, and a practice round that brings the missed ones back.
const Flash = (() => {
  const HEAD = [/^(question|front|term|word|q|prompt|प्रश्न|सवाल|शब्द)s?$/i, /^(answer|back|definition|meaning|a|translation|उत्तर|जवाब|अर्थ)s?$/i], MAX = 500, squash = s => s.replace(/\s+/g, ' ').trim();
  function split(line) { // tab, then a dash with spaces round it, then = and last a colon
    const cut = m => [line.slice(0, m.index), line.slice(m.index + m[0].length)], tab = /\t+/.exec(line), dash = /\s[-–—]+\s/.exec(line), is = /\s=+\s|=+/.exec(line);
    if (tab) return cut(tab); if (dash && !(is && /\d\s*$/.test(line.slice(0, dash.index)) && /^\d/.test(line.slice(dash.index + dash[0].length)))) return cut(dash); if (is) return cut(is); const colon = /\s*:\s+/.exec(line); return colon ? cut(colon) : null; // 9 - 4 = 5 is a sum, so it is split at =
  }
  function read(text) { // { cards: [{ q, a }], bad: line numbers, over }
    const cards = [], bad = []; let over = 0; text.normalize('NFC').split(/\r?\n/).forEach((l, i) => { if (!l.trim()) return; const p = split(l.replace(/^ +| +$/g, ''))?.map(squash); if (!p || !p[0] || !p[1]) return bad.push(i + 1); if (cards.length < MAX) cards.push({ q: p[0], a: p[1] }); else over++; }); return { cards, bad, over };
  }
  // Rows of a sheet as lines for the box. Uses columns called question and answer if there are any, or else the first two.
  function lines(rows) {
    const h = rows[0] || [], at = HEAD.map(re => h.findIndex(c => re.test(c.trim()))), named = at[0] >= 0 && at[1] >= 0, [q, a] = named ? at : [0, 1]; let lost = 0; const out = [];
    for (const r of named ? rows.slice(1) : rows) { const x = squash(r[q] || '').replace(/^'(?=[=+\-@])/, ''), y = squash(r[a] || '').replace(/^'(?=[=+\-@])/, ''); if (x && y) out.push(split(x + ' - ' + y)?.[0].trim() === x ? `${x} - ${y}` : `${x}\t${y}`); else if (x || y) lost++; } return { text: out.join('\n'), lost, count: out.length };
  }
  const GRID = { 4: [2, 2], 8: [2, 4], 12: [3, 4] }, EDGE = 24;
  // Where card i sits on its page. Turned over on the long edge, left becomes right, so the back runs the other way across.
  function spot(i, per, back) { const [c, r] = GRID[per], n = i % per, x = n % c; return { page: Math.floor(i / per), col: back ? c - 1 - x : x, row: Math.floor(n / c) }; }
  const box = (W, H, per, s) => { const [c, r] = GRID[per], w = (W - 2 * EDGE) / c, h = (H - 2 * EDGE) / r; return { x: EDGE + s.col * w, y: EDGE + s.row * h, w, h }; };
  // The largest letters that fit. wrap(text, width, size) gives the lines. ok is false when even the smallest will not do.
  function fit(text, w, h, wrap, top = 30, low = 7) { for (let s = top; ; s = Math.max(low, s - 1)) { const l = wrap(text, w, s); if (l.length * s * 1.4 <= h) return { size: s, lines: l, ok: true }; if (s <= low) return { size: s, lines: l.slice(0, Math.floor(h / s / 1.4)), ok: false }; } }
  const start = (list, rnd = Math.random) => { const q = [...list]; for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } return { queue: q, total: q.length, missed: [] }; };
  function answer(s, ok) { const [i, ...rest] = s.queue; if (ok) return { ...s, queue: rest }; const k = Math.min(3, rest.length); return { ...s, queue: [...rest.slice(0, k), i, ...rest.slice(k)], missed: s.missed.includes(i) ? s.missed : [...s.missed, i] }; } // a missed card comes back three cards later
  return { read, lines, split, spot, box, fit, start, answer, GRID, EDGE, MAX };
})();
if (typeof module !== 'undefined') module.exports = Flash;
