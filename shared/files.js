// Reading pictures, and writing ZIP and PDF files, all in the browser.
const Files = (() => {
  const enc = s => new TextEncoder().encode(s), table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const roll = (c, b) => { for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return c; }, crc = b => ~roll(~0, b) >>> 0;
  async function sum(blob, on) { let c = ~0; const r = blob.stream().getReader(); for (;;) { const { done, value } = await r.read(); if (done) return ~c >>> 0; c = roll(c, value); on?.(value.length); } } // the check number of a big file, without holding the file in memory
  function zip(files) { // [{ name, bytes }] stored as is: pictures do not shrink further. bytes may be a File if sum is given; when: the file's own date; how, full: for bytes already packed, the method and the unpacked size
    const parts = [], dir = []; let at = 0;
    for (const { name, bytes, sum = crc(bytes), when, how = 0, full } of files) {
      const n = enc(name), len = bytes.size ?? bytes.length, h = new DataView(new ArrayBuffer(26)); h.setUint16(0, 20, true); h.setUint16(2, 0x800, true); h.setUint16(4, how, true); h.setUint32(6, when && when.getFullYear() >= 1980 && when.getFullYear() < 2108 ? ((when.getFullYear() - 1980) << 25 | (when.getMonth() + 1) << 21 | when.getDate() << 16 | when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1) >>> 0 : 0x5C210000, true); h.setUint32(10, sum, true); h.setUint32(14, len, true); h.setUint32(18, full ?? len, true); h.setUint16(22, n.length, true);
      const hb = new Uint8Array(h.buffer), o = new Uint8Array(4); new DataView(o.buffer).setUint32(0, at, true);
      parts.push(enc('PK\x03\x04'), hb, n, bytes); dir.push(enc('PK\x01\x02'), new Uint8Array([20, 0]), hb, new Uint8Array(10), o, n); at += 30 + n.length + len;
    }
    const size = dir.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(18)); e.setUint16(4, files.length, true); e.setUint16(6, files.length, true); e.setUint32(8, size, true); e.setUint32(12, at, true);
    return new Blob([...parts, ...dir, enc('PK\x05\x06'), new Uint8Array(e.buffer)], { type: 'application/zip' });
  }
  function pdf(pages) { // [{ jpg, w, h, pw, ph, links: [{ x, y, w, h, url }], words: [{ s, x, y, size, w }] }] w/h in pixels, pw/ph in points, link boxes and words in points from the top left. words: the text in the picture, laid over it unseen so it can be searched and copied. flat: from squeeze(), in place of jpg
    const out = [], off = []; let at = 0, id = 0; const put = x => { const b = typeof x === 'string' ? enc(x) : x; out.push(b); at += b.length; }, obj = (n, ...x) => { off[n] = at; put(n + ' 0 obj\n'); x.forEach(put); put('\nendobj\n'); }, r = n => +n.toFixed(2);
    put('%PDF-1.4\n%\u00e2\u00e3\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); id = 3; const kids = [], abc = new Map(), fonts = pages.some(p => p.words?.length) ? id++ : 0, two = n => n.toString(16).padStart(2, '0');
    const under = p => ' BT 3 Tr' + p.words.filter(t => t.s && t.w > 0).map(({ s, x, y, size, w }) => { const l = [...s]; let o = ` 1 0 0 1 ${r(x)} ${r(p.ph - y)} Tm ${r(200 * w / l.length / size)} Tz`, f = -1; for (const ch of l) { if (!abc.has(ch)) abc.set(ch, abc.size); const n = abc.get(ch); if (n >> 8 !== f) { o += `${f < 0 ? '' : '> Tj'} /T${f = n >> 8} ${r(size)} Tf <`; } o += two(n & 255); } return o + '> Tj'; }).join('') + ' ET';
    for (const p of pages) {
      const pg = id++, im = id++, ct = id++, s = `q ${r(p.pw)} 0 0 ${r(p.ph)} 0 0 cm /I Do Q` + (p.words?.length ? under(p) : ''); kids.push(pg + ' 0 R');
      const an = (p.links || []).map(l => `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${r(l.x)} ${r(p.ph - l.y - l.h)} ${r(l.x + l.w)} ${r(p.ph - l.y)}]/A<</S/URI/URI(${l.url.replace(/[()\\]/g, '\\$&')})>>>>`).join('');
      obj(pg, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${r(p.pw)} ${r(p.ph)}]/Resources<</XObject<</I ${im} 0 R>>${fonts ? `/Font ${fonts} 0 R` : ''}>>/Contents ${ct} 0 R/Annots[${an}]>>`);
      const px = p.flat || p.jpg; obj(im, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace${p.flat ? `[/Indexed/DeviceRGB 255<${PAL}>]` : '/DeviceRGB'}/BitsPerComponent 8/Filter/${p.flat ? 'FlateDecode' : 'DCTDecode'}/Length ${px.length}>>stream\n`, px, '\nendstream'); obj(ct, `<</Length ${s.length}>>stream\n${s}\nendstream`);
    }
    if (fonts) { // letters with no shape of their own, only a width and the character they stand for
      const all = [...abc.keys()], g = id++, own = [], hex = ch => Array.from({ length: ch.length }, (_, i) => ch.charCodeAt(i).toString(16).padStart(4, '0')).join(''); obj(g, '<</Length 8>>stream\n500 0 d0\nendstream');
      for (let i = 0; i < all.length; i += 256) { const l = all.slice(i, i + 256), f = id++, u = id++; let m = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def 1 begincodespacerange <00> <ff> endcodespacerange'; for (let k = 0; k < l.length; k += 100) { const b = l.slice(k, k + 100); m += `\n${b.length} beginbfchar\n${b.map((ch, j) => `<${two(k + j)}> <${hex(ch)}>`).join('\n')}\nendbfchar`; } m += '\nendcmap end end'; own.push(`/T${i >> 8} ${f} 0 R`);
        obj(f, `<</Type/Font/Subtype/Type3/FontBBox[0 0 500 1000]/FontMatrix[.001 0 0 .001 0 0]/Resources<<>>/CharProcs<</g ${g} 0 R>>/Encoding<</Type/Encoding/Differences[0${'/g'.repeat(l.length)}]>>/FirstChar 0/LastChar ${l.length - 1}/Widths[${'500 '.repeat(l.length)}]/ToUnicode ${u} 0 R>>`); obj(u, `<</Length ${m.length}>>stream\n${m}\nendstream`); }
      obj(fonts, `<<${own.join('')}>>`);
    }
    obj(2, `<</Type/Pages/Kids[${kids.join(' ')}]/Count ${kids.length}>>`); const x = at; put(`xref\n0 ${id}\n0000000000 65535 f \n`); for (let i = 1; i < id; i++) put(String(off[i]).padStart(10, '0') + ' 00000 n \n'); put(`trailer<</Size ${id}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(out, { type: 'application/pdf' });
  }
  // 256 fixed colours: 6 steps each of red, green and blue, then 40 greys. For pages of text this is sharper than a JPG and a fraction of its size.
  const PAL = [...Array.from({ length: 216 }, (_, i) => [(i / 36 | 0) * 51, (i / 6 | 0) % 6 * 51, i % 6 * 51]), ...Array.from({ length: 40 }, (_, i) => Array(3).fill(Math.round(i * 255 / 39)))].flat().map(n => n.toString(16).padStart(2, '0')).join('');
  async function squeeze(cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, o = new Uint8Array(d.length / 4); for (let i = 0, k = 0; i < o.length; i++, k += 4) { const r = d[k], g = d[k + 1], b = d[k + 2]; o[i] = Math.abs(r - g) < 9 && Math.abs(g - b) < 9 && Math.abs(r - b) < 9 ? 216 + Math.round((r + g + b) / 3 * 39 / 255) : Math.round(r / 51) * 36 + Math.round(g / 51) * 6 + Math.round(b / 51); } return new Uint8Array(await new Response(new Blob([o]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); }
  const at = typeof document === 'undefined' ? '' : document.currentScript.src.replace(/[^/]*$/, ''); let heif;
  async function heic(file) { // iPhone photos, for browsers that cannot open them on their own
    const b = new Uint8Array(await file.arrayBuffer()); if (String.fromCharCode(...b.subarray(4, 8)) !== 'ftyp') throw Error('not HEIC');
    const lib = await (heif ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = at + 'media/libheif-bundle.js'; s.onload = () => ok(typeof libheif === 'function' ? libheif() : libheif); s.onerror = () => { heif = null; no(Error('offline')); }; document.head.append(s); }));
    const all = new lib.HeifDecoder().decode(b), im = all.find(i => i.is_primary?.()) || all[0], w = im.get_width(), h = im.get_height(), cv = canvas(w, h), c = cv.getContext('2d'), d = c.createImageData(w, h);
    await new Promise((ok, no) => im.display(d, r => r ? ok() : no(Error('damaged')))); c.putImageData(d, 0, 0); all.forEach(i => i.free?.()); return new Blob([await bytes(cv, 'image/jpeg', .97)], { type: 'image/jpeg' });
  }
  async function picture(file) { const im = new Image(); im.src = URL.createObjectURL(file); try { await im.decode(); } catch { URL.revokeObjectURL(im.src); try { im.src = URL.createObjectURL(await heic(file)); await im.decode(); } catch { throw Error('This picture could not be opened. Try a JPG or PNG.'); } } return im; } // <img> also turns phone photos the right way up
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
  const bytes = (cv, type = 'image/jpeg', q = .92) => new Promise((ok, no) => cv.toBlob(async b => b ? ok(new Uint8Array(await b.arrayBuffer())) : no(Error('This device ran out of memory. Try a smaller size.')), type, q));
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); window.lastSaved = { blob, name }; }
  function take(input, on, ok = x => x.type.startsWith('image/') || /\.(heic|heif)$/i.test(x.name)) { // file button, drag and drop, and paste
    const go = l => { const f = [...l].filter(ok); if (f.length) on(f); }; input.addEventListener('change', () => { go(input.files); input.value = ''; });
    addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drag'); });
    addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drag'); go(e.dataTransfer.files); }); addEventListener('paste', e => go(e.clipboardData.files));
  }
  function pick(box, on) { box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of box.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); on(b.value); }); }
  return { zip, pdf, squeeze, picture, canvas, bytes, save, take, pick, crc, roll, sum };
})();
if (typeof module !== 'undefined') module.exports = Files;
