const Proof = (() => {
  const p2 = n => String(n).padStart(2, '0'), M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const field = d => d && !isNaN(d) ? `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}` : ''; // what a date and time box holds
  function when(f, clock, time = true) { const m = String(f).match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/); if (!m) return ''; const h = +m[4]; return `${+m[3]} ${M[m[2] - 1]} ${m[1]}` + (time ? `, ${clock === '24' ? `${m[4]}:${m[5]}` : `${h % 12 || 12}:${m[5]} ${h < 12 ? 'am' : 'pm'}`}` : ''); }
  // The photo's own date first, then a full date and time in the file name, then the date of the file, which is only when it was saved
  function pick(own, named, saved) { return own ? { at: field(own), from: 'photo' } : named ? { at: field(named), from: 'name', day: !(named.getHours() + named.getMinutes() + named.getSeconds()) } : saved ? { at: field(new Date(saved)), from: 'file' } : { at: '', from: 'none' }; }
  const SAY = { photo: 'Date from the photo', name: 'Date from the file name. Check it.', day: 'Date from the file name, with no time. Add the time if you know it.', file: 'Only the file’s date. It may not be when the photo was taken.', none: 'No date found. Add one, or only the note is stamped.', you: 'Date typed by you' };
  function lines(text, wide, max, most = 3) { // note text cut to lines that fit
    const out = []; for (const part of text.split('\n')) { let l = ''; for (const w of part.trim().split(/\s+/)) { if (!w) continue; const n = l ? l + ' ' + w : w; if (l && wide(n) > max) { out.push(l); l = w; } else l = n; } if (l) out.push(l); } if (out.length > most) { out.length = most; let s = out[most - 1]; while (s && wide(s + '…') > max) s = [...s].slice(0, -1).join(''); out[most - 1] = s + '…'; } return out;
  }
  function names(list) { const had = new Set(); return list.map(n => { const b = (n.replace(/\.\w{2,5}$/, '').replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').trim() || 'photo') + '-stamped'; let s = b; for (let k = 2; had.has(s.toLowerCase()); k++) s = `${b}-${k}`; had.add(s.toLowerCase()); return s + '.jpg'; }); }
  return { field, when, pick, SAY, lines, names };
})();
if (typeof module !== 'undefined') module.exports = Proof;
