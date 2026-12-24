const Shuffle = (() => {
  const LET = 'ABCDEFGH', HI = 'कखगघङचछज', MOST = 8;
  const mark = /^\s*(?:\(([A-Ha-h1-8कखगघङचछज])\)|([A-Ha-h1-8कखगघङचछज])[).])\s+/, num = /^\s*(?:Q(?:uestion)?\.?\s*|प्रश्न\s*|प्र\.?\s*)?(\d{1,3})\s*[).:]\s+/i, ans = /^\s*(?:ans(?:wer)?|correct(?: answer)?|key|उत्तर|सही उत्तर)\s*[:.\-–]\s*\(?\s*([A-Ha-h1-8कखगघङचछज])\s*[).]?\s*$/i;
  const slot = ch => /[1-8]/.test(ch) ? ch - 1 : HI.includes(ch) ? HI.indexOf(ch) : LET.indexOf(ch.toUpperCase());
  // Text to questions. A blank line ends a question. Without one, a line that starts with the next number does. Returns { list, errors: [{ line, say }] }
  function parse(text) {
    const list = [], errors = [], err = (line, say) => errors.push({ line, say }); let q = null;
    const end = () => {
      if (!q) return; const { line, picks } = q, from = picks.findIndex(p => /[A-Ha-h\u0900-\u097f]/.test(p.tag)); if (from > 0 && picks.slice(0, from).every(p => !p.tag && !p.ok)) q.t += '\n' + picks.splice(0, from).map(p => p.t).join('\n'); // lines before the first lettered choice are more of the question
      if (q.lost) return void (q = null); if (q.key !== null) { if (q.key >= picks.length) err(q.keyLine, 'The answer names a choice that is not there.'); else picks[q.key].ok = true; }
      const right = picks.filter(p => p.ok).length; if (!picks.length) err(line, 'This question has no choices under it.'); else if (picks.length < 2) err(line, 'This question has only one choice.'); else if (picks.length > MOST) err(line, `This question has ${picks.length} choices. ${MOST} is the most.`); else if (!right && !(q.key !== null)) err(line, 'No right answer is marked. Put * before the right choice.'); else if (right > 1) err(line, `${right} choices are marked right. Mark only one.`);
      const seen = new Map(); for (const p of picks) { const k = p.t.toLowerCase().replace(/\s+/g, ' '); if (seen.has(k)) err(p.line, `This choice is the same as line ${seen.get(k)}.`); else seen.set(k, p.line); }
      list.push({ q: q.t, line, picks: picks.map(p => p.t), right: picks.findIndex(p => p.ok) }); q = null;
    };
    text.replace(/^\ufeff/, '').split(/\r\n|\r|\n/).forEach((raw, i) => {
      const line = i + 1; if (!raw.trim()) return end(); const a = raw.match(ans); if (a) { if (!q || !q.picks.length) return err(line, 'This answer has no question above it.'); if (q.key !== null) return err(line, 'This question already has an answer line.'); q.key = slot(a[1]); q.keyLine = line; return; }
      let t = raw.trim(), ok = false; const head = t.match(num), numbered = q && q.picks.some(p => /[1-8]/.test(p.tag)); if (q && q.picks.length && head && !numbered) end(); // the next question, with no blank line before it
      if (!q) { const n = t.match(num); if (/^[*✓✔]/.test(t) || (!n && mark.test(t) && !/^\s*\(?[1-8]/.test(t))) { err(line, 'This choice has no question above it.'); q = { t: '', line, picks: [], key: null, lost: true }; } else { q = { t: t.replace(num, ''), line, picks: [], key: null }; return; } }
      if (/^[*✓✔]\s*/.test(t)) { ok = true; t = t.replace(/^[*✓✔]\s*/, ''); } let m = t.match(mark), tag = m ? m[1] || m[2] : ''; if (m) t = t.slice(m[0].length); else if (/^[-•]\s+/.test(t)) { t = t.replace(/^[-•]\s+/, ''); tag = '-'; } if (/^[*✓✔]\s*/.test(t)) { ok = true; t = t.replace(/^[*✓✔]\s*/, ''); } if (/\s[*✓✔]$/.test(t)) { ok = true; t = t.replace(/\s*[*✓✔]$/, ''); }
      if (!t) return err(line, 'This choice is empty.'); q.picks.push({ t, ok, line, tag });
    }); end();
    return { list: list.filter(x => x.q), errors: errors.sort((a, b) => a.line - b.line) };
  }
  const LAST = /^(all|none|both|any|neither)( of)?( the| these)?( above| options| choices| two| these| them)*[.!]?$|^(उपरोक्त|उपर्युक्त|ऊपर के|इनमें से|ये|यह)?\s*(में से)?\s*(सभी|कोई नहीं|कोई भी नहीं|दोनों)[।.]?$/i;
  const NAMES = /(^|[\s(])\(?[A-Ha-hकखगघ]\)?\s*(and|&|or|और|व|तथा|या)\s*\(?[A-Ha-hकखगघ]\)?([\s).,]|$)/; // "Both A and B" would point at the wrong choices after a shuffle
  const points = q => q.picks.some(p => NAMES.test(p));
  function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // sets: [{ name, items: [{ from, order }], key }]. from: place in your list. order: which of your choices comes first, second… The same seed always gives the same papers.
  function make(list, { sets = 4, questions = true, choices = true, last = true, seed = 1 }) {
    const r = rng(seed), out = [], used = new Set(); let twins = 0;
    for (let s = 0; s < sets; s++) { let items, sig, n = 0; do { const at = list.map((_, i) => i); items = (questions ? mix(at, r) : at).map(from => { const q = list[from], all = q.picks.map((_, i) => i); if (!choices || points(q)) return { from, order: all }; const stay = last ? all.filter(i => LAST.test(q.picks[i].trim())) : []; return { from, order: [...mix(all.filter(i => !stay.includes(i)), r), ...stay] }; }); sig = JSON.stringify(items); } while (used.has(sig) && ++n < 60); if (used.has(sig)) twins++; used.add(sig); out.push({ name: LET[s], items, key: items.map(i => LET[i.order.indexOf(list[i.from].right)]) }); }
    return { sets: out, twins };
  }
  return { parse, make, points, LAST, LET };
})();
if (typeof module !== 'undefined') module.exports = Shuffle;
