const Only = (() => {
  const MONTHS = { en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), hi: 'जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्तूबर नवंबर दिसंबर'.split(' ') };
  const tidy = (s, n) => [...s.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, n).join('');
  const day = (iso, lang) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso); return m ? `${+m[3]} ${MONTHS[lang][m[2] - 1]} ${m[1]}` : ''; };
  function phrase({ why, who, date, lang }) { why = tidy(why, 60); who = tidy(who, 40); if (!why) return ''; return [lang === 'hi' ? `सिर्फ़ ${why} के लिए` : `Only for ${why}`, who && (lang === 'hi' ? `${who} को दिया` : `given to ${who}`), day(date, lang)].filter(Boolean).join(', '); }
  const SEE = { light: .2, medium: .34, strong: .55 }, TILT = -.42;
  // Letter size: big enough to read, small enough that one full stamp fits across the page. one: width of the stamp at letter size 1.
  const size = (W, H, one) => { const s = Math.min(W, H); return Math.max(s * .019, Math.min(s * .036, s * .8 / one)); };
  // Where each stamp starts, on axes turned by TILT around the middle of the page. Every second row is shifted by half, so no straight strip is free.
  function rows(W, H, fs, wide) {
    const R = Math.hypot(W, H) / 2 + fs, step = fs * 2.9, gap = fs * 1.6, out = [], co = Math.cos(TILT), si = Math.sin(TILT);
    for (let v = -Math.ceil(R / step) * step, n = 0; v <= R; v += step, n++) for (let u = -Math.ceil(R / (wide + gap)) * (wide + gap) - (n % 2 ? (wide + gap) / 2 : 0); u < R; u += wide + gap) {
      const ys = [u, u + wide].map(a => a * si + v * co), xs = [u, u + wide].map(a => a * co - v * si), m = fs * 1.5; if (Math.max(...xs) < -W / 2 - m || Math.min(...xs) > W / 2 + m || Math.max(...ys) < -H / 2 - m || Math.min(...ys) > H / 2 + m) continue; out.push([u, v]);
    }
    return out;
  }
  function stamp(c, W, H, text, see, font) { // c: the page as a picture. Drawn straight into its pixels
    c.save(); c.setTransform(1, 0, 0, 1, W / 2, H / 2); c.rotate(TILT); c.font = font.replace('$', '100px'); const one = c.measureText(text).width / 100, fs = size(W, H, one); c.font = font.replace('$', fs + 'px'); c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = fs * .16; const a = SEE[see];
    for (const [u, v] of rows(W, H, fs, one * fs)) { c.globalAlpha = a * .8; c.strokeStyle = '#fff'; c.strokeText(text, u, v); c.globalAlpha = a; c.fillStyle = '#b0002a'; c.fillText(text, u, v); } c.restore(); return fs;
  }
  const paper = (w, h) => w > h ? [842, 842 * h / w] : [595, 595 * h / w];
  return { phrase, day, size, rows, stamp, paper, SEE, TILT };
})();
if (typeof module !== 'undefined') module.exports = Only;
