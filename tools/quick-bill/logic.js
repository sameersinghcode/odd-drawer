const Bill = (() => {
  const paise = v => { const n = parseFloat(String(v).replace(/[,\s₹]/g, '')); return isFinite(n) ? Math.round(n * 100) : 0; };
  function work(items, rate, other) { const rows = items.map(i => ({ name: (i.name || '').trim(), qty: Math.max(0, parseFloat(i.qty) || 0), rate: paise(i.rate) })).filter(i => i.name || i.rate).map(i => ({ ...i, amt: Math.round(i.qty * i.rate) })), sub = rows.reduce((a, r) => a + r.amt, 0), half = Math.round(sub * rate / 200), tax = !rate ? [] : other ? [[`IGST ${rate}%`, Math.round(sub * rate / 100)]] : [[`CGST ${rate / 2}%`, half], [`SGST ${rate / 2}%`, half]]; return { rows, sub, tax, total: sub + tax.reduce((a, t) => a + t[1], 0) }; }
  const money = p => (p < 0 ? '-' : '') + '₹' + (Math.abs(p) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const A = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' '), T = '  Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');
  const say = n => n < 20 ? A[n] : n < 100 ? T[n / 10 | 0] + (n % 10 ? '-' + A[n % 10].toLowerCase() : '') : n < 1000 ? A[n / 100 | 0] + ' hundred' + (n % 100 ? ' ' + say(n % 100).toLowerCase() : '') : n < 1e5 ? say(n / 1e3 | 0) + ' thousand' + (n % 1e3 ? ' ' + say(n % 1e3).toLowerCase() : '') : n < 1e7 ? say(n / 1e5 | 0) + ' lakh' + (n % 1e5 ? ' ' + say(n % 1e5).toLowerCase() : '') : say(Math.floor(n / 1e7)) + ' crore' + (n % 1e7 ? ' ' + say(n % 1e7).toLowerCase() : '');
  const words = p => say(Math.floor(p / 100)) + ' rupees' + (p % 100 ? ' and ' + say(p % 100).toLowerCase() + ' paise' : '') + ' only';
  const next = s => /\d+$/.test(s) ? s.replace(/\d+$/, d => String(+d + 1).padStart(d.length, '0')) : '1';
  return { work, money, words, next };
})();
if (typeof module !== 'undefined') module.exports = Bill;
