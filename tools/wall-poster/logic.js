const Tiles = (() => {
  const EDGE = 8, GLUE = 10; // mm: white border most printers need, and the strip each page shares with the next
  function plan(iw, ih, cols, wide) { const [pw, ph] = wide ? [297, 210] : [210, 297], aw = pw - EDGE * 2, ah = ph - EDGE * 2, W = cols * aw - (cols - 1) * GLUE, H = W * ih / iw, rows = Math.max(1, Math.ceil((H - GLUE) / (ah - GLUE) - 1e-6)), at = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) at.push({ r, c, x: c * (aw - GLUE), y: r * (ah - GLUE), w: aw, h: Math.min(ah, H - r * (ah - GLUE)), name: String.fromCharCode(65 + r) + (c + 1) }); return { pw, ph, W, H, rows, cols, at }; }
  return { plan, EDGE, GLUE };
})();
if (typeof module !== 'undefined') module.exports = Tiles;
