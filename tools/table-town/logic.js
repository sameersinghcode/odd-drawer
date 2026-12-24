const town = {
  MAX: 150,
  num(s) { // "₹1,20,000", "$4.5k", "(300)", "12%" -> number, or NaN
    s = String(s).trim(); if (!s) return NaN;
    const neg = /^\(.*\)$/.test(s) || /^[^\d]*[-−]/.test(s), m = s.replace(/[,\s()]/g, '').match(/^[-−]?(?:[₹$€£]|Rs\.?|INR|USD)?[-−]?(\d*\.?\d+)(k|m|b|l|lakh|cr|crore)?%?$/i);
    if (!m) return NaN;
    const x = { k: 1e3, m: 1e6, b: 1e9, l: 1e5, lakh: 1e5, cr: 1e7, crore: 1e7 }[(m[2] || '').toLowerCase()] || 1;
    return (neg ? -1 : 1) * m[1] * x;
  },
  cells(line, d) { // one delimited line, quotes respected
    const out = []; let c = '', q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i]; if (ch === '"') { if (q && line[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (ch === d && !q) { out.push(c.trim()); c = ''; } else c += ch; }
    out.push(c.trim()); return out;
  },
  parse(text) {
    const raw = text.split(/\r?\n/).filter(l => l.trim()); if (!raw.length) return { heads: [], rows: [], nums: [] };
    const d = raw.some(l => l.includes('\t')) ? '\t' : raw.some(l => l.includes(';')) && !raw[0].includes(',') ? ';' : ',';
    let rows = raw.map(l => town.cells(l, d)); const w = Math.max(...rows.map(r => r.length));
    const isNum = c => { const v = rows.slice(1).map(r => r[c]).filter(Boolean); return v.length > 0 && v.filter(x => !isNaN(town.num(x))).length >= v.length * .7; };
    let nums = [...Array(w).keys()].filter(isNum), heads;
    if (rows.length > 1 && nums.length && nums.every(c => isNaN(town.num(rows[0][c] ?? '')))) heads = rows.shift(); else heads = [...Array(w).keys()].map(i => 'Column ' + (i + 1));
    if (rows.length === 1 && !nums.length) nums = [...Array(w).keys()].filter(c => !isNaN(town.num(rows[0][c] ?? '')));
    return { heads: [...Array(w).keys()].map(i => heads[i] || 'Column ' + (i + 1)), rows, nums };
  },
  // a label column is the first one that is not numeric
  label: t => [...t.heads.keys()].find(c => !t.nums.includes(c)) ?? -1,
  lots(t, col) {
    const lc = town.label(t);
    return t.rows.map((r, i) => ({ name: (lc >= 0 && r[lc]) || 'Row ' + (i + 1), v: town.num(r[col] ?? ''), text: r[col] })).filter(b => !isNaN(b.v)).sort((a, b) => b.v - a.v);
  },
  spiral(n) { // biggest building in the middle of town, the rest around it
    const out = []; let x = 0, y = 0, dx = 1, dy = 0, run = 1, left = 1, turns = 0;
    while (out.length < n) { out.push([x, y]); x += dx; y += dy; if (!--left) { [dx, dy] = [-dy, dx]; if (++turns % 2 === 0) run++; left = run; } }
    return out;
  },
};
if (typeof module !== 'undefined') module.exports = town;
