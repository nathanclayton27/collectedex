// A product TCGplayer has moved to another set stands in the new one only, with its price.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadProducts } from '../build/sources.js';
import { Prices } from '../build/prices.js';

const p = (id, name = `Card ${id}`) => ({ id, name, ext: {} }), row = (pid, market, since) => [pid, 'Holofoil', market, market, market, ...(since ? [since] : [])];
const at = fn => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moved-')); return Promise.resolve(fn(dir)).finally(() => fs.rmSync(dir, { recursive: true })); };
const sets = [{ groupId: 1, name: 'League', modifiedOn: 'a', publishedOn: '2020-01-01T00:00:00' }, { groupId: 2, name: 'Asia', modifiedOn: 'a', publishedOn: '2020-01-01T00:00:00' }];
const lists = { 1: { modifiedOn: 'a', products: [p(10), p(11)] }, 2: { modifiedOn: 'a', products: [p(11), p(12)] } };
const run = (groups, order = sets) => at(async dir => { fs.writeFileSync(path.join(dir, 'products.json'), JSON.stringify(lists)); const feed = { cache: { sets: order, updated: '2026-12-31T20:00:00Z', groups }, results: () => { throw new Error('nothing to ask for'); } }; return (await loadProducts({ feed, dir, log() {} })).map(g => [g.id, g.products.map(x => x.id)]); });

test('it belongs where it has a price, whatever stands first', async () => {
  const moved = { '3/1': { rows: [row(10, 5), row(11, null, '2026-12-29')] }, '3/2': { rows: [row(11, 2.35), row(12, 1)] } };
  assert.deepEqual(await run(moved), [[1, [10]], [2, [11, 12]]]);
  assert.deepEqual(await run(moved, [...sets].reverse()), [[2, [11, 12]], [1, [10]]]);
});
test('without a price anywhere it still stands in one set only', async () => assert.deepEqual(await run({ '3/1': { rows: [row(10, 5)] }, '3/2': { rows: [row(12, 1)] } }), [[1, [10, 11]], [2, [12]]]));
test('a kept place never hides the price from the new set', () => at(dir => {
  for (const order of [['3/2', '3/1'], ['3/1', '3/2']]) {
    const of = { '3/1': { asOf: 'x', rows: [row(11, null, '2026-12-29')] }, '3/2': { asOf: 'x', rows: [row(11, 2.35)] } };
    const prices = new Prices({ map: {}, dir, live: false, log() {} }); prices.cache.groups = Object.fromEntries(order.map(k => [k, of[k]])); prices.index();
    assert.equal(prices.products.get(11).Holofoil.market, 2.35);
  }
}));
