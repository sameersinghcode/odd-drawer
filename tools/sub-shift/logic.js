// Moves the times in an SRT or VTT file and leaves everything else in it as it was. Times are in milliseconds.
const Shift = (() => {
  const T = '(?:(\\d{1,3}):)?(\\d{1,2}):(\\d{2})[,.](\\d{1,3})', LINE = new RegExp(`^(\\s*)${T}(\\s*-->\\s*)${T}(.*)$`), IN = new RegExp(`<${T}>`, 'g'), two = n => String(n).padStart(2, '0');
  const ms = (h, m, s, f) => (+(h || 0) * 3600 + +m * 60 + +s) * 1000 + +f.padEnd(3, '0'), stamp = (t, dot = ',', hours = true) => { t = Math.round(t); const h = Math.floor(t / 36e5); return `${hours || h ? two(h) + ':' : ''}${two(Math.floor(t / 6e4) % 60)}:${two(Math.floor(t / 1000) % 60)}${dot}${String(t % 1000).padStart(3, '0')}`; };
  // Bytes to text and back without losing a letter. An old file that is not UTF-8 is kept byte for byte.
  function open(u) { const d = (e, b) => new TextDecoder(e).decode(b); if (u[0] === 255 && u[1] === 254) return { text: d('utf-16le', u), bom: true }; if (u[0] === 254 && u[1] === 255) return { text: d('utf-16be', u), bom: true }; try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(u), bom: u[0] === 0xEF && u[1] === 0xBB }; } catch { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return { text: s, old: true }; } }
  const bytes = (text, o) => o.old ? Uint8Array.from(text, c => c.charCodeAt(0)) : new TextEncoder().encode((o.bom ? '\ufeff' : '') + text);
  function read(text) {
    const lines = text.split(/(?<=\n)|(?<=\r)(?!\n)/), body = lines.map(l => l.replace(/[\r\n]+$/, '')), vtt = /^\ufeff?WEBVTT/.test(text), cues = [], head = body.findIndex(l => l.trim());
    if (/^\s*\[Script Info\]/im.test(text.slice(0, 2000))) throw Error('This is an ASS or SSA file. Only SRT and VTT files can be fixed here.');
    body.forEach((l, i) => { const m = LINE.exec(l); if (!m) return; const up = i > 0 && body[i - 1].trim() && (vtt ? i - 1 !== head : /^\s*\ufeff?\d+\s*$/.test(body[i - 1])), last = cues.at(-1); if (last) last.to = Math.min(last.to, up ? i - 1 : i); let to = i + 1; while (to < body.length && body[to].trim()) to++; cues.push({ at: i, id: up ? i - 1 : -1, from: up ? i - 1 : i, to, a: ms(m[2], m[3], m[4], m[5]), b: ms(m[7], m[8], m[9], m[10]), m }); });
    if (!cues.length) throw Error('No subtitle times were found in this file. Choose an SRT or VTT file.'); if (cues.length > 2e4) throw Error('This file has over 20,000 lines, too many to work on here.');
    for (const c of cues) c.text = body.slice(c.at + 1, c.to).join(' ').replace(/<[^>]*>|\{\\[^}]*\}/g, '').replace(/&(amp|lt|gt|nbsp);/g, (_, n) => ({ amp: '&', lt: '<', gt: '>', nbsp: ' ' })[n]).replace(/\s+/g, ' ').trim(); return { lines, body, cues, vtt };
  }
  // Every time t becomes t * k + by. A line pushed wholly before the start of the video is left out and the rest are numbered again.
  function move(doc, { k = 1, by = 0 }) {
    const f = t => Math.max(0, Math.round(t * k + by)), out = [...doc.lines], cues = [], end = i => doc.lines[i].slice(doc.body[i].length); let gone = 0, n = 0; const drop = doc.cues.some(c => c.b * k + by <= 0);
    for (const c of doc.cues) {
      if (c.b * k + by <= 0) { gone++; for (let i = c.from; i < c.to; i++) out[i] = ''; if (c.to < out.length && !doc.body[c.to].trim()) out[c.to] = ''; continue; }
      const m = c.m, t = (v, h, s) => stamp(v, s, h !== undefined), dot = doc.vtt || !/\d,\d/.test(doc.body[c.at]) ? '.' : ',', a = f(c.a), b = f(c.b); n++; cues.push({ ...c, a, b }); out[c.at] = m[1] + t(a, m[2], dot) + m[6] + t(b, m[7], dot) + m[11] + end(c.at); if (drop && !doc.vtt && c.id >= 0) out[c.id] = n + end(c.id);
      if (doc.vtt) for (let i = c.at + 1; i < c.to; i++) out[i] = out[i].replace(IN, (_, h, x, s, z) => `<${stamp(f(ms(h, x, s, z)), '.', h !== undefined)}>`);
    }
    return { text: out.join(''), cues, gone };
  }
  function match(a, a2, b, b2) { // two lines and where each is really heard
    if (!(a2 >= 0 && b2 >= 0)) throw Error('Type both times like 1:23.5, or play your video and press the button.'); if (a === b) throw Error('Choose two different lines, one near the start and one near the end.'); const k = (b2 - a2) / (b - a); if (!(k > 0)) throw Error('The later line must also be heard later. Check the two times.'); if (k < .5 || k > 2) throw Error('Those two times would change the speed by more than double. Check them again.'); return { k, by: a2 - a * k };
  }
  function clock(s) { const m = /^\s*(?:(?:(\d+):)?(\d+):)?(\d+(?:[.,]\d+)?)\s*$/.exec(s); return m ? Math.round((+(m[1] || 0) * 3600 + +(m[2] || 0) * 60 + +m[3].replace(',', '.')) * 1000) : NaN; }
  const show = t => { t = Math.round(t / 100); const h = Math.floor(t / 36000), m = Math.floor(t / 600) % 60; return `${h ? h + ':' + two(m) : m}:${two(Math.floor(t / 10) % 60)}.${t % 10}`; };
  return { open, bytes, read, move, match, clock, show, stamp };
})();
if (typeof module !== 'undefined') module.exports = Shift;
