// The site's own foil for several cards at once, for "Which one is yours?" (finder.js): everything is drawn on one hidden surface and copied to where a card stands.
// The patterns are those of app/foilfx.js. Without WebGL a card is its picture with a soft light on it, and where it's foil a rainbow without a pattern.
import { lazy } from './get.js';
import { AREA, FOILFX, GLOSS, foilUniforms, maskedAs, maskOf, patternOf, signSheet } from './app/foilfx.js';
import { picture } from './app/base.js';
import { cells } from './app/cells.js';
import { foilClip } from './foil.js';

const SIDE = [1100, 1540], VERTEX = 'attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }', FRAGMENT = `#define LOUD
  precision highp float; varying vec2 vUv; uniform sampler2D map; uniform vec2 size, at;${FOILFX}${AREA}${GLOSS}
  void main(){ vec2 q = vec2(vUv.x, 1. - vUv.y), p = q * size, e = abs(p - size * .5) - size * .5 + size.x * .046; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - size.x * .046, a = clamp(.5 - d, 0., 1.);
    vec4 t = texture2D(map, vUv); vec3 c = gloss(inked(t, foiled(t.rgb, p, size, at, foilAt(q))), p, size, at); gl_FragColor = vec4(c * a, a); }`;

// How much stronger than on the site's cards the foil is here, [more of it, silver on top or gray under it], since one has to see in a small picture where it is and what's in it. It depends on what's printed over it: foil hardly shows on white and on black.
// pattern: the foil's (foilfx.js), sign: 1 there's one large ball or symbol in it, 2 many balls.
function loudOf(image, { kind, box = [.08, .1, .92, .5] } = {}, pattern, sign) {
  const [l, t, r, b] = kind === 'reverse' ? [.08, .6, .92, .92] : kind === 'full' ? [.05, .05, .95, .95] : box, n = 8, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d', { willReadFrequently: true }), W = image.naturalWidth || image.width, H = image.naturalHeight || image.height; g.imageSmoothingQuality = 'high';
  let d; try { g.drawImage(image, l * W, t * H, (r - l) * W, (b - t) * H, 0, 0, n, n); d = g.getImageData(0, 0, n, n).data; } catch { return [1.2, 0, .5]; } let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  const light = sum / (n * n * 255), dark = Math.max(0, Math.min(1, (.46 - light) / .26)), smooth = pattern === 'plain'; // a mirror without a rainbow is hard to tell from a card that's only lit: brighter where the light is, darker where it isn't
  return [/^(window|frame)$/.test(kind) ? (/^(ice|web)$/.test(pattern) ? 1 : kind === 'frame' ? 1.4 : 1.8 + .9 * Math.max(0, Math.min(1, (light - .42) / .25))) : smooth ? 2.4 : sign === 2 ? 1.9 : 1.1, .34 * dark - (sign === 1 ? .34 * Math.max(0, Math.min(1, (light - .66) / .14)) : smooth ? .2 * (1 - dark) : 0), light];
}
// The scans of old holos have the dots of their foil on them. Where a version isn't foil there, they'd tell somebody it is. So what's brighter than all around it and smaller than such a dot goes down to its surroundings, in the picture but not on
// the Pokémon: that's printed solid, there are none. area: the holo's own (foil.js), outline: the Pokémon's (foilfx.js: maskOf)
const SPOT = .011; // how far from its middle to its edge the largest of these dots is, in card widths
function plainer(image, area, outline) {
  const W = image.naturalWidth || image.width, H = image.naturalHeight || image.height, cv = document.createElement('canvas'), [l, t, r, b] = area.box, rim = .008; cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0);
  const x = Math.round((l + rim) * W), y = Math.round((t + rim) * H), w = Math.round((r - rim) * W) - x, h = Math.round((b - rim) * H) - y, all = g.getImageData(x, y, w, h), d = all.data, R = Math.max(2, Math.round(W * SPOT)), n = w * h, now = new Float32Array(n), one = new Float32Array(n), low = new Float32Array(n), at = area.at ?? area.box, badge = area.badge;
  // Goes along every row (across) or column with a window of R to each side: its darkest (-1) or brightest (1) value, or the mean of all (0)
  const run = (from, to, across, what) => { const n = across ? w : h, lines = across ? h : w, step = across ? 1 : w, next = across ? w : 1; for (let l = 0; l < lines; l++) for (let p = 0, a = l * next; p < n; p++) { const lo = Math.max(0, p - R), hi = Math.min(n - 1, p + R); let v = what ? from[a + p * step] : 0; for (let k = lo, q = a + lo * step; k <= hi; k++, q += step) { const x = from[q]; if (!what) v += x; else if (what > 0 ? x > v : x < v) v = x; } to[a + p * step] = what ? v : v / (hi - lo + 1); } };
  const keep = new Float32Array(n); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (x + i) / W, v = (y + j) / H, a = (u - at[0]) / (at[2] - at[0]), c = (v - at[1]) / (at[3] - at[1]); let k = outline && a >= 0 && a < 1 && c >= 0 && c < 1 ? outline.data[Math.floor(c * outline.h) * outline.w + Math.floor(a * outline.w)] / 255 : 0; if (area.subject === 'foil') k = 1 - k;
    if (badge && (badge.at === 'top' ? v < badge.strip + rim || u < badge.x + rim && v < badge.y + rim : u < badge.x + rim && v > badge.y - rim)) k = 1; keep[j * w + i] = k; }
  for (let c = 0; c < 3; c++) { for (let i = 0; i < n; i++) now[i] = d[i * 4 + c]; run(now, one, true, -1); run(one, low, false, -1); run(low, one, true, 1); run(one, low, false, 1); run(low, one, true, 0); run(one, low, false, 0); for (let i = 0; i < n; i++) d[i * 4 + c] = keep[i] * now[i] + (1 - keep[i]) * Math.min(now[i], low[i] + 6); }
  g.putImageData(all, x, y); return cv;
}

