const Mix = (() => {
  // vad: how sure the listener is, 0 to 1, that someone speaks in each hundredth of a second. Returns the stretches of speech in seconds. Gaps between words are bridged, clicks are ignored.
  function speech(vad, sure = .6, gap = .7, least = .12) { const o = []; for (let i = 0; i < vad.length; i++) { if (vad[i] < sure) continue; const l = o.at(-1), t = i / 100; if (l && t - l[1] <= gap) l[1] = t + .01; else o.push([t, t + .01]); } return o.filter(([a, b]) => b - a >= least); }
  // How loud the new sound may be at time t: down before the first word, back up after the last.
  const DOWN = .35, UP = .8, LOW = .25;
  const quiet = (t, parts) => { let g = 1; for (const [a, b] of parts) { const v = t < a ? (a - t) / DOWN : t > b ? (t - b - .15) / UP : 0; if (v < g) g = Math.max(0, v); } return LOW + (1 - LOW) * g * g * (3 - 2 * g); };
  const fade = (t, end, secs) => secs ? Math.max(0, Math.min(1, (end - t) / secs)) : t < end ? 1 : 0;
  // Which bits of a sound of length len fill seconds a to b: [from, to, where it goes].
  function bits(a, b, len, again) { const o = []; if (!(len > 0)) return o; for (let t = a; t < b - 1e-6;) { const k = Math.floor(t / len + 1e-9); if (k && !again) break; const s = Math.max(0, t - k * len), e = Math.min(len, s + b - t); if (e - s < 1e-6) break; o.push([s, e, t]); t += e - s; } return o; }
  // Song level next to a voice: at 1 both are equally loud. With no voice to match, the usual level for phones.
  const match = (own, song, level) => Number.isFinite(song) ? level * Math.min(16, 10 ** (((Number.isFinite(own) ? Math.max(-40, own) : -16) - song) / 20)) : 1;
  const film = codec => /^vp/.test(codec) ? 'webm' : 'mp4'; // the same picture, in a file that phones expect it in
  return { speech, quiet, fade, bits, match, film, LOW };
})();
if (typeof module !== 'undefined') module.exports = Mix;
