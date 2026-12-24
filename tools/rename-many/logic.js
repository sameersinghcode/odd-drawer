const Rename = (() => {
  const p2 = n => String(n).padStart(2, '0'), LIMIT = 180, bytes = s => new TextEncoder().encode(s).length, order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const part = name => { const m = name.match(/^(.+?)(\.tar\.[a-z0-9]{1,4}|\.[a-z0-9]{1,10})$/i); return m ? [m[1], m[2]] : [name, '']; };
  const day = (y, m, d, h = 0, i = 0, s = 0) => { const t = new Date(y, m - 1, d, h, i, s); return y >= 1980 && y <= 2099 && t.getMonth() === m - 1 && t.getDate() === d && h < 24 && i < 60 && s < 61 ? t : null; };
  const spelled = s => { const m = String(s).match(/^(\d{4})[:\-](\d\d)[:\-](\d\d)(?:[ T](\d\d):(\d\d):(\d\d))?/); return m ? day(...m.slice(1).map(v => +(v || 0))) : null; };
  // When a photo was taken, from the EXIF block of a JPEG, HEIC, PNG or WebP. Written in the camera's own local time.
  function exif(b) {
    for (let i = 0; i < b.length - 16; i++) {
      if (b[i] !== 0x45 && b[i] !== 0x65) continue; const w = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]); if (w !== 'Exif' && w !== 'eXIf' && w !== 'EXIF') continue;
      for (const s of [4, 6, 8, 14]) { const at = i + s, le = b[at] === 0x49 && b[at + 1] === 0x49 && b[at + 2] === 42, be = b[at] === 0x4d && b[at + 1] === 0x4d && b[at + 3] === 42; if (!le && !be) continue; const t = tiff(new DataView(b.buffer, b.byteOffset + at, b.length - at), le); if (t) return t; }
    } return null;
  }
  function tiff(v, le) {
    try {
      const tag = (at, want) => { const n = v.getUint16(at, le); for (let k = 0; k < n && k < 500; k++) { const e = at + 2 + k * 12; if (v.getUint16(e, le) === want) return e; } return 0; }, text = e => { let s = ''; if (e) for (let k = 0, o = v.getUint32(e + 8, le); k < 19; k++) s += String.fromCharCode(v.getUint8(o + k)); return spelled(s); };
      const sub = tag(v.getUint32(4, le), 0x8769); if (!sub) return null; const at = v.getUint32(sub + 8, le); return text(tag(at, 0x9003)) || text(tag(at, 0x9004));
    } catch { return null; } // the block ends early or points outside itself
  }
  // MP4 and MOV: the phone's own local time if it is there, else the clock in the header (counted in UTC from 1904).
  function film(moov) { let s = ''; for (let i = 0; i < moov.length; i += 32768) s += String.fromCharCode(...moov.subarray(i, i + 32768)); const own = s.match(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:?\d\d/); if (own) return spelled(own[0]); const at = s.indexOf('mvhd'); if (at < 0 || at + 20 > moov.length) return null; const v = new DataView(moov.buffer, moov.byteOffset + at + 4), t = v.getUint8(0) === 1 ? Number(v.getBigUint64(4)) : v.getUint32(4), d = new Date((t - 2082844800) * 1000); return t > 2082844800 && d.getFullYear() >= 1990 ? d : null; }
  // IMG-20240512-WA0007, VID_20240512_101530, Screenshot 2024-05-12 at 10.15.30: chat apps remove the photo's own date, but the name still has it
  function named(name) { const m = name.match(/(?<!\d)((?:19|20)\d\d)([-_.]?)(\d\d)\2(\d\d)(?:(?:[ _\-T]| at )+(\d\d)[-_.:]?(\d\d)[-_.:]?(\d\d))?(?!\d)/); if (!m) return null; const n = [m[1], m[3], m[4], m[5], m[6], m[7]].map(v => +(v || 0)); return day(...n) || day(...n.slice(0, 3)); }
  const date = (d, how) => how === 'dmy' ? `${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()}` : `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` + (how === 'time' ? ` ${p2(d.getHours())}.${p2(d.getMinutes())}.${p2(d.getSeconds())}` : '');
  function trim(s, max) { if (bytes(s) <= max) return s; let o = ''; for (const { segment } of new Intl.Segmenter().segment(s)) { if (bytes(o + segment) > max) break; o += segment; } return o.trim(); } // never cuts a Hindi letter in half
  function safe(s) { // a name every phone and computer accepts
    s = s.normalize('NFC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^[. ]+/, '').replace(/[. ]+$/, '');
    return /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\.|$)/i.test(s) ? '_' + s : s;
  }
  const key = s => s.normalize('NFC').toLowerCase(); // Windows and Mac see Photo.jpg and photo.JPG as one file
  function sort(files, by) { return by === 'added' ? [...files] : [...files].sort((a, b) => (by === 'date' ? a.when - b.when : 0) || order.compare(a.name, b.name)); }
  // files: [{ name, when }] in order. o: { text, find, swap, num: '' | 'start' | 'end', from, date: '' | 'ymd' | 'time' | 'dmy', gap }. An empty text keeps the old name. No two names come out alike.
  function names(files, o) {
    const wide = Math.max(2, String(o.from + files.length - 1).length), find = o.find.normalize('NFC'), want = files.map((f, i) => {
      const [base, ext] = part(f.name), old = find ? base.normalize('NFC').split(find).join(o.swap) : base, n = String(o.from + i).padStart(wide, '0'), end = o.num === 'end' ? o.gap + n : '', e = safe('x' + ext).slice(1);
      const head = safe([o.date ? date(f.when, o.date) : '', o.num === 'start' ? n : '', o.text.trim() || old.trim()].filter(Boolean).join(o.gap)); return [safe(trim(head, LIMIT - bytes(e) - bytes(end)) + end) || 'file', e]; // a long name is cut before its number, never the number itself
    }), all = new Set(want.map(w => key(w.join('')))), used = new Set();
    return want.map(([s, e]) => { let name = s + e, clash = false; for (let k = 2; used.has(key(name)) || (clash && all.has(key(name))); k++) { name = `${s} (${k})${e}`; clash = true; } used.add(key(name)); return { name, clash }; });
  }
  return { part, exif, film, named, date, safe, sort, names, bytes, LIMIT };
})();
if (typeof module !== 'undefined') module.exports = Rename;
