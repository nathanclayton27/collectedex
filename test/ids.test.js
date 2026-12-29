// A card's id must never change: what people have marked is saved by it (build/addresses.js, web/moved.js).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { keyNow, renamed } from '../web/moved.js'; import { isNew, keepPrintings, rememberPrintings } from '../build/addresses.js'; import { buildCatalog } from '../build/catalog.js';
const folder = t => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ids-')); t.after(() => fs.rmSync(dir, { recursive: true })); return dir; };
const groups = [{ id: 1, name: 'EX Test', date: '2005-02-01', products: [1, 2, 3].map(n => ({ id: n, name: ['Gible', 'Mew', 'Eevee'][n - 1], ext: { Number: `${n}/50`, 'Card Type': 'Dragon', Rarity: 'Holo Rare', HP: '60' } })) }], species = [{ id: 443, slug: 'gible', name: 'Gible', line: 443 }, { id: 151, slug: 'mew', name: 'Mew', line: 151 }, { id: 133, slug: 'eevee', name: 'Eevee', line: 133 }];
const day = (dir, listed, o = {}) => { const known = keepPrintings({ dir, ids: o.ids ?? null, known: o.known ?? {} }), pockets = buildCatalog({ groups, species, prices: new Map(Object.entries(listed).map(([p, l]) => [+p, Object.fromEntries(l.map(s => [s, { market: 2 }]))])), fixed: { dates: { promos: {}, sets: {}, cards: {} }, forms: {}, refs: new Map(), known } }); return { ids: pockets.map(c => c.id).sort(), ...rememberPrintings({ dir, pockets }) }; };

test('a card nobody sells any more keeps its printings, and so its id', t => {
  const dir = folder(t); assert.deepEqual(day(dir, { 1: ['Holofoil', 'Reverse Holofoil'], 2: ['Holofoil'], 3: ['Normal'] }).ids, ['1-h', '1-r', '2-h', '3-n']);
  assert.deepEqual(day(dir, { 1: ['Holofoil'], 3: ['Normal'] }).ids, ['1-h', '1-r', '2-h', '3-n'], 'one of two printings gone, and a whole card');
  assert.deepEqual(day(dir, {}).ids, ['1-h', '1-r', '2-h', '3-n'], 'and the day after');
});
test('a card from before its printing was known: the mark goes to its printing once there is one', t => {
  const dir = folder(t), a = day(dir, { 2: ['Holofoil'] }); assert.deepEqual(a.ids, ['1', '2-h', '3']); assert.deepEqual(a.moved, {}); assert.deepEqual(a.once, [1, 3]);
  const b = day(dir, { 1: ['Reverse Holofoil', 'Holofoil'], 2: ['Holofoil'] }); assert.deepEqual(b.ids, ['1-h', '1-r', '2-h', '3']); assert.deepEqual(b.moved, { 1: '1-h' }); assert.deepEqual(day(dir, {}).moved, { 1: '1-h' }, 'for good');
});
test('without saved data the ids are those of the site', t => {
  const dir = folder(t); assert.ok(isNew(dir)); const a = day(dir, {}, { ids: ['1-h', '2-r', '2', '3'] }); assert.ok(!isNew(dir)); assert.deepEqual(a.ids, ['1-h', '2-r', '3']); assert.deepEqual(a.moved, { 2: '2-r' }); assert.deepEqual(a.once, [2, 3]);
  fs.writeFileSync(path.join(dir, 'printings.json'), '{"1":["Holofoil"]}'); assert.ok(isNew(dir), 'the list as it was before this');
});
test('the build finds the place in web/moved.js where the moved cards go', () => { const text = fs.readFileSync(new URL('../web/moved.js', import.meta.url), 'utf8'); assert.equal(text.split('const NAMED = {};').length, 2); assert.equal(text.split('const SETS = {};').length, 2); assert.match(text, /\.\.\.NAMED,/); });

test('a set that was renamed keeps its pins, the last binder and what was found', () => {
  const sets = { 'perfect-order': 'mega-perfect-order' }, now = x => JSON.parse(renamed(JSON.stringify(x), sets));
  assert.deepEqual(now([{ key: 'set=perfect-order', filter: { own: 'no' } }, { key: 'set=perfect-order&kind=gold' }, { key: 'set=perfect-order-2' }, { key: 'p=mew' }]).map(p => p.key), ['set=mega-perfect-order', 'set=mega-perfect-order&kind=gold', 'set=perfect-order-2', 'p=mew']);
  assert.deepEqual(now([{ key: 'set=perfect-order', filter: 1 }, { key: 'p=mew' }, { key: 'set=mega-perfect-order', filter: 2 }]), [{ key: 'set=mega-perfect-order', filter: 2 }, { key: 'p=mew' }], 'pinned under both names: once');
  assert.deepEqual(now([{ key: 'set=perfect-order', set: 'perfect-order', no: '4', name: 'set=perfect-order' }]), [{ key: 'set=mega-perfect-order', set: 'mega-perfect-order', no: '4', name: 'set=mega-perfect-order' }]);
  assert.deepEqual(now({ key: 'set=perfect-order', first: 9 }), { key: 'set=mega-perfect-order', first: 9 }); for (const t of [null, '', '{', '[{"key":"set=x"}]']) assert.equal(renamed(t, sets), t); assert.equal(keyNow('set=x'), 'set=x');
});
