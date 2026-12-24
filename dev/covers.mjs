// node dev/covers.mjs : share images (cover.png, 1200x630) and home page tiles (tile.png), taken from the real tools.
import { open, wait } from './shoot.mjs';
const only = process.argv.slice(2), base = process.env.BASE || 'http://127.0.0.1:8815', act = {
  'split-bill': `document.querySelector('#demo').click()`,
  'scope-creep': `for (const h of ['0.5','1','3','1','3','3']) document.querySelector('.feed button[value="'+h+'"]').click()`, 'nudge-dial': '',
  overflow: `for (const h of [12,10,9,8,7,6]) { document.querySelector('#hrs').value=h; document.querySelector('.yes').click(); await new Promise(r=>setTimeout(r,400)); }`, 'table-town': '', 'word-bill': '', 'gut-coin': '',
  'paper-scrap': `busy=true; draw(view, vctx, 8, 1920, 1080)`, 'clean-scan': `document.querySelector('#demo').click()`, 'any-qr': '', 'every-size': '', 'catalogue-maker': '', 'chat-to-calendar': '', 'tight-cut': '', 'sign-lift': '', 'passport-sheet': '', 'under-kb': '' };
const part = { 'split-bill': '.paper', 'scope-creep': '#cv', 'nudge-dial': '#dial', overflow: '#cv', 'table-town': '#cv', 'word-bill': '.printer', 'gut-coin': '#box', 'paper-scrap': '#view', 'clean-scan': '.work', 'any-qr': '#sign', 'every-size': '#all', 'catalogue-maker': '#book', 'chat-to-calendar': '#leaf', 'tight-cut': '#wave', 'sign-lift': '#sheet', 'passport-sheet': '#sheet', 'under-kb': '#big' };
const q = Object.entries(act).filter(([n]) => !only.length || only.includes(n));
await Promise.all([1, 2, 3].map(async () => { while (q.length) { const [n, a] = q.shift(), c = await open(); await c.size(1200, 630); await c.go(`${base}/tools/${n}/`, 2200); if (a) { await c.js(a); await wait(3200); } await c.shot(`tools/${n}/cover.png`);
  const b = await c.js(`const r=document.querySelector('${part[n]}').getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:Math.min(r.height,630-r.y)}`);
  if (n === 'table-town') { b.x = 390; b.width = 800; b.y = 62; b.height = 566; }
  if (n === 'word-bill' || n === 'split-bill') { b.x -= 22; b.width += 44; b.height -= 4; }
  await c.shot(`tools/${n}/tile.png`, { clip: { ...b, scale: 2 } }); c.close(); } }));
