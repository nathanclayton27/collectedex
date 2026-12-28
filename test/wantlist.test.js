import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brief, bySet, fits } from '../web/wantlist.js';

const card = (id, name, no, set, d, more = {}) => ({ id, pid: +id.split('-')[0], name, no, set, d, variant: 'Normal', type: 'Common', price: 1, img: 'x', tags: ['a'], ...more });
test('a card is kept with what the list shows', () => {
  assert.deepEqual(brief(card('5-r', 'Mew', '8/165', '151', 202309, { variant: 'Reverse Holo' }), 'Common'), { id: '5-r', pid: 5, name: 'Mew', no: '8/165', set: '151', d: 202309, kind: 'Reverse holo · Common', price: 1, img: 'x' });
  assert.deepEqual(brief({ id: '6', name: 'New', set: 'S' }), { id: '6', name: 'New', no: '', set: 'S', d: 0, kind: '' });
});
test('newest set first, by number inside', () => {
  const l = bySet([card('1-n', 'A', '10/99', 'Old', 199901), card('2-n', 'B', '9/99', 'Old', 199901), card('3-n', 'C', '1/5', 'New', 202601), card('4-n', 'D', 'TG02', 'Old', 199901)]);
  assert.deepEqual(l.map(s => [s.set, s.cards.map(c => c.name).join('')]), [['New', 'C'], ['Old', 'BAD']]);
});
test('typed words can be a name, a number or a set, in any order', () => {
  const c = brief(card('1-n', 'Flabébé', '10/99', 'Lost Origin', 202209)); for (const t of ['flabebe', 'lost 10/', 'ORIGIN fla']) assert.ok(fits(c, t), t); assert.ok(!fits(c, 'lost mew'));
});
