// The price rules from CLAUDE.md.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterEach, test } from 'node:test';
import { forgetSites, pace } from '../build/net.js';
import { absurd, contradicted, keepPlaces, lonely, pickType, Prices, REF_DATE, suspicious } from '../build/prices.js';

const quiet = () => {};
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'prices-'));
const pocket = (more = {}) => ({ binder: 'gible', pid: 1, subTypes: ['Holofoil'], ref: 10, source: 'tcgplayer', ...more });

// A Prices with these rows already in it: [productId, subType, low, mid, market]
function priced(map, rows, live = true) {
  const p = new Prices({ map, dir: folder(), live, log: quiet });
  p.cache = { updated: '2027-01-02T20:00:00.000Z', sets: [], groups: { '3/1': { asOf: '2027-01-02T20:00:00.000Z', rows } } };
  p.index();
  return p;
}

test('uses the market price of the first printing on the list', () => {
  const got = priced({ a: pocket({ subTypes: ['Reverse Holofoil', 'Holofoil'] }) }, [[1, 'Holofoil', 1, 2, 3], [1, 'Reverse Holofoil', 11, 12, 13]]).price('a');
  assert.equal(got.price, 13);
  assert.equal(got.subType, 'Reverse Holofoil');
  assert.equal(got.status, 'live');
});

test('falls back to the printing priced closest to the reference', () => {
  assert.equal(pickType({ Normal: { market: 2 }, Holofoil: { market: 9 }, 'Reverse Holofoil': { market: null } }, ['1st Edition'], 10), 'Holofoil');
});

test('never uses the mid price: no market price means the reference', () => {
  const got = priced({ a: pocket() }, [[1, 'Holofoil', 40, 900, null]]).price('a');
  assert.equal(got.price, 10);
  assert.equal(got.asOf, REF_DATE);
  assert.equal(got.status, 'no-sales');
});

test('pinned pockets keep the reference even when there is a live price', () => {
  const got = priced({ a: pocket({ pin: true }) }, [[1, 'Holofoil', 1, 2, 3]]).price('a');
  assert.deepEqual([got.price, got.status], [10, 'pinned']);
});

test('products missing from the feed keep the reference', () => {
  assert.deepEqual([priced({ a: pocket() }, []).price('a').price, priced({ a: pocket() }, []).price('a').status], [10, 'not-listed']);
});

test('marks prices more than three times away from the reference', () => {
  const review = market => priced({ a: pocket() }, [[1, 'Holofoil', market, market, market]]).price('a').review;
  assert.deepEqual([31, 30, 4, 3].map(review), ['moved', undefined, undefined, 'moved']);
});

// Aquapolis Lugia: $120 on one odd sale, when nobody sells one under $10,000.
test('a market price the copies on sale contradict', () => {
  assert.deepEqual([[10000, 10500, 120], [1, 2, 60], [9, 10, 9], [5, 6, 1]].map(([low, mid, market]) => contradicted({ low, mid, market })), ['low', 'high', null, null]);
  assert.deepEqual([[200, 220, 90], [900, 1000, 2100], [30, 40, 14], [12, 40, 60]].map(([low, mid, market]) => contradicted({ low, mid, market })), ['low', 'high', null, null]);
  assert.deepEqual([absurd({ low: 60, market: .53 }), absurd({ low: 15, market: .5 }), absurd({ low: 60, market: 6 }), absurd({ low: null, market: 1 })], [true, false, false, false]);
  assert.deepEqual([lonely({ low: 500, mid: 500, market: 40 }), lonely({ low: 100, mid: 300, market: 20 })], [true, false]);
  const lugia = source => priced({ a: { ...pocket(), ref: 1249.08, source } }, [[1, 'Holofoil', 10000, 10500, 120]]).price('a');
  assert.deepEqual([lugia('pricecharting').price, lugia('pricecharting').status], [1249.08, 'doubtful'], 'a reference from elsewhere takes over');
  assert.deepEqual([lugia('tcgplayer').price, lugia('tcgplayer').review], [120, 'low'], 'without one, the price is marked');
});

test('with live prices off, everything is the reference', () => {
  assert.deepEqual([priced({ a: pocket() }, [[1, 'Holofoil', 1, 2, 3]], false).price('a')].map(p => [p.price, p.status]), [[10, 'off']]);
});

