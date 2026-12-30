// The cover of a set's binder: leather in the set's color, with its logo pressed in as foil (cover.js pulls it out and turns it). Around the logo go fine rays, and as many of them are gold as someone has of the cards; when all are there the foil has every color.
// The logo is the picture the site links to everywhere. Until it's there the rest is, and if it doesn't come the name is there in the same foil.
import { clear, DENSE, free, letters, lettersReady, rgb, sheet, tinted } from './coverparts.js';
import { begin, drop, LIGHT, material, paint, texture } from './covergl.js';
import { logo } from './sign.js';

// What's pressed in is a picture for the shader: red is foil, green is thread, blue is only pressed. Red with half as much blue is a ray.
const FRAG = `uniform sampler2D map, grain; uniform vec2 size, at, mid; uniform vec4 zone; uniform vec3 eye, col; uniform float holo, band, soft, have, rise;${LIGHT}
  vec4 look(vec2 uv, float b){ vec2 q = abs(uv - zone.xy) / zone.zw; return texture2D(map, uv, b) * mix(1., rise, step(max(q.x, q.y), 1.)); }
  float up(vec2 uv){ vec4 m = look(uv, soft); return m.g * .9 - max(m.r, m.b * .8); }
  vec3 metal(float x, vec2 p){ // what the foil mirrors: a dark room with a few lamps
    float a = .5 + .5 * sin(x * 6.2832), b = .5 + .5 * sin(x * 15.7 + 1.3); vec3 gold = mix(vec3(.40, .22, .055), vec3(.93, .66, .27), smoothstep(.05, .62, a)); gold = mix(gold, vec3(1., .93, .70), smoothstep(.62, .98, a * .75 + b * .3));
    vec3 bow = hue(x * .8 + p.x / size.x * .7 + p.y / size.y * .35); bow = mix(bow, vec3(1.), .20 + .45 * smoothstep(.55, 1., a)) * (.55 + .5 * a); return mix(gold, bow, holo); }
  void main(){
    vec2 uv = vUv, p = vec2(uv.x, 1. - uv.y) * size, e = 1.1 / size; vec4 m = look(uv, 0.), g = texture2D(grain, p / 105.);
    vec2 slope = vec2(up(uv + vec2(e.x, 0.)) - up(uv - vec2(e.x, 0.)), up(uv - vec2(0., e.y)) - up(uv + vec2(0., e.y)));
    // Rays are foil as far around as the binder is full; the others are only pressed in.
    float share = m.b / max(m.r, .02), ray = smoothstep(.28, .42, share) * (1. - smoothstep(.62, .78, share)) * step(.06, m.r), turn = fract(atan(p.x - mid.x, mid.y - p.y) / 6.2832); float foil = m.r * mix(1., 1. - smoothstep(have - .002, have + .002, turn), ray), thread = m.g, flat_ = max(foil, m.b * .6); vec2 gn = (g.rg - .5) * 2.;
    vec2 rim = vec2(smoothstep(7., 0., size.x - p.x) , smoothstep(7., 0., size.y - p.y) - smoothstep(6., 0., p.y));
    vec3 n = normalize(vec3(-slope * 1.15 + gn * mix(.62, .10, flat_) * (1. - thread) + rim * .8, 1.)), V = normalize(vec3(eye.xy + (vec2(.5) - p / size) * .35, eye.z)), L = normalize(vec3(at - p, 250.)), H = normalize(L + V);
    float dl = max(dot(n, L), 0.), s = max(dot(n, H), 0.), deep = mix(.62 + .55 * g.b, 1., flat_);
    vec3 c = col * (.10 + 1.12 * pow(dl, 3.)) * deep; c += (col * .75 + .13) * pow(s, 20.) * .60 * deep; c *= 1. - .35 * m.b * (1. - foil);
    // The seam sinks into the leather around the thread.
    float around = texture2D(map, uv, soft + 1.6).g; c *= 1. - .55 * smoothstep(.02, .5, around) * (1. - thread); c = mix(c, mix(col * 2.2 + .22, vec3(.86, .72, .48), .5) * (.30 + .95 * dl), thread);
    vec3 r = reflect(-V, n); float x = r.x * .62 - r.y * .40 + dot(p - at, vec2(.0021, .0012)) + .30; vec3 f = metal(x, p) * (.62 + .72 * dl) + vec3(1., .95, .84) * pow(s, 60.) * .9; f *= .94 + .10 * g.b;
    c = mix(c, f, foil); c *= 1. - .5 * smoothstep(9., 0., p.x - band) * step(band, p.x); gl_FragColor = vec4(c, 1.); }`;
