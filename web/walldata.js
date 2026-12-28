// The wall's own arithmetic: which card hangs where, in which order, how large, and what's seen through the lens. Without a page, so the tests can use it.
import { nowOf } from './moved.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const TYPES = ['grass', 'fire', 'water', 'lightning', 'psychic', 'fighting', 'darkness', 'metal', 'fairy', 'dragon', 'colorless'];
export const TALL = 88 / 63, CARD = .94; // a card's height, and how much of its place it takes

// ── colors ── A card is drawn in five colors until its picture is needed: frame, name bar, upper and lower half of the picture, text. look: three hex digits each.
const FIVE = [0, 3, 6, 9, 12], rgb = h => [0, 1, 2].map(i => parseInt(h[i], 16) / 15), PLAIN = { grass: '7b6', fire: 'd64', water: '5ad', lightning: 'ec4', psychic: '96b', fighting: 'b75', darkness: '456', metal: '99a', fairy: 'd8b', dragon: '996', colorless: 'bbb' };
export const lookOf = t => t.look ?? 'dc8' + 'eed' + PLAIN[t.type] + PLAIN[t.type] + 'eed'; // a card without a scan
export const colorsOf = look => FIVE.map(i => `#${look.slice(i, i + 3)}`);
const light = ([r, g, b]) => .3 * r + .59 * g + .11 * b;
export const DIM = .42; // how bright the gray ones are
// The card out of its five colors, very small: frame, name bar, a picture that goes from one color to the other with something lighter in the middle, and lines of text. BLOCK: its width and height, with one row more on every side so that enlarging it doesn't bring in the neighbors. → the pixels
export const BLOCK = [24, 33];
export function blockOf(look, gray = false) {
  const [w, h] = BLOCK, d = new Uint8ClampedArray(w * h * 4), c = FIVE.map(i => { const x = rgb(look.slice(i, i + 3)), v = light(x) * DIM; return (gray ? [v, v, v] : x).map(n => n * 255); });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = clamp(x, 1, w - 2) - 1, Y = clamp(y, 1, h - 2) - 1, i = (y * w + x) * 4; let a = c[0], b = a, t = 0, k = 1;
    if (X > 0 && X < 21 && Y > 0 && Y < 30) { if (Y < 3) a = b = c[1]; else if (Y > 3 && Y < 16) { if (X > 1 && X < 20) { t = (Y - 4) / 11; a = c[2]; b = c[3]; k = 1 + .22 * Math.max(0, 1 - ((X - 10.5) / 6) ** 2 - ((Y - 10) / 5) ** 2); } } else if (Y > 16) { a = b = c[4]; if (X > 2 && X < 19 && (Y === 20 || Y === 23 || Y === 26 && X < 13)) k = .8; } }
    for (let j = 0; j < 3; j++) d[i + j] = (a[j] + (b[j] - a[j]) * t) * k; d[i + 3] = 255;
  }
  return d;
}
// The card out of its preview (build/wall.js: all of them in one file, this one the i-th): light for every dot in 16 steps between its darkest and its brightest, color much coarser and smoothed. → the pixels like blockOf, or null if it has none
export const DOTS = [22, 31, 5, 7], EACH = Math.ceil((4 + DOTS[0] * DOTS[1] + DOTS[2] * DOTS[3] * 2) / 2);
export function dotsOf(bytes, n, gray = false) {
  const [dw, dh, cw, ch] = DOTS, from = n * EACH; if (bytes.length < from + EACH || !bytes[from]) return null; const at = k => k & 1 ? bytes[from + (k >> 1)] & 15 : bytes[from + (k >> 1)] >> 4, lo = at(0) * 17, up = (at(1) * 17 - lo) / 15, most = at(2) * 8.5 / 7, C = 4 + dw * dh;
  const [w, h] = BLOCK, d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = clamp(x, 1, w - 2) - 1, Y = clamp(y, 1, h - 2) - 1, i = (y * w + x) * 4, l = lo + at(4 + Y * dw + X) * up; let b = 0, r = 0;
    if (!gray) { const fx = clamp((X + .5) / dw * cw - .5, 0, cw - 1), fy = clamp((Y + .5) / dh * ch - .5, 0, ch - 1), a = Math.floor(fx), c = Math.floor(fy), u = fx - a, v = fy - c, a1 = Math.min(cw - 1, a + 1), c1 = Math.min(ch - 1, c + 1), of = k => (((at(C + (c * cw + a) * 2 + k) * (1 - u) + at(C + (c * cw + a1) * 2 + k) * u) * (1 - v) + (at(C + (c1 * cw + a) * 2 + k) * (1 - u) + at(C + (c1 * cw + a1) * 2 + k) * u) * v) - 7.5) * most; b = of(0); r = of(1); }
    d[i] = l + 1.402 * r; d[i + 1] = l - .344 * b - .714 * r; d[i + 2] = l + 1.772 * b; if (gray) for (let j = 0; j < 3; j++) d[i + j] = l * DIM; d[i + 3] = 255;
  }
  return d;
}
// The color of a card as the eye sees it from far away: strong colors count more than gray ones. For sorting by color.
export function toneOf(look) {
  let sx = 0, sy = 0, sw = 0, sum = 0, bright = 0; FIVE.forEach((at, i) => { const part = [.04, .04, .32, .3, .3][i], c = rgb(look.slice(at, at + 3)), [r, g, b] = c, most = Math.max(...c), C = most - Math.min(...c), h = !C ? 0 : (most === r ? (g - b) / C + 6 : most === g ? (b - r) / C + 2 : (r - g) / C + 4) % 6 * Math.PI / 3, w = part * C; sx += Math.cos(h) * w * C; sy += Math.sin(h) * w * C; sw += w * C; sum += w; bright += part * light(c); });
  return { hue: (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360, strong: sum, bright, pure: sw ? Math.hypot(sx, sy) / sw : 0 };
}

// ── where they hang ── As large as they can be so that all of them fit.
export function grid(n, W, H) {
  let w = 0, cols = 1; for (let c = 5; c <= 120; c++) { const s = Math.min(W / c, H / Math.ceil(n / c) / TALL); if (s > w) { w = s; cols = c; } } const rows = Math.ceil(n / cols), ox = (W - cols * w) / 2, oy = (H - rows * w * TALL) / 2;
  return { cols, rows, w, places: Array.from({ length: n }, (_, i) => ({ c: i % cols, r: Math.floor(i / cols), x: ox + (i % cols + .5) * w, y: oy + (Math.floor(i / cols) + .5) * w * TALL })) };
}
// → [[card, place]…]. By color the wall is filled in columns, so the rainbow goes from left to right, the bright ones on top.
export function sorted(list, places, by) {
  const set = (l, p = places) => l.map((t, i) => [t, p[i]]);
  if (by === 'type') return set([...list].sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || a.n - b.n)); if (by === 'mine') return set([...list].sort((a, b) => !!b.own - !!a.own || a.n - b.n)); if (by !== 'color') return set(list);
  const colored = t => t.tone.strong * t.tone.pure > .075, turned = t => (t.tone.hue + 20) % 360, down = places.slice(0, list.length).sort((a, b) => a.c - b.c || a.r - b.r), out = [];
  const all = [...list.filter(colored).sort((a, b) => turned(a) - turned(b) || a.n - b.n), ...list.filter(t => !colored(t)).sort((a, b) => b.tone.bright - a.tone.bright || a.n - b.n)];
  for (let i = 0, n; i < all.length; i = n) { n = i; while (n < all.length && down[n].c === down[i].c) n++; out.push(...all.slice(i, n).sort((a, b) => b.tone.bright - a.tone.bright)); }
  return set(out, down);
}
// "Fill it up": the ones someone has, and as many others as the slider says, always the same ones first.
export const rank = n => { let h = (n + 10) * 2654435761 >>> 0; h ^= h >>> 15; h = h * 2246822519 >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export function filled(list, many) { const lit = new Set(list.filter(t => t.own)); for (const t of list.filter(t => !t.own).sort((a, b) => rank(a.n) - rank(b.n))) { if (lit.size >= many) break; lit.add(t); } return lit; }

// ── whose card ── stock: the first card of each Pokémon. mine: someone's cards. chosen: { Pokémon's number: card's id }, what they picked for it. byDex: the rule of the Pokédex binder (inDex in app/data.js).
// → the card that hangs there, for each of the stock, or null. No card hangs twice: one that was picked for one of its two Pokémon isn't there for the other.
export function hung({ stock, mine, chosen = {}, has, byDex }) {
  const by = new Map(mine.map(c => [c.id, c])), out = new Array(stock.length).fill(null), taken = new Set();
  stock.forEach((s, i) => { const c = by.get(chosen[s.sp[0]]); if (c?.sp.includes(s.sp[0]) && !taken.has(c.id)) { out[i] = c; taken.add(c.id); } });
  const open = stock.map((s, i) => i).filter(i => !out[i]), left = mine.filter(c => !taken.has(c.id)), got = byDex(open.map(i => stock[i]), left);
  open.forEach((i, k) => { if (got[k]) { out[i] = got[k]; taken.add(got[k].id); } else if (has(stock[i]) && !taken.has(stock[i].id)) { out[i] = by.get(stock[i].id) ?? stock[i]; taken.add(stock[i].id); } });
  for (const i of open) out[i] ??= left.filter(c => c.sp.includes(stock[i].sp[0]) && !taken.has(c.id)).sort((a, b) => (b.price ?? 0) - (a.price ?? 0))[0] ?? null;
  return out;
}
// In which order pictures are fetched for the whole wall: first where no file is needed, then set by set, those with the most of someone's cards first, so few files bring many.
export function bySet(list, easy) { const many = new Map(), of = t => t.card.from ?? ''; for (const t of list) many.set(of(t), (many.get(of(t)) ?? 0) + 1); return [...list].sort((a, b) => easy(b) - easy(a) || many.get(of(b)) - many.get(of(a)) || (of(a) < of(b) ? -1 : of(a) > of(b) ? 1 : rank(a.n) - rank(b.n))); }
// What's kept of the choices: numbers and card ids, nothing else, and old ids as they are today.
export const picks = saved => Object.fromEntries(Object.entries(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}).filter(([n, id]) => /^\d{1,5}$/.test(n) && typeof id === 'string' && /^\d{1,9}(-[a-z0-9]{1,8})?$/i.test(id)).slice(0, 3000).map(([n, id]) => [n, nowOf([id])[0]]));

