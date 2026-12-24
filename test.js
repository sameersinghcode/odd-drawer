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

const c = L('chat-to-calendar'), at = new Date(2026, 11, 24, 14, 0), when = m => { const r = c.read(m, at), d = r.at; return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${c.pad(d.getMinutes())} ${r.title}`; };
for (const [m, w] of [['Lunch on Friday 1pm at Haveli', '12/25 13:00 Lunch at Haveli'], ['Kal shaam 5 baje dentist', '12/25 17:00 Dentist'], ['कल सुबह 10 बजे डॉक्टर', '12/25 10:00 डॉक्टर'], ['Site visit 3/1 at 4', '1/3 16:00 Site visit'], ['Call the bank in 2 hours', '12/24 16:00 Call the bank'], ['parson raat 9 baje dinner', '12/26 21:00 Dinner'], ['raat 12 baje cake', '12/25 0:00 Cake'], ['exam monday 9:30 to 11:30 am', '12/28 9:30 Exam'], ['flight 15 Jan 2027 06:45', '1/15 6:45 Flight'], ['pay rent on 5th', '1/5 10:00 Pay rent']]) A.equal(when(m), w);
A(!c.read('Buy 2 milk packets', at).time); for (const l of c.ics({ title: 'कॉल, '.repeat(30), at, len: 60, remind: 15, note: 'a;b\nc' }, 'x', at).split('\r\n')) A(Buffer.byteLength(l) <= 75);

const q = L('any-qr'); A.equal(q.make('upi', { id: 'ab@bank', name: 'Ram & Co', amt: '1,200' }).text, 'upi://pay?pa=ab@bank&pn=Ram%20%26%20Co&am=1200.00&cu=INR'); A(q.make('upi', { id: 'nope' }).error); A(q.make('upi', { id: 'ab@bank', amt: '-5' }).error);
A.equal(q.make('wifi', { ssid: 'A;B', pass: 'p"1' }).text, 'WIFI:T:WPA;S:A\\;B;P:p\\"1;;'); A.equal(q.make('wa', { num: '98765 43210' }).text, 'https://wa.me/919876543210'); A.equal(q.make('link', { url: 'a.com/x?y=1' }).text, 'https://a.com/x?y=1'); A.equal(q.make('link', { url: 'hello there' }).text, 'hello there');

const z = L('every-size'); A.deepEqual(z.crop(1000, 500, 100, 100, 0, .5), [0, 0, 500, 500]); A.deepEqual(z.crop(1000, 500, 100, 100, .9, .5), [500, 0, 500, 500]);
const v = L('clean-scan'), f = v.warp([[0, 0], [10, 0], [12, 20], [-2, 20]]); for (const [i, u] of [[0, [0, 0]], [1, [1, 0]], [2, [1, 1]], [3, [0, 1]]]) f(...u).forEach((x, k) => A(Math.abs(x - [[0, 0], [10, 0], [12, 20], [-2, 20]][i][k]) < 1e-9)); A.deepEqual(v.shape([[0, 0], [100, 0], [100, 140], [0, 140]], 1754), [1240, 1754]);
{ const G = new Uint8Array(100 * 80).fill(40); for (let y = 20; y < 60; y++) for (let x = 25; x < 75; x++) G[y * 100 + x] = 220; v.corners(G, 100, 80).forEach((p, i) => { A(Math.abs(p[0] - [.25, .75, .75, .25][i]) < .02 && Math.abs(p[1] - [.25, .25, .75, .75][i]) < .02); }); for (let y = 0; y < 80; y++) for (let x = 0; x < 100; x++) G[y * 100 + x] *= 1.1 - Math.hypot(x - 50, y - 40) / 62; v.corners(G, 100, 80).forEach((p, i) => { A(Math.abs(p[0] - [.25, .75, .75, .25][i]) < .02 && Math.abs(p[1] - [.25, .25, .75, .75][i]) < .02, 'shadowed corners'); }); A.equal(v.corners(new Uint8Array(8000).fill(9), 100, 80)[0][0], .03); }

const k = L('tight-cut'), R = 8000, tone = new Float32Array(R * 6); for (let i = 0; i < tone.length; i++) { const t = i / R; tone[i] = (t > 1 && t < 2) || (t > 4 && t < 5) ? Math.sin(i * .3) * .5 : Math.sin(i * 7.7) * .001; }
const ps = k.keep(tone, R, .2), secs = ps.reduce((a, [x, y]) => a + y - x, 0) / R; A.equal(ps.length, 2); A(secs > 2.2 && secs < 2.6); A.deepEqual(k.keep(new Float32Array(R), R), [[0, R]]); A.equal(k.join([tone], ps, R)[0].length, Math.round(secs * R)); A.equal(k.wav([tone, tone], R).length, 44 + tone.length * 4);
const pp = L('passport-sheet'); for (const pa of ['4x6', 'a4']) for (const [, w1, h1] of pp.KINDS) { const y = pp.layout(pa, w1, h1); A(y.at.length >= 2); for (const [a, b1] of y.at) A(a >= 2.9 && b1 >= 2.9 && a + w1 <= y.W - 2.9 && b1 + h1 <= y.H - 2.9); }
const bl = L('quick-bill'), w1 = bl.work([{ name: 'a', qty: '3', rate: '1,250.50' }, { name: '', qty: 1, rate: '' }], 18, false); A.equal(w1.sub, 375150); A.equal(w1.total, 375150 + 33764 * 2); A.equal(bl.work([{ name: 'a', qty: .1, rate: .2 }], 0).total, 2); A.equal(bl.money(12345678), '₹1,23,456.78'); A.equal(bl.words(10500050), 'One lakh five thousand rupees and fifty paise only'); A.equal(bl.next('A-099'), 'A-100');
const lb = L('label-sheet'); A.deepEqual(lb.read('Rose, 1,200, 2\nTulsi\t30\nGift, x3').map(x => x.name + x.price), ['Rose₹1,200', 'Rose₹1,200', 'Tulsi₹30', 'Gift', 'Gift', 'Gift']); A.deepEqual(lb.read('Rose, 120, 4').length, 4); A.equal(lb.read('Rose,120')[0].price, '₹120'); A.equal(lb.read('Rose,40,12').length, 12); A.equal(lb.read('Bed,1,20,000')[0].price, '₹1,20,000'); for (const k in lb.SIZE) { const [c, r] = lb.SIZE[k], e = lb.spot(k, c * r - 1); A(e.page === 0 && e.x + e.w <= 210 && e.y + e.h <= 297 && lb.spot(k, 0).x > 0); }
const tl = L('wall-poster'), pl = tl.plan(1500, 2000, 3, false), z1 = pl.at[pl.at.length - 1]; A(Math.abs(z1.x + z1.w - pl.W) < 1e-6 && Math.abs(z1.y + z1.h - pl.H) < 1e-6); for (const c of [1, 2, 6]) for (const w of [true, false]) for (const [a, b] of [[4000, 300], [300, 4000], [1000, 1000]]) A(tl.plan(a, b, c, w).at.every(t => t.h > 0));
const sl = L('slide-post'); A.deepEqual(sl.read('Title\n\nHead\nbody one\nbody two'), [{ head: 'Title', body: [] }, { head: 'Head', body: ['body one', 'body two'] }]);
const gr = L('frame-grab'), fr = [1, 2, 3, 4].map((t, i) => ({ t, sharp: [5, 9, 8, 1][i], tiny: [[0], [100], [101], [200]][i] })); A.deepEqual(gr.best(fr, 3).map(f => f.t), [1, 2, 4]); A.equal(gr.best(fr, 9).length, 4);
const tb = L('photo-to-table'), wd = (t, x, y, n = t.length * 10) => ({ t, x0: x, x1: x + n, y0: y, y1: y + 20 }); A.deepEqual(tb.build([wd('Price', 300, 0), wd('Item', 0, 2), wd('Clay', 0, 40), wd('pot', 48, 41), wd('85', 330, 40)]), [['Item', 'Price'], ['Clay pot', '85']]); A.equal(tb.num('₹1,200.50'), 1200.5); A.equal(tb.num('00123'), null); A.equal(tb.num('9996'), 9996); A(new TextDecoder().decode(tb.xlsx([['=1+1', 'a<b']])[4].bytes).includes('<t xml:space="preserve">=1+1</t>'));
const F = require('./shared/tools.js'), top = q => F.search(q)[0]?.slug, dirs = require('fs').readdirSync('./tools').filter(d => !d.startsWith('.')); A.deepEqual(F.ALL.map(t => t.slug).sort(), dirs.sort()); // a new tool must be added to the list
{ const wrong = Object.entries({ 'reduce photo size': 'under-kb', 'compres photo': 'under-kb', 'jpg to pdf': 'clean-scan', 'hide phone number': 'hide-it', 'blur face': 'hide-it', 'photo to excel': 'photo-to-table', 'make invoice': 'quick-bill', 'wifi qr': 'any-qr', 'remove silence': 'tight-cut', 'passport size photo': 'passport-sheet', 'signature transparent': 'sign-lift', 'split restaurant bill with friends': 'split-bill', 'remind me': 'chat-to-calendar', 'instagram carousel': 'slide-post', 'join screenshots': 'long-shot', 'price tags': 'label-sheet', 'video to photo': 'frame-grab', 'big poster print': 'wall-poster', 'हिसाब': 'split-bill', 'याद': 'chat-to-calendar', 'upi': 'any-qr' }).filter(([q, s]) => top(q) !== s).map(([q]) => q + ' -> ' + F.search(q).slice(0, 3).map(t => t.slug)); A.deepEqual(wrong, []); } A.deepEqual(F.search('zzzz'), []); A.deepEqual(F.search(' '), []);
const fl = (...n) => F.forFiles(n.map(name => ({ name, type: '' }))).map(t => t.slug); A.equal(fl('Screenshot 1.png')[0], 'hide-it'); A.deepEqual(fl('a.jpg', 'b.jpg').sort(), ['catalogue-maker', 'clean-scan', 'long-shot']); A.equal(fl('IMG.MOV')[0], 'frame-grab'); A.deepEqual(fl('a.mp3'), ['tight-cut']); A.equal(fl('s.csv')[0], 'table-town'); A.deepEqual(fl('a.pdf'), []); A.deepEqual(fl('a.jpg', 'b.mp3'), []);
const kb = L('under-kb'), fake = async (s, q1) => Math.round(9e5 * s * s * q1 * q1 + 700); (async () => {
  for (const m of [2e4, 5e4, 2e5, 5e6]) { const r = await kb.best(fake, m); A(await fake(r.s, r.q) <= m); A(m > 9e5 || await fake(r.s, r.q) > m * .8); } A.equal(await kb.best(fake, 600, true), null);
  console.log('all tools ok');
})();
