const Paste = (() => {
  const LIST = /^(?:•|\(?\d{1,3}[.)]|\(?[a-zA-Z][.)])\s/, PIC = /(?:\p{RI}{2}|[#*0-9]\uFE0F?\u20E3|(?![©®™])\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?)*) ?/gu;
  function tidy(text, o = {}) { // o: join, marks, plain, emoji. Returns the clean text and what was fixed
    const n = { lines: 0, marks: 0, hidden: 0, plain: 0, emoji: 0 }, sub = (s, re, w, k) => s.replace(re, (...a) => { n[k]++; return typeof w === 'function' ? w(...a) : w; });
    let s = text.replace(/\r\n?|\u2028/g, '\n').replace(/\u2029/g, '\n\n'); s = sub(s, /[\u200B\u2060\uFEFF\u00AD]/g, '', 'hidden'); if (!/[\u0590-\u08FF]/.test(s)) s = sub(s, /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '', 'hidden'); s = sub(s, /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ', 'hidden'); // the joiners that Hindi and emojis need (200C, 200D) stay
    if (o.emoji) s = sub(s, PIC, '', 'emoji');
    const inline = t => { const held = [], M = (re, w) => (t = sub(t, re, w, 'marks')); // code inside `ticks` is not touched
      M(/`([^`\n]+)`/g, (_, a) => `\uE000${held.push(a) - 1}\uE001`); M(/!\[([^\]]*)\]\([^)\s]*\)/g, (_, a) => a); M(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => a === u ? u : `${a} (${u})`); M(/\*\*\*(\S(?:.*?\S)?)\*\*\*/g, (_, a) => a); M(/\*\*(\S(?:.*?\S)?)\*\*/g, (_, a) => a); M(/~~(\S(?:.*?\S)?)~~/g, (_, a) => a);
      M(/(^|[^\w*])\*(\S(?:[^*]*?[^\s*])?)\*(?![\w*])/g, (_, b, a) => b + a); M(/(^|[^\w_])(__?)([^\s_](?:[^_]*?[^\s_])?)\2(?![\w_])/g, (_, b, u, a) => u === '__' && /^\w+$/.test(a) && a === a.toLowerCase() ? b + u + a + u : b + a); t = t.replace(/\\([*_#`~[\]])/g, '$1'); return t.replace(/\uE000(\d+)\uE001/g, (_, i) => held[i]); };
    const L = []; let code = false; for (const raw of s.split('\n')) {
      if (o.marks && /^\s*(?:```|~~~)/.test(raw)) { code = !code; n.marks++; continue; } if (code) { L.push({ t: raw.trimEnd(), keep: true }); continue; }
      let t = raw.trim(), keep = false, head = false; const pad = raw.match(/^\s*/)[0].replace(/\t/g, '  ');
      if (o.marks) { if (/^([-*_])(?:\s*\1){2,}$/.test(t)) { n.marks++; t = ''; } if (/^\|.*\|$/.test(t)) { n.marks++; if (/^\|[\s:|-]+\|$/.test(t)) continue; t = t.slice(1, -1).split('|').map(c => inline(c.trim())).join('\t'); keep = true; } else { t = sub(t, /^(?:>\s?)+/, '', 'marks'); const h = t; t = sub(t, /^#{1,6}\s+/, '', 'marks'); head = h !== t; t = sub(t, /^[-*+]\s+/, '• ', 'marks'); t = inline(t); } } else t = t.replace(/^[-*+]\s+(?=\S)/, m => m[0] + ' ');
      if (t.includes('\t')) keep = true; else t = t.replace(/ {2,}/g, ' '); const list = LIST.test(t) || /^[-*+] /.test(t); L.push({ t: list && !keep && pad.length > 1 ? pad.slice(0, 8) + t : t, keep, head, list }); }
    const out = []; for (let i = 0; i < L.length;) { if (!L[i].t) { if (out.length && out.at(-1) !== '') out.push(''); i++; continue; } let e = i; while (e < L.length && L[e].t) e++;
      const wide = Math.max(...L.slice(i, e).filter(l => !l.keep).map(l => l.t.length)); let last = 0; // a line that nearly fills the width was cut by the page, not by the writer
      for (let k = i; k < e; k++) { const p = L[k - 1], q = L[k]; if (o.join && k > i && !p.keep && !q.keep && !p.head && !q.head && !q.list && last >= Math.max(40, wide * .72) && last <= 140) { const a = out.at(-1); n.lines++; out[out.length - 1] = /\p{Ll}-$/u.test(a) && /^\p{Ll}/u.test(q.t) ? a.slice(0, -1) + q.t : a + ' ' + q.t; } else out.push(q.t); last = q.t.length; }
      i = e; }
    let r = out.join('\n').trim(); if (o.plain) { r = sub(r, /[“”„‟«»]/g, '"', 'plain'); r = sub(r, /[‘’‚‛]/g, "'", 'plain'); r = sub(r, /(\d)[–—](?=\d)/g, (_, d) => d + '-', 'plain'); r = sub(r, / ?[–—] ?/g, ' - ', 'plain'); r = sub(r, /…/g, '...', 'plain'); }
    return { text: r, n };
  }
  return { tidy };
})();
if (typeof module !== 'undefined') module.exports = Paste;
