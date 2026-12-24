// Drives a real Chrome over CDP. No dependencies (Node 22+).
// import { open } from './shoot.mjs'
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const BIN = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const live = new Map(); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(1)); process.on('exit', () => live.forEach((dir, p) => { p.kill('SIGKILL'); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 }); } catch {} })); // never leave browsers behind
export const wait = ms => new Promise(r => setTimeout(r, ms));
export async function open() {
  const dir = mkdtempSync(join(tmpdir(), 'ou-')), p = spawn(BIN, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--hide-scrollbars', '--disable-default-apps', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, MAC_CHROMIUM_TMPDIR: dir } });
  live.set(p, dir);
  const base = await new Promise((ok, no) => { let s = ''; p.stderr.on('data', d => { const m = (s += d).match(/ws:\/\/([^/]+)/); if (m) ok(m[1]); }); setTimeout(() => no(Error('Chrome did not start')), 15000); });
  const tab = (await (await fetch(`http://${base}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r => (ws.onopen = r)); let n = 0; const waiting = new Map(), errors = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Network.requestWillBeSent') urls.push(m.params.request.url); };
  const urls = [], send = (method, params = {}) => new Promise((ok, no) => { const id = ++n; waiting.set(id, m => (m.error ? no(Error(method + ': ' + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir }); // without this, test files land in the real Downloads folder
  return {
    send, errors, urls,
    size: (w, h, scale = 1, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile }),
    go: async (u, ms = 900) => { await send('Page.navigate', { url: u }); for (let i = 0; i < 80; i++) { await wait(100); const r = await send('Runtime.evaluate', { expression: `document.readyState==='complete'&&location.href.startsWith(${JSON.stringify(u)})` }); if (r.result.value) break; } await wait(ms); },
    js: async x => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; },
    shot: async (f, o = {}) => writeFileSync(f, Buffer.from((await send('Page.captureScreenshot', { format: 'png', ...o })).data, 'base64')),
    close: () => { p.once('exit', () => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 }); live.delete(p); } catch {} }); p.kill(); },
  };
}
