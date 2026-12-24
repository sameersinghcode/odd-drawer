// The yearly rate hidden in a loan: the one rate at which the instalments are worth exactly the money you got. Money is a plain number, months are whole.
const Rate = (() => {
  const num = s => { const t = String(s).replace(/[०-९]/g, c => c.charCodeAt(0) - 0x966).replace(/[\s,₹$€£%]/g, ''); return /^\d*\.?\d+$|^\d+\.$/.test(t) ? +t : NaN; };
  const worth = (emi, n, r) => Math.abs(r) < 1e-12 ? emi * n : emi * -Math.expm1(-n * Math.log1p(r)) / r; // today's worth of n instalments, the first one a month away
  // Monthly rate at which n instalments of emi are worth `got`. null when they add up to less than that. The worth only falls as the rate rises, so halving the gap always finds it.
  function solve(got, emi, n) { if (!(got > 0) || emi * n < got - 1e-9) return null; if (emi * n - got < 1e-9) return 0; let a = 0, b = 1; while (worth(emi, n, b) > got) { b *= 2; if (b > 1e6) return null; } for (let i = 0; i < 200 && b - a > 1e-16; i++) { const m = (a + b) / 2; if (worth(emi, n, m) > got) a = m; else b = m; } return (a + b) / 2; }
  // o: { loan, months, emi } or { loan, months, flat }, and fee and first (instalments paid on the first day). Returns { why } for numbers that cannot be a loan.
  function work({ loan, months, emi, flat, fee = 0, first = 0 }) {
    if (!(loan > 0)) return { why: 'Type the loan amount.' }; if (!Number.isInteger(months) || months < 1) return { why: 'Type the number of months, as a whole number.' }; if (months > 600) return { why: 'That is over 50 years. Type the time in months.' };
    if (flat !== undefined) { if (!(flat >= 0)) return { why: 'Type the flat rate for a year.' }; if (flat > 200) return { why: 'A flat rate over 200% a year looks wrong. Check it.' }; emi = (loan + loan * flat / 100 * months / 12) / months; } if (!(emi > 0)) return { why: 'Type the monthly instalment.' };
    if (!(fee >= 0)) return { why: 'The fee is not a number. Leave it empty if there is none.' }; if (!Number.isInteger(first) || first < 0 || first >= months) return { why: 'Instalments paid on the first day must be a whole number, less than the number of months.' };
    const n = months - first, paid = emi * months, bare = solve(loan - first * emi, emi, n); if (emi * months < loan - 1e-6) return { why: 'These instalments add up to less than the loan. Check the instalment and the months.' }; const got = loan - fee - first * emi; if (!(got > 0)) return { why: 'The fee and the first instalments are as much as the loan. Check them.' };
    const m = solve(got, emi, n); if (m === null || bare === null) return { why: 'No rate fits these numbers. Check them.' }; return { emi, months, first, fee, loan, got, month: m, year: m * 1200, grown: ((1 + m) ** 12 - 1) * 100, bare: bare * 1200, paid: paid + fee, cost: paid + fee - loan, flat: (paid - loan) / loan / months * 1200 };
  }
  // Month by month, as a lender counts it: on the loan itself, before the fee. The last row ends on nothing owed.
  function table(w) { const r = w.bare / 1200, rows = []; let owe = w.loan; for (let k = 0; k < w.first; k++) { owe -= w.emi; rows.push({ m: 0, pay: w.emi, interest: 0, off: w.emi, owe }); } for (let k = 1; k <= w.months - w.first; k++) { const interest = owe * r, off = w.emi - interest; owe -= off; rows.push({ m: k, pay: w.emi, interest, off, owe: k === w.months - w.first || Math.abs(owe) < .005 ? 0 : owe }); } return rows; }
  function compare(a, b) { const rate = a.year - b.year, cost = a.paid - a.loan - (b.paid - b.loan); return { rate: Math.abs(rate) < .005 ? '' : rate < 0 ? 'A' : 'B', cost: Math.abs(cost) < .5 ? '' : cost < 0 ? 'A' : 'B', same: Math.abs(a.loan - b.loan) < .5 }; }
  return { num, solve, worth, work, table, compare };
})();
if (typeof module !== 'undefined') module.exports = Rate;
