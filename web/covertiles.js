// The cover of every binder that isn't a set with a logo: a little mirror for each of its cards, in the binder's order, the best ones someone has larger. Those they have are in color and catch the light one by one, the others are dark. The name is on a band around it.
// Every tile has two colors of its card at once (data/covers.bin). Pictures come after that, only for the largest ones and only of cards someone has: 60 on a computer, 24 on a phone.
import { DENSE, div, free, letters, lettersReady, rgb, sheet, shiny } from './coverparts.js';
import { begin, drop, LIGHT, material, paint, texture } from './covergl.js';
import { busiest, framed } from './shelf.js';

export const MOST = { desk: 60, phone: 24 }, LEAST = 7; // how many pictures a cover may ask for, and how small a tile may be, in pixels
const FRAG = `uniform sampler2D map, art; uniform vec2 size, at; uniform vec3 eye, col; uniform float holo, thin;${LIGHT}
  void main(){
    vec2 p = vec2(vUv.x, 1. - vUv.y) * size, e = 1.25 * thin / size; vec4 m = texture2D(map, vUv); float id = m.r, rank = floor(m.b * 255. + .5), own = m.g;
    #define OTHER(o) step(.001, distance(texture2D(map, vUv + o).rb, m.rb))
    vec2 rim = vec2(OTHER(vec2(e.x, 0.)) - OTHER(vec2(-e.x, 0.)), OTHER(vec2(0., -e.y)) - OTHER(vec2(0., e.y)));
    vec2 tilt = vec2(h1(vec2(id * 91., rank)) - .5, h1(vec2(rank * 1.7, id * 37.)) - .5) * .34;
    vec3 n = normalize(vec3(tilt + rim * .55, 1.)), V = normalize(vec3(eye.xy + (vec2(.5) - p / size) * .3, eye.z)), L = normalize(vec3(at - p, 330.)), H = normalize(L + V); float s = max(dot(n, H), 0.), dl = max(dot(n, L), 0.);
    vec3 a = texture2D(art, vUv).rgb; float l = dot(a, vec3(.3, .55, .15)); vec3 off = (col * .5 + .035 + a * .05) * (.16 + 2.1 * l * l) * (.7 + .5 * dl) + pow(s, 30.) * .05;
    float flash = pow(s, 34.); vec3 bow = hue(dot(n.xy, vec2(2.2, 1.4)) + p.x / size.x * .8 + p.y / size.y * .5 + eye.x * 1.3), on = a * (.58 + .46 * dl) + flash * mix(vec3(.5), bow * .75, .5 + .3 * holo) * (.34 + .26 * holo) + a * bow * pow(s, 9.) * (.14 + .22 * holo);
    gl_FragColor = vec4(mix(off, on, own), 1.); }`;

