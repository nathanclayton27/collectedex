// "Mixed-Up Foils" and "Lights Off": the rules of both, and that every puzzle in site/games keeps them.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test';
import { foilFacts, games, names } from '../build/games-light.js';
import * as F from '../web/games/foils-rules.js'; import * as L from '../web/games/lights-rules.js';
const json = f => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', f), 'utf8')), foils = json('site/games/foils.json').days, lights = json('site/games/lights.json').days, rooms = new Set(json('site/foilrooms.json').rooms.map(r => r.key)), masks = json('site/masks.json');

test('foils: fewer checks count more, and solved more than nearly', () => {
  assert.deepEqual([1, 2, 3, 4].map(n => F.pointsOf(true, n, 6)), [4, 3, 2, 1]); assert.equal(F.pointsOf(false, 4, 4), .4); assert.deepEqual([4, 3, 1, .4, 0].map(F.score), ['1 check', '2 checks', '4 checks', '4 of 6', '0 of 6']); assert.equal(F.rightOf([0, 2, 1, 3, 5, 4]), 2);
});
test('foils: a kept game comes back, and nonsense doesn’t', () => {
  const start = [1, 0, 3, 2, 5, 4], done = [0, 1, 2, 3, 4, 5]; assert.deepEqual(F.revive(null, start), { at: start, log: [], most: 3, over: false }); for (const x of [{}, { at: [1, 1, 1, 1, 1, 1] }, { at: 'x', log: 4 }, { log: [[1], null, 'a'] }]) assert.deepEqual(F.revive(x, start), { at: start, log: [], most: 3, over: false });
  assert.deepEqual(F.revive({ at: done, log: [start, done, start] }, start), { at: done, log: [start, done], most: 4, over: true }, 'nothing after the right one'); const five = [start, start, start, start, start]; assert.equal(F.revive({ at: start, log: five, most: 3 }, start).log.length, 3); assert.notEqual(F.revive({}, start).at, start, 'a copy');
  assert.equal(F.CHECKS, 3); assert.deepEqual(F.revive({ at: start, log: [start, start, start] }, start), { at: start, log: [start, start, start], most: 4, over: false }, 'begun when there were four checks: one is left'); assert.equal(F.revive({ at: start, log: five }, start).log.length, 4); assert.equal(F.revive({ at: start, log: [start, start, start], most: 3 }, start).over, true); assert.equal(F.revive({ at: done, log: [start, start, start, done] }, start).over, true, 'an old game that was won with the fourth stays won');
});
test('foils: what was right at a check stays', () => {
  const s = { at: [0, 1, 3, 2, 5, 4], log: [[0, 1, 2, 4, 3, 5]] }; assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => F.stays(s, i)), [true, true, false, false, false, false], 'moved away since, in a game from before: it can still be moved'); assert.equal(F.stays({ at: [0, 1, 2, 3, 4, 5], log: [] }, 0), false, 'only after a check');
});
test('foils: why one can’t be there is said from its years and places', () => {
  const card = (d, kind) => ({ d, area: { kind } }), foil = { years: [1999, 2000, 2003], where: ['window'] }; assert.equal(F.why(card(199806, 'window'), foil), 'That foil didn’t exist before 1999.'); assert.equal(F.why(card(201005, 'window'), foil), 'That foil ended in 2003.'); assert.equal(F.why(card(200106, 'window'), foil), 'Nobody used that foil in 2001.'); assert.equal(F.why(card(200006, 'reverse'), foil), 'That foil was never on a reverse holo.'); assert.equal(F.why(card(200006, 'window'), foil), '');
});
test('foils: every puzzle has six cards, six foils on the wrong cards, and one that’s plain to see', () => {
  assert.ok(foils.length >= 200 && foils.length % 7 === 0, `${foils.length} days`); let before = null; const late = [];
  for (const [i, z] of foils.entries()) {
    assert.equal(new Set(z.cards).size, 6, `day ${i}`); assert.deepEqual([...z.at].sort(), [0, 1, 2, 3, 4, 5], `day ${i}`); assert.ok(z.at.every((k, j) => k !== j), `day ${i}: a foil lies right at the start`); assert.equal(new Set(z.foils).size, 6, `day ${i}: a foil is there twice`); assert.ok(z.foils.every(k => rooms.has(k)), `day ${i}`); assert.ok(Number.isInteger(z.sure) && z.sure >= 0 && z.sure < 6, `day ${i}`); if (z.face) assert.equal(z.face.length, 6);
    assert.ok(['ball', 'balls', 'circle'].includes(z.why), `day ${i}`); assert.notEqual(z.why, before, `day ${i}: the same thing is plain to see as the day before`); assert.equal(z.foils[z.sure], z.why === 'circle' ? 'energy-pattern' : 'ball-pattern', `day ${i}`); before = z.why; for (const id of z.cards) { assert.ok(!late.slice(-20 * 6).includes(id), `day ${i}: ${id} was there less than three weeks ago`); late.push(id); }
  }
});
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
test('what the build adds: the foils with their years and places, all names, and the cards whose picture is taken', () => {
  assert.deepEqual(games['mixed-up-foils'].cards({ cards: ['a', 'b'], face: [0, 'c'] }), ['a', 'b', 'c']); assert.deepEqual(games['mixed-up-foils'].cards({ cards: ['a'] }), ['a']);
  const card = { id: '1-h', pid: 1, grp: '1-h', name: 'Alakazam 1', no: '1/102', set: 'Base Set', d: 199901, type: 'Holo Rare', variant: 'Unlimited', sp: [65] }, f = foilFacts([card], [{ ...json('site/foilrooms.json').rooms.find(r => r.key === 'starlight'), card: '1-h' }]);
  assert.deepEqual([f.starlight?.years, f.starlight?.where], [[1999], ['window']]); assert.deepEqual(names([{ id: 2, name: 'Ivysaur', line: 1, slug: 'ivysaur' }, { id: 1, name: 'Bulbasaur', line: 1 }]), [[1, 'Bulbasaur', 1], [2, 'Ivysaur', 1]]);
});
