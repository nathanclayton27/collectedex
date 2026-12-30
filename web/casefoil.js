// The site's own foil on several cards at once, for the display case: everything is drawn on one hidden surface and copied to where each card stands.
// The patterns are those of the binders (app/foilfx.js). Without WebGL a card is its picture with a soft light on it.
import { picture } from './app/base.js';
import { cells } from './app/cells.js';
import { AREA, FOILFX, foilUniforms, GLOSS, maskedAs, maskOf, signSheet } from './app/foilfx.js';

const SIDE = [1100, 1540], DONE = 0x91B1; // the largest a card is drawn; COMPLETION_STATUS_KHR
const VERTEX = 'attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }', FRAGMENT = `precision highp float; varying vec2 vUv; uniform sampler2D map; uniform vec2 size, at;${FOILFX}${AREA}${GLOSS}
  void main(){ vec2 q = vec2(vUv.x, 1. - vUv.y), p = q * size, e = abs(p - size * .5) - size * .5 + size.x * .046; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - size.x * .046, a = clamp(.5 - d, 0., 1.);
    vec4 t = texture2D(map, vUv); vec3 c = gloss(inked(t, foiled(t.rgb, p, size, at, foilAt(q))), p, size, at); gl_FragColor = vec4(c * a, a); }`;
const canvas = document.createElement('canvas'), on = cells(canvas);
let gl = null, two = false, quick = null, none = null, blank = null, programs = new Map(), open = new Set(), now = null, cards = new Map(), asked = false;

const texture = (unit, put, soft, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); put(); if (soft) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', soft ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', wrap], ['WRAP_T', wrap]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t; };
const upright = on => gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, on), dot = (unit, format, bytes) => texture(unit, () => gl.texImage2D(gl.TEXTURE_2D, 0, format, 1, 1, 0, format, gl.UNSIGNED_BYTE, new Uint8Array(bytes)));
function begin() {
  asked = true; const o = { alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }; two = !!(gl = canvas.getContext('webgl2', o)); gl ??= canvas.getContext('webgl', o); if (!gl) return;
  quick = gl.getExtension('KHR_parallel_shader_compile'); programs = new Map(); open = new Set(); now = null; for (const k of cards.values()) Object.assign(k, { map: null, logo: null, mask: null, sent: null });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); sheets.clear(); blank = dot(2, gl.RGBA, 4); none = dot(3, gl.LUMINANCE, 1);
}
// Phones take the surface away when the page is in the background for long. It's made again when it's needed.
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; }); canvas.addEventListener('webglcontextrestored', begin);

// Programs are built a few at a time, beside the page. Until one is there, the card shows its plain picture.
function program(defines) {
  for (const p of open) if (quick ? gl.getProgramParameter(p.prog, DONE) : performance.now() - p.asked > 60) { open.delete(p); p.ready = true; p.ok = gl.getProgramParameter(p.prog, gl.LINK_STATUS); if (!p.ok) { if (!gl.isContextLost()) console.warn('Foil:', gl.getProgramInfoLog(p.prog)); continue; } gl.useProgram(p.prog); now = p; ['map', 'signs', 'stamp', 'mask'].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(p.prog, k), i)); }
  const head = Object.entries(defines).map(([k, v]) => `#define ${k} ${v}\n`).join(''); let p = programs.get(head);
  if (!p) {
    if (open.size > (quick ? 3 : 0)) return null; const prog = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, head + FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); }
    gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); p = { prog, at: new Map(), ready: false, asked: performance.now() }; programs.set(head, p); open.add(p);
  }
  return p.ready && p.ok ? p : null;
}

// What's known about a card: its picture, first the small one, and what its foil needs.
export function hold(c) {
  let k = cards.get(c.id); if (k) return k; const { stampUrl, defines, ...u } = foilUniforms(c); cards.set(c.id, k = { image: null, n: 0, u, defines, box: u.stampBox });
  if (c.img) picture(c.img).then(i => { if (!k.image) { k.image = i; k.gone = !i; k.n++; } }); else k.gone = true;
  if (stampUrl) picture(stampUrl).then(i => { k.stamp = i; k.n++; }); maskOf(c).then(m => { k.outline = m; k.n++; }); return k;
}
// The large picture, for a card that's near the middle.
export function sharpen(c) { const k = hold(c); if (k.large || !c.big || c.big === c.img) return; k.large = true; picture(c.big).then(i => { if (i) { k.image = i; k.gone = false; k.n++; } else k.large = false; }); }
// Lets go of every card but these: a page that shows many of them, one after the other, would fill a phone's memory (step.js).
export function keep(ids) { for (const [id, k] of cards) if (!ids.has(id)) { cards.delete(id); if (gl) for (const t of [k.map, k.logo, k.mask]) if (t) gl.deleteTexture(t); } }
export const isThere = c => { const k = hold(c); return !!k.image || !!k.gone; };

