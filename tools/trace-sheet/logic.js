const Trace = (() => {
  const HI = /\p{Script=Devanagari}/u, MOST = 40, LONG = 60, MM = 72 / 25.4;
  const lines = t => t.split(/\r\n|\r|\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean), hindi = s => HI.test(s);
  // How many copies fit side by side.
  const copies = (width, w, gap) => Math.max(1, Math.floor((width + gap) / (w + gap)));
  // Splits a long line at its spaces so each part fits; a single long word is left whole.
  function fit(text, width, wide) { const out = []; let l = ''; for (const w of text.split(' ')) { if (l && wide(l + ' ' + w) > width) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } return [...out, l]; }
  // Thins a shape (1 = ink) to a line one pixel wide, down its middle. Zhang and Suen, 1984.
  function thin(src, w, h) {
    const a = src.slice(); let ink = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (a[y * w + x]) ink.push(y * w + x); for (let i = 0; i < w; i++) a[i] = a[(h - 1) * w + i] = 0; for (let i = 0; i < h; i++) a[i * w] = a[i * w + w - 1] = 0;
    for (let go = true; go;) { go = false; for (const step of [0, 1]) { const off = []; for (const p of ink) { const n = [a[p - w], a[p - w + 1], a[p + 1], a[p + w + 1], a[p + w], a[p + w - 1], a[p - 1], a[p - w - 1]]; let b = 0, t = 0; for (let i = 0; i < 8; i++) { b += n[i]; if (!n[i] && n[(i + 1) & 7]) t++; } if (b < 2 || b > 6 || t !== 1) continue; if (step ? n[0] * n[2] * n[6] || n[0] * n[4] * n[6] : n[0] * n[2] * n[4] || n[2] * n[4] * n[6]) continue; off.push(p); } if (off.length) { go = true; for (const p of off) a[p] = 0; ink = ink.filter(p => a[p]); } } }
    return a;
  }
  // Dots along the thin line, close to evenly spaced: walk the line from its ends and put a dot whenever the last ones are far enough away.
  function dots(line, w, h, gap) {
    const near = p => [p - w, p + 1, p + w, p - 1, p - w + 1, p + w + 1, p + w - 1, p - w - 1].filter(q => line[q]), all = []; for (let i = 0; i < line.length; i++) if (line[i]) all.push(i); const ends = all.filter(p => near(p).length === 1), seen = new Uint8Array(line.length), out = [], cell = new Map(), g2 = gap * gap, key = (x, y) => Math.floor(x / gap) + ',' + Math.floor(y / gap);
    const free = (x, y) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const [a, b] of cell.get(key(x + i * gap, y + j * gap)) || []) if ((a - x) ** 2 + (b - y) ** 2 < g2) return false; return true; };
    for (const s of [...ends, ...all]) { if (seen[s]) continue; const go = [s]; seen[s] = 1; while (go.length) { const p = go.pop(), x = p % w, y = (p / w) | 0; if (free(x, y)) { out.push([x, y]); const k = key(x, y); if (!cell.has(k)) cell.set(k, []); cell.get(k).push([x, y]); } for (const q of near(p).reverse()) if (!seen[q]) { seen[q] = 1; go.push(q); } } } return out;
  }
  // Rows of the sheet: for each entry, rows to trace and then empty rows. Returns pages of { e, kind, y }.
  function pages(entries, { trace, blank, row, gap, top, bottom }) { const out = []; let pg = null, y = 0; entries.forEach((e, i) => { for (let k = 0; k < trace + blank; k++) { if (!pg || y + row > bottom + .01) { out.push(pg = []); y = top; } pg.push({ e: i, kind: k < trace ? 'trace' : 'blank', first: k === 0, y }); y += row + gap; } }); return out; }
  return { lines, hindi, copies, fit, thin, dots, pages, MOST, LONG, MM };
})();
if (typeof module !== 'undefined') module.exports = Trace;
