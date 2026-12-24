const Cal = (() => {
  const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), DAY = 'sun mon tue wed thu fri sat'.split(' '), HD = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'], pad = n => String(n).padStart(2, '0');
  const M = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)', B = '(?<![\\p{L}\\p{M}\\d])', E = '(?![\\p{L}\\p{M}\\d])', re = s => new RegExp(B + '(?:' + s + ')' + E, 'iu');
  // Reads a date and time out of a message. now is a Date. Returns { title, at, day, time, end }: day/time say what was really found.
  function read(raw, now) {
    let t = raw.replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/\s+/g, ' ').trim(), rest = t, m, day = null, mins = null, end = null; const take = r => { const x = rest.match(re(r)); if (x) rest = rest.slice(0, x.index) + ' \u0001 ' + rest.slice(x.index + x[0].length); return x; };
    const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), plus = n => new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + n), real = (y, mo, d) => { const x = new Date(y, mo, d); return x.getMonth() === mo && x.getDate() === d ? x : null; }, soon = (mo, d, y) => { if (y) return real(+y < 100 ? 2000 + +y : +y, mo, d); const x = real(now.getFullYear(), mo, d); return x && x < d0 ? real(now.getFullYear() + 1, mo, d) : x; };
    if ((m = take('in (?:about )?(\\d+|an?|half an) (min(?:ute)?s?|hours?|hrs?)|(\\d+) (minute?|ghante|मिनट|घंटे) (?:mein|me|baad|में|बाद)'))) { const w = (m[2] || m[4]).toLowerCase(), n = m[1] ? (/half/i.test(m[1]) ? .5 : /^an?$/i.test(m[1]) ? 1 : +m[1]) : +m[3], at = new Date(now.getTime() + n * (/^(min|मि)/.test(w) ? 6e4 : 36e5)); return { title: title(rest), at, day: true, time: true, end }; }
    if ((m = take('in (\\d+) (days?|weeks?)|(\\d+) din (?:baad|mein|me)'))) day = plus(m[3] ? +m[3] : +m[1] * (/^w/i.test(m[2]) ? 7 : 1));
    else if (take('day after tomorrow|parson?|परसों')) day = plus(2); else if (take('tomorrow|tmrw?|tomorow|kal|कल')) day = plus(1); else if (take('today|aaj|आज')) day = plus(0);
    else if ((m = take('(\\d{4})-(\\d{1,2})-(\\d{1,2})'))) day = real(+m[1], m[2] - 1, +m[3]);
    else if ((m = take('(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ' + M + ',?(?: (20\\d\\d))?'))) day = soon(MON.indexOf(m[2].slice(0, 3).toLowerCase()), +m[1], m[3]);
    else if ((m = take(M + ' (\\d{1,2})(?:st|nd|rd|th)?(?:,? (20\\d\\d))?(?!:)'))) day = soon(MON.indexOf(m[1].slice(0, 3).toLowerCase()), +m[2], m[3]);
    else if ((m = take('(\\d{1,2})[/.](\\d{1,2})(?:[/.](\\d{2,4}))?'))) day = soon(m[2] - 1, +m[1], m[3]);
    const wk = take('(?:(next|this|coming|agle|is) )?(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?') || take('(अगले )?(रवि|सोम|मंगल|बुध|गुरु|शुक्र|शनि)(?:वार)?');
    if (wk && !day) { const i = HD.includes(wk[2]) ? HD.indexOf(wk[2]) : DAY.indexOf(wk[2].slice(0, 3).toLowerCase()); day = plus((i - now.getDay() + 7) % 7 || 7); }
    if (!day && (m = take('(\\d{1,2})(?:st|nd|rd|th)|(\\d{1,2}) tarikh'))) { const d = +(m[1] || m[2]); for (let i = 0; i < 3 && !day; i++) { const x = real(now.getFullYear(), now.getMonth() + i, d) || (now.getMonth() + i > 11 ? real(now.getFullYear() + 1, now.getMonth() + i - 12, d) : null); if (x && x >= d0) day = x; } }
    const part = take('(?:in the |this )?(morning|subah|सुबह|afternoon|dopahar|dupahar|दोपहर|evening|shaam|sham|शाम|tonight|night|raat|रात)(?: ko| को| mein)?'), pt = part && part[1].toLowerCase(), pm = pt && !/morning|subah|सुबह/.test(pt), night = pt && /night|raat|रात/.test(pt); if (pt === 'tonight' && !day) day = plus(0);
    const hour = (h, mi, ap) => { h = +h; mi = +(mi || 0); if (h > 23 || mi > 59) return null; if (ap) h = h % 12 + (/p/i.test(ap) ? 12 : 0); else if (h < 13 && h) { if (night) h = h === 12 ? 24 : h < 5 ? h + 24 : h + 12; else if (pt) h = pm ? h % 12 + 12 : h % 12; else if (h < 8) h += 12; } return h * 60 + mi; }, ap = '([ap])\\.?m\\.?';
    if ((m = take('(?:from |at )?(\\d{1,2})(?:[:.](\\d\\d))? ?' + ap.replace('(', '(?:(').replace('\\.?m\\.?', '\\.?m\\.?)?') + ' ?(?:-|–|to|till|se) ?(\\d{1,2})(?:[:.](\\d\\d))? ?' + ap))) { mins = hour(m[1], m[2], m[3] || m[6]); end = hour(m[4], m[5], m[6]); if (!m[3] && mins > end) mins -= 720; }
    else if ((m = take('(?:at |by |@ ?)?(\\d{1,2})(?:[:.](\\d\\d))? ?' + ap))) mins = hour(m[1], m[2], m[3]);
    else if ((m = take('(sadhe|साढ़े|sava|सवा) (\\d{1,2})(?: baje| बजे)?'))) { mins = hour(m[2], /^s[aā]d|सा/i.test(m[1]) ? 30 : 15); }
    else if ((m = take('(\\d{1,2})(?:[:.](\\d\\d))? ?(?:baje|bje|बजे|o.?clock)(?: tak| ko| को)?'))) mins = hour(m[1], m[2]);
    else if ((m = take('(?:at |by |@ ?)?(\\d{1,2}):(\\d\\d)'))) mins = m[1].length === 2 && +m[1] < 10 ? +m[1] * 60 + +m[2] : hour(m[1], m[2]); else if ((m = take('(?:at|by|@) ?(\\d{1,2})'))) mins = hour(m[1]); else if (take('(?:at )?noon')) mins = 720; else if (take('(?:at )?midnight')) mins = 1440;
    const found = mins !== null; if (!found) mins = pt ? (night ? 1200 : /after|dopa|dupa|दोप/.test(pt) ? 840 : pm ? 1080 : 540) : 600;
    let base = day || d0, at = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, mins); if (!day && at <= now) at = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 0, mins);
    return { title: title(rest), at, day: !!day, time: found, end: end !== null && end > mins ? end - mins : null };
  }
  function title(s) { s = s.replace(/\b(?:on|at|by|from|this|coming|ko|tak)\s*(?=\u0001)/gi, '').replace(/\u0001/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').replace(/^[\s,.\-:;–]+|[\s,.\-:;–]+$/g, '').replace(/^(?:ko|on|at|को|and)\s+/i, '').trim(); if (s.length > 80) s = s.slice(0, 80).replace(/\s\S*$/, '') + '…'; return s ? s[0].toUpperCase() + s.slice(1) : 'Reminder'; }
  const utc = d => d.toISOString().replace(/[-:]|\.\d+/g, ''), esc = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const fold = l => { const out = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } out.push(cur); return out.join('\r\n'); }; // calendar files allow 75 bytes a line
  function ics({ title, at, len, remind, note }, id, now) { return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Find My Tool//Chat to Calendar//EN', 'BEGIN:VEVENT', 'UID:' + id, 'DTSTAMP:' + utc(now), 'DTSTART:' + utc(at), 'DTEND:' + utc(new Date(at.getTime() + len * 6e4)), 'SUMMARY:' + esc(title), ...(note ? ['DESCRIPTION:' + esc(note)] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(title), `TRIGGER:-PT${remind}M`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n'); }
  const google = ({ title, at, len, note }) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${utc(at)}/${utc(new Date(at.getTime() + len * 6e4))}&details=${encodeURIComponent(note || '')}`;
  return { read, ics, google, pad };
})();
if (typeof module !== 'undefined') module.exports = Cal;
