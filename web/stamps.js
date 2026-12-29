// What a version has on it and our scan doesn't: stamps, drawn after photos of real ones, and the 1st Edition stamp taken off a scan of an Unlimited card's twin.
// build/stamps.js says which card gets what, and where. It travels behind the picture's address, so whoever loads the picture (base.js) gets it with the stamp:
// A reverse holo's small print is made from the scan's own (smallprint.js): print,m on a Pokémon, print,t on others. It comes first, stamps go over it.
//   …/low.webp#v=play,r,.972,.477,.207;gold,l,.11,.456,.13,STAFF     name, side (l, r), that edge, the lower edge, width: parts of the card, then words if it has any
// The drawings are in stampart.js, which is only loaded for a picture that needs one.
import { lazy } from './get.js';
let drawings; const draw = () => drawings ??= lazy(() => import('./stampart.js')).catch(e => { drawings = null; throw e; }), PLAIN = /^(heal|logo|print)$/;
// "play,r,.972,.477,.207" and so on, read
export const layersOf = key => key.split(';').map(l => { const [name, side, x, y, w, words = ''] = l.split(','); return { name, side, x: +x, y: +y, w: +w, words: decodeURIComponent(words) }; });

// Where the middle of the 1st Edition stamp's ball can be on a Pokémon, a Trainer and an Energy card and on Rocket's Mewtwo (left, top, right, bottom as parts of the card; no two scans are the same), and a clean piece of the same paper near it
const FIRST = { p: [.062, .551, .086, .566, .044, .445, .074, .512], t: [.193, .908, .214, .925, .250, .892, .282, .928], e: [.860, .080, .880, .097, .910, .045, .936, .112], m: [.062, .474, .090, .496, .044, .390, .074, .455] };
// Takes it off: finds the black ball, fills its shape and that of the word around it from the colors all around, and gives it the grain of that piece of paper. A scan without the stamp stays as it is.
function heal(x, w, h, kind) {
  const f = FIRST[kind].map((v, i) => Math.round(v * (i % 2 ? h : w))), R = Math.max(5, Math.ceil(w * .039)), r = w * .0215, m = R + 2, l = Math.max(0, f[0] - m), t = Math.max(0, f[1] - m), W = f[2] + m - l, H = f[3] + m - t, d = x.getImageData(l, t, W, H), p = d.data, lum = (q, y) => { const i = (y * W + q) * 4; return p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; };
  const [sl, st, sr, sb] = f.slice(4), S = sr - sl, T = sb - st, g = x.getImageData(sl, st, S, T).data; let paper = 0; for (let i = 0; i < g.length; i += 4) paper += (g[i] * .3 + g[i + 1] * .59 + g[i + 2] * .11) * 4 / g.length;
  let best = 1e9, X = 0, Y = 0, ring = 0; const inner = w * .0165; for (let cy = f[1] - t; cy <= f[3] - t; cy++) for (let cx = f[0] - l; cx <= f[2] - l; cx++) { let a = 0, n = 0, o = 0, k = 0; for (let y = -Math.ceil(r); y <= r; y++) for (let q = -Math.ceil(r); q <= r; q++) { const e = Math.hypot(q, y); if (e <= inner) { a += lum(cx + q, cy + y); n++; } else if (y > 0 && e > w * .0195 && e <= r) { o += Math.min(paper, lum(cx + q, cy + y)); k++; } } const v = a / n - o / k; if (v < best) best = v, X = cx, Y = cy, ring = o / k; }
  if (best > -ring * .25) return;
  const gone = new Uint8Array(W * H), all = []; for (let y = 1; y < H - 1; y++) for (let q = 1; q < W - 1; q++) { const e = Math.hypot(q - X, y - Y); if (e <= r || e <= R && y <= Y + w * .007) gone[y * W + q] = 1, all.push(y * W + q); }
  const B = Math.max(1, Math.round(w * .006)), back = (v, n) => { v %= 2 * n; return v < n ? v : 2 * n - 1 - v; };
  for (const c of [0, 1, 2]) {
    const v = new Float32Array(W * H); let sum = 0, n = 0; for (let i = 0; i < v.length; i++) v[i] = p[i * 4 + c]; for (const i of all) for (const j of [i - 1, i + 1, i - W, i + W]) if (!gone[j]) sum += v[j], n++; for (const i of all) v[i] = sum / n;
    for (let k = 0; k < 160; k++) for (let j = 0; j < all.length; j++) { const i = all[k % 2 ? all.length - 1 - j : j]; v[i] += 1.8 * ((v[i - 1] + v[i + 1] + v[i - W] + v[i + W]) / 4 - v[i]); }
    for (const i of all) { const q = back(i % W, S), y = back((i / W) | 0, T); let a = 0, k = 0; for (let u = Math.max(0, y - B); u <= Math.min(T - 1, y + B); u++) for (let o = Math.max(0, q - B); o <= Math.min(S - 1, q + B); o++) a += g[(u * S + o) * 4 + c], k++; p[i * 4 + c] = v[i] + Math.max(-26, Math.min(26, g[(y * S + q) * 4 + c] - a / k)); }
  }
  x.putImageData(d, l, t);
}
// Where a set's logo is: its address, or its name at TCGdex.
export const logoAt = words => /^https:/.test(words) ? words : `https://assets.tcgdex.net/en/${words}/logo.webp`;
// Loads the drawings for `key`, if it has any. A picture can ask for them while its scan is still on its way.
export const ahead = key => layersOf(key).some(l => !PLAIN.test(l.name)) ? draw() : null;
// Paints the layers of `key` over a picture that's already on the canvas. find(address): a picture, or null.
// Where a stamp is, the picture gets a trace see-through (250 of 255, nobody sees it): that's how the foil's shader knows that there's ink on top of it (inked in foilfx.js).
const UNDER = /^(leaguefoil|ballfoil)$/; // this one is in the foil itself
export async function stampOn(canvas, key, find) {
  const { svgOf } = await ahead(key) ?? {};
  const x = canvas.getContext('2d'), w = canvas.width, h = canvas.height; let all = true;
  for (const { name, side, x: at, y, w: wide, words } of layersOf(key)) {
    if (name === 'heal') { heal(x, w, h, side); continue; }
    if (name === 'print') { const { reversePrint, stripOf } = await lazy(() => import('./smallprint.js')), at = stripOf(w, h), d = x.getImageData(...at); if (reversePrint(d.data, w, h, side !== 't')) x.putImageData(d, at[0], at[1]); continue; } // m: a Pokémon, t: a Trainer or an Energy card
    const pic = await find(name === 'logo' ? logoAt(words) : 'data:image/svg+xml,' + encodeURIComponent(svgOf(name, words))); if (!pic) { all = false; continue; }
    const W = wide * w, H = W * pic.naturalHeight / pic.naturalWidth; x.imageSmoothingQuality = 'high'; const place = [pic, side === 'r' ? at * w - W : at * w, y * h - H, W, H]; x.drawImage(...place);
    if (!UNDER.test(name)) { x.save(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .021; x.drawImage(...place); x.restore(); }
  }
  return all;
}

// The same as a picture of its own, kept as long as the page is open. i: the scan
export async function withStamp(i, key, find) {
  const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0);
  if (!await stampOn(c, key, find)) return i; // not half of it
  const blob = await new Promise(done => c.toBlob(done, 'image/webp', .93)); if (!blob) return i;
  const out = new Image(); out.src = URL.createObjectURL(blob); await out.decode(); return out;
}
// For pages without the app: an <img> whose address has the stamps behind it.
const load = src => new Promise(done => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
export async function dress(img) { const src = img.src, at = src.indexOf('#v='); if (at < 0) return; const i = await load(src.slice(0, at)), x = i && await withStamp(i, src.slice(at + 3), load); if (x && x !== i && img.src === src) img.src = x.src; }
