const Housie = (() => {
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const col = c => Array.from({ length: c === 0 ? 9 : c === 8 ? 11 : 10 }, (_, i) => c * 10 + i + (c === 0 ? 1 : 0)); // 1-9, 10-19 ... 80-90
  function counts(r) { // how many numbers each of the 6 tickets has in each column: 1 to 3, 15 in all
    for (;;) { const n = Array.from({ length: 6 }, () => Array(9).fill(1)), room = Array(6).fill(6); let ok = true;
      for (const c of mix([...Array(9).keys()], r)) for (let k = col(c).length - 6; k > 0 && ok; k--) { const can = [0, 1, 2, 3, 4, 5].filter(t => room[t] && n[t][c] < 3); if (!can.length) { ok = false; break; } const most = Math.max(...can.map(t => room[t])), t = mix(can.filter(t => room[t] >= most - 1), r)[0]; n[t][c]++; room[t]--; }
      if (ok && room.every(x => !x)) return n; } }
  function rows(n, r) { // which rows each column fills, five in every row
    for (;;) { const left = [5, 5, 5], put = Array(9); for (const c of mix([...Array(9).keys()], r).sort((a, b) => n[b] - n[a])) { const pick = mix([0, 1, 2], r).sort((a, b) => left[b] - left[a]).slice(0, n[c]); pick.forEach(k => left[k]--); put[c] = pick.sort(); } if (left.every(x => !x)) return put; } }
  function sheet(game, k) { const r = rng(game * 7919 + k * 104729), n = counts(r), pool = Array.from({ length: 9 }, (_, c) => mix(col(c), r)); return n.map(q => { const t = [0, 1, 2].map(() => Array(9).fill(0)); rows(q, r).forEach((p, c) => pool[c].splice(0, q[c]).sort((a, b) => a - b).forEach((v, i) => (t[p[i]][c] = v))); return t; }); }
  const ticket = (game, no) => sheet(game, Math.floor((no - 1) / 6))[(no - 1) % 6];
  function status(t, called) { const s = new Set(called), rows = t.map(r => r.filter(v => v && !s.has(v))), left = rows.flat(); return { hit: 15 - left.length, rows: rows.map(l => !l.length), full: !left.length, left }; }
  return { sheet, ticket, status, mix };
})();
if (typeof module !== 'undefined') module.exports = Housie;
