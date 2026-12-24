const Fill = (() => {
  const key = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ''), PHONE = /phone|mobile|whats ?app|contact|number|cell|मोबाइल|फोन|फ़ोन|नंबर/i, BLANK = /\{([^{}\n]{1,60})\}/g;
  // rows of cells, and one that tells a phone number -> { cols, rows, headed }. A first line with a phone number in it is a person, not a heading.
  function table(all, isPhone) {
    const rows = all.map(r => r.map(c => (c || '').trim())).filter(r => r.some(Boolean)); if (!rows.length) return { cols: [], rows: [], headed: false }; const wide = Math.max(...rows.map(r => r.length)), headed = !rows[0].some(isPhone), body = headed ? rows.slice(1) : rows, hits = Array.from({ length: wide }, (_, i) => body.filter(r => isPhone(r[i] || '')).length), best = Math.max(0, ...hits); let phone = hits.findIndex((h, i) => h && h === best && PHONE.test(headed ? rows[0][i] || '' : '')); if (phone < 0) phone = best ? hits.indexOf(best) : headed ? rows[0].findIndex(c => PHONE.test(c)) : -1;
    const had = new Map(); let named = false; const cols = Array.from({ length: wide }, (_, i) => { let n = headed ? rows[0][i] || `column ${i + 1}` : i === phone ? 'phone' : named ? `column ${i + 1}` : (named = true, 'name'); const k = key(n) || n, t = (had.get(k) || 0) + 1; had.set(k, t); if (t > 1) n += ` ${t}`; return n; }); return { cols, headed, phone, rows: body.map(r => Array.from({ length: wide }, (_, i) => r[i] || '')) };
  }
  const blanks = t => [...new Set([...t.matchAll(BLANK)].map(m => m[1].trim()))];
  const unknown = (t, cols) => { const have = new Set(cols.map(key)); return blanks(t).filter(b => !have.has(key(b))); };
  function fill(t, cols, row) { // a blank with nothing to put in it stays visible and is reported, never sent as a gap
    const at = new Map(cols.map((c, i) => [key(c), i])), missing = []; const text = t.replace(BLANK, (m, n) => { const v = row[at.get(key(n))]; if (v) return v; if (!missing.includes(n.trim())) missing.push(n.trim()); return m; }); return { text, missing };
  }
  const link = (p, text) => `https://wa.me/${p.code}${p.num}?text=${encodeURIComponent(text.toWellFormed ? text.toWellFormed() : text)}`;
  return { key, table, blanks, unknown, fill, link };
})();
if (typeof module !== 'undefined') module.exports = Fill;