// Such a scan with the stamps of its version, src: its address with them (stamps.js). First the dots go off, then the stamps go on: the other way round they'd go with the dots, or be smeared
async function flat(src, { area }, outline) {
  const [scan, stamps] = src.split('#v='), image = await picture(scan); if (!image) return null; let cv; try { cv = plainer(image, area, outline); } catch { return picture(src); } // a picture that can't be read stays as it is
  if (stamps) try { const { stampOn } = await lazy(() => import('./stamps.js')); if (!await stampOn(cv, stamps, picture)) return picture(src); } catch { return picture(src); } return cv;
}

// The same without WebGL, for small pictures: a rainbow where the card is foil, and what's large behind its words or all over it. x, y: the light; L, T, w, h: where the card is on g
function simply(g, c, { fxa }, light, x, y, L, T, w, h) {
  if (!c.area || c.area.kind === 'none') return; const far = (x + y) * .6, rainbow = g.createLinearGradient(L - w + far, T, L + far, T + h * .6); for (let i = 0; i < 13; i++) rainbow.addColorStop(i / 12, `hsl(${i * 60} 90% 66% / .62)`);
  g.beginPath(); [...foilClip(c.area).matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g)].forEach(([, a, b], i) => g[i ? 'lineTo' : 'moveTo'](L + a / 100 * w, T + b / 100 * h)); g.save(); g.clip('evenodd'); g.globalCompositeOperation = 'overlay'; g.fillStyle = rainbow; g.fillRect(L, T, w, h); g.restore();
  if (patternOf(c) !== 'parallel') return; const [i, kind] = fxa, put = (x, y, s) => g.drawImage(signSheet(), i % 8 * 128 + 16, Math.floor(i / 8) * 128 + 16, 96, 96, L + (x - s / 2) * w, T + (y - s / 2) * w, s * w, s * w); // as big as in foilart.js
  g.globalCompositeOperation = light > .6 ? 'difference' : 'screen'; g.globalAlpha = light > .6 ? .28 : .42; if (kind > .5) put(.5, kind > 1.5 ? .945 : .949, i < 9.5 ? .421 : kind > 1.5 ? .470 : .484); else for (let r = -4; r < 4; r++) for (let n = -1; n < 6; n++) put(.204 + n * .1985, .803 + r * .1967, (n + r) % 2 ? .185 : .109); g.globalAlpha = 1;
}

