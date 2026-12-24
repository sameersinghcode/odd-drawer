// A sheet of paper folded along random creases. "k" is how crumpled it is: 1 is a ball, 0 is flat.
const VS = `#version 300 es
in vec2 uv; uniform vec2 paper, frame; uniform float k, spin, zoom; uniform vec4 fold[21]; out vec2 vUv; out vec3 vP;
float tri(float x){ return abs(fract(x) * 2. - 1.) * 2. - 1.; }
void main(){
  vec2 q = uv * paper; vec3 b = vec3(0.);
  for (int a = 0; a < 3; a++) for (int j = 0; j < 7; j++) { vec4 f = fold[a * 7 + j]; b[a] += tri(dot(q, f.xy) + f.z) * f.w; }
  b = b / (.62 + length(b) * .75) * .5; // pull loose corners into a rounder ball
  float e = smoothstep(0., 1., k);
  vec3 p = mix(vec3((uv - .5) * paper, 0.), b, e); p.z += b.y * .9 * k * (1. - k) + b.x * .035;
  float c = cos(spin), s = sin(spin); p.xy = mat2(c, s, -s, c) * p.xy; vP = p; vUv = uv;
  gl_Position = vec4(p.xy * zoom / frame * 2. * (1. + p.z * .18), -p.z * .4, 1.);
}`;
const FS = `#version 300 es
precision highp float; in vec2 vUv; in vec3 vP; uniform sampler2D art; uniform float k; out vec4 o;
void main(){
  vec4 t = texture(art, vec2(vUv.x, 1. - vUv.y)); if (t.a < .5) discard;
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); bool back = !gl_FrontFacing; if (n.z < 0.) n = -n;
  vec3 c = back ? vec3(.93, .92, .885) : t.rgb;
  float l = dot(n, normalize(vec3(-.5, .65, .75))), flatL = .6637, d = l - flatL; float shade = 1. + d * mix(1.5, .75, smoothstep(0., .5, k)) - k * .1 * smoothstep(.2, -.4, vP.z);
  o = vec4(clamp(c * shade + max(d, 0.) * .05, 0., 1.), 1.);
}`;
const N = 150, FPS = 24, HOLD = 2, view = $('#view'), vctx = view.getContext('2d'), glc = document.createElement('canvas'), gl = glc.getContext('webgl2', { alpha: true, antialias: false, preserveDrawingBuffer: true });
let photo, way = 'open', dim = [1920, 1080], seed = 7, start = 0, busy = false, paper = [1, 1], U = {}, art;
const rnd = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9 | 0) >>> 0) / 2 ** 32;
// how crumpled each hand-made drawing is: a ball, a quick opening, then small settles
const KEYS = [1, 1, .97, 1, .9, .74, .56, .4, .27, .17, .1, .055, .03, .012, 0, 0, 0, 0, 0, 0];

