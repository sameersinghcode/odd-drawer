const Sizes = (() => {
  const LIST = [['Instagram post', 1080, 1350], ['Instagram square', 1080, 1080], ['Story, Reel, Status', 1080, 1920], ['YouTube thumbnail', 1280, 720], ['X post', 1600, 900], ['X header', 1500, 500], ['Facebook cover', 1640, 624], ['LinkedIn post', 1200, 627], ['LinkedIn banner', 1584, 396], ['Pinterest pin', 1000, 1500], ['WhatsApp photo', 640, 640]];
  // Largest box of shape w:h inside the photo, centred on the focus point (0 to 1) as far as the edges allow.
  function crop(iw, ih, w, h, fx, fy) { const s = Math.min(iw / w, ih / h), cw = w * s, ch = h * s, k = (v, m) => Math.max(0, Math.min(m, v)); return [k(fx * iw - cw / 2, iw - cw), k(fy * ih - ch / 2, ih - ch), cw, ch]; }
  return { LIST, crop, file: n => n.toLowerCase().replace(/[^a-z]+/g, '-') };
})();
if (typeof module !== 'undefined') module.exports = Sizes;
