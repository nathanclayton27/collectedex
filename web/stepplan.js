// "Step back" on the front page (step.js): one card, its page, its binder, all 1,025. What can be worked out without a page: where everything is, how the camera goes from one to the next, and what the address says.
import { grid, TALL } from './walldata.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
// In millimeters, as real pages are: a pocket, what's between two of them, the edge of a page, and the space between two pages.
export const PW = 63, PH = 88, GAP = 4.6, PAD = 6.5, PAGEW = 3 * PW + 2 * GAP + PAD * 2, PAGEH = 3 * PH + 2 * GAP + PAD * 2, BETWEEN = 15;

// ── where everything is ──
// The pages of a binder with n pockets, side by side, so that they're as large as w by h allows. page(i), card(i): the left upper corner in millimeters.
export function pagesOf(n, w, h) {
  const many = Math.max(1, Math.ceil(n / 9)); let best = 0, cols = 1;
  for (let c = 1; c <= many; c++) { const rows = Math.ceil(many / c), k = Math.min(w / (c * PAGEW + (c - 1) * BETWEEN), h / (rows * PAGEH + (rows - 1) * BETWEEN)); if (k > best) { best = k; cols = c; } }
  const rows = Math.ceil(many / cols), page = i => [i % cols * (PAGEW + BETWEEN), Math.floor(i / cols) * (PAGEH + BETWEEN)];
  return { many, cols, rows, w: cols * PAGEW + (cols - 1) * BETWEEN, h: rows * PAGEH + (rows - 1) * BETWEEN, page, card: i => { const [x, y] = page(Math.floor(i / 9)), k = i % 9; return [x + PAD + k % 3 * (PW + GAP), y + PAD + Math.floor(k / 3) * (PH + GAP)]; } };
}
// rooms: where the card, the page and the binder go on the screen, each [left, top, right, bottom]. hall: the same for the wall. n: pockets in the binder, at: which one it starts with, of: how many Pokémon, no: which of them this is, from 0.
// → { V, book, wall }. V: for each of the four steps how large a millimeter is (S), and where the binder's corner is (x, y).
export function layout({ rooms, hall, n, at, of, no }) {
  const [, , [l, t, r, b]] = rooms, book = pagesOf(n, r - l, b - t), wall = grid(of, hall[2] - hall[0], hall[3] - hall[1]); wall.x = hall[0]; wall.y = hall[1];
  const fit = ([l, t, r, b], [x, y], w, h) => { const S = Math.min((r - l) / w, (b - t) / h); return { S, x: (l + r) / 2 - (x + w / 2) * S, y: (t + b) / 2 - (y + h / 2) * S }; };
  const p = wall.places[no], S = Math.min(wall.w * .94 / book.w, wall.w * TALL * .94 / book.h);
  return { book, wall, V: [fit(rooms[0], book.card(at), PW, PH), fit(rooms[1], book.page(Math.floor(at / 9)), PAGEW, PAGEH), fit(rooms[2], [0, 0], book.w, book.h), { S, x: wall.x + p.x - book.w / 2 * S, y: wall.y + p.y - book.h / 2 * S }] };
}
// The camera between two steps: it goes away evenly, and the one point both have in common stays where it is. Around each step it rests a little.
export function between(a, b, t) { if (t <= 0) return a; if (t >= 1) return b; const S = a.S * (b.S / a.S) ** t, k = Math.abs(a.S - b.S) < 1e-9 ? t : (S - a.S) / (b.S - a.S); return { S, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
export const view = (V, z) => { const i = clamp(Math.floor(z), 0, V.length - 2); return between(V[i], V[i + 1], smooth((z - i - .1) / .8)); };
// When nobody scrolls any more: the step it goes on to. from: the one it left, z: where it is, way: 1 when the last movement went down, −1 up. A little movement counts, so one turn of the wheel is a step. few: what's too little.
export const settled = (from, z, way = Math.sign(z - from), few = .09) => clamp(Math.abs(z - from) < few ? from : way > 0 ? Math.ceil(z - few) : Math.floor(z + few), 0, 3);
// Which Pokémon hangs at (x, y) on the wall, −1 for none.
export function whoAt(wall, x, y) { const { places, w, cols } = wall, a = places[0], c = Math.round((x - wall.x - a.x) / w), r = Math.round((y - wall.y - a.y) / (w * TALL)), i = r * cols + c; return c >= 0 && c < cols && r >= 0 && i < places.length ? i : -1; }
// A year of a card's prices for a line as small as a word: thirteen of them, and what it cost a year ago if that's known. points: [{ day, v }] as in past.js, oldest first, v in cents or null. Less than a month says nothing.
export function yearOf(points) {
  const at = p => Date.parse(p.day), l = (points ?? []).filter(p => p.v !== null), end = l.length && at(l.at(-1)), start = end - 365 * 864e5; if (l.length < 2) return null;
  const from = Math.max(start, at(l[0])), near = t => l.reduce((a, p) => Math.abs(at(p) - t) < Math.abs(at(a) - t) ? p : a), was = near(start); if (end - from < 28 * 864e5) return null;
  return { line: Array.from({ length: 13 }, (_, i) => near(from + (end - from) * i / 12).v), ...(Math.abs(at(was) - start) < 21 * 864e5 && { was: was.v }) };
}
