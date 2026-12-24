const Voice = (() => {
  const LAG = 960; // RNNoise answers two frames late (measured); the result is moved back so lips still match
  // pcm at 48 kHz. frame(Float32Array 480, 16-bit scale) cleans in place. keep: how much of the room to leave, 0 to 1.
  async function clean(pcm, frame, keep = 0, on) { const n = pcm.length, out = new Float32Array(n), f = new Float32Array(480); for (let i = 0, k = 0; i < n + LAG; i += 480, k++) { f.fill(0); f.set(pcm.subarray(Math.min(n, i), Math.min(n, i + 480))); for (let j = 0; j < 480; j++) f[j] *= 32768; frame(f); for (let j = 0; j < 480; j++) { const p = i + j - LAG; if (p >= 0 && p < n) out[p] = f[j] / 32768 * (1 - keep) + pcm[p] * keep; } if (on && k % 300 === 299) await on(i / n); } return out; }
  // Gain that brings the loud parts of speech to a steady level without clipping much.
  function gain(pcm) { const e = []; for (let i = 0; i + 4800 <= pcm.length; i += 4800) { let s = 0; for (let j = i; j < i + 4800; j += 3) s += pcm[j] * pcm[j]; e.push(Math.sqrt(s / 1600)); } if (!e.length) return 1; e.sort((a, b) => a - b); const loud = e[Math.floor(e.length * .85)]; return loud < 1e-4 ? 1 : Math.max(.5, Math.min(8, .13 / loud)); }
  const soft = v => { const a = Math.abs(v); return a < .7 ? v : Math.sign(v) * (.7 + .28 * Math.tanh((a - .7) / .28)); };
  return { clean, gain, soft, LAG };
})();
if (typeof module !== 'undefined') module.exports = Voice;
