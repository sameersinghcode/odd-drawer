// Finding words on a page and working out the exact patch each one covers. Points run from the top left of the page.
const Black = (() => {
  // item: { s, o: [x, y] start of the baseline, u: [x, y] writing direction, v: [x, y] up, w, h, em, font, rtl, rect }
  function join(items) { // the page as one string, and which letter of which item each character is
    let text = '', last = null; const map = []; const put = (c, i, k) => { text += c; for (let n = 0; n < c.length; n++) map.push(i === undefined ? null : [i, k]); };
    items.forEach((it, i) => {
      if (!it.s) { if (it.eol) { put('\n'); last = null; } return; }
      if (last) { const dx = it.o[0] - last.o[0] - last.u[0] * last.w, dy = it.o[1] - last.o[1] - last.u[1] * last.w, gap = dx * last.u[0] + dy * last.u[1], off = Math.abs(dx * last.v[0] + dy * last.v[1]); put(off > last.h * .6 || gap < -last.h ? '\n' : gap > last.h * 1.5 ? '\t' : gap > last.h * .15 ? ' ' : ''); }
      for (let k = 0; k < it.s.length; k++) put(it.s[k], i, k); last = it; if (it.eol) { put('\n'); last = null; }
    }); const drop = []; for (const m of text.matchAll(/(?<!\S)(?:\S ){5,}\S(?!\S)/g)) for (let i = m.index + 1; i < m.index + m[0].length; i += 2) drop.push(i); // s p a c e d  o u t type reads as one word
    if (drop.length) { const no = new Set(drop); return { text: [...Array(text.length).keys()].filter(i => !no.has(i)).map(i => text[i]).join(''), map: map.filter((_, i) => !no.has(i)) }; } return { text, map };
  }
  const D = '[\\d०-९]', GAP = '[ \\u00a0().\\-–/]{0,2}', RUN = new RegExp(`(?<![\\d०-९])[+(]{0,2}${D}(?:${GAP}${D}){7,24}(?![\\d०-९])`, 'gu'), CODE = /(?<![\p{L}\p{N}])(?=[A-Z0-9/-]*\d[A-Z0-9/-]*\d[A-Z0-9/-]*\d[A-Z0-9/-]*\d)(?=[A-Z0-9/-]*[A-Z])[A-Z0-9][A-Z0-9/-]{6,30}[A-Z0-9](?![\p{L}\p{N}])/gu, MAIL = /[^\s<>,;:"()[\]]+@[^\s<>,;:"()[\]@]+\.[\p{L}\p{M}]{2,}/gu;
  const day = t => /^(\d{1,2}[-./ ]\d{1,2}[-./ ]\d{4}|\d{4}[-./ ]\d{1,2}[-./ ]\d{1,2}|(19|20)\d\d ?[-–/ ] ?(19|20)\d\d)$/.test(t), count = t => t.replace(/[^\d०-९]/g, '').length;
  const isPhone = t => { const n = count(t); return !day(t) && (/^\(?\+/.test(t) ? n <= 15 : (n >= 10 && n <= 13) || /^\d{4}[ -]\d{4}$/.test(t)); };
  function typed(word) { // what someone typed, as a pattern: any capitals, any spacing, and numbers however they are grouped
    const w = word.normalize('NFKC').trim().replace(/([\d०-९])[\s().\-–]+(?=[\d०-९])/g, '$1'); if (!w) return null; if (/[\u0900-\u0dff]/.test(w)) { const b = w.match(/[\p{L}\p{N}]/gu); return b && new RegExp(b.join('[^\\p{L}\\p{N}]{0,5}') + '[\\p{M}\\0]*', 'giu'); } /* Indian scripts: vowel signs are often lost or out of order inside a PDF, so go by the main letters and cover a little more */ let p = ''; const c = [...w]; c.forEach((x, i) => { if (/\s/.test(x)) { if (!/\s/.test(c[i - 1])) p += '\\s*'; } else p += x.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&') + (/[\d०-९]/.test(x) && /[\d०-९]/.test(c[i + 1] || '') ? '[\\s().\\-–]{0,3}' : ''); }); return new RegExp(p, 'giu');
  }
  function find(text, what, word) { // [{ from, to, text }]
    const re = what === 'word' ? typed(word) : what === 'mail' ? MAIL : RUN, out = []; if (!re) return out; const add = m => out.push({ from: m.index, to: m.index + m[0].length, text: m[0] });
    for (const m of text.matchAll(re)) if (what === 'word' || what === 'mail' || (what === 'phone' ? isPhone(m[0]) : count(m[0]) >= 9 && !day(m[0]))) add(m); if (what === 'long') for (const m of text.matchAll(CODE)) if (!out.some(o => o.from < m.index + m[0].length && o.to > m.index)) add(m); return out;
  }
  // The patch over letters a to b of one item. wide: letter -> width in thousandths of the type size. An unknown letter means the whole item is covered.
  function patch(it, a, b, wide) {
    if (it.rect) return { ...it.rect }; const n = it.s.length, all = it.w; let s = 0, e = all;
    if (!(a <= 0 && b >= n) && !it.rtl && wide && all > 0) { const w = [...Array(n)].map((_, i) => { const v = wide.get(it.s[i]); return v === undefined ? (/\s/.test(it.s[i]) ? 0 : NaN) : v / 1000 * it.em; }), sum = w.reduce((x, y) => x + y, 0), left = all - sum, gaps = [...it.s].filter(c => /\s/.test(c)).length;
      if (!Number.isNaN(sum) && [...it.s].length === n) { const at = (k, even) => { let x = 0; for (let i = 0; i < k; i++) x += w[i] + (even || !gaps ? left / n : /\s/.test(it.s[i]) ? left / gaps : 0); return x; }; s = Math.min(at(a, true), at(a, false)); e = Math.max(at(b, true), at(b, false)); } } // spare width may sit between words or between letters: cover both
    const pad = it.h * .1; s -= pad; e += pad; const xs = [], ys = []; for (const l of [s, e]) for (const k of [-.32 * it.h, 1.02 * it.h]) { xs.push(it.o[0] + it.u[0] * l + it.v[0] * k); ys.push(it.o[1] + it.u[1] * l + it.v[1] * k); }
    const x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  function ranges(hit, map) { const by = new Map(); for (let i = hit.from; i < hit.to; i++) if (map[i]) { const [n, k] = map[i], r = by.get(n); if (r) r[1] = k + 1; else by.set(n, [k, k + 1]); } return [...by].map(([n, [a, b]]) => [n, a, b]); }
  function weld(list) { // pieces of one number that sit side by side become one box, so its shape and spacing do not show
    const out = []; for (const b of list) { const l = out.at(-1), near = (a, s) => l && Math.abs(l[a] - b[a]) < Math.min(l[s], b[s]) * .3 && Math.abs(l[s] - b[s]) < Math.min(l[s], b[s]) * .4, gap = (a, s, k) => Math.max(l[a], b[a]) - Math.min(l[a] + l[s], b[a] + b[s]) < 1.6 * Math.min(l[k], b[k]); if ((near('y', 'h') && gap('x', 'w', 'h')) || (near('x', 'w') && l.h > l.w && gap('y', 'h', 'w'))) { const x = Math.min(l.x, b.x), y = Math.min(l.y, b.y); l.w = Math.max(l.x + l.w, b.x + b.w) - x; l.h = Math.max(l.y + l.h, b.y + b.h) - y; l.x = x; l.y = y; } else out.push({ ...b }); } return out;
  }
  const same = (a, b) => a.p === b.p && ['x', 'y', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) < 1);
  function traces(bytes, words) { // any of the words left in the file, as plain letters, two-byte letters or hex
    const s = new TextDecoder('latin1').decode(bytes), hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join(''), low = s.toLowerCase(); return words.filter(w => w.length > 4 && (() => { const u = new TextEncoder().encode(w), two = new Uint8Array(w.length * 2); for (let i = 0; i < w.length; i++) { two[i * 2] = w.charCodeAt(i) >> 8; two[i * 2 + 1] = w.charCodeAt(i) & 255; } const d = b => new TextDecoder('latin1').decode(b).toLowerCase(); return low.includes(d(u)) || low.includes(d(two)) || low.includes(hex(u)) || low.includes(hex(two)); })());
  }
  return { join, find, patch, weld, ranges, same, traces, typed };
})();
if (typeof module !== 'undefined') module.exports = Black;
