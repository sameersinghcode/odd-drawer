// Money is whole paise everywhere. A trip: { name, cur, people: [names], items: [{ what, amt, by, how, parts }] }; by and parts follow the order of people.
const Kitty = (() => {
  const node = typeof module !== 'undefined', cut = node ? require('../split-bill/logic.js') : split, csv = node ? require('../stock-count/logic.js') : Stock, sheet = node ? require('../merge-sheets/logic.js') : Merge;
  const MOST = 20, CUR = ['₹', '$', '€', '£', 'Rs', 'AED'], HOW = ['equal', 'shares', 'exact'], key = s => s.trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' '), digits = s => String(s ?? '').replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/[₹$€£\s]/g, '');
  function money(s) { s = digits(s); if (/,/.test(s)) { if (!/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d{0,2})?$/.test(s)) return NaN; s = s.replace(/,/g, ''); } const m = s.match(/^(\d{1,10})(?:\.(\d{0,2}))?$|^\.(\d{1,2})$/); return m ? +(m[1] || 0) * 100 + +(m[2] || m[3] || '').padEnd(2, '0') : NaN; } // "12,50" is refused, not read as 1250
  const weight = s => { s = digits(s); return s === '' ? 0 : /^\d{1,3}(\.\d{1,2})?$/.test(s) ? +s : NaN; };
  const show = (p, cur = '₹') => `${p < 0 ? '-' : ''}${cur}${cur.length > 1 ? ' ' : ''}${Math.floor(Math.abs(p) / 100).toLocaleString(cur === '₹' || cur === 'Rs' ? 'en-IN' : 'en-US')}.${String(Math.abs(p) % 100).padStart(2, '0')}`;
  const each = i => i.how === 'exact' ? i.parts : cut.share(i.amt, i.parts);
  function wrong(i, T) { // why an expense cannot be saved, or ''
    if (!(Number.isSafeInteger(i.amt) && i.amt > 0)) return 'Type the amount, like 1240 or 1,240.50.'; if (!T.people[i.by]) return 'Choose who paid.'; if (!HOW.includes(i.how) || !Array.isArray(i.parts) || i.parts.length !== T.people.length || i.parts.some(p => typeof p !== 'number' || !(p >= 0))) return i.how === 'exact' ? 'One of the amounts is not a number.' : 'One of the shares is not a number.';
    const sum = i.parts.reduce((a, b) => a + b, 0); if (!sum) return 'Choose at least one person who shares this.'; if (i.how === 'exact' && sum !== i.amt) return `The amounts add up to ${show(sum, T.cur)}, ${show(Math.abs(i.amt - sum), T.cur)} ${sum < i.amt ? 'less' : 'more'} than the expense.`; return '';
  }
  const good = T => !!T && Array.isArray(T.people) && T.people.length <= MOST && T.people.every(p => typeof p === 'string' && p.trim()) && new Set(T.people.map(key)).size === T.people.length && Array.isArray(T.items) && T.items.every(i => i && typeof i.what === 'string' && !wrong(i, T));
  function totals(T) { const paid = T.people.map(() => 0), used = T.people.map(() => 0); for (const i of T.items) { paid[i.by] += i.amt; each(i).forEach((x, p) => (used[p] += x)); } return { paid, used, net: paid.map((x, p) => x - used[p]), spent: T.items.filter(i => !i.back).reduce((a, i) => a + i.amt, 0) }; }
  // The fewest payments: split people into as many groups as possible that settle among themselves; a group of k needs k - 1. Exact up to MOST people.
  function settle(net) {
    const who = net.map((_, i) => i).filter(i => net[i]), m = who.length; if (!m) return []; const full = 2 ** m - 1, sum = new Float64Array(full + 1), best = new Int8Array(full + 1), out = [];
    for (let k = 1; k <= full; k++) { const b = 31 - Math.clz32(k & -k); sum[k] = sum[k & (k - 1)] + net[who[b]]; let t = 0; for (let r = k; r; r &= r - 1) { const v = best[k ^ (r & -r)]; if (v > t) t = v; } best[k] = t + (sum[k] === 0 ? 1 : 0); }
    let k = full, g = []; while (k) { const want = best[k] - (sum[k] === 0 ? 1 : 0); for (let r = k; r; r &= r - 1) { const b = r & -r; if (best[k ^ b] === want) { g.push(who[31 - Math.clz32(b)]); k ^= b; break; } } if (sum[k] === 0) { out.push(...pay(g.map(i => [i, net[i]]))); g = []; } } return out.sort((a, b) => b.amt - a.amt);
  }
  function pay(g) { const out = []; for (;;) { g.sort((a, b) => a[1] - b[1]); const from = g[0], to = g.at(-1); if (!from || !from[1]) return out; const amt = Math.min(-from[1], to[1]); out.push({ from: from[0], to: to[0], amt }); from[1] += amt; to[1] -= amt; } }
  function summary(T) { const t = totals(T), s = settle(t.net), m = p => show(p, T.cur), back = T.items.filter(i => i.back); return [`${T.name || 'Our kitty'}: ${m(t.spent)} spent, ${T.people.length} people`, '', ...T.people.map((p, i) => `${p}: ${t.net[i] > 0 ? `gets back ${m(t.net[i])}` : t.net[i] < 0 ? `owes ${m(-t.net[i])}` : 'settled'}`), ...(back.length ? ['', 'Already paid back:', ...back.map(i => `${T.people[i.by]} to ${T.people[i.parts.findIndex(Boolean)]}, ${m(i.amt)}`)] : []), '', ...(s.length ? ['To settle:', ...s.map(x => `${T.people[x.from]} pays ${T.people[x.to]} ${m(x.amt)}`)] : ['Everyone is settled.'])].join('\n'); }
  const HEAD = ['Expense', 'Amount', 'Paid by', 'Split', 'Currency', 'Trip'], plain = p => `${Math.floor(p / 100)}.${String(p % 100).padStart(2, '0')}`;
  const toCsv = T => sheet.toCsv([[...HEAD, ...T.people], ...T.items.map(i => [i.what, plain(i.amt), T.people[i.by], i.back ? 'paid back' : i.how, T.cur, T.name || '', ...i.parts.map(p => i.how === 'exact' ? plain(p) : String(p))])]);
  function fromCsv(text) {
    const rows = csv.read(text).map(r => r.map(c => c.replace(/^'(?=[=+\-@])/, ''))), h = rows.shift() || []; if (HEAD.some((x, i) => x.toLowerCase() !== (h[i] || '').toLowerCase())) throw Error('This is not a Trip Kitty backup. Choose the CSV file you downloaded here.');
    const people = h.slice(HEAD.length); while (people.length && !people.at(-1)) people.pop(); const T = { name: rows[0]?.[5] || '', cur: CUR.includes(rows[0]?.[4]) ? rows[0][4] : '₹', people, items: [] };
    rows.forEach((r, n) => { const back = /^paid back$/i.test(r[3]), how = back ? 'equal' : (r[3] || '').toLowerCase(), i = { what: r[0] || 'Expense', amt: money(r[1]), by: people.findIndex(p => key(p) === key(r[2] || '')), how, parts: people.map((_, p) => { const v = r[HEAD.length + p] || ''; return how === 'exact' ? (v ? money(v) : 0) : weight(v); }) }; if (back) i.back = true; const w = wrong(i, T); if (w) throw Error(`Row ${n + 2} of the backup has a mistake. ${w}`); T.items.push(i); });
    if (!good(T)) throw Error('The names in this backup are missing or repeated.'); return T;
  }
  return { MOST, CUR, key, money, weight, show, plain, each, wrong, good, totals, settle, summary, toCsv, fromCsv };
})();
if (typeof module !== 'undefined') module.exports = Kitty;
