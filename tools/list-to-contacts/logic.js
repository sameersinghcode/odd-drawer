// A table of people in, one contacts file out. Numbers are read by List Clean's Tidy. Nothing is dropped in silence: every row ends in `people` or in `bad`, and joined rows are named in `same`.
const Cards = (() => {
  const HEAD = [['first', /^(first|given) ?name$/i], ['last', /^(last|family|sur) ?name$|^surname$/i], ['name', /^(full |contact |customer |student |parent |member )?names?$|^(नाम|naam|person|customer|student|member|contact person)$/i], ['mail', /^(e-?mail|mail)( id| address)?$|^ईमेल$/i], ['firm', /^(company|firm|business|shop|organi[sz]ation|office|कंपनी|दुकान)( name)?$/i], ['group', /^(group|label|class|category|tag|team|type|batch|समूह|कक्षा)$/i], ['tel', /^(whats ?app|mobile|phone|contact|cell|tel|telephone|number|mob|ph|मोबाइल|फोन|फ़ोन|नंबर)\b.*$|^(मोबाइल|फोन|फ़ोन|नंबर).*$|^(father|mother|parent|home|office|work|alternate|other|second).*(mobile|phone|number|no\.?)$/i]];
  const digits = s => (s.match(/[\d०-९]/g) || []).length, isTel = s => digits(s) >= 7 && !/[\p{L}]{3}|@/u.test(s.replace(/ext\w*|mobile|phone|tel\w*|whats ?app|cell|मोबाइल|फोन|नंबर/gi, '')) && !/^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}$/.test(s.trim());
  // Text to cells. A line with no commas or tabs, like "Asha Rao 98765 43210", is cut where its number and email begin.
  function rows(text, read) {
    const t = text.replace(/\r\n?/g, '\n'), many = s => t.split('\n').filter(l => l.includes(s)).length, sep = many('\t') ? '\t' : many(';') > many(',') ? ';' : ',';
    return read(t, sep).map(r => { const full = r.filter(Boolean); return full.length === 1 && /\p{L}/u.test(full[0]) && (digits(full[0]) >= 5 || /@/.test(full[0])) ? pieces(full[0]) : r; });
  }
  function pieces(s) {
    let mail = '', rest = s.replace(/[^\s<>,;()]+@[^\s<>,;()]+/, m => { mail = m; return ' '; }); const m = rest.match(/\+?\(?[\d०-९][\d०-९ ()\-./+]*[\d०-९]/g)?.sort((a, b) => digits(b) - digits(a))[0] || '', big = digits(m) >= 5 ? m : '';
    if (big) rest = rest.replace(big, ' '); return [rest.replace(/^\s*\d{1,4}[.)]\s+/, '').replace(/\b(mobile|mob|phone|ph|tel|cell|no)\b\.?\s*:?\s*$|(मोबाइल|फोन|फ़ोन|नंबर)\s*:?\s*$/i, '').replace(/^[\s\-–:,|]+|[\s\-–:,|<>(]+$/g, '').replace(/\s+/g, ' '), big.trim(), mail];
  }
  // Which column is which, from the headings, else from what is in them. -1: not there.
  function guess(all) {
    const at = { name: -1, last: -1, tel: -1, tel2: -1, mail: -1, firm: -1, group: -1 }, wide = Math.max(0, ...all.map(r => r.length)), r0 = all[0] || [], head = r0.length > 0 && !r0.some(c => isTel(c || '') || /@/.test(c || '')) && r0.some(c => HEAD.some(([, re]) => re.test((c || '').trim())));
    if (head) r0.forEach((c, i) => { const k = HEAD.find(([, re]) => re.test((c || '').trim()))?.[0]; if (!k) return; const s = k === 'first' ? 'name' : k === 'tel' && at.tel >= 0 ? 'tel2' : k; if (at[s] < 0) at[s] = i; });
    const body = all.slice(head ? 1 : 0, 300), count = f => Array.from({ length: wide }, (_, i) => body.filter(r => f(r[i] || '')).length), used = () => Object.values(at), best = n => { let b = -1; n.forEach((v, i) => { if (v && !used().includes(i) && (b < 0 || v > n[b])) b = i; }); return b; };
    if (at.tel < 0) at.tel = best(count(isTel)); if (at.mail < 0) at.mail = best(count(s => /@/.test(s))); if (at.name < 0) at.name = best(count(s => /\p{L}/u.test(s) && !/@/.test(s))); if (!head && at.tel2 < 0) { const n = count(isTel), b = best(n); if (b >= 0 && n[b] > body.length / 3) at.tel2 = b; } return { at, head, wide };
  }
  // o: { at, head, home, code, extra, phone, email }. home: a country Tidy knows, 'other' with a typed code, or '' when not chosen yet. phone, email: Tidy's readers.
  function build(all, o) {
    const people = [], bad = [], same = [], shared = [], by = new Map(), names = new Map(), norm = s => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(); let waiting = 0;
    all.forEach((r, i) => {
      if (o.head && !i) return; const cell = k => (o.at[k] >= 0 ? r[o.at[k]] || '' : '').replace(/\s+/g, ' ').trim(), row = i + 1, name = cell('name'), last = cell('last'), who = [name, last].filter(Boolean).join(' '), tels = [], mails = [], note = (text, why) => bad.push({ row, name: who, text, why }); let wait = false, tried = 0;
      for (const bit of [cell('tel'), cell('tel2')].flatMap(c => c.split(/[/,;|&]| or /)).map(s => s.trim()).filter(Boolean)) {
        tried++; const plus = /^\(?(\+|＋|00[1-9])/.test(bit); if (!plus && !o.home) { wait = true; continue; } let p;
        if (!plus && o.home === 'other') { const d = bit.replace(/[०-९]/g, c => c.charCodeAt(0) - 0x966).replace(/\D/g, ''); p = !o.code ? { why: 'Type the country code first' } : /[\p{L}]{3}/u.test(bit) ? { why: 'Not a number' } : d.startsWith('0') ? { why: 'Starts with 0. Write it with + and the country code' } : o.phone('+' + o.code + d, 'IN'); } else p = o.phone(bit, o.home && o.home !== 'other' ? o.home : 'IN');
        if (p.why) note(bit, p.why); else if (!tels.some(t => t === '+' + p.code + p.num)) tels.push('+' + p.code + p.num);
      }
      for (const bit of cell('mail').split(/[\s,;]+/).filter(Boolean)) { const e = o.email(bit); if (e.mail) mails.push(e.mail); else note(bit, e.why); }
      if (wait) { waiting++; return; } if (!tels.length && !mails.length) { if (!tried && !cell('mail')) note(who || r.filter(Boolean).join(', '), 'No phone number in this row'); return; }
      const p = { row, name, last, tels, mails, firm: cell('firm'), group: cell('group') }, twin = tels.map(t => by.get(t)).find(Boolean) || (!tels.length && mails.map(m => by.get(m)).find(Boolean));
      if (twin && (!who || !label(twin) || norm(who) === norm(label(twin)))) { for (const k of ['tels', 'mails']) for (const v of p[k]) if (!twin[k].includes(v)) twin[k].push(v); if (!twin.name && !twin.last) { twin.name = name; twin.last = last; } for (const k of ['firm', 'group']) if (p[k] && norm(p[k]) !== norm(twin[k])) twin[k] = [twin[k], p[k]].filter(Boolean).join(', '); same.push({ row, first: twin.row, name: who || tels[0] || mails[0] }); [...tels, ...mails].forEach(v => by.set(v, twin)); return; }
      if (twin) shared.push({ row, first: twin.row, name: who, why: `Same number as ${label(twin)}` }); else if (who && names.has(norm(who))) shared.push({ row, first: names.get(norm(who)), name: who, why: 'Same name, different number' });
      if (who && !names.has(norm(who))) names.set(norm(who), row); [...tels, ...mails].forEach(v => by.has(v) || by.set(v, p)); people.push(p);
    });
    return { people, bad, same, shared, waiting };
  }
  const label = p => [p.name, p.last].filter(Boolean).join(' '), title = (p, extra = '') => [label(p) || p.tels[0] || p.mails[0], extra.trim()].filter(Boolean).join(' ');
  const esc = s => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = l => { let out = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; } return out; }; // 75 bytes a line, never inside a letter
  function vcf(people, extra = '') { // version 3.0: the one that both old and new phones read. The added word goes in N too, because iPhones show N and not FN
    return people.map(p => { const x = extra.trim(), given = p.last ? p.name : title(p, x), family = p.last ? [p.last, x].filter(Boolean).join(' ') : '', groups = p.group ? p.group.split(/\s*,\s*/).filter(Boolean) : [];
      return ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(family)};${esc(given)};;;`, `FN:${esc(title(p, x))}`, ...p.tels.map(t => `TEL;TYPE=CELL:${t}`), ...p.mails.map(m => `EMAIL;TYPE=INTERNET:${esc(m)}`), ...(p.firm ? [`ORG:${esc(p.firm)}`] : []), ...(groups.length ? [`CATEGORIES:${groups.map(esc).join(',')}`, `NOTE:${esc('Group: ' + p.group)}`] : []), 'END:VCARD'].map(fold).join('\r\n') + '\r\n'; }).join('');
  }
  return { rows, pieces, guess, build, vcf, title, isTel };
})();
if (typeof module !== 'undefined') module.exports = Cards;
