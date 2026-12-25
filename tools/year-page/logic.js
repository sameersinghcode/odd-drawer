const Year = (() => {
  const M = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mon = s => { const k = s.toLowerCase(), i = M.indexOf(k.slice(0, 3)); return i >= 0 && (k.length === 3 || FULL[i].toLowerCase() === k || k === 'sept') ? i : -1; }, len = (y, m) => new Date(y, m + 1, 0).getDate(), ok = (y, m, d) => m >= 0 && m < 12 && d >= 1 && d <= len(y, m);
  const O = '(?:st|nd|rd|th)?', D = `(\\d{1,2})${O}`, W = '([a-z]{3,9})\\.?', TO = '\\s*(?:-|–|—|to)\\s*', END = '(?![\\p{L}\\p{N}])[\\s:,–—-]*(.*)$', re = s => new RegExp('^' + s + END, 'iu');
  const LONG = re(`${D}\\s+${W}${TO}${D}\\s+${W}`), SPAN = re(`${D}${TO}${D}\\s+${W}`), ONE = re(`${D}\\s+${W}`), US = re(`${W}\\s+${D}(?:${TO}${D})?`), ISO = re('(\\d{4})-(\\d{1,2})-(\\d{1,2})'), SL = re('(\\d{1,2})[/.](\\d{1,2})(?:[/.](\\d{4}|\\d{2}))?');
  function line(s, y) { // { a: [m, d], b: [m, d], note, year } or null
    let m; const one = (mm, d, note, year = y) => ok(year, mm, d) ? { a: [mm, d], b: [mm, d], note, year } : null, own = r => { const k = r && r.note.match(/^((?:19|20)\d\d)(?!\d)[\s:,–—-]*(.*)$/); return k ? { ...r, year: +k[1], note: k[2] } : r; };
    if (m = s.match(ISO)) return one(m[2] - 1, +m[3], m[4], +m[1]); if (m = s.match(SL)) return one(m[2] - 1, +m[1], m[4], m[3] ? +m[3] + (m[3].length === 2 ? 2000 : 0) : y);
    if ((m = s.match(LONG)) && mon(m[2]) >= 0 && mon(m[4]) >= 0) { const a = [mon(m[2]), +m[1]], b = [mon(m[4]), +m[3]]; return ok(y, ...a) && ok(y, ...b) ? own({ a, b, note: m[5], year: y }) : null; }
    if ((m = s.match(SPAN)) && mon(m[3]) >= 0) { const k = mon(m[3]); return ok(y, k, +m[1]) && ok(y, k, +m[2]) && +m[1] <= +m[2] ? own({ a: [k, +m[1]], b: [k, +m[2]], note: m[4], year: y }) : null; }
    if ((m = s.match(ONE)) && mon(m[2]) >= 0) return own(one(mon(m[2]), +m[1], m[3])); if ((m = s.match(US)) && mon(m[1]) >= 0) { const k = mon(m[1]), z = +(m[3] || m[2]); return ok(y, k, +m[2]) && ok(y, k, z) && +m[2] <= z ? own({ a: [k, +m[2]], b: [k, z], note: m[4], year: y }) : null; } return null;
  }
  function plan(text, y) { // days: 'm-d' -> [{ note, k: colour number, first }]
    const days = new Map(), miss = [], other = []; let k = 0;
    for (const raw of text.split('\n')) { const s = raw.trim(); if (!s) continue; const r = line(s, y); if (!r) { miss.push(s); continue; } const over = r.b[0] < r.a[0] || r.b[0] === r.a[0] && r.b[1] < r.a[1]; if (r.year !== y && !(over && r.year + 1 === y)) { other.push(s); continue; }
      const c = k++; let first = true; const put = (from, to) => { for (let [m, d] = from; m < to[0] || m === to[0] && d <= to[1];) { const key = `${m}-${d}`; days.has(key) || days.set(key, []); days.get(key).push({ note: r.note.trim(), k: c, first: first || d === 1 }); first = false; if (++d > len(y, m)) { d = 1; if (++m > 11) break; } } };
      if (!over) put(r.a, r.b); else if (r.year === y) put(r.a, [11, 31]); else put([0, 1], r.b); }
    return { days, miss, other };
  }
  return { line, plan, len, FULL };
})();
if (typeof module !== 'undefined') module.exports = Year;
