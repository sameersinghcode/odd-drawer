// Reads a ZIP straight from the file, piece by piece, so a big one never has to fit in memory. Nothing inside is trusted: names are made safe, and sizes are checked while unpacking.
const Zip = (() => {
  const F = typeof module !== 'undefined' ? require('../../shared/files.js') : Files, ONE = 1e9, DAMAGED = 'This ZIP is damaged or was not fully downloaded. Get it again.', TRAP = 'This ZIP is built to swell to a huge size, as a trap. It was not opened.';
  const OLD = [...'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0']; // letters of old DOS zips
  const view = async (f, a, b) => new DataView(await f.slice(a, b).arrayBuffer()), big = (v, p) => Number(v.getBigUint64(p, true));
  function text(u, utf8, extra) { // a name: marked as Unicode, or Unicode all the same, or an extra field with it, or old letters
    if (extra) return new TextDecoder().decode(extra); try { return new TextDecoder('utf-8', { fatal: !utf8 }).decode(u); } catch { return Array.from(u, c => c < 128 ? String.fromCharCode(c) : OLD[c - 128]).join(''); }
  }
  // "../../a", "C:\a" and names with hidden marks that flip "gpj.exe" around, all become a plain path below one folder.
  function clean(name) {
    let odd = /^[\\/]/.test(name); const out = []; for (const raw of name.split(/[\\/]+/)) {
      if (!raw || raw === '.') continue; if (raw === '..' || (!out.length && /^[a-z]:$/i.test(raw))) { odd = true; continue; } let s = raw.replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu, ''); if (s !== raw) odd = true;
      s = s.normalize('NFC').replace(/[<>:"|?*]/g, '_').replace(/[. ]+$/, ''); if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s)) s = '_' + s; if (s.length > 150) { const e = (s.match(/\.[^.]{1,10}$/) || [''])[0]; s = [...s.slice(0, 150 - e.length)].join('') + e; } out.push(s || 'file');
    } return { path: out.length ? out : ['file'], odd };
  }
  async function open(f) { // { list: [{ path, name, size, full, sum, how, at, when, locked, link, odd }], hidden, odd, locked }
    const top = new Uint8Array(await f.slice(0, 6).arrayBuffer()), is = (...b) => b.every((x, i) => top[i] === x); if (!f.size) throw Error('This file is empty. Choose another one.'); if (is(0x52, 0x61, 0x72, 0x21)) throw Error('This is a RAR file. This page opens ZIP files only.'); if (is(0x37, 0x7A, 0xBC, 0xAF)) throw Error('This is a 7z file. This page opens ZIP files only.'); if (is(0x1F, 0x8B)) throw Error('This is a GZ file. This page opens ZIP files only.');
    const from = Math.max(0, f.size - 65557), v = await view(f, from, f.size); let e = v.byteLength - 22; while (e >= 0 && !(v.getUint32(e, true) === 0x06054b50 && e + 22 + v.getUint16(e + 20, true) <= v.byteLength)) e--; if (e < 0) throw Error(is(0x50, 0x4B) ? DAMAGED : 'This is not a ZIP file.');
    let n = v.getUint16(e + 10, true), len = v.getUint32(e + 12, true), at = v.getUint32(e + 16, true), end = from + e; if (v.getUint16(e + 4, true) && v.getUint16(e + 4, true) !== 0xFFFF) throw Error('This is one part of a ZIP that was split into several files. Join the parts first.');
    if (end >= 76) { const l = await view(f, end - 20, end); if (l.getUint32(0, true) === 0x07064b50) { let z = null; for (const r of [big(l, 8), end - 76]) { if (z || r + 56 > f.size) continue; const v = await view(f, r, r + 56); if (v.getUint32(0, true) === 0x06064b50) { z = v; end = r; } } if (!z) throw Error(DAMAGED); n = big(z, 32); len = big(z, 40); at = big(z, 48); } } // the longer ending of big ZIPs, which some apps write for small ones too
    const start = end - len, add = start - at; if (start < 0 || add < 0) throw Error(DAMAGED); if (len > 8e7 || n > 3e5) throw Error('This ZIP has too many files in it for this page.'); const d = await view(f, start, end), bytes = new Uint8Array(d.buffer), list = [], had = new Map(); let hidden = 0, p = 0, i = 0; // add: a few zips have something in front of them
    try {
      while (p + 46 <= len) {
        if (d.getUint32(p, true) !== 0x02014b50) break; const flag = d.getUint16(p + 8, true), a = d.getUint16(p + 28, true), b = d.getUint16(p + 30, true), c = d.getUint16(p + 32, true), t = d.getUint32(p + 12, true), attr = d.getUint32(p + 38, true), it = { how: d.getUint16(p + 10, true), sum: d.getUint32(p + 16, true), size: d.getUint32(p + 20, true), full: d.getUint32(p + 24, true), at: d.getUint32(p + 42, true), locked: !!(flag & 1) }; let uni = null; if (p + 46 + a + b + c > len) throw 0;
        for (let x = p + 46 + a, stop = x + b; x + 4 <= stop;) { const id = d.getUint16(x, true), m = d.getUint16(x + 2, true); let y = x + 4; if (y + m > stop) break; if (id === 1) for (const k of ['full', 'size', 'at']) { if (it[k] === 0xFFFFFFFF && y + 8 <= x + 4 + m) { it[k] = big(d, y); y += 8; } } if (id === 0x7075 && m > 5 && d.getUint32(y + 1, true) === F.crc(bytes.subarray(p + 46, p + 46 + a))) uni = bytes.subarray(y + 5, y + m); x += 4 + m; }
        const name = text(bytes.subarray(p + 46, p + 46 + a), flag & 0x800, uni); p += 46 + a + b + c; i++; if (/[\\/]$/.test(name) || (attr & 16 && !it.full)) continue; const s = clean(name); it.at += add; it.link = d.getUint8(p - 46 - a - b - c + 5) === 3 && (attr >>> 28) === 10; it.when = t ? new Date((t >>> 25) + 1980, (t >>> 21 & 15) - 1, t >>> 16 & 31, t >>> 11 & 31, t >>> 5 & 63, (t & 31) * 2) : null;
        if (/^__MACOSX$/.test(s.path[0]) || /^(\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(s.path.at(-1))) { hidden++; continue; }
        const last = s.path.pop(), key = [...s.path, last].join('/').toLowerCase(), k = had.get(key) || 0; had.set(key, k + 1); s.path.push(k ? last.replace(/(\.[^.]*)?$/, ` (${k + 1})$1`) : last); list.push({ ...it, path: s.path, name: s.path.join('/'), odd: s.odd });
      }
    } catch { throw Error(DAMAGED); } if (i % 65536 !== n % 65536) throw Error(DAMAGED);
    const by = [...list].sort((a, b) => a.at - b.at); for (let k = 1; k < by.length; k++) if (by[k].at < by[k - 1].at + 30 + by[k - 1].size) throw Error(TRAP); // many names that share the same packed bytes
    return { file: f, list, hidden, odd: list.filter(x => x.odd).length, locked: list.filter(x => x.locked).length };
  }
  function why(e) { return e.link ? 'This is a shortcut to another place, not a file.' : e.locked ? 'This file has a password. This page cannot open files with a password.' : e.how && e.how !== 8 ? 'This file is packed in a rare way that this page cannot open.' : e.full > 5e7 && e.full > e.size * 900 ? 'This file is built to swell to a huge size, as a trap. It was left closed.' : ''; } // '' when it can be opened
  const raw = async (z, e) => { const h = await view(z.file, e.at, e.at + 30); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw Error('This file is damaged inside the ZIP.'); const s = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true); if (s + e.size > z.file.size) throw Error('This file is damaged inside the ZIP.'); return z.file.slice(s, s + e.size); };
  // Unpacks one file, checked against its own check number. o.keep false: only checks. o.limit: stop after that many bytes, for a look at the start.
  async function pull(z, e, { keep = true, limit = Infinity, on } = {}) {
    const no = why(e); if (no) throw Error(no); if (keep && limit > e.full && e.full > ONE) throw Error('This file is over 1 GB, too big to open on this page.'); const part = await raw(z, e), r = (e.how ? part.stream().pipeThrough(new DecompressionStream('deflate-raw')) : part.stream()).getReader(); let c = ~0, n = 0, bits = [], held = 0; const out = [];
    try {
      for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > e.full) throw Error(TRAP); c = F.roll(c, value); on?.(value.length); if (keep) { bits.push(value); held += value.length; if (held > 3e7) { out.push(new Blob(bits)); bits = []; held = 0; } } if (n >= limit && n < e.full) { r.cancel().catch(() => {}); return new Blob([...out, ...bits]).slice(0, limit); } }
    } catch (x) { r.cancel().catch(() => {}); throw x.message === TRAP ? x : Error('This file is damaged inside the ZIP.'); }
    if (n !== e.full || (~c >>> 0) !== e.sum) throw Error('This file is damaged inside the ZIP.'); return keep ? new Blob([...out, ...bits]) : null;
  }
  // A smaller ZIP with only these files. Their packed bytes are copied as they are, after each has been checked.
  async function pack(z, list, on) {
    if (list.length > 65000 || list.reduce((n, e) => n + e.size, 0) > 3.9e9) throw Error('That is too much for one ZIP here. Choose fewer files.'); if (list.reduce((n, e) => n + e.full, 0) > 2e10) throw Error(TRAP); const out = []; for (const e of list) { await pull(z, e, { keep: false, on }); out.push({ name: e.name, bytes: await raw(z, e), sum: e.sum, when: e.when, how: e.how, full: e.full }); } return F.zip(out);
  }
  function folder(list, at) { // what is in one folder: its folders with their totals, and its files
    const dirs = new Map(), files = []; for (const e of list) { if (at.some((s, i) => e.path[i] !== s) || e.path.length <= at.length) continue; if (e.path.length === at.length + 1) { files.push(e); continue; } const n = e.path[at.length], d = dirs.get(n) || { name: n, items: [], full: 0 }; d.items.push(e); d.full += e.full; dirs.set(n, d); } const az = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }); return { dirs: [...dirs.values()].sort((a, b) => az(a.name, b.name)), files: files.sort((a, b) => az(a.path.at(-1), b.path.at(-1))) };
  }
  const RUN = /\.(exe|msi|bat|cmd|com|scr|pif|vbs?|vbe|jse|wsf|ps1|apk|xapk|apks|jar|dmg|pkg|app|lnk|reg|hta|docm|xlsm|pptm|iso)$/i;
  const kind = name => RUN.test(name) ? 'run' : /\.(jpe?g|png|gif|webp|avif|bmp|svg|heic|heif)$/i.test(name) ? 'pic' : /\.pdf$/i.test(name) ? 'pdf' : /\.(txt|csv|tsv|md|json|xml|html?|css|js|py|srt|vtt|vcf|ics|log|ini|ya?ml|rtf|sql|c|h|java|ts|sh)$/i.test(name) ? 'text' : '';
  const TYPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', svg: 'image/svg+xml', pdf: 'application/pdf', mp4: 'video/mp4', mp3: 'audio/mpeg', txt: 'text/plain', csv: 'text/csv' }, type = name => TYPE[(name.match(/\.(\w+)$/) || [])[1]?.toLowerCase()] || 'application/octet-stream';
  return { open, why, pull, pack, folder, kind, type, clean };
})();
if (typeof module !== 'undefined') module.exports = Zip;
