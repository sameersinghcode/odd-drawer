const Banner = (() => {
  // one entry for each letter you see, so a Hindi letter keeps its signs. Spaces need no page.
  const letters = s => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : [...s]).filter(x => x.trim());
  // one size for all letters, the biggest at which each one fits. box(l): its width and height at size 100
  const size = (boxes, w, h) => Math.min(...boxes.map(b => Math.min(w / Math.max(b.w, 1), h / Math.max(b.h, 1)))) * 100;
  const pages = (n, per) => Array.from({ length: Math.ceil(n / per) }, (_, p) => Array.from({ length: per }, (_, k) => p * per + k).filter(i => i < n));
  return { letters, size, pages };
})();
if (typeof module !== 'undefined') module.exports = Banner;
