const Fit = (() => {
  // Bitrates and picture size that fill the limit (bytes) but stay under it. null when the video is too long to stay watchable.
  function plan({ limit, dur, w, h, fps = 30, sound = true, squeeze = 1 }) { const total = limit * 8 * .95 * squeeze / dur, a = sound ? Math.round(Math.max(40000, Math.min(128000, total * .12))) : 0, v = Math.round(total - a), rate = Math.min(30, fps || 30); if (v < 90000) return null; const short = Math.min(w, h), long = Math.max(w, h), want = [1080, 720, 540, 432, 360, 240].find(s => v >= s * s * long / short * rate * .055) || 240, k = Math.min(1, want / short), even = n => Math.max(2, Math.round(n * k / 2) * 2); return { v: Math.round(Math.min(v, 12e6)), a, w: even(w), h: even(h), fps: fps > 31 ? 30 : 0 }; }
  return { plan };
})();
if (typeof module !== 'undefined') module.exports = Fit;
