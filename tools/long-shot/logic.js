const Shot = (() => {
  const B = 24; // each row of pixels becomes 24 brightness numbers
  function sign(d, w, h) { const o = new Float32Array(h * B); for (let y = 0; y < h; y++) for (let b = 0; b < B; b++) { const a = Math.floor(b * w * .96 / B), e = Math.floor((b + 1) * w * .96 / B); let s = 0; for (let x = a; x < e; x++) { const i = (y * w + x) * 4; s += d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1; } o[y * B + b] = s / (e - a); } return o; } // the last 4% is left out: scroll bars live there
  const row = (A, i, C, j) => { let s = 0; for (let b = 0; b < B; b++) s += Math.abs(A[i * B + b] - C[j * B + b]); return s / B; };
  // Finds what stays still (top and bottom bars) and how far the page scrolled. Returns { top, foot, move } or null when nothing matches.
  function match(A, C, h) {
    const busy = (M, y) => { let s = 0; for (let b = 1; b < B; b++) s += Math.abs(M[y * B + b] - M[y * B + b - 1]); return y ? s / B + row(M, y, M, y - 1) : s / B; }; let top = 0, foot = 0; while (top < h * .35 && row(A, top, C, top) < 1.2) top++; while (foot < h * .3 && row(A, h - 1 - foot, C, h - 1 - foot) < 1.2) foot++;
    const end = h - foot, min = Math.max(24, Math.round(h * .04)); let best = null; for (let m = 1; m < end - top - min; m++) { let s = 0, k = 0, n = 0; const len = end - top - m, st = Math.max(1, Math.floor(len / 90)); for (let y = 0; y < len; y += st) { const t = busy(C, top + y); s += row(A, top + m + y, C, top + y) * (1 + t); k += 1 + t; n += t; if (y > len * .2 && s / k > 14) break; } if (n < 12) continue; const v = s / k; if (!best || v < best.v - .05) best = { v, m }; }
    return best && best.v < 3.5 ? { top, foot, move: best.m } : null;
  }
  return { sign, match };
})();
if (typeof module !== 'undefined') module.exports = Shot;
