const Seats = (() => {
  // One guest a line: "name, group", or a line ending in ":" that names the group for the lines below it. Every guest gets a key that stays the same while the list is edited.
  function parse(text) {
    const out = [], seen = new Map(); let under = ''; for (const [i, raw] of text.split(/\r?\n/).entries()) { const s = raw.normalize('NFC').replace(/^\s*(?:[-•*·]|\d{1,4}[.)])\s+/, '').trim(); if (!s) { under = ''; continue; } if (/[:：]$/.test(s) && !/[,\t;]/.test(s)) { under = s.slice(0, -1).trim(); continue; }
      const p = s.split(/[,\t;]/).map(v => v.trim().replace(/\s+/g, ' ')), name = p[0] || p.find(Boolean); if (!name) continue; const group = p[0] ? p.slice(1).filter(Boolean).join(', ') || under : under; if (!i && /^(guest ?names?|names?|guests?|नाम)$/i.test(name) && (!group || /group|family|side|table|परिवार/i.test(group))) continue;
      const k = `${name}|${group}`.toLowerCase(), n = (seen.get(k) || 0) + 1; seen.set(k, n); out.push({ id: `${k}|${n}`, name: name.slice(0, 80), group: group.slice(0, 80) }); } return out;
  }
  const twins = g => { const n = new Map(); for (const x of g) n.set(x.name.toLowerCase(), [...(n.get(x.name.toLowerCase()) || []), x.name]); return [...n.values()].filter(v => v.length > 1).map(v => v[0]); };
  // guests: [{ id, group }], caps: seats at each table, kept: Map id -> table for people who must stay. Returns Map id -> table, or -1 with no seat left.
  function seat(guests, caps, kept = new Map()) {
    const at = new Map(), free = [...caps], near = new Map(); for (const g of guests) { const t = kept.get(g.id); if (t >= 0 && t < caps.length) { at.set(g.id, t); free[t]--; if (g.group) near.set(g.group.toLowerCase(), t); } }
    const by = new Map(); for (const g of guests) if (!at.has(g.id)) { const k = g.group ? g.group.toLowerCase() : '\0' + g.id; by.has(k) ? by.get(k).push(g.id) : by.set(k, [g.id]); } const all = [...by].map(([k, ids]) => ({ ids, home: near.get(k) })).sort((a, b) => b.ids.length - a.ids.length);
    const fit = (f, n) => { let b = -1; f.forEach((v, i) => { if (v >= n && (b < 0 || v < f[b])) b = i; }); return b; }, most = f => f.reduce((b, v, i) => v > f[b] ? i : b, 0);
    function run(order) { const f = [...free], got = [], late = []; let cuts = 0; const put = (ids, t) => { ids.forEach(id => got.push([id, t])); f[t] -= ids.length; }, big = Math.max(0, ...f), slice = ids => { let n = 0; while (ids.length) { const t = fit(f, ids.length); if (t >= 0) { put(ids, t); break; } const m = most(f); if (f[m] <= 0) { ids.forEach(id => got.push([id, -1])); break; } const c = ids.slice(0, f[m]); ids = ids.slice(c.length); put(c, m); n++; } return n; };
      for (const { ids, home } of order) { if (home >= 0 && f[home] >= ids.length) put(ids, home); else if (ids.length > big) cuts += slice(ids); else { const t = fit(f, ids.length); if (t >= 0) put(ids, t); else late.push(ids); } } for (const ids of late) cuts += slice(ids); return { got, cuts }; }
    let best = run(all), s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 80 && best.cuts; i++) { const r = run(all.map(x => [x.ids.length + rnd() * 3 * (1 + i % 4), x]).sort((a, b) => b[0] - a[0]).map(x => x[1])); if (r.cuts < best.cuts) best = r; } // a few other orders, in case one keeps more groups whole
    for (const [id, t] of best.got) at.set(id, t); return at;
  }
  const split = (guests, at) => { const g = new Map(); for (const x of guests) if (x.group && at.get(x.id) >= 0) { const k = x.group.toLowerCase(); g.has(k) ? g.get(k).t.add(at.get(x.id)) : g.set(k, { name: x.group, t: new Set([at.get(x.id)]) }); } return [...g.values()].filter(v => v.t.size > 1).map(v => v.name); };
  const abc = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }), sorted = g => [...g].sort((a, b) => abc.compare(a.name, b.name) || abc.compare(a.group, b.group));
  // A spreadsheet to lines: finds the name and group columns by their headings, or takes the first two.
  function lines(rows) { const h = (rows[0] || []).map(c => String(c).trim().toLowerCase()), n = h.findIndex(c => /^(full |guest |first )?names?$|^guests?$|^नाम$/.test(c)), g = h.findIndex(c => /group|family|household|side|party|परिवार/.test(c)), last = h.findIndex(c => /^(last |sur) ?name$|^surname$|^last name$/.test(c)), ok = n >= 0, say = c => String(c ?? '').replace(/[,;\s]+/g, ' ').trim(); return rows.slice(ok ? 1 : 0).map(r => { const name = [say(r[ok ? n : 0]), ok && last >= 0 && last !== n ? say(r[last]) : ''].filter(Boolean).join(' '), grp = say(r[ok ? g : 1]); return name && (grp ? `${name}, ${grp}` : name); }).filter(Boolean); }
  return { parse, twins, seat, split, sorted, lines };
})();
if (typeof module !== 'undefined') module.exports = Seats;
