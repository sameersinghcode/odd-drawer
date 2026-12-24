const Chat = (() => {
  const DIR = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, two = n => String(n).padStart(2, '0'); // marks that only steer writing direction
  const HEAD = /^(\[)?(\d{1,4})([\/.\-])(\d{1,2})\3(\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*(am|pm|a\.\s?m\.?|p\.\s?m\.?|पूर्वाह्न|अपराह्न))?(\])?(\s[-–]\s|\s[-–]$|\s|$)/i;
  function head(line) { // the date and time at the start of a line, or null
    const m = HEAD.exec(line.replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966)); if (!m || !!m[1] !== !!m[10] || (!m[1] && !/[-–]/.test(m[11]))) return null;
    const [, , a, , b, c] = m, half = m[9] ? /^[pअ]/i.test(m[9]) ? 'p' : 'a' : ''; let h = +m[6]; if (+m[7] > 59 || +(m[8] || 0) > 59 || h > 23 || (half && (h < 1 || h > 12))) return null; if (half) h = h % 12 + (half === 'p' ? 12 : 0);
    const first = a.length === 4; if (!first && (a.length > 2 || (c.length !== 2 && c.length !== 4))) return null; if (first && c.length > 2) return null;
    return { a: +a, b: +b, c: +c + (!first && c.length === 2 ? 2000 : 0), first, h, min: +m[7], sec: +(m[8] || 0), half: !!half, style: (m[1] || '') + m[3] + (m[8] ? 's' : '') + (half ? 'h' : ''), len: m[0].length, raw: `${a}${m[3]}${b}${m[3]}${c}` };
  }
  function date(t, order) { const [y, m, d] = t.first ? [t.a, t.b, t.c] : order === 'mdy' ? [t.c, t.a, t.b] : [t.c, t.b, t.a], x = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? `${y}-${two(m)}-${two(d)}` : null; }
  // order: 'dmy', 'mdy' or nothing. If the dates alone cannot settle it, ask holds an example and msgs stays empty: the person must say.
  function read(text, order) {
    const lines = text.split(/\r\n|\n|\r/), at = lines.map(l => head(l.replace(DIR, ''))), count = new Map(); for (const t of at) if (t) count.set(t.style, (count.get(t.style) || 0) + 1);
    const style = [...count].sort((x, y) => y[1] - x[1])[0]?.[0]; if (!style) return { msgs: [], ask: null, odd: 0, lead: 0, order: null }; const mine = at.map(t => t && t.style === style ? t : null), some = mine.filter(Boolean);
    let day = 0, mon = 0; for (const t of some) if (!t.first) { if (t.a > 12 && t.b <= 12) day++; if (t.b > 12 && t.a <= 12) mon++; } const sure = some[0].first ? 'ymd' : day > mon ? 'dmy' : mon > day ? 'mdy' : null; order = sure || order;
    if (!order) { const t = some.find(t => t.a !== t.b) || some[0]; if (some.some(t => t.a !== t.b)) return { msgs: [], ask: { raw: t.raw, dmy: date(t, 'dmy'), mdy: date(t, 'mdy') }, odd: 0, lead: 0, order: null, n: some.length }; order = 'dmy'; } // 5/5/26 is the same day either way
    const msgs = []; let odd = 0, lead = 0, now = null;
    lines.forEach((line, i) => { const t = mine[i], d = t && date(t, order); if (at[i] && !d) odd++; if (!d) { if (now) now.text += '\n' + line.replace(DIR, ''); else if (line.trim()) lead++; return; }
      const rest = line.replace(DIR, '').slice(t.len), s = /^([^\n]{1,100}?):(?: |$)/.exec(rest), who = s && (s[1].match(/["“”„]/g) || []).length % 2 === 0 ? s[1].trim() : ''; now = { day: d, time: two(t.h) + ':' + two(t.min), half: t.half, who, text: who ? rest.slice(s[0].length) : rest }; msgs.push(now); });
    for (const m of msgs) m.text = m.text.replace(/\s+$/, ''); return { msgs, ask: null, odd, lead, order, sure: !!sure };
  }
  const KIND = [[/\.(jpe?g|png|heic|gif)$|photo|image/i, 'Photo'], [/\.webp$|sticker/i, 'Sticker'], [/\.(mp4|mov|3gp|mkv)$|video/i, 'Video'], [/\.(opus|m4a|mp3|ogg|aac|wav)$|audio/i, 'Sound'], [/\.vcf$|contact/i, 'Contact'], [/gif/i, 'GIF']];
  function media(text) { // a file that was sent, as words. note: what stood there, rest: its caption
    const [one, ...more] = text.split('\n'), rest = more.join('\n').trim(); let m, name = '', word = ''; if (/^<[^<>]*(omitted|छोड़|weggelassen|omitido|omesso|omis)[^<>]*>$/i.test(one)) return { note: 'Photo, video or file, not in this copy', rest }; if ((m = /^<attached: (.+)>$/i.exec(one)) || (m = /^(.+\.\w{2,5}) \((?:file attached|फ़ाइल संलग्न)\)$/i.exec(one))) name = m[1]; else if (m = /^(?:(.+) )?(image|photo|video|video note|audio|sticker|GIF|document|contact card) omitted$/i.exec(one)) { word = m[2]; name = m[1] || ''; } else return null;
    const k = (KIND.find(([r]) => r.test(word || name)) || [0, 'File'])[1]; return { note: `${k}${name ? ' ' + name : ''}, not in this copy`, rest };
  }
  const NUM = /\+?\(?\p{Nd}(?:[ \u00a0\u202f().\-\u2010-\u2013]{0,3}\p{Nd}){6,}/gu, HID = '[number hidden]';
  const hide = s => s.replace(NUM, x => /^\p{Nd}{1,4}([\-.])\p{Nd}{1,2}\1\p{Nd}{1,4}$/u.test(x) ? x : HID); // a date like 24-12-2026 stays
  function masker() { const seen = new Map(); return who => { const s = hide(who); if (s === who) return who; if (!seen.has(who)) seen.set(who, seen.size + 1); return s.replace(/[~\s]/g, '') === HID.replace(/\s/g, '') ? `Phone ${seen.get(who)}` : s.replaceAll(HID, `(phone ${seen.get(who)})`); }; }
  function people(msgs) { const n = new Map(); for (const m of msgs) n.set(m.who, (n.get(m.who) || 0) + 1); return [...n].sort((a, b) => (a[0] === '') - (b[0] === '') || b[1] - a[1]); }
  const pick = (msgs, { from, to, who }) => msgs.filter(m => (!from || m.day >= from) && (!to || m.day <= to) && (!who || who.has(m.who)));
  const clock = m => { const [h, x] = m.time.split(':'); return m.half ? `${+h % 12 || 12}:${x} ${h >= 12 ? 'pm' : 'am'}` : m.time; };
  const long = (iso, week = true) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: week ? 'long' : undefined, day: 'numeric', month: 'long', year: 'numeric' });
  // Rows for the pages: { t: 'day' | 'name' | 'line', s, time, note, h }. wrap(text, note) gives the lines of a message.
  function pages(msgs, wrap, { first, room, H = { day: 34, name: 21, line: 15 }, name = w => w, text = s => s }) {
    const out = [[]]; let left = first, day = '', who = null; const turn = () => { out.push([]); left = room; who = null; }, put = r => { out.at(-1).push(r); left -= H[r.t]; };
    for (const m of msgs) {
      const f = media(m.text), l = [...(f ? wrap(`[${text(f.note)}]`, true).map(s => ({ s, note: true })) : []), ...(!f || f.rest ? wrap(text(f ? f.rest : m.text), !m.who).map(s => ({ s, note: !m.who })) : [])];
      let need = (m.day !== day ? H.day : 0) + (m.day !== day || m.who !== who ? H.name : 0) + H.line * Math.min(l.length, 3); if (left < need) { turn(); if (m.day === day) put({ t: 'day', s: long(day) + ', continued' }); }
      if (m.day !== day) { day = m.day; who = null; put({ t: 'day', s: long(day) }); } if (m.who !== who) { who = m.who; if (who) put({ t: 'name', s: name(who), who }); }
      l.forEach((x, i) => { if (left < H.line) { turn(); put({ t: 'day', s: long(day) + ', continued' }); if (m.who) { put({ t: 'name', s: name(m.who), who: m.who }); } who = m.who; } put({ t: 'line', ...x, time: i ? '' : clock(m) }); });
    }
    return out;
  }
  // The text file inside a zip, without reading the photos beside it.
  async function unzip(f) {
    const bit = async (a, b) => new DataView(await f.slice(a, b).arrayBuffer()), bad = () => Error('This ZIP is damaged or not finished. Export the chat again.'), from = Math.max(0, f.size - 66000), v = await bit(from, f.size); let e = v.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw bad(); const at = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true), d = await bit(at, at + v.getUint32(e + 12, true)), all = [];
    try { for (let i = 0, p = 0; i < n; i++) { if (d.getUint32(p, true) !== 0x02014b50) throw bad(); const len = d.getUint16(p + 28, true); all.push({ flag: d.getUint16(p + 8, true), how: d.getUint16(p + 10, true), size: d.getUint32(p + 20, true), full: d.getUint32(p + 24, true), name: new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, len)), at: d.getUint32(p + 42, true) }); p += 46 + len + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); } } catch { throw bad(); }
    const t = all.filter(x => /\.txt$/i.test(x.name) && !/^__MACOSX\//.test(x.name)).sort((a, b) => /(^|\/)(_chat|[^/]*chat[^/]*)\.txt$/i.test(b.name) - /(^|\/)(_chat|[^/]*chat[^/]*)\.txt$/i.test(a.name) || b.full - a.full)[0]; if (!t) throw Error('There is no chat text inside this ZIP.'); if (t.flag & 1) throw Error('This ZIP has a password. Open it first, then choose the text file inside.'); if (t.full > 6e7) throw Error('The chat inside is over 60 MB, too big for this page.');
    const h = await bit(t.at, t.at + 30), s = t.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = f.slice(s, s + t.size); try { return new Uint8Array(await new Response(t.how ? raw.stream().pipeThrough(new DecompressionStream('deflate-raw')) : raw).arrayBuffer()); } catch { throw bad(); }
  }
  function decode(u) { const e = u[0] === 0xFF && u[1] === 0xFE ? 'utf-16le' : u[0] === 0xFE && u[1] === 0xFF ? 'utf-16be' : 'utf-8'; if (e === 'utf-8' && u.subarray(0, 4000).includes(0)) throw Error('This is not a text file. Export the chat again and choose the .txt or .zip it gives you.'); return new TextDecoder(e).decode(u); }
  return { head, read, media, hide, masker, people, pick, pages, clock, long, unzip, decode };
})();
if (typeof module !== 'undefined') module.exports = Chat;
