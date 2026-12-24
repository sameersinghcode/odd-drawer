const Pass = (() => {
  // name, width, height in mm. The oval shows roughly where the face goes: top of head and chin, as parts of the height.
  const KINDS = [['India passport, 35 × 45 mm', 35, 45, .08, .84], ['PAN card, 25 × 35 mm', 25, 35, .1, .8], ['US passport, US and Indian visa, 2 × 2 inch', 50.8, 50.8, .14, .74], ['UK and Schengen, 35 × 45 mm', 35, 45, .1, .83], ['Stamp size, 20 × 25 mm', 20, 25, .1, .8]], PAPER = { '4x6': [101.6, 152.4], a4: [210, 297] };
  // As many photos as fit, paper turned whichever way holds more. All in mm.
  function layout(paper, w, h, gap = 1.5, edge = 3) { const [a, b] = PAPER[paper], fit = (W, H) => { const nx = Math.floor((W - edge * 2 + gap) / (w + gap)), ny = Math.floor((H - edge * 2 + gap) / (h + gap)); return { W, H, nx, ny, x: (W - nx * (w + gap) + gap) / 2, y: (H - ny * (h + gap) + gap) / 2 }; }, p = fit(a, b), q = fit(b, a), l = q.nx * q.ny > p.nx * p.ny ? q : p, at = []; for (let j = 0; j < l.ny; j++) for (let i = 0; i < l.nx; i++) at.push([l.x + i * (w + gap), l.y + j * (h + gap)]); return { W: l.W, H: l.H, at }; }
  return { KINDS, layout };
})();
if (typeof module !== 'undefined') module.exports = Pass;
