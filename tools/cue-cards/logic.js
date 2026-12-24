const Cue = (() => {
  const words = t => t.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  const time = s => { s = Math.round(s); return s < 60 ? `${s} second${s === 1 ? '' : 's'}` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`; };
  // tops: where each word's line stands, in pixels. end: the bottom of the text. Returns where the reading line is after n words.
  // Straight from line to line would jerk, as short lines hold few words. So the path is averaged over the words around it, and still starts and ends on time.
  function path(tops, end) {
    const n = tops.length, raw = []; for (let i = 0; i < n;) { let j = i; while (j < n && tops[j] === tops[i]) j++; const to = j < n ? tops[j] : end; for (let k = i; k < j; k++) raw.push(tops[i] + (to - tops[i]) * (k - i) / (j - i)); i = j; } raw.push(end); if (!n) return () => 0;
    const at = x => x <= 0 ? raw[0] : x >= n ? raw[n] : raw[x | 0] + (raw[(x | 0) + 1] - raw[x | 0]) * (x % 1), out = raw.map((_, i) => { const w = Math.min(9, i, n - i); let s = 0; for (let k = -w; k <= w; k++) s += at(i + k); return s / (2 * w + 1); });
    return x => x <= 0 ? out[0] : x >= n ? out[n] : out[x | 0] + (out[(x | 0) + 1] - out[x | 0]) * (x % 1);
  }
  const pace = v => Math.max(40, Math.min(260, Math.round(v / 5) * 5));
  return { words, time, path, pace };
})();
if (typeof module !== 'undefined') module.exports = Cue;
