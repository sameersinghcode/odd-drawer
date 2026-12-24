// Apple ProRes 4444 with alpha, written from the published bitstream (SMPTE RDD 36), plus the smallest QuickTime file that holds it.
// Editors such as DaVinci Resolve, Premiere and Final Cut read this as a normal transparent clip.
const PR = (() => {
  const SCAN = [0,1,8,9,2,3,10,11,16,17,24,25,18,19,26,27,4,5,12,20,13,6,7,14,21,28,29,22,15,23,30,31,32,33,40,48,41,34,35,42,49,56,57,50,43,36,37,44,51,58,59,52,45,38,39,46,53,60,61,54,47,55,62,63];
  const DC = [0x04,0x28,0x28,0x4D,0x4D,0x70,0x70], RUN = [0x06,0x06,0x05,0x05,0x04,0x29,0x29,0x29,0x29,0x28,0x28,0x28,0x28,0x28,0x28,0x4C], LEV = [0x04,0x0A,0x05,0x06,0x04,0x28,0x28,0x28,0x28,0x4C];
  const C = new Float64Array(64); for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) C[u * 8 + x] = (u ? .5 : Math.SQRT1_2 / 2) * Math.cos((2 * x + 1) * u * Math.PI / 16);
  class Bits {
    constructor(n) { this.b = new Uint8Array(n); this.p = 0; this.a = 0; this.n = 0; }
    put(n, v) { while (n > 16) { n -= 16; this.put(16, (v / 2 ** n) & 0xffff); } this.a = (this.a << n) | (v & ((1 << n) - 1)); this.n += n; while (this.n >= 8) { this.n -= 8; this.b[this.p++] = this.a >>> this.n; this.a &= (1 << this.n) - 1; } }
    flush() { if (this.n) this.put(8 - this.n, 0); }
    vlc(cb, v) {
      const sw = (cb & 3) + 1, rice = cb >> 5, exp = (cb >> 2) & 7, lim = sw << rice;
      if (v >= lim) { v -= lim - (1 << exp); const e = 31 - Math.clz32(v); this.put(e - exp + sw, 0); this.put(e + 1, v); }
      else { this.put((v >> rice) + 1, 1); if (rice) this.put(rice, v); }
    }
  }
  const code = x => (x << 1) ^ (x >> 31), t = new Float64Array(64);
  function dct(P, W, x0, y0, out, o, q) { // coefficients in 1/4 steps of a 10-bit sample, divided by the quantiser
    const f = P[y0 * W + x0]; let same = true;
    for (let y = 0; same && y < 8; y++) for (let x = 0; x < 8; x++) if (P[(y0 + y) * W + x0 + x] !== f) { same = false; break; }
    if (same) { out.fill(0, o, o + 64); out[o] = Math.round((f * 32 - 16384) / q); return; }
    for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += P[(y0 + y) * W + x0 + x] * C[u * 8 + x]; t[y * 8 + u] = s; }
    for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let s = 0; for (let y = 0; y < 8; y++) s += t[y * 8 + u] * C[v * 8 + y]; out[o + v * 8 + u] = Math.round((s * 4 - (u + v ? 0 : 16384)) / q); }
  }
  function plane(bw, B, n) {
    let prev = B[0], cb = 5, sg = 0; bw.vlc(0xB8, code(prev));
    for (let i = 1; i < n; i++) { let d = B[i * 64] - prev; const ns = d >> 31; d = (d ^ sg) - sg; const c = code(d); bw.vlc(DC[cb], c); cb = Math.min(c, 6); sg = ns; prev = B[i * 64]; }
    let run = 0, rc = RUN[4], lc = LEV[2];
    for (let i = 1; i < 64; i++) for (let k = 0, s = SCAN[i]; k < n; k++, s += 64) { const v = B[s]; if (!v) { run++; continue; } const a = Math.abs(v); bw.vlc(rc, run); bw.vlc(lc, a - 1); bw.put(1, v < 0 ? 1 : 0); rc = RUN[Math.min(run, 15)]; lc = LEV[Math.min(a, 9)]; run = 0; }
    bw.flush();
  }
  function alpha(bw, A, W, x0, y0, w) {
    let prev = 255, run = -1;
    const diff = cur => { let d = (cur - prev) & 255; if (d >= 248) d -= 256; if (!d || d > 8 || d < -8) { bw.put(1, 1); bw.put(8, d & 255); } else { bw.put(1, 0); bw.put(3, Math.abs(d) - 1); bw.put(1, d < 0 ? 1 : 0); } };
    const runs = () => { if (!run) bw.put(1, 1); else { bw.put(1, 0); bw.put(run < 16 ? 4 : 15, run); } };
    for (let y = 0; y < 16; y++) for (let x = 0; x < w; x++) { const c = A[(y0 + y) * W + x0 + x]; if (run < 0) { diff(c); prev = c; run = 0; } else if (c === prev) run++; else { runs(); diff(c); prev = c; run = 0; } }
    runs(); bw.flush();
  }
  // rgba: straight (not premultiplied) pixels. Returns one encoded frame.
  function frame(rgba, w, h, qs = 3) {
    const mw = Math.ceil(w / 16), mh = Math.ceil(h / 16), W = mw * 16, H = mh * 16, P = [0, 1, 2].map(() => new Float32Array(W * H)), A = new Uint8Array(W * H), q = 4 * qs;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (Math.min(y, h - 1) * w + Math.min(x, w - 1)) * 4, o = y * W + x, a = A[o] = rgba[i + 3], r = a ? rgba[i] : 238, g = a ? rgba[i + 1] : 236, b = a ? rgba[i + 2] : 230; // clear pixels take the paper colour, so edges stay clean
      const Y = .2126 * r + .7152 * g + .0722 * b; P[0][o] = 64 + Y * 876 / 255; P[1][o] = 512 + (b - Y) / 1.8556 * 896 / 255; P[2][o] = 512 + (r - Y) / 1.5748 * 896 / 255;
    }
    const cols = []; for (let x = 0, n = 8; x < mw; x += n) { while (n > mw - x) n >>= 1; cols.push([x, n]); }
    const slices = [], B = new Int32Array(32 * 64);
    for (let my = 0; my < mh; my++) for (const [mx, n] of cols) {
      const bw = new Bits(n * 256 * 12 + 64), len = []; bw.p = 8;
      for (let c = 0; c < 3; c++) {
        const from = bw.p; for (let m = 0; m < n; m++) for (let k = 0; k < 4; k++) { const dx = c ? k >> 1 : k & 1, dy = c ? k & 1 : k >> 1; dct(P[c], W, (mx + m) * 16 + dx * 8, my * 16 + dy * 8, B, (m * 4 + k) * 64, q); }
        plane(bw, B, n * 4); len.push(bw.p - from);
      }
      alpha(bw, A, W, mx * 16, my * 16, n * 16);
      const s = bw.b.slice(0, bw.p); s[0] = 64; s[1] = qs; len.forEach((l, i) => { s[2 + i * 2] = l >> 8; s[3 + i * 2] = l; }); slices.push(s);
    }
    const pic = 8 + slices.length * 2 + slices.reduce((a, s) => a + s.length, 0), out = new Uint8Array(28 + pic), v = new DataView(out.buffer);
    v.setUint32(0, out.length); out.set([105, 99, 112, 102], 4); v.setUint16(8, 20); v.setUint16(10, 1); out.set([111, 100, 100, 100], 12); v.setUint16(16, w); v.setUint16(18, h); out.set([0xC0, 0, 1, 1, 1, 1, 0, 0], 20);
    out[28] = 64; v.setUint32(29, pic); v.setUint16(33, slices.length); out[35] = 3 << 4; let p = 36; for (const s of slices) { v.setUint16(p, s.length); p += 2; } for (const s of slices) { out.set(s, p); p += s.length; }
    return out;
  }
  // frames: encoded frames in order (the same array may repeat to hold a drawing).
  function mov(frames, w, h, fps) {
    const u32 = (...a) => a.flatMap(x => [x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255]), u16 = (...a) => a.flatMap(x => [x >> 8 & 255, x & 255]), s = x => [...x].map(c => c.charCodeAt(0));
    const box = (n, ...a) => { const b = a.flat(); return [...u32(b.length + 8), ...s(n), ...b]; }, n = frames.length, M = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000], size = frames.reduce((a, f) => a + f.length, 0);
    const ftyp = box('ftyp', s('qt  '), u32(0x200), s('qt  ')); let at = ftyp.length + 8; const off = frames.map(f => { const o = at; at += f.length; return o; });
    const entry = box('ap4h', [0, 0, 0, 0, 0, 0], u16(1, 0, 0), s('appl'), u32(0, 0), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), [15, ...s('Apple ProRes 444'.slice(0, 15)), ...Array(16).fill(0)], u16(32, 0xffff), box('colr', s('nclc'), u16(1, 1, 1)));
    const stbl = box('stbl', box('stsd', u32(0, 1), entry), box('stts', u32(0, 1, n, 1)), box('stsc', u32(0, 1, 1, 1, 1)), box('stsz', u32(0, 0, n), u32(...frames.map(f => f.length))), box('stco', u32(0, n), u32(...off)));
    const hdlr = (a, b) => box('hdlr', u32(0), s(a), s(b), u32(0, 0, 0), [0]);
    const minf = box('minf', box('vmhd', u32(1), u16(0, 0, 0, 0)), hdlr('dhlr', 'alis'), box('dinf', box('dref', u32(0, 1), box('alis', u32(1)))), stbl);
    const moov = box('moov', box('mvhd', u32(0, 0, 0, fps, n, 0x10000), u16(256), Array(10).fill(0), u32(...M), Array(24).fill(0), u32(2)),
      box('trak', box('tkhd', u32(15, 0, 0, 1, 0, n, 0, 0), u16(0, 0, 0, 0), u32(...M), u32(w * 65536, h * 65536)), box('mdia', box('mdhd', u32(0, 0, 0, fps, n), u16(0, 0)), hdlr('mhlr', 'vide'), minf)));
    return [ftyp, [...u32(size + 8), ...s('mdat')], ...frames, moov].map(x => x instanceof Uint8Array ? x : new Uint8Array(x));
  }
  return { frame, mov };
})();
if (typeof module !== 'undefined') module.exports = PR;
