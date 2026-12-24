const Fill = (() => {
  const HEAD = /^(full |guest |student |participant |employee |candidate )?(name|names|naam|नाम)$/i;
  // Pasted lines or CSV rows. rows: from Stock.read. Returns { cols, names(col) }, cols is empty for a plain list.
  function list(text, read) {
    const lines = text.replace(/^\ufeff/, '').split(/\r?\n/).map(s => s.trim()).filter(Boolean), rows = read(text), n = rows[0]?.length || 0, table = n > 1 && rows.every(r => r.length === n) && rows.length > 1, at = table ? rows[0].findIndex(h => HEAD.test(h)) : -1; // "Rao, MD" on one line only is a name, not a table
    if (!table) return { cols: [], best: -1, names: () => (HEAD.test(lines[0] || '') ? lines.slice(1) : lines).map(s => s.replace(/^"(.*)"$/, '$1')) };
    const head = at >= 0; return { cols: rows[0].map((h, i) => head ? h || `Column ${i + 1}` : `Column ${i + 1}: ${h}`), best: Math.max(0, at), names: c => (head ? rows.slice(1) : rows).map(r => (c < 0 ? r.filter(Boolean).join(', ') : r[c]).trim()).filter(Boolean) };
  }
  const shrink = (w, room) => w > room ? room / w : 1;
  // Safe, different file names in order: 01 Asha.png
  const files = (names, ext) => { const d = String(names.length).length; return names.map((n, i) => `${String(i + 1).padStart(Math.max(2, d), '0')} ${n.normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 60) || 'name'}.${ext}`); };
  // Left edge and anchor for the text inside its box. All in pixels of the picture.
  const place = (b, W, H, w) => ({ x: (b.x + (b.align === 'left' ? -b.w / 2 : b.align === 'right' ? b.w / 2 : 0)) * W - (b.align === 'left' ? 0 : b.align === 'right' ? w : w / 2), y: b.y * H });
  const page = (w, h) => { const k = 841.89 / Math.max(w, h); return [w * k, h * k]; }; // the long side of A4
  return { list, shrink, files, place, page };
})();
if (typeof module !== 'undefined') module.exports = Fill;
