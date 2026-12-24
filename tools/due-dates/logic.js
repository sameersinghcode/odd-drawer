// Things with an end date in, calendar entries and a sorted list out. Dates are { y, m, d } with no clock and no time zone, so nothing can slip by a day.
const Due = (() => {
  const EN = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), LONG = 'January February March April May June July August September October November December'.split(' '), HI = [/^जन/, /^फ/, /^मार्च/, /^अप्र/, /^मई/, /^जून/, /^जुल/, /^अग/, /^सित/, /^अक/, /^नव/, /^दिस/];
  const W = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|जनवरी|फ़?रवरी|फ़रवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सित(?:ं|म्)बर|अक्(?:टू|तू)बर|नव(?:ं|म्)बर|दिस(?:ं|म्)बर)\\.?', p2 = n => String(n).padStart(2, '0');
  const month = s => { const i = EN.indexOf(s.slice(0, 3).toLowerCase()); return (i >= 0 ? i : HI.findIndex(r => r.test(s))) + 1; }, leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0, size = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  const num = o => Date.UTC(o.y, o.m - 1, o.d) / 864e5, from = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }, plus = (o, n) => from(num(o) + n), left = (o, now) => num(o) - num(now), iso = o => `${o.y}-${p2(o.m)}-${p2(o.d)}`, say = (o, year = true) => `${o.d} ${LONG[o.m - 1]}${year ? ' ' + o.y : ''}`;
  const FORMS = [[new RegExp('(?<!\\d)(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})(?!\\d)(?:[ T]\\d\\d:\\d\\d(?::\\d\\d)?)?', 'g'), m => [m[1], m[2], m[3]]], [new RegExp('(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?[ \\-/.,]*(?:of )?' + W + '[ \\-/.,\']*(\\d{4}|\\d{2})(?!\\d)', 'gi'), m => [m[3], month(m[2]), m[1]]], [new RegExp('(?<![a-z])' + W + ' *(\\d{1,2})(?:st|nd|rd|th)?,? +(\\d{4})(?!\\d)', 'gi'), m => [m[3], month(m[1]), m[2]]], [/(?<!\d)(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/g, m => [m[4], m[1], m[3], true]]];
  // One line -> { name, date } or { name, why }, or { name, either: [day first, month first] } when both readings are real dates and order is not chosen yet.
  function line(text, order, now) {
    let s = text.replace(/[०-९]/g, c => c.charCodeAt(0) - 0x966), hits = []; const every = /\b(every year|yearly|annual(?:ly)?|har saal)\b|हर साल/i.test(s);
    for (const [re, f] of FORMS) s = s.replace(re, (...a) => { hits.push([a[0], f(a)]); return ' \u0001 '; });
    const name = s.replace(/\b(every year|yearly|har saal)\b|हर साल/gi, ' ').replace(/\b(expir(?:es|y|ing)|ends?|due|valid (?:till|until|up ?to)|till|until|by|on|date)\b[\s:.\-]*(?:on\b|date\b)?[\s:.\-]*(?=\u0001)/gi, ' ').replace(/[\s,;|]*\u0001[\s,;|]*/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–:.,;|]+|[\s\-–:(,;|]+$/g, '');
    if (!hits.length) return { name, why: new RegExp(W + '[ ,]*\\d{4}', 'i').test(s) ? 'The day is missing' : new RegExp('\\d{1,2}(?:st|nd|rd|th)? *' + W + '|' + W + ' *\\d{1,2}(?!\\d)|(?<!\\d)\\d{1,2}[/-]\\d{1,2}(?!\\d)', 'i').test(s) ? 'The year is missing' : 'No date found' };
    const real = (y, m, d) => (m >= 1 && m <= 12 && d >= 1 && d <= size(y, m) ? { y, m, d } : null), out = [];
    for (const [raw, [Y, a, b, loose]] of hits) {
      let y = +Y; if (String(Y).length < 3) { y += 2000; if (y > now.y + 40) return { name, why: `Write the year in full: ${raw.trim()}` }; } if (y < 1980 || y > 2150) return { name, why: `Check the year: ${raw.trim()}` };
      if (!loose) { const r = real(y, +a, +b); if (!r) return { name, why: `Not a real date: ${raw.trim()}` }; out.push(r); continue; } const dm = real(y, +b, +a), md = real(y, +a, +b); if (!dm && !md) return { name, why: `Not a real date: ${raw.trim()}` };
      if (dm && md && num(dm) !== num(md)) { if (!order) return { name, every, either: [dm, md], raw: raw.trim() }; out.push(order === 'dmy' ? dm : md); } else out.push(dm || md);
    }
    return { name: name || 'No name', every, date: out.reduce((a, b) => num(b) > num(a) ? b : a), two: new Set(out.map(num)).size > 1 };
  }
  function read(text, order, now) { // { items, bad, ask }: sorted by date. ask: the first line that can be read two ways
    const items = [], bad = [], had = new Set(); let ask = null, asks = 0;
    text.replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => { if (!raw.trim()) return; const r = line(raw, order, now), n = i + 1; if (r.either) { asks++; ask ??= r; return; } if (r.why) { if (!items.length && !bad.length && !ask && /date|expir|due|name|item|तारीख|नाम/i.test(raw) && !/\d/.test(raw)) return; bad.push({ line: n, text: raw.replace(/\s+/g, ' ').trim(), why: r.why }); return; } const key = r.name + '|' + iso(r.date); if (had.has(key)) { bad.push({ line: n, text: r.name, why: 'The same thing and date is already in the list' }); return; } had.add(key); items.push({ ...r, key, line: n }); });
    return { items: items.sort((a, b) => num(a.date) - num(b.date) || a.line - b.line), bad, ask, asks };
  }
  const inYear = (o, y) => ({ y, m: o.m, d: Math.min(o.d, size(y, o.m)) }); // 29 February becomes the 28th when there is none
  function next(date, now) { if (num(date) >= num(now)) return date; const a = inYear(date, now.y); return num(a) >= num(now) ? a : inYear(date, now.y + 1); }
  // Every calendar entry. items: [{ name, date, yearly }], o: { days: [30, 7, 1], time: '09:00', apart }, now: { y, m, d, time: '14:05' }.
  // apart: each reminder is an entry of its own, because some calendars drop the alerts inside a file. Otherwise one entry carries all its alerts.
  function plan(items, o, now) {
    const out = [], gone = [], days = [...new Set(o.days)].filter(n => n > 0).sort((a, b) => b - a), ahead = x => num(x) > num(now) || (num(x) === num(now) && o.time > now.time);
    for (const { name, date, yearly } of items) {
      const due = yearly ? next(date, now) : date; if (left(due, now) < 0) { gone.push(name); continue; } const feb = date.m === 2 && date.d === 29, rule = yearly ? 'FREQ=YEARLY' + (feb ? ';BYMONTH=2;BYMONTHDAY=-1' : '') : '', when = yearly ? feb ? 'on the last day of February' : 'on ' + say(date, false) : 'on ' + say(due);
      if (!o.apart) { out.push({ name, at: due, title: `${name} ends today`, note: `Ends ${when}.`, rule, alarms: [...days.filter(n => yearly || ahead(plus(due, -n))), 0], k: 'one' }); continue; }
      for (const n of days) { let at = plus(due, -n); if (yearly) { const r = plus({ y: 2027, m: date.m, d: feb ? 28 : date.d }, -n); at = inYear(r, due.y - 2027 + r.y); if (!ahead(at)) at = inYear(r, at.y + 1); } else if (!ahead(at)) continue; out.push({ name, at, title: yearly ? `${name} ends ${when}` : `${name}: ${n} ${n === 1 ? 'day' : 'days'} left, ends ${when}`, note: `Reminder set for ${n} ${n === 1 ? 'day' : 'days'} before.`, rule: yearly ? 'FREQ=YEARLY' : '', alarms: [0], k: n }); }
      out.push({ name, at: due, title: `${name} ends today`, note: `Ends ${when}.`, rule, alarms: [0], k: 0 });
    }
    return { entries: out, gone };
  }
  const esc = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), id = s => { let a = 0x811c9dc5, b = 5381; for (const c of new TextEncoder().encode(s)) { a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(16) + b.toString(16); };
  const fold = l => { let out = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; } return out; }; // 75 bytes a line, never inside a letter
  function ics(entries, time, stamp) { // times have no zone: 9 in the morning stays 9 wherever the phone is
    const T = time.replace(':', '') + '00', day = o => iso(o).replace(/-/g, ''); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Find My Tool//Due Dates//EN', 'CALSCALE:GREGORIAN', ...entries.flatMap(e => ['BEGIN:VEVENT', `UID:${id([e.name, iso(e.at), e.k].join('|'))}@due-dates`, 'DTSTAMP:' + stamp, `DTSTART:${day(e.at)}T${T}`, 'DURATION:PT15M', 'SUMMARY:' + esc(e.title), 'DESCRIPTION:' + esc(e.note), 'TRANSP:TRANSPARENT', ...(e.rule ? ['RRULE:' + e.rule] : []), ...e.alarms.flatMap(n => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(n ? `${e.name}: ${n} ${n === 1 ? 'day' : 'days'} left` : e.title), `TRIGGER:${n ? `-P${n}D` : 'PT0S'}`, 'END:VALARM']), 'END:VEVENT']), 'END:VCALENDAR', ''].map(fold).join('\r\n');
  }
  const count = n => n > 0 ? `${n} ${n === 1 ? 'day' : 'days'} left` : n ? `ended ${-n} ${n === -1 ? 'day' : 'days'} ago` : 'ends today';
  return { line, read, next, plan, ics, left, plus, iso, say, count, num, FORMS, W };
})();
if (typeof module !== 'undefined') module.exports = Due;
