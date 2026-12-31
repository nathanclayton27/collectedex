// The site's own foil for the two games about it: any card's foil on any other card (foils.js), and a card in the dark of which only the foil shines (lights.js).
// Everything is drawn on one hidden surface with the patterns of app/foilfx.js and copied to where it stands (app/cells.js says why like that). Without WebGL there's no foil, and the games say what they'd show.
import { AREA, FOILFX, GLOSS, foilUniforms, maskOf, patternOf, signSheet } from '../app/foilfx.js';
import { ART } from '../app/foilart.js';
import { cells } from '../app/cells.js';

const SIDE = [1500, 1500], NONE = [0, 0, 0, 0], VERTEX = 'attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
// BLANK: the foil alone, as a sheet. DARK: nothing but the foil, and that only as far as the shine has got: from a place on the card (glow.xy, in card widths) out to glow.z, with glow.w as the soft edge. day: 0 dark, 1 the card in full light.
const FRAGMENT = `#define LOUD
  precision highp float; varying vec2 vUv; uniform sampler2D map; uniform vec2 size, at;
  #ifdef DARK
  uniform vec4 glow; uniform float day, time;
  #endif
  ${FOILFX}${AREA}${GLOSS}
  void main(){ vec2 q = vec2(vUv.x, 1. - vUv.y), p = q * size, e = abs(p - size * .5) - size * .5 + size.x * .046; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - size.x * .046, a = clamp(.5 - d, 0., 1.);
    #ifdef BLANK
    vec4 t = vec4(vec3(.74), 1.); float m = 1.;
    #else
    #ifdef DARK
    vec4 t = texture2D(map, vUv);
    #else
    vec2 b = step(size.x, 600.) / size, r = vec2(.125, .375); vec4 t = .25 * (texture2D(map, vUv + b * r, -1.) + texture2D(map, vUv - b * r, -1.) + texture2D(map, vUv + b * r.yx * vec2(1., -1.), -1.) + texture2D(map, vUv - b * r.yx * vec2(1., -1.), -1.)); // four looks at the finer picture: one alone takes the coarser, and the print of a small card is blurred
    #endif
    float m = foilAt(q);
    #endif
    vec3 c = gloss(inked(t, foiled(t.rgb, p, size, at, m)), p, size, at);
    #ifdef BLANK
    c = max(c - t.rgb * .60, 0.) * vec3(1.80, 1.84, 1.95);
    #endif
    #ifdef DARK
    vec2 u = p / size.x; float bend = .16 * (fxNoise(u * 5. + 3.) - .5) + .07 * (fxNoise(u * 13. + 9.) - .5), far = length(u - glow.xy) + bend, shown = 1. - smoothstep(glow.z - glow.w, glow.z, far);
    vec3 only = foiled(vec3(.60), p, size, at, 1.); only = max(only - .50, 0.) * 2.05 + max(only, 0.) * .36 + vec3(.050, .055, .070); // on gray paper, so that nothing of the print shows, and darker than by day, so that it glimmers
    float edge = exp(-max(-d, 0.) / size.x * 260.) * .10; vec3 night = vec3(.022, .025, .036) + edge * vec3(.7, .8, 1.);
    c = mix(night + only * m * shown * (.82 + .18 * sin(time * .9)), c, day);
    #endif
    gl_FragColor = vec4(c * a, a); }`;

