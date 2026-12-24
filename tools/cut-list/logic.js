// Lengths to cut and the length you can buy, to the fewest pieces of stock. Every length is a whole number of nanometres, so mm and 1/64 inch are both exact.
const Cut = (() => {
  const U = { mm: 1e6, cm: 1e7, m: 1e9, in: 25.4e6, ft: 304.8e6 }, MAX = 1000, FR = { '¼': '1/4', '½': '1/2', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' };
  const NUM = '\\d+(?:\\s+|-)\\d+/\\d+|\\d+/\\d+|\\d{1,3}(?:,\\d{3})+(?!\\d)(?:\\.\\d+)?|\\d+(?:\\.\\d+)?|\\.\\d+', UNIT = 'mm|millimet(?:er|re)s?|cm|centimet(?:er|re)s?|m|met(?:er|re)s?|inch(?:es)?|in|ft|feet|foot|"|\'';
  const clean = s => String(s).normalize('NFC').replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/[¼½¾⅛⅜⅝⅞]/g, c => ' ' + FR[c]).replace(/''|[”“″]/g, '"').replace(/[’‘′]/g, "'").replace(/[×✕✖*]/g, 'x').replace(/ /g, ' ').trim();
  const unit = s => { s = s.toLowerCase(); return s === '"' || s.startsWith('in') ? 'in' : s === "'" || s.startsWith('f') ? 'ft' : s === 'mm' || s.startsWith('milli') ? 'mm' : s === 'cm' || s.startsWith('centi') ? 'cm' : 'm'; };
  const value = s => { const p = s.replace(/,/g, '').split(/[\s-]+/); return p.reduce((n, x) => { const [a, b] = x.split('/'); return n + (b === undefined ? +a : +a / +b); }, 0); };
  const ONE = new RegExp(`^\\s*(${NUM})\\s*(${UNIT})?(?!(?!x\\s*\\d)[\\p{L}\\d./])`, 'iu');
  // The length at the front of some text: 720, 72.5 cm, 8 ft 6 in, 30 1/2", 1 m 20 cm. A number with no unit takes the one chosen on the page.
  function length(s, by) {
    let m = ONE.exec(s); if (!m) return null; let u = m[2] ? unit(m[2]) : by, v = value(m[1]) * U[u], at = m[0].length; const said = !!m[2];
    while (said && (m = ONE.exec(s.slice(at))) && m[2] && U[unit(m[2])] < U[u]) { u = unit(m[2]); v += value(m[1]) * U[u]; at += m[0].length; }
    return isFinite(v) ? { v: Math.round(v), rest: s.slice(at), said } : null;
  }
  const whole = (s, by) => { const l = length(clean(s).replace(/^(\d+)\s*'\s*(\d+(?:\.\d+)?)$/, '$1 ft $2 in'), by); // 10'6 on its own is feet and inches
    return l && !l.rest.trim() ? l.v : NaN; };
  const COUNT = new RegExp(`^\\s*(?:x|,|;|\\t)\\s*(\\d+)(?![\\d./])(?!\\s*(?:${UNIT})(?![\\p{L}]))\\s*(?:pcs?|pieces?|nos?)?(?![\\p{L}])`, 'iu'), tidy = s => s.replace(/^[\s,;:\-–]+|[\s,;]+$/g, '').slice(0, 40);
  function sized(s, by) {
    const two = /^\s*(\d+)\s*x\s*(.+)$/i.exec(s), l = length(s, by); if (!l) return null;
    if (two && !l.said) { const b = length(two[2], by); if (b?.said && !/^\s*x/i.test(b.rest)) return { len: b.v, n: +two[1], name: tidy(b.rest) }; } // 4 x 720 mm
    const c = COUNT.exec(l.rest), name = tidy(c ? l.rest.slice(c[0].length) : l.rest); if (/^x(?![\p{L}])/iu.test(name) || (!c && /^\d/.test(name)) || /(?:^|[\s\d])x\s*\d|[,;]\s*\d/i.test(name)) return null; return { len: l.v, n: c ? +c[1] : 1, name };
  }
  function line(text, by) { const s = clean(text), a = sized(s, by); if (a) return a; for (const m of s.matchAll(/\t|,|;|:|=|\s[-–]\s/g)) { const b = /\p{L}/u.test(s.slice(0, m.index)) && sized(s.slice(m.index + m[0].length), by); if (b) return { ...b, name: b.name ? `${tidy(s.slice(0, m.index))}, ${b.name}` : tidy(s.slice(0, m.index)) }; } return null; }
  function read(text, by, stock) { // { pieces, bad }
    const pieces = [], bad = []; let all = 0; text.split(/\r?\n/).forEach((t, i) => {
      if (!t.trim()) return; const p = line(t, by), no = why => bad.push(`Line ${i + 1}: ${why}`); if (!p) return no('write the length, then how many, like 720 x 4 Leg.'); if (!(p.len > 0)) return no('the length must be more than zero.'); if (!p.n) return no('how many must be 1 or more.');
      if (p.len > stock) return no(`${say(p.len, by)} is longer than the stock, ${say(stock, by)}.`); if ((all += p.n) > MAX) { all -= p.n; return no(`${p.n} pieces takes this over ${MAX} pieces. Write the length first, then how many.`); }
      const same = pieces.find(q => q.len === p.len && q.name === p.name); if (same) same.n += p.n; else pieces.push(p);
    });
    pieces.sort((a, b) => b.len - a.len); pieces.forEach((p, i) => (p.key = letter(i))); return { pieces, bad };
  }
  const letter = i => (i >= 26 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
  const gcd = (a, b) => b ? gcd(b, a % b) : a, trim = (n, d) => String(+n.toFixed(d));
  function inches(v) { const n = v / (U.in / 64), k = Math.round(n); if (Math.abs(n - k) > .001) return trim(v / U.in, 2); const w = Math.floor(k / 64), r = k % 64, g = gcd(r, 64); return r ? `${w ? w + ' ' : ''}${r / g}/${64 / g}` : String(w); }
  function say(v, by) { if (by === 'mm') return trim(v / U.mm, 1) + ' mm'; if (by === 'cm') return trim(v / U.cm, 2) + ' cm'; if (by === 'm') return trim(v / U.m, 3) + ' m'; if (by === 'in') return inches(v) + ' in'; let f = Math.floor(v / U.ft), r = inches(v - f * U.ft); if (r === '12') { f++; r = '0'; } return !f ? r + ' in' : r === '0' ? f + ' ft' : `${f} ft ${r} in`; }

  // Packs widths w (largest first, n of each) into bins of size C. Largest first into the first bin with room, then a search for a plan with fewer bins.
  function floor(w, n, C) { // no plan can use fewer bins than this (Martello and Toth, 1990)
    let best = Math.ceil(w.reduce((s, x, i) => s + x * n[i], 0) / C); for (const K of [0, ...w.filter(x => x * 2 <= C)]) { let a = 0, b = 0, sb = 0, sc = 0; w.forEach((x, i) => { if (x > C - K) a += n[i]; else if (x * 2 > C) { b += n[i]; sb += x * n[i]; } else if (x >= K) sc += x * n[i]; }); best = Math.max(best, a + b + Math.max(0, Math.ceil((sc - (b * C - sb)) / C))); } return best;
  }
  function first(w, n, C) { const bins = []; w.forEach((x, i) => { for (let k = 0; k < n[i]; k++) { let b = bins.find(b => b.room >= x); if (!b) bins.push(b = { room: C, has: [] }); b.room -= x; b.has.push(i); } }); return bins.map(b => b.has); }
  function search(w, n0, C, k, steps) { // a plan with k bins, null if there is none, undefined if it ran out of steps
    const n = [...n0], out = [], dead = new Set(); let out_ = false;
    const next = (left, slack) => { const i = n.findIndex(x => x > 0); if (i < 0) return true; if (!left) return false; const key = left + ':' + n.join(); if (dead.has(key)) return false; n[i]--; const has = [i], ok = fill(i, C - w[i], has, left, slack); if (!ok) { n[i]++; if (!out_) dead.add(key); } return ok; };
    const fill = (from, room, has, left, slack) => {
      if (--steps < 0) { out_ = true; return false; }
      for (let j = from; j < w.length; j++) if (n[j] && w[j] <= room) { n[j]--; has.push(j); if (fill(j, room - w[j], has, left, slack)) return true; has.pop(); n[j]++; if (out_) return false; }
      if (room > slack || w.some((x, j) => n[j] && x <= room)) return false; out.push([...has]); if (next(left - 1, slack - room)) return true; out.pop(); return false; // a bin with room for one more piece is never better
    };
    const ok = next(k, k * C - w.reduce((s, x, i) => s + x * n[i], 0)); return ok ? out : out_ ? undefined : null;
  }
  function pack(w, n, C) { let best = first(w, n, C), sure = true; const low = floor(w, n, C); if (best.length > low && best.length <= 200 && w.length <= 60) for (let k = low; k < best.length; k++) { const r = search(w, n, C, k, 3e5); if (r) { best = r; break; } if (r === undefined) sure = false; } else sure = best.length === low; return { bins: best, sure, low }; } // shortcut: past 200 stock pieces only the quick plan is made; needs a worker to go further
  // n pieces need n-1 cuts between them; a blade that runs off the end of the stock costs nothing.
  function plan(pieces, stock, blade) {
    const lens = [...new Set(pieces.map(p => p.len))], pool = lens.map(l => pieces.filter(p => p.len === l).flatMap(p => Array(p.n).fill(p))), r = pack(lens.map(l => l + blade), pool.map(p => p.length), stock + blade), bars = [];
    for (const b of r.bins) { const has = b.map(i => pool[i].shift()), used = has.reduce((s, p) => s + p.len, 0), left = Math.max(0, stock - used - blade * has.length), id = has.map(p => p.key).join(' '), same = bars.find(x => x.id === id); if (same) same.n++; else bars.push({ id, has, n: 1, used, left, dust: stock - used - left }); }
    const sum = k => bars.reduce((s, b) => s + b[k] * b.n, 0); return { bars, count: r.bins.length, sure: r.sure, low: r.low, used: sum('used'), left: sum('left'), dust: sum('dust') };
  }
  return { U, length, whole, line, read, say, plan, pack, floor };
})();
if (typeof module !== 'undefined') module.exports = Cut;
