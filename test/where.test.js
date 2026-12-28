// data/where.json: which sets someone's cards are in.
import assert from 'node:assert/strict'; import test from 'node:test'; import { productSets } from '../build/shelves.js'; import { packProducts, setsWith } from '../web/share.js';
const card = (pid, code = '') => ({ id: `${pid}${code && `-${code}`}`, pid });
test('the sets of someone’s cards, in the order of the list', () => {
  const { sets } = productSets([{ slug: 'promos', mixed: true, cards: [card(900), card(41, 'n'), card(7)] }, { slug: 'base', cards: [card(42, 'n'), card(41, 'n'), card(41, 'h'), card(5000, 'r')] }, { slug: 'empty', cards: [] }]);
  assert.deepEqual(sets.map(s => s[0]), ['promos', 'base', 'empty']); assert.deepEqual(setsWith(['41-h'], sets), ['base'], 'the real set before the collection'); assert.deepEqual(setsWith(['7', '5000-r'], sets), ['promos', 'base']); assert.deepEqual(setsWith(['900'], sets), ['promos'], 'saved without its printing');
  assert.deepEqual(setsWith(['8', 'x', ''], sets), []); assert.deepEqual(setsWith([], sets), []);
});
test('a card that isn’t there by its neighbors’ numbers isn’t found', () => { const row = packProducts([88625, 88626, 246914]); assert.equal(row, '1wdt 1 3e3t'.replace('1wdt', (88625).toString(36)).replace('3e3t', (246914 - 88626).toString(36))); assert.deepEqual(setsWith(['88627', '246913'], [['a', row]]), []); assert.deepEqual(setsWith(['88626-r'], [['a', row]]), ['a']); });