// Leather: small uneven pebbles with creases between them. Red and green: the slope, blue: the height. It repeats without a seam.
let hide; function leather() {
  if (hide) return hide; const N = 256, C = 23, h = new Float32Array(N * N), dice = Float32Array.from({ length: C * C * 4 }, (_, i) => { const v = Math.sin((i >> 2) % C * 127.1 + Math.floor((i >> 2) / C) * 311.7 + (i & 3) * 74.7) * 43758.5453; return v - Math.floor(v); }), rnd = (x, y, k) => dice[(((y + C) % C) * C + (x + C) % C) * 4 + k];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * C, v = y / N * C, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const dx = i + p + .15 + .7 * rnd(i + p, j + q, 1) - u, dy = j + q + .15 + .7 * rnd(i + p, j + q, 2) - v, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } h[y * N + x] = Math.min(1, (b - a) * 2.1) ** .6 * (.72 + .28 * rnd(i, j, 3)); }
  const [c, g] = sheet(N, N, 1), d = g.createImageData(N, N), at = (x, y) => h[((y + N) % N) * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d.data[i] = 128 - (at(x + 1, y) - at(x - 1, y)) * 128; d.data[i + 1] = 128 - (at(x, y + 1) - at(x, y - 1)) * 128; d.data[i + 2] = at(x, y) * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return hide = c;
}

// Which parts of a logo become foil: the light ones. How light, and whether a strong color counts as light, is different for each logo (white letters on pale blue, dark red ones on black), so take the way that keeps most of the edges you see in the picture. Looked for in a small version. → [share of the strong color, how light]
export function cut(p, w, h) {
  const s = Math.max(1, Math.round(w / 170)), W = Math.floor(w / s), H = Math.floor(h / s), N = W * H, C = new Float32Array(N * 3), A = new Float32Array(N), l = new Float32Array(N), v = new Float32Array(N), pairs = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0, r = 0, g = 0, b = 0; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const o = ((y * s + j) * w + x * s + i) * 4, a = p[o + 3]; r += p[o] * a; g += p[o + 1] * a; b += p[o + 2] * a; n += a; } const o = y * W + x; A[o] = n / s / s; n = (n || 1) * 255; C[o * 3] = r /= n; C[o * 3 + 1] = g /= n; C[o * 3 + 2] = b /= n; l[o] = r * .35 + g * .5 + b * .15; v[o] = Math.max(r, g, b); }
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const i = y * W + x; if (A[i] > 178) for (const j of [i - 1, i - W]) if (A[j] > 178) { const e = Math.hypot(C[i * 3] - C[j * 3], C[i * 3 + 1] - C[j * 3 + 1], C[i * 3 + 2] - C[j * 3 + 2]); if (e > .02) pairs.push(i, j, Math.sqrt(e)); } }
  // Every way is tried on the same pairs of neighbors, with 256 steps of light, so it's quick.
  let best = -1, out = [0, .5]; const n = pairs.length / 3, lights = new Float32Array(256), one = new Uint8Array(n), two = new Uint8Array(n), edge = Float32Array.from({ length: n }, (_, k) => pairs[k * 3 + 2]);
  for (const m of [0, .2, .4, .6]) { const at = i => Math.round((l[i] * (1 - m) + v[i] * m) * 255); for (let k = 0; k < n; k++) { one[k] = at(pairs[k * 3]); two[k] = at(pairs[k * 3 + 1]); }
    for (let t = .2; t < .87; t += .03) { for (let i = 0; i < 256; i++) lights[i] = clear(i / 255, t - .06, t + .06); let on = 0, sum = N * .002; for (let k = 0; k < n; k++) { const d = Math.abs(lights[one[k]] - lights[two[k]]); on += edge[k] * d; sum += d * d; } if (on / Math.sqrt(sum) > best) { best = on / Math.sqrt(sum); out = [m, t]; } } }
  return out;
}
// A set's logo as a stamp, W wide: its light parts become foil, the rest of its shape is only pressed in. → [canvas, width, height]
export function stamp(img, W, d = 1) {
  const k = W * d / img.naturalWidth, c = sheet(W * d, img.naturalHeight * k, 1)[0], g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); const px = g.getImageData(0, 0, c.width, c.height), p = px.data, [m, t] = cut(p, c.width, c.height);
  for (let i = 0; i < p.length; i += 4) { const a = p[i + 3] / 255, l = ((p[i] * .35 + p[i + 1] * .5 + p[i + 2] * .15) * (1 - m) + Math.max(p[i], p[i + 1], p[i + 2]) * m) / 255; p[i] = 255 * a * clear(l, t - .06, t + .06); p[i + 1] = 0; p[i + 2] = 255 * clear(a, .45, .65); p[i + 3] = 255; }
  g.putImageData(px, 0, 0); return [c, c.width / d, c.height / d];
}