// A stand-in for tcgcsv.com with two groups.
async function feed(t, state) {
  const asked = [];
  const server = http.createServer((req, res) => {
    asked.push(req.url);
    if (state.broken?.test(req.url)) { res.statusCode = 500; return res.end(); }
    if (req.url === '/last-updated.txt') return res.end(state.updated);
    const results = req.url === '/tcgplayer/3/groups' ? [{ groupId: 1 }, { groupId: 2 }] : req.url === '/tcgplayer/85/groups' ? []
      : [{ productId: +req.url.split('/')[3], subTypeName: 'Holofoil', lowPrice: 1, midPrice: 2, marketPrice: state.market }];
    res.end(JSON.stringify({ results }));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  return { url: `http://127.0.0.1:${server.address().port}`, asked };
}

test('fetches each group once per update, and keeps the older price of a group that fails', async t => {
  const state = { updated: '2027-01-01T20:05:00+0000', market: 5 }, { url, asked } = await feed(t, state), dir = folder();
  const map = { a: pocket(), b: pocket({ pid: 2 }) };
  const open = () => new Prices({ map, dir, feed: url, pause: 0, log: quiet });
  await open().refresh();
  asked.length = 0;

  const same = open();
  await same.refresh();
  assert.equal(asked.filter(u => u.endsWith('/prices')).length, 0, 'nothing new, so no prices fetched');
  assert.equal(same.price('a').price, 5);

  Object.assign(state, { updated: '2027-01-02T20:05:00+0000', market: 6, broken: /\/2\/prices/ });
  const next = open();
  await next.refresh();
  assert.deepEqual([next.price('a').price, next.price('b').price], [6, 5]);
  assert.equal(next.price('b').asOf, '2027-01-01T20:05:00.000Z');
  assert.equal(next.failed, 1);
});

test('a feed that is down is an error, and the saved prices stay', async t => {
  const state = { updated: '2027-01-01T20:05:00+0000', market: 5 }, { url } = await feed(t, state), dir = folder();
  const open = () => new Prices({ map: { a: pocket() }, dir, feed: url, pause: 0, log: quiet });
  await open().refresh();
  state.broken = /last-updated/;
  const p = open();
  await assert.rejects(p.refresh());
  assert.equal(p.price('a').price, 5);
});

// ---------- When the feed isn't what it was ----------

test('an answer that can’t be right', () => {
  const rows = (n, price = 10) => Array.from({ length: n }, (_, i) => [i, 'Normal', price, price, price]), old = rows(40);
  assert.equal(suspicious(old, rows(40, 14)), null); assert.equal(suspicious(old, rows(30)), null); assert.equal(suspicious([], rows(5)), null);
  for (const bad of [rows(20), rows(40, 1000), rows(40, 1), rows(40, null)]) assert.ok(suspicious(old, bad));
  assert.ok(suspicious(rows(4), []), 'also in a small set');
  assert.equal(suspicious(rows(4), rows(3, 100)), null, 'where one sale can change everything');
});

test('a card nobody sells today keeps its printings, and so its id', () => {
  const now = keepPlaces([[1, 'Holofoil', 1, 2, 3], [2, 'Normal', 1, 2, 3], [2, 'Reverse Holofoil', 1, 2, 3]], [[2, 'Normal', 1, 2, 4]], '2027-01-01T20:00:00.000Z');
  assert.deepEqual(now, [[2, 'Normal', 1, 2, 4], [1, 'Holofoil', null, null, null, '2027-01-01T20:00:00.000Z'], [2, 'Reverse Holofoil', null, null, null, '2027-01-01T20:00:00.000Z']]);
  const later = keepPlaces(now, [[2, 'Normal', 1, 2, 5]], '2027-02-15T20:00:00.000Z');
  assert.deepEqual(later.map(r => r.slice(0, 2).join()), ['2,Normal', '1,Holofoil'], 'a printing that others have replaced goes after a month');
  assert.equal(keepPlaces([[1, 'Normal', 5, 6, null]], [[1, 'Holofoil', 1, 2, 9]], '2027-01-01T20:00:00.000Z').length, 1, 'listed by mistake, never sold');
  assert.deepEqual(keepPlaces(later, [[1, 'Holofoil', 1, 2, 9], [2, 'Normal', 1, 2, 5]], '2027-02-16T20:00:00.000Z').length, 2, 'back on sale');
});

// The feed of a whole small world: sets with 20 cards each.
function world(ids) {
  const w = { updated: '2027-01-01T20:05:00+0000', sets: ids.map(id => ({ groupId: id, name: `Set ${id}`, publishedOn: '2020-01-01T00:00:00', modifiedOn: 'a' })), rows: id => Array.from({ length: 20 }, (_, i) => ({ productId: id * 100 + i, subTypeName: 'Normal', lowPrice: 1, midPrice: 2, marketPrice: 3 })), asked: 0, dir: folder() };
  pace.times = 0;
  w.refresh = async () => {
    forgetSites();
    globalThis.fetch = async url => { w.asked++; const id = +url.match(/\/(\d+)\/prices$/)?.[1]; if (url.endsWith('last-updated.txt')) return new Response(w.updated); const results = id ? w.rows(id) : w.sets; return results ? new Response(JSON.stringify({ results })) : new Response('', { status: 500 }); };
    const p = new Prices({ map: {}, dir: w.dir, feed: 'https://feed.test', pause: 0, log: quiet }); let error = null;
    await p.refresh().catch(e => { error = e.message; });
    return Object.assign(p, { error, priced: [...p.products.values()].filter(x => x.Normal.market).length });
  };
  return w;
}
const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; pace.times = 1; });

