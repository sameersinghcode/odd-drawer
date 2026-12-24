// node dev/check.mjs <out-dir> [tool ...] : uses every tool in a real browser, desktop and phone, and fails on errors, sideways scroll or any outside request.
import { open, wait } from './shoot.mjs';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert';
const out = process.argv[2], base = process.env.BASE || 'http://127.0.0.1:8815'; mkdirSync(out, { recursive: true });
const use = {
  'split-bill': [`document.querySelector('#demo').click()`, `const each=[...document.querySelectorAll('#res li span:last-child')].map(s=>+s.textContent.replace(/[^\\d.]/g,'')); return Math.abs(each.reduce((a,b)=>a+b,0)-1239)<.001 && document.querySelector('#warn').hidden && decodeURIComponent(document.querySelector('#wa').href).includes('Neha')`],
  'scope-creep': [`for (const h of ['0.5','1','3','1','3','3']) document.querySelector('.feed button[value="'+h+'"]').click()`, `return document.querySelector('#lost').textContent.includes('11.5 hours') && !document.querySelector('#out').hidden`],
  'nudge-dial': [`const d=document.querySelector('#dial'); d.focus(); d.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true})); document.querySelector('#lang').click()`, `return document.querySelector('#msg').textContent.includes('aakhri') && decodeURIComponent(document.querySelector('#wa').href).includes('aakhri')`],
  'table-town': [`const t=document.querySelector('#t'); t.value='Item,Profit\\n'+Array.from({length:60},(_,i)=>'Row '+i+','+(i%9?Math.round(9000/(i+2)):-300)).join('\\n'); t.oninput(); document.querySelector('#night').click()`, `return document.querySelector('#note').textContent.includes('below zero')`],
  overflow: [`for (const h of [12,10,9,8,7,6]) { document.querySelector('#hrs').value=h; document.querySelector('.yes').click(); await new Promise(r=>setTimeout(r,450)); }`, `return document.querySelector('#big').textContent==='30.5 hours over' && balls.every(b=>isFinite(b.x)&&b.x>=0&&b.x<=W) && balls.every(b=>!(b.fits&&b.out)) && balls.filter(b=>b.out).length>=2`],
  'word-bill': [`document.querySelector('#fill').click()`, `return document.querySelectorAll('.it.cut').length>=5 && document.querySelector('#savedRow').style.visibility===''`],
  'gut-coin': [`document.querySelector('#a').value='Take the job'; document.querySelector('#b').value='Stay put'; document.querySelector('.go').click()`, `const hid=getComputedStyle(document.querySelector('.face')).color; const cup=getComputedStyle(document.querySelector('.cup')).transform; return hid==='rgba(0, 0, 0, 0)' && (cup==='none'||cup==='matrix(1, 0, 0, 1, 0, 0)') && !document.querySelector('#hope').hidden`],
};
let bad = 0;
async function run([name, [act, ok], k, w, h]) {
  const c = await open();
  try {
    {
      await c.size(w, h, 1, k === 'phone'); await c.go(`${base}/tools/${name}/`, 500); await c.js('localStorage.clear()');
      c.errors.length = c.urls.length = 0; await c.go(`${base}/tools/${name}/`, 1800); await c.shot(`${out}/${name}-${k}-1.png`);
      await c.js(act); await wait(3200); const works = await c.js(ok), side = await c.js('return document.documentElement.scrollWidth - innerWidth');
      await c.shot(`${out}/${name}-${k}-2.png`); const away = c.urls.filter(u => !u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:'));
      const fail = [!works && 'did not work', side > 0 && `scrolls sideways ${side}px`, c.errors[0], away[0] && 'outside request ' + away[0]].filter(Boolean);
      bad += fail.length; console.log((fail.length ? 'FAIL ' : 'ok   ') + name, k, fail.join(' | '));
    }
  } finally { c.close(); }
}
const only = process.argv.slice(3), queue = Object.entries(use).filter(([n]) => !only.length || only.includes(n)).flatMap(([n, u]) => [[n, u, 'desk', 1280, 800], [n, u, 'phone', 390, 844]]);
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await run(queue.shift()); })); // four browsers at a time
assert.equal(bad, 0);
