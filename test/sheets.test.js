import test from 'node:test'; import assert from 'node:assert/strict'; import { sheets, CARD, PAPER } from '../web/sheets.js'; import { layout } from '../web/calc.js';
const cards = n => Array.from({ length: n }, (_, i) => ({ id: i })), SIZES = []; for (let c = 1; c <= 9; c++) for (let r = 1; r <= 9; r++) if (c * r <= 36 && Math.max(c, r) <= 2 * Math.min(c, r)) SIZES.push([c, r]);
test('every size, paper and choice: each card once, inside the paper, none on another, in the binder’s order', () => {
  let n = 0; for (const [cols, rows] of SIZES) for (const paper of Object.keys(PAPER)) for (const keep of ['place', 'close', 'all']) for (const many of [1, 33, 130]) { const l = cards(many), has = c => c.id % 3 === 2, r = sheets(layout(l, cols, rows), { cols, rows, paper, keep, has }), at = `${cols}×${rows} ${paper} ${keep} ${many}`; n++;
    const flat = r.sheets.flatMap(s => s.cells), ink = flat.filter(q => !q.blank).map(q => q.card.id), want = l.filter(c => keep === 'all' || !has(c)).map(c => c.id); assert.deepEqual([...ink].sort((a, b) => a - b), want, at);
    if (r.how !== 'whole') assert.deepEqual(ink, want, at); assert.ok(flat.every(q => keep !== 'place' || !q.blank === !has(q.card)), at);
    for (const s of r.sheets) { for (const q of s.cells) assert.ok(q.x >= 4.99 && q.y >= 4.99 && q.x + CARD[0] <= r.w - 4.99 && q.y + CARD[1] <= r.h - 4.99, at); const spots = new Set(s.cells.map(q => `${q.x.toFixed(2)},${q.y.toFixed(2)}`)); assert.equal(spots.size, s.cells.length, at); for (let i = 0; i < s.cells.length; i++) for (let k = 0; k < i; k++) { const a = s.cells[i], b = s.cells[k]; assert.ok(Math.abs(a.x - b.x) > 62.9 || Math.abs(a.y - b.y) > 87.9, at); } } } assert.ok(n > 500);
});
test('two 2×2 pages on a sheet, one 3×3 page, larger sizes in order', () => {
  const go = (cols, rows, many, more) => sheets(layout(cards(many), cols, rows), { cols, rows, ...more });
  const two = go(2, 2, 16); assert.deepEqual([two.how, two.w > two.h, two.sheets.length, two.sheets[0].cells.length], ['whole', true, 2, 8]); // two 2×2 pages on a sheet
  const three = go(3, 3, 9, { has: c => c.id === 2 }); assert.deepEqual([three.how, three.w < three.h, three.sheets.length], ['whole', true, 1]); assert.deepEqual(three.sheets[0].cells.filter(q => q.blank).map(q => q.at), [2]); // 1, 2, blank, 4, 5, 6 …
  const four = go(4, 3, 24); assert.deepEqual([four.how, four.sheets.length, four.sheets.every(s => s.cells.length === 8)], ['rows', 3, true]); assert.equal(go(4, 3, 24, { paper: 'tabloid' }).how, 'whole');
  assert.equal(go(5, 4, 40).how, 'order'); assert.deepEqual([go(5, 4, 40, { paper: 'a3' }).how, go(5, 4, 40, { has: c => c.id < 10 }).sheets.flatMap(s => s.cells).length], ['rows', 30]);
  assert.equal(go(3, 3, 27, { has: c => c.id >= 9 && c.id < 18 }).sheets.length, 2); // a page of nothing but one's own cards isn't printed
});