// ── where the tiles are ──
// A few cards: rows of tiles of the same shape, each row with at least as many as the one above it. As close to squares as it gets, and none much larger than the others. → [how many in each row]
export function rows(n, w, h) {
  let win = [n], least = Infinity; const go = (left, from, l) => { if (!left) { const a = l.reduce((s, c) => s + 1 / c, 0) * w / h, cost = Math.abs(Math.log(a)) + .22 * Math.max(0, l.at(-1) / l[0] - 3) + .06 * l.length; if (cost < least) { least = cost; win = [...l]; } return; } for (let c = from; c <= left; c++) if (left - c === 0 || left - c >= c) go(left - c, c, [...l, c]); };
  go(n, 1, []); return win;
}
// Many: columns and rows, one tile of hero × hero, and `more` tiles of 2 × 2, so that everything fits without a gap: columns × rows = cards + what the large ones take more. The best one first.
export function grids(n, w, h) {
  const all = [], c0 = Math.sqrt(n * w / h); for (let c = Math.max(3, Math.floor(c0 * .7)); c <= c0 * 1.7 + 3; c++) for (let r = Math.max(4, Math.floor(n / c)); r * c <= n * 1.75 + 24; r++) { const big = Math.max(2, Math.round(Math.min(c, r) * .42)); for (const hero of [big, big - 1, big + 1]) { if (hero < 2 || hero > c - 1 || hero > r - 2) continue; const over = c * r - n - (hero * hero - 1); if (over < 0 || over % 3) continue; const more = over / 3; if (more > n / 5) continue; const cost = Math.abs(Math.log(w / c / (h / r))) * 3 + Math.abs(more / n - .09) * 3 + Math.abs(hero - big) * .12; all.push({ c, r, hero, more, cost }); } } return all.sort((a, b) => a.cost - b.cost);
}
const chance = (() => { let s = 1; return { from: t => { s = 7; for (const ch of String(t)) s = (s * 31 + ch.charCodeAt(0)) % 2147483647 || 1; }, next: () => (s = s * 48271 % 2147483647) / 2147483647 }; })();
function put({ c, r, hero, more }, w, high, belt, seed) {
  const tw = w / c, th = high / r, low = Math.max(1, Math.round(r * .22)), cut = Math.max(hero, r - low), used = Array.from({ length: r }, () => new Uint8Array(c)), tiles = [], take = (x, y, k) => { for (let j = 0; j < k; j++) used[y + j].fill(1, x, x + k); tiles.push({ x: x * tw, y: y * th + (y >= cut ? belt : 0), w: k * tw, h: k * th, k }); };
  const open = (x, y) => x + 2 <= c && y + 2 <= r && !(y < cut && y + 2 > cut) && !used[y][x] && !used[y][x + 1] && !used[y + 1][x] && !used[y + 1][x + 1]; let left = more;
  take(Math.round((c - hero) * (seed === null ? 0 : .55)), Math.max(0, Math.round((cut - hero) * .4)), hero); if (seed !== null) { chance.from(seed); for (let go = 0; left && go < 4000; go++) { const x = Math.floor(chance.next() * (c - 1)), y = Math.floor(chance.next() * (r - 1)); if (open(x, y)) { take(x, y, 2); left--; } } }
  for (let y = 0; y < r - 1 && left; y++) for (let x = 0; x < c - 1 && left; x++) if (open(x, y)) { take(x, y, 2); left--; }
  if (left) return null; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) if (!used[y][x]) take(x, y, 1); return { tiles, y: cut * th };
}
// n cards on a cover of w × h with a band of `belt` around it → { tiles: [{ x, y, w, h, k }], y: where the band begins, per: how many cards share one of the small tiles }. The first tile is the largest, then come the other large ones, then the small ones line by line.
// With so many cards that a tile would be smaller than LEAST, a small tile stands for a few cards that follow each other.
export function plan(n, w, h, belt, seed = '') {
  const high = h - belt;
  if (n === 1) return { tiles: [{ x: 0, y: 0, w, h, k: 9 }], y: h * .97 - belt * 1.35, per: 1 };
  if (n < 14) { const l = rows(n, w, high), a = w / high * l.reduce((s, c) => s + 1 / c, 0), tiles = [], last = l.length - 1; let y = 0, at = high; if (!last) at = high; l.forEach((c, i) => { const tw = w / c, th = tw / a; if (i === last && last) { at = y; y += belt; } for (let x = 0; x < c; x++) tiles.push({ x: x * tw, y, w: tw, h: th, k: l.at(-1) / c }); y += th; }); return { tiles, y: at, per: 1 }; }
  let per = 1, all; for (;; per++) { all = grids(Math.ceil(n / per), w, high).filter(g => Math.min(w / g.c, high / g.r) >= LEAST).slice(0, 40); if (all.length || per > 99) break; }
  // In a small grid the 2 × 2 ones may not find a place: then the next best grid.
  for (const g of all) for (let turn = 0; turn < 3; turn++) { const p = put(g, w, high, belt, turn < 2 ? seed + turn : null); if (p) return { ...p, per }; }
}

// ── the cards ── Which card is on which tile: [{ c, own }], own: 0 to 1. The one on the spine is the largest, the other large ones are the best someone has, the rest is in the binder's order. A card counts as soon as someone has a version of it.
export function deal(cards, owned, first, { tiles, per }) {
  const by = new Map(); for (const c of cards) { const x = by.get(c.grp); if (!x) by.set(c.grp, { c, own: +owned(c) }); else if (!x.own && owned(c)) { x.c = c; x.own = 1; } } const top = first && by.get(first.grp); if (top) top.c = first; const all = [...by.values()], big = tiles.filter(t => t.k > 1).length, best = all.filter(x => x !== top).sort((a, b) => b.own - a.own || (b.c.price ?? 0) - (a.c.price ?? 0)), large = [...top ? [top] : [], ...best].slice(0, Math.max(1, big)), taken = new Set(large), rest = all.filter(x => !taken.has(x)), left = tiles.length - large.length, out = [...large];
  for (let i = 0; i < left; i++) { const l = rest.slice(Math.floor(i * rest.length / left), Math.max(Math.floor(i * rest.length / left) + 1, Math.floor((i + 1) * rest.length / left))); if (l.length) out.push({ c: (l.find(x => x.own) ?? l[0]).c, own: l.reduce((s, x) => s + x.own, 0) / l.length }); } return out;
}
export const different = cards => new Set(cards.map(c => c.grp)).size;