const SV = c => c.d >= 202303, type = c => c.tags?.includes('darkness-type') ? 3 : 2;
// What a foil needs to lie on card c when it came from card o. It keeps its own signs, sizes and grain; what belongs to how a card is built (silver bars, flat frames and fields, the e-Reader's lines) is as on c.
export function laid(c, o) {
  const own = foilUniforms(c), f = c === o ? own : foilUniforms(o), a = [...f.fxa], key = patternOf(o), u = { ...own, fx: f.fx, fxa: a, lay: f.lay ?? NONE, mark: NONE, gild: 0, plate: 0, stampBox: NONE, stampColor: 0 }; delete u.stampUrl; delete u.defines; delete u.gem; delete u.gem2; delete u.thirty; delete u.masked;
  if (c !== o) {
    if (/^(tiles|chains|plain|parallel)$/.test(key)) a[2] = SV(c) && c.sp?.length ? type(c) : 1;
    if (key === 'chevron') a[1] = c.d >= 202002 && c.d < 202303 && c.area.kind === 'reverse' ? 1 : 0;
    if (key === 'cosmos') { a[0] = 0; if (a[1] === 2 || a[1] === 3) a[1] = 0; a[2] = 1; }
    if (key === 'rainbow') { a[0] = a[1] = 0; a[2] = 1; }
    if (key === 'sheen') { a[1] = 0; a[2] = 1; }
    if (key === 'glitter') a[0] = a[1] = 0;
    if (key === 'firework') a[1] = c.area.kind === 'reverse' ? 1 : 0;
  }
  return { u, defines: { FX: f.fx, ...(own.disc && { BADGE: 1 }) }, through: c.area.subject === 'foil' ? 2 : ART[key]?.through ?? 1.04 };
}

// The outlines are kept as small pictures of black and white points. Where one stands alone in the light its steps would show, so here it's drawn four times as fine, with the steps rounded off.
export function smooth({ w, h, data }, by = 4, soft = 1.15) {
  const W = w * by, H = h * by, reach = Math.ceil(soft * by * 2.4), k = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-.5 * ((i - reach) / (soft * by)) ** 2)), all = k.reduce((a, b) => a + b, 0), a = new Float32Array(W * h), out = new Uint8Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { let s = 0; for (let i = -reach; i <= reach; i++) s += k[i + reach] * data[y * w + Math.min(w - 1, Math.max(0, Math.floor((x + i) / by)))]; a[y * W + x] = s / all; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let i = -reach; i <= reach; i++) s += k[i + reach] * a[Math.min(h - 1, Math.max(0, Math.floor((y + i) / by))) * W + x]; out[y * W + x] = Math.max(0, Math.min(255, (s / all - 127.5) * 3 + 127.5)); }
  return { w: W, h: H, data: out };
}

