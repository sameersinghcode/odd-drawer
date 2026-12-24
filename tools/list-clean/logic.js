// Pasted lines in, one clean list out. Nothing is dropped in silence: every line ends in `rows`, `same` (repeats) or `bad` (with the reason).
const Tidy = (() => {
  // code, the 0 or 1 dialled inside the country, what a full number looks like without them, how it is grouped
  const C = {
    IN: ['India', '91', '0', /^([6-9]\d{9}|[1-5]\d{9}|1800\d{6,7})$/, [5, 5]], AE: ['UAE', '971', '0', /^(5\d{8}|[2-9]\d{7})$/, [2, 3, 4]], US: ['USA and Canada', '1', '1', /^[2-9]\d\d[2-9]\d{6}$/, [3, 3, 4]], GB: ['United Kingdom', '44', '0', /^(7\d{9}|[1-35689]\d{8,9})$/, [4, 6]],
    SA: ['Saudi Arabia', '966', '0', /^(5\d{8}|1\d{8})$/, [2, 3, 4]], QA: ['Qatar', '974', '', /^[3-7]\d{7}$/, [4, 4]], KW: ['Kuwait', '965', '', /^[12569]\d{7}$/, [4, 4]], OM: ['Oman', '968', '', /^[279]\d{7}$/, [4, 4]], BH: ['Bahrain', '973', '', /^[136]\d{7}$/, [4, 4]],
    NP: ['Nepal', '977', '0', /^(9\d{9}|[1-9]\d{7})$/, [3, 3, 4]], BD: ['Bangladesh', '880', '0', /^(1[3-9]\d{8}|[2-9]\d{7,9})$/, [4, 6]], LK: ['Sri Lanka', '94', '0', /^[1-9]\d{8}$/, [2, 3, 4]], PK: ['Pakistan', '92', '0', /^(3\d{9}|[2-9]\d{8,9})$/, [3, 7]],
    SG: ['Singapore', '65', '', /^[3689]\d{7}$/, [4, 4]], MY: ['Malaysia', '60', '0', /^(1\d{8,9}|[3-9]\d{7,8})$/, [2, 4, 4]], AU: ['Australia', '61', '0', /^[2-478]\d{8}$/, [3, 3, 3]], DE: ['Germany', '49', '0', /^[1-9]\d{6,10}$/, [3, 8]], ZA: ['South Africa', '27', '0', /^[1-8]\d{8}$/, [2, 3, 4]],
  };
  const key = s => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim(), latin = s => s.replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/[０-９＋]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xFEE0));
  // One written number -> { code, num } or { why }. home: the country for numbers without a + code.
  function phone(text, home = 'IN') {
    const t = latin(text).trim(), sci = t.match(/^(\d)\.?(\d*)[eE]\+?(\d+)$/); if (sci) { if (sci[2].replace(/0+$/, '').length < +sci[3] - 2) return { why: 'A spreadsheet shortened this number and its last digits are lost' }; return phone(sci[1] + sci[2].padEnd(+sci[3], '0').slice(0, +sci[3]), home); }
    const bare = t.replace(/\.0$/, ''); let d = bare.replace(/\D/g, ''), plus = /^\(?\+/.test(bare); if (!plus && /^00[1-9]/.test(d)) { d = d.slice(2); plus = true; }
    const fit = (k, n) => { const [, , trunk, ok] = C[k]; if (ok.test(n)) return n; return trunk && n.startsWith(trunk) && ok.test(n.slice(1)) ? n.slice(1) : ''; }, [name, code] = C[home];
    if (plus) { const k = Object.keys(C).filter(k => d.startsWith(C[k][1])).sort((a, b) => C[b][1].length - C[a][1].length)[0]; if (k) { const n = fit(k, d.slice(C[k][1].length)); return n ? { code: C[k][1], num: n, at: k } : { why: `Not a full ${C[k][0]} number` }; } return d.length >= 8 && d.length <= 15 ? { code: '', num: d, at: '' } : { why: d.length < 8 ? 'Too few digits' : 'Too many digits' }; }
    const n = fit(home, d) || (d.startsWith(code) && fit(home, d.slice(code.length))) || (d.startsWith('0' + code) && fit(home, d.slice(code.length + 1))); if (n) return { code, num: n, at: home };
    const most = home === 'IN' ? 10 : 0; return { why: most && d.length !== most ? `${d.length} digits, a number in India has 10` : `Not a number used in ${name}. If it is from another country, write it with + and the country code` };
  }
  function form(p, how, home = 'IN') { // 'space' +91 98765 43210, 'plus' +919876543210, 'home' 9876543210 for the chosen country, 022... for its landlines
    if (!p.at) return '+' + p.num; if (how === 'home' && p.at === home) return (/^(IN[1-5]|(GB|AU|DE|ZA|MY|NP|LK|PK|BD|AE|SA))/.test(p.at + p.num) && !/^1800/.test(p.num) ? '0' : '') + p.num; const g = p.at === 'IN' && !/^[6-9]\d{9}$/.test(p.num) ? [p.num] : [], out = []; if (!g.length) { let n = p.num; for (const k of C[p.at][4]) { if (n) out.push(n.slice(0, k)); n = n.slice(k); } if (n) out[out.length - 1] += n; } return how === 'plus' ? `+${p.code}${p.num}` : `+${p.code} ${(g.length ? g : out).join(' ')}`;
  }
  const SLIPS = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.in': 'gmail.com', 'gnail.com': 'gmail.com', 'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'rediffmail.co': 'rediffmail.com', 'outlok.com': 'outlook.com' };
  function email(text) {
    const t = text.toLowerCase().replace(/^mailto:/, '').replace(/^[.<(\["']+|[.>)\]"',;:]+$/g, ''), [user, host, more] = t.split('@'); if (more !== undefined || !user || !host) return { why: 'Not a full email address' };
    if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~\-\u0080-\uffff]{1,64}$/.test(user) || /^\.|\.$|\.\./.test(user) || !/^([\p{L}\p{M}\p{N}]([\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?\.)+[\p{L}\p{M}]{2,}$/u.test(host)) return { why: 'Not a full email address' }; if (/\.(con|cmo|ocm|comm|vom)$/.test(host)) return { why: `Ends in .${host.split('.').pop()}, probably .com` };
    return SLIPS[host] ? { mail: t, hint: `Did you mean ${user}@${SLIPS[host]}?` } : { mail: t };
  }
  const LABEL = /(^|[\s,;|:(\-])(?:mobile|mob|phone|ph|tel|telephone|cell|contact|whats ?app|wa|email|e-mail|mail|call|name|no|number|मोबाइल|फोन|फ़ोन|नंबर|नाम|ईमेल)(?:\s*(?:no|number|id|नंबर))?\s*\.?\s*(?=[:\-=]|$|\s*[+\d०-९]|\s*\u0000)[:\-=.]*/giu;
  const RUN = /\+?\(?[\d०-९０-９](?:[\d०-९０-９]|[ \u00a0().\-\u2013](?=[ \u00a0().\-\u2013]{0,2}[\d०-९０-９]))*(?:[eE]\+?\d+)?/g, DATE = /^(\d{1,2}[-.]\d{1,2}[-.]\d{4}|\d{4}[-.]\d{1,2}[-.]\d{1,2})$/;
  function split(run, home) { // "98765 43210 98123 45678" is two numbers, "98765 43210" is one
    const one = phone(run, home); if (one.num) return [[run, one]]; const t = run.split(/[ \u00a0]+/), out = []; for (let i = 0; i < t.length;) { let j = i + 1; while (j <= t.length && !phone(t.slice(i, j).join(' '), home).num) j++; if (j > t.length) return [[run, one]]; const s = t.slice(i, j).join(' '); out.push([s, phone(s, home)]); i = j; } return out;
  }
  function neat(s, caps) { // a name without serial numbers and stray marks; capitals fixed only when the whole name is in one case
    s = s.normalize('NFC').replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\ufeff]+/gu, ' ').replace(/^\s*(?:\(?\d{1,4}\s*[.)\]:\-]+|[•*▪◦●–—-]+)\s*/u, '').replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}(]+|[^\p{L}\p{M}\p{N}.)]+$/gu, '').replace(/^\(([^()]*)\)$/, '$1').trim(); if (!/[\p{L}]/u.test(s)) return '';
    if (caps && (s === s.toUpperCase() || s === s.toLowerCase()) && s.toLowerCase() !== s.toUpperCase()) { const up = s === s.toUpperCase(); s = s.replace(/[\p{L}\p{M}'’]+/gu, w => up && w.length <= 2 ? w : w[0].toUpperCase() + w.slice(1).toLowerCase()); } return s;
  }
  function line(text, home, caps) { // one line -> { name, note, phones, mails, bad }
    const bad = [], phones = [], mails = [], ext = text.replace(/\u0000/g, ' ').replace(/[\s,]*\b(?:ext|extn|extension)\b\.?\s*:?\s*(\d{1,5})/gi, (_, n) => `\u0001${n}\u0001`); let rest = ext.replace(/[^\s<>,;|"()\u0000\u0001]*@[^\s<>,;|"()\u0000\u0001]*/g, m => { const e = email(m.replace(/^(?:e-?mail|mail|id)[:=]/i, '')); if (e.mail) { if (!mails.some(x => x.mail === e.mail)) mails.push(e); } else if (/[^@]/.test(m)) bad.push({ text: m, why: e.why }); else return m; return ' \u0000 '; });
    rest = rest.replace(RUN, (m, at, all) => { const t = m.trim(), n = latin(t).replace(/\D/g, ''), stuck = /[\p{L}\p{M}]/u.test(all[at - 1] || '') && !/\+/.test(t); if (DATE.test(latin(t)) || (n.length < 7 && !/^\+/.test(t)) || n.length < 5 || stuck) return m; for (const [s, p] of split(t, home)) { if (p.num) { const x = (all.slice(at + m.length).match(/^\s*\u0001(\d+)\u0001/) || [])[1]; if (x) p.ext = x; if (!phones.some(q => q.code + q.num === p.code + p.num)) phones.push(p); } else bad.push({ text: s, why: p.why }); } return ' \u0000 '; });
    const bits = rest.replace(/\u0001(\d+)\u0001/g, phones.length ? ' ' : ' ext $1 ').replace(LABEL, '$1').split(/[\t,;|\u0000<>\n/]+/).map(b => neat(b, false) || b.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '')).filter(Boolean), at = bits.findIndex(b => /\p{L}/u.test(b)); if (at > 0 && /^\d{1,4}$/.test(bits[0])) bits.shift(); // a serial number
    const who = bits.findIndex(b => /\p{L}/u.test(b)); return { name: who < 0 ? '' : neat(bits[who], caps), note: bits.filter((_, k) => k !== who).join(', '), phones, mails, bad };
  }
  const HEAD = { name: /^(full |contact |customer |student |parent )?(name|names)$|^नाम$/i, any: /^(s\.? ?no\.?|sr\.? ?no\.?|#|name|full name|phone|phones|mobile|mobile no\.?|mobile number|phone no\.?|phone number|number|contact|contact no\.?|contact number|email|email id|e-mail|mail|whatsapp|whatsapp number|address|city|note|notes|नाम|मोबाइल|फोन|नंबर|ईमेल)$/i };
  // read: a CSV reader. o: { home, caps }. Lines are counted from 1.
  function clean(text, read, o) {
    const src = text.replace(/\r\n?/g, '\n').split('\n'), bad = [], same = [], people = []; let head = null, sep = '';
    src.forEach((raw, i) => {
      if (!raw.trim()) return; const n = i + 1; if (!people.length && !bad.length && !head) { sep = ['\t', ';', ','].find(s => raw.includes(s)) || ''; const h = (sep ? read(raw, sep)[0] : [raw.trim()]) || []; if (h.length && h.filter(c => HEAD.any.test(c)).length >= Math.max(1, h.filter(Boolean).length / 2)) { head = h; return; } }
      let l; const cells = head && sep && raw.includes(sep) ? read(raw, sep)[0] : null, at = cells ? head.findIndex(h => HEAD.name.test(h)) : -1;
      if (at >= 0) { l = line(cells.filter((_, k) => k !== at && !/^(s\.? ?no|sr\.? ?no|#)/i.test(head[k] || '')).join('\t'), o.home, false); l = { ...l, note: [l.name, l.note].filter(Boolean).join(', '), name: neat(cells[at] || '', o.caps) }; } else l = line(raw, o.home, o.caps);
      for (const b of l.bad) bad.push({ ...b, line: n, name: l.name }); if (l.name || l.phones.length || l.mails.length) people.push({ ...l, line: n, also: [], raw: raw.trim() }); else if (!l.bad.length) bad.push({ text: raw.trim(), why: 'No name, number or email in this line', line: n, name: '' });
    });
    const plain = !people.some(p => p.phones.length || p.mails.length) && !bad.some(b => /\d|@/.test(b.text)), by = new Map(), rows = []; // only names were pasted: compare names
    for (const p of people) {
      const ids = plain ? [key(p.name)] : [...p.phones.map(x => 't' + x.code + x.num), ...p.mails.map(x => 'm' + x.mail)]; if (!ids.length) { if (!p.bad.length) bad.push({ text: p.raw, why: 'No full number or email in this line', line: p.line, name: p.name }); continue; }
      const hits = [...new Set(ids.map(i => by.get(i)).filter(Boolean))], r = hits[0]; if (!r) { rows.push(p); ids.forEach(i => by.set(i, p)); continue; }
      for (const q of [...hits.slice(1), p]) { if (q.name) { if (!r.name) r.name = q.name; else if (key(q.name) !== key(r.name) && !r.also.some(a => key(a) === key(q.name))) r.also.push(q.name); } for (const a of q.also) if (key(a) !== key(r.name) && !r.also.some(b => key(a) === key(b))) r.also.push(a); for (const x of q.phones) if (!r.phones.some(y => y.code + y.num === x.code + x.num)) r.phones.push(x); for (const x of q.mails) if (!r.mails.some(y => y.mail === x.mail)) r.mails.push(x); if (q.note && !r.note.includes(q.note)) r.note = [r.note, q.note].filter(Boolean).join(', '); same.push({ line: q.line, first: r.line, name: q.name || (q.phones[0] ? form(q.phones[0], 'space') : q.mails[0].mail) }); if (q !== p) { rows.splice(rows.indexOf(q), 1); for (const [i, v] of by) if (v === q) by.set(i, r); } }
      ids.forEach(i => by.set(i, r));
    }
    bad.sort((a, b) => a.line - b.line); same.sort((a, b) => a.line - b.line); return { rows, bad, same, plain, lines: src.filter(s => s.trim()).length - (head ? 1 : 0), head: !!head };
  }
  const tel = (p, how, home) => form(p, how, home) + (p.ext ? ` ext ${p.ext}` : '');
  function table(r, how, home) { if (r.plain) return [['Name'], ...r.rows.map(p => [p.name])]; const many = f => Math.max(0, ...r.rows.map(f)), a = many(p => p.phones.length), b = many(p => p.mails.length), also = r.rows.some(p => p.also.length), note = r.rows.some(p => p.note), col = (n, t) => Array.from({ length: n }, (_, i) => i ? `${t} ${i + 1}` : t); return [['Name', ...col(a, 'Phone'), ...col(b, 'Email'), ...(also ? ['Also listed as'] : []), ...(note ? ['Note'] : [])], ...r.rows.map(p => [p.name, ...col(a, '').map((_, i) => p.phones[i] ? tel(p.phones[i], how, home) : ''), ...col(b, '').map((_, i) => p.mails[i]?.mail || ''), ...(also ? [p.also.join('; ')] : []), ...(note ? [p.note] : [])])]; }
  // vCard 3.0, the kind iPhone and Android both open. Long lines are folded at 75 bytes without cutting a letter.
  function vcf(rows) {
    const esc = s => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'), enc = new TextEncoder(), fold = l => { let out = '', n = 0; for (const c of l) { const b = enc.encode(c).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
    return rows.filter(p => p.phones.length || p.mails.length).map(p => { const n = p.name || (p.phones[0] ? form(p.phones[0], 'space') : p.mails[0].mail); return ['BEGIN:VCARD', 'VERSION:3.0', `N:;${esc(n)};;;`, `FN:${esc(n)}`, ...p.phones.map(x => `TEL;TYPE=${x.at === 'IN' && !/^[6-9]/.test(x.num) ? 'WORK' : 'CELL'}:${form(x, 'plus')}${x.ext ? ',' + x.ext : ''}`), ...p.mails.map(x => `EMAIL;TYPE=INTERNET:${x.mail}`), ...(p.note || p.also.length ? [`NOTE:${esc([p.note, p.also.length ? 'Also listed as ' + p.also.join(', ') : ''].filter(Boolean).join('. '))}`] : []), 'END:VCARD'].map(fold).join('\r\n'); }).join('\r\n') + '\r\n';
  }
  return { C, phone, form, email, neat, line, clean, table, vcf, tel };
})();
if (typeof module !== 'undefined') module.exports = Tidy;