// ── their colors ── data/covers.bin (tilesFile in build/covers.js) → a function: a card's two colors, or those of its type.
const TYPE = { grass: 'ad7 263', fire: 'fa5 921', water: '8df 14a', lightning: 'fe7 b70', psychic: 'daf 639', fighting: 'ea7 731', darkness: '89b 224', metal: 'cde 567', fairy: 'fbd a36', dragon: 'dc8 763', colorless: 'eed 887' };
export function tones(file) {
  const at = new Map(); let hex = new Uint8Array(0); if (file?.byteLength > 4) { const b = new Uint8Array(file), n = new DataView(file).getUint32(0, true); let i = 4, pid = 0; for (let k = 0; k < n; k++) { let d = 0, s = 1, x; do { x = b[i++]; d += (x & 127) * s; s *= 128; } while (x > 127); at.set(pid += d, k * 3); } hex = b.subarray(i); }
  return c => { const k = at.get(+c.pid); if (k !== undefined) { const [a, b, d] = [hex[k], hex[k + 1], hex[k + 2]], f = v => v.toString(16); return [`#${f(a >> 4)}${f(a & 15)}${f(b >> 4)}`, `#${f(b & 15)}${f(d >> 4)}${f(d & 15)}`]; } return (TYPE[c.tags?.find(t => /-type$/.test(t))?.slice(0, -5)] ?? 'ccd 556').split(' ').map(x => `#${x}`); };
}

// Which part of a card's picture is on its tile: the middle of its art, or where the face is. A full art ends a little earlier than on a spine, where the lowest part fades: some have a rule there.
let peek; function crop(img, c, face, a) {
  const f = framed(c), W = img.naturalWidth, H = img.naturalHeight, w = (f.r - f.l - .024) * W, h = (f.b - f.t - .012) * H * (f.r > .95 ? .76 : 1), k = Math.min(w / a, h), cw = k * a; let m = face?.[0] / 100;
  if (!(m >= 0)) try { peek ??= Object.assign(document.createElement('canvas'), { width: 48, height: 32 }).getContext('2d', { willReadFrequently: true }); peek.drawImage(img, (f.l + .012) * W, (f.t + .006) * H, w, h, 0, 0, 48, 32); m = busiest(peek.getImageData(0, 0, 48, 32).data, 48, 32, cw / w); } catch { m = .5; }
  return [(f.l + .012) * W + Math.min(w - cw, Math.max(0, m * w - cw / 2)), (f.t + .006) * H + (h - k) * .4, cw, k];
}

