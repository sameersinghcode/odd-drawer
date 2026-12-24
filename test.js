// node test.js : checks the maths and wording behind every tool.
const A = require('assert'), L = n => require(`./tools/${n}/logic.js`);
const s = L('scope-creep'), j = { price: 40000, hours: 40, extras: [{ name: 'a', hours: 10, paid: false }, { name: 'b', hours: 5, paid: true }] };
A.deepEqual(s.sum(j), { free: 10, paid: 5, rate: 1000, now: 800, lost: 10000, size: .25 });
A.equal(s.sum({ price: 5, hours: 0, extras: [] }).now, 0); A(!s.message(j, String).includes('• b')); A.equal(s.message({ ...j, extras: [] }, String), '');

const n = L('nudge-dial'); A.equal(n.en.length, 7); A.equal(n.hi.length, 7);
for (const l of ['en', 'hi']) for (let i = 0; i < 7; i++) A(!/[{}]|undefined/.test(n.write(i, l, { days: 9 })));
A.equal(n.write(6, 'en', { days: 0 }), n.write(1, 'en', { days: 0 })); // never call an on-time invoice late
A(n.write(2, 'en', { days: 1 }).includes('1 day late')); A.equal(n.write(0, 'en', { name: '$& {a}', days: 1 }).includes('$& {a}'), true);
const d = n.diff('the old cat sat', 'the new cat sat'); A.deepEqual(d.map(x => x[1]), [false, true, false, false]);

const w = L('word-bill'); A.equal(w.words("don't stop, 3.5 now"), 4); A.equal(w.split('One. Two! v2.0 is out\nThree').length, 4); A.equal(w.lines('').length, 0);
A.equal(w.words('नमस्ते दोस्तों'), 2); A.equal(Math.round(w.secs(238, 2)), 120); A.equal(w.time(59.6), '1m 00s'); A.equal(w.time(3725), '1h 02m');
A(w.lines('Hope you are all doing well!')[0].filler); A(!w.lines('Please send me your final files by Wednesday at 5 pm.')[0].filler);

const o = L('overflow'); A.equal(o.free(8), 112); A.deepEqual(o.fits([{ hours: 60 }, { hours: 40 }, { hours: 20 }], 100), [true, true, false]); A(o.verdict(100, 104).over); A.equal(o.verdict(100, 99).big, '1 hour left');

const t = L('table-town'); for (const [a, b] of [['₹1,20,000', 120000], ['$4.5k', 4500], ['(300)', -300], ['-12%', -12], ['2 cr', 2e7], ['Rs. 50', 50], ['1.2L', 120000]]) A.equal(t.num(a), b, a);
A(isNaN(t.num('Mumbai'))); A(isNaN(t.num('2026-01-02'))); A.deepEqual(t.cells('"a, ""b""",2', ','), ['a, "b"', '2']);
const p = t.parse('City\tOrders\nA\t5\nB\t9'); A.deepEqual(p.nums, [1]); A.deepEqual(t.lots(p, 1).map(x => x.name), ['B', 'A']);
A.equal(t.parse('A,5\nB,9').rows.length, 2); A.equal(new Set(t.spiral(100).map(String)).size, 100); A.equal(t.parse('').rows.length, 0);

const g = L('gut-coin'); A(g.read(null).torn); A.equal(g.read('X', 'Y', 800).head, 'X.'); let h = 0; for (let i = 0; i < 4000; i++) h += g.flip(); A(h > 1800 && h < 2200);
const b = L('split-bill'), sum = a => a.reduce((x, y) => x + y, 0);
for (const [x, y] of [['1,240.00', 124000], ['240', 24000], ['240,50', 24050], ['1,20,000', 12000000]]) A.equal(b.cents(x), y, x);
const r = b.parse('SPICE HOUSE\nGSTIN 06ABCDE1234F1Z5\nBill No 482  12/12/26\nItem Qty Rate Amount\nPaneer Tikka 1 320.00 320.00\nMasala Dosa 2 140.00 280.00\n3 x Coke 180.00\nSub Total 780.00\nCGST 2.5% 19.50\nSGST 2.5% 19.50\nDiscount 50.00\nGrand Total 769.00\nCash 800.00');
A.deepEqual(r.items, [{ name: 'Paneer Tikka', amt: 32000 }, { name: '2 × Masala Dosa', amt: 28000 }, { name: '3 × Coke', amt: 18000 }]); A.equal(r.total, 76900); A.equal(sum(r.extras.map(e => e.amt)), -1100);
A.equal(b.parse('Butter Naan           El 50.00 200.00').items[0].name, 'Butter Naan');
A.deepEqual(b.share(100, [1, 1, 1]), [34, 33, 33]); A.equal(sum(b.share(-1001, [3, 0, 4])), -1001);
for (let i = 0; i < 300; i++) { const n = 2 + i % 6, its = Array.from({ length: 1 + i % 9 }, (_, k) => ({ amt: 1 + (i * 7919 + k * 104729) % 90000, who: [k % n, (k * 3) % n].filter((v, j, a) => a.indexOf(v) === j) })), w = b.work(its, [{ amt: i * 13 - 900 }], n, i % 2); A.equal(sum(w.each), w.bill + w.ext); } // shares always equal the bill
console.log('all tools ok');
