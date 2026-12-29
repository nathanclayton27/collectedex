// The site's own foil for many cards at once, for the foil room (foils.js): everything is drawn on one hidden surface and copied to where it stands.
// The patterns are those of app/foilfx.js. Without WebGL a card is its picture with a soft light on it.
import { AREA, FOILFX, GLOSS, foilUniforms, maskedAs, maskOf, signSheet } from './app/foilfx.js';
import { picture } from './app/base.js';
import { cells } from './app/cells.js';

const SIDE = [1100, 1540], ratio = Math.min(devicePixelRatio || 1, 2), surface = document.createElement('canvas'), on = cells(surface);
let gl = surface.getContext('webgl2', { alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); surface.addEventListener('webglcontextlost', () => { gl = null; });
const quick = gl?.getExtension('KHR_parallel_shader_compile'), DONE = 0x91B1;
const VERTEX = 'attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }', FRAGMENT = `precision highp float; varying vec2 vUv; uniform sampler2D map; uniform vec2 size, at;${FOILFX}${AREA}${GLOSS}
  void main(){ vec2 q = vec2(vUv.x, 1. - vUv.y), p = q * size, e = abs(p - size * .5) - size * .5 + size.x * .046; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - size.x * .046, a = clamp(.5 - d, 0., 1.);
    vec4 t = texture2D(map, vUv); vec3 c = gloss(inked(t, foiled(t.rgb, p, size, at, foilAt(q))), p, size, at); gl_FragColor = vec4(c * a, a); }`;
const programs = new Map(), open = new Set(); let now = null;
// Programs are built one at a time beside the page (first: this one doesn't wait for its turn). Until one is there, the card shows its plain picture.
function program(defines, first) {
  for (const p of open) if (quick ? gl.getProgramParameter(p.prog, DONE) : performance.now() - p.asked > 60) { open.delete(p); p.ready = true; p.ok = gl.getProgramParameter(p.prog, gl.LINK_STATUS); if (!p.ok) { if (!gl.isContextLost()) console.warn('Foil:', gl.getProgramInfoLog(p.prog)); continue; } gl.useProgram(p.prog); now = p; ['map', 'signs', 'stamp', 'mask'].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(p.prog, k), i)); }
  const head = Object.entries(defines).map(([k, v]) => `#define ${k} ${v}\n`).join(''); let p = programs.get(head);
  if (!p) { if (open.size && !first) return null; const prog = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, head + FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); } gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); p = { prog, at: new Map(), ready: false, asked: performance.now() }; programs.set(head, p); open.add(p); }
  return p.ready ? p.ok ? p : false : null;
}
function texture(unit, put, soft, wrap = gl.CLAMP_TO_EDGE) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); put(); if (soft) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', soft ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', wrap], ['WRAP_T', wrap]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t; }
const image = (unit, i) => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); const t = texture(unit, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i), true, i.repeats ? gl.REPEAT : undefined); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return t; };
let noStamp, noMask; const sheets = new Map(), sheetOf = c => { const s = signSheet(c); if (!sheets.has(s)) sheets.set(s, image(1, s)); return sheets.get(s); }; // the signs, or the mosaic of the card's type
if (gl) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  noStamp = texture(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))); noMask = texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array(1)));
}
// news.with(): something has come that makes a card look different. foils(): whether this browser can draw them.
export const news = { with() {} }, foils = () => !!gl;
const kept = new Map(), large = [];
// A card's picture, its foil, the logo stamped on it and where its Pokémon has no foil, each as it comes. again: counts what's new, so it's drawn once more.
function hold(c) {
  let k = kept.get(c.id); if (k) return k; kept.set(c.id, k = { image: null, again: 0 }); const { stampUrl, defines, ...u } = foilUniforms(c); Object.assign(k, { defines, u: { ...u, stampBox: [0, 0, 0, 0] } });
  picture(c.img).then(i => { if (!i) { k.gone = true; return; } k.image ??= i; if (gl && !k.map) k.map = image(0, i); k.again++; news.with(); });
  if (stampUrl) picture(stampUrl).then(i => { if (i && gl) { k.stamp = image(2, i); k.u.stampBox = u.stampBox; k.again++; news.with(); } });
  maskOf(c).then(m => { if (!m || !gl) return; k.mask = texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, m.w, m.h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, m.data)); k.u.masked = maskedAs(c); k.again++; news.with(); });
  return k;
}
// The large picture, for a card that's shown large. The last four stay on the graphics card.
export function sharpen(c) {
  const k = hold(c); if (k.sharp || !c.big || c.big === c.img) return; k.sharp = true;
  picture(c.big).then(i => { if (!i) return; k.image = i; if (gl) { if (k.map) gl.deleteTexture(k.map); k.map = image(0, i); large.push(c); if (large.length > 4) { const old = kept.get(large[0].id); gl.deleteTexture(old.map); kept.delete(large.shift().id); } } k.again++; news.with(); });
}
// True when there's no picture to draw.
export const lacks = c => !!kept.get(c.id)?.gone;
// Draws card c on a canvas of w by h CSS pixels. full: how wide the card is in it; look: which point of the card is in the middle; x, y: the light, from the card's own corner. first: it's the one people look at.
// Nothing happens when it would look the same as the last time. Gives true once the foil is on it.
export function paint(canvas, c, { w, h, full = w, look = [.5, .5], x, y, first }) {
  const k = hold(c); if (!k.image || w < 2) return false; const r = Math.min(ratio, SIDE[0] / w, SIDE[1] / h), W = Math.round(w * r), H = Math.round(h * r), wide = full * r, tall = wide * 88 / 63, L = Math.round(W / 2 - look[0] * wide), T = Math.round(H / 2 - look[1] * tall);
  const p = gl && k.map ? program(k.defines, first) : false, key = [c.id, k.again, W, H, L, T, Math.round(wide), Math.round(x * 2), Math.round(y * 2), p ? 1 : 0].join(); if (canvas.key === key) return !!p; canvas.key = key;
  if (!p) { if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } const g = canvas.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.save(); g.beginPath(); if (g.roundRect) g.roundRect(L, T, wide, tall, wide * .046); else g.rect(L, T, wide, tall); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(k.image, L, T, wide, tall); const s = g.createRadialGradient(L + x * r, T + y * r, 0, L + x * r, T + y * r, W); s.addColorStop(0, '#ffffff3d'); s.addColorStop(1, '#fff0'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.restore(); return false; }
  if (now !== p) { gl.useProgram(p.prog); now = p; }
  for (const [unit, t] of [[0, k.map], [1, sheetOf(c)], [2, k.stamp ?? noStamp], [3, k.mask ?? noMask]]) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  const place = n => { if (!p.at.has(n)) p.at.set(n, gl.getUniformLocation(p.prog, n)); return p.at.get(n); }, put = (n, v) => Array.isArray(v) ? gl[`uniform${v.length}fv`](place(n), v) : gl.uniform1f(place(n), v);
  if (p.card !== `${c.id} ${k.again}`) { p.card = `${c.id} ${k.again}`; for (const n in k.u) put(n, k.u[n]); }
  const cell = on.at(canvas, W, H); gl.viewport(cell.x + L, cell.y + H - T - Math.round(tall), Math.round(wide), Math.round(tall)); gl.enable(gl.SCISSOR_TEST); gl.scissor(cell.x, cell.y, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); put('size', [Math.round(wide), Math.round(tall)]); put('at', [x * r, y * r]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  on.copy(cell);
  if (canvas.card !== c.id) { canvas.card = c.id; canvas.n = 0; } if (++canvas.n < 5) canvas.key = ''; return true; // the first ones a few times: a surface that has only just started can be black for a moment
}