// Logos that don't say which set it is: the star every promo set has, the Poké Ball of all nine POP Series, "Trading Card Game". The name is below those.
export const silent = name => /promo|^pop |^base set/i.test(name);

const HIGH = 520, LATE = 3500; // everything is measured on a cover this high. How long the logo may take before the name is there instead
// face: the front, w by h CSS pixels. s: the binder. tone: [its color, how wide its logo is for its height in hundredths] of data/covers.json. picture: base.picture. again(): draw once more.
export function build({ face, w: W, h: H, s, tone, picture, calm, again }) {
  const unit = H / HIGH, w = W / unit, h = HIGH, band = Math.round(W * .13) / unit, color = `#${tone?.[0] ?? '202128'}`, ratio = (tone?.[1] ?? 200) / 100, col = rgb(color).map(x => x ** 1.05 * 1.12), surface = document.createElement('canvas'), full = s.p === 1;
  surface.className = 'surface'; face.style.background = color; face.append(surface); let skin = begin(still) && material(FRAG, ['map', 'grain']), map = null, grain = null, gone = false, rise = 1, sign = null, mark = null, name = false, have = calm ? s.p : 0;
  // Where things are: the frame, and in the middle of it the logo, as large as it fits, with the name below if it needs one.
  const x0 = band + 5, l = x0 + 31, r = w - 27, o = 27, u = h - 27, mid = (l + r) / 2, room = r - l - 44, tall = u - o, both = silent(s.name), high = Math.min(room / ratio, tall * (both ? .27 : .46)), wide = high * ratio , cy = o + tall * (both ? .46 : ratio > 1.6 ? .44 : .45);
  const words = () => letters(s.name, room * (both ? .94 : 1), tall * (both ? .2 : .42), { narrow: 62.5, lead: .95, weight: 800 });
  function draw() {
    const [m, g] = sheet(w, h, DENSE * unit); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const add = (c, ...at) => { g.globalCompositeOperation = 'lighter'; g.drawImage(c, ...at); g.globalCompositeOperation = 'source-over'; };
    // Foil: a double line along the strip, a frame with notched corners.
    g.fillStyle = '#f00'; g.fillRect(x0, 0, 3, h); g.fillRect(x0 + 6, 0, 1.2, h); const n = 13; g.strokeStyle = '#f00'; const frame = (d, lw) => { const [L, R, T, B] = [l + d, r - d, o + d, u - d]; g.lineWidth = lw; g.beginPath(); g.moveTo(L + n, T); g.lineTo(R - n, T); g.arc(R, T, n, Math.PI, Math.PI / 2, true); g.lineTo(R, B - n); g.arc(R, B, n, -Math.PI / 2, Math.PI, true); g.lineTo(L + n, B); g.arc(L, B, n, 0, -Math.PI / 2, true); g.lineTo(L, T + n); g.arc(L, T, n, Math.PI / 2, 0, true); g.closePath(); g.stroke(); }; frame(0, 2.1); frame(5.5, 1);
    // Thread, stitch by stitch, along three edges and the strip.
    g.strokeStyle = '#0f0'; g.lineCap = 'round'; g.lineWidth = 2.3; const seam = (x1, y1, x2, y2) => { const len = Math.hypot(x2 - x1, y2 - y1), c = Math.round(len / 11.5), dx = (x2 - x1) / len, dy = (y2 - y1) / len, st = len / c; for (let i = 0; i < c; i++) { const a = (i + .2) * st, e = (i + .8) * st; g.beginPath(); g.moveTo(x1 + dx * a, y1 + dy * a); g.lineTo(x1 + dx * e, y1 + dy * e); g.stroke(); } }; seam(x0 + 17, 11, w - 11, 11); seam(w - 11, 11, w - 11, h - 11); seam(w - 11, h - 11, x0 + 17, h - 11); seam(x0 + 17, h - 11, x0 + 17, 11);
    // The logo, or the name.
    const put = (L, y) => add(tinted(L.canvas, '#f00'), mid - L.w / 2, y, L.w, L.full); let half = high / 2;
    if (name || both) { const N = words(), up = name ? 0 : high + 22, all = up + N.h, y = cy - all / 2; if (sign) add(sign, mid - wide / 2, y, wide, high); put(N, y + up); half = all / 2; } else if (sign) add(sign, mid - wide / 2, cy - high / 2, wide, high);
    // Fine rays from there to the frame, every other one shorter.
    g.save(); g.beginPath(); g.rect(l + 14, o + 14, r - l - 28, u - o - 28); g.clip(); const rx = room * .60, ry = Math.max(rx * .52, half + 26); g.strokeStyle = '#ff0080'; for (let i = 0; i < 96; i++) { const a = (i + .5) / 96 * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), k = i % 2 ? 1.22 : 1, far = i % 4 === 1 ? 300 : 700; if (!skin) g.strokeStyle = (i + 24.5) / 96 % 1 < s.p ? '#f00' : '#3a0000'; g.lineWidth = i % 2 ? .8 : 1.15; g.beginPath(); g.moveTo(mid + c * rx * k, cy + z * ry * k); g.lineTo(mid + c * (rx * k + far), cy + z * (ry * k + far)); g.stroke(); } g.restore(); g.fillStyle = '#000'; g.fillRect(mid - room * .36, u - tall * .13 - 14, room * .72, 44);
    // Below: the site's logo as a stamp, between two lines.
    const sy = u - tall * .13, z = 5.2; g.fillStyle = '#f00'; if (mark) add(mark, mid - 10.5, sy + z * 1.7 - 10.5, 21, 21); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(mid + d * 18, sy + z * 1.7); g.lineTo(mid + d * room * .34, sy + z * 1.7); g.strokeStyle = '#f00'; g.lineWidth = 1.3; g.stroke(); }
    return m;
  }
  // Without WebGL: the same picture in gold on leather, with one soft light. It doesn't move.
  function still() {
    skin = null; map = grain = null; if (gone) return; const m = draw(); surface.width = m.width; surface.height = m.height; const c = surface.getContext('2d'), [gr, gg] = sheet(256, 256, 1), [a, j] = sheet(m.width, m.height, 1), [M, N] = [m.width, m.height]; c.fillStyle = color; c.fillRect(0, 0, M, N);
    gg.drawImage(leather(), 0, 0); const gd = gg.getImageData(0, 0, 256, 256); for (let i = 0; i < gd.data.length; i += 4) gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = 14 + gd.data[i + 2] * .38 + (gd.data[i] - 128) * .7; gg.putImageData(gd, 0, 0); c.globalCompositeOperation = 'hard-light'; c.globalAlpha = .6; const pt = c.createPattern(gr, 'repeat'); pt.setTransform(new DOMMatrix().scale(105 * unit * DENSE / 256)); c.fillStyle = pt; c.fillRect(0, 0, M, N); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const pool = c.createRadialGradient(M * .4, N * .2, 0, M * .4, N * .2, N * .9); pool.addColorStop(0, '#fffa'); pool.addColorStop(.45, '#fff2'); pool.addColorStop(1, '#000c'); c.globalCompositeOperation = 'soft-light'; c.fillStyle = pool; c.fillRect(0, 0, M, N); c.globalCompositeOperation = 'source-over';
    // What's pressed in darkens it, what's foil or thread lies over that.
    j.drawImage(m, 0, 0); const d = j.getImageData(0, 0, M, N), p = d.data, on = new Uint8Array(M * N); for (let i = 0; i < p.length; i += 4) { on[i / 4] = Math.max(p[i], p[i + 1]); p[i + 3] = p[i + 2] * .42; p[i] = p[i + 1] = p[i + 2] = 0; } j.putImageData(d, 0, 0); c.drawImage(a, 0, 0);
    const shine = c.createLinearGradient(0, 0, M, N); (full ? ['#ff9cc8', '#ffe08a', '#a6f0cf', '#fff', '#93c9ff', '#c9a5ff', '#ffb3d6'] : ['#b98534', '#ffe6a6', '#c8923c', '#fff0c4', '#a8742a']).forEach((x, i, l) => shine.addColorStop(i / (l.length - 1), x));
    for (let i = 0; i < on.length; i++) p[i * 4 + 3] = on[i]; j.putImageData(d, 0, 0); j.globalCompositeOperation = 'source-in'; j.fillStyle = shine; j.fillRect(0, 0, M, N); c.drawImage(a, 0, 0); free(m, a, gr); surface.classList.add('on');
  }
  function press() { if (gone) return; if (!skin) return still(); const m = draw(); map = texture(m, {}, map); free(m); grain ??= texture(leather(), { tile: true }); again(); }
  // First what's there at once; the logo a moment later grows out of the leather.
  const grow = () => { if (calm || !skin) return; rise = 0; const t0 = performance.now(), f = t => { if (gone) return; rise = clear(t - t0, 0, 420); again(); if (rise < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  (async () => {
    const wanted = s.logo ? picture(s.logo).catch(() => null) : Promise.resolve(null), in_ = ms => new Promise(r => setTimeout(r, ms, 'late')); let img = await Promise.race([wanted, in_(140)]); const [own] = await Promise.all([Promise.race([logo(), in_(1500)]), lettersReady()]); if (gone) return; if (own?.width) mark = tinted(own, '#f00'); const late = img === 'late'; if (late) { press(); img = await Promise.race([wanted, in_(LATE)]); if (gone) return; if (img === 'late') img = null; }
    if (img) try { sign = stamp(img, wide, DENSE * unit)[0]; } catch { img = null; } if (!img) name = true; if (late) grow(); press(); 
  })();
  // The rays fill up once, while it turns to the front.
  let t0 = 0; const fill = now => { if (have >= s.p) return; t0 ||= now; have = s.p * clear(now - t0, 150, 1100); if (have < s.p) again(); };
  return {
    draw(v, now) { if (!skin || !map) return; const ok = skin.ready(); if (ok === false) return still(); if (ok === null) return void setTimeout(again, 60); fill(now);
      if (paint(surface, skin, W, H, DENSE, [map, grain], { size: [w, h], at: [v.x / unit, v.y / unit], eye: v.eye, col, holo: full ? 1 : 0, have: have * 1.004 - .002, mid: [mid, cy], zone: [mid / w, 1 - cy / h, room / 2 / w, tall * .27 / h], rise, band, soft: Math.log2(DENSE * unit) + .6 })) surface.classList.add('on'); },
    free() { gone = true; drop(map, grain); map = null; free(surface); },
  };
}
