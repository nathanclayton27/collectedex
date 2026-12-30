import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { joinPictures } from '../build/joined.js';

const place = (pid, x, o = {}) => ({ pid, x, y: 0, turn: 0, crop: [0, 0, 1, 1], at: [x + .5, .7, 1, 0], ...o }), pocket = (pid, o = {}) => ({ id: `${pid}-n`, pid, gid: 1, name: `Card ${pid}`, no: String(pid), set: 'One', img: 'x', ...o });
test('cards of one picture are marked, versions at the same place together', () => {
  const pockets = [pocket(1), pocket(1, { id: '1-r' }), pocket(2), pocket(3), pocket(9)];
  const out = joinPictures({ pockets, sets: [{ slug: 'one', groups: [1] }], groups: [{ name: 'A', cols: 2, rows: 1, art: [2, 1.4], cards: [place(1, 0), place(2, 1), place(3, 1)] }] });
  assert.deepEqual(out[0].places.map(p => p.all.map(c => c.pid)), [[1], [2, 3]]); assert.equal(out[0].places[0].all[0].in, 'one');
  assert.deepEqual(pockets.map(p => p.join), [0, 0, 0, 0, undefined]);
});
test('two halves of one card: the first is marked, so they lie side by side', () => {
  const of = (...names) => { const pockets = names.map((name, i) => pocket(i + 1, { name })); joinPictures({ pockets, sets: [], groups: [{ name: 'A', cols: names.length, rows: 1, art: [2, 1.4], cards: names.map((_, i) => place(i + 1, i)) }] }); return pockets.map(p => p.pairStart); };
  assert.deepEqual(of('Legendary Trench 98', 'Legendary Trench 99'), [1, undefined]); assert.deepEqual(of('Plusle 5', 'Minun 4'), [undefined, undefined]); assert.deepEqual(of('Arceus AR1', 'Arceus AR2', 'Arceus AR3'), [undefined, undefined, undefined]);
});
test('the four pieces of a V-UNION: two rows', () => {
  const pockets = [1, 2, 3, 4].map(i => pocket(i, { name: `Mewtwo V-UNION SWSH${158 + i}` })); joinPictures({ pockets, sets: [], groups: [{ name: 'A', cols: 2, rows: 2, art: [2, 2.8], cards: pockets.map((p, i) => place(p.pid, i % 2, { y: i >> 1 })) }] });
  assert.deepEqual(pockets.map(p => p.pairStart), [2, undefined, undefined, undefined]);
});
test('the pieces of one card touch', () => {
  for (const g of JSON.parse(fs.readFileSync(new URL('../site/joined.json', import.meta.url)))) if (g.cards.every(c => c.crop.join() === '0,0,1,1') && g.cols * g.rows <= 4) for (const c of g.cards) assert.ok(Math.abs(c.at[0] - (c.x + .5) * g.art[0] / g.cols) < .001 && Math.abs(c.at[1] - (c.y + .5) * g.art[1] / g.rows) < .001, g.name);
});
test('a picture with a hole is left out', () => {
  const pockets = [pocket(1), pocket(2, { img: null })];
  assert.deepEqual(joinPictures({ pockets, sets: [], groups: [{ name: 'A', cols: 2, rows: 1, art: [2, 1.4], cards: [place(1, 0), place(2, 1)] }] }), []); assert.equal(pockets[0].join, undefined);
});
test('site/joined.json: every piece has a place and a part of its scan', () => {
  for (const g of JSON.parse(fs.readFileSync(new URL('../site/joined.json', import.meta.url)))) for (const c of g.cards) {
    const [l, t, r, b] = c.crop; assert.ok(l >= 0 && t >= 0 && r <= 1 && b <= 1 && r > l && b > t, g.name); assert.ok(c.x < g.cols && c.y < g.rows && c.at.length === 4, g.name);
  }
});
