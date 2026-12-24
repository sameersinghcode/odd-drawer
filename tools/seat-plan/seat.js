const EX = `Bride and groom:
Asha Example
Rohan Sample

Example family:
Meera Example
Vikram Example
दादी जी
नानी जी
Kabir Example

Sample family:
Nisha Sample
Arun Sample
Tara Sample
Dev Sample

College friends:
Zoya
Imran
Leela
Sam

Office:
Priya
Joseph
Farah

राधा उदाहरण, Neighbours
मोहन उदाहरण, Neighbours
Mr Lal`;
let old = store.get('seat-plan', null), sample = !old?.text, tables = old?.tables || [], at = new Map(old?.at || []), guests = [], moved = !!old?.moved, sel = null, drag = null; if (sample) { tables = Array.from({ length: 4 }, (_, i) => ({ name: `Table ${i + 1}`, cap: 6 })); at = new Map(); moved = false; }
const say = t => ($('#state').textContent = t), T = $('#text'), board = $('#board'), many = (n, w) => `${n} ${n === 1 ? w : { person: 'people', table: 'tables' }[w] || w + 's'}`, el = (t, s, c) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; if (c) e.className = c; return e; }, MOST = 2000;
const keep = () => { if (!sample) store.set('seat-plan', { text: T.value, tables, at: [...at], moved }); }, title = i => tables[i].name.trim() || `Table ${i + 1}`, room = () => tables.reduce((a, t) => a + t.cap, 0), size = () => tables.map((_, i) => guests.filter(g => at.get(g.id) === i).length);
function read(all) { // people already placed by hand stay where they are; only new names are seated
  guests = Seats.parse(T.value); const extra = guests.length > MOST; guests = guests.slice(0, MOST); const stay = new Map(); if (moved && !all) for (const g of guests) if (at.has(g.id)) stay.set(g.id, at.get(g.id)); if (all) moved = false; at = Seats.seat(guests, tables.map(t => t.cap), stay); if (sel && !at.has(sel)) sel = null; show(); keep(); if (extra) say(`Only the first ${MOST} people are used.`);
}
let hues = new Map(); const hue = g => { const k = g.toLowerCase(); if (!hues.has(k)) hues.set(k, hues.size * 137.5 % 360); return hues.get(k); };
function chip(g) { const b = el('button', g.name, 'g' + (g.group ? '' : ' solo')); b.dataset.id = g.id; b.style.setProperty('--h', hue(g.group)); b.setAttribute('aria-pressed', sel === g.id); b.title = g.group; if (g.group) b.ariaLabel = `${g.name}, ${g.group}`; return b; }
function show(focus) {
  const n = size(), none = guests.filter(g => !(at.get(g.id) >= 0)), used = n.filter(Boolean).length, over = n.map((v, i) => v > tables[i].cap ? i : -1).filter(i => i >= 0), cut = Seats.split(guests, at), twin = Seats.twins(guests); board.classList.toggle('moving', !!sel);
  const who = guests.find(g => g.id === sel), here = i => { const b = el('button', who ? `Move ${who.name.slice(0, 24)} here` : '', 'here'); b.dataset.to = i; b.hidden = !!who && at.get(sel) === i; return b; }, cards = tables.map((t, i) => { const c = el('section', undefined, 't' + (n[i] > t.cap ? ' over' : '')), h = el('div', undefined, 'head'), a = el('input'), s = el('span', `${n[i]} of`, 'count'), k = el('input'), l = el('div', undefined, 'names'); c.dataset.t = i; c.ariaLabel = title(i); a.value = t.name; a.maxLength = 40; a.ariaLabel = `Name of table ${i + 1}`; a.oninput = () => { t.name = a.value; keep(); }; k.type = 'number'; k.min = 1; k.max = 60; k.value = t.cap; k.ariaLabel = `Seats at ${title(i)}`; k.onchange = () => { t.cap = lim(k.value, 60, t.cap); if (moved) { show(); keep(); } else read(); }; h.append(a, s, k); l.append(...Seats.sorted(guests.filter(g => at.get(g.id) === i)).sort((x, y) => x.group < y.group ? -1 : x.group > y.group ? 1 : 0).map(chip)); c.append(h, l, here(i)); return c; });
  if (none.length) { const c = el('section', undefined, 't none'), l = el('div', undefined, 'names'); c.dataset.t = -1; c.append(el('h2', `No seat yet: ${none.length}`), l, here(-1)); c.firstChild.style.marginTop = 0; l.append(...none.map(chip)); cards.unshift(c); } board.replaceChildren(...cards);
  $('#sum').textContent = guests.length ? `${many(guests.length, 'person')}, ${many(used, 'table')}` : 'No guests yet'; $('#dim').textContent = guests.length ? sel ? `${who.name} is picked up. Press a table’s Move button, or tap the name again to put it down.` : 'Drag a name to another table. On a phone, hold it first. Or tap a name, then choose its table.' : 'Paste your guest list to begin.';
  const short = guests.length - room(), w = [none.length && `${many(none.length, 'person')} ${none.length === 1 ? 'has' : 'have'} no seat.${short > 0 ? ` You are ${many(short, 'seat')} short: add a table or more seats.` : ''}`, ...over.slice(0, 6).map(i => `${title(i)} has ${n[i] - tables[i].cap} too many.`), over.length > 6 && `${over.length - 6} more tables are too full.`, cut.length && `Not all at one table: ${cut.slice(0, 4).join(', ')}${cut.length > 4 ? ` and ${cut.length - 4} more` : ''}.`, twin.length && `Same name more than once, all kept: ${twin.slice(0, 4).join(', ')}${twin.length > 4 ? '…' : ''}.`].filter(Boolean); $('#warn').hidden = !w.length; $('#warn').textContent = w.join(' ');
  $('#plan').disabled = $('#az').disabled = !guests.length || sample; if (document.activeElement !== $('#tn')) $('#tn').value = tables.length; if (document.activeElement !== $('#tc')) $('#tc').value = tables.every(t => t.cap === tables[0].cap) ? tables[0].cap : ''; $('#tc').placeholder = 'Mixed'; if (focus) board.querySelector(`[data-id="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}
const lim = (v, max, d) => { const n = Math.round(+v); return n >= 1 ? Math.min(max, n) : d; };
function move(id, to) { sel = null; if (at.get(id) === to) return show(id); at.set(id, to); moved = true; show(id); keep(); const g = guests.find(x => x.id === id); say(to < 0 ? `${g.name} has no seat now.` : `${g.name} moved to ${title(to)}.${size()[to] > tables[to].cap ? ' That table is now too full.' : ''}`); }
function resize(n) { while (tables.length < n) tables.push({ name: `Table ${tables.length + 1}`, cap: tables.at(-1)?.cap || 8 }); tables.length = Math.min(tables.length, n); read(); }
$('#tn').oninput = e => { const n = lim(e.target.value, 100, 0); if (n) resize(n); }; $('#tn').onblur = () => ($('#tn').value = tables.length); $('#tc').oninput = e => { const n = lim(e.target.value, 60, 0); if (n) { tables.forEach(t => (t.cap = n)); read(); } }; $('#add').onclick = () => { if (tables.length >= 100) return say('100 tables is the most here.'); resize(tables.length + 1); board.lastChild.scrollIntoView({ block: 'nearest' }); };
$('#mix').onclick = () => { read(true); say('Everyone is seated again from the start.'); }; T.oninput = () => { if (sample) { sample = false; } read(); say(''); }; T.onfocus = () => { if (sample) T.select(); };
$('#wipe').onclick = () => { sample = false; T.value = ''; at = new Map(); moved = false; tables = Array.from({ length: 4 }, (_, i) => ({ name: `Table ${i + 1}`, cap: 8 })); guests = []; sel = null; show(); store.set('seat-plan', null); T.focus(); say('Cleared from this browser.'); };
board.onclick = e => { const g = e.target.closest('.g'), h = e.target.closest('.here'); if (drag?.done) return; if (h) return move(sel, +h.dataset.to); if (g) { sel = sel === g.dataset.id ? null : g.dataset.id; show(g.dataset.id); } }; board.onkeydown = e => { if (e.key === 'Escape' && sel) { const id = sel; sel = null; show(id); } };
// Dragging: a mouse picks a name up at once. A finger must rest on it first, so that the page can still be scrolled.
function lift() { const { chip: b, x, y } = drag, r = b.getBoundingClientRect(); drag.on = true; drag.ghost = b.cloneNode(true); drag.ghost.id = 'ghost'; drag.ghost.style.width = r.width + 'px'; drag.dx = x - r.x; drag.dy = y - r.y; document.body.append(drag.ghost); b.classList.add('gone'); navigator.vibrate?.(15); carryTo(x, y); drag.roll = setInterval(() => { const v = drag.y < 90 ? -14 : drag.y > innerHeight - 90 ? 14 : 0; if (v) { scrollBy(0, v); over(); } }, 16); }
function over() { const c = document.elementFromPoint(drag.x, drag.y)?.closest('.t'); if (c !== drag.card) { drag.card?.classList.remove('to'); c?.classList.add('to'); drag.card = c; } } function carryTo(x, y) { drag.x = x; drag.y = y; drag.ghost.style.left = x - drag.dx + 'px'; drag.ghost.style.top = y - drag.dy + 'px'; over(); }
function drop(ok) { if (!drag) return; const d = drag; clearTimeout(d.wait); clearInterval(d.roll); if (!d.on) { drag = null; return; } d.ghost.remove(); d.card?.classList.remove('to'); d.chip.classList.remove('gone'); drag = { done: true }; setTimeout(() => (drag = null)); if (ok && d.card) move(d.chip.dataset.id, +d.card.dataset.t); }
board.onpointerdown = e => { const b = e.target.closest('.g'); if (!b || e.button) return; drag = { chip: b, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, touch: e.pointerType !== 'mouse', id: e.pointerId }; if (drag.touch) drag.wait = setTimeout(lift, 230); }; addEventListener('pointermove', e => { if (!drag || drag.done || e.pointerId !== drag.id) return; if (drag.on) return carryTo(e.clientX, e.clientY); if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) { if (drag.touch) { clearTimeout(drag.wait); drag = null; } else { drag.x = e.clientX; drag.y = e.clientY; lift(); } } });
addEventListener('pointerup', () => drop(true)); addEventListener('pointercancel', () => drop(false)); board.addEventListener('touchmove', e => { if (drag?.on) e.preventDefault(); }, { passive: false }); board.oncontextmenu = e => { if (e.target.closest('.g')) e.preventDefault(); };
Files.take($('#file'), async ([f]) => { sample = false; T.value = ''; at = new Map(); moved = false; read(); say('Opening…'); try { if (!f.size) throw Error('It is empty.'); if (f.size > 2e7) throw Error('It is over 20 MB, too big for a guest list.'); const u = new Uint8Array(await f.arrayBuffer()), book = u[0] === 80 && u[1] === 75 || u[0] === 0xD0 && u[1] === 0xCF; if (!book && (!/\.(csv|tsv|txt)$/i.test(f.name) && !/^text\//.test(f.type) || u.includes(0) && !(u[0] > 253))) throw Error('This is not a list. Use Excel, CSV or plain text.'); const t = book ? '' : Merge.text(u); if (book || /\.[ct]sv$/i.test(f.name)) { const s = (book ? await Merge.xlsx(u) : [{ rows: Merge.csv(t, Stock.read) }]).find(x => x.rows.length); if (!s) throw Error('It is empty.'); T.value = Seats.lines(s.rows.slice(Merge.top(s.rows))).join('\n'); } else T.value = t.slice(0, 300000); read(); if (!guests.length) throw Error('No names were found in it.'); if (guests.length < MOST) say(`${many(guests.length, 'person')} added from ${f.name}.`); } catch (e) { T.value = ''; read(); say(`${f.name} could not be used. ${e.message}`); } }, () => true);
const F = '"Funnel Display", Hind, sans-serif', PW = 1654, PH = 2339, M = 90;
function sheets(head, note) { const list = []; let c; return { list, get c() { return c; }, add() { const cv = Files.canvas(PW, PH); c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, PW, PH); c.fillStyle = '#1c3312'; c.font = `700 58px ${F}`; c.fillText(head, M, 140); c.font = `600 28px ${F}`; c.textAlign = 'right'; c.fillText(note, PW - M, 136); c.textAlign = 'left'; list.push(cv); } }; }
function planPages() { // three tables across, each as tall as its names need
  const p = sheets('Table plan', $('#sum').textContent), L = 42, gap = 28, w = (PW - M * 2 - gap * 2) / 3, cards = tables.flatMap((t, i) => { const g = Seats.sorted(guests.filter(x => at.get(x.id) === i)), o = []; for (let k = 0; k < g.length; k += 40) o.push({ name: title(i) + (k ? ' (more)' : ''), n: g.length, names: g.slice(k, k + 40) }); return o; }), none = Seats.sorted(guests.filter(g => !(at.get(g.id) >= 0))); for (let k = 0; k < none.length; k += 40) cards.push({ name: 'No seat yet', n: none.length, names: none.slice(k, k + 40), bad: true });
  let y = 1e9; for (let i = 0; i < cards.length; i += 3) { const row = cards.slice(i, i + 3), h = 96 + Math.max(...row.map(r => r.names.length)) * L; if (y + h > PH - 80) { p.add(); y = 200; } const c = p.c; row.forEach((r, k) => { const x = M + k * (w + gap); c.fillStyle = r.bad ? '#ffe1d6' : '#f3f1e4'; c.beginPath(); c.roundRect(x, y, w, h, 18); c.fill(); c.fillStyle = '#1c3312'; c.font = `700 36px ${F}`; c.fillText(r.name, x + 22, y + 52, w - 110); c.font = `600 26px ${F}`; c.textAlign = 'right'; c.fillText(r.n, x + w - 22, y + 50); c.textAlign = 'left'; c.fillRect(x + 22, y + 68, w - 44, 3); c.font = `600 28px ${F}`; r.names.forEach((g, j) => c.fillText(g.name, x + 22, y + 108 + j * L, w - 44)); }); y += h + gap; } return p.list;
}
function azPages() { const p = sheets('Find your table', 'A to Z'), L = 45, per = 45, w = (PW - M * 2 - 60) / 2, g = Seats.sorted(guests); g.forEach((x, i) => { const k = i % (per * 2); if (!k) p.add(); const c = p.c, col = Math.floor(k / per), X = M + col * (w + 60), y = 215 + k % per * L, t = at.get(x.id) >= 0 ? title(at.get(x.id)) : 'No seat yet'; if (k % per % 2 === 0) { c.fillStyle = '#f3f1e4'; c.fillRect(X, y - 32, w, L); } c.fillStyle = '#1c3312'; c.font = `700 28px ${F}`; const tw = Math.min(w * .45, c.measureText(t).width); c.textAlign = 'right'; c.fillText(t, X + w - 14, y, w * .45); c.textAlign = 'left'; c.font = `600 28px ${F}`; c.fillText(x.name, X + 14, y, w - tw - 60); }); return p.list; }
const print = (make, name) => async () => { try { const o = []; for (const cv of make()) { o.push({ jpg: await Files.bytes(cv, 'image/jpeg', .92), w: PW, h: PH, pw: 595.3, ph: 841.9 }); cv.width = 0; } Files.save(Files.pdf(o), name); const n = guests.filter(g => !(at.get(g.id) >= 0)).length; say(`Saved ${many(o.length, 'page')}, ready to print.${n ? ` ${many(n, 'person')} still without a seat.` : ''}`); } catch (e) { say(e.message); } }; $('#plan').onclick = print(planPages, 'table-plan.pdf'); $('#az').onclick = print(azPages, 'a-to-z-list.pdf');
T.value = sample ? EX : old.text; if (sample) read(); else { guests = Seats.parse(T.value).slice(0, MOST); if (guests.some(g => !at.has(g.id))) read(); else show(); } say(sample ? 'This is an example. Paste your own guest list over it.' : 'Your last list is here.'); Promise.all(['600 28px Hind', '700 28px "Funnel Display"'].map(f => document.fonts.load(f, 'Aअ'))).catch(() => {});
