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
// Hands a file from the home page to a tool. It waits in this browser's own storage for a moment, then is removed.
const carry = (() => {
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('odd-drawer', 1); r.onupgradeneeded = () => r.result.createObjectStore('hand'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const act = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('hand', mode), r = f(t.objectStore('hand')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  const put = files => act('readwrite', s => s.put({ files, at: Date.now() }, 'files')), clear = () => act('readwrite', s => s.delete('files')), big = l => l.reduce((n, f) => n + (f.size || 0), 0) > 2e8;
  return {
    clear, // private windows in Safari cannot keep a File, only its bytes
    put: files => put(files).catch(async e => { if (big(files)) throw e; return put(await Promise.all(files.map(async f => ({ name: f.name, type: f.type, lastModified: f.lastModified, bytes: await f.arrayBuffer() })))); }),
    async take() { // in Safari a File stops working once its record is removed, so copy it first. Over 200 MB it stays until the home page is next opened
      const v = await act('readonly', s => s.get('files')), old = !v || Date.now() - v.at > 6e5, keep = !old && big(v.files);
      const files = old ? [] : keep ? v.files : await Promise.all(v.files.map(async f => new File([f.bytes instanceof ArrayBuffer ? f.bytes : await f.arrayBuffer()], f.name, { type: f.type, lastModified: f.lastModified }))); if (!keep) await clear(); return files;
    },
  };
})();
if (location.hash === '#file' && /\/tools\//.test(location.pathname)) addEventListener('load', async () => {
  history.replaceState(null, '', location.pathname); try {
    const files = await carry.take(), i = $('#file'), t = $('textarea'); if (!files.length) return;
    if (i) { const d = new DataTransfer(); for (const f of i.multiple ? files : files.slice(0, 1)) d.items.add(f); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); } else if (t) { t.value = (await files[0].text()).slice(0, 200000); t.dispatchEvent(new Event('input', { bubbles: true })); }
  } catch { /* storage blocked: the tool still opens, and the file can be chosen again */ }
});
// "More tools" under each file tool: the closest ones first.
if (typeof Tools !== 'undefined' && document.body && /\/tools\//.test(location.pathname)) {
  const slug = location.pathname.split('/').filter(Boolean).pop(), me = Tools.ALL.find(t => t.slug === slug);
  if (me) { const kin = Tools.ALL.filter(t => t !== me && t.group !== 'fun').map((t, i) => ({ t, s: (t.group === me.group ? 2 : 0) + (t.takes.some(k => me.takes.includes(k)) ? 1 : 0) - i / 100 })).sort((a, b) => b.s - a.s).slice(0, 4), n = document.createElement('nav'); n.className = 'more'; n.ariaLabel = 'More tools'; const l = document.createElement('span'); l.textContent = 'More tools'; n.append(l, ...kin.map(({ t }) => { const a = document.createElement('a'); a.href = `../${t.slug}/`; a.textContent = t.name; return a; })); const all = document.createElement('a'); all.href = '../../'; all.textContent = 'See all'; n.append(all); document.body.append(n); }
}