test('a group whose prices can’t be right keeps the older ones, for a week', async () => {
  const w = world([1, 2]), whole = w.rows;
  await w.refresh(); w.rows = id => id === 2 ? whole(2).slice(0, 5) : whole(id);
  for (const [day, want] of [['02', 40], ['05', 40], ['10', 25]]) { w.updated = `2027-01-${day}T20:05:00+0000`; assert.equal((await w.refresh()).priced, want, day); }
});

test('what did arrive is kept when too much fails', async () => {
  const w = world(Array.from({ length: 80 }, (_, i) => i + 1)), whole = w.rows;
  await w.refresh(); w.updated = '2027-01-02T20:05:00+0000'; w.rows = id => id > 40 ? null : whole(id);
  let p = await w.refresh(); assert.match(p.error, /groups failed/); assert.deepEqual([p.cache.updated, p.priced], ['2027-01-01T20:05:00.000Z', 1600]);
  w.rows = whole; w.asked = 0; p = await w.refresh();
  assert.deepEqual([p.error, p.cache.updated, w.asked], [null, '2027-01-02T20:05:00.000Z', 42], 'only the other half is asked for');
});

test('a list of sets that’s far too short is an error; one set that’s gone stays for two weeks, unless its cards have moved', async () => {
  const w = world(Array.from({ length: 20 }, (_, i) => i + 1)), all = w.sets, whole = w.rows, count = async day => { w.updated = `2027-01-${day}T20:05:00+0000`; const p = await w.refresh(); return p.error ?? p.cache.sets.length; };
  await w.refresh(); w.sets = all.slice(0, 9); assert.match(await count('02'), /only 9 sets/);
  w.sets = all.slice(1); assert.deepEqual([await count('03'), await count('10'), await count('20')], [20, 20, 19]);
  w.sets = all.slice(2); w.rows = id => id === 3 ? [...whole(3), ...whole(2)] : whole(id); assert.equal(await count('21'), 18);
});

test('a set whose date is always today has none', async () => {
  const w = world([1, 2]), day = d => { w.updated = `2027-01-${d}T20:05:00+0000`; w.sets[1] = { ...w.sets[1], publishedOn: `2027-01-${d}T00:00:00` }; return w.refresh().then(p => p.cache.sets.map(s => s.undated ?? null)); };
  assert.deepEqual([await day('01'), await day('02'), await day('03')], [[null, null], [null, '2027-01-01'], [null, '2027-01-01']]);
  w.sets[1].publishedOn = '2027-01-04T00:00:00'; w.updated = '2027-01-05T20:05:00+0000';
  assert.deepEqual((await w.refresh()).cache.sets.map(s => s.undated ?? null), [null, null], 'TCGplayer has put one in');
});
