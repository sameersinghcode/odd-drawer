let clips = [], shape = 'first', sample = true, run = null; const R = 48000, say = t => ($('#state').textContent = t), list = $('#clips');
const len = s => s < 60 ? `${s.toFixed(1)} s` : Media.clock(s).replace(/\.\d$/, '');
function show(focus) {
  list.replaceChildren(...clips.map((c, i) => {
    const li = document.createElement('li'), box = document.createElement('div'), p = document.createElement('p'), b = document.createElement('div'); box.className = 'pic'; box.append(c.pic); p.textContent = `${i + 1}. ${c.file.name}`; const s = document.createElement('small'); s.textContent = `${len(c.info.dur)}${c.info.a ? '' : ', no sound'}`; b.className = 'row';
    for (const [t, l, off, f] of [['←', 'Move earlier', !i, () => go(-1)], ['→', 'Move later', i === clips.length - 1, () => go(1)], ['Remove', 'Remove', false, () => { clips.splice(i, 1); show(Math.min(i, clips.length - 1)); }]]) { const x = document.createElement('button'); x.textContent = t; x.ariaLabel = `${l}: clip ${i + 1}`; x.disabled = off || !!run; x.onclick = f; b.append(x); }
    const go = by => { clips = Join.move(clips, i, by); show(i + by); }; li.append(box, p, s, b); return li;
  }));
  if (focus >= 0) (list.children[focus].querySelector('button:not(:disabled)') || list).focus(); $('#save').disabled = clips.length < 2 && !run; if (!clips.length) return ($('#sum').textContent = 'No clips yet'); const p = Join.plan(clips.map(c => c.info), shape); $('#sum').textContent = `${clips.length} ${clips.length === 1 ? 'clip' : 'clips'}, ${len(p.dur)}`; $('#dim').textContent = `One video, ${p.W} × ${p.H}, ${p.fps} frames a second`;
}
async function thumb(i) { const s = new i.m.CanvasSink(i.v, { height: 270, width: Math.max(2, Math.round(270 * i.w / i.h)), fit: 'fill' }), r = await s.getCanvas(Math.min(i.dur / 3, 2)) || await s.getCanvas(await i.v.getFirstTimestamp()), c = Files.canvas(r.canvas.width, r.canvas.height); c.getContext('2d').drawImage(r.canvas, 0, 0); return c; }
async function use(files, ex) {
  if (run) return say('Still joining. Press Stop first.'); say('Opening…'); const bad = [], add = [];
  for (const f of files) try { const i = await Media.open(f); if (!i.v || !(i.dur > 0)) throw 0; const pic = await i.v.computeDuration(); if (i.dur - pic < .5) i.dur = pic; /* sound files are padded a little: end with the picture */ add.push({ file: f, info: i, pic: await thumb(i) }); } catch { bad.push(f.name); }
  if (ex && !sample) return; if (sample && add.length) { clips = []; sample = !!ex; } clips.push(...add); $('#done').hidden = true; $('#clips').hidden = false; show(); say(bad.length ? `Could not open ${bad.join(', ')}. Try MP4, MOV or WebM.` : ex ? 'This is an example. Choose your own videos.' : clips.length < 2 ? 'Now add another clip.' : 'Ready. Put them in order, then join.');
}
async function sound(i, a, b) { // 48 kHz stereo for seconds a to b of a clip, silence where it has none
  const n = Math.round((b - a) * R), out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: R }); if (!i.a) return out; const pad = .1, ac = new OfflineAudioContext(2, n + Math.round(2 * pad * R), R); let any = false;
  for await (const { buffer: x, timestamp: t } of new i.m.AudioBufferSink(i.a).buffers(Math.max(0, a - pad), b + pad)) { any = true; if (x.sampleRate === R) { const at = Math.round((t - a) * R); for (let c = 0; c < 2; c++) { const s = x.numberOfChannels > 2 ? null : x.getChannelData(Math.min(c, x.numberOfChannels - 1)); if (s) { const f = Math.max(0, -at), e = Math.min(s.length, n - at); if (e > f) out.copyToChannel(s.subarray(f, e), c, at + f); } } if (x.numberOfChannels <= 2) continue; } (ac.queue ??= []).push([x, t]); }
  if (!any || !ac.queue) return out; const q = ac.queue, r = q[0][0].sampleRate, from = q[0][1], m = q.reduce((v, [x, t]) => Math.max(v, Math.round((t - from) * r) + x.length), 0), whole = new AudioBuffer({ length: m, numberOfChannels: q[0][0].numberOfChannels, sampleRate: r }); // one buffer before changing the rate, so there are no clicks between pieces
  for (const [x, t] of q) for (let c = 0; c < whole.numberOfChannels; c++) { const at = Math.round((t - from) * r); whole.copyToChannel(x.getChannelData(Math.min(c, x.numberOfChannels - 1)), c, at); }
  const node = ac.createBufferSource(), when = from - a + pad; node.buffer = whole; node.connect(ac.destination); node.start(Math.max(0, when), Math.max(0, -when)); const o = await ac.startRendering(), p = Math.round(pad * R); for (let c = 0; c < 2; c++) out.copyToChannel(o.getChannelData(c).subarray(p, p + n), c); return out;
}
async function make(me) {
  const m = await Media.js(), all = clips.slice(), p = Join.plan(all.map(c => c.info), shape), { W, H, fps } = p, bitrate = Reel.rate(W, H, fps), codec = await Media.aac(), heard = all.some(c => c.info.a); if (bitrate * p.dur / 8 > 1.6e9) throw Error('Together these are too long for a browser. Join fewer clips at a time.');
  if (!await m.canEncodeVideo('avc', { width: W, height: H, bitrate })) throw Error('This browser cannot make MP4 video. Try Chrome or Safari.');
  const cv = Files.canvas(W, H), c = cv.getContext('2d'), tiny = Files.canvas(2, 2), out = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new m.BufferTarget() }), vs = new m.CanvasSource(cv, { codec: 'avc', bitrate, keyFrameInterval: 2 }), as = heard && new m.AudioBufferSource({ codec, bitrate: 192000 }), t0 = performance.now(); out.addVideoTrack(vs, { frameRate: fps }); if (as) out.addAudioTrack(as);
  try {
    await out.start();
    for (const [k, { info }] of all.entries()) {
      const { at, n } = p.list[k], first = await info.v.getFirstTimestamp(), sink = new m.VideoSampleSink(info.v), times = Array.from({ length: n }, (_, f) => Math.max(first, (f + .5) / fps)); let f = 0, drawn = false; // middle of the frame, so rounding never picks the one before
      for await (const x of sink.samplesAtTimestamps(times)) {
        if (me.off) { x?.close(); throw Error('cancel'); } if (as && f % (fps * 4) === 0) { const s = Join.sample(at + f, fps), e = Join.sample(at + Math.min(n, f + fps * 4), fps), z = Join.sample(at, fps); if (e > s) await as.add(await sound(info, (s - z) / R, (e - z) / R)); }
        if (x) { Reel.paint(c, (g, ...a) => x.draw(g, ...a), x.displayWidth, x.displayHeight, W, H, false, .5, tiny); x.close(); drawn = true; } else if (!drawn) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
        await vs.add((at + f) / fps, 1 / fps); f++;
        if (f % 12 === 0) { const d = (at + f) / p.frames, left = (performance.now() - t0) / 1000 / d * (1 - d); $('#bar').value = d; say(`Clip ${k + 1} of ${all.length}, ${Math.round(d * 100)}% done${d > .05 ? `, about ${left < 60 ? Math.ceil(left) + ' seconds' : Math.ceil(left / 60) + ' min'} left` : ''}. Keep this page open.`); await new Promise(r => setTimeout(r)); }
      }
    }
    await out.finalize(); return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), p, note: heard && codec !== 'aac' ? ' This browser could only make Opus sound, which some phones do not play. Chrome or Safari is safer.' : '' };
  } catch (e) { await out.cancel().catch(() => {}); throw e; }
}
$('#save').onclick = async () => {
  if (run) { run.off = true; return; } const me = run = {}; $('#save').textContent = 'Stop'; $('#bar').hidden = false; $('#bar').value = 0; $('#done').hidden = true; show();
  try { const { blob, p, note } = await make(me); Files.save(blob, 'joined.mp4'); URL.revokeObjectURL($('#done').src); $('#done').src = URL.createObjectURL(blob); $('#done').hidden = false; say(`Saved: ${len(p.dur)}, ${Media.size(blob.size)}.${note}`); } catch (e) { say(me.off || /cancel/i.test(e?.name + e?.message) ? 'Stopped.' : /decod/i.test(e?.message) ? 'One of these videos cannot be read by this browser. Try Chrome or Safari.' : e.message || 'That did not work. Try fewer clips.'); }
  run = null; $('#save').textContent = 'Join and download'; $('#bar').hidden = true; show();
};
Files.pick($('#shape'), v => { if (run) return; shape = v; show(); }); Files.take($('#file'), f => use(f), Media.isVideo);
async function made(W, H, fps, secs, hz, art) { // small example clips of different shapes, drawn here
  const m = await Media.js(), cv = Files.canvas(W, H), c = cv.getContext('2d'), out = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new m.BufferTarget() }), vs = new m.CanvasSource(cv, { codec: 'avc', bitrate: 1500000 }); out.addVideoTrack(vs, { frameRate: fps }); let as; if (hz) { as = new m.AudioBufferSource({ codec: await Media.aac(), bitrate: 96000 }); out.addAudioTrack(as); } await out.start();
  if (as) { const n = 44100 * secs, b = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: 44100 }), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = .25 * Math.sin(i / 44100 * hz * 6.2832) * Math.exp(-(i / 44100 % .5) * 5); await as.add(b); } for (let i = 0; i < fps * secs; i++) { art(c, W, H, i / fps); await vs.add(i / fps, 1 / fps); } await out.finalize(); return new File([out.target.buffer], `${secs} seconds.mp4`, { type: 'video/mp4' });
}
(async () => {
  const sun = (c, W, H, t) => { c.fillStyle = '#ffb703'; c.fillRect(0, 0, W, H); c.fillStyle = '#fb5607'; c.beginPath(); c.arc(W / 2, H * (.75 - t * .12), H * .22, 0, 7); c.fill(); c.fillStyle = '#5f0f40'; c.fillRect(0, H * .72, W, H); }, kite = (c, W, H, t) => { c.fillStyle = '#48cae4'; c.fillRect(0, 0, W, H); c.save(); c.translate(W * (.5 + Math.sin(t * 2) * .12), H * .4); c.rotate(.5 + Math.sin(t * 3) * .2); c.fillStyle = '#d00000'; c.fillRect(-W * .16, -W * .16, W * .32, W * .32); c.fillStyle = '#ffd60a'; c.fillRect(-W * .16, -W * .16, W * .16, W * .16); c.restore(); c.fillStyle = '#386641'; c.fillRect(0, H * .84, W, H); }, moon = (c, W, H, t) => { c.fillStyle = '#10002b'; c.fillRect(0, 0, W, H); c.fillStyle = '#fefae0'; c.beginPath(); c.arc(W * (.3 + t * .12), H * .4, H * .17, 0, 7); c.fill(); c.fillStyle = '#7b2cbf'; for (let i = 0; i < 6; i++) c.fillRect(i * W / 6 + 6, H * (.7 - i % 3 * .08), W / 6 - 12, H); };
  const f = [await made(640, 360, 24, 2, 330, sun), await made(360, 640, 30, 3, 0, kite), await made(480, 480, 25, 2, 440, moon)]; if (sample) await use(f.map((x, i) => new File([x], ['sunrise.mp4', 'kite.mp4', 'night.mp4'][i], { type: x.type })), true);
})().catch(() => say('Choose two or more videos to start.'));
