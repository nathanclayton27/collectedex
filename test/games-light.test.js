// "Lights off": its rules, and that every puzzle in site/games keeps them.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test';
import { foilFacts, games, names } from '../build/games-light.js';
import * as L from '../web/games/lights-rules.js';
const json = f => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', f), 'utf8')), lights = json('site/games/lights.json').days, rooms = new Set(json('site/foilrooms.json').rooms.map(r => r.key)), masks = json('site/masks.json');

test('lights: names as people type them', () => {
  const list = [[25, 'Pikachu'], [26, 'Raichu'], [29, 'Nidoran♀'], [32, 'Nidoran♂'], [83, 'Farfetch’d'], [122, 'Mr. Mime'], [250, 'Ho-Oh'], [669, 'Flabébé'], [866, 'Mr. Rime'], [785, 'Tapu Koko']].map(([n, x]) => [n, x, L.plain(x)]), first = (t, not) => L.suggest(list, t, not).map(m => m[1]);
  assert.deepEqual(first('pi'), ['Pikachu']); assert.deepEqual(first('MR'), ['Mr. Mime', 'Mr. Rime']); assert.deepEqual(first('mrmi'), ['Mr. Mime']); assert.deepEqual(first('koko'), ['Tapu Koko']); assert.deepEqual(first('flabe'), ['Flabébé']); assert.deepEqual(first('hooh'), ['Ho-Oh']); assert.deepEqual(first('25'), ['Pikachu', 'Ho-Oh']); assert.deepEqual(first('pi', [25]), []); assert.deepEqual(first(' '), []); assert.deepEqual(first('nidoran'), ['Nidoran♀', 'Nidoran♂']);
  for (const t of ['farfetchd', 'Farfetch\'d', 'FARFETCH’D ']) assert.equal(L.exact(list, t)?.[0], 83, t); assert.equal(L.exact(list, 'nidoran f')?.[0], 29); assert.equal(L.exact(list, 'pikach'), null); assert.equal(L.exact(list, 'nidoran female')?.[0], 29); assert.equal(L.exact(list, 'Alolan Raichu')?.[0], 26); assert.equal(L.exact(list, 'raichus'), null); assert.deepEqual(first('alolan raichu'), ['Raichu']); assert.deepEqual(first('alolan raichu', [26]), []); assert.equal(L.exact(list, ''), null);
});
test('lights: tries, and what was kept of them', () => {
  assert.deepEqual([5, 3, 1, 0].map(L.score), ['1 try', '3 tries', '5 tries', 'Not found']); assert.deepEqual(L.revive({ tries: [4, 0, 25, 7] }, 25), { tries: [4, 0, 25], over: true, won: true }); assert.deepEqual(L.revive({ tries: [1, 2, 3, 4, 5, 6] }, 25), { tries: [1, 2, 3, 4, 5], over: true, won: false }); for (const x of [null, {}, { tries: 'x' }, { tries: ['a', -1, 1.5] }]) assert.deepEqual(L.revive(x, 25), { tries: [], over: false, won: false });
});
test('lights: every card has an exact outline, and the shine only grows', () => {
  assert.ok(lights.length % 7 === 0 && lights.length >= 200, `${lights.length} days`); assert.equal(new Set(lights.map(z => z.cards[0])).size, lights.length, 'a card twice'); let before = null;
  for (const [i, z] of lights.entries()) { const pid = z.cards[0].split('-')[0], t = masks[pid], m = t?.[0] === '=' ? masks[t.slice(1)] : t; assert.match(String(m), /^[WT]/, `day ${i}: ${pid} has no exact outline`); assert.equal(z.r.length, L.TRIES); assert.ok(z.r.every((r, j) => r > (z.r[j - 1] ?? .1)), `day ${i}`); assert.ok(z.from.every(v => v > 0 && v < 1.4), `day ${i}`); assert.ok(rooms.has(z.foil), `day ${i}`); assert.notEqual(z.foil, before, `day ${i}: the same foil as the day before`); before = z.foil; }
});
test('what the build adds: the foils with their years and places, and all names', () => {
  const card = { id: '1-h', pid: 1, grp: '1-h', name: 'Alakazam 1', no: '1/102', set: 'Base Set', d: 199901, type: 'Holo Rare', variant: 'Unlimited', sp: [65] }, f = foilFacts([card], [{ ...json('site/foilrooms.json').rooms.find(r => r.key === 'starlight'), card: '1-h' }]);
  assert.deepEqual([f.starlight?.years, f.starlight?.where], [[1999], ['window']]); assert.deepEqual(names([{ id: 2, name: 'Ivysaur', line: 1, slug: 'ivysaur' }, { id: 1, name: 'Bulbasaur', line: 1 }]), [[1, 'Bulbasaur', 1], [2, 'Ivysaur', 1]]);
});
