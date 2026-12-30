// A list of cards as links to TCGplayer's list page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bulk } from '../web/bulk.js';

const many = n => Array.from({ length: n }, (_, i) => ({ id: `${600000 + i}-h`, price: .1 })), of = url => new URL(url.includes('partner.') ? new URL(url).searchParams.get('u') : url).searchParams.get('c').split('||').map(x => x.split('-').map(Number));
const told = l => l.map(x => [of(x.url).map(([n, no]) => `${n}-${no}`).join(' '), x.printing]);
test('a card and its reverse holo are one product there: two lists, never two of the same', () => {
  const l = bulk([{ id: '42402-n', price: 1.5 }, { id: '90148-r', price: 2.25 }, { id: '90148-n', price: null }]); assert.deepEqual(told(l), [['1-42402 1-90148', 'untick Reverse Holofoil'], ['1-90148', 'tick only Reverse Holofoil']]);
  assert.deepEqual([l[0].cards, l[0].sum, l[0].without, l[0].paid, l[0].rel], [2, 1.5, 1, false, 'noopener']); assert.deepEqual([l[1].cards, l[1].sum, l[1].without], [1, 2.25, 0]);
});
test('only the reverse holo wanted: not the common a second time', () => { assert.deepEqual(told(bulk([{ id: '567246-r', price: .4, d: 202409 }])), [['1-567246', 'tick only Reverse Holofoil']]); assert.deepEqual(told(bulk([{ id: '567246-n', price: .1, d: 202409 }])), [['1-567246', 'untick Reverse Holofoil']]); });
test('1st Edition and Unlimited, with and without foil: each printing in its own list', () => {
  assert.deepEqual(told(bulk([{ id: '1-u' }, { id: '1-1' }, { id: '2-uh' }, { id: '2-1h' }])), [['1-1 1-2', 'untick the 1st Editions'], ['1-1 1-2', 'tick only the 1st Editions']]);
  assert.deepEqual(told(bulk([{ id: '3-n' }, { id: '3-h' }, { id: '4-h' }, { id: '5' }])), [['1-4 1-5', ''], ['1-3', 'tick only Normal'], ['1-3', 'tick only Holofoil']]);
  assert.deepEqual(told(bulk([{ id: '3-h' }], { known: ['3-n', '3-h'] })), [['1-3', 'tick only Holofoil']]); assert.deepEqual(told(bulk([{ id: '7-h', d: 202108 }, { id: '8-h', d: 199901 }], { known: ['7-h', '8-h'] })), [['1-7 1-8', 'untick Reverse Holofoil']]);
});
test('nothing wanted: no link', () => assert.deepEqual(bulk([]), []));
test('a long list is split below the limit, and no card gets lost or doubled', () => {
  for (const ids of [{}, { tcgplayer: { impact: '1234567', ad: '1780961' } }]) for (const n of [1, 500, 701, 5000]) { const all = many(n), l = bulk(all, { ids }); for (const x of l) assert.ok(Buffer.byteLength(x.url) <= 8000, `${x.url.length}`); assert.deepEqual(l.flatMap(x => of(x.url)).map(x => x[1]), all.map(c => +c.id.split('-')[0])); assert.equal(l.reduce((a, x) => a + x.cards, 0), n); if (l.length > 1) assert.ok(l.slice(0, -1).every(x => x.url.length > 7950)); }
});
test('with a partner number the link says that it is paid', () => { const [l] = bulk(many(2), { ids: { tcgplayer: { impact: '1', ad: '2' } } }); assert.ok(l.url.startsWith('https://partner.tcgplayer.com/c/1/2/21018?u=https%3A%2F%2Fwww.tcgplayer.com%2Fmassentry')); assert.equal(l.rel, 'sponsored noopener'); });
