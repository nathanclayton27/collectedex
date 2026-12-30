// Crossroads: the two lines a card lies on (web/crossline.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { artistsOf } from '../build/shelves.js';

// As much of a browser as the modules need to load.
Object.assign(globalThis, { document: { querySelector: () => null, querySelectorAll: () => [] }, matchMedia: () => ({ matches: true }), localStorage: { getItem: () => null, setItem() {} } });
const { index } = await import('../web/app/data.js'), { artistOf, firstOf, hop, lineUp, peopleOf, perYear, placeOf, pokemonOf } = await import('../web/crossline.js');

const p = (grp, vo, d, more = {}) => ({ id: `${grp}${vo}-n`, grp, vo, d, img: 'x', tags: [], ...more });
test('one place for each card, in the order of the binder', () => {
  const l = [p('a', 1, 199901), p('a', 0, 199901), p('b', 0, 200005, { img: null }), p('b', 2, 200005), p('c', 0, 201001)]; assert.deepEqual(lineUp(l).map(c => c.id), ['a0-n', 'b2-n', 'c0-n'], 'the first version, or one with a picture'); assert.equal(lineUp(l, { owned: c => c.id === 'a1-n' })[0].id, 'a1-n', 'the one someone has');
});
test('prize cards are left out, unless somebody wants them, has them or is there', () => {
  const l = [p('a', 0, 199901), p('b', 0, 200001, { tags: ['prize'] }), p('c', 0, 200101, { tags: ['prize'] }), p('c', 1, 200101)], ids = o => lineUp(l, o).map(c => c.grp).join(''); assert.equal(ids(), 'ac'); assert.equal(ids({ prizes: true }), 'abc'); assert.equal(ids({ at: 'b' }), 'abc'); assert.equal(ids({ owned: c => c.grp === 'b' }), 'abc');
});
test('the years', () => { const l = [p('a', 0, 199901), p('b', 0, 199912), p('c', 0, 200305)]; assert.deepEqual(perYear(l, 1999, 2004), [2, 0, 0, 0, 1, 0]); assert.equal(firstOf(l, 1999), 0); assert.equal(firstOf(l, 2002), 2, 'the nearest year with a card'); assert.equal(firstOf(l, 2000), 0); assert.equal(firstOf([], 2000), -1); });
test('a far jump leaves out what’s in between', () => {
  assert.deepEqual(hop(3, 6), [3, 4, 5, 6]); assert.deepEqual(hop(6, 3), [6, 5, 4, 3]); assert.deepEqual(hop(5, 5), [5]); const far = hop(10, 400); assert.deepEqual(far.slice(0, 4), [10, 11, 12, 13]); assert.deepEqual(far.slice(-4), [397, 398, 399, 400]); assert.ok(far.length < 10); const back = hop(400, 10); assert.deepEqual([back[0], back.at(-1)], [400, 10]); assert.ok(back.every((x, i) => !i || x < back[i - 1]));
});
test('a picture by two people is on both lines, split as the build does it', () => {
  for (const t of ['Mitsuhiro Arita', 'Shinji Higuchi + Sachiko Eba', 'Kent Kanetsuna/Direc. Shinji Higuchi', 'A & B, C', '', undefined, 'Pokemon Rumble']) assert.deepEqual(peopleOf(t).filter(x => x !== 'Pokémon Rumble'), artistsOf(t).map(x => x.name), String(t));
  Object.assign(index, { artists: [{ name: 'Shinji Higuchi', slug: 'sh' }, { name: 'Sachiko Eba', slug: 'se' }], pokemon: [{ id: 25, slug: 'pikachu' }, { id: 644, slug: 'zekrom' }], sets: [{ slug: 'base-set', groups: [604] }, { slug: 'promos', mixed: true, groups: [9] }] });
  assert.equal(artistOf('Shinji Higuchi + Sachiko Eba'), 'sh'); assert.equal(artistOf('Shinji Higuchi + Sachiko Eba', 'se'), 'se', 'who goes along her line stays on it'); assert.equal(artistOf('Nobody'), null); assert.equal(artistOf(undefined), null);
  assert.equal(pokemonOf({ sp: [25, 644] }), 25); assert.equal(pokemonOf({ sp: [25, 644] }, 644), 644); assert.equal(pokemonOf({ sp: [] }, 25), null); assert.equal(pokemonOf({}), null);
  assert.equal(placeOf({ id: '5-h', sp: [25], gid: 604 }), 'pokemon/pikachu?card=5-h'); assert.equal(placeOf({ id: '6-n', sp: [], gid: 604 }), 'set/base-set?card=6-n'); assert.equal(placeOf({ id: '7-n', gid: 9 }), 'set/promos?card=7-n');
});
test('the hooks in the app: Back goes to what lies over the card first', () => {
  const read = f => fs.readFileSync(path.join(import.meta.dirname, '../web', f), 'utf8'), e = read('app/engine.js'), look = read('app/look.js'); assert.match(e, /addEventListener\('popstate', \(\) => \{ if \(beyond \?/); assert.equal(look.match(/part\.onward\(c\)/g).length, 2, 'once beside the card, once in the phone’s sheet'); assert.doesNotMatch(e, /^import .*cross/m, 'nothing of it loads before somebody presses it');
});
