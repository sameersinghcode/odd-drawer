// Small helpers every tool shares. Nothing here talks to a network.
const $ = (s, r = document) => r.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('ou:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ou:' + k, JSON.stringify(v)); } catch { /* private mode: works, just not saved */ } },
};
async function copyText(text, btn) {
  const old = btn.dataset.label ??= btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
  catch { btn.textContent = 'Copy blocked: select the text'; }
  clearTimeout(btn._t); btn._t = setTimeout(() => (btn.textContent = old), 1800);
}
// Canvas that stays sharp and follows its CSS size.
function fitCanvas(cv, onSize) {
  const ctx = cv.getContext('2d');
  const go = () => {
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); onSize?.(w, h);
  };
  new ResizeObserver(go).observe(cv); go();
  return ctx;
}
