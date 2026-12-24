// Where a long recording goes quiet, and the best places to cut it. Times are in seconds.
const Talk = (() => {
  const STEP = .01, CLEAR = .05;
  // Loudness every hundredth of a second, fed a piece at a time, so hours of sound never sit in memory.
  function meter(dur) {
    let db = new Float32Array(Math.ceil(dur / STEP) + 2).fill(-90), last = -1, sum = 0, n = 0, end = 0; const close = () => { if (n && last >= 0) { if (last >= db.length) { const b = new Float32Array(last * 2).fill(-90); b.set(db); db = b; } db[last] = Math.max(-90, 10 * Math.log10(sum / n + 1e-9)); } sum = n = 0; };
    return { push(ch, rate, t) { const l = ch[0].length; for (let i = 0; i < l;) { const k = Math.floor((t + i / rate) / STEP + 1e-6), e = Math.min(l, Math.max(i + 1, Math.ceil(((k + 1) * STEP - t) * rate - .001))); if (k !== last) { close(); last = k; } for (const c of ch) for (let j = i; j < e; j++) sum += c[j] * c[j]; n += (e - i) * ch.length; i = e; } end = Math.max(end, t + l / rate); }, end() { close(); return { db: db.subarray(0, Math.max(1, Math.ceil(end / STEP - 1e-6))), dur: end }; } };
  }
  // Quiet stretches of at least min seconds. The line between quiet and talk comes from the recording itself.
  function pauses(db, min = .25) {
    const n = db.length, o = Float32Array.from(db).sort(), high = o[Math.floor(n * .92)], low = Math.max(o[Math.floor(n * .05)], high - 45), out = []; if (n < 20 || high < -70 || high - low < 9) return out; // steady sound has no clear pauses
    const lim = low + (high - low) * .36; let from = 0, loud = 0; const add = to => { if ((to - from) * STEP >= min - 1e-9) out.push([from * STEP, to * STEP]); };
    for (let i = 0; i < n; i++) if (db[i] > lim) loud++; else { if (loud >= 3) { add(i - loud); from = i; } loud = 0; } add(loud >= 3 ? n - loud : n); return out; // a click shorter than 0.03 s does not end a pause
  }
  const inside = (t, p) => p.some(([a, b]) => t >= a && t <= b);
  function quietest(db, a, b) { const w = 20, i0 = Math.max(0, Math.round(a / STEP)), i1 = Math.min(db.length, Math.round(b / STEP)); if (i1 - i0 <= w) return (a + b) / 2; let s = 0, best = Infinity, at = i0; for (let i = i0; i < i1; i++) { s += db[i]; if (i - i0 >= w) s -= db[i - w]; if (i - i0 >= w - 1 && s < best - 1e-3) { best = s; at = i - w / 2; } } return at * STEP; }
  // The pause that is near the wanted time and long. Without one, the quietest moment close by, marked as not safe.
  function near(goal, reach, from, to, p, db) { let best = null, low = Infinity; for (const [a, b] of p) { const m = (a + b) / 2, off = Math.abs(m - goal); if (off > reach || m <= from || m >= to) continue; const s = off / reach - Math.min(b - a, 1.5) * .25; if (s < low) { low = s; best = m; } } if (best !== null) return { t: best, ok: true }; const r = Math.min(reach, 10); return { t: quietest(db, Math.max(from, goal - r), Math.min(to, goal + r)), ok: false }; }
  function plan({ db, dur, pauses: p }, { mode, want }) { // mode: 'length' in seconds, or 'count'
    if (!(want > 0)) throw Error(mode === 'count' ? 'Type how many parts, like 4.' : 'Type how long each part should be, like 10.'); if (mode === 'count' && (want < 2 || want % 1)) throw Error('Type a whole number of parts, 2 or more.');
    const len = mode === 'count' ? dur / want : want; if (len < 2) throw Error('The parts would be under 2 seconds. Choose longer or fewer parts.'); if (dur / len > 200) throw Error('That is over 200 parts. Choose longer or fewer parts.'); const cuts = [], reach = Math.min(len * .4, 90); let last = 0;
    for (let i = 1; mode === 'count' ? i < want : dur - last > len * 1.25; i++) { const goal = mode === 'count' ? i * len : last + len, c = near(goal, reach, last + 1, dur - 1, p, db); if (c.t <= last || c.t >= dur) break; cuts.push(c); last = c.t; } return cuts;
  }
  // Where a hand-moved cut lands: it stays put inside a pause, else jumps to a pause that is close enough.
  function settle(t, p, reach) { let best = null, low = reach; for (const [a, b] of p) { const c = Math.min(CLEAR, (b - a) / 2), q = Math.max(a + c, Math.min(b - c, t)), d = Math.abs(q - t); if (d <= low) { low = d; best = q; } } return best === null ? { t, ok: false } : { t: best, ok: true }; }
  const clock = (s, fine) => { const d = fine ? 10 : 1; s = Math.round(s * d) / d; const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = (s % 60).toFixed(fine ? 1 : 0).padStart(fine ? 4 : 2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`; };
  return { STEP, meter, pauses, inside, plan, settle, clock };
})();
if (typeof module !== 'undefined') module.exports = Talk;
