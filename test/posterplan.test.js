// The picture of a page to post: everything has its place in every shape and page size, and the words fit what someone has.
import assert from 'node:assert/strict';
import test from 'node:test';
import { fileName, plan, progress, SHAPES, TALL } from '../web/posterplan.js';

const SIZES = []; for (let c = 1; c <= 9; c++) for (let r = 1; r <= 9; r++) if (c * r <= 36 && Math.max(c, r) <= 2 * Math.min(c, r)) SIZES.push([c, r]);
const apart = (a, b) => a.x + a.w <= b.x + .01 || b.x + b.w <= a.x + .01 || a.y + a.h <= b.y + .01 || b.y + b.h <= a.y + .01;

test('every shape and page size, one page or two: all inside the picture, nothing on top of anything else', () => {
  let n = 0;
  for (const shape of Object.keys(SHAPES)) for (const [cols, rows] of SIZES) for (const pages of [1, 2]) for (const more of [false, true]) for (const bar of [false, true]) for (const long of [false, true]) for (const part of [.4, 1]) {
    const p = plan({ shape, cols, rows, pages, more, bar, long, name: (room, high) => high * part }), at = JSON.stringify({ shape, cols, rows, pages, more, bar, long, part }), [w, h] = p.card; n++;
    assert.deepEqual([p.w, p.h], SHAPES[shape]); assert.equal(p.sheets.length, pages, at); assert.ok(Math.abs(h / w - TALL) < 1e-9 && w > 24, `${at}: cards ${w} wide`);
    const name = p.name, foot = { x: p.foot.x, y: p.foot.y, w: p.foot.w, h: (bar ? 28 : 0) + p.text }, site = { x: p.foot.x, y: p.site, w: p.foot.w, h: p.text * .8 }, line = more ? [{ x: name.x, y: p.more, w: name.w, h: p.text * .92 }] : [];
    const all = [...p.sheets, name, foot, ...line]; for (const b of [...all, site]) assert.ok(b.x >= 0 && b.y >= 30 && b.x + b.w <= p.w && b.y + b.h <= p.h - 30, `${at}: ${JSON.stringify(b)}`);
    for (let i = 0; i < all.length; i++) for (let k = 0; k < i; k++) assert.ok(apart(all[i], all[k]), `${at}: ${i} and ${k}`); if (p.beside) for (const b of all) assert.ok(apart(b, site), `${at}: the address`);
    for (const s of p.sheets) { assert.equal(s.cells.length, cols * rows); const cards = s.cells.map(([x, y]) => ({ x, y, w, h })); for (const c of cards) assert.ok(c.x > s.x && c.y > s.y && c.x + w < s.x + s.w && c.y + h < s.y + s.h, at); for (let i = 1; i < cards.length; i++) assert.ok(apart(cards[i], cards[i - 1]) && (i < cols || apart(cards[i], cards[i - cols])), at); }
  }
  assert.ok(n > 1000);
});
test('in an open binder the rings lie between the pages, and one page is larger than two', () => {
  const two = plan({ shape: 'post', cols: 3, rows: 3, pages: 2 }), one = plan({ shape: 'post', cols: 3, rows: 3 });
  assert.deepEqual(two.sheets.map(s => s.ring), ['right', 'left']); assert.equal(two.sheets[0].y, two.sheets[1].y); assert.equal(one.sheets[0].ring, 'left'); assert.ok(one.card[0] > two.card[0] * 1.4);
  assert.equal(plan({ shape: 'wide', cols: 3, rows: 3 }).beside, true); assert.equal(plan({ shape: 'story', cols: 3, rows: 3 }).beside, false);
  for (const y of [plan({ shape: 'story', cols: 3, rows: 3 })].flatMap(p => [p.name.y, p.h - p.site - p.text])) assert.ok(y >= 185, 'the ends of a story stay free for the app’s own buttons');
});
test('how far someone is', () => {
  const say = o => progress({ all: 207, mine: 67, keeps: true, ...o });
  assert.deepEqual(say(), { text: '67 of 207 cards', part: 67 / 207 }); assert.deepEqual(say({ mine: 207 }), { text: 'All 207 cards', part: 1 }); assert.deepEqual(say({ all: 1360, what: 'versions' }).text, '67 of 1,360 versions');
  assert.deepEqual(say({ keeps: false, mine: 0 }), { text: '207 cards', part: null }, 'nothing marked anywhere'); assert.deepEqual(say({ mine: 0 }), { text: '207 cards', part: null }, 'none of this binder');
  assert.deepEqual(say({ only: 'no' }), { text: 'Still missing 140 of 207 cards', part: null }); assert.equal(say({ only: 'yes' }).text, '67 of 207 cards');
  assert.deepEqual(say({ list: true, all: 12 }), { text: '12 cards', part: null }, 'a wish list or a shared collection'); assert.equal(say({ list: true, all: 1 }).text, '1 card'); assert.equal(say({ all: 151, mine: 151, what: 'Pokémon' }).text, 'All 151 Pokémon'); assert.equal(say({ all: 1, mine: 1 }).text, '1 of 1 card');
});
test('the file’s name is plain', () => {
  assert.equal(fileName('Flabébé', [1]), 'flabebe-page-1.jpg'); assert.equal(fileName('Scarlet & Violet Base Set', [4, 5]), 'scarlet-and-violet-base-set-pages-4-5.jpg'); assert.equal(fileName('Zoé’s collection', [2]), 'zoes-collection-page-2.jpg'); assert.equal(fileName('★', [3]), 'binder-page-3.jpg');
});
