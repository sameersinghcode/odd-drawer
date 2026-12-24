const Stock = (() => {
  const num = v => { const s = String(v ?? '').replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/[,\s]/g, ''); return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Math.round(+s * 1000) / 1000 : NaN; }, key = s => s.trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
  const low = i => i.low > 0 && i.qty <= i.low, change = (i, by) => ({ ...i, qty: Math.max(0, Math.round((i.qty + by) * 1000) / 1000) });
  function read(text, by) { // CSV rows, with quotes, line breaks inside quotes, and commas, tabs or semicolons
    const t = text.replace(/^\ufeff/, ''), head = t.split('\n')[0], sep = by || ['\t', ';', ','].sort((a, b) => head.split(b).length - head.split(a).length)[0], rows = []; let r = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (x === '"') q = false; else c += x; } else if (x === '"' && !c.trim()) { q = true; c = ''; } else if (x === sep) { r.push(c); c = ''; } else if (x === '\n') { r.push(c); rows.push(r); r = []; c = ''; } else if (x !== '\r') c += x; } if (c || r.length) { r.push(c); rows.push(r); }
    return rows.map(a => a.map(v => v.trim())).filter(a => a.some(Boolean));
  }
  const HEAD = { name: /^(item|name|product|stock item|सामान|नाम)/i, qty: /^(count|qty|quantity|stock|units|pieces|pcs|मात्रा|गिनती)/i, low: /^(warn|low|min|reorder|alert)/i };
  function fromCsv(text) { // { items, skipped }. Without a heading row: name, count, warn at
    const rows = read(text); if (!rows.length) return { items: [], skipped: 0 }; const at = {}; for (const k in HEAD) at[k] = rows[0].findIndex(h => HEAD[k].test(h)); const named = at.name >= 0 && at.qty >= 0 && isNaN(num(rows[0][at.qty])); if (named) rows.shift(); else Object.assign(at, { name: 0, qty: 1, low: 2 });
    const items = []; let skipped = 0; for (const r of rows) { const name = (r[at.name] || '').replace(/^'(?=[=+\-@])/, ''), qty = num(r[at.qty]), l = num(r[at.low]); if (!name || (isNaN(qty) && r[at.qty])) skipped++; else items.push({ name, qty: qty || 0, low: l || 0 }); } return { items, skipped };
  }
  const cell = v => { const s = typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : String(v); return /[",\n\r;\t]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }; // a name like =1+1 must stay text in a spreadsheet
  const toCsv = items => '\ufeff' + [['Item', 'Count', 'Warn at'], ...items.map(i => [i.name, i.qty, i.low || ''])].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
  function merge(old, add) { const out = old.map(i => ({ ...i })), by = new Map(out.map(i => [key(i.name), i])); let fresh = 0, same = 0; for (const a of add) { const i = by.get(key(a.name)); if (i) { i.qty = a.qty; if (a.low) i.low = a.low; same++; } else { const n = { ...a }; out.push(n); by.set(key(a.name), n); fresh++; } } return { items: out, fresh, same }; }
  const find = (items, q) => { const w = key(q).split(' ').filter(Boolean); return items.filter(i => w.every(x => key(i.name).includes(x))); };
  return { num, key, low, change, read, fromCsv, toCsv, merge, find };
})();
if (typeof module !== 'undefined') module.exports = Stock;
