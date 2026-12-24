const Statement = (() => {
  // pages: [{ w, h, items: [{ t, x0, x1, y, h }] }], y is the baseline from the top. Amounts are whole thousandths, so sums are exact.
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 }, M = '(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*', p2 = n => String(n).padStart(2, '0'), mon = s => MON[s.toLowerCase().slice(0, 3)], full = y => y.length === 2 ? (+y > 69 ? 1900 : 2000) + +y : +y;
  const DATES = [
    [/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/, m => ({ y: +m[1], m: +m[2], d: +m[3] })],
    [/^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/, m => ({ a: +m[1], b: +m[3], y: full(m[4]) })],
    [new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?[-/. ]?${M}[-/., ']{0,2}(\\d{4}|\\d{2}(?![\\d:.,]))(?!\\d)`, 'i'), m => ({ d: +m[1], m: mon(m[2]), y: full(m[3]) })],
    [new RegExp(`^${M}\\.? (\\d{1,2})(?:st|nd|rd|th)?,? (\\d{4})(?!\\d)`, 'i'), m => ({ m: mon(m[1]), d: +m[2], y: +m[3] })],
    [new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?[-/. ]?${M}(?![a-z])`, 'i'), m => ({ d: +m[1], m: mon(m[2]) })],
    [new RegExp(`^${M}\\.? (\\d{1,2})(?![\\d:.,])`, 'i'), m => ({ m: mon(m[1]), d: +m[2] })],
    [/^(\d{1,2})\/(\d{1,2})(?![\d/.,])/, m => ({ a: +m[1], b: +m[2] })],
  ];
  function date(s) { for (const [re, f] of DATES) { const m = s.match(re); if (!m) continue; const o = { ...f(m), len: m[0].length, raw: m[0] }, ok = 'a' in o ? o.a > 0 && o.b > 0 && o.a < 32 && o.b < 32 && Math.min(o.a, o.b) < 13 : o.m > 0 && o.m < 13 && o.d > 0 && o.d < 32; if (ok) return o; } return null; }
  const real = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d; };

  // "1,23,456.78 Cr", "(1.234,56)", "₹ 500.00-", "-£12.00". comma: the decimal mark in this file is a comma.
  const CUR = /^(?:₹|rs\.?|inr|\$|us\$|usd|€|eur|£|gbp|aed)$/i, NUM = /^([-+−–(]*)(?:₹|rs\.?|inr|us\$|\$|€|£)?([-+−–]?)(\d[\d.,'’]*)(?:₹|€|£)?([-+−–)]*)(cr|dr|c|d)?\.?$/i;
  function amount(s, comma) {
    const m = s.replace(/\s+/g, '').match(NUM); if (!m) return null; const n = m[3].replace(/['’]/g, ''), dot = comma ? ',' : '.', sep = comma ? '.' : ',', cut = n.lastIndexOf(dot), whole = cut < 0 ? n : n.slice(0, cut), part = cut < 0 ? '' : n.slice(cut + 1);
    if (part.length > 3 || (cut >= 0 && !part) || whole.includes(dot) || !(whole.includes(sep) ? /^\d{1,3}(?:[.,]\d{2,3})*[.,]\d{3}$/ : /^\d{1,15}$/).test(whole)) return null;
    const v = +whole.replace(/[.,]/g, '') * 1000 + +(part + '000').slice(0, 3); return { v, neg: /[-−–(]/.test(m[1] + m[2] + m[4]), plus: /\+/.test(m[1] + m[2] + m[4]), mark: (m[5] || '')[0]?.toLowerCase() || '', cents: part.length >= 2 };
  }

  // Words on the same height make one line. A line written as one long piece of text is cut into its words first.
  function lines(items) {
    const words = []; for (const i of items) { if (!i.t.trim()) continue; const n = [...i.t].length, w = (i.x1 - i.x0) / n; let at = 0; for (const s of i.t.split(/(\s+)/)) { const k = [...s].length; if (s.trim() && !/^[-_=.*]{3,}$/.test(s)) words.push({ t: s, x0: i.x0 + at * w, x1: i.x0 + (at + k) * w, y: i.y, h: i.h || 9 }); at += k; } }
    const out = [], had = new Set(); for (const w of words.sort((a, b) => a.y - b.y || a.x0 - b.x0)) { const key = `${w.t} ${Math.round(w.x0 / 2)} ${Math.round(w.y / 2)}`; if (had.has(key)) continue; had.add(key); /* bold made by printing twice */ const l = out.at(-1); if (l && Math.abs(w.y - l.y) <= Math.max(1.5, Math.min(w.h, l.h) * .36)) l.w.push(w); else out.push({ y: w.y, h: w.h, w: [w] }); }
    for (const l of out) { l.w.sort((a, b) => a.x0 - b.x0); const o = []; for (const w of l.w) { const p = o.at(-1); if (p && w.x0 - p.x1 < Math.min(p.h, w.h) * .09 && !/[)\]]$/.test(p.t)) { p.t += w.t; p.x1 = w.x1; } else o.push({ ...w }); } l.w = o; l.t = o.map(w => w.t).join(' '); } return out;
  }

  const KINDS = [['type', /^(dr\/cr|cr\/dr|d\/c|c\/d|dr\.?\/cr\.?|type)$/i], ['bal', /^(?:closing|running|available)?balance|^(bal\.?|saldo|solde)$|शेष/i], ['out', /^(out|withdrawals?|debits?|dr\.?|payments?|spent|charges?|outflow|sent|नामे|soll|lastschrift|cargos?|débit)(\(.*)?$/i], ['in', /^(in|deposits?|credits?|cr\.?|receipts?|received|inflow|lodgements?|जमा|haben|gutschrift|abonos?|crédit)(\(.*)?$/i], ['amt', /^(amount|amt\.?|value|betrag|importe|montant|valor)(\(.*)?$/i], ['date', /^(date|dt\.?|दिनांक|तिथि|tran\.?date|txn\.?date|datum|buchungstag|fecha|data)$/i], ['desc', /^(particulars?|descriptions?|narration|details?|transactions?|remarks?|payee|merchant|विवरण|verwendungszweck|buchungstext|concepto|libellé|descri[cç]\S+)$/i], ['ref', /^(ref\.?|reference|chq\.?|cheque|chq\.?\/ref\.?\s?no\.?|ref\.?no\.?.*|cheque\/.*|instrument)$/i]];
  const kindOf = t => { const s = t.replace(/[:*₹$€£]|\((?:inr|rs\.?|usd|gbp|eur|₹|\$|€|£)\)/gi, ''); return (KINDS.find(([, re]) => re.test(s)) || [])[0]; };
  function header(ls, i) { // the headings may be stacked on up to three lines
    if (!/dat|दिनांक|तिथि|dt|buchungstag|fecha/i.test(ls[i].t + (ls[i + 1]?.t || ''))) return null;
    for (let n = 3; n > 0; n--) {
      const part = ls.slice(i, i + n); if (part.length < n || part.some((l, k) => k && l.y - part[k - 1].y > l.h * 2.2) || part.some(l => l.w.some(w => /\d[.,]\d\d$/.test(w.t) || date(w.t))) || part.slice(1).some(l => /\d/.test(l.t) || (l.w.every((w, k) => !k || w.x0 - l.w[k - 1].x1 < w.h) && l.w.some(w => !kindOf(w.t) && !/^(no\.?|number|\(.*\)|₹)$/i.test(w.t))))) continue;
      const cells = []; for (const l of part) for (const w of l.w) { const k = kindOf(w.t), c = cells.find(c => (w.y === c.y ? w.x0 - c.x1 < w.h * .55 && w.x0 >= c.x0 && (/\/$/.test(c.t) || !((/^(out|in|bal|type)$/.test(k) && c.kinds.some(x => x !== 'amt' && x !== 'type')) || (k && c.kinds.includes('date')))) : Math.min(w.x1, c.x1) - Math.max(w.x0, c.x0) > 0)); if (c) { c.t += ' ' + w.t; c.x0 = Math.min(c.x0, w.x0); c.x1 = Math.max(c.x1, w.x1); c.y = w.y; if (k) c.kinds.push(k); } else cells.push({ t: w.t, x0: w.x0, x1: w.x1, y: w.y, kinds: k ? [k] : [] }); }
      const cols = [], has = k => cols.find(c => c.k === k); for (const c of cells.sort((a, b) => a.x0 - b.x0)) { const ks = c.kinds, s = c.t.replace(/\s/g, ''); let k = /^(dr\.?|debit)\/?(cr\.?|credit)$/i.test(s) || /^(cr\.?|credit)\/(dr\.?|debit)$/i.test(s) ? 'type' : ks.includes('bal') ? 'bal' : ks.includes('date') ? 'date' : ks.includes('ref') ? 'ref' : ks.includes('type') && !ks.includes('desc') ? (/cr|\/c/i.test(s) ? 'type' : 'desc') : ks.includes('out') && !ks.includes('desc') ? 'out' : ks.includes('in') && !ks.includes('desc') ? 'in' : ks.includes('amt') ? 'amt' : ks.includes('desc') ? 'desc' : ks[0] || ''; if (k === 'date' && has('date')) k = 'vdate'; if (k && k !== 'vdate' && has(k)) k = ''; cols.push({ k, x0: c.x0, x1: c.x1, t: c.t }); }
      const money = cols.filter(c => /^(out|in|amt|bal)$/.test(c.k)); if (has('date') && money.length && (money.length > 1 || has('desc')) && cols.length > 2) { if (n > 1 && part.at(-1).w.every(w => !kindOf(w.t)) && part.at(-1).w.length > 6) continue; return { cols, n }; }
    } return null;
  }
  const OPEN = /opening\s*bal|brought\s*f|balance\s*(b\/?f|brought|forward)|\bb\/f\b|(start|previous|beginning)\w*\s*balance/i, END = /^(?:\W*)(grand|page|sub|net)?\s*-?total|closing\s*bal|carried\s*f|\bc\/f\b|(ending|new|final)\s*balance|statement summary|end of statement/i;
  const near = (w, c) => Math.min(Math.abs(w.x1 - c.x1), Math.abs(w.x0 - c.x0), Math.abs(w.x0 + w.x1 - c.x0 - c.x1) / 2);

  function read(pages, o = {}) { // o: { card: bool, us: bool } when the person has chosen; otherwise worked out from the file
    const all = pages.map(p => lines(p.items)), spot = l => l.t.replace(/\d+/g, '#') + Math.round(l.y), often = l => pages.length > 1 && seen.get(spot(l)) >= Math.max(2, pages.length * .6), /* page headers and footers */ empty = pages.flatMap((p, i) => all[i].reduce((n, l) => n + l.t.length, 0) < 12 ? [i + 1] : []); if (empty.length === pages.length) return { scan: true, rows: [], empty };
    const text = all.map(ls => ls.map(l => l.t).join('\n')).join('\n'), ends = re => (text.match(re) || []).length, comma = ends(/\d,\d\d(?![\d,.])/g) > ends(/\d\.\d\d(?![\d,.])/g), seen = new Map(), whole = ends(/\d[.,]\d\d(?![\d,.])/g) < all.reduce((n, ls) => n + ls.filter(l => date(l.t)).length, 0) / 2; // a statement without decimals
    
    all.forEach((ls, p) => new Set(ls.map(l => spot(l))).forEach(k => seen.set(k, (seen.get(k) || 0) + 1))); const heads = all.map(ls => { const m = new Map(); for (let i = 0; i < ls.length; i++) { const h = header(ls, i); if (h) { m.set(i, h); i += h.n - 1; } } return m; }), anyHead = heads.some(m => m.size);
    const rows = [], left = []; let cols = null, opening = null, closing = null, started = !anyHead;
    // Words of a line, sorted into date, money and the rest
    const run = (ws, i) => { let s = ws[i].t; for (let k = i + 1; k < i + 4 && ws[k] && ws[k].x0 - ws[k - 1].x1 < ws[k].h; k++) s += ' ' + ws[k].t; return s; };
    function parse(l) {
      let ws = l.w.slice(), d = null, dx = 0; const col = k => cols?.find(c => c.k === k), D = col('date');
      if (/^\d{1,5}[.)]?$/.test(ws[0].t) && ws.length > 2 && !date(run(ws, 0)) && date(run(ws, 1))) ws.shift(); // serial number
      for (let i = 0; i < Math.min(ws.length, D ? ws.length : 1); i++) { if (D && ws[i].x0 > D.x1 + 14 && !(near(ws[i], D) < 6)) break; if (D && ws[i].x1 < D.x0 - 30) continue; d = date(run(ws, i)); if (d) { let n = 0, len = 0; while (len < d.len && n < 4) { len += ws[i + n].t.length + (n ? 1 : 0); n++; } const last = ws[i + n - 1], over = len - d.len; dx = ws[i].x0; ws.splice(i, n, ...(over > 0 ? [{ ...last, t: last.t.slice(-over) }] : [])); if (over > 0 && !ws[i].t.replace(/^[,.;]+/, '')) ws.splice(i, 1); break; } if (!D) break; }
      if (d && (cols?.some(c => c.k === 'vdate') || !cols)) { const V = col('vdate'); for (let i = 0; i < ws.length; i++) { if (V ? near(ws[i], V) > 12 : i) continue; const s = date(run(ws, i)); if (s) { let n = 0, len = 0; while (len < s.len && n < 4) { len += ws[i + n].t.length + (n ? 1 : 0); n++; } ws.splice(i, n); break; } } }
      const money = [], rest = [], mc = cols?.filter(c => /^(out|in|amt|bal)$/.test(c.k)) || [];
      for (let i = 0; i < ws.length; i++) {
        let w = ws[i], from = i; const next = ws[i + 1]; if (/^(?:[-+−–]|₹|rs\.?|inr|\$|usd|€|eur|£|gbp)$/i.test(w.t) && next && next.x0 - w.x1 < w.h * 1.6 && amount(w.t.replace(CUR, '') + next.t, comma)) { w = { ...next, t: w.t.replace(CUR, '') + next.t, x0: w.x0 }; i++; }
        if (comma) while (ws[i + 1] && /^[-−]?\d{1,3}$/.test(w.t.replace(/ /g, '').slice(-3).replace(/^\D/, '')) && /^\d{3}(,\d\d)?[-+]?$/.test(ws[i + 1].t) && ws[i + 1].x0 - w.x1 < w.h * .5) { w = { ...w, t: w.t + ws[i + 1].t, x1: ws[i + 1].x1 }; i++; }
        const a = amount(w.t, comma), c = a && mc.length ? mc.reduce((b, c) => near(w, c) < near(w, b) ? c : b) : null, before = ws[from - 1], gap = before ? w.x0 - before.x1 : 99, clear = gap > w.h * .75 || (money.length && money.at(-1).at === from - 1) || /^(cr|dr)\.?$/i.test(before?.t || '');
        const fits = a && (c ? near(w, c) < (a.cents ? 46 : 14) && (clear || near(w, c) < 4) && (a.cents || whole) : a.cents && clear && !cols);
        if (fits) { const m = { ...a, k: c?.k || '', x1: w.x1, at: i }, tail = ws[i + 1]; if (tail && /^(cr|dr|c|d)\.?$/i.test(tail.t) && tail.x0 - w.x1 < w.h * 3.4 && !(col('type') && near(tail, col('type')) < 12 && m.k === 'bal')) { m.mark = tail.t[0].toLowerCase(); m.at = ++i; } money.push(m); } else ws.slice(from, i + 1).forEach(x => rest.push(x));
      }
      for (let i = rest.length - 1; i >= 0; i--) if (/^[-–—]+$/.test(rest[i].t) && mc.some(c => near(rest[i], c) < 46)) rest.splice(i, 1); // a dash for an empty amount
      const T = col('type'); if (T && money.length) { const i = rest.findIndex(w => near(w, T) < 14 && /^(cr|dr|c|d|credit|debit)\.?$/i.test(w.t)), m = money.find(m => m.k === 'amt') || money.find(m => m.k !== 'bal'); if (i >= 0 && m) m.mark = rest.splice(i, 1)[0].t[0].toLowerCase(); }
      return { d, dx, money, rest, y: l.y, h: l.h, t: l.t };
    }
    let pend = null, late = 0, same = 0; const parsed = all.map((ls, p) => { const out = []; for (let i = 0; i < ls.length; i++) { const h = heads[p].get(i); if (h) { cols = h.cols; started = true; out.push({ head: true, y: ls[i + h.n - 1].y }); i += h.n - 1; continue; } if (!started) continue; const l = parse(ls[i]); l.rep = !l.d && !l.money.length && often(ls[i]) && ((!heads[p].size && ls[i].y < pages[p].h * .15) || ls[i].y > pages[p].h * .85); l.cols = cols; l.page = p + 1; out.push(l); } return out; });
    for (const out of parsed) out.forEach((l, i) => { if (l.head || !l.d) return; if (l.money.length) same++; else { const n = out.slice(i + 1, i + 6).find(x => x.head || x.d || x.money.length); if (n && !n.head && !n.d) late++; } }); const last = late > same; // the amount sits on the last line of each entry
    const xs = {}; for (const l of parsed.flat()) if (l.d && l.rest.length) { const x = Math.round(l.rest[0].x0 / 3) * 3; xs[x] = (xs[x] || 0) + 1; } const dx = +(Object.entries(xs).sort((a, b) => b[1] - a[1])[0] || [1e9])[0], mean = cols => Math.min(dx, cols?.find(c => c.k === 'desc')?.x0 ?? dx);
    let carry = null; const wordy = l => l.rest.map(w => w.t).join(' ');
    for (const out of parsed) {
      let cur = null, gapLines = [], prevY = 0, prevH = 9; pend = null;
      const flush = next => { // lines between two entries: a clearly bigger gap shows where the next entry begins
        if (!gapLines.length) return; const ys = [cur ? cur.endY : -1e9, ...gapLines.map(l => l.y), next ? next.y : 1e9], g = ys.slice(1).map((y, i) => y - ys[i]); let cut = gapLines.length;
        if (cur && next) { const fin = g.slice(), top = Math.max(...fin), at = fin.lastIndexOf(top), rest = fin.filter((_, i) => i !== at), low = Math.max(...rest); if (top > low * 1.18) cut = at; else if (last) cut = 0; } else if (!cur && next) { cut = 0; let k = gapLines.length; while (k > 0 && ys[k + 1] - ys[k] < gapLines[k - 1].h * 2) k--; gapLines.splice(0, k); }
        gapLines.forEach((l, i) => (i < cut ? cur : next)?.lines.push(l)); if (next) next.lines.sort((a, b) => a.y - b.y); gapLines = [];
      };
      for (const l of out) {
        if (l.head) { flush(null); cur = pend = null; prevY = l.y; continue; } if (l.rep) continue; const words = wordy(l), txn = l.money.some(m => m.k !== 'bal');
        if (l.money.length && (!l.d || !txn) && OPEN.test(words)) { flush(null); opening ??= l.money.at(-1); cur = pend = null; carry = l.d || carry; prevY = l.y; continue; }
        if ((l.money.length || !l.d) && END.test(words) && (!l.d || !txn || cols === null)) { flush(null); if (l.money.length && /clos|end|new|final/i.test(words)) closing = l.money.at(-1); cur = pend = null; prevY = l.y; cur = null; pend = null; continue; }
        if (l.d && OPEN.test(words) && !txn) { carry = l.d; continue; }
        if (l.money.length && (l.d || pend || carry)) {
          const r = pend && !l.d ? pend : { d: l.d || carry, page: l.page, own: !!l.d, lines: [], cols: l.cols }; if (!(pend && !l.d)) { if (pend) left.push({ page: pend.page, t: pend.lines.map(x => x.t).join(' ') }); flush({ y: l.y, lines: r.lines }); } r.y ??= l.y; r.endY = l.y; r.lines.push(l); r.money = l.money; carry = r.d; rows.push(r); cur = r; pend = null;
        } else if (l.d) { if (pend) left.push({ page: pend.page, t: pend.lines.map(x => x.t).join(' ') }); const r = { d: l.d, page: l.page, own: true, lines: [], cols: l.cols, y: l.y, endY: l.y }; flush(r); r.lines.push(l); pend = r; }
        else if (l.money.length) left.push({ page: l.page, t: l.t });
        else if (l.rest.length) {
          const yr = /^\d{4}$/.test(l.rest[0].t) && Math.abs(l.rest[0].x0 - (pend || cur)?.lines[0]?.dx) < 8 ? l.rest.shift() : null; if (yr) { const e = pend || cur, V = l.cols?.find(c => c.k === 'vdate'); if (!e.d.y) e.d = { ...e.d, y: +yr.t }; if (V && l.rest[0] && /^\d{4}$/.test(l.rest[0].t) && near(l.rest[0], V) < 12) l.rest.shift(); }
          const x = l.rest.find(w => w.x0 >= mean(l.cols) - 6), close = l.y - prevY < Math.max(prevH, l.h) * 2.6; if (l.rest.length && x === l.rest[0] && close && (pend || cur || prevY)) { if (pend) pend.lines.push(l); else gapLines.push(l); } else if (l.rest.length && !yr) { flush(null); cur = null; if (pend) { left.push({ page: pend.page, t: pend.lines.map(x => x.t).join(' ') }); pend = null; } prevY = -1e9; continue; }
        }
        prevY = l.y; prevH = l.h;
      } flush(null); if (pend) left.push({ page: pend.page, t: pend.lines.map(x => x.t).join(' ') });
    }
    return finish(rows, { ...o, comma, text, opening, closing, left, empty });
  }

  function finish(rows, o) {
    // Which way round 03/04 is: one date above 12 settles it, then the order of the rows
    const ab = rows.map(r => r.d).filter(d => 'a' in d), big = ab.some(d => d.a > 12), us0 = ab.some(d => d.b > 12), notes = []; let us = o.us;
    if (us === undefined) { if (us0 && !big) us = true; else if (big || !ab.length) us = false; else { const jumps = f => { let up = 0, down = 0; for (let i = 1; i < ab.length; i++) { const a = f(ab[i - 1]), b = f(ab[i]); if (b < a) down++; if (b > a) up++; } return Math.min(up, down); }, dm = jumps(d => (d.y || 0) * 400 + d.b * 32 + d.a), md = jumps(d => (d.y || 0) * 400 + d.a * 32 + d.b); us = md < dm; if (md === dm) notes.push('The dates could be day first or month first. They are read as day first: check one, and change it if needed.'); } }
    const known = []; for (const m of o.text.matchAll(new RegExp(`\\d{4}-\\d\\d-\\d\\d|\\d{1,2}[-/.]\\d{1,2}[-/.]\\d{4}|\\d{1,2}(?:st|nd|rd|th)?[-/ ]?${M}[-/, ]{0,2}\\d{4}|${M}\\.? \\d{1,2},? \\d{4}`, 'gi'))) { const d = date(m[0]); if (!d?.y) continue; let [a, b] = 'a' in d ? (us ? [d.a, d.b] : [d.b, d.a]) : [d.m, d.d]; if (a > 12) [a, b] = [b, a]; if (a < 13 && real(d.y, a, b)) known.push(d.y * 400 + a * 32 + b); } const top = known.length ? Math.max(...known) : 0; let lost = 0;
    const iso = d => { const m = 'a' in d ? (us ? d.a : d.b) : d.m, day = 'a' in d ? (us ? d.b : d.a) : d.d; let y = d.y; if (!y && top) { y = Math.floor(top / 400); if (y * 400 + m * 32 + day > top) y--; } if (!y) { lost++; return d.raw; } return m < 13 && real(y, m, day) ? `${y}-${p2(m)}-${p2(day)}` : d.raw; };
    // No headings: the right edges of the amounts show the columns
    if (rows.some(r => r.money.some(m => !m.k))) { const cl = []; for (const m of rows.flatMap(r => r.money).sort((a, b) => a.x1 - b.x1)) { const c = cl.at(-1); if (c && m.x1 - c.x < 12) { c.n++; c.x = m.x1; c.m.push(m); } else cl.push({ x: m.x1, n: 1, m: [m] }); } const names = cl.length >= 3 ? ['out', 'in', 'bal'] : cl.length === 2 ? ['amt', 'bal'] : ['amt'], use = cl.slice(-names.length); use.forEach((c, i) => c.m.forEach(m => (m.k = names[i]))); cl.slice(0, -names.length).forEach(c => c.m.forEach(m => (m.k = 'x'))); notes.push('This file has no column headings, so the columns were worked out from their places. Check a few rows.'); }
    const has = k => rows.some(r => r.money.some(m => m.k === 'amt' && m.mark === k)), marks = has('c') || has('d'), hasBal = rows.some(r => r.money.some(m => m.k === 'bal')), card = o.card ?? (!hasBal && /credit card|credit limit|minimum (amount|payment)|payment due|card statement/i.test(o.text));
    const out = rows.map(r => {
      const get = k => r.money.find(m => m.k === k), a = get('amt'), b = get('bal'), R = r.cols?.find(c => c.k === 'ref'), row = { date: iso(r.d), own: r.own, page: r.page, out: 0, in: 0, bal: b ? (b.neg || b.mark === 'd' ? -b.v : b.v) : null, side: '', flags: [] }, d = [], ref = [];
      for (const l of r.lines) for (const w of l.rest) { const after = R && Math.min(...r.cols.filter(c => c.x0 > R.x1).map(c => c.x0), 1e9); (R && w.x0 >= R.x0 - 4 && w.x0 < after ? ref : d).push(w.t); } row.desc = [...d, ...ref].join(' ').replace(/\s+/g, ' ').trim();
      const O = get('out'), I = get('in'); if (O) row.out = O.v; if (I) row.in = I.v; if ((O?.neg || I?.neg) && !(O && I)) row.neg = true; if (O?.v && I?.v) row.flags.push('This row has both money out and money in.');
      if (a && !O && !I) { const put = k => { row[k] = a.v; }; if (a.mark) put(a.mark === 'd' ? 'out' : 'in'); else if (card) put(a.neg ? 'in' : 'out'); else if (a.neg) put('out'); else if (a.plus) put('in'); else if (has('c') !== has('d')) put(has('c') ? 'out' : 'in'); /* only one side is marked, so a plain amount is the other */ else { row.amt = a.v; put(marks ? 'out' : 'in'); row.side = '?'; } }
      if (!a && !O && !I) row.flags.push('No amount was found on this row.'); return row;
    });
    if (o.opening) out.open = o.opening.neg || o.opening.mark === 'd' ? -o.opening.v : o.opening.v;
    const signs = out.some(r => r.side === '?') && rows.some(r => r.money.some(m => m.k === 'amt' && m.neg)); // minus is used for money out, so plain means money in
    const delta = r => r.in - r.out;
    // Newest first or oldest first: whichever makes more balances agree
    const fits = (seq, i) => { const r = seq[i], p = seq[i - 1]; return p.bal !== null && r.bal !== null && (p.bal + delta(r) === r.bal || (r.side === '?' && Math.abs(r.bal - p.bal) === r.amt) || (!!r.neg && p.bal - delta(r) === r.bal)); }, score = seq => { let n = 0; for (let i = 1; i < seq.length; i++) n += fits(seq, i); return n; }, back = [...out].reverse(), newest = score(back) > score(out), seq = newest ? back : out;
    let was = out.open ?? null, sum = 0, group = []; for (const r of seq) {
      if (r.bal !== null && was !== null && !group.length) { if (r.side === '?' && r.bal - was === r.amt) { r.in = r.amt; r.out = 0; r.side = ''; } else if (r.side === '?' && was - r.bal === r.amt) { r.out = r.amt; r.in = 0; r.side = ''; } else if (r.neg && was + delta(r) !== r.bal && was - delta(r) === r.bal) [r.in, r.out] = [r.out, r.in]; }
      if (r.side === '?' && !signs) r.flags.push('No Dr, Cr or minus sign shows if this went out or came in. Check it.'); sum += delta(r); group.push(r); if (r.bal === null) continue;
      if (was !== null) { r.ok = was + sum === r.bal; if (!r.ok) { r.want = was + sum; const next = seq[seq.indexOf(r) + 1]; for (const g of group) g.flags.push(group.length > 1 ? 'The balance after this group of rows does not add up.' : `Does not add up: the balance should be ${show(r.want)}.`); if (next && next.bal !== null && next.bal === r.want + delta(next) && next.bal !== r.bal + delta(next)) { was = r.want; sum = 0; group = []; continue; } /* only this printed balance is wrong */ } else group.forEach(g => (g.ok = true)); } /* the first balance has nothing before it to check against */ was = r.bal; sum = 0; group = [];
    }
    if (o.closing && was !== null) { const c = o.closing.neg || o.closing.mark === 'd' ? -o.closing.v : o.closing.v; if (c !== was + sum) notes.push(`The statement’s own closing balance is ${show(c)}, but the rows end at ${show(was + sum)}.`); else if (group.length) group.forEach(g => (g.ok = true)); }
    if (lost) notes.push('No year was found, so the dates are kept as they are written.'); if (o.empty.length) notes.push(`${o.empty.length === 1 ? 'Page' : 'Pages'} ${o.empty.join(', ')} had no readable text and ${o.empty.length === 1 ? 'was' : 'were'} skipped.`); if (o.left.length) notes.push(`${o.left.length} ${o.left.length === 1 ? 'line looks' : 'lines look'} like an entry but could not be read. See below the table.`);
    const first = seq[0], t = k => out.reduce((n, r) => n + r[k], 0); return { rows: out, notes, left: o.left, empty: o.empty, us, ab: ab.length > 0, card, askCard: rows.some(r => r.money.some(m => m.k === 'amt')) && !marks && !hasBal, newest, hasBal, checked: out.filter(r => r.ok !== undefined).length, bad: out.filter(r => r.flags.length).length, out: t('out'), in: t('in'), opening: out.open ?? (first && first.bal !== null ? first.bal - delta(first) : null), closing: was };
  }
  const plain = v => { const s = String(Math.abs(v)).padStart(4, '0'), f = s.slice(-3); return (v < 0 ? '-' : '') + s.slice(0, -3) + '.' + (f[2] === '0' ? f.slice(0, 2) : f); }, show = v => (v < 0 ? '-' : '') + (Math.abs(v) / 1000).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  const table = r => [['Date', 'Description', 'Money out', 'Money in', 'Balance', 'Check'], ...r.rows.map(x => [x.date, x.desc, x.out ? plain(x.out) : '', x.in ? plain(x.in) : '', x.bal === null ? '' : plain(x.bal), x.flags.length ? x.flags.join(' ') : x.ok ? 'OK' : 'Not checked'])];
  return { date, amount, lines, header, read, table, plain, show };
})();
if (typeof module !== 'undefined') module.exports = Statement;
