// A floor or wall, the holes in it and a tile, to every tile and how much of it shows. All in millimetres from the bottom left corner.
const Tile = (() => {
  const MOST = 20000, S = Math.SQRT1_2;
  function clip(p, x0, y0, x1, y1) { // the part of a shape inside a box (Sutherland and Hodgman, 1974)
    for (const [a, s, v] of [[0, 1, x0], [0, -1, x1], [1, 1, y0], [1, -1, y1]]) { const o = []; p.forEach((q, i) => { const r = p[(i + 1) % p.length], d = (q[a] - v) * s, e = (r[a] - v) * s; if (d >= 0) o.push(q); if (d * e < 0) { const t = d / (d - e); o.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); } }); p = o; if (!p.length) break; } return p;
  }
  const area = p => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
  // What is wrong with the sizes, in words. j: { W, H, w, h, gap, holes: [{ name, x, y, w, h }] }
  function faults({ W, H, w, h, gap, holes }) {
    const bad = []; if (!(W > 0 && H > 0)) bad.push('Floor or wall: write both sides, like 3 m or 10 ft.'); if (!(w > 0 && h > 0)) bad.push('Tile: write both sides, like 600 mm or 12 in.'); if (!(gap >= 0)) bad.push('Gap: write a width, like 3 mm. Use 0 for none.'); if (bad.length) return bad;
    if (w < 5 || h < 5) bad.push('Tile: each side must be at least 5 mm.'); else if (gap >= Math.min(w, h)) bad.push('Gap: it must be smaller than the tile.'); else if (W * H / (w * h) > MOST) bad.push(`That is more than ${MOST.toLocaleString('en-IN')} tiles. Check the units, or do one part at a time.`);
    holes.forEach((o, i) => { if (![o.x, o.y].every(v => v >= 0) || !(o.w > 0 && o.h > 0)) bad.push(`${o.name}: fill in all four sizes. Use 0 if it touches the edge.`); else if (o.x + o.w > W + .01 || o.y + o.h > H + .01) bad.push(`${o.name}: it goes past the edge.`); else for (const q of holes.slice(0, i)) if (o.x < q.x + q.w - .01 && q.x < o.x + o.w - .01 && o.y < q.y + q.h - .01 && q.y < o.y + o.h - .01) bad.push(`${o.name}: it lies over ${q.name}.`); });
    return bad;
  }
  // From the middle, either a tile or a joint can sit on the centre line. The one that leaves the wider cut at the edges is used.
  function centre(L, t, g) { const p = t + g, edge = off => { const e = ((L / 2 - off) % p + p) % p; return e < 1 || e > t ? t : e; }; return edge(t / 2 + g) >= edge(g / 2) ? L / 2 - t / 2 : L / 2 + g / 2; }
  function lay({ W, H, w, h, gap, holes, pattern = 'straight', start = 'corner' }) {
    const turn = pattern === 'diagonal', brick = pattern === 'brick', px = w + gap, py = h + gap, mid = start === 'middle', ox = turn ? mid ? W / 2 : 0 : mid ? brick ? W / 2 - w / 2 : centre(W, w, gap) : 0, oy = turn ? mid ? H / 2 : 0 : mid ? centre(H, h, gap) : 0, du = turn && mid ? -w / 2 : 0, dv = turn && mid ? -h / 2 : 0;
    const out = turn ? (u, v) => [ox + (u - v) * S, oy + (u + v) * S] : (u, v) => [ox + u, oy + v], back = turn ? (x, y) => [((x - ox) + (y - oy)) * S, ((y - oy) - (x - ox)) * S] : (x, y) => [x - ox, y - oy];
    const c = [[0, 0], [W, 0], [0, H], [W, H]].map(p => back(...p)), lo = k => Math.min(...c.map(p => p[k])), hi = k => Math.max(...c.map(p => p[k])), full = w * h, slip = Math.min(w, h), tiles = []; let whole = 0, cut = 0, seen = 0, thin = Infinity; // slip: a sliver under about 1 mm is lost in the joint
    for (let j = Math.floor((lo(1) - dv) / py) - 1; j * py + dv < hi(1); j++) for (let i = Math.floor((lo(0) - du) / px) - 1; i * px + du < hi(0); i++) {
      const u = du + (i + (brick && j & 1 ? .5 : 0)) * px, v = dv + j * py, p = clip([out(u, v), out(u + w, v), out(u + w, v + h), out(u, v + h)], 0, 0, W, H); if (p.length < 3) continue;
      const a = area(p), inside = a - holes.reduce((s, o) => s + area(clip(p, o.x, o.y, o.x + o.w, o.y + o.h)), 0); if (inside <= Math.min(slip, full / 50)) continue; const is = inside < full - Math.min(slip, full / 50); seen += inside; if (is) { cut++; if (!turn && a < full - slip) thin = Math.min(thin, ...[0, 1].map(k => Math.max(...p.map(q => q[k])) - Math.min(...p.map(q => q[k])))); } else whole++; tiles.push({ p, cut: is });
    }
    return { tiles, whole, cut, seen, least: Math.ceil(seen / full - 1e-6), thin: thin < Math.min(w, h) - 1 ? thin : null };
  }
  // Every cut tile is a new tile. Nothing is saved by using an offcut twice.
  function buy({ whole, cut }, { spare = 10, box = 0, price = 0 }) { const need = whole + cut, total = Math.ceil(need * (100 + spare) / 100 - 1e-9), boxes = box ? Math.ceil(total / box) : 0, got = box ? boxes * box : total; return { need, total, boxes, got, cost: price ? price * (box ? boxes : total) : 0 }; }
  return { clip, area, faults, centre, lay, buy, MOST };
})();
if (typeof module !== 'undefined') module.exports = Tile;
