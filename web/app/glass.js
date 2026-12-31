// The binder's pages in 3D: clear sheets that bend as they turn, and foil on every card that answers to one light.
// It draws only the open pages, on a canvas between the backdrop and the page's own elements, which stay on top as click targets.
// One unit is one pixel, and the camera looks the way CSS perspective does, so both line up exactly.
import { script } from '../get.js';
import { $, $$, app, calm, clamp, dlg, inPocket, limit, phone, picture, S, store } from './base.js';
import { bendAt, covers } from './bend.js';
import { beside } from './beside.js';
import { byId } from './data.js';
import { badgePicture, symbolsOf } from './symbols.js';
import { cardsOn, faceOf, sides, turning } from './engine.js';
import { fullOf, pacer } from './pace.js';
import { under } from './under.js';
import { resting } from './through.js';
import { onRing, shape } from './rings.js';
import { rings3d } from './rings3d.js';
import { strip } from './later.js';
import { AREA, FOILFX, foilUniforms, GLOSS, maskedAs, maskOf, signSheet } from './foilfx.js';

import { rest } from './base.js';
const THREE_URL = new URL('../vendor/three-r128.min.js', import.meta.url).href, DEPTH = 1700;
let T, gl, cam, scene, pivot, root, W = 0, H = 0, bx = 0, by = 0, hinge = 0, ratio = 1, pace = pacer(1), loading, failed = false, off = store.get('3d', true) === false;
let cover = null, pages = [], jobs = [], rings = null, side = null, kept = null, on = false, call = 0, view = null, last = 0, moved = 0, posed = '', ticket = 0, stale = 2, drawn = 0, drew = false; // stale: how many frames have to be drawn, whatever happens
const near = { x: 0, y: 0, tx: 0, ty: 0, t: -1e9 }, share = { light: { value: null }, eye: { value: null }, from: { value: null } };

// ── shaders ──
const HEAD = `
  precision highp float;
  uniform vec3 light, eye; uniform float veil, pair; varying vec2 vUv; varying vec3 vP, vN, vT; varying float vS;
  bool rear(){ return dot(vN, eye - vP) < 0.; } // pair: a page with another one on its back, which shows what's seen from there
  float down(float a, float b, float x){ return 1. - smoothstep(b, a, x); }
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 hue(float h, float s, float l){ vec3 k = clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); return l + s * (k - .5) * (1. - abs(2. * l - 1.)); }
  float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`;
