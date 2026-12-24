// Changes how fast sound goes without changing how high it is: short overlapping pieces are taken closer together or further apart,
// each one nudged a little so its waves line up with the piece before (WSOLA).
const Pace = (() => {
  const N = 1920, H = N / 2, S = 640, Q = 8; // at 48 kHz: 40 ms pieces, up to 13 ms of nudge, enough for the lowest voices
  // The middle of each piece, not its start, sits at its right moment, so sound is neither early nor late.
  function stretcher(speed, channels) {
    const win = Float32Array.from({ length: H }, (_, i) => .5 - .5 * Math.cos(Math.PI * (i + .5) / H)), tail = Array.from({ length: channels }, () => new Float32Array(H)), start = k => Math.round((k + 1) * H * speed - H); let k = 0, prev = 0;
    return {
      hop: H, span: pieces => [Math.min(start(k), start(k - 1)) - S, start(k + pieces - 1) + S + N], // which input samples the next pieces need
      run(x, from, pieces) { // x: one Float32Array for each channel, starting at input sample `from`. Gives pieces * H new samples.
        const out = x.map(() => new Float32Array(pieces * H)), mono = x.length === 1 ? x[0] : x[0].map((v, i) => v + x[1][i]);
        for (let n = 0; n < pieces; n++, k++) {
          let at = start(k) - from; if (k) at += nudge(mono, prev + H - from, at);
          for (let c = 0; c < x.length; c++) { const o = out[c], t = tail[c], s = x[c], z = n * H; for (let i = 0; i < H; i++) { o[z + i] = k ? t[i] + s[at + i] * win[i] : s[at + i]; t[i] = s[at + H + i] * (1 - win[i]); } } prev = at + from;
        } return out;
      },
    };
  }
  function nudge(x, want, at) { // the shift where the new piece looks most like what would have come next
    const like = (d, q) => { let a = 0, e = 1e-9; for (let i = 0; i < H; i += q) { const v = x[at + d + i]; a += v * x[want + i]; e += v * v; } return a / Math.sqrt(e); }; let best = 0, top = like(0, Q) * 1.0001;
    for (let d = -S; d <= S; d += Q) { const v = like(d, Q); if (v > top) { top = v; best = d; } } const mid = best; top = like(mid, 2); for (let d = Math.max(-S, mid - Q); d <= Math.min(S, mid + Q); d++) { const v = like(d, 2); if (v > top) { top = v; best = d; } } return best;
  }
  // Frames for the new video. Faster keeps the frame rate and leaves frames out; slower keeps every frame, and repeats some only if it would drop under 24 a second.
  function plan(dur, fps, speed) { const src = Math.min(60, fps || 30), slow = src * speed, out = speed >= 1 ? src : slow >= 23.5 ? slow : src, n = Math.max(1, Math.round(dur / speed * out)); return { fps: out, n, dur: n / out }; }
  const say = s => s < 59.95 ? `${+s.toFixed(1)} seconds` : `${Math.floor(Math.round(s) / 60)} min ${Math.round(s) % 60} s`;
  return { stretcher, plan, say };
})();
if (typeof module !== 'undefined') module.exports = Pace;
