let notes = [], sample = true, run = null, level = true, gap = .5; const say = t => ($('#state').textContent = t), list = $('#list'), STEP = 20;
const total = () => Notes.plan(notes.map(n => n.info.dur), gap);
function old() { $('#done').hidden = true; URL.revokeObjectURL($('#done').src); $('#done').removeAttribute('src'); }
function show(focus) {
  list.replaceChildren(...notes.map((n, i) => {
    const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), au = document.createElement('audio'), row = document.createElement('div'); b.textContent = n.file.name; s.textContent = Notes.clock(n.info.dur); au.controls = true; au.preload = 'none'; au.src = n.url; au.ariaLabel = 'Listen to ' + n.file.name; row.className = 'row';
    const go = by => { notes = Notes.move(notes, i, by); old(); show(i + by); }; for (const [t, l, off, f] of [['↑', 'Move up', !i, () => go(-1)], ['↓', 'Move down', i === notes.length - 1, () => go(1)], ['Remove', 'Remove', false, () => { URL.revokeObjectURL(n.url); notes.splice(i, 1); old(); show(Math.min(i, notes.length - 1)); }]]) { const x = document.createElement('button'); x.textContent = t; x.ariaLabel = `${l}: ${n.file.name}`; x.disabled = off || !!run; x.onclick = f; row.append(x); }
    li.append(b, s, au, row); return li;
  }));
  if (focus >= 0) list.children[focus].querySelector('button:not(:disabled)')?.focus(); $('#save').disabled = !run && (!notes.length || sample); $('#sort').hidden = notes.length < 2; $('#sort').disabled = !!run; $('#sum').textContent = notes.length ? `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}, ${Notes.clock(total().dur)}` : 'No notes yet';
}
const byName = (a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true });
async function use(files, ex) {
  if (run) return say('Still joining. Press Stop first.'); if (!ex) say('Opening…'); const bad = [], add = [];
  for (const f of files) try { const info = await Media.open(f); if (!info.a) throw Error('no sound in it'); if (!(info.dur > 0)) throw Error('it is empty'); if (!await info.a.canDecode()) throw Error('this browser cannot read this kind of sound'); add.push({ file: f, info, url: URL.createObjectURL(f) }); } catch (e) { bad.push(`${f.name} (${/^(no sound|it is|this browser)/.test(e.message) ? e.message : 'not a sound file that opens here'})`); }
  if (ex && !sample) return; if (sample) { notes.forEach(n => URL.revokeObjectURL(n.url)); notes = []; sample = !!ex; } notes.push(...add.sort(byName)); old(); show(); say(bad.length ? `Left out: ${bad.join(', ')}. Try MP3, M4A or WAV, or another browser.` : ex ? 'This is an example. Add your own voice notes.' : 'Put them in order, then join.');
}
async function make(me) {
  const m = await Media.js(); await Media.mp3(); const all = notes.slice(), p = total(), R = Notes.R, two = (await Promise.all(all.map(n => n.info.a.getNumberOfChannels()))).some(c => c > 1), ch = two ? 2 : 1, bitrate = two ? 160000 : 96000, work = p.n * (level ? 1.4 : 1); if (bitrate / 8 * p.dur > 1.5e9) throw Error('Together these are too long for a browser. Join fewer at a time.');
  const out = new m.Output({ format: new m.Mp3OutputFormat(), target: new m.BufferTarget() }), as = new m.AudioBufferSource({ codec: 'mp3', bitrate }); out.addAudioTrack(as); let did = 0; const tick = async (n, k, t) => { did += n; if (me.off) throw Error('cancel'); $('#bar').value = did / work; say(`${t} ${k + 1} of ${all.length}, ${Math.min(99, Math.round(did / work * 100))}% done. Keep this page open.`); await new Promise(r => setTimeout(r)); };
  const put = async (l, r) => { const b = new AudioBuffer({ length: l.length, numberOfChannels: ch, sampleRate: R }); b.copyToChannel(l, 0); if (two) b.copyToChannel(r, 1); await as.add(b); };
  try {
    await out.start(); for (const [k, n] of all.entries()) {
      const { n: len, at } = p.list[k], piece = async (s, e) => { try { return await Media.sound(n.info, s / R, e / R); } catch { throw Error(`${n.file.name} stops being readable at ${Notes.clock(s / R)}. Remove it, or save it again in another app.`); } };
      if (level && !n.loud) { const w = Notes.meter(); for (let s = 0; s < len; s += STEP * R) { const e = Math.min(len, s + STEP * R), b = await piece(s, e); w.push(b.getChannelData(0), b.getChannelData(1)); await tick((e - s) * .4, k, 'Measuring'); } n.loud = w.end(); } else if (level) did += len * .4;
      const g = level ? Notes.gain(n.loud) : 1; for (let s = 0; s < len; s += STEP * R) { const e = Math.min(len, s + STEP * R), b = await piece(s, e), l = b.getChannelData(0), r = b.getChannelData(1); if (level) for (const d of [l, r]) for (let i = 0; i < d.length; i++) d[i] = Notes.soft(d[i] * g); await put(l, r); await tick(e - s, k, 'Joining'); }
      const rest = (p.list[k + 1]?.at ?? p.n) - at - len; if (rest > 0) await put(new Float32Array(rest), new Float32Array(rest));
    } await out.finalize(); return { blob: new Blob([out.target.buffer], { type: 'audio/mpeg' }), dur: p.dur };
  } catch (e) { await out.cancel().catch(() => {}); throw e; }
}
$('#save').onclick = async () => {
  if (run) { run.off = true; return; } if (sample || !notes.length) return; const me = run = {}; old(); $('#save').textContent = 'Stop'; $('#bar').hidden = false; $('#bar').value = 0; show();
  try { const { blob, dur } = await make(me); Files.save(blob, 'joined-notes.mp3'); $('#done').src = URL.createObjectURL(blob); $('#done').hidden = false; say(`Saved: ${Notes.clock(dur)}, ${Media.size(blob.size)}.`); } catch (e) { say(me.off ? 'Stopped.' : e.message || 'That did not work. Try fewer notes.'); }
  run = null; $('#save').textContent = 'Join and download'; $('#bar').hidden = true; show();
};
$('#sort').onclick = () => { notes.sort(byName); old(); show(); }; Files.pick($('#gap'), v => { if (run) return; gap = +v; old(); show(); }); Files.pick($('#level'), v => { if (run) return; level = !!v; old(); }); Files.take($('#file'), f => use(f), f => Media.is(f) || /\.(amr|3gp|wma|oga|aiff?|caf)$/i.test(f.name));
{ const wav = (secs, hz, vol) => { const R = 16000, n = R * secs, v = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, R, true); v.setUint32(28, R * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) { const t = i / R, u = t * 3 % 1; v.setInt16(44 + i * 2, 32767 * vol * Math.min(1, u * 30) * Math.exp(-u * 4) * Math.sin(6.2832 * hz[Math.floor(t * 3) % hz.length] * t), true); } return v.buffer; };
  use([['1 morning.wav', 6, [262, 330, 392, 523], .5], ['2 on the bus.wav', 9, [294, 349, 440], .08], ['3 last thing.wav', 4, [392, 330, 262], .3]].map(([n, ...a]) => new File([wav(...a)], n, { type: 'audio/wav' })), true).catch(() => say('Add voice notes to start.')); }