// painter({ picture }) → { on, can, paint, end }. picture(address) → a promise for the image, readable (crossOrigin).
export function painter({ picture, dark = false }) {
  const surface = document.createElement('canvas'), place = cells(surface); let gl = null, quick, now = null, blank, unmasked; const programs = new Map(), kept = new Map(), sheets = new Map(), DONE = 0x91B1;
  function begin() {
    if (/[?&]nogl\b/.test(location.search)) return; gl = surface.getContext('webgl2', { alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) return;
    quick = gl.getExtension('KHR_parallel_shader_compile'); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    blank = texture(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))); unmasked = flat(1, 1, new Uint8Array(1));
  }
  const lost = () => { gl = null; programs.clear(); kept.clear(); sheets.clear(); now = null; }; surface.addEventListener('webglcontextlost', e => { e.preventDefault(); lost(); }); surface.addEventListener('webglcontextrestored', begin);
  function texture(unit, put, soft, wrap = gl.CLAMP_TO_EDGE) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); put(); if (soft) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', soft ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', wrap], ['WRAP_T', wrap]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t; }
  const flat = (w, h, data) => texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data));
  const upright = (unit, i) => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); const t = texture(unit, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i), true, i.repeats ? gl.REPEAT : undefined); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return t; };
  // The program for one pattern; null while it's being built beside the page.
  function program(defines) {
    const head = Object.entries({ ...defines, ...(dark && { DARK: 1 }) }).map(([k, v]) => `#define ${k} ${v}\n`).join(''); let p = programs.get(head);
    if (!p) { const prog = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, head + FRAGMENT]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); } gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); programs.set(head, p = { prog, at: new Map(), asked: performance.now() }); }
    if (!p.ready && (quick ? gl.getProgramParameter(p.prog, DONE) : performance.now() - p.asked > 60)) { p.ready = true; p.ok = gl.getProgramParameter(p.prog, gl.LINK_STATUS); if (!p.ok) { if (!gl.isContextLost()) console.warn('Foil:', gl.getShaderInfoLog(gl.getAttachedShaders(p.prog)[1]) || gl.getProgramInfoLog(p.prog)); } else { gl.useProgram(p.prog); now = p; ['map', 'signs', 'stamp', 'mask'].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(p.prog, k), i)); } }
    return p.ready && p.ok ? p : null;
  }
  const signs = o => { const s = signSheet(o); if (!sheets.has(s)) sheets.set(s, upright(1, s)); return sheets.get(s); };
  // A card's picture and the outline of what's flat in it. Nothing is drawn before both are there, or it would shine for a moment where it mustn't.
  function hold(c) { let k = kept.get(c.id); if (!k) { kept.set(c.id, k = { mask: null }); picture(c).then(i => { if (i && gl) k.map = upright(0, i); else k.gone = true; }); (c.area.subject ? maskOf(c) : Promise.resolve(null)).catch(() => null).then(m => { if (m && dark) m = smooth(m); if (m && gl) k.mask = flat(m.w, m.h, m.data); k.asked = true; }); } return k; }
  const pairs = new Map(), pair = (c, o) => { const key = `${c.id} ${o.id}`; if (!pairs.has(key)) pairs.set(key, laid(c, o)); return pairs.get(key); };
  begin();
  return {
    on: () => !!gl,
    // Whether foil o on card c can be drawn at once; asking for it gets it ready. c null: the sheet alone.
    can(c, o) { if (!gl) return false; const p = program(c ? pair(c, o).defines : { FX: foilUniforms(o).fx, BLANK: 1 }); if (!c) return !!p; const k = hold(c); return !!(k.map && k.asked && p); },
    // Draws c with the foil of o on a canvas of w by h pixels, with the light at x, y (pixels from its corner). wide, left, top: how wide the card is in it and where, when it isn't as large as the canvas.
    paint(canvas, c, o, w, h, x, y, { wide = 0, left = 0, top = 0, glow, day = 0, time = 0, loud = 1 } = {}) {
      if (!this.can(c, o)) return false; w = Math.round(w); h = Math.round(h); const s = Math.min(1, SIDE[0] / w, SIDE[1] / h), W = Math.round(w * s), H = Math.round(h * s), full = Math.round((wide || w) * s), tall = wide ? Math.round(full * 88 / 63) : H;
      const { u, defines, through } = c ? pair(c, o) : { u: { ...foilUniforms(o), kind: 4, area: [0, 0, 1, 1], edge: [0, 0, 1, 1], corner: NONE, strip: 0, maskAt: [0, 0, 1, 1], gild: 0, plate: 0, mark: NONE, stampBox: NONE, stampColor: 0, stampUrl: 0, defines: 0, gem: 0, gem2: 0, thirty: 0, disc: 0 }, defines: { FX: foilUniforms(o).fx, BLANK: 1 } }, k = c ? hold(c) : {}, p = program(defines);
      if (now !== p) { gl.useProgram(p.prog); now = p; } [[0, k.map ?? blank], [1, signs(o)], [2, blank], [3, k.mask ?? unmasked]].forEach(([i, t]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      const where = n => { if (!p.at.has(n)) p.at.set(n, gl.getUniformLocation(p.prog, n)); return p.at.get(n); }, put = (n, v) => Array.isArray(v) ? gl[`uniform${v.length}fv`](where(n), v) : gl.uniform1f(where(n), v);
      for (const n in u) if (u[n] !== 0 || !/^(gem2?|thirty|disc|stampUrl|defines)$/.test(n)) put(n, u[n]); put('masked', !k.mask ? 0 : dark ? 1 + (through - 1) * day : through); put('loud', [loud, 0]); if (dark) { put('glow', glow); put('day', day); put('time', time); }
      const cell = place.at(canvas, W, H), L = Math.round(left * s), T = Math.round(top * s); gl.enable(gl.SCISSOR_TEST); gl.scissor(cell.x, cell.y, W, H); gl.viewport(cell.x + L, cell.y + H - T - tall, full, tall); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); put('size', [full, tall]); put('at', [x * s - L, y * s - T]); gl.drawArrays(gl.TRIANGLES, 0, 3); place.copy(cell); return true;
    },
    drawn: f => place.later(f),
    end() { if (gl) place.run(); const g = gl; lost(); g?.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
