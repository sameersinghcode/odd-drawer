const Rent = (() => {
  const MONTHS = 'January February March April May June July August September October November December'.split(' '), p2 = n => String(n).padStart(2, '0');
  const name = m => `${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}`, add = (m, n) => { const t = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n; return `${Math.floor(t / 12)}-${p2(t % 12 + 1)}`; }, days = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
  function list(from, to) { const o = []; for (let m = from; m <= to && o.length < 120; m = add(m, 1)) o.push(m); return o; }
  const long = d => `${+d.slice(8)} ${name(d.slice(0, 7))}`, paid = (m, day, next) => next ? paid(add(m, 1), day) : `${m}-${p2(Math.min(day, days(m)))}`; // paid on the 31st means the 30th in June
  const pan = s => s.toUpperCase().replace(/[\s-]/g, ''), panOk = s => !s || /^[A-Z]{5}\d{4}[A-Z]$/.test(pan(s));
  const money = s => { const t = String(s).replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/[,\s₹]/g, '').replace(/^rs\.?/i, '').replace(/\/-$/, ''); return /^\d{1,9}(\.\d{1,2})?$/.test(t) ? Math.round(+t * 100) : 0; };
  // today: YYYY-MM-DD. A receipt is only for a payment already made, so later dates are never written.
  function make(v, today) {
    const wrong = [], amt = money(v.rent); if (!v.tenant.trim()) wrong.push('Add the tenant’s name.'); if (!v.landlord.trim()) wrong.push('Add the landlord’s name.'); if (!v.address.trim()) wrong.push('Add the address.'); if (!amt) wrong.push('Type the monthly rent, like 15000.'); if (v.from > v.to) wrong.push('The first month is after the last one.'); if (!panOk(v.pan)) wrong.push('That PAN does not look right. It has 5 letters, 4 numbers and 1 letter.');
    const all = v.from > v.to ? [] : list(v.from, v.to).map(m => ({ month: m, date: paid(m, v.day, v.next) })), rows = all.filter(r => r.date <= today).map((r, i) => ({ no: i + 1, ...r, amt })), late = all.length - rows.length; if (all.length && !rows.length) wrong.push('That payment date has not come yet. A receipt is only for rent already paid.'); return { rows, wrong, late, total: amt * rows.length };
  }
  return { list, name, add, days, long, paid, pan, panOk, money, make };
})();
if (typeof module !== 'undefined') module.exports = Rent;
