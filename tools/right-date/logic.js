const Dates = (() => {
  const p2 = n => String(n).padStart(2, '0'), box = d => d ? `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}` : '';
  const read = v => { const m = String(v).match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/); if (!m) return null; const d = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); return +m[1] >= 1800 && +m[1] < 2200 ? d : null; };
  // Chat app names give the day and a running number, no time: noon plus the number in seconds keeps that day's photos in order.
  function guess(inside, name, R) { if (inside) return { at: inside, from: 'inside' }; const d = R.named(name); if (!d) return { at: null, from: 'none' }; const wa = name.match(/-WA(\d{4,5})/i); if (wa) return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, Math.min(+wa[1], 43199)), from: 'name' }; if (!(d.getHours() + d.getMinutes() + d.getSeconds())) d.setHours(12); return { at: d, from: 'name' }; }
  const all = (d, n) => Array.from({ length: n }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes() + i));
  function names(l) { const had = new Set(); return l.map(n => { const b = n.replace(/\.\w{2,5}$/, '') || 'photo'; let s = b; for (let k = 2; had.has(s.toLowerCase()); k++) s = `${b}-${k}`; had.add(s.toLowerCase()); return s + '.jpg'; }); }
  return { box, read, guess, all, names };
})();
if (typeof module !== 'undefined') module.exports = Dates;
