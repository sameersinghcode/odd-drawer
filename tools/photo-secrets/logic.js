// Reads, changes and removes the hidden details inside a photo file. The picture itself is never saved again, so no quality is lost.
const Exif = (() => {
  const str = (b, a, n) => String.fromCharCode(...b.subarray(a, a + n)), isJpg = b => b[0] === 0xFF && b[1] === 0xD8, isPng = b => b[0] === 0x89 && str(b, 1, 3) === 'PNG', bad = () => { throw Error('This photo file is damaged or cut short.'); };
  const join = l => { const o = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let at = 0; for (const x of l) { o.set(x, at); at += x.length; } return o; };
  function parts(b) { // a JPG as its blocks: [{ m: marker, a: start, z: end }], up to the end of the picture. Anything after that (a clip, a second photo) is not in the list
    const out = []; let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xFF) bad(); while (b[i + 1] === 0xFF) i++; const m = b[i + 1], a = i; if (m === undefined) bad(); if (m === 0xD9) return [...out, { m, a, z: i + 2 }];
      const n = b[i + 2] << 8 | b[i + 3]; if (!(n >= 2) || i + 2 + n > b.length) bad(); i += 2 + n;
      if (m === 0xDA) { while (i < b.length && !(b[i] === 0xFF && b[i + 1] !== 0 && !(b[i + 1] >= 0xD0 && b[i + 1] <= 0xD7) && b[i + 1] !== 0xFF)) i++; if (i >= b.length) bad(); }
      out.push({ m, a, z: i });
    } bad();
  }
  const isExif = (b, p) => p.m === 0xE1 && str(b, p.a + 4, 4) === 'Exif';
  function tiff(b) { // the block that holds the details, or null
    if (isJpg(b)) { const p = parts(b).find(p => isExif(b, p)); return p ? b.slice(p.a + 10, p.z) : null; }
    for (let i = 0; i < b.length - 16; i++) if (b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66 && (b[i] | 32) === 0x65 || b[i] === 69 && b[i + 1] === 88 && b[i + 2] === 73 && b[i + 3] === 70) for (const s of [4, 6, 8, 14]) { const w = str(b, i + s, 4); if (w === 'II*\0' || w === 'MM\0*') return b.slice(i + s); } return null;
  }
  const view = t => [new DataView(t.buffer, t.byteOffset, t.length), t[0] === 0x49], SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
  function dir(t, at) { const [v, le] = view(t), o = new Map(); if (!at || at + 2 > t.length) return o; const n = v.getUint16(at, le); for (let k = 0; k < n && at + 14 + k * 12 <= t.length; k++) { const e = at + 2 + k * 12; o.set(v.getUint16(e, le), t.slice(e, e + 12)); } o.next = at + 6 + n * 12 <= t.length ? v.getUint32(at + 2 + n * 12, le) : 0; return o; }
  function value(t, e) { if (!e) return null; const le = t[0] === 0x49, v = view(e)[0], type = v.getUint16(2, le), n = v.getUint32(4, le), len = n * (SIZE[type] || 1), at = len > 4 ? v.getUint32(8, le) : -1; if (at + len > t.length) return null; const d = at < 0 ? e.slice(8, 8 + len) : t.slice(at, at + len), w = view(d)[0]; if (type === 2) return new TextDecoder().decode(d).split('\0')[0].trim(); if (type === 3) return n ? w.getUint16(0, le) : null; if (type === 4) return n ? w.getUint32(0, le) : null; if (type === 5) return Array.from({ length: Math.min(n, 9) }, (_, i) => w.getUint32(i * 8, le) / (w.getUint32(i * 8 + 4, le) || 1)); return null; }
  function read(t) { // what a stranger can learn from the file
    if (!t) return {}; const le = t[0] === 0x49, top = dir(t, view(t)[0].getUint32(4, le)), get = (d, k) => value(t, d.get(k)), sub = k => dir(t, get(top, k) || 0), ex = sub(0x8769), gp = sub(0x8825), o = {};
    const put = (k, v) => { if (v || v === 0) o[k] = v; }; put('make', get(top, 0x10F)); put('model', get(top, 0x110)); put('software', get(top, 0x131)); put('artist', get(top, 0x13B)); put('rights', get(top, 0x8298)); put('date', get(ex, 0x9003) || get(ex, 0x9004) || get(top, 0x132)); put('owner', get(ex, 0xA430)); put('serial', get(ex, 0xA431)); put('lens', get(ex, 0xA434)); put('turn', get(top, 0x112));
    const deg = (k, r, neg) => { const v = get(gp, k); return Array.isArray(v) && v.length === 3 ? (v[0] + v[1] / 60 + v[2] / 3600) * (get(gp, r) === neg ? -1 : 1) : null; }, la = deg(2, 1, 'S'), lo = deg(4, 3, 'W'); if (la !== null && lo !== null && (la || lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) { o.lat = la; o.lon = lo; } if (top.next) o.small = true; return o;
  }
  const BLANK = Uint8Array.of(0x49, 0x49, 42, 0, 0, 0, 0, 0), text = s => { const d = new TextEncoder().encode(s + '\0'); return [2, d.length, d]; }, short = n => le => [3, 1, le ? Uint8Array.of(n, n >> 8) : Uint8Array.of(n >> 8, n)], long = n => le => { const d = new Uint8Array(4); view(d)[0].setUint32(0, n, le); return [4, 1, d]; }, ratios = l => le => { const d = new Uint8Array(l.length * 8), v = view(d)[0]; l.forEach((x, i) => { v.setUint32(i * 8, Math.round(x * 10000), le); v.setUint32(i * 8 + 4, 10000, le); }); return [5, l.length, d]; };
  function change(t, { top = {}, exif, gps }) { // new lists go at the end, so everything the camera wrote stays where it was
    t ||= BLANK; const le = t[0] === 0x49, out = [t]; let at = t.length; const add = d => { if (at % 2) { out.push(new Uint8Array(1)); at++; } const w = at; out.push(d); at += d.length; return w; }, first = view(t)[0].getUint32(4, le), was = dir(t, first);
    const write = (old, add2) => { const m = new Map(old); for (const [k, f] of Object.entries(add2)) { const [type, n, d] = typeof f === 'function' ? f(le) : f, e = new Uint8Array(12), v = view(e)[0]; v.setUint16(0, +k, le); v.setUint16(2, type, le); v.setUint32(4, n, le); if (d.length > 4) v.setUint32(8, add(d), le); else e.set(d, 8); m.set(+k, e); } const l = [...m].sort((a, b) => a[0] - b[0]), d = new Uint8Array(6 + l.length * 12), v = view(d)[0]; v.setUint16(0, l.length, le); l.forEach(([, e], i) => d.set(e, 2 + i * 12)); v.setUint32(2 + l.length * 12, old.next || 0, le); return add(d); };
    top = { ...top }; for (const [k, a] of [[0x8769, exif], [0x8825, gps]]) if (a) top[k] = long(write(dir(t, value(t, was.get(k)) || 0), a)); const z = write(was, top), o = join(out); view(o)[0].setUint32(4, z, le); return o;
  }
  function put(b, t) { // the same JPG with this block in place of its old one
    if (t.length > 65527) throw Error('This photo has no room left for a date.'); const n = t.length + 8, seg = join([Uint8Array.of(0xFF, 0xE1, n >> 8, n & 255, 69, 120, 105, 102, 0, 0), t]), l = parts(b), old = l.find(p => isExif(b, p)); if (old) return join([b.subarray(0, old.a), seg, b.subarray(old.z)]);
    const at = l[0].m === 0xE0 ? l[0].z : 2; return join([b.subarray(0, at), seg, b.subarray(at)]);
  }
  const p2 = n => String(n).padStart(2, '0'), stamp = d => `${d.getFullYear()}:${p2(d.getMonth() + 1)}:${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
  const dated = (b, d) => { const s = text(stamp(d)); return put(b, change(tiff(b), { top: { 0x132: s }, exif: { 0x9000: [7, 4, Uint8Array.of(48, 50, 51, 50)], 0x9003: s, 0x9004: s } })); };
  function clean(b) { // null if this kind of file has to be saved again as a JPG instead
    if (isJpg(b)) { const turn = read(safe(b)).turn, keep = parts(b).filter(({ m, a }) => m === 0xE0 ? str(b, a + 4, 4) === 'JFIF' : m === 0xE2 ? str(b, a + 4, 11) === 'ICC_PROFILE' : m === 0xEE ? str(b, a + 4, 5) === 'Adobe' : !(m >= 0xE1 && m <= 0xEF) && m !== 0xFE), o = join([b.subarray(0, 2), ...keep.map(p => b.subarray(p.a, p.z))]); return turn > 1 && turn < 9 ? put(o, change(null, { top: { 0x112: short(turn) } })) : o; }
    if (isPng(b)) { const v = view(b)[0], out = [b.subarray(0, 8)]; let i = 8; for (;;) { if (i + 12 > b.length) bad(); const n = v.getUint32(i), k = str(b, i + 4, 4); if (i + 12 + n > b.length) bad(); if (/^(IHDR|PLTE|IDAT|IEND|tRNS|gAMA|cHRM|sRGB|iCCP|cICP|sBIT|pHYs|acTL|fcTL|fdAT)$/.test(k)) out.push(b.subarray(i, i + 12 + n)); i += 12 + n; if (k === 'IEND') return join(out); } }
    return null;
  }
  const safe = b => { try { return tiff(b); } catch { return null; } };
  function facts(b) { // [what, value] in the order of how private it is
    let i = {}; try { i = read(tiff(b)); } catch { /* odd block: it is still removed */ } const o = []; if ('lat' in i) o.push(['Place', `${i.lat.toFixed(5)}, ${i.lon.toFixed(5)}`]); if (i.owner || i.artist) o.push(['Name', i.owner || i.artist]); const day = String(i.date || '').match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d)/); if (day) o.push(['Taken', `${day[1]}-${day[2]}-${day[3]} ${day[4]}`]); const cam = i.model && i.make && !i.model.toLowerCase().startsWith(i.make.toLowerCase().split(' ')[0]) ? `${i.make} ${i.model}` : i.model || i.make; if (cam) o.push(['Camera', cam]); if (i.serial) o.push(['Camera number', i.serial]); if (i.software) o.push(['Software', i.software]); if (i.rights) o.push(['Copyright', i.rights]);
    if (isJpg(b)) { const l = parts(b), z = l.at(-1).z; if (b.length - z > 64) o.push(['Hidden after the photo', `${Math.max(1, Math.round((b.length - z) / 1024)).toLocaleString('en')} KB more (a clip or a second picture)`]); if (l.some(p => p.m === 0xE1 && !isExif(b, p) || p.m === 0xED)) o.push(['Notes', 'Editing notes or tags']); if (l.some(p => p.m === 0xFE)) o.push(['Comment', 'A text comment']); } return o;
  }
  return { parts, tiff, read, change, put, dated, clean, facts, text, short, ratios, isJpg, isPng };
})();
if (typeof module !== 'undefined') module.exports = Exif;