// Someone's cards out of the list of all cards (data/all.json): only what decides where they hang, so the sets' own files aren't needed for that. has(id): whether they have it. from: its set.
export function ownIn(all, has) {
  const out = new Map(); for (const [from, text] of [...all.sets, ['', all.rest]]) for (const x of text ? text.split(';') : []) { const at = x.indexOf('|'), id = x.slice(0, at); if (!has(id) || out.has(id)) continue; const [, , price, kin = ''] = x.split('|'); out.set(id, { id, from, price: price === '' ? null : +price, sp: kin.replace('!', '').split('.').filter(Boolean).map(Number) }); }
  return [...out.values()];
}

// ── closer ── v: { z, x, y }, how many times larger, and where the left upper corner is. The wall always covers its place.
export const held = ({ z, x, y }, W, H, most) => { const k = clamp(z, 1, most); return { z: k, x: clamp(x, W - W * k, 0), y: clamp(y, H - H * k, 0) }; };
// Larger or smaller, with the point under the finger staying where it is.
export const zoomed = (v, z, px, py, W, H, most) => { const k = clamp(z, 1, most); return held({ z: k, x: px - (px - v.x) * k / v.z, y: py - (py - v.y) * k / v.z }, W, H, most); };
// Through the lens: where a point at (x, y) is seen when the lens is at (px, py), and how much larger. R: how far it reaches, D: how strong it is.
// ox, oy: how far its middle is pushed away from the edge of the wall, so the largest card is never cut off.
export function bent(x, y, px, py, R, D, ox = 0, oy = 0) { const dx = x - px, dy = y - py, d = Math.hypot(dx, dy); if (d >= R || !D) return null; const q = d / R, n = (D + 1) * q / (D * q + 1), k = (1 - q) ** 1.5; return { x: (d > .01 ? px + dx / d * n * R : x) + ox * k, y: (d > .01 ? py + dy / d * n * R : y) + oy * k, s: (D + 1) / (D * q + 1) ** (.76 + .32 * q), d }; }
export const eased = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;

// A Pokémon by its name or number. whole: only if it's exactly that one.
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’'.:-]/g, '').replace(/\s+/g, ' ').trim();
export function wanted(list, text, whole = false) { const q = flat(text), n = /^(?:no )?0*(\d+)$/.exec(q)?.[1]; if (n) return list.find(t => t.n === +n) ?? null; const same = list.find(t => flat(t.name) === q); return same || whole || q.length < 2 ? same ?? null : list.find(t => flat(t.name).startsWith(q)) ?? list.find(t => flat(t.name).split(' ').some(w => w.startsWith(q))) ?? null; }
