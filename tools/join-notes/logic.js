const Notes = (() => {
  const R = 48000;
  // Loudness as broadcasters measure it (ITU-R BS.1770, two channels at 48 kHz), fed a piece at a time so long recordings never sit in memory.
  function meter() {
    const S = 4800, z = [new Float64Array(4), new Float64Array(4)], parts = []; let sum = 0, n = 0, peak = 0;
    return { push(l, r) { for (let i = 0; i < l.length; i++) { for (let c = 0; c < 2; c++) { const x = c ? r[i] : l[i], q = z[c], a = Math.abs(x); if (a > peak) peak = a; const w = x + 1.69065929318241 * q[0] - .73248077421585 * q[1], y = 1.53512485958697 * w - 2.69169618940638 * q[0] + 1.19839281085285 * q[1]; q[1] = q[0]; q[0] = w; const v = y + 1.99004745483398 * q[2] - .99007225036621 * q[3], o = v - 2 * q[2] + q[3]; q[3] = q[2]; q[2] = v; sum += o * o; } if (++n === S) { parts.push(sum / S); sum = n = 0; } } },
      end() { const b = []; for (let i = 0; i + 4 <= parts.length; i++) b.push((parts[i] + parts[i + 1] + parts[i + 2] + parts[i + 3]) / 4); if (!b.length && (parts.length || n)) b.push((parts.reduce((x, y) => x + y, 0) * S + sum) / (parts.length * S + n)); const db = e => -.691 + 10 * Math.log10(e), mean = a => a.reduce((x, y) => x + y, 0) / a.length, one = b.filter(e => db(e) > -70); if (!one.length) return { lufs: -Infinity, peak }; const gate = db(mean(one)) - 10; return { lufs: db(mean(one.filter(e => db(e) > gate))), peak }; } };
  }
  const gain = (m, goal = -16) => Number.isFinite(m.lufs) ? Math.min(10 ** ((goal - m.lufs) / 20), 16) : 1; // silence stays silent, and a whisper is not raised without end
  const soft = v => { const a = Math.abs(v); return a <= .8 ? v : Math.sign(v) * (.8 + .18 * Math.tanh((a - .8) / .18)); }; // rounds off the few peaks that would be too loud
  function plan(durs, gap) { let at = 0; const list = durs.map((d, i) => { const n = Math.max(1, Math.round(d * R)), r = { at, n }; at += n + (i < durs.length - 1 ? Math.round(gap * R) : 0); return r; }); return { list, n: at, dur: at / R }; }
  const move = (a, i, by) => { const j = i + by; if (j < 0 || j >= a.length) return a; const r = [...a]; [r[i], r[j]] = [r[j], r[i]]; return r; };
  const clock = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, p = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${p}` : `${m}:${p}`; };
  return { R, meter, gain, soft, plan, move, clock };
})();
if (typeof module !== 'undefined') module.exports = Notes;
