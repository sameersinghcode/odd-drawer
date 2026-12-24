const Subs = (() => {
  const size = t => Math.max(4, [...t.replace(/[\p{M}\s]/gu, '')].length); // letters without vowel signs, so Hindi and English get fair time
  // One caption for each typed line. A very long line is broken near its middle, at a comma or space.
  function read(text) { const cut = t => { if ([...t].length <= 84) return [t]; const mid = t.length / 2; let at = -1; for (const re of [/[,;.!?।]\s/g, /\s/g]) { for (const m of t.matchAll(re)) { const p = m.index + m[0].length; if (at < 0 || Math.abs(p - mid) < Math.abs(at - mid)) at = p; } if (at > t.length * .25 && at < t.length * .75) break; } return at <= 0 || at >= t.length ? [t] : [...cut(t.slice(0, at).trim()), ...cut(t.slice(at).trim())]; }; return text.normalize('NFC').split(/\n+/).map(t => t.trim().replace(/\s+/g, ' ')).filter(Boolean).flatMap(cut); }
  const clip = (parts, a, b) => { const r = parts.map(([x, y]) => [Math.max(a, x), Math.min(b, y)]).filter(([x, y]) => y - x > .05); return r.length ? r : [[a, b]]; };
  // Gives every line a start. Lines the user placed (set) stay; the others share the sound between them by length. parts: [[from, to]] in seconds.
  function spread(lines, parts, dur) {
    let i = 0; while (i < lines.length) {
      let j = i + 1; while (j < lines.length && !lines[j].set) j++; const from = lines[i].set ? lines[i].start : 0, to = j < lines.length ? lines[j].start : dur, run = lines.slice(i, j), p = clip(parts, from, Math.max(to, from + .1)), all = p.reduce((s, [a, b]) => s + b - a, 0), sum = run.reduce((s, l) => s + size(l.text), 0); let used = 0;
      for (const l of run) { if (!l.set) { let want = used / sum * all, at = p[0][0]; for (const [a, b] of p) { at = a + Math.min(want, b - a); if (want < b - a - .02) break; want -= b - a; if (want <= .02) want = 0; } l.start = Math.min(at, Math.max(from, to)); } used += size(l.text); } i = j;
    }
    // a caption leaves with the voice, and never stays longer than very slow speech would need
    lines.forEach((l, k) => { const next = lines[k + 1]?.start ?? dur, last = parts.filter(([a, b]) => b > l.start + .05 && a < next - .05).pop(); l.end = Math.max(l.start + .1, Math.min(next, l.start + 2 + size(l.text) * .35, Math.max(l.start + .8, last ? last[1] + .15 : next))); }); return lines;
  }
  // The user pressed the button for line n at time t. Earlier lines cannot start later, later ones cannot start earlier.
  function place(lines, n, t) { lines.forEach((l, k) => { if (l.set && (k < n ? l.start >= t : k > n && l.start <= t)) l.set = false; }); lines[n].start = t; lines[n].set = true; return lines; }
  // New text, same times for every line that did not change.
  function keep(old, texts) { if (old.length === texts.length) return texts.map((text, i) => ({ ...old[i], text })); let from = 0; return texts.map(text => { const i = old.findIndex((l, k) => k >= from && l.set && l.text === text); if (i < 0) return { text, start: 0, set: false }; from = i + 1; return { ...old[i] }; }); }
  const stamp = s => { const n = Math.round(s * 1000), p = (v, k = 2) => String(v).padStart(k, '0'); return `${p(Math.floor(n / 3600000))}:${p(Math.floor(n / 60000) % 60)}:${p(Math.floor(n / 1000) % 60)},${p(n % 1000, 3)}`; };
  const srt = lines => lines.map((l, i) => `${i + 1}\r\n${stamp(l.start)} --> ${stamp(l.end)}\r\n${l.text}\r\n`).join('\r\n'), at = (lines, t) => lines.findLastIndex(l => t >= l.start && t < l.end);
  // Breaks a caption into the fewest rows that fit, then evens them out. width(text) measures.
  function rows(text, max, width) { const w = text.split(' '), fill = m => { const r = []; let s = ''; for (const x of w) { const n = s ? s + ' ' + x : x; if (s && width(n) > m) { r.push(s); s = x; } else s = n; } r.push(s); return r; }; const base = fill(max); let best = base, lo = max * .4; for (let m = max; m > lo; m -= max * .04) { const r = fill(m); if (r.length > base.length) break; best = r; } return best; }
  const LOOK = { white: { fill: '#fff', line: '#000000d9', thick: .13 }, yellow: { fill: '#ffe135', line: '#000', thick: .22 }, dark: { fill: '#fff', box: '#111111e0' }, light: { fill: '#161616', box: '#fffffff0' } }, PLACE = { top: .14, middle: .5, bottom: 0 }, FONT = 'Hind, "Noto Sans Devanagari", "Kohinoor Devanagari", "Nirmala UI", system-ui, sans-serif';
  function draw(c, W, H, text, { look = 'white', big = 1, place = 'bottom' } = {}) {
    const L = LOOK[look]; let px = Math.min(W, H) * .068 * big, r; c.save(); for (;;) { c.font = `600 ${px}px ${FONT}`; r = rows(text, W * .86 - px * .6, t => c.measureText(t).width); if (r.every(t => c.measureText(t).width <= W * .94 - px * .6) || px < 8) break; px *= .9; } c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const lh = px * 1.42, mid = H * (place === 'bottom' ? (H > W * 1.2 ? .76 : .97) : PLACE[place]), top = place === 'bottom' && H <= W * 1.2 ? mid - r.length * lh : Math.max(H * .02, mid - r.length * lh / 2);
    r.forEach((t, i) => { const y = top + i * lh; if (L.box) { const w = c.measureText(t).width + px * .8; c.fillStyle = L.box; c.beginPath(); c.roundRect((W - w) / 2, y, w, lh + (i < r.length - 1 ? .5 : 0), px * .22); c.fill(); } });
    r.forEach((t, i) => { const y = top + i * lh + px * 1.06; if (L.line) { c.strokeStyle = L.line; c.lineWidth = px * L.thick; c.strokeText(t, W / 2, y); } c.fillStyle = L.fill; c.fillText(t, W / 2, y); }); c.restore();
  }
  return { read, spread, place, keep, srt, stamp, rows, at, draw, LOOK };
})();
if (typeof module !== 'undefined') module.exports = Subs;