// A page is a strip fixed at the spine: th0 is its angle there, kap how much it bends on the way out, gap the distance from the spine.
const BEND = `
  uniform float th0, kap, W, gap, pageH, back, lift, turned; uniform vec4 rect; uniform vec3 slid; varying vec2 vUv; varying vec3 vP, vN, vT, vL; varying float vY, vS; // slid: how far it has slid along the rings (rings.js)
  void main(){
    vec2 off = (vec2(uv.x, 1. - uv.y) - .5) * rect.zw, cs = vec2(cos(turned), sin(turned)), at = rect.xy + rect.zw * .5 + vec2(off.x * cs.x - off.y * cs.y, off.x * cs.y + off.y * cs.x); vY = at.y; // turned: for a card that doesn't lie straight
    vUv = uv; float side = back > .5 ? -1. : 1., xv = at.x, s = vS = (back > .5 ? W - xv : xv) + gap, th = th0 + kap * s / (W + gap);
    vec3 p = abs(kap) < .002 ? vec3(s * cos(th0), 0., s * sin(th0)) : vec3((W + gap) / kap * (sin(th) - sin(th0)), 0., (W + gap) / kap * (cos(th0) - cos(th)));
    p.y = pageH * .5 - at.y; p += slid;
    vec3 n = vec3(-sin(th), 0., cos(th)) * side, t = vec3(cos(th), 0., sin(th)) * side * cs.x - vec3(0., cs.y, 0.);
    vL = p + n * lift; vec4 w = modelMatrix * vec4(vL, 1.); vP = w.xyz; vN = mat3(modelMatrix) * n; vT = mat3(modelMatrix) * t;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// A card: its picture, its foil (foilfx.js) and a gloss, all lit from where the light stands over the card.
const CARD = HEAD + 'uniform sampler2D map;' + FOILFX + AREA + GLOSS + `
  uniform float ready, ghost, tuck; uniform vec2 size; varying float vY;
  #if FX == 0
  // An empty pocket of a page that turns (opens) is a window: the card behind it lies on the page underneath and stays there (through.js). So follow the line from the eye (from, in the book's own space)
  // through this point down to that page. below: a small picture of it (paint); lies: where it begins, how wide and how high it is. own: how much of what the pocket shows at rest is still to be seen.
  uniform sampler2D below; uniform float opens, own; uniform vec3 from, lies; uniform vec4 rect; varying vec3 vL;
  vec4 through(){
    vec2 q = from.xy + (vL.xy - from.xy) * (from.z - 1.8) / (from.z - vL.z), at = vec2(q.x - lies.x, lies.z * .5 - q.y), u = at / lies.yz, o = (at - rect.xy) / rect.zw;
    float d = box((o - .5) * size, size * .5, size.x * .046), px = fwidth(d) + .001; vec4 b = texture2D(below, vec2(u.x, 1. - u.y)) * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5);
    return mix(b, vec4(mix(vec3(.10), texture2D(map, vec2(o.x, 1. - o.y), 3.1).rgb, ready), 1.) * ready * (1. - smoothstep(-px, px * .2, d)), own);
  }
  #endif
  void main(){
    if (vS < veil || tuck > 0. && vY > tuck || pair > .5 && rear()) discard; // under the page that turns; tucked in
    vec2 s = vec2(vUv.x, 1. - vUv.y), p = s * size; float r = size.x * .046, d = box(p - size * .5, size * .5, r), px = fwidth(d) + .001, a = 1. - smoothstep(-px, px * .2, d); fxK = clamp(1. / fwidth(p.x), .3, 3.);
    if (a < .02) discard;
    vec3 N = normalize(vN), Tn = normalize(vT), V = normalize(eye - vP); bool front = dot(N, V) > 0.; if (!front) { N = -N; Tn = -Tn; }
    vec3 B = cross(N, Tn), to = light - vP, c; vec2 at = p + vec2(dot(to, Tn), -dot(to, B)); float there = ready;
    #if FX == 0
    if (opens > .5) { vec4 w = through(); if (w.a < .004) discard; there = w.a; c = w.rgb / w.a; a = 1. - smoothstep(0., px, d); } else
    #endif
    if (front) { vec4 t = texture2D(map, vUv, ghost * 3.1); t.rgb = mix(vec3(.10), t.rgb, ready); c = inked(t, foiled(t.rgb, p, size, at, foilAt(s))); }
    else c = mix(hue(dot(p + 2.88 * clamp(at / size, -.6, 1.6) * size, vec2(.927, .375)) / size.x * .37, .75, .80), vec3(1.), .25) * .80;
    c = gloss(c, p, size, at);
    // A clear coat that glints when the page bends.
    vec3 Hv = normalize(normalize(to) + V); c += pow(max(dot(N, Hv), 0.), 220.) * .16 + down(1.4, 0., abs(d + 1.)) * .10;
    if (tuck > 0.) c *= mix(1., .62, smoothstep(tuck - size.y * .15, tuck, vY));
    a *= there;
    if (ghost > .5) { c = mix(c * .82, vec3(1.), .2); a *= .6; } // the card behind an empty slot
    gl_FragColor = vec4(c, a);
  }`;
// A dashed line just outside a card someone doesn't have. Part of the scene, so it bends and leans with the card. Finer where the cards are small (thin).
const DASH = HEAD + `
  uniform vec2 size; uniform float room, thin;
  void main(){
    if (vS < veil || pair > .5 && rear()) discard; vec2 p = vUv * size, c = p - size * .5, b = size * .5 - room; float d = box(c, b, (size.x - room * 2.) * .046), px = fwidth(d) + .001, on = 1. - smoothstep(.55 * thin, .55 * thin + px * 1.3, abs(d - 2.2 * thin)), every = 7.5 * thin;
    vec2 q = abs(c) - b; float along = q.x > q.y ? c.y : c.x, w = fwidth(along) / every, f = abs(fract(along / every) - .5); on *= 1. - smoothstep(.29 - w, .29 + w, f);
    if (on < .02) discard; gl_FragColor = vec4(1., 1., 1., on * .86);
  }`;
// The shadow of a card that lies on another one.
const CAST = HEAD + `
  uniform vec2 size; uniform float room, tuck, ready; varying float vY;
  void main(){
    if (vS < veil || vY > tuck) discard; float d = box((vUv - .5) * size, size * .5 - room, (size.x - room * 2.) * .046), a = 1. - smoothstep(-room * .3, room, d);
    if (a < .01) discard; gl_FragColor = vec4(0., 0., 0., a * a * .62);
  }`;
const FLAT = HEAD + `
  uniform sampler2D map; void main(){ vec4 c = texture2D(map, vUv); if (vS < veil || c.a < .01 || rear()) discard; gl_FragColor = c; }`;
// A card as it's seen through an empty pocket, for the small picture of a page.
const LAID = HEAD + `
  uniform sampler2D map; uniform float ready, ghost, tuck; uniform vec2 size; varying float vY;
  void main(){
    if (tuck > 0. && vY > tuck) discard; vec2 p = vUv * size; float d = box(p - size * .5, size * .5, size.x * .046), px = fwidth(d) + .001, a = (1. - smoothstep(-px, px * .2, d)) * ready * (ghost > .5 ? .5 : 1.); // ghost: seen through two pockets
    gl_FragColor = vec4(mix(vec3(.10), texture2D(map, vUv, 2.1).rgb, ready) * a, a); // half as large as on the screen, so one step less gives the same blur
  }`;
const SHEET = HEAD + `
  uniform float back, hole, holeAt, cast_; uniform vec2 size, pitch, cells; uniform vec4 grid, spot; uniform sampler2D shade;
  void main(){
    vec2 p = vec2(vUv.x, 1. - vUv.y) * size; float e = box(p - size * .5, size * .5, 7.); if (e > .5 || vS < veil) discard;
    float in_ = back > .5 ? size.x - p.x : p.x, strip = step(in_, size.x * .07), h = length(vec2(in_ - holeAt, (fract(p.y / size.y / .36 + .1111) - .5) * .36 * size.y)) - hole * .5; // three holes along the spine, at 14, 50 and 86%
    vec3 N = normalize(vN), V = normalize(eye - vP); if (dot(N, V) < 0.) { if (pair > .5) discard; N = -N; } // the other side of the same page draws it
    vec3 Hv = normalize(normalize(light - vP) + V), Rf = reflect(-V, N); float hit = pow(max(dot(N, Hv), 0.), 34.);
    float g = dot(p / size, vec2(.93, .37)) / 1.3, a = g < .3 ? mix(.17, .06, g / .3) : g < .62 ? mix(.06, .10, (g - .3) / .32) : mix(.10, .04, (g - .62) / .38);
    float line = down(1.5, .2, abs(e + .8)) * .34, lip = 0.;
    // The pockets: cells of one grid, so only the nearest one matters.
    if (cells.x > .5) { vec2 o = grid.xy + clamp(floor((p - grid.xy + (pitch - grid.zw) * .5) / pitch), vec2(0.), cells - 1.) * pitch; float d = box(p - o - grid.zw * .5, grid.zw * .5, 5.); line = max(line, down(1.3, .2, abs(d)) * .22); if (p.x > o.x + 3. && p.x < o.x + grid.z - 3.) lip = max(lip, down(1.6, .4, abs(p.y - o.y))); }
    line = max(line, lip * .6); a = 1. - (1. - a * .9) * (1. - .16 * strip); line = max(line, down(1.6, .7, abs(h)) * .7); // the milky strip that makes that edge stronger, and the holes' edges
    // Light on the plastic: two soft bands that slide as the sheet leans or bends, and a rainbow on the seams near the light.
    float u = Rf.x * .9 + Rf.y * .45, shine = down(.10, .02, abs(u - .16)) * .13 + down(.05, .01, abs(u + .22)) * .10 + hit * .07;
    vec3 c = mix(vec3(1.), hue(dot(p, vec2(.0011, .0016)) + dot(Hv.xy, vec2(1.6, .9)), .9, .72), clamp(hit * 1.3, 0., .8) * step(.05, line));
    a = clamp(a + shine, 0., 1.); line = clamp(line * (.8 + 1.4 * hit), 0., 1.); a = mix(max(a, line), 1. - (1. - a) * (1. - line), strip) * clamp(h + .5, 0., 1.);
    if (cast_ > 0. && in_ < size.x * .14 && spot.x + p.x * spot.z > .75) { float d = texture2D(shade, spot.xy + p * spot.zw).a * cast_ * clamp(h + .5, 0., 1.), all = d + a * (1. - d); c *= a * (1. - d) / max(all, .001); a = all; } // what the rings throw on it: the last quarter of their picture (sheet() in rings.js), never the drawing beside it
    gl_FragColor = vec4(c, a);
  }`;

// ── pages ──
const quads = {}, tex = new Map(), quad = n => quads[n] ??= new T.PlaneGeometry(1, 1, n, 1), v4 = x => new T.Vector4(...x);
function material(frag, { defines, ...own }) {
  const uniforms = { ...share, turned: { value: 0 }, tuck: { value: 0 }, veil: { value: 0 }, pair: { value: 0 }, slid: { value: new T.Vector3() }, opens: { value: 0 }, own: { value: 1 }, below: { value: null }, lies: { value: new T.Vector3() } }; for (const k in own) uniforms[k] = { value: own[k] };
  return new T.ShaderMaterial({ ...(defines && { defines }), uniforms, vertexShader: BEND, fragmentShader: frag, transparent: true, side: T.DoubleSide, extensions: { derivatives: true } });
}
// Pictures go to the graphics chip one per frame, or a few while nothing moves. Nine at once, as a page has, would hold up a turn.
const parcels = []; let sending = 0;
function send(f) { parcels.push(f); sending ||= requestAnimationFrame(post); }
function post() { sending = 0; const t0 = performance.now(); do parcels.shift()(); while (parcels.length && (!turning || turning.waits && !turning.ending) && performance.now() - t0 < 5); if (parcels.length) sending = requestAnimationFrame(post); }
function texture(url) {
  let t = tex.get(url);
  if (!t) {
    // Pictures that aren't on the open pages go when they take too much of the graphics memory, the oldest first.
    const most = Math.min(screen.width, screen.height) < 700 ? 90e6 : 200e6; let sum = 0; for (const x of tex.values()) sum += x.bytes ?? 0;
    if (sum > most) for (const [k, old] of [...tex]) { if (sum < most * .7) break; if (pages.some(g => g.cards.some(m => m.material.uniforms.map.value === old.map))) continue; old.map.dispose(); tex.delete(k); sum -= old.bytes ?? 0; }
    t = { map: new T.Texture() }; tex.set(url, t);
    t.ready = picture(url).then(i => i && new Promise(done => send(() => {
      if (tex.get(url) !== t) return done(null);
      Object.assign(t.map, { image: i, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true }); t.bytes = i.naturalWidth * i.naturalHeight * 5.33; gl.initTexture(t.map); done(i);
    }))).then(i => { if (!i && tex.get(url) === t) tex.delete(url); stale = 2; return t.there = !!i; });
  }
  return t;
}
// Symbols and ticks: few different ones, each drawn once.
const marks = new Map();
function mark(keys) {
  const id = keys.join(); if (!marks.has(id)) { const t = new T.Texture(); marks.set(id, t); picture(badgePicture(keys)).then(i => { stale = 2; if (i) Object.assign(t, { image: i, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true }); }); }
  return marks.get(id);
}
// Where a card is foil and what its foil looks like. The logos stamped on some are few, so each is loaded once.
const sheets = new Map(), logos = new Map(), fine = () => Math.min(screen.width, screen.height) < 700 ? 512 : 1024;
function logo(url) { if (!url) return null; if (!logos.has(url)) { const t = new T.Texture(); logos.set(url, t); picture(url).then(i => { stale = 2; if (i) Object.assign(t, { image: i, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }); }); } return logos.get(url); }
function foilOf(c) {
  const s = signSheet(c, fine()); if (!sheets.has(s)) sheets.set(s, Object.assign(new T.CanvasTexture(s), { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, ...(s.repeats && { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }) })); const signs = sheets.get(s); // the signs, the mosaic of the card's type, or the piece of cosmos foil, which repeats
  const { stampUrl, defines, ...u } = foilUniforms(c); for (const k in u) if (Array.isArray(u[k])) u[k] = v4(u[k]); return { ...u, signs, stamp: logo(stampUrl), mask: null, defines };
}
// The Pokémon that isn't foil though all around it is, or the other way round: its outline, as a small texture.
const cutouts = new WeakMap();
function outline(u, c) { maskOf(c).then(m => { if (!m) return; if (!cutouts.has(m)) cutouts.set(m, Object.assign(new T.DataTexture(m.data, m.w, m.h, T.LuminanceFormat), { minFilter: T.LinearFilter, magFilter: T.LinearFilter, needsUpdate: true })); u.mask.value = cutouts.get(m); u.masked.value = maskedAs(c); stale = 2; }); }
// Each pattern is a small program of its own. Those of the pages around the open ones are made ahead, a few at a time and beside the page (beside.js), so no turn waits for one.
const made = new Map(); // null: asked for. false: it can't be made here, so its cards stay plain
function ahead(c) {
  maskOf(c); const { defines } = foilUniforms(c), id = JSON.stringify(defines); if (made.has(id)) return; made.set(id, null);
  const job = () => { if (made.get(id) == null) side.open < 4 ? make(id, c) : jobs.push(job); }; jobs.push(job); }
function make(id, c) { if (side.has(id)) return; const m = new T.Mesh(quad(12), material(CARD, { th0: 0, kap: 0, W: 1, gap: 0, pageH: 1, back: 0, lift: 0, rect: v4([0, 0, 0, 0]), size: new T.Vector2(1, 1), map: null, ready: 0, ghost: 0, ...foilOf(c) })); side.build(id, m, fine => { made.set(id, fine && m); stale = 2; }); }
const patternOf = c => JSON.stringify(foilUniforms(c).defines);
const lacking = () => pages.flatMap(g => g.cards).filter(m => m.wants);
function complete() { // cards whose pattern is there by now get it, one pattern a frame
  const all = lacking(); for (const m of all) { m.kind ??= patternOf(m.wants); const p = made.get(m.kind); if (p === false) m.wants = null; else if (!p && side.open < 4) make(m.kind, m.wants); }
  const id = all.find(m => m.wants && made.get(m.kind))?.kind; if (!id) return false;
  for (const m of all) if (m.wants && m.kind === id) { const own = m.material.uniforms; m.material.dispose(); m.material = material(CARD, { defines: foilUniforms(m.wants).defines }); m.material.uniforms = own; m.wants = null; }
  stale = 2; return true;
}
// The programs for sheets, dashes and symbols, kept the same way.
async function keep() {
  const mine = rings = rings3d(T, share.light, t => gl.initTexture(t)), put = (name, m) => side.build(name, m, fine => { if (!fine) throw Error('no 3D here'); made.set(name, m); }); put('rings', mine.group);
  for (const [name, frag] of Object.entries({ SHEET, DASH, FLAT, CAST, LAID })) put(name, new T.Mesh(quad(4), material(frag, {}))); put('plain', new T.Mesh(quad(12), material(CARD, { defines: { FX: 0 } }))); await side.settled(); if (mine === rings) root.add(mine.group);
}
// A page's cards as an empty pocket over it shows them: blurred, half as large as on the screen. One picture for the left page and one for the right.
const prints = []; let easel;
function paint(g) {
  const w = g.sheet.material.uniforms.W.value, h = g.sheet.material.uniforms.pageH.value, print = prints[+g.right] ??= new T.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false }), all = g.cards.filter(m => m.visible);
  easel ??= { cam: new T.OrthographicCamera(0, 1, 1, -1, -9, 9), scene: new T.Scene() }; Object.assign(easel.cam, { right: w, top: h / 2, bottom: -h / 2 }).updateProjectionMatrix();
  while (easel.scene.children.length < all.length) { const m = new T.Mesh(quad(1), material(LAID, { th0: 0, kap: 0, W: 1, gap: 0, pageH: h, back: 0, lift: 0, map: null, ready: 0, ghost: 0, size: null, rect: null })); m.frustumCulled = false; m.renderOrder = easel.scene.children.length; Object.assign(m.material, { depthTest: false, premultipliedAlpha: true }); easel.scene.add(m); }
  easel.scene.children.forEach((q, i) => { const m = all[i], u = q.material.uniforms; q.visible = !!m; if (m) { u.pageH.value = h; for (const k of ['map', 'ready', 'ghost', 'size', 'rect', 'turned', 'tuck']) u[k].value = m.material.uniforms[k].value; } });
  print.setSize(Math.ceil(w * pace.full / 2), Math.ceil(h * pace.full / 2)); gl.setRenderTarget(print); gl.render(easel.scene, easel.cam); gl.setRenderTarget(null); return print.texture;
}
const boxOf = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
// Where a card sits in its pocket; not measured from the picture, which has no size until it's loaded.
const fit = p => { const [fw, fh] = inPocket(), w = Math.min(p.w * fw, p.h * fh * 63 / 88), h = w * 88 / 63; return { x: p.x + (p.w - w) / 2, y: p.y + (p.h - h) / 2, w, h }; };

function pageOf(el, right) {
  const g = new T.Group(), P = boxOf(el), { s } = rings, own = { th0: right ? 0 : Math.PI, kap: 0, W: P.w, gap: s.gap, pageH: P.h, back: right ? 0 : 1 }, slots = $$('.pocket', el).map(boxOf), one = slots[0], across = slots.length ? S.cols : 0;
  const cells = { grid: v4(one ? [one.x - P.x, one.y - P.y, one.w, one.h] : [0, 0, 0, 0]), pitch: new T.Vector2(across > 1 ? slots[1].x - one.x : (one?.w ?? 0) + 8, slots[across] ? slots[across].y - one.y : (one?.h ?? 0) + 8), cells: new T.Vector2(across, across ? slots.length / across : 0) };
  const add = (m, order) => { m.frustumCulled = false; m.renderOrder = order; g.add(m); return m; };
  g.sheet = add(new T.Mesh(quad(40), material(SHEET, { ...own, ...cells, pair: 0, hole: s.hole, holeAt: s.m, shade: rings.map, spot: rings.spot(right), cast_: 1, size: new T.Vector2(P.w, P.h), rect: v4([0, 0, P.w, P.h]), lift: .3 })), 0); g.sheet.material.depthWrite = false; // plastic never hides a card
  g.cards = $$('.pocket[data-card],.pocket.gap', el).filter(s => s.dataset.paper || byId.get(s.dataset.card ?? s.dataset.behind)?.img).map(s => {
    const r = fit(boxOf(s)), gap = !s.dataset.card, c = byId.get(s.dataset.card ?? s.dataset.behind), paper = s.dataset.paper, small = texture(paper ?? c.img), m = add(new T.Mesh(quad(12), material(CARD, { ...own, map: small.map, ready: small.there ? 1 : 0, size: new T.Vector2(r.w, r.h), rect: v4([r.x - P.x, r.y - P.y, r.w, r.h]), lift: 1.8, ...foilOf(c), ghost: gap ? 1 : 0, ...((gap || paper || !made.get(patternOf(c))) && { defines: { FX: 0 } }) })), 1), u = m.material.uniforms; if (!gap && !paper && !made.get(patternOf(c))) m.wants = c;
    if (!gap && !paper) outline(u, c);
    if (!gap && !paper) { const k = 6; m.dash = add(new T.Mesh(quad(14), material(DASH, { ...own, room: k, thin: phone.matches ? .68 : 1, size: new T.Vector2(r.w + k * 2, r.h + k * 2), rect: v4([r.x - P.x - k, r.y - P.y - k, r.w + k * 2, r.h + k * 2]), lift: 2 })), 2); m.dash.visible = false; }
    if (!gap) {
      const box = boxOf(s), icon = parseFloat(getComputedStyle(s).getPropertyValue('--icon')) || 20, unit = icon / 26, top = box.y + box.h * .97 - icon - 3 * unit - P.y;
      const flat = (keys, x) => { const f = add(new T.Mesh(quad(4), material(FLAT, { ...own, map: mark(keys), rect: v4([x - P.x, top, (keys.length * 29 + 3) * unit, 32 * unit]), lift: 2.6 })), 3); f.visible = false; return f; };
      const keys = S.prints && !paper ? symbolsOf(c.variant) : []; if (keys.length) m.sym = flat(keys, box.x + box.w * .04 - 3 * unit);
      m.tick = flat(['tick'], box.x + box.w * .96 - icon - 3 * unit);
    }
    m.pocket = s; m.got = small.there; m.ready = small.ready.then(ok => { m.got = ok; });
    if (r.w * pace.full > 270 && !gap && !paper) m.big = c.page;
    return m;
  });
  g.panes = g.cards.filter(m => m.material.uniforms.ghost.value); // the empty pockets. Without a card behind them there's nothing in them at rest, but on the way other cards pass by.
  for (const s of $$('.pocket.empty:not(.gap)', el)) { const r = fit(boxOf(s)), m = add(new T.Mesh(quad(12), material(CARD, { ...own, map: null, ready: 0, size: new T.Vector2(r.w, r.h), rect: v4([r.x - P.x, r.y - P.y, r.w, r.h]), lift: 1.8, ghost: 1, defines: { FX: 0 } })), 1); m.visible = false; m.bare = true; g.panes.push(m); }
  // The three cards on a first page (look.js): turned, one over the other, and cut off where the figures begin.
  const tray = $('.trio', el); if (tray) { const end = boxOf(tray), tuck = end.y + end.h - P.y, far = s => Math.abs(s.dataset.lean); $$('.fanned', tray).filter(s => s.offsetWidth && byId.get(s.dataset.card)).sort((a, b) => far(b) - far(a)).forEach((s, i) => {
    const c = byId.get(s.dataset.card), b = boxOf(s), w = s.offsetWidth, h = w * 88 / 63, x = b.x + (b.w - w) / 2 - P.x, y = b.y + (b.h - h) / 2 - P.y, small = texture(c.img), lies = { ...own, turned: s.dataset.lean * Math.PI / 180, tuck }, k = w * .11, lift = 2 + i * 1.5;
    const cast = add(new T.Mesh(quad(8), material(CAST, { ...lies, room: k, size: new T.Vector2(w + k * 2, h + k * 2), rect: v4([x - k, y - k * .6, w + k * 2, h + k * 2]), lift: lift - .7 })), 1 + i * .4);
    const m = add(new T.Mesh(quad(12), material(CARD, { ...lies, map: small.map, ready: small.there ? 1 : 0, size: new T.Vector2(w, h), rect: v4([x, y, w, h]), lift, ...foilOf(c), ghost: 0, ...(!made.get(patternOf(c)) && { defines: { FX: 0 } }) })), 1.2 + i * .4); if (!made.get(patternOf(c))) m.wants = c;
    outline(m.material.uniforms, c); Object.assign(m, { pocket: s, cast, got: small.there, ready: small.ready.then(ok => { m.got = ok; }) }); if (w * pace.full > 270) m.big = c.page; g.cards.push(m);
  }); }
  g.right = right; g.bend = (a, k, by = [0, 0, 0]) => { for (const m of g.children) { const u = m.material.uniforms; u.th0.value = a; u.kap.value = k; u.slid.value.set(...by); } };
  root.add(g); return g;
}
// Work for the graphics memory, one piece a frame and never during a turn, so nothing stutters.
const load = (url, then) => { const t = texture(url); t.ready.then(ok => ok && jobs.push(() => { if (tex.get(url) !== t) return; gl.initTexture(t.map); then?.(t.map); })); };
// Big pockets on a sharp screen get the large picture once the page lies still.
function sharpen() { for (const g of pages) for (const m of g.cards) if (m.big) { const url = m.big; m.big = null; load(url, map => { m.material.uniforms.map.value = map; m.got = true; }); } }
const pagesOf = sp => $$(':scope > .page', sp).map((el, i, all) => pageOf(el, all.length === 1 || i === 1));
const drop = g => { for (const m of g.children) m.material.dispose(); root.remove(g); };

// Pages are only ever measured while the book lies straight. It leans toward the mouse, and a page measured like that comes out up to 3% too wide or too narrow:
// then the front and the back of a turning page bend differently, and one cuts through the cards on the other.
const straight = f => { const book = $('.book', view), lean = book.style.transform; book.style.transform = ''; const r = f(book); book.style.transform = lean; return r; };
function measure() {
  stale = 2; const a = boxOf(view), two = sides() === 2, full = fullOf(devicePixelRatio, a.w, a.h); if (full !== pace.full) pace = pacer(full);
  const r = straight(book => { const r = boxOf(book), p = boxOf($('.page', book)), s = shape(p.w, p.h, two); rings.fit(s, full, [r.x - a.x + (two ? r.w / 2 : 0) - s.side, r.y - a.y - s.rise].map(v => v * full)); pages.forEach(drop); pages = pagesOf($('.spread', book)); return r; });
  W = a.w; H = a.h; bx = r.x + r.w / 2 - a.x; by = r.y + r.h / 2 - a.y;
  hinge = two ? 0 : -r.w / 2; resize(pace.full);
  const n = 300, k = n / DEPTH; // a camera straight over the middle of the book, that sees the whole app
  cam.position.set(0, 0, DEPTH); cam.projectionMatrix.makePerspective(-bx * k, (W - bx) * k, by * k, (by - H) * k, n, DEPTH + 1600); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  share.eye.value.set(0, 0, DEPTH);
}
const resize = to => { ratio = to; gl.setPixelRatio(ratio); gl.setSize(W, H, false); };
function frame(now) {
  ticket = 0; if (!on) return;
  if (rest.on && !turning && !stale && !jobs.length && !side.open) return; // the next touch goes on from here
  ticket = requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now; if (drew) watch(dt, now);
  const t = now / 1000, idle = now - near.t > 2600 && !calm.matches && !turning && !pace.weak;
  if (idle) { near.tx = bx + Math.sin(t * .55) * W * .33; near.ty = by + Math.cos(t * .41) * H * .3; }
  const e = calm.matches ? 1 : 1 - Math.exp(-dt * (idle ? 1.3 : 10)); near.x += (near.tx - near.x) * e; near.y += (near.ty - near.y) * e;
  share.light.value.set(near.x - bx, by - near.y, 260);
  // The same lean as the elements on top (pose() in look.js).
  const p = Glass.lean?.(), give = p?.give ?? 0, x = p?.x ?? 0, y = p?.y ?? 0, sway = p?.sway ?? 0;
  pivot.position.set(give, 0, -Math.abs(sway) * 70); pivot.rotation.set(y * 7 * Math.PI / 180, (x * 9 + sway * 13) * Math.PI / 180, 0); root.position.x = hinge;
  cover?.set();
  // Fewer pixels while something moves, if it has to be. As soon as it lies still, all of them.
  const pose = `${give} ${x} ${y} ${sway}`; if (turning || pose !== posed || now - near.t < 160) moved = now; posed = pose; moving = now - moved < 260;
  { const to = pace.ratio(moving); if (to !== ratio) { resize(to); stale = Math.max(stale, 1); } }
  let seen = `${near.x.toFixed(1)} ${near.y.toFixed(1)} ${pose} `;
  for (const g of pages) for (const m of g.cards) { const f = m.material.uniforms.ready; if (m.got && f.value < 1 || !m.got && f.value) stale = Math.max(stale, 1); f.value = m.got ? Math.min(1, f.value + dt * 5) : 0; m.visible = !m.pocket.matches('.lifted,.due'); seen += m.visible ? m.pocket.className.length : '-'; if (m.cast) m.cast.visible = m.visible && m.got; if (m.tick) { const on = m.visible, k = m.pocket.classList; if (m.dash) m.dash.visible = on && k.contains('lack'); m.tick.visible = on && k.contains('have'); if (m.sym) m.sym.visible = on; } }
  // Drawn only when something is different. The light that wanders by itself is slow: 30 pictures a second are enough for it.
  drew = !!turning || stale > 0 || (seen !== shown && !(idle && now - drawn < 28));
  if (drew) { gl.render(scene, cam); shown = seen; drawn = now; if (stale) stale--; }
  if (!turning) { side.poll(); if (!complete() && jobs.length) { jobs.shift()(); stale = 2; } }
}
let shown = '', moving = false;
rest.with(resting => { if (!resting && on && !ticket) { last = performance.now(); drew = false; ticket = requestAnimationFrame(frame); } });

// ── when it's slow, or not there ── Fewer pixels while it moves (pace.js); if that isn't enough, the switch at the bottom of the page comes up.
function watch(dt, now) {
  if (now < 4000 || now - began < 1200) return; // everything is still arriving
  pace.saw(dt, moving); if (pace.hopeless && !store.get('strained', false)) { store.set('strained', true); bar(); }
}
let began = 0;
try { localStorage.removeItem('binder-slow'); } catch {} // an older verdict, reached too easily
function bar() {
  if (failed) { $('#fx')?.remove(); return; }
  const b = strip(off)?.querySelector('button'); if (b) b.onclick = () => { off = !off; store.set('3d', !off); pace = pacer(pace.full); if (off) Glass.hide(); else Glass.show(); bar(); };
}
function setup() {
  T = window.THREE; const cv = document.createElement('canvas'); cv.className = 'glass-pages'; cv.setAttribute('aria-hidden', 'true');
  gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); gl.outputEncoding = T.LinearEncoding; gl.setClearColor(0, 0);
  cam = new T.PerspectiveCamera(); side = beside(T, gl, cam); scene = new T.Scene(); pivot = new T.Group(); root = new T.Group(); scene.add(pivot); pivot.add(root);
  for (const k in share) share[k].value = new T.Vector3();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); failed = true; side.forget(); Glass.hide(); bar(); });
  cv.addEventListener('webglcontextrestored', () => { failed = false; tex.clear(); marks.clear(); logos.clear(); made.clear(); sheets.clear(); prints.length = 0; easel = null; rings && root.remove(rings.group); rings = kept = null; Glass.show(); });
  addEventListener('pointermove', e => { const a = (view ?? app).getBoundingClientRect(); near.tx = e.clientX - a.left; near.ty = e.clientY - a.top; near.t = performance.now(); }, { passive: true });
  // Also when only the app gets smaller, as when the bar at the bottom comes up.
  let later; new ResizeObserver(() => { if (!on || (view.clientWidth === Math.round(W) && view.clientHeight === Math.round(H))) return; Glass.hide(); clearTimeout(later); later = setTimeout(() => Glass.show(), 160); }).observe(app);
}
async function ready() {
  if (failed || off) return false;
  try {
    loading ??= script(THREE_URL);
    await loading; if (!gl) { setup(); await limit(60); } await (kept ??= keep());
  } catch (e) { failed = true; console.warn('Pages without 3D:', e?.message ?? e); }
  return !failed;
}

const around = () => [1, -1, 2].flatMap(s => cardsOn(S.b, S.spread + s)).filter(c => c.img); // the next page first

export const Glass = {
  // Loads three.js and sets up the graphics before a binder is opened.
  prepare() { if (!gl) ready(); },
  lean: null, // look.js: how far the book leans
  get on() { return on; },
  get none() { return failed || off; },
  room: bar,
  // Takes over from the plain pages once everything is there, so nothing blinks.
  async show() {
    const me = ++call; bar();
    if (on) { pages.forEach(drop); pages = []; on = false; }
    if (!await ready() || me !== call) return;
    const fine = () => me === call && S.view === 'binder' && S.mode === 'pages' && !S.far && !dlg.open && !turning && !!$('.book .spread', app) && !$('.book .spread .solo', app); // a first page that's alone is solid: it has nothing to show in 3D, and turns as a stiff sheet (look.js)
    if (!fine()) return;
    view = $('.view', app); measure();
    const there = Promise.all(pages.flatMap(g => g.cards.map(m => m.ready))); there.then(() => { if (me === call && S.view === 'binder' && S.b) for (const c of around()) texture(faceOf(c)); }); // the pages next to it, while this one gets its foils
    await Promise.race([there, limit(900)]);
    for (const end = performance.now() + 4000; fine() && lacking().length && performance.now() < end; await new Promise(r => requestAnimationFrame(r))) { side.poll(); complete(); } // behind the plain pages
    if (!fine()) return;
    if (view.clientWidth !== Math.round(W) || view.clientHeight !== Math.round(H)) measure();
    await rings.ready; if (!fine()) return;
    for (const g of pages) for (const m of g.cards) if (m.got) m.material.uniforms.ready.value = 1; // they were there on the plain pages: no fading in
    view.prepend(gl.domElement); on = true; began = last = performance.now(); stale = 3; drew = false;
    if (near.t < 0) { near.x = near.tx = bx; near.y = near.ty = by; }
    cancelAnimationFrame(ticket); // of the view before, or it would go on next to this one
    ticket = requestAnimationFrame(t => { frame(t); if (on) view.classList.add('glass'); });
    sharpen(); there.then(() => { if (me === call) Glass.warm(); });
  },
  // Paper cards got another look (paper.js): the new pictures take the place of the old ones as they come.
  relook() { for (const g of pages) for (const m of g.cards) { const key = m.pocket.dataset.paper; if (key) load(key, map => { if (m.pocket.dataset.paper === key) { m.material.uniforms.map.value = map; m.got = true; } }); } Glass.warm(); },
  // Away from the binders only the last pictures stay in the graphics memory.
  trim(most = 20e6) { let sum = 0; for (const [k, t] of [...tex].reverse()) { sum += t.bytes ?? 0; if (sum > most && t.there) { t.map.dispose(); tex.delete(k); } } },
  // The pictures of the pages around the open ones, ready before anyone turns to them.
  warm() {
    if (!on || turning) return;
    for (const c of cardsOn(S.b, S.spread)) if (c.img) ahead(c); // keeps their programs too
    for (const c of around()) { const face = faceOf(c); if (face === c.img) ahead(c); if (!tex.get(face)?.asked) { load(face); tex.get(face).asked = true; } }
  },
  hide() {
    cover?.lose(); call++; on = false; if (!view) return;
    view.classList.remove('glass', 'turning'); gl?.domElement.remove(); pages.forEach(drop); pages = []; jobs = []; for (const [k, m] of made) if (m === null) made.delete(k); view = null;
  },
  // The page turn: the leaf leads with its free edge and lands with it last. along(t, over): what else moves with it.
  turn({ from, to, dir, along, ready }) {
    const old = pages, next = straight(() => pagesOf(to)), two = sides() === 2, R = a => a.find(g => g.right), L = a => a.find(g => !g.right), box = view;
    const leaf = (dir > 0 ? [R(old), two ? L(next) : null] : [two ? L(old) : null, R(next)]).filter(Boolean);
    for (const g of leaf) { for (const m of g.children) { m.renderOrder += 4; m.material.uniforms.pair.value = leaf.length > 1 ? 1 : 0; } }
    pages = [...old, ...next]; box.classList.add('turning');
    // What lies under the leaf is hidden as far as the leaf reaches over it (under.js).
    const shut = pages.filter(g => !leaf.includes(g)).flatMap(g => g.children.map(m => [m.material, g.right ? 1 : 0])), texts = straight(() => under({ from, to, dir, gap: rings.s.gap })), long = leaf[0].sheet.material.uniforms, at = share.from.value; let bends = [0, 0], by = [0, 0, 0], u = dir > 0 ? 0 : 1;
    // The empty pockets of the leaf, and the page each side of it looks at.
    const views = leaf.filter(g => g.panes.length).map(g => ({ g, on: pages.find(x => !leaf.includes(x) && x.right === g.right), was: null, print: null })).filter(v => v.on), open = yes => { for (const { g } of views) for (const m of g.panes) { const o = m.material.uniforms, { W, gap, pageH } = o; o.opens.value = +yes; o.lies.value.set(g.right ? gap.value : -gap.value - W.value, W.value, pageH.value); if (m.bare) m.visible = yes; } }; open(true);
    const look = () => { for (const v of views) { const now = v.on.cards.map(m => m.visible && [m.material.uniforms.map.value?.id, m.material.uniforms.ready.value]).join(); if (now !== v.was) { v.was = now; v.print = paint(v.on); } for (const m of v.g.panes) { m.material.uniforms.below.value = v.print; m.material.uniforms.own.value = resting(v.g.right ? u : 1 - u); } } };
    const mine = cover = {
      set() { root.updateWorldMatrix(true, false); root.worldToLocal(at.copy(share.eye.value)); const far = covers(...bends, long.W.value + long.gap.value, at.x, at.z, by[0], by[2]); for (const [m, side] of shut) m.uniforms.veil.value = far[side]; texts.set(far); look(); },
      end() { rings.part(null); for (const [m] of shut) m.uniforms.veil.value = 0; open(false); texts.end(); if (cover === mine) cover = null; from.style.visibility = ''; },
      // 3D goes away in the middle of the turn: the plain pages are on top of each other then, so only the new ones stay.
      lose() { mine.end(); from.style.visibility = 'hidden'; },
    };
    return {
      // Until the new pages' cards are on the graphics chip; what's there then doesn't fade in.
      ready: Promise.all([ready, ...next.flatMap(g => g.cards.map(m => m.ready))]).then(() => { for (const g of next) for (const m of g.cards) if (m.got) m.material.uniforms.ready.value = 1; }),
      set(t) {
        u = dir > 0 ? t : 1 - t; const [a, z] = bends = bendAt(u);
        const on = onRing(rings.s, a, z, long.W.value + long.gap.value); by = on.by; rings.part(on.angle);
        for (const g of leaf) { g.bend(a, z - a, by); g.sheet.material.uniforms.cast_.value = resting(g.right ? u : 1 - u); }
        along?.(clamp(t), false);
      },
      end(done) {
        mine.end(); for (const g of done ? old : next) drop(g); pages = done ? next : old;
        for (const g of pages) { g.bend(g.right ? 0 : Math.PI, 0); g.sheet.material.uniforms.cast_.value = 1; for (const m of g.children) { m.renderOrder %= 4; m.material.uniforms.pair.value = 0; } }
        along?.(done ? 1 : 0, true); box.classList.remove('turning'); stale = 3; sharpen();
      },
    };
  },
};
