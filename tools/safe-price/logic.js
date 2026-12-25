// One good delivery has to pay for the broken ones too.
const Price = (() => {
  const KEYS = ['item', 'pack', 'ship', 'paid', 'other', 'fee', 'bad', 'gain'], num = s => { const t = String(s ?? '').replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/[₹$€£,\s%]/g, ''); return t === '' ? 0 : /^\d*\.?\d+$|^\d+\.$/.test(t) ? +t : NaN; };
  function error(v) { const k = KEYS.find(k => !(v[k] >= 0) || v[k] > 1e9); if (k) return { k, t: 'Use plain numbers, like 45 or 45.50.' }; if (v.fee >= 100) return { k: 'fee', t: 'The fee must be less than 100%.' }; if (v.bad >= 100) return { k: 'bad', t: 'Broken parcels must be fewer than 100 in 100.' }; if (v.back && v.fee + v.bad >= 100) return { k: 'bad', t: 'With this fee and this many refunds, no price is safe.' }; return null; }
  // Per order taken. again: every buyer ends with a good parcel, so 1 / (1 - b) parcels are sent. back: one parcel each, the money of the broken ones is returned, the fee on it is not.
  function split(v, price) { const b = v.bad / 100, f = v.fee / 100, take = price + v.paid, one = v.item + v.pack + v.ship + v.other, lost = v.back ? b * take : one * (b / (1 - b)), fee = f * take; return { take, item: v.item, pack: v.pack + v.other, ship: v.ship, fee, lost, keep: take - one - fee - lost }; }
  function least(v, gain = 0) { const b = v.bad / 100, f = v.fee / 100, one = v.item + v.pack + v.ship + v.other, p = (v.back ? (one + gain) / (1 - b - f) : (one / (1 - b) + gain) / (1 - f)) - v.paid; return Math.max(0, p); }
  const up = p => Math.ceil(Math.round(p * 1e6) / 1e6); // a whole rupee, never rounded down into a loss
  return { KEYS, num, error, split, least, up };
})();
if (typeof module !== 'undefined') module.exports = Price;