// painter() → { paint, end }. One at a time; end() gives the graphics card everything back.
export function painter() {
  const surface = document.createElement('canvas'), on = cells(surface), ratio = Math.min(devicePixelRatio || 1, 2);
  let gl = surface.getContext('webgl2', { alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }), now = null, none, blank; surface.addEventListener('webglcontextlost', () => { gl = null; });
  const quick = gl?.getExtension('KHR_parallel_shader_compile'), DONE = 0x91B1, programs = new Map(), open = new Set(), kept = new Map();
  // Programs are built a few at a time, beside the page. Until one is there, the card shows its plain picture.
  function program(defines) {
    for (const p of open) if (quick ? gl.getProgramParameter(p.prog, DONE) : performance.now() - p.asked > 60) { open.delete(p); p.ready = true; p.ok = gl.getProgramParameter(p.prog, gl.LINK_STATUS); if (!p.ok) { if (!gl.isContextLost()) console.warn('Foil:', gl.getProgramInfoLog(p.prog)); continue; } gl.useProgram(p.prog); now = p; ['map', 'signs', 'stamp', 'mask'].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(p.prog, k), i)); }
    const head = Object.entries(defines).map(([k, v]) => `#define ${k} ${v}\n`).join(''); let p = programs.get(head);
    if (!p) { if (open.size > (quick ? 3 : 0)) return null; const prog = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, head + FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); } gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); p = { prog, at: new Map(), ready: false, asked: performance.now() }; programs.set(head, p); open.add(p); }
    return p.ready && p.ok ? p : null;
  }
  const texture = (unit, put, soft, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); put(); if (soft) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', soft ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', wrap], ['WRAP_T', wrap]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t; };
  const upright = (unit, image) => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); const t = texture(unit, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image), true, image.repeats ? gl.REPEAT : undefined); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return t; };
  if (gl) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    blank = texture(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)));
    none = texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array(1)));
  }
  // The signs in a card's foil: the energy symbols, the mosaic of its type or the balls of its set
  const sheets = new Map(), sheetOf = c => { const s = signSheet(c); if (!sheets.has(s)) sheets.set(s, upright(1, s)); return sheets.get(s); };
  // A card's picture, the outline of what's in it and, on reverse holos of 2004 to 2007, the set's logo. near: the large picture as well, once it's needed.
  function hold(c, near) {
    let k = kept.get(c.id); if (!k) {
      kept.set(c.id, k = { image: null }); const { stampUrl, defines, ...u } = foilUniforms(c); Object.assign(k, { defines, u, box: u.stampBox }); u.stampBox = [0, 0, 0, 0];
      k.show = image => { if (!image || k.fine && image !== k.fine) return; k.image = image; k.loud = loudOf(image, c.area, patternOf(c), patternOf(c) !== 'parallel' ? 0 : k.u.fxa[1] > .5 ? 1 : 2); k.n = (k.n ?? 0) + 1; if (!gl) return; if (k.map) gl.deleteTexture(k.map); k.map = upright(0, image); };
      const outline = c.flat && maskOf(c.flat).catch(() => null); k.get = async src => c.flat ? flat(src, c.flat, await outline) : picture(src); k.get(c.img).then(k.show);
      maskOf(c).then(m => { if (!m || !gl) return; k.mask = texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, m.w, m.h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, m.data)); u.masked = maskedAs(c); k.open = 1 - m.data.reduce((s, x) => s + x, 0) / m.data.length / 255; k.n = (k.n ?? 0) + 1; }).catch(() => {});
      if (stampUrl) picture(stampUrl).then(i => { if (!i || !gl) return; k.logo = upright(2, i); u.stampBox = k.box; k.n = (k.n ?? 0) + 1; });
    }
    if (near && !k.asked && c.big && c.big !== c.img) { k.asked = true; k.get(c.big).then(i => { if (i) { k.fine = i; k.show(i); } }); }
    return k;
  }
  // Draws card c on a canvas of w by h CSS pixels, with the light at x, y from its corner. zoom: how large the card is in it, 1 is as wide as the canvas; look: which point of the card is in the middle.
  // Nothing happens when it would look the same as the last time. Gives true once the foil is on it.
  // strong: more foil than there is (loudOf).
  function paint(canvas, c, w, h, x, y, { zoom = 1, look = [.5, .5], strong = false } = {}) {
    const k = hold(c, zoom > 1.5 || w > 200); if (!k.image || w < 2) return false; const r = Math.min(ratio, SIDE[0] / w, SIDE[1] / h), W = Math.round(w * r), H = Math.round(h * r), full = Math.round(W * zoom), tall = zoom === 1 ? H : Math.round(full * 88 / 63), L = zoom === 1 ? 0 : full < W ? (W - full) >> 1 : Math.round(Math.min(0, Math.max(W - full, W / 2 - look[0] * full))), T = zoom === 1 ? 0 : tall < H ? (H - tall) >> 1 : Math.round(Math.min(0, Math.max(H - tall, H / 2 - look[1] * tall)));
    const p = gl && k.map ? program(k.defines) : null, key = [c.id, k.n, W, H, L, T, full, Math.round(x * 2), Math.round(y * 2), p ? 1 : 0, strong ? 1 : 0].join(); if (canvas.key === key) return !!p; canvas.key = key;
    if (!p) { if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } const g = canvas.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.save(); g.beginPath(); g.roundRect(L, T, full, tall, full * .046); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(k.image, L, T, full, tall); const s = g.createRadialGradient(x * r, y * r, 0, x * r, y * r, W); s.addColorStop(0, '#ffffff3d'); s.addColorStop(1, '#fff0'); g.fillStyle = s; g.fillRect(0, 0, W, H);
      if (!gl && strong) simply(g, c, k.u, k.loud[2], x * r, y * r, L, T, full, tall);
      g.restore(); return false; }
    if (now !== p) { gl.useProgram(p.prog); now = p; }
    [[0, k.map], [1, k.signs ??= sheetOf(c)], [2, k.logo ?? blank], [3, k.mask ?? none]].forEach(([i, t]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    const place = n => { if (!p.at.has(n)) p.at.set(n, gl.getUniformLocation(p.prog, n)); return p.at.get(n); }, put = (n, v) => Array.isArray(v) ? gl[`uniform${v.length}fv`](place(n), v) : gl.uniform1f(place(n), v);
    if (p.card !== c.id + k.n) { p.card = c.id + k.n; for (const n in k.u) put(n, k.u[n]); } put('loud', strong ? k.loud.slice(0, 2) : [1, 0]); put('masked', strong && k.open < .3 ? 0 : k.u.masked); // a Pokémon that fills nearly the whole picture leaves too little foil around it to see that it's there
    const cell = on.at(canvas, W, H); gl.viewport(cell.x + L, cell.y + H - T - tall, full, tall); gl.enable(gl.SCISSOR_TEST); gl.scissor(cell.x, cell.y, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); put('size', [full, tall]); put('at', [x * r - L, y * r - T]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    on.copy(cell);
    if (canvas.card !== c.id) { canvas.card = c.id; canvas.n = 0; } if (++canvas.n < 5) canvas.key = ''; return true; // the first ones twice: a surface that has only just started can be black for a moment
  }
  return { paint, foil: () => !!gl, end() { if (gl) on.run(); const g = gl; gl = null; kept.clear(); sheets.clear(); g?.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
