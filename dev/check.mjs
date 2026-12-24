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
  'paper-scrap': [`document.querySelector('#size button').click(); document.querySelector('#save').click(); for (let i=0;i<200&&!window.lastSaved;i++) await new Promise(r=>setTimeout(r,100))`, `return lastSaved.name==='paper-scrap.mov' && lastSaved.blob.size>3e6`],
  'clean-scan': [`document.querySelector('#demo').click(); document.querySelector('#save').click(); for (let i=0;i<100&&!window.lastSaved;i++) await new Promise(r=>setTimeout(r,100))`, `const o=document.querySelector('#out'),d=o.getContext('2d').getImageData(0,0,o.width,o.height).data; let w=0; for(let i=0;i<d.length;i+=4) if(d[i]>235&&d[i+2]>235) w++; return lastSaved.name==='scan.pdf' && w/(d.length/4)>.85 && Math.abs(pages[0].c[0][0]-.175)<.02`],
  'any-qr': [`document.querySelector('#f-id').value='test@upi'; document.querySelector('#f-id').oninput(); document.querySelector('#png').click(); await new Promise(r=>setTimeout(r,600))`, `return lastSaved.name==='upi-qr.png' && !document.querySelector('#pdf').disabled`],
  'every-size': [`document.querySelector('#save').click(); for (let i=0;i<100&&!window.lastSaved;i++) await new Promise(r=>setTimeout(r,100))`, `return lastSaved.name==='photo-every-size.zip' && lastSaved.blob.size>2e5`],
  'catalogue-maker': [`document.querySelector('#num').value='9876543210'; sample=false; document.querySelector('#per button:last-child').click(); show(); await new Promise(r=>setTimeout(r,400)); document.querySelector('#save').click(); for (let i=0;i<100&&!window.lastSaved;i++) await new Promise(r=>setTimeout(r,100))`, `const t=await lastSaved.blob.text(); return document.querySelectorAll('#book canvas').length===1 && t.split('wa.me/919876543210').length===5`],
  'chat-to-calendar': [`const m=document.querySelector('#msg'); m.value='Lunch 28 Dec 2027 1:30pm at Haveli'; m.oninput(); document.querySelector('#ics').click()`, `const t=await lastSaved.blob.text(); return t.includes('SUMMARY:Lunch at Haveli') && t.includes('TRIGGER:-PT60M') && document.querySelector('#day').textContent==='28' && document.querySelector('#goog').href.includes('Lunch')`],
  'tight-cut': [`document.querySelector('#gap button:last-child').click(); document.querySelector('#save').disabled=false; document.querySelector('#save').click()`, `return lastSaved.name==='recording-tight.wav' && parts.length===6 && document.querySelector('#was').textContent==='0:24' && document.querySelector('#is').textContent==='0:15'`],
  'sign-lift': [`document.querySelector('#save').click(); await new Promise(r=>setTimeout(r,500))`, `const o=document.querySelector('#out'),d=o.getContext('2d').getImageData(0,0,o.width,o.height).data; let clear=0; for(let i=3;i<d.length;i+=4) if(!d[i]) clear++; const k=clear/(d.length/4); return lastSaved.name==='signature.png' && o.width>800 && k>.8 && k<.98`],
  'passport-sheet': [`document.querySelector('#pdf').click(); await new Promise(r=>setTimeout(r,800))`, `const t=await lastSaved.blob.text(); return one.width===413 && one.height===531 && lay.at.length>=8 && /MediaBox\\[0 0 (432 288|288 432)\\]/.test(t)`],
  'under-kb': [`await new Promise(r=>setTimeout(r,1500)); document.querySelector('#w').value=300; document.querySelector('#h').value=400; document.querySelector('#lim button').click(); await new Promise(r=>setTimeout(r,1200)); document.querySelector('#save').click()`, `const im=await createImageBitmap(lastSaved.blob); return lastSaved.blob.size<=20000 && lastSaved.blob.size>9000 && im.width===300 && im.height===400`],
};
let bad = 0;
async function run([name, [act, ok], k, w, h]) {
  const c = await open();
  try {
    {
      await c.size(w, h, 1, k === 'phone'); await c.go(`${base}/tools/${name}/`, 500); await c.js('localStorage.clear()');
      c.errors.length = c.urls.length = 0; await c.go(`${base}/tools/${name}/`, 1800); await c.shot(`${out}/${name}-${k}-1.png`);
      await c.js(act); await wait(/lastSaved/.test(ok) ? 300 : 3200); const works = await c.js(ok), side = await c.js('return document.documentElement.scrollWidth - innerWidth');
      await c.shot(`${out}/${name}-${k}-2.png`); const away = c.urls.filter(u => !u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:'));
      const fail = [!works && 'did not work', side > 0 && `scrolls sideways ${side}px`, c.errors[0], away[0] && 'outside request ' + away[0]].filter(Boolean);
      bad += fail.length; console.log((fail.length ? 'FAIL ' : 'ok   ') + name, k, fail.join(' | '));
    }
  } finally { c.close(); }
}
const only = process.argv.slice(3), queue = Object.entries(use).filter(([n]) => !only.length || only.includes(n)).flatMap(([n, u]) => [[n, u, 'desk', 1280, 800], [n, u, 'phone', 390, 844]]);
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await run(queue.shift()); })); // four browsers at a time
assert.equal(bad, 0);
