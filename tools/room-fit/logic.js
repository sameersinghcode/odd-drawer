// A room, its doors and the things in it. All in millimetres from the top left corner. A thing is { x, y, w, d, a, flat }: its middle, width, depth and turn in degrees.
const Room = (() => {
  const TOUCH = 8, rad = a => a * Math.PI / 180;
  const corners = t => { const c = Math.cos(rad(t.a)), s = Math.sin(rad(t.a)); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = i * t.w / 2, v = j * t.d / 2; return [t.x + u * c - v * s, t.y + u * s + v * c]; }); };
  const box = p => ({ x0: Math.min(...p.map(q => q[0])), x1: Math.max(...p.map(q => q[0])), y0: Math.min(...p.map(q => q[1])), y1: Math.max(...p.map(q => q[1])) });
  // How deep two shapes without dents run into each other, 0 if they only touch (separating axis test).
  function deep(p, q) { let least = Infinity; for (const s of [p, q]) for (let i = 0; i < s.length; i++) { const a = s[i], b = s[(i + 1) % s.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l, on = z => { const v = z.map(k => k[0] * nx + k[1] * ny); return [Math.min(...v), Math.max(...v)]; }, [a0, a1] = on(p), [b0, b1] = on(q), o = Math.min(a1, b1) - Math.max(a0, b0); if (o <= 0) return 0; least = Math.min(least, o); } return least; }
  // A wall: 0 top, 1 right, 2 bottom, 3 left. at: from its left or top end to the near side of the opening.
  const long = (r, o) => o.wall % 2 ? r.L : r.W, place = (r, o, along, inn) => o.wall === 0 ? [along, inn] : o.wall === 2 ? [along, r.L - inn] : o.wall === 3 ? [inn, along] : [r.W - inn, along];
  const hold = (r, o) => ({ ...o, at: Math.max(0, Math.min(long(r, o) - o.w, o.at)) });
  function swing(r, o) { const n = 12, hinge = o.hinge ? o.at + o.w : o.at, way = o.hinge ? -1 : 1, p = [place(r, o, hinge, 0)]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push(place(r, o, hinge + way * o.w * Math.cos(a), o.w * Math.sin(a) * (o.out ? -1 : 1))); } return p; }
  function gapTo(t, x, y) { const c = Math.cos(rad(t.a)), s = Math.sin(rad(t.a)), u = Math.abs((x - t.x) * c + (y - t.y) * s) - t.w / 2, v = Math.abs((y - t.y) * c - (x - t.x) * s) - t.d / 2; return u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v); }
  // Where a person as wide as the path can go, starting at the doors. on[]: 255 for every square of floor they can cover, less at its edge; reach[]: can they get to each thing?
  function walk(r, things, doors, wide, dist) {
    const cell = Math.max(40, Math.sqrt(r.W * r.L / 40000)), nx = Math.max(1, Math.floor(r.W / cell)), ny = Math.max(1, Math.floor(r.L / cell)), sx = r.W / nx, sy = r.L / ny, half = wide / 2, slack = Math.max(sx, sy) * .75, free = new Uint8Array(nx * ny), seen = new Uint8Array(nx * ny), solid = things.filter(t => !t.flat), todo = []; // slack: a gap exactly as wide as the path must pass, whatever square its middle falls in
    const X = i => (i + .5) * sx, Y = j => (j + .5) * sy; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = X(i), y = Y(j); if (Math.min(x, r.W - x, y, r.L - y) >= half - slack && solid.every(t => gapTo(t, x, y) >= half - slack)) free[j * nx + i] = 1; }
    const doorway = doors.map(o => { const p = place(r, o, o.at + o.w / 2, half); let any = false; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (free[k] && Math.hypot(X(i) - p[0], Y(j) - p[1]) <= Math.max(o.w / 2, slack * 2)) { any = true; if (!seen[k]) { seen[k] = 1; todo.push(k); } } } return any; });
    while (todo.length) { const k = todo.pop(), i = k % nx, j = k / nx | 0; for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) if (a >= 0 && b >= 0 && a < nx && b < ny) { const m = b * nx + a; if (free[m] && !seen[m]) { seen[m] = 1; todo.push(m); } } }
    const reach = things.map(t => { if (t.flat || !doors.length) return true; for (let k = 0; k < seen.length; k++) if (seen[k] && gapTo(t, X(k % nx), Y(k / nx | 0)) <= half + slack * 2) return true; return false; });
    const on = new Uint8Array(nx * ny); if (dist && seen.includes(1)) { const d = dist(seen, nx, ny); for (let k = 0; k < on.length; k++) on[k] = Math.round(255 * Math.max(0, Math.min(1, (half - d[k] * Math.max(sx, sy)) / Math.max(sx, sy) + .5))); } return { nx, ny, on, reach, doorway };
  }
  // Everything worth telling: [{ kind, a, b, by }]. a and b are places in the list of things or openings.
  function check(r, things, openings, wide, dist) {
    const out = [], P = things.map(corners), doors = openings.filter(o => o.kind === 'door').map(o => hold(r, o)); things.forEach((t, i) => { const b = box(P[i]), past = Math.max(-b.x0, -b.y0, b.x1 - r.W, b.y1 - r.L); if (past > TOUCH) out.push({ kind: 'wall', a: i, by: past }); if (t.flat) return; for (let j = 0; j < i; j++) if (!things[j].flat) { const by = deep(P[i], P[j]); if (by > TOUCH) out.push({ kind: 'over', a: j, b: i, by }); } });
    doors.forEach((o, d) => { if (!o.out) { const s = swing(r, o); things.forEach((t, i) => { if (!t.flat && deep(s, P[i]) > TOUCH) out.push({ kind: 'door', a: i, b: d }); }); } }); const w = walk(r, things, doors, wide, dist); w.doorway.forEach((ok, d) => { if (!ok) out.push({ kind: 'shut', b: d }); }); if (w.doorway.some(Boolean)) w.reach.forEach((ok, i) => { if (!ok) out.push({ kind: 'path', a: i }); }); return { out, walk: w };
  }
  // The room left on each side of a thing, to the first thing or wall straight out from it.
  function gaps(r, things, i) {
    const b = box(corners(things[i])), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, g = [{ to: 0, at: cx }, { to: r.W, at: cy }, { to: r.L, at: cx }, { to: 0, at: cy }]; things.forEach((t, k) => { if (k === i || t.flat) return; const p = corners(t), n = p.length;
      for (const [side, along, out] of [[0, 0, 1], [1, 1, 0], [2, 0, 1], [3, 1, 0]]) { const [lo, hi] = along ? [b.y0, b.y1] : [b.x0, b.x1], hits = []; for (let e = 0; e < n; e++) { const q = p[e], s = p[(e + 1) % n], d = s[along] - q[along], f = [0, 1]; if (Math.abs(d) > 1e-9) f.push((lo + 1 - q[along]) / d, (hi - 1 - q[along]) / d); for (const k2 of f) if (k2 >= 0 && k2 <= 1) { const v = q[along] + d * k2; if (v > lo + .9 && v < hi - .9) hits.push([q[out] + (s[out] - q[out]) * k2, v]); } }
        for (const [v, at] of hits) if (side === 0 ? v <= b.y0 + TOUCH && v > g[0].to : side === 1 ? v >= b.x1 - TOUCH && v < g[1].to : side === 2 ? v >= b.y1 - TOUCH && v < g[2].to : v <= b.x0 + TOUCH && v > g[3].to) { g[side].to = v; const o = box(p), l = Math.max(lo, along ? o.y0 : o.x0), h = Math.min(hi, along ? o.y1 : o.x1); g[side].at = l < h ? (l + h) / 2 : at; } } });
    const from = [b.y0, b.x1, b.y1, b.x0]; return g.map((v, k) => ({ ...v, from: from[k], by: Math.max(0, Math.abs(v.to - from[k])) }));
  }
  // Pulls a thing onto a wall or in line with a neighbour when its edge is within reach.
  function snap(r, things, i, reach) {
    const t = things[i], b = box(corners(t)), near = (edges, marks) => { let best = 0, low = reach; for (const e of edges) for (const m of marks) if (Math.abs(m - e) < low) { low = Math.abs(m - e); best = m - e; } return best; }, xs = [0, r.W], ys = [0, r.L]; things.forEach((o, k) => { if (k === i || o.flat || t.flat || o.a % 90) return; const q = box(corners(o)); if (q.y0 < b.y1 + reach && q.y1 > b.y0 - reach) xs.push(q.x0, q.x1); if (q.x0 < b.x1 + reach && q.x1 > b.x0 - reach) ys.push(q.y0, q.y1); });
    return { x: t.x + near([b.x0, b.x1], xs), y: t.y + near([b.y0, b.y1], ys) };
  }
  const turn = a => { a = ((a % 360) + 360) % 360; const q = Math.round(a / 90) * 90; return (Math.abs(a - q) < 7 ? q : Math.round(a / 5) * 5) % 360; }; // straight is easy to find by hand, the rest goes in steps of 5
  function keep(r, t) { const b = box(corners(t)), m = 60; return { x: t.x + Math.max(0, m - b.x1) - Math.max(0, b.x0 - (r.W - m)), y: t.y + Math.max(0, m - b.y1) - Math.max(0, b.y0 - (r.L - m)) }; } // never lost outside the room
  const near = (r, w, x, y) => { const d = [y, r.W - x, r.L - y, x], wall = d.indexOf(Math.min(...d)); return { wall, at: (wall % 2 ? y : x) - w / 2 }; };
  const SCALES = [10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500], scale = (r, w, h) => SCALES.find(s => r.W / s * 72 / 25.4 <= w && r.L / s * 72 / 25.4 <= h) || 0; // 1 to s, on a page area in points
  return { corners, box, deep, place, long, hold, swing, gapTo, walk, check, gaps, snap, turn, keep, near, scale };
})();
if (typeof module !== 'undefined') module.exports = Room;
