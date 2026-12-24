// Money is whole paise/cents everywhere, so shares always add up to the bill.
const split = {
  STOP: /\b(sub ?-?total|total|amount due|net amt|net amount|balance|cash|card|visa|upi|change|tender|paid|payable)\b/i,
  EXTRA: /\b([csi] ?gst|gst|vat|tax|service|svc|s\.? ?charge|tip|gratuity|round(ing|ed)?( ?off)?|discount|packing|packaging|delivery|cess)\b/i,
  NOISE: /\b(gstin|invoice|bill no|order|table|phone|tel|mob|date|time|cashier|server|waiter|guests?|covers?|kot|token|fssai|address|road|thank|visit|www|item|qty|rate|description)\b/i,
  cents(s) { // "1,240.00" "240" "240,50" -> 124000 24000 24050
    s = s.replace(/\s/g, ''); const m = s.match(/^(-?)([\d.,]*?\d)(?:[.,](\d{2}))?$/); if (!m) return NaN;
    return (m[1] ? -1 : 1) * (parseInt(m[2].replace(/[.,]/g, ''), 10) * 100 + +(m[3] || 0));
  },
  parse(text) {
    const items = [], extras = []; let total = 0;
    for (let line of text.split('\n')) {
      line = line.replace(/[|_~*=]+/g, ' ').replace(/(\d)\s*([.,])\s+(\d{2})\b/g, '$1$2$3').replace(/(?<=\d)[oO](?=[\d.,]|\b)|(?<=[.,]\d?)[oO]/g, '0').trim();
      const nums = [...line.matchAll(/(?:^|[\s₹$€£:x@])(-?\d[\d,]*(?:[.,]\d{2})?)(?=$|\s|[)x%])/gi)].map(m => ({ s: m[1], at: m.index + m[0].length - m[1].length }));
      const last = nums.at(-1); if (!last || line.length - last.at - last.s.length > 3) continue; // the price is the last thing on the line
      const amt = split.cents(last.s); if (isNaN(amt) || !amt) continue;
      if (split.EXTRA.test(line) && !/total/i.test(line) && !/gstin/i.test(line)) { const less = /discount/i.test(line) ? -Math.abs(amt) : amt; extras.push({ name: line.slice(0, last.at).replace(/[₹$€£:\s-]+$/, '').trim(), amt: less }); continue; }
      if (split.STOP.test(line)) { if (/total|due|payable|net/i.test(line) && !/sub/i.test(line)) total = Math.max(total, amt); continue; }
      if (total || split.NOISE.test(line) || /\d[/:-]\d/.test(line)) continue;
      const pre = nums.filter(n => n !== last).filter(n => n.at > 3); // qty / rate columns before the amount
      let name = line.slice(0, (pre[0] || last).at), qty = 1; const q = name.match(/^\s*(\d{1,2})\s*[x×]?\s+(?=\D)/i); if (q) { qty = +q[1]; name = name.slice(q[0].length); }
      const v = pre.map(n => split.cents(n.s)); if (v.length && v[0] % 100 === 0 && v[0] <= 9900 && ((v.length === 1 && v[0] <= 2000) || Math.abs(v[0] / 100 * v[1] - amt) <= 100)) qty = Math.max(qty, v[0] / 100);
      name = name.trim().split(/\s{4,}/)[0].replace(/^[^\p{L}\d]+|[^\p{L}\d)]+$/gu, '').replace(/\s+[x×@]$/i, ''); if ((name.match(/\p{L}/gu) || []).length < 3 || amt < 0) continue;
      items.push({ name: qty > 1 ? `${qty} × ${name}` : name, amt });
    }
    return { items, extras, total };
  },
  share(amount, weights) { // exact division: leftover paise go to the largest remainders
    const sum = weights.reduce((a, b) => a + b, 0); if (!sum) return weights.map(() => 0);
    const sign = Math.sign(amount), a = Math.abs(amount), raw = weights.map(w => a * w / sum), out = raw.map(Math.floor); let left = a - out.reduce((x, y) => x + y, 0);
    raw.map((r, i) => [r - out[i], i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).forEach(([, i]) => { if (left > 0 && weights[i] > 0) { out[i]++; left--; } });
    return out.map(x => x * sign || 0);
  },
  // items: {amt, who:[person index]}, nobody ticked means everybody. Tax and tip follow what each person ate.
  work(items, extras, n, equal) {
    const own = Array(n).fill(0), bill = items.reduce((a, i) => a + i.amt, 0), ext = extras.reduce((a, e) => a + e.amt, 0);
    if (equal || !bill) return { each: split.share(bill + ext, Array(n).fill(1)), bill, ext };
    for (const it of items) split.share(it.amt, own.map((_, p) => (!it.who?.length || it.who.includes(p) ? 1 : 0))).forEach((x, p) => (own[p] += x));
    const add = split.share(ext, own); return { each: own.map((x, p) => x + add[p]), bill, ext };
  },
};
if (typeof module !== 'undefined') module.exports = split;
