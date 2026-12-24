// Photos to a film: which photos show at a moment, and which part of each. Every photo keeps moving at one steady speed, through the joins too, so nothing starts, stops or jumps.
const Film = (() => {
  const FPS = 30, ZOOM = 1.09, TITLE = 3, END = .8, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  // n photos of secs each, a title first if asked. The film is exactly n x secs long, plus the title.
  function plan(n, secs, title) { const head = title ? TITLE : 0, join = Math.min(.9, secs * .3), dur = head + n * secs; return { n, secs, head, join, dur, frames: Math.round(dur * FPS) }; }
  // What to draw at t, bottom layer first: [{ i, u, a }]. i: photo, -1 for the title. u: how far through its movement, 0 to 1. a: how solid.
  function layers(p, t) {
    const first = p.head ? -1 : 0, at = i => i < 0 ? 0 : p.head + i * p.secs, i = t < p.head ? -1 : Math.min(p.n - 1, Math.floor((t - p.head) / p.secs + 1e-9)), show = (k, a) => ({ i: k, u: clamp((t - at(k)) / ((k < 0 ? p.head : p.secs) + p.join), 0, 1), a }), since = t - at(i);
    return i > first && since < p.join ? [show(i - 1, 1), show(i, soft(since / p.join))] : [show(i, 1)];
  }
  const dark = (p, t) => soft((t - (p.dur - END)) / END); // fades to black at the very end
  // How much of a photo is left if it fills the frame. Under half, the whole photo is shown instead unless the person says otherwise.
  const kept = (w, h, W, H) => Math.min(w / h / (W / H), W / H / (w / h));
  // The part of a w by h photo that fills a W by H frame around the focus point, at the widest and at the closest. Both have the frame's own shape, so nothing is stretched, and stay inside the photo.
  function windows(w, h, W, H, [fx, fy]) { const k = Math.max(W / w, H / h), box = z => { const a = W / k / z, b = H / k / z; return [clamp(fx * w - a / 2, 0, w - a), clamp(fy * h - b / 2, 0, h - b), a, b]; }; return { far: box(1), near: box(ZOOM) }; }
  const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  // The window inside a canvas that holds only the widest part, drawn ZOOM times larger than the frame. Every other photo moves the other way.
  function view(win, W, H, u, i) { const k = W * ZOOM / win.far[2], near = [(win.near[0] - win.far[0]) * k, (win.near[1] - win.far[1]) * k, W, H], far = [0, 0, W * ZOOM, H * ZOOM]; return mix(far, near, i % 2 ? 1 - u : u); }
  function fit(w, h, W, H, u, i) { const k = Math.min(W / w, H / h) * (.93 + .07 * (i % 2 ? 1 - u : u)); return [(W - w * k) / 2, (H - h * k) / 2, w * k, h * k]; }
  const move = (a, i, j) => { const r = [...a]; if (j < 0 || j >= a.length) return r; r.splice(j, 0, ...r.splice(i, 1)); return r; };
  return { FPS, ZOOM, plan, layers, dark, kept, windows, view, fit, move };
})();
if (typeof module !== 'undefined') module.exports = Film;
