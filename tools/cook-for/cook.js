const EX = `Paneer curry
Serves 4

Ingredients
250 g paneer
2 onions, chopped
3 tomatoes
1 1/2 cups water
1/2 cup curd
2 tbsp oil
1 tsp cumin seeds
1/2 tsp haldi
4 cloves garlic
Salt to taste

Method
1. Heat 2 tbsp oil. Add the cumin and let it crackle for 30 seconds.
2. Fry the onions for 8 to 10 minutes until brown.
3. Add garlic, tomatoes and haldi. Cook for 6 minutes.
4. Stir in the curd, then 1 1/2 cups water. Simmer for 12 minutes.
5. Add the paneer and cook for 3 minutes more.`;
const T = $('#text'), PAPER = { a4: [595.28, 841.89], letter: [612, 792] }, F = '500 $ "Funnel Display", Hind, "Kohinoor Devanagari", "Noto Sans Devanagari", system-ui, sans-serif', B = F.replace('500', '700'); let paper = 'a4', got = null, wait = 0, sample = true, busy = false;
const say = t => ($('#state').textContent = t), el = (t, s = '', c = '') => Object.assign(document.createElement(t), { textContent: s, className: c }), folk = id => { const s = $('#' + id).value.trim().replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966); return /^\d{1,4}$/.test(s) && +s ? +s : 0; };
function work() {
  wait = 0; got = null; const a = folk('from'), b = folk('to'), t = T.value; $('#save').disabled = $('#copy').disabled = true; $('#card').hidden = false; const stop = (h, m) => { $('#sum').textContent = h; $('#notes').replaceChildren(...(m ? [el('li', m)] : [])); $('#card').hidden = true; };
  if (!t.trim()) return stop('No recipe yet', 'Paste a recipe in the box.'); if (!a || !b) return stop('How many people?', 'Write a whole number of people in both boxes, like 4.'); if (t.length > 50000) return stop('Too long', 'This is longer than a recipe. Paste one recipe at a time.');
  const r = Cook.scale(t, a, b), k = b / a, n = r.lines.reduce((s, l) => s + l.bits.filter(x => x.was !== undefined).length, 0); got = { ...r, a, b }; $('#sum').textContent = a === b ? `For ${b}, as written` : `Now for ${b} ${b === 1 ? 'person' : 'people'}`;
  const notes = [], hot = s => { const l = el('li', s, 'hot'); notes.push(l); }; if (a !== b) { if (!n) hot('No amounts were found to change. Write them like “2 cups rice”, one on each line.'); else hot(`Times, heat and tin sizes do not scale and were left alone. ${k > 1 ? 'A bigger batch can take longer, and may need a wider pan or two rounds.' : 'A smaller batch cooks sooner, so check early and use a smaller pan.'}`); if (r.notes.length) notes.push(el('li', r.notes.join(' '))); if (r.still.length && n) notes.push(el('li', `No amount found, so not changed: ${r.still.slice(0, 5).join('; ')}${r.still.length > 5 ? `, and ${r.still.length - 5} more` : ''}.`)); if (n && (k >= 3 || k <= 1 / 3)) notes.push(el('li', 'This is a big change. Add salt, chilli and spices a little at a time and taste.')); }
  $('#notes').replaceChildren(...notes); $('#card').replaceChildren(...r.lines.map((l, i) => { const p = el('p', '', l.kind === 'head' || (!i && !/\d/.test(l.bits[0].t)) ? 'head' : ''); p.append(...l.bits.map(x => x.was === undefined ? x.t : el('mark', x.t))); return p; })); $('#save').disabled = busy; $('#copy').disabled = false;
}
const go = () => { say(''); clearTimeout(wait); wait = setTimeout(work, 200); }; T.oninput = () => { sample = false; const n = Cook.people(T.value); if (n) { $('#from').value = n; } go(); if (n) say(`The recipe says it is for ${n}.`); else if (T.value.trim()) say('Check how many the recipe is for. It does not say.'); }; $('#from').oninput = $('#to').oninput = go;
for (const b of document.querySelectorAll('.step button')) b.onclick = () => { const i = $('#' + b.dataset.to); i.value = Math.max(1, Math.min(9999, (folk(b.dataset.to) || 1) + +b.dataset.by)); say(''); work(); }; Files.pick($('#paper'), v => (paper = v)); $('#copy').onclick = e => { if (wait) { clearTimeout(wait); work(); } if (got) copyText(got.text, e.target); };
async function pdf() { const [W, H] = PAPER[paper], X = 56, w = W - 112, S = 13, L = 19, pages = [[]]; let y = 64; const add = (h, d) => { if (y + h > H - 56 && pages.at(-1).length) { pages.push([]); y = 60; } const at = y; pages.at(-1).push(g => d(g, at)); y += h; };
  got.lines.forEach((l, i) => { const t = l.bits.map(b => b.t).join('').trim(), big = !i && !/\d/.test(t), head = l.kind === 'head' || big, z = big ? 24 : head ? 15 : S; if (!t) return add(8, () => {}); if (head && i) add(6, () => {}); for (const s of Paper.wrap(t, w, x => Paper.wide(x, head ? B : F, z))) add(big ? 32 : head ? 23 : L, (g, at) => g.text(s, X, at + z, head ? B : F, z)); });
  if (got.a !== got.b) { add(12, () => {}); for (const s of [`Resized from ${got.a} to ${got.b} people. Times, heat and tin sizes were left as written, so check early or cook in rounds.`, ...got.notes]) for (const l of Paper.wrap(s, w, x => Paper.wide(x, F, 10.5))) add(15, (g, at) => g.text(l, X, at + 10.5, F, 10.5, '#444')); }
  return Paper.pdf(pages.length, i => { const g = Paper.sheet(W, H, 2.5); for (const d of pages[i]) d(g); if (pages.length > 1) g.text(`Page ${i + 1} of ${pages.length}`, W / 2, H - 28, F, 10, '#444', 'center'); return g; }); }
$('#save').onclick = async () => { if (wait) { clearTimeout(wait); work(); } if (!got || busy) return; busy = true; $('#save').disabled = true; say('Making the PDF…'); try { await Promise.all(['500 20px "Funnel Display"', '700 20px "Funnel Display"', '600 20px Hind'].map(f => document.fonts.load(f, 'Aक'))); Files.save(await pdf(), `recipe-for-${got.b}.pdf`); say('Saved. Ready to print.'); } catch { say('The PDF could not be made. Close other tabs and try again.'); } busy = false; $('#save').disabled = !got; };
if (T.value) sample = false; else T.value = EX; work(); if (sample) say('This is an example. Paste your own recipe over it.');