function send(k) {
  if (k.sent !== k.image) { k.sent = k.image; if (k.map) gl.deleteTexture(k.map); upright(true); k.map = texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k.image), two); upright(false); }
  if (k.stamp && !k.logo) { upright(true); k.logo = texture(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k.stamp), two); upright(false); }
  if (k.outline && !k.mask) k.mask = texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, k.outline.w, k.outline.h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, k.outline.data));
}
// The signs, or the mosaic of the card's type: each is sent once.
const sheets = new Map();
function sheetOf(c) { const s = signSheet(c); if (!sheets.has(s)) { upright(true); sheets.set(s, texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s), true, s.repeats ? gl.REPEAT : undefined)); upright(false); } return sheets.get(s); }
const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
// A card without a picture: its name on a dark one.
function words(g, c, W, H) {
  g.fillStyle = '#242836'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; const line = (text, y, px, font, most = 3) => { g.font = `${px}px ${font}`; const rows = ['']; for (const w of text.split(' ')) { const t = `${rows.at(-1)} ${w}`.trim(); if (g.measureText(t).width > W * .84 && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = t; } rows.slice(0, most).forEach((t, i) => g.fillText(t, W / 2, y + i * px * 1.2, W * .88)); return y + Math.min(most, rows.length) * px * 1.2; };
  const y = line(c.name, H * .42, W * .105, 'Anybody, sans-serif'); g.fillStyle = '#ffffffcc'; line([c.set, c.no].filter(Boolean).join(' · '), y + W * .03, W * .062, "'Hanken Grotesk', sans-serif");
}
// Draws card c on a canvas of w by h pixels of the page, with the light at x, y from its corner. Nothing happens when it would look the same as the last time. Gives true once the foil is on it.
export function paint(to, c, w, h, x, y, ratio = 1) {
  if (!asked) begin(); const k = hold(c); if (!k.image && !k.gone || w < 2) return false; const r = Math.min(ratio, SIDE[0] / w, SIDE[1] / h), W = Math.round(w * r), H = Math.round(h * r);
  if (gl && k.image) send(k); const p = gl && k.image ? program(k.defines) : null, key = [c.id, k.n, W, H, Math.round(x * r), Math.round(y * r), p ? 1 : 0].join(); if (to.key === key) return !!p; to.key = key;
  if (!p) {
    if (to.width !== W || to.height !== H) { to.width = W; to.height = H; } const g = to.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.save(); g.beginPath(); if (g.roundRect) g.roundRect(0, 0, W, H, W * .046); else g.rect(0, 0, W, H); g.clip(); g.imageSmoothingQuality = 'high'; if (k.image) g.drawImage(k.image, 0, 0, W, H); else words(g, c, W, H);
    const s = g.createRadialGradient(x * r, y * r, 0, x * r, y * r, W); s.addColorStop(0, '#ffffff3d'); s.addColorStop(1, '#fff0'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.restore(); return false;
  }
  if (now !== p) { gl.useProgram(p.prog); now = p; }
  bind(0, k.map); bind(1, sheetOf(c)); bind(2, k.logo ?? blank); bind(3, k.mask ?? none);
  const place = n => { if (!p.at.has(n)) p.at.set(n, gl.getUniformLocation(p.prog, n)); return p.at.get(n); }, put = (n, v) => Array.isArray(v) ? gl[`uniform${v.length}fv`](place(n), v) : gl.uniform1f(place(n), v);
  if (p.card !== `${c.id} ${k.n}`) { p.card = `${c.id} ${k.n}`; k.u.stampBox = k.logo ? k.box : [0, 0, 0, 0]; k.u.masked = k.mask ? maskedAs(c) : 0; for (const n in k.u) put(n, k.u[n]); }
  const cell = on.at(to, W, H); gl.viewport(cell.x, cell.y, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(cell.x, cell.y, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); put('size', [W, H]); put('at', [x * r, y * r]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  on.copy(cell);
  if (to.card !== c.id) { to.card = c.id; to.n = 0; } if (++to.n < 5) to.key = ''; return true; // the first ones twice: a surface that has only just started can be black for a moment
}
// The same card upside down under itself, as on glass. CSS fades it out.
export const mirror = (to, from) => on.later(() => {
  const w = Math.round(from.width / 2), h = Math.round(from.height * .15); if (!w || !from.key || to.key === from.key) return; to.key = from.key; if (to.width !== w || to.height !== h) { to.width = w; to.height = h; }
  const g = to.getContext('2d'); g.globalCompositeOperation = 'copy'; g.setTransform(1, 0, 0, -1, 0, h); g.drawImage(from, 0, from.height - h * 2, from.width, h * 2, 0, 0, w, h); g.setTransform(1, 0, 0, 1, 0, 0);
});