// face: the front, w by h CSS pixels. s: the binder. data: tones(). picture: base.picture. again(): draw once more. phone: fewer pictures.
export function build({ face, w, h, s, data, picture, owned, faces, again, phone }) {
  const n = different(s.of), belt = Math.round(h * (w > h ? .17 : s.name.length > 12 ? .2 : .155)), where = plan(n, w, h, belt, s.key), dealt = deal(s.of, owned, s.card, where), tiles = where.tiles.slice(0, dealt.length), surface = document.createElement('canvas'), band = div('belt'), full = s.p === 1;
  surface.className = 'surface'; band.style.cssText = `top:${where.y.toFixed(1)}px;height:${belt}px`; face.append(surface, band, div('hinge')); if (full) band.classList.add('all');
  const col = rgb(s.two[0]).map((v, i) => (v * .42 + rgb(s.two[1])[i] * .58)), [art, g] = sheet(w, h), [map, k] = sheet(w, h), small = Math.min(...tiles.map(t => Math.min(t.w, t.h))), gap = small < 11 ? .5 : 1, px = v => Math.round(v * DENSE) / DENSE; let skin = begin(still) && material(FRAG, ['map', 'art']), tex = null, gone = false, shine = null, open = 0, dirty = 0;
  const box = t => { const x = px(t.x), y = px(t.y); return [x, y, px(t.x + t.w) - x, px(t.y + t.h) - y]; };
  g.fillStyle = '#0a0b10'; g.fillRect(0, 0, w, h); k.imageSmoothingEnabled = false; k.fillStyle = '#000'; k.fillRect(0, 0, w, h);
  // Two colors each, like a polished stone.
  tiles.forEach((t, i) => { const [x, y, W, H] = box(t), [a, b] = data(dealt[i].c), r = g.createLinearGradient(x + W * .3, y, x + W * .7, y + H); r.addColorStop(.12, a); r.addColorStop(.88, b); g.fillStyle = r; g.fillRect(x + gap / 2, y + gap / 2, W - gap, H - gap); k.fillStyle = `rgb(${1 + (i * 7919 + 13) % 250},${Math.round(dealt[i].own * 255)},${i % 251})`; k.fillRect(x, y, W, H); });
  // Without WebGL: the tiles as they are, the missing ones dark, and a soft light over them that moves.
  function still() {
    if (gone) return; skin = null; tex = null; const c = surface.getContext('2d'); surface.width = art.width; surface.height = art.height; c.drawImage(art, 0, 0); c.scale(DENSE, DENSE); const dark = `rgb(${col.map(v => Math.round(v * 90)).join()})`;
    tiles.forEach((t, i) => { const [x, y, W, H] = box(t), off = 1 - dealt[i].own; if (!off) return; c.globalCompositeOperation = 'saturation'; c.globalAlpha = off; c.fillStyle = '#777'; c.fillRect(x, y, W, H); c.globalCompositeOperation = 'source-over'; c.globalAlpha = off * .8; c.fillStyle = dark; c.fillRect(x, y, W, H); }); c.globalAlpha = 1;
    if (!face.querySelector('.glare')) face.insertBefore(div('glare'), band); surface.classList.add('on');
  }
  const show = () => { if (gone) return; if (!skin) return still(); tex = tex ? [tex[0], texture(art, {}, tex[1])] : [texture(map, { mips: false }), texture(art)]; again(); };
  show(); lettersReady().then(() => { if (gone) return; const L = letters(s.name, w * .84, belt * .62, { narrow: 75, lead: .96, most: w > h ? 2 : 3 }); shine = shiny(L, (w - L.w) / 2 + w * .012, (belt - L.h - L.hang) / 2); band.append(shine); again(); });
  // The pictures: the largest tiles first, a few at a time, and put on the cover in batches.
  const dense = t => Math.min(t.w, t.h) >= 11, most = navigator.connection?.saveData ? 1 : phone ? MOST.phone : MOST.desk, want = tiles.map((t, i) => ({ t, x: dealt[i] })).filter(({ t, x }, i) => x.c.img && dense(t) && (x.own === 1 && where.per === 1 || t.k > 1 && x.own || i === 0)).sort((a, b) => b.t.k - a.t.k || (b.x.c.price ?? 0) - (a.x.c.price ?? 0)).slice(0, most);
  const next = async () => { const q = want.shift(); if (!q || gone) return; const img = await picture(q.x.c.img).catch(() => null); if (gone) return; if (img) try { const [x, y, W, H] = box(q.t); g.drawImage(img, ...crop(img, q.x.c, faces[q.x.c.pid], W / H), x + gap / 2, y + gap / 2, W - gap, H - gap); dirty ||= setTimeout(() => { dirty = 0; show(); }, 110); } catch {} return next(); };
  for (open = 0; open < 6; open++) next();
  return {
    draw(v) { shine?.light(v.x / w); const glare = !skin && face.querySelector('.glare'); if (glare) { glare.style.transform = `translateX(${(v.x / w * 100 - 60).toFixed(2)}%) rotate(18deg)`; return; } if (!skin || !tex) return; const ok = skin.ready(); if (ok === false) return still(); if (ok === null) return void setTimeout(again, 60); if (paint(surface, skin, w, h, DENSE, tex, { size: [w, h], at: [v.x, v.y], eye: v.eye, col, holo: full ? 1 : 0, thin: Math.min(1, Math.max(.35, small / 15)) })) surface.classList.add('on'); },
    free() { gone = true; clearTimeout(dirty); if (tex) drop(...tex); tex = null; free(surface, art, map); },
  };
}
