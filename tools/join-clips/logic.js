const Join = (() => {
  const RATES = [24, 25, 30, 50, 60], SHAPES = { '9:16': [9, 16], '16:9': [16, 9], '1:1': [1, 1] }, even = n => Math.max(2, Math.round(n / 2) * 2);
  // clips: [{ w, h, fps, dur }]. One frame size, one frame rate, and the exact frame where every clip starts. shape 'first' follows the first clip.
  function plan(clips, shape = 'first') {
    const f = clips[0], [a, b] = SHAPES[shape] || [f.w, f.h], short = Math.min(1080, Math.max(...clips.map(c => Math.min(c.w, c.h)))), k = short / Math.min(a, b), top = Math.max(...clips.map(c => c.fps || 30)), fps = RATES.find(r => r >= top - .6) || 60; let at = 0;
    const list = clips.map(c => { const n = Math.max(1, Math.round(c.dur * fps)), r = { at, n }; at += n; return r; }); let W = a * k, H = b * k; const over = Math.max(W, H) / 1920; if (over > 1) { W /= over; H /= over; } return { W: even(W), H: even(H), fps, list, frames: at, dur: at / fps };
  }
  // Sound sample that belongs to a frame. Always counted from the start of the film, so rounding never adds up.
  const sample = (frame, fps, R = 48000) => Math.round(frame / fps * R);
  const move = (a, i, by) => { const j = i + by; if (j < 0 || j >= a.length) return a; const r = [...a]; [r[i], r[j]] = [r[j], r[i]]; return r; };
  return { plan, sample, move };
})();
if (typeof module !== 'undefined') module.exports = Join;
