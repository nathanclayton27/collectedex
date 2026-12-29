// A picture of a page (poster.js): where everything goes on it, what it says and what its file is called. Pure arithmetic, no page needed.
export const SHAPES = { post: [1080, 1350], story: [1080, 1920], wide: [1200, 628] };
export const TALL = 88 / 63;
export const BETWEEN = .031; // from one page of an open binder to the other, in parts of a page's width: as on the site (rings.js)
const GAP = .075, EDGE = .03, RING = .08; // between two cards, in card widths; the edge of a page and the one with the rings, in parts of its width
// Room at the sides, above and below; the name's height, at least and at most, and that of one line; the size of the words. Apps lay their own buttons over both ends of a story.
const FORM = {
  post: { side: 54, top: 54, end: 54, name: [108, 330], line: 150, text: 38, gap: 34 },
  story: { side: 54, top: 190, end: 230, name: [140, 420], line: 190, text: 40, gap: 38 },
  wide: { side: 48, top: 40, end: 40, name: [70, 110], line: 120, text: 30, gap: 28 },
};

// The pages for a card one unit wide: side by side with the rings between them, or one below the other.
function block(cols, rows, pages, stacked) {
  const w = (cols + (cols - 1) * GAP) / (1 - EDGE - RING), h = rows * TALL + (rows - 1) * GAP + 2 * EDGE * w, between = (stacked ? .036 : BETWEEN) * w;
  return { w: stacked ? w : pages * (w + between) - between, h: stacked ? pages * (h + between) - between : h, sheets: Array.from({ length: pages }, (_, i) => ({ x: stacked ? 0 : i * (w + between), y: stacked ? i * (h + between) : 0, w, h, ring: !stacked && pages > 1 && !i ? 'right' : 'left' })) };
}
// name(room, high, line): how high the name gets in this room, at most `high` in all and `line` for one line of it. long: it needs two lines. more: a line of words under the name. bar: whether there's a bar for how far someone is.
// → { w, h, card: [w, h], sheets: [{ x, y, w, h, ring, cells: [[x, y], …] }], text, name: { x, y, w, h }, more, foot: { x, y, w }, site: y, beside, centered }. y of foot and site: the top of the words.
export function plan({ shape, cols, rows, pages = 1, name = (room, high) => high, long = false, more = false, bar = true }) {
  const [W, H] = SHAPES[shape], f = FORM[shape], text = f.text, foot = (bar ? 28 : 0) + text, extra = more ? text * 1.35 : 0, least = f.name[0] * (long ? 1.5 : 1), tries = [];
  for (const stacked of pages > 1 ? [false, true] : [false]) {
    const b = block(cols, rows, pages, stacked), as = stacked ? 1 : 1.15; // an open binder looks more like one than two pages in a column
    tries.push({ b, as, c: Math.min((W - 2 * f.side) / b.w, (H - f.top - f.end - least - extra - foot - 2 * f.gap) / b.h) });
    if (shape === 'wide') tries.push({ b, as: as * 1.3, beside: true, c: Math.min((W - 2 * f.side - 56 - 320) / b.w, (H - 2 * f.top) / b.h) });
  }
  const { b, c, beside = false } = tries.reduce((a, t) => t.c * t.as > a.c * a.as ? t : a), w = b.w * c, h = b.h * c;
  const place = (x, y) => b.sheets.map(s => { const left = x + s.x * c, top = y + s.y * c, wide = s.w * c, in_ = left + wide * (s.ring === 'left' ? RING : EDGE); return { x: left, y: top, w: wide, h: s.h * c, ring: s.ring, cells: Array.from({ length: cols * rows }, (_, i) => [in_ + i % cols * c * (1 + GAP), top + wide * EDGE + Math.floor(i / cols) * c * (TALL + GAP)]) }; });
  const out = { w: W, h: H, card: [c, c * TALL], text, beside, centered: false };
  if (beside) {
    const x = f.side, room = W - 2 * f.side - w - 56, site = H - f.end - text * .8, n = name(room, site - f.top - extra - f.gap * 2 - foot - text, f.line), all = n + extra + f.gap + foot, y = Math.min((H - all) / 2, site - text - all);
    return { ...out, sheets: place(W - f.side - w, (H - h) / 2), name: { x, y, w: room, h: n }, more: y + n + text * .55, foot: { x, y: y + n + extra + f.gap, w: room }, site };
  }
  // What the pages leave over goes to the name first, the rest above and below everything.
  const room = Math.max(w, Math.min(W - 2 * f.side, 620)), x = (W - room) / 2, rest = H - f.top - f.end - extra - foot - 2 * f.gap - h, n = name(room, Math.min(f.name[1], rest), Math.max(f.line, Math.min(f.name[1], rest * .8))), y = f.top + (rest - n) / 2, pages_ = y + n + extra + f.gap, end = pages_ + h + f.gap;
  return { ...out, sheets: place((W - w) / 2, pages_), name: { x, y, w: room, h: n }, more: y + n + text * .55, foot: { x, y: end, w: room }, site: end + (bar ? 28 : 0), centered: room > w + 1 };
}

const count = n => n.toLocaleString('en-US'), some = (n, what) => `${count(n)} ${n === 1 ? what.replace(/s$/, '') : what}`;
// How far someone is. all: the binder's cards, mine: how many of them they have. keeps: whether they've marked any card yet. list: someone's own cards, a wish list or a shared collection. only: 'no' with only the missing ones on show.
// → { text, part }; part: the same from 0 to 1, or null where nothing is counted.
export function progress({ all, mine, what = 'cards', keeps, list, only }) {
  if (list || !keeps || !mine && only !== 'no') return { text: some(all, what), part: null };
  if (only === 'no') return { text: mine < all ? `Still missing ${count(all - mine)} of ${some(all, what)}` : `All ${some(all, what)}`, part: null };
  return { text: mine === all && all > 1 ? `All ${some(all, what)}` : `${count(mine)} of ${some(all, what)}`, part: all ? mine / all : 0 };
}
// pages: their numbers, from 1.
export const pagesSaid = pages => `${pages.length > 1 ? 'pages' : 'page'} ${pages.join(' and ')}`;
export const fileName = (title, pages) => `${title.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'binder'}-${pagesSaid(pages).replace(' and ', ' ').replace(/ /g, '-')}.jpg`;
