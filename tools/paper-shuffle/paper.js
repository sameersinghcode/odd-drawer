const EX = `1. Which one is a fruit?
a) Carrot
*b) Mango
c) Potato
d) None of these

2. How many days are in a week?
a) 5
b) 6
*c) 7
d) 8

3. सूरज किस दिशा से निकलता है?
*a) पूरब
b) पश्चिम
c) उत्तर
d) दक्षिण

4. Which of these can fly?
a) Sparrow
b) Butterfly
c) Bat
*d) All of these

5. What do plants need to grow?
a) Only darkness
*b) Water, air and sunlight
c) Only sand
d) Nothing at all`;
const old = store.get('paper-shuffle', null); let sample = !old?.text, seed = old?.seed || 0, sets = old?.sets || 4, made = null, list = [], tab = 0, cur = 0, busy = false, wait; const T = $('#text'), cv = $('#cv'), PW = 595.3, PH = 841.9, X = 46, W = PW - X * 2, F = '500 $ "Funnel Display", Hind, system-ui, sans-serif', B = '700 $ "Funnel Display", Hind, system-ui, sans-serif', S = 12, L = 17;
const say = t => ($('#state').textContent = t), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, fresh = () => 1 + Math.floor(Math.random() * 899999), keep = () => { if (!sample) store.set('paper-shuffle', { text: T.value, seed, sets, title: $('#title').value, qs: $('#qs').checked, cs: $('#cs').checked, last: $('#last').checked }); };
// The code on every page comes from the shuffle and everything that shapes it, so papers and keys with one code belong together.
const code = () => { let h = 2166136261; for (const ch of JSON.stringify([list.map(q => [q.q, q.picks, q.right]), made.sets.map(s => s.items)])) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return (h >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(-6); }, wide = (s, f = F, n = S) => Paper.wide(s, f, n), wrap = (s, w, f) => Paper.wrap(s, w, x => wide(x, f));
let mark = '', books = [];
function book(set) { // the pages of one set, as lists of blocks that are never cut in two
  const out = [[]]; let left = 640; set.items.forEach((it, n) => { const q = list[it.from], head = wrap(q.q, W - 30, B), pick = it.order.map((k, i) => ({ a: `(${Shuffle.LET[i].toLowerCase()})`, t: q.picks[k] })), long = Math.max(...pick.map(p => wide(p.t))) + 26, cols = long < (W - 30) / 4 - 8 && pick.length % 4 === 0 ? 4 : long < (W - 30) / 2 - 10 ? 2 : 1, cw = (W - 30) / cols, l = pick.map(p => ({ ...p, l: wrap(p.t, cw - 34, F) })), rows = []; for (let i = 0; i < l.length; i += cols) rows.push(l.slice(i, i + cols)); const h = head.length * L + 5 + rows.reduce((a, r) => a + Math.max(...r.map(p => p.l.length)) * L + 3, 0) + 13; if (h > left && out.at(-1).length) { out.push([]); left = 730; } out.at(-1).push({ n: n + 1, head, rows, cw, h }); left -= h; }); return out;
}
function foot(p, a, b) { p.line(X, PH - 42, W, .5, '#999'); p.text(a, X, PH - 26, F, 9.5, '#444'); p.text(b, PW - X, PH - 26, F, 9.5, '#444', 'right'); }
function heading(p, set, sub) { let t = $('#title').value.trim() || 'Question paper'; while (wide(t, B, 22) > W - 100) t = t.slice(0, -2).trimEnd() + '…'; p.text(t, X, 66, B, 22); p.text(sub, X, 86, F, 11, '#444'); p.line(PW - X - 80, 38, 80, 52, '#111'); p.text('SET ' + set, PW - X - 40, 71, B, 22, '#fff', 'center'); }
function paper(s, i) { const p = Paper.sheet(PW, PH), set = made.sets[s], b = books[s]; let y = 50; if (!i) { heading(p, set.name, many(list.length, 'question')); for (const [t, x, w] of [['Name', X, 220], ['Roll no.', X + 232, 130], ['Date', X + 374, W - 374]]) { const a = p.text(t, x, 122, F, 11); p.line(x + a + 6, 124, w - a - 6, .6); } p.line(X, 138, W, 1.2); y = 156; }
  for (const q of b[i]) { let at = y + 12; p.text(`${q.n}.`, X, at, B, S); for (const l of q.head) { p.text(l, X + 30, at, B, S); at += L; } at += 5; for (const r of q.rows) { r.forEach((c, k) => { const x = X + 30 + k * q.cw; p.text(c.a, x, at, F, S); c.l.forEach((l, j) => p.text(l, x + 24, at + j * L, F, S)); }); at += Math.max(...r.map(c => c.l.length)) * L + 3; } y += q.h; } foot(p, `Set ${set.name}   Code ${mark}`, `Page ${i + 1} of ${b.length}`); return p; }
const PER = 100; function key(s, i) { const p = Paper.sheet(PW, PH), set = made.sets[s], all = Math.ceil(set.key.length / PER); heading(p, set.name, 'Answer key. Keep this away from the papers.'); p.line(X, 104, W, 1.2); const cw = W / 4; set.key.slice(i * PER, i * PER + PER).forEach((k, n) => { const x = X + Math.floor(n / 25) * cw, y = 134 + n % 25 * 25; if (n % 2) p.line(x, y - 16, cw - 14, 24, '#f0f0f0'); p.text(`${i * PER + n + 1}.`, x + 34, y, F, 13, '#444', 'right'); p.text(k.toLowerCase(), x + 50, y, B, 15); p.text(`yours: ${set.items[i * PER + n].from + 1}`, x + cw - 22, y, F, 8.5, '#777', 'right'); }); p.text('“yours” is the place of that question in the list you typed.', X, PH - 54, F, 9.5, '#555'); foot(p, `Key for set ${set.name}   Code ${mark}`, `Page ${i + 1} of ${all}`); return p; }
const plan = what => made ? what === 'key' ? made.sets.flatMap((s, k) => Array.from({ length: Math.ceil(s.key.length / PER) }, (_, i) => () => key(k, i))) : books.flatMap((b, k) => b.map((_, i) => () => paper(k, i))) : [];
function view() { const l = !made ? [] : tab === 'key' ? plan('key') : books[tab].map((_, i) => () => paper(tab, i)); $('#view').hidden = $('#tabs').hidden = !l.length; if (!l.length) return; cur = Math.min(cur, l.length - 1); const p = l[cur](), c = cv.getContext('2d'); cv.width = p.cv.width; cv.height = p.cv.height; c.drawImage(p.cv, 0, 0); cv.ariaLabel = tab === 'key' ? 'Preview of the answer keys' : `Preview of set ${Shuffle.LET[tab]}`; $('#n').textContent = `Page ${cur + 1} of ${l.length}`; $('#prev').disabled = !cur; $('#next').disabled = cur >= l.length - 1; document.querySelector('.turn').hidden = l.length < 2; }
function tabs() { if (tab !== 'key' && tab >= sets) tab = 0; $('#tabs').replaceChildren(...[...made.sets.map((s, i) => [i, `Set ${s.name}`]), ['key', 'Answer keys']].map(([v, t]) => { const b = document.createElement('button'); b.value = v; b.textContent = t; b.setAttribute('aria-pressed', v === tab); return b; })); }
function run() {
  clearTimeout(wait); const r = Shuffle.parse(T.value); list = r.list; const bad = r.errors, none = !list.length && !bad.length; made = null; if (!none && !bad.length && list.length <= 300) { seed ||= fresh(); made = Shuffle.make(list, { sets, questions: $('#qs').checked, choices: $('#cs').checked, last: $('#last').checked, seed }); books = made.sets.map(book); mark = code(); tabs(); }
  $('#bad').hidden = !bad.length; $('#bad').replaceChildren(); if (bad.length) { const b = document.createElement('b'), u = document.createElement('ul'); b.textContent = `${many(bad.length, 'thing')} to fix`; u.append(...bad.slice(0, 12).map(e => { const li = document.createElement('li'), g = document.createElement('button'); g.textContent = `Line ${e.line}`; g.onclick = () => jump(e.line); li.append(g, e.say); return li; })); if (bad.length > 12) { const li = document.createElement('li'); li.textContent = `And ${bad.length - 12} more.`; u.append(li); } $('#bad').append(b, u); }
  const stay = made && $('#cs').checked ? list.map((q, i) => Shuffle.points(q) ? i + 1 : 0).filter(Boolean) : []; $('#sum').textContent = none ? 'No questions yet' : bad.length ? '' : list.length > 300 ? '300 questions is the most here' : `${many(list.length, 'question')}, ${sets} sets`; say([sample && made && 'This is an example. Paste your own questions over it.', stay.length && `Question ${stay.slice(0, 6).join(', ')}${stay.length > 6 ? '…' : ''}: choices kept in order, because one of them names others by letter.`, made?.twins && 'Too few questions to make every set different.'].filter(Boolean).join(' ')); $('#save').disabled = $('#key').disabled = busy || !made; view(); keep();
}
function jump(n) { const l = T.value.split('\n'), a = l.slice(0, n - 1).reduce((s, x) => s + x.length + 1, 0); T.focus(); T.setSelectionRange(a, a + (l[n - 1] || '').length); T.scrollTop = Math.max(0, (n - 4) * 25.5); }
T.oninput = () => { if (sample) { sample = false; seed = fresh(); if ($('#title').value === 'Weekly quiz') $('#title').value = ''; } made = null; $('#save').disabled = $('#key').disabled = true; clearTimeout(wait); wait = setTimeout(run, 300); }; T.onfocus = () => { if (sample) T.select(); }; $('#title').oninput = () => { view(); keep(); }; for (const i of ['#qs', '#cs', '#last']) $(i).onchange = run; Files.pick($('#sets'), v => { sets = +v; run(); }); $('#mix').onclick = () => { seed = fresh(); run(); if (made) say('Shuffled again. Papers and keys downloaded before have an older code and do not match these.'); }; $('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.value === 'key' ? 'key' : +b.value; cur = 0; for (const x of $('#tabs').children) x.setAttribute('aria-pressed', x === b); view(); };
$('#prev').onclick = () => { cur--; view(); }; $('#next').onclick = () => { cur++; view(); }; $('#wipe').onclick = () => { sample = false; T.value = $('#title').value = ''; seed = 0; run(); store.set('paper-shuffle', null); T.focus(); say('Cleared from this browser.'); };
const save = (what, name) => async () => { if (!made) return; busy = true; $('#save').disabled = $('#key').disabled = true; const m = mark, l = plan(what); say('Making the PDF…'); let t; try { const b = await Paper.pdf(l.length, i => { if (mark !== m || !made) throw Error('The questions changed while this was being made. Press download again.'); return l[i](); }); Files.save(b, name); t = `Saved ${many(l.length, 'page')}, code ${m}.${what === 'key' ? '' : ' Now download the answer keys too. If you print on both sides, print one set at a time.'}`; } catch (e) { t = e.message; } busy = false; $('#save').disabled = $('#key').disabled = !made; say(t); };
$('#save').onclick = save('paper', 'question-papers.pdf'); $('#key').onclick = save('key', 'answer-keys.pdf');
T.value = sample ? EX : old.text; $('#title').value = sample ? 'Weekly quiz' : old.title || ''; if (sample) seed = 12; else { $('#qs').checked = old.qs; $('#cs').checked = old.cs; $('#last').checked = old.last; for (const b of $('#sets').children) b.setAttribute('aria-pressed', +b.value === sets); } $('#sum').textContent = 'Getting ready…'; Promise.all(['500 30px "Funnel Display"', '700 30px "Funnel Display"', '600 30px Hind'].map(f => document.fonts.load(f, 'Aअ'))).catch(() => {}).then(run);