function setup() {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); gl.useProgram(p); for (const u of ['paper', 'frame', 'k', 'spin', 'zoom', 'fold']) U[u] = gl.getUniformLocation(p, u);
  const v = [], ix = []; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) v.push(x / N, y / N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = y * (N + 1) + x, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'uv'); const at = gl.getAttribLocation(p, 'uv'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW); gl.enable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
}
function torn(im) { // the photo on paper with a ripped white edge
  const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s = 1500 / Math.max(iw, ih), w = iw * s, h = ih * s, pad = 34, cv = Files.canvas(w + pad * 2, h + pad * 2), c = cv.getContext('2d'), r = rnd(seed * 97 + 5);
  const rip = (inset, rough) => { const pts = [], W = w + pad * 2, H = h + pad * 2, side = (x0, y0, x1, y1, nx, ny) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 7), wave = Array.from({ length: 6 }, (_, i) => [r() * 6.3, (i + 1) * (1.5 + r() * 3), rough / (i + 1.4)]); for (let i = 0; i < n; i++) { const u = i / n; let d = (r() - .5) * rough * .75; for (const [p, f, a] of wave) d += Math.sin(p + u * f * 6.3) * a * .62; d = Math.max(-inset + 2, Math.min(pad, d)); pts.push([x0 + (x1 - x0) * u + nx * d, y0 + (y1 - y0) * u + ny * d]); } }; const a = inset; side(a, a, W - a, a, 0, 1); side(W - a, a, W - a, H - a, -1, 0); side(W - a, H - a, a, H - a, 0, -1); side(a, H - a, a, a, 1, 0); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  c.fillStyle = '#f6f3ea'; rip(16, 13); c.fill(); c.save(); rip(33, 13); c.clip(); c.drawImage(im, pad / 2, pad / 2, w + pad, h + pad); c.restore();
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .05; for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? '#000' : '#fff'; c.fillRect(r() * cv.width, r() * cv.height, 1 + r() * 14, 1.2); } return cv;
}
function dress() {
  art = torn(photo); const m = Math.max(art.width, art.height); paper = [art.width / m, art.height / m]; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const r = rnd(seed), f = []; for (let a = 0; a < 3; a++) for (let j = 0; j < 7; j++) { const t = r() * 6.283, q = [.75, 1.1, 1.7, 2.4, 3.3, 4.6, 6.5][j] * (.8 + r() * .4); f.push(Math.cos(t) * q, Math.sin(t) * q, r(), [.42, .4, .3, .2, .13, .08, .05][j]); }
  gl.uniform4fv(U.fold, new Float32Array(f)); start = performance.now();
}
function draw(cv, ctx, i, W, H) {
  const big = Math.min(2, 4096 / Math.max(W, H)); if (glc.width !== Math.round(W * big) || glc.height !== Math.round(H * big)) { glc.width = Math.round(W * big); glc.height = Math.round(H * big); } if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const list = way === 'open' ? KEYS : [...KEYS].reverse(), k = list[Math.min(i, list.length - 1)], m = Math.min(W, H), fr = [W / m, H / m], zoom = .9 * Math.min(fr[0] / paper[0], fr[1] / paper[1]);
  gl.viewport(0, 0, glc.width, glc.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2f(U.paper, ...paper); gl.uniform2f(U.frame, ...fr); gl.uniform1f(U.k, k); gl.uniform1f(U.zoom, zoom); gl.uniform1f(U.spin, k * 1.1 + (k > .95 ? (i % 2 ? .05 : -.05) : 0)); gl.drawElements(gl.TRIANGLES, N * N * 6, gl.UNSIGNED_INT, 0);
  ctx.clearRect(0, 0, W, H); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(glc, 0, 0, W, H);
}
function loop(now) { if (!busy && photo) { const s = Math.min(1, 1100 / Math.max(...dim)), i = calm ? (way === 'open' ? 19 : 0) : Math.floor((now - start) / 1000 * FPS / HOLD) % 34; if (loop.i !== i + dim + seed + way) { loop.i = i + dim + seed + way; draw(view, vctx, i, Math.round(dim[0] * s), Math.round(dim[1] * s)); } } requestAnimationFrame(loop); }
async function clip() {
  const [w, h] = dim, cv = Files.canvas(w, h), ctx = cv.getContext('2d', { willReadFrequently: true }), out = [], n = KEYS.length; let old = '', last;
  for (let i = 0; i < n; i++) { const key = (way === 'open' ? KEYS : [...KEYS].reverse())[i]; if (key !== old || key > .95) { draw(cv, ctx, i, w, h); last = PR.frame(ctx.getImageData(0, 0, w, h).data, w, h); old = key; } for (let q = 0; q < HOLD; q++) out.push(last); $('#bar').value = (i + 1) / n; await new Promise(r => setTimeout(r)); }
  return new Blob(PR.mov(out, w, h, FPS), { type: 'video/quicktime' });
}
function example() { // a small painted scene, so the page shows something at once
  const cv = Files.canvas(1200, 850), c = cv.getContext('2d'), r = rnd(3), g = c.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#f2683c'); g.addColorStop(1, '#ffd27a'); c.fillStyle = g; c.fillRect(0, 0, 1200, 850); c.fillStyle = '#fff1c9'; c.beginPath(); c.arc(820, 330, 105, 0, 7); c.fill();
  [['#b5476b', 430, 90], ['#6d2f63', 540, 70], ['#331b47', 660, 60]].forEach(([f, y, a], j) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, 850); for (let x = 0; x <= 1200; x += 8) c.lineTo(x, y + Math.sin(x / (170 - j * 30) + j * 2) * a + Math.sin(x / 47 + j) * a * .25); c.lineTo(1200, 850); c.fill(); });
  c.strokeStyle = '#331b47'; c.lineWidth = 5; for (let i = 0; i < 6; i++) { const x = 250 + r() * 380, y = 130 + r() * 150; c.beginPath(); c.moveTo(x - 24, y - 9); c.quadraticCurveTo(x - 10, y - 16, x, y); c.quadraticCurveTo(x + 10, y - 16, x + 24, y - 9); c.stroke(); } return cv;
}
if (!gl) $('#state').textContent = 'This browser cannot draw the paper. Try Chrome, Edge or Safari 15 and newer.';
else { setup(); photo = example(); dress(); requestAnimationFrame(loop); }
const say = t => ($('#state').textContent = t);
Files.take($('#file'), async ([f]) => { try { photo = await Files.picture(f); const a = photo.naturalWidth / photo.naturalHeight, v = a > 1.15 ? '1920x1080' : a < .87 ? '1080x1920' : '1080x1080'; $(`#size button[value="${v}"]`).click(); dress(); say('Looks good? Download the clip.'); } catch (e) { say(e.message); } });
Files.pick($('#way'), v => { way = v; start = performance.now(); }); Files.pick($('#size'), v => { dim = v.split('x').map(Number); start = performance.now(); });
$('#again').onclick = () => { seed++; dress(); }; view.onclick = () => (start = performance.now());
$('#still').onclick = () => art.toBlob(b => Files.save(b, 'paper-scrap.png'));
$('#save').onclick = async () => { busy = true; $('#save').disabled = true; $('#bar').hidden = false; say('Folding every frame…'); try { const b = await clip(); Files.save(b, 'paper-scrap.mov'); say(`Saved: ${(b.size / 1e6).toFixed(0)} MB. Drag it above your video in the timeline.`); } catch (e) { say('That did not work: ' + e.message); } busy = false; $('#save').disabled = false; $('#bar').hidden = true; start = performance.now(); };
