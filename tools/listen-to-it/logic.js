// Cuts text into sentences to read aloud, and picks a voice for each. No page and no speech in here.
const Aloud = (() => {
  const SHORT = /(?:^|[\s(“"'])(?:mr|mrs|ms|dr|prof|sr|jr|st|smt|shri|no|nos|vs|rs|fig|vol|pp?|approx|inc|ltd|co|dept|est|e\.g|i\.e|a\.m|p\.m|[a-z]|डॉ|श्री|रु)\.$/iu, END = /[.!?…]+["'”’)\]]*(?=\s|$)|[।॥。！？]+["'”’)\]]*/gu, MAX = 180;
  function lines(text) { // lines broken by the width of a page are joined again, real line ends are kept
    const out = []; for (const block of text.replace(/\r\n?/g, '\n').replace(/[\u00ad\u200b\ufeff]/g, '').split(/\n[ \t]*\n/)) {
      const l = block.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean), wide = l.reduce((m, s) => Math.max(m, s.length), 0); let now = ''; l.forEach((s, i) => { const prev = l[i - 1] || ''; if (!i) now = s; else if (/\p{L}-$/u.test(prev) && /^\p{Ll}/u.test(s)) now = now.slice(0, -1) + s; else if (wide >= 40 && prev.length > wide * .7 && !/^([•*▪◦–-]|\(?\d{1,3}[.)])\s/.test(s) || /^\p{Ll}/u.test(s)) now += ' ' + s; else { out.push(now); now = s; } }); if (now) out.push(now); out.push(''); } while (out.at(-1) === '') out.pop(); return out;
  }
  function sentences(text) { // [{ t, p }]: p counts paragraphs
    const out = [], caps = /[.!?…]["'”’)\]]*\s+\p{Lu}/u.test(text); /* text typed all in small letters is cut at every full stop */ let p = 0; for (const l of lines(text)) { p++; if (!l) continue; let from = 0; for (const m of l.matchAll(END)) { const e = m.index + m[0].length, s = l.slice(from, e), next = l.slice(e).trimStart(); if (next && (caps && /^\p{Ll}/u.test(next) || m[0] === '.' && (SHORT.test(s) || /^\s*\(?\d{1,3}\.$/.test(s)))) continue; if (s.trim()) out.push({ t: s.trim(), p }); from = e; } if (l.slice(from).trim()) out.push({ t: l.slice(from).trim(), p }); } return out.filter(s => /[\p{L}\p{N}]/u.test(s.t));
  }
  function bits(t, max = MAX) { // a long sentence in pieces a voice will not choke on: at a comma if there is one, else between words
    const out = []; let s = t; while (s.length > max) { const h = s.slice(0, max + 1); let c = -1; for (const m of h.matchAll(/[,;:–—)،](?=\s)/g)) c = m.index + 1; if (c < max * .4) c = h.lastIndexOf(' '); if (c < 1) { c = max; while (c > 1 && /[\p{M}\u200c\u200d\udc00-\udfff]/u.test(s[c])) c--; } out.push(s.slice(0, c).trim()); s = s.slice(c).trim(); } if (s) out.push(s); return out;
  }
  const SCRIPT = [['hi', /[\u0900-\u097f]/g], ['bn', /[\u0980-\u09ff]/g], ['pa', /[\u0a00-\u0a7f]/g], ['gu', /[\u0a80-\u0aff]/g], ['ta', /[\u0b80-\u0bff]/g], ['te', /[\u0c00-\u0c7f]/g], ['kn', /[\u0c80-\u0cff]/g], ['ml', /[\u0d00-\u0d7f]/g], ['ar', /[\u0600-\u06ff]/g], ['he', /[\u0590-\u05ff]/g], ['ru', /[\u0400-\u04ff]/g], ['el', /[\u0370-\u03ff]/g], ['th', /[\u0e00-\u0e7f]/g], ['ko', /[\uac00-\ud7af]/g], ['ja', /[\u3040-\u30ff]/g], ['zh', /[\u4e00-\u9fff]/g]], SAME = { hi: ['hi', 'mr', 'ne'], ar: ['ar', 'ur', 'fa'], ru: ['ru', 'uk', 'bg', 'sr'], zh: ['zh', 'ja', 'yue'], he: ['he', 'iw'] };
  const NAME = { hi: 'Hindi', bn: 'Bengali', pa: 'Punjabi', gu: 'Gujarati', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', ar: 'Arabic or Urdu', he: 'Hebrew', ru: 'Russian', el: 'Greek', th: 'Thai', ko: 'Korean', ja: 'Japanese', zh: 'Chinese' };
  function script(t) { let best = '', n = (t.match(/[a-z\u00c0-\u024f]/gi) || []).length; for (const [k, re] of SCRIPT) { const c = (t.match(re) || []).length; if (c > n) { n = c; best = k; } } return best; } // '' for Latin letters
  const lang = v => (v.lang || '').replace('_', '-').toLowerCase().split('-')[0], reads = (v, s) => s ? (SAME[s] || [s]).includes(lang(v)) : !SCRIPT.some(([k]) => (SAME[k] || [k]).includes(lang(v)));
  const ODD = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
  // The device's own voices. Online ones send the words away to be spoken, so they are left out.
  const own = list => { const had = new Set(); return list.filter(v => v.localService !== false && !had.has(v.voiceURI) && had.add(v.voiceURI)); };
  function best(list, s, home = 'en') { // the voice for a script, the phone's own language first
    const l = list.filter(v => reads(v, s)), h = home.toLowerCase(), k = h.split('-')[0], score = v => (s ? (lang(v) === s ? 8 : 0) : (lang(v) === k ? 8 : lang(v) === 'en' ? 4 : 0)) + ((v.lang || '').replace('_', '-').toLowerCase() === h ? 2 : 0) + (v.default ? 1 : 0) - (ODD.test(v.name) ? 3 : 0); return l.sort((a, b) => score(b) - score(a))[0] || null;
  }
  const mins = (n, rate) => { const m = n / 14.5 / 60 / rate; return m < 1 ? 'under a minute' : m < 90 ? `about ${Math.round(m)} minute${Math.round(m) === 1 ? '' : 's'}` : `about ${(m / 60).toFixed(1)} hours`; };
  return { sentences, bits, script, own, best, reads, mins, NAME, lang };
})();
if (typeof module !== 'undefined') module.exports = Aloud;
