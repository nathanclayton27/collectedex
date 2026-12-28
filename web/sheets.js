// Which paper card goes where on which sheet, in millimeters. Pure arithmetic, no page needed.
export const CARD = [63, 88];
export const PAPER = { letter: [215.9, 279.4], a4: [210, 297], tabloid: [279.4, 431.8], a3: [297, 420] };
const EDGE = 5; // most printers can't reach closer to the edge

// pages: the binder's pages as layout() in calc.js makes them: lists of cards, null for a pocket that stays empty. cols, rows: pockets on a page.
// keep: 'place' (cards someone has leave a blank spot), 'close' (only what's missing, no gaps), 'all'. has(card): whether someone has it.
// → { how, w, h, sheets: [{ cells: [{ card, x, y, page, at, blank }], tags: [{ x, y, page, row? }], foot: [x, y] }] }. All sheets lie the same way round.
export function sheets(pages, { cols, rows, paper = 'letter', keep = 'place', has = () => false }) {
  const [W, H] = CARD, [a, b] = PAPER[paper], fits = [[a, b], [b, a]].map(([w, h]) => ({ w, h, ax: Math.floor((w - 2 * EDGE) / W), ay: Math.floor((h - 2 * EDGE) / H) }));
  const all = pages.flatMap((list, page) => list.map((card, at) => card && { card, page, at })).filter(Boolean), blank = q => keep === 'place' && has(q.card), printed = s => s.cells.some(q => !q.blank);
  const whole = fits.map(f => ({ ...f, px: Math.floor(f.ax / cols), py: Math.floor(f.ay / rows) })).filter(f => f.px && f.py).sort((x, y) => y.px * y.py - x.px * x.py)[0], byRow = fits.filter(f => cols <= f.ax).sort((x, y) => y.ay - x.ay)[0], out = [];
  if (keep !== 'close' && whole) {
    const { w, h, px, py } = whole, n = px * py, gap = px > 1 ? Math.min(12, (w - 2 * EDGE - px * cols * W) / (px - 1)) : 0, room = py > 1 ? Math.min(12, (h - 2 * EDGE - 8 - py * rows * H) / (py - 1)) : 0, down = room < 4 ? 0 : room, x0 = (w - px * cols * W - (px - 1) * gap) / 2, y0 = (h - py * rows * H - (py - 1) * down) / 2, spot = p => [x0 + p % n % px * (cols * W + gap), y0 + Math.floor(p % n / px) * (rows * H + down)];
    for (let p = 0; p < pages.length; p += n) { const on = all.filter(q => q.page >= p && q.page < p + n); out.push({ foot: [x0, y0 + py * rows * H + (py - 1) * down], tags: [...new Set(on.map(q => q.page))].map(page => ({ x: spot(page)[0], y: spot(page)[1], page })), cells: on.map(q => ({ ...q, x: spot(q.page)[0] + q.at % cols * W, y: spot(q.page)[1] + Math.floor(q.at / cols) * H, blank: blank(q) })) }); }
    return { how: 'whole', w, h, sheets: out.filter(printed) };
  }
  if (keep !== 'close' && byRow) {
    const { w, h, ay } = byRow, x0 = (w - cols * W) / 2, y0 = (h - ay * H) / 2, rowOf = q => q.page * rows + Math.floor(q.at / cols), last = Math.max(-1, ...all.map(rowOf));
    for (let r = 0; r <= last; r += ay) { const on = all.filter(q => rowOf(q) >= r && rowOf(q) < r + ay); out.push({ foot: [x0, y0 + ay * H], tags: [...new Set(on.map(rowOf))].map(k => ({ x: x0, y: y0 + (k - r) * H, page: Math.floor(k / rows), row: k % rows })), cells: on.map(q => ({ ...q, x: x0 + q.at % cols * W, y: y0 + (rowOf(q) - r) * H, blank: blank(q) })) }); }
    return { how: 'rows', w, h, sheets: out.filter(printed) };
  }
  const { w, h, ax, ay } = fits.sort((x, y) => y.ax * y.ay - x.ax * x.ay)[0], list = keep === 'all' ? all : all.filter(q => !has(q.card)), n = ax * ay, x0 = (w - ax * W) / 2, y0 = (h - ay * H) / 2;
  for (let i = 0; i < list.length; i += n) out.push({ foot: [x0, y0 + ay * H], tags: [], cells: list.slice(i, i + n).map((q, k) => ({ ...q, x: x0 + k % ax * W, y: y0 + Math.floor(k / ax) * H, blank: false })) });
  return { how: 'order', w, h, sheets: out };
}
