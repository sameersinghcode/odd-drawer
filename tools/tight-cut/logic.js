const Cut = (() => {
  // Finds the parts worth keeping. pcm: one channel, gap: seconds of pause to leave, level: 0 to 1 between room noise and speech.
  function keep(pcm, rate, gap = .25, level = .36) {
    const hop = Math.round(rate * .02), n = Math.floor(pcm.length / hop), db = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop; j < i * hop + hop; j++) s += pcm[j] * pcm[j]; db[i] = 10 * Math.log10(s / hop + 1e-8); }
    if (!n) return [[0, pcm.length]]; const o = Float32Array.from(db).sort(), low = o[Math.floor(n * .05)], high = o[Math.floor(n * .92)]; if (high - low < 9) return [[0, pcm.length]]; // steady sound: nothing that is clearly a pause
    const lim = low + (high - low) * level, out = []; let from = -1; for (let i = 0; i <= n; i++) { const on = i < n && db[i] > lim; if (on && from < 0) from = i; if (!on && from >= 0) { if (i - from >= 3) out.push([from, i]); from = -1; } } if (!out.length) return [[0, pcm.length]];
    const a = gap * .4 / .02, b = gap * .6 / .02, r = []; for (const [x, y] of out) { const s = Math.max(0, Math.round(x - a)), e = Math.min(n, Math.round(y + b)), l = r[r.length - 1]; if (l && s <= l[1]) l[1] = Math.max(l[1], e); else r.push([s, e]); }
    return r.map(([s, e]) => [s * hop, e === n ? pcm.length : e * hop]);
  }
  function join(ch, parts, rate) { const f = Math.round(rate * .006), len = parts.reduce((a, [s, e]) => a + e - s, 0); return ch.map(c => { const o = new Float32Array(len); let p = 0; for (const [s, e] of parts) { const L = e - s, k = Math.min(f, L >> 1); for (let i = 0; i < L; i++) o[p + i] = c[s + i] * Math.min(1, (i + 1) / k, (L - i) / k); p += L; } return o; }); }
  function wav(ch, rate) { const n = ch[0].length, c = ch.length, b = new ArrayBuffer(44 + n * c * 2), v = new DataView(b), s = (o, t) => [...t].forEach((x, i) => v.setUint8(o + i, x.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + n * c * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, rate, true); v.setUint32(28, rate * c * 2, true); v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * c * 2, true); const o = new Int16Array(b, 44); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) o[i * c + k] = Math.max(-1, Math.min(1, ch[k][i])) * 32767; return new Uint8Array(b); }
  const clock = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  return { keep, join, wav, clock };
})();
if (typeof module !== 'undefined') module.exports = Cut;
