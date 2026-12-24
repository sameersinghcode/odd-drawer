const Changed = (() => {
  // Words, and marks like commas on their own, so "days," to "days." is a changed comma and not a changed word. Scripts written without spaces go letter by letter.
  const RE = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]|[\p{L}\p{M}\p{N}\u200c\u200d]+(?:['’.,:/@_-][\p{L}\p{M}\p{N}\u200c\u200d]+)*|[^\s]/gu, isWord = t => /[\p{L}\p{N}]/u.test(t);
  function cut(text, o = {}) { // [{ t, k, gap }]: the word, what it is compared by, and the space before it
    const out = []; let at = 0; for (const m of text.matchAll(RE)) { const gap = text.slice(at, m.index); at = m.index + m[0].length; let k = m[0].normalize('NFKC').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[‐‑–—]/g, '-'); if (o.caps) k = k.toLowerCase(); if (o.marks && !isWord(k)) { if (out.length) out.at(-1).tail = (out.at(-1).tail || '') + gap + m[0]; continue; } out.push({ t: m[0], k, gap: /\n\s*\n/.test(gap) ? '\n\n' : /\n/.test(gap) ? '\n' : gap ? ' ' : '' }); } return out;
  }
  // Same runs of two lists, as [i, j, length] in order. Long unique runs are matched first, then the small gaps between them exactly.
  function runs(a, b) {
    const ids = new Map(), num = l => Int32Array.from(l, x => { let v = ids.get(x); if (v === undefined) ids.set(x, v = ids.size); return v; }), A = num(a), B = num(b), out = [], add = (i, j, n) => { const l = out.at(-1); if (l && l[0] + l[2] === i && l[1] + l[2] === j) l[2] += n; else if (n) out.push([i, j, n]); };
    const todo = [[0, A.length, 0, B.length]]; while (todo.length) {
      let [a0, a1, b0, b1, done] = todo.pop(); if (done) { add(a0, b0, done); continue; } let n = 0; while (a0 + n < a1 && b0 + n < b1 && A[a0 + n] === B[b0 + n]) n++; add(a0, b0, n); a0 += n; b0 += n; let e = 0; while (a1 - e > a0 && b1 - e > b0 && A[a1 - e - 1] === B[b1 - e - 1]) e++; if (e) todo.push([a1 - e, 0, b1 - e, 0, e]); a1 -= e; b1 -= e; const N = a1 - a0, M = b1 - b0; if (!N || !M) continue;
      if (N * M <= 4e6) { exact(a0, N, b0, M); continue; }
      const pins = anchors(a0, a1, b0, b1); if (!pins.length) continue; let i = a0, j = b0; const parts = []; for (const [x, y] of pins) { parts.push([i, x, j, y]); i = x; j = y; } parts.push([i, a1, j, b1]); for (const p of parts.reverse()) todo.push(p);
    } return out;
    function exact(a0, N, b0, M) { // the longest list of words the two share
      const W = M + 1, T = new Uint16Array((N + 1) * W); for (let i = N - 1; i >= 0; i--) for (let j = M - 1; j >= 0; j--) T[i * W + j] = A[a0 + i] === B[b0 + j] ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
      for (let i = 0, j = 0; i < N && j < M;) if (A[a0 + i] === B[b0 + j]) add(a0 + i++, b0 + j++, 1); else if (T[(i + 1) * W + j] >= T[i * W + j + 1]) i++; else j++;
    }
    function anchors(a0, a1, b0, b1) { // places that occur once in each, kept in the same order in both
      for (const k of [8, 4, 2, 1]) { const seen = (L, s, e) => { const m = new Map(); for (let i = s; i + k <= e; i++) { const w = k === 1 ? L[i] : L.subarray(i, i + k).join(); m.set(w, m.has(w) ? -1 : i); } return m; }, x = seen(A, a0, a1), y = seen(B, b0, b1), p = []; for (const [w, i] of x) if (i >= 0 && y.get(w) >= 0) p.push([i, y.get(w)]); if (!p.length) continue;
        const top = [], prev = []; p.forEach(([, j], q) => { let lo = 0, hi = top.length; while (lo < hi) { const m = lo + hi >> 1; if (p[top[m]][1] < j) lo = m + 1; else hi = m; } prev[q] = lo ? top[lo - 1] : -1; top[lo] = q; }); const keep = []; for (let q = top.at(-1); q >= 0; q = prev[q]) keep.push(p[q]); keep.reverse(); return keep.filter(([i, j], q) => i > a0 || j > b0 || q); }
      return [];
    }
  }
  const text = l => l.map((x, i) => (i ? x.gap : '') + x.t + (x.tail || '')).join('');
  function diff(before, after, o) { // parts in reading order: { same: [new words] } or { del: [...], add: [...], at } for each change
    const a = cut(before, o), b = cut(after, o), raw = []; let i = 0, j = 0; for (const [x, y, n] of [...runs(a.map(w => w.k), b.map(w => w.k)), [a.length, b.length, 0]]) { if (x > i || y > j) raw.push({ del: a.slice(i, x), add: b.slice(j, y) }); if (n) raw.push({ same: b.slice(y, y + n), was: a.slice(x, x + n) }); i = x + n; j = y + n; }
    const parts = []; for (let q = 0; q < raw.length; q++) { const p = raw[q], l = parts.at(-1), n = raw[q + 1]; if (p.same && l?.del && n?.del && p.same.length < 3 && !p.same.some(w => isWord(w.k) && w.k.length > 3) && l.del.length + l.add.length + n.del.length + n.add.length > 4) { l.del.push(...p.was, ...n.del); l.add.push(...p.same, ...n.add); q++; } else parts.push(p.same ? { same: p.same } : { del: [...p.del], add: [...p.add] }); } // one small word left alone between two changes is joined to them
    const words = l => l.filter(w => isWord(w.k)).length; let added = 0, gone = 0, count = 0; for (const p of parts) if (p.del) { p.kind = !p.del.length ? 'Added' : !p.add.length ? 'Removed' : 'Changed'; p.n = ++count; added += words(p.add); gone += words(p.del); } return { parts, count, added, gone, before: words(a), after: words(b) };
  }
  function summary(d, names = ['the old one', 'the new one']) {
    const L = [`${names[0]} compared with ${names[1]}`, d.count ? `${d.count} ${d.count === 1 ? 'change' : 'changes'}: ${d.added} ${d.added === 1 ? 'word' : 'words'} added, ${d.gone} removed.` : 'No words changed.', '']; const flat = s => s.replace(/\s+/g, ' ');
    d.parts.forEach((p, i) => { if (!p.del) return; const near = flat(text((d.parts[i - 1]?.same || []).slice(-6))), next = flat(text((d.parts[i + 1]?.same || []).slice(0, 4))), where = near ? ` (after “${near}”)` : next ? ` (before “${next}”)` : ''; L.push(`${p.n}. ${p.kind}${p.kind === 'Changed' ? `: “${flat(text(p.del))}” is now “${flat(text(p.add))}”` : `: “${flat(text(p.del.length ? p.del : p.add))}”`}${where}`); }); return L.join('\n').trim() + '\n';
  }
  function edges(ys) { // which of the outer lines stand apart from the body: there is a clear gap between them
    const g = ys.slice(1).map((y, i) => Math.abs(y - ys[i])), mid = [...g].sort((a, b) => a - b)[g.length >> 1] || 0, out = new Set(), wide = i => g[i] > mid * 1.8; for (let i = 0; i < 3; i++) if (wide(i)) for (let k = 0; k <= i; k++) out.add(k); for (let i = 1; i <= 3; i++) if (wide(g.length - i)) for (let k = 0; k < i; k++) out.add(ys.length - 1 - k); return out;
  }
  // Lines of PDF pages to one text. A header, footer or page number that repeats is kept once, so moved page breaks do not count as changes.
  function join(pages, apart) { // pages: [[line, ...]], apart: for each page, the lines that stand apart
    const key = s => { const k = s.replace(/\d+/g, '#').trim(); return /page\s*#|पृष्ठ\s*#|#\s*(of|\/)\s*#|^\W*#\W*$/i.test(k) ? k : s.trim(); }, /* only page numbers may differ: two clauses alike but for a number are both kept */ n = pages.length, seen = new Map(), slots = ls => ls.flatMap((l, i) => [...(i < 3 ? [[i, `t${i} ${key(l)}`]] : []), ...(ls.length - i <= 3 ? [[i, `b${ls.length - i} ${key(l)}`]] : [])]), had = new Set(); let cut = 0; if (n > 1) for (const ls of pages) for (const [, k] of slots(ls)) seen.set(k, (seen.get(k) || 0) + 1);
    // a line is a header or footer only when it has the same place on nearly every page, and so do the lines outside it
    const out = pages.map((ls, p) => { const rep = new Set(slots(ls).filter(([i, k]) => (!apart || apart[p].has(i)) && seen.get(k) >= Math.max(2, Math.ceil(n * .9))).map(([i]) => i)), drop = new Set(); for (let i = 0; rep.has(i); i++) drop.add(i); for (let i = ls.length - 1; rep.has(i); i--) drop.add(i); return ls.filter((l, i) => { if (!drop.has(i)) return true; const k = key(l); if (had.has(k) || /^\W*(page|p\.?|पृष्ठ)?\W*#(\W*(of|\/)?\W*#)?\W*$/i.test(k)) { cut++; return false; } had.add(k); return true; }).join('\n'); }).join('\n'); return { text: out.replace(/([\p{Ll}])[-\u00ad]\n(?=\p{Ll})/gu, '$1'), cut };
  }
  return { cut, runs, diff, summary, join, edges, text, isWord };
})();
if (typeof module !== 'undefined') module.exports = Changed;
