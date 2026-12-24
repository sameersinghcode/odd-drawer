const Take = (() => {
  const TYPES = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const type = ok => TYPES.find(ok) || ''; // MP4 first; WebM where the browser cannot write MP4
  // Even size, at most 1920 on the long side.
  const size = (w, h) => { const k = Math.min(1, 1920 / Math.max(w, h)), e = v => Math.max(2, Math.round(v * k / 2) * 2); return [e(w), e(h)]; };
  const fit = (w, h, W, H) => { const k = Math.min(W / w, H / h); return [(W - w * k) / 2, (H - h * k) / 2, w * k, h * k]; };
  const bubble = (W, H, where, big = .24) => { const d = Math.round(Math.min(W, H) * big), g = Math.round(d * .16); return { d, x: where[1] === 'l' ? g : W - d - g, y: where[0] === 't' ? g : H - d - g }; }; // where: tl tr bl br
  const rate = (w, h) => Math.round(Math.max(2.5e6, w * h * 30 * .13));
  const phone = (ua, touchMac) => /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || touchMac; // an iPad says it is a Mac
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return { type, size, fit, bubble, rate, phone, clock };
})();
if (typeof module !== 'undefined') module.exports = Take;
