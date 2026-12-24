const Form = (() => {
  const LINE = 1.6; // height of a line of text, in letter sizes
  const today = d => [d.getDate(), d.getMonth() + 1].map(n => String(n).padStart(2, '0')).join('/') + '/' + d.getFullYear();
  // Where the letters stand inside the line box: the same sum a browser does for a text field.
  const base = (size, up, down) => (size * LINE - up - down) / 2 + up;
  // Text put down with a tap sits on the spot: x where it starts, y so the tap is through the middle of small letters.
  const drop = (kind, x, y, size) => kind === 'text' ? { x, y: y - size * LINE * .52 } : { x: x - size / 2, y: y - size / 2 };
  const keep = (it, w, h, W, H) => ({ x: Math.max(-w * .3, Math.min(W - Math.min(w, 12), it.x)), y: Math.max(-h * .3, Math.min(H - h * .6, it.y)) }); // never lost off the page
  const size = s => Math.max(5, Math.min(120, s));
  // A photo becomes a page: A4 wide or tall, as high as the photo needs.
  const sheet = (w, h) => w > h ? [842, 842 * h / w] : [595, 595 * h / w];
  return { LINE, today, base, drop, keep, size, sheet };
})();
if (typeof module !== 'undefined') module.exports = Form;
