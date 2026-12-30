// A link to someone's cards (visit.js): what stands in it, which of the cards are shown in each part, and where they lie. Nothing here needs a page (test/visit.test.js).
import { packed, unpacked } from './share.js';

export const RATIO = 1.397, MOST = 48, FEW = 9; // MOST: how many lie on the wall and in the fan. The link may have thousands, and a phone gets by with these. FEW: how many are asked about at a time

// ── the link ── #cards=<how many>.<the cards>~<first name>~<w for a wish list>, as "My collection" makes it. Older ones have no number, and some have no name.
export const nameIn = text => [...String(text ?? '').normalize('NFC').replace(/\s+/g, ' ').replace(/[^\p{L}\p{N}\p{M} &.'’-]/gu, '').trim()].slice(0, 24).join('').trim();
// { ids, cut, of, name, wished }. cut: its end is missing, and some cards with it. of: how many there were.
export function fromLink(hash) {
  const said = new URLSearchParams(String(hash).replace(/^[#?]/, '')).get('cards') ?? '', [code, name, w] = said.split('~'), { ids, cut } = unpacked(code), n = /^([0-9a-z]{1,4})\.[\w-]/.exec(code)?.[1];
  return { ids, cut, of: cut ? parseInt(n, 36) : ids.length, name: nameIn(nameIn(name).replace(/[ .&'’-]+$/, '')), wished: w === 'w' };
}
export const linkOf = (ids, name = '') => `#cards=${packed(ids)}${nameIn(name) ? `~${encodeURIComponent(nameIn(name)).replace(/'/g, '%27')}` : ''}`;
export const whose = name => `${name}${/s$/i.test(name) ? '’' : '’s'}`;

// Is it one's own link? Then everything in it is here, and nearly everything that's here is in it. With only a few cards a friend may just have the same ones, so then the name has to be one's own too.
export const isOwn = (ids, name, have, called) => { const mine = new Set(have), bare = new Set(have.map(id => id.split('-')[0])); return ids.length > 0 && ids.every(id => mine.has(id) || bare.has(id)) && ids.length >= have.length * .9 && (ids.length > 12 || nameIn(name) === nameIn(called)); };
// Somebody without cards of their own, or with only those they've just marked here.
export const isNew = (ids, have) => { const all = new Set(ids); return have.length <= 12 && have.every(id => all.has(id)); };

// ── which cards ──
// The ones people know who don't collect. Only for the order in which somebody is asked about cards.
const KNOWN = new Set([25, 1, 4, 7, 6, 9, 3, 39, 52, 54, 94, 129, 130, 131, 133, 143, 149, 150, 151, 152, 155, 158, 172, 175, 196, 197, 249, 250, 258, 384, 448, 658, 700, 778, 906, 909, 912]);
const old = (a, b) => a.d - b.d || parseInt(a.id) - parseInt(b.id) || (a.id < b.id ? -1 : 1), dear = (a, b) => (b.price ?? 0) - (a.price ?? 0) || parseInt(a.id) - parseInt(b.id);
const once = (list, key) => { const seen = new Set(); return list.filter(c => !seen.has(key(c)) && seen.add(key(c))); };

// species: number of a Pokémon → { slug, name, line, total }. Without it there's no family.
export function story(cards, species = new Map()) {
  const all = cards.toSorted(old), n = all.length; if (!n) return null;
  // One of each card, those with a picture first: a card and its reverse holo look the same from here.
  const one = once([...all.filter(c => c.img), ...all.filter(c => !c.img)], c => c.grp), single = new Set(one), rest = all.filter(c => !single.has(c));
  // The Pokémon and its relatives they have most of. Not when that's everything they have, and not for two.
  const kin = new Map(); for (const c of all) for (const line of new Set((c.sp ?? []).map(id => species.get(id)?.line).filter(x => x !== undefined))) { if (!kin.has(line)) kin.set(line, []); kin.get(line).push(c); }
  const worth = l => l.reduce((a, c) => a + (c.price ?? 0), 0), most = [...kin].sort((a, b) => b[1].length - a[1].length || worth(b[1]) - worth(a[1]))[0]; let family = null;
  if (most && most[1].length > 2 && most[1].length < n) {
    const by = new Map(); for (const c of most[1]) for (const id of c.sp) if (species.get(id)?.line === most[0]) by.set(id, (by.get(id) ?? 0) + 1);
    const eevee = species.get(133), top = eevee?.line === most[0] ? eevee : [...by].map(([id, k]) => [species.get(id), k]).sort((a, b) => b[1] - a[1] || b[0].total - a[0].total)[0][0], looks = new Set(once([...most[1]].sort(dear), c => c.grp));
    family = { name: top.name, kin: by.size > 1, n: most[1].length, cards: [...looks, ...most[1].filter(c => !looks.has(c))].slice(0, 16).sort(old) };
  }
  // What a visitor may have too: Pokémon everybody knows first, then what costs least, each Pokémon once before the next ones.
  const cheap = one.filter(c => c.img).sort((a, b) => !(KNOWN.has(a.sp?.[0])) - !(KNOWN.has(b.sp?.[0])) || (a.price ?? 1e6) - (b.price ?? 1e6) || old(a, b)), first = new Set(once(cheap, c => c.sp?.[0] ?? c.name)), easy = [...first, ...cheap.filter(c => !first.has(c))].slice(0, FEW * 5);
  // The wall: the oldest and the newest, whoever comes up later, and then from each year as many as its part of all of them, the dearest first.
  const show = new Set([one.toSorted(old)[0], one.toSorted(old).at(-1), ...(family?.cards ?? []), ...easy.slice(0, FEW)]), years = new Map(); for (const c of [...one, ...rest]) if (!show.has(c)) years.set(c.year, [...years.get(c.year) ?? [], c]);
  const left = [...years.values()].map(l => ({ l: l.sort((a, b) => !a.img - !b.img || single.has(b) - single.has(a) || dear(a, b)), n: l.length, got: 0 }));
  while (show.size < Math.min(MOST, n)) { const x = left.filter(x => x.l.length).sort((a, b) => b.n / (b.got + 1) - a.n / (a.got + 1))[0]; show.add(x.l.shift()); x.got++; }
  return { n, first: all[0].year, last: all.at(-1).year, show: [...show].slice(0, MOST).sort(old), family, easy: (easy.length ? easy : one.slice(0, FEW)) };
}
// Next to one's own cards. Of each part only some lie on the screen, those that are there already first.
export function between(cards, has, wants, there = new Set()) {
  const parts = { b: [], a: [], c: [] }; for (const c of cards) parts[has(c) ? 'a' : wants(c) ? 'b' : 'c'].push(c); const most = { a: 14, b: 8, c: 24 };
  return Object.fromEntries(Object.entries(parts).map(([k, l]) => [k, { n: l.length, cards: once([...l].sort((x, y) => !x.img - !y.img || there.has(y) - there.has(x) || dear(x, y)), c => c.grp).slice(0, most[k]).sort(old) }]));
}

// ── where they lie ── Everything is counted from the middle of the window: { x, y, z, ry, r, s, o, top }. s: 1 is a card as wide as SIZE.
export const SIZE = 160;
// The number of columns with which n cards become largest in w by h.
export function fit(n, w, h, gap = .06) { let best = { s: 0, c: 1, rows: 1 }; for (let c = 1; c <= n; c++) { const rows = Math.ceil(n / c), s = Math.min(w / (c + (c - 1) * gap), h / (rows * RATIO + (rows - 1) * gap)); if (s > best.s) best = { s, c, rows }; } return { w: Math.max(best.s, 1), c: best.c, rows: best.rows, gap: best.s * gap }; }
// Where card i of n lies in such a grid around x, y. The last row stands in the middle.
export function cell(i, n, g, x = 0, y = 0) { const row = Math.floor(i / g.c), inRow = Math.min(g.c, n - row * g.c), col = i - row * g.c, sx = g.w + g.gap, sy = g.w * RATIO + g.gap; return { x: x + (col - (inRow - 1) / 2) * sx, y: y + (row - (g.rows - 1) / 2) * sy }; }
const most = (g, w) => g.w > w ? { ...g, w, gap: g.gap * w / g.w } : g; // not larger than w
export const grid = (n, box, gap, up = 240) => { const g = most(fit(n, box.w, box.h, gap), up); return Array.from({ length: n }, (_, i) => ({ ...cell(i, n, g, box.x, box.y), s: g.w / SIZE, top: 5 })); };

// All of them around whoever stands in the middle. Few cards fit in front of them and lie above the words; many go on behind the words and to both sides. turn: how far one can look around, in degrees.
// v: the window (viewOf). low: a phone held sideways. wide: a computer, or a tablet held sideways; upright it's a large phone, k times as wide as one.
export const viewOf = (W, H) => { const low = H < 480 && W > H * 1.25; return { W, H, low, wide: W > 700 && W > H || low, k: Math.max(1, W / 400) }; };
// end: where the words begin.
export function wall(n, { W, H, wide, low, k }, end = H * .66) {
  const R = wide ? 760 : 430 * k, rows = n > 30 ? wide ? 4 : 6 : 0;
  if (!rows) { const top = low ? 12 : 72, box = { w: wide ? W * .8 : W - 36, h: end - 12 - top, x: 0, y: (end - 12 + top - H) / 2 }, list = grid(n, box, n > 6 ? .08 : .1, wide ? 260 : 250); return { R, turn: 2.5, list: list.map(p => ({ ...p, z: 0, ry: 0 })) }; }
  const cols = Math.ceil(n / rows), w = Math.min((H * (wide ? 1 : .9)) / rows / RATIO - 8, wide ? 200 : 104 * k), step = (w + 9) / R, last = n - (rows - 1) * cols, up = wide ? -H * .03 : -H * .075;
  return { R, turn: Math.max(8, ((cols - 1) * step * 57.2958 - Math.atan(W / 2 / R) * 57.2958) / 2 + 9), list: Array.from({ length: n }, (_, i) => { const row = Math.floor(i / cols), a = (i % cols - ((row === rows - 1 ? last : cols) - 1) / 2) * step; return { x: R * Math.sin(a), z: R - R * Math.cos(a), ry: -a * 57.2958, y: up + (row - (rows - 1) / 2) * (w * RATIO + 9), s: w / SIZE }; }) };
}
// The row of years: a fan along the lower edge, and the card whose turn it is above it. top: where the words end, foot: where the buttons begin.
export function fan(n, { W, H, wide, low, k }, top, foot) {
  const w = low ? 62 : wide ? 118 : Math.min(84 * k, 130), rho = wide ? 1250 : 430 * k, a = n < 2 ? 0 : Math.min((n - 1) * (wide ? 3.2 : 5.5), wide ? 27 : 24, Math.asin(Math.min(.9, W * (wide ? .41 : .43) / rho)) * 57.2958), drop = rho * (1 - Math.cos(a / 57.2958)), y = foot - w * RATIO / 2 - drop - H / 2, edge = y - w * RATIO / 2 - 24, from = (wide ? 12 : top + 12) - H / 2;
  const hero = Math.max(40, Math.min(wide ? 250 : 230 * Math.min(k, 1.6), (edge - from) / RATIO)); return { w, rho, a, y, hero: { x: wide ? W * .06 : 0, y: edge - Math.max(hero * RATIO, Math.min(edge - from, hero * RATIO + 24)) / 2, w: hero } };
}
export function fanned(f, i, n, active) { const a = n < 2 ? 0 : -f.a + 2 * f.a * i / (n - 1), near = Math.abs(i - active), lift = near < 4 ? (4 - near) * 5 : 0, q = a / 57.2958; return { x: Math.sin(q) * (f.rho + lift), y: f.y + f.rho - Math.cos(q) * (f.rho + lift), r: a, s: f.w / SIZE, top: i }; }
export const alongFan = (f, x, y, n) => Math.min(n - 1, Math.max(0, Math.round((Math.atan2(x, f.y + f.rho - y) * 57.2958 / (f.a || 1) + 1) / 2 * (n - 1))));
// Next to one's own: one above the other on a phone, side by side on a computer. parts: those there are, [key, how many lie there]. Gives { key: { x, y, w, h } }; the words stand right above each.
export function zones(parts, { W, H, wide, low }, top, foot, left = 0) {
  const share = { a: wide ? 1 : 1, b: wide ? 1.35 : 1.5, c: wide ? 1.15 : 1.2 }, order = wide ? ['a', 'b', 'c'] : ['b', 'a', 'c'], l = order.filter(k => parts.some(p => p[0] === k)), sum = l.reduce((a, k) => a + share[k], 0), out = {}, LABEL = low ? 42 : 30, GAP = low ? 24 : wide ? 44 : 14;
  if (!wide) { let y = top - H / 2; const room = foot - top - l.length * LABEL - (l.length - 1) * GAP; for (const k of l) { const h = room * share[k] / sum; out[k] = { x: 0, y: y + LABEL + h / 2, w: W - 36, h, max: W - 24 }; y += LABEL + h + GAP; } return out; }
  let x = left - W / 2 + 30; const room = W - left - 60 - (l.length - 1) * GAP, h = foot - top - LABEL; for (const k of l) { const w = room * share[k] / sum; out[k] = { x: x + w / 2, y: top + LABEL + h / 2 - H / 2, w, h, max: w + GAP - 8 }; x += w + GAP; } return out;
}
