// A list of cards as links to TCGplayer's list page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bulk } from '../web/bulk.js';

const many = n => Array.from({ length: n }, (_, i) => ({ id: `${600000 + i}-h`, price: .1 })), of = url => new URL(url.includes('partner.') ? new URL(url).searchParams.get('u') : url).searchParams.get('c').split('||').map(x => x.split('-').map(Number));
test('a few cards: one link, two versions of one product are two copies', () => {
  const l = bulk([{ id: '42402-n', price: 1.5 }, { id: '90148-r', price: 2.25 }, { id: '90148-n', price: null }]); assert.equal(l.length, 1); assert.deepEqual(of(l[0].url), [[1, 42402], [2, 90148]]); assert.deepEqual([l[0].cards, l[0].sum, l[0].without, l[0].paid, l[0].rel], [3, 3.75, 1, false, 'noopener']);
});
test('nothing wanted: no link', () => assert.deepEqual(bulk([]), []));
test('a long list is split below the limit, and no card gets lost or doubled', () => {
  for (const ids of [{}, { tcgplayer: { impact: '1234567', ad: '1780961' } }]) for (const n of [1, 500, 701, 5000]) { const all = many(n), l = bulk(all, { ids }); for (const x of l) assert.ok(Buffer.byteLength(x.url) <= 8000, `${x.url.length}`); assert.deepEqual(l.flatMap(x => of(x.url)).map(x => x[1]), all.map(c => +c.id.split('-')[0])); assert.equal(l.reduce((a, x) => a + x.cards, 0), n); if (l.length > 1) assert.ok(l.slice(0, -1).every(x => x.url.length > 7950)); }
});
test('with a partner number the link says that it is paid', () => { const [l] = bulk(many(2), { ids: { tcgplayer: { impact: '1', ad: '2' } } }); assert.ok(l.url.startsWith('https://partner.tcgplayer.com/c/1/2/21018?u=https%3A%2F%2Fwww.tcgplayer.com%2Fmassentry')); assert.equal(l.rel, 'sponsored noopener'); });
