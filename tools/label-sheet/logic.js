const Labels = (() => {
  const SIZE = { '3x8': [3, 8, 63.5, 33.9], '2x7': [2, 7, 99.1, 38.1], '2x4': [2, 4, 99.1, 67.7] };
  // "Rose, 120, 6" => name, price, copies. Splits on comma, tab or |, and keeps commas inside numbers like 1,200.
  function read(text) { const out = []; for (const l of text.split('\n')) { if (!l.trim()) continue; const p = l.replace(/(\d),(?=(?:\d{2},)*\d{3}(?:\D|$))/g, '$1\0').split(/\t|\||,/).map(s => s.replace(/\0/g, ',').trim()), name = p[0], m = (p[2] || '').match(/\d+/), one = p.length === 2 && /^x\s*\d+$/i.test(p[1]); let price = one ? '' : p[1] || ''; if (/^\d[\d,.]*$/.test(price)) price = '₹' + price; const n = Math.min(500, Math.max(1, one ? +p[1].match(/\d+/)[0] : m ? +m[0] : 1)); for (let i = 0; i < n && out.length < 2000; i++) out.push({ name, price }); } return out; }
  function spot(size, i) { const [c, r, w, h] = SIZE[size], gx = c === 3 ? 2.5 : 2.5, x0 = (210 - c * w - (c - 1) * gx) / 2, y0 = (297 - r * h) / 2, k = i % (c * r); return { page: Math.floor(i / (c * r)), x: x0 + (k % c) * (w + gx), y: y0 + Math.floor(k / c) * h, w, h }; }
  return { SIZE, read, spot };
})();
if (typeof module !== 'undefined') module.exports = Labels;
