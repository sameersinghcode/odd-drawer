let file, info, shape = '9:16', cover = false, pos = .5, sample = true, job = 0, hold = {};
const say = t => ($('#state').textContent = t), vid = $('#vid'), cv = $('#view'), ctx = cv.getContext('2d'), tiny = Files.canvas(2, 2), base = () => file.name.replace(/\.\w+$/, '');
const paint = Media.player({ vid, play: $('#play'), seek: $('#seek'), time: $('#time'), length: () => info?.dur || 0, draw: () => Reel.paint(ctx, (c, ...a) => c.drawImage(vid, ...a), info.w, info.h, cv.width, cv.height, cover, pos, tiny) });
function show() {
  const [W, H] = Reel.size(shape, 540); cv.width = W; cv.height = H; if (!info) return;
  const wide = info.w / info.h > W / H, spare = Math.abs(info.w / info.h - W / H) > .01; $('#move').hidden = !cover || !spare; $('#moveName').textContent = wide ? 'Move left or right' : 'Move up or down'; cv.style.cursor = cover && spare ? 'grab' : ''; cv.style.touchAction = cover && spare ? (wide ? 'pan-y' : 'pan-x') : ''; $('#pos').value = pos; paint();
}
async function use(f, ex) {
  if (!$('#bar').hidden) return say('Still making the last one. Press Stop first.'); say('Opening…');
  try { const i = await Media.open(f); if (!i.v) throw Error('There is no picture in this file.'); if (ex && !sample) return; if (!ex) sample = false; file = f; info = i; pos = .5; vid.pause(); URL.revokeObjectURL(vid.src); vid.src = URL.createObjectURL(f); show(); $('#save').disabled = false; say(ex ? 'This is an example. Choose your own video.' : 'Ready. The video stays on your device.'); } catch (e) { say(e.message); }
}
Files.pick($('#shape'), v => { shape = v; show(); }); Files.pick($('#how'), v => { cover = v === 'fill'; show(); });
$('#pos').oninput = e => { pos = +e.target.value; paint(); };
let from; cv.onpointerdown = e => { if ($('#move').hidden) return; from = { x: e.clientX, y: e.clientY, pos }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (!from) return; const r = cv.getBoundingClientRect(), k = Math.max(r.width / info.w, r.height / info.h), a = info.w * k - r.width, b = info.h * k - r.height; pos = Math.max(0, Math.min(1, from.pos - (a > b ? (e.clientX - from.x) / a : (e.clientY - from.y) / b))); $('#pos').value = pos; paint(); };
cv.onpointerup = cv.onpointercancel = () => (from = null);
$('#save').onclick = async () => {
  const s = $('#save'); if (!$('#bar').hidden) { job++; hold.stop?.(); return; } const me = ++job, [W, H] = Reel.size(shape, Math.min(1080, Math.max(480, Math.min(info.w, info.h)))), out = Files.canvas(W, H), c = out.getContext('2d'), small = Files.canvas(2, 2), t0 = performance.now(), fps = Math.min(60, info.fps || 30), how = cover, where = pos, name = `${base()}-${shape.replace(':', 'x')}.mp4`;
  vid.pause(); $('#bar').hidden = false; $('#bar').value = 0; s.textContent = 'Stop'; hold = {};
  try {
    const codec = await Media.aac(), o = await Media.convert(file, 'mp4', { video: { codec: 'avc', frameRate: fps, bitrate: Reel.rate(W, H, fps, file.size * 8 / info.dur), forceTranscode: true, allowTransformationMetadata: false, processedWidth: W, processedHeight: H, process: x => { Reel.paint(c, (g, ...a) => x.draw(g, ...a), x.displayWidth, x.displayHeight, W, H, how, where, small); return out; } }, audio: { codec, bitrate: 192000 } }, x => { if (me !== job) return hold.stop?.(); $('#bar').value = x; const left = (performance.now() - t0) / 1000 / Math.max(.02, x) * (1 - x); say(`${Math.round(x * 100)}% done${x > .05 ? `, about ${left < 60 ? Math.ceil(left) + ' seconds' : Math.ceil(left / 60) + ' min'} left` : ''}. Keep this page open.`); }, hold);
    if (me !== job) throw Error('cancel'); Files.save(o, name); say(`Saved: ${W} × ${H}, ${Media.size(o.size)}.${info.a && codec !== 'aac' ? ' This browser could only make Opus sound, which some phones do not play. Chrome or Safari is safer.' : ''}`);
  } catch (e) { say(me !== job || /cancel/i.test(e?.name + e?.message) ? 'Stopped.' : e.message || 'That did not work. Try a shorter video.'); }
  $('#bar').hidden = true; s.textContent = 'Download video';
};
vid.onerror = () => { if (vid.src) say('This browser cannot play this video. Try the newest Chrome or Safari.'); }; Files.take($('#file'), ([f]) => use(f), Media.isVideo); show(); Media.example().then(f => sample && use(f, true)).catch(() => say('Choose a video to start.'));
