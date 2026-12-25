// Orders as people type them in, totals out. A line with no number counts as 1 and is marked, so nothing is lost in silence.
const Picks = (() => {
  const latin = s => s.replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966), UNIT = '(?:pcs?|pieces?|nos?|units?|packs?|packets?|pkts?|पीस|पैकेट|नग)\\b\\.?', SIZE = /^\s*(?:kgs?|g|gms?|grams?|ltrs?|litres?|liters?|l|ml|inch(?:es)?|in|cm|mm|ft|feet|w|v|x\s*\d|किलो|ग्राम|लीटर|["%″])(?![\p{L}])/iu;
  function item(line) { // { name, qty, sure }
    let s = latin(line).trim().replace(/^[•·▪*–-]\s*/, '').replace(/^\d{1,3}[.)]\s+(?=\S)/, '').trim(), m;
    if ((m = s.match(new RegExp(`^(.*\\S)\\s*(?:[x×*=:]|[-–]|\\bqty\\b\\.?:?)\\s*(\\d{1,5})\\s*(?:${UNIT})?$`, 'iu'))) && /\p{L}/u.test(m[1]) && !/\d\s*$/.test(m[1])) return { name: m[1].replace(/[\s,:–-]+$/, ''), qty: +m[2], sure: true };
    if ((m = s.match(/^(.*\d\s*(?:kgs?|g|gms?|ml|l|ltrs?|inch|किलो|ग्राम))\s*(?:[x×*=:]|[-–])\s*(\d{1,5})\s*(?:\p{L}+)?$/iu)) && /\p{L}/u.test(m[1])) return { name: m[1], qty: +m[2], sure: true };
    if ((m = s.match(/^(\d{1,5})(.*)$/u)) && !SIZE.test(m[2]) && /\p{L}/u.test(m[2])) { const n = m[2].replace(new RegExp(`^\\s*(?:[x×*-]\\s*)?(?:plants?\\s+of\\s+|${UNIT}\\s*(?:of\\s+)?)?`, 'iu'), '').trim(); if (n) return { name: n, qty: +m[1], sure: true }; }
    if ((m = s.match(new RegExp(`^(.*\\p{L}.*?)\\s+(\\d{1,5})\\s*(?:${UNIT}|plants?)?$`, 'iu')))) return { name: m[1].replace(/[\s,:–-]+$/, ''), qty: +m[2], sure: true };
    return { name: s, qty: 1, sure: false };
  }
  const key = n => n.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}.]+/gu, ' ').trim().split(' ').map(w => w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w).sort().join(' ');
  function read(text) { // [{ who, items }]
    const out = []; let b = null; for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) { const l = raw.trim(); if (!l) { b = null; continue; } if (b) { if (/[\p{L}]/u.test(l)) b.items.push(item(l)); continue; } b = { who: '', items: [] }; out.push(b); const t = item(l), list = /^\s*(?:[•·▪*–-]|\d)/.test(latin(l)); if (!list && !t.sure) b.who = l.replace(/[\s:,–-]+$/, ''); else { b.who = `Order ${out.length}`; b.items.push(t); } }
    return out.filter(o => o.items.length || o.who);
  }
  function total(orders, joined = new Map()) { // [{ key, name, qty, who: [[name, qty]], guess }] biggest first
    const by = new Map(); for (const o of orders) for (const i of o.items) { let k = key(i.name); while (joined.has(k)) k = joined.get(k); const t = by.get(k) || { key: k, name: i.name, qty: 0, who: new Map(), guess: 0 }; t.qty += i.qty; t.guess += !i.sure; t.who.set(o, (t.who.get(o) || 0) + i.qty); by.set(k, t); }
    return [...by.values()].map(t => ({ ...t, who: [...t.who].map(([o, n]) => [o.who, n]) })).sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name));
  }
  function near(a, b) { if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 2 || (a.match(/\d+/g) || []).join() !== (b.match(/\d+/g) || []).join()) return false; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 0; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[a.length][b.length] <= (Math.min(a.length, b.length) > 8 ? 2 : 1); }
  function twins(list) { const out = []; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (near(list[i].key, list[j].key)) out.push([list[i], list[j]]); return out.slice(0, 5); }
  return { item, key, read, total, twins };
})();
if (typeof module !== 'undefined') module.exports = Picks;
