// One score for all games (web/games/score.js) and the times it needs (web/games/record.js).
import assert from 'node:assert/strict';
import test from 'node:test';
import { GAMES } from '../web/games/list.js';
import { mergeGames, read, record, withResult, withSent, withState, withTime } from '../web/games/record.js';
import { clock, howTo, MOST, RULES, scoreOf, spoken } from '../web/games/score.js';

test('every game has a rule and a number of its own', () => {
  assert.deepEqual(Object.keys(RULES).sort(), GAMES.map(g => g.slug).sort()); const ids = Object.values(RULES).map(r => r.id); assert.equal(new Set(ids).size, ids.length); assert.deepEqual(Object.fromEntries(Object.entries(RULES).map(([k, r]) => [k, r.id])), { 'nine-pockets': 1, 'lights-off': 2, 'not-a-cent-over': 3, 'from-card-to-card': 4, 'mixed-up-foils': 5 }, 'these stand in the database and never change');
  for (const s in RULES) assert.match(howTo(s), /^<p>.+ Speed adds up to a quarter more, until \d+:00\.<\/p>$/);
});
test('the best result at once is 1,000, and nothing gets above it or below 0', () => {
  const best = { 'nine-pockets': 100, 'lights-off': 5, 'not-a-cent-over': 100, 'from-card-to-card': 4, 'mixed-up-foils': 4 };
  for (const [s, p] of Object.entries(best)) { assert.equal(scoreOf(s, [p, 1, 3], 0), MOST, s); assert.equal(scoreOf(s, [p, 1, 3], RULES[s].slow), 800, s); assert.equal(scoreOf(s, [p, 1, 3], 1e6), 800); assert.equal(scoreOf(s, [p, 1, 3]), 800, 'nobody measured it'); assert.equal(scoreOf(s, [0, 5, 1], 3), 0, 'a lost round'); }
  assert.equal(scoreOf('nine-pockets', [120, 12, 3], 0), MOST); assert.equal(scoreOf('no-such-game', [5, 1, 3], 0), 0); assert.equal(scoreOf('lights-off', undefined, 3), 0);
});
test('what a result is worth', () => {
  const all = (s, l, won = 2) => l.map(p => scoreOf(s, [p, 1, won])); assert.deepEqual(all('lights-off', [5, 4, 3, 2, 1, 0]), [800, 650, 500, 350, 200, 0]); assert.deepEqual(all('from-card-to-card', [4, 3, 2, 1, 0]), [800, 600, 400, 200, 0]); assert.deepEqual(all('mixed-up-foils', [4, 3, 2, 1, .4, 0]), [800, 550, 300, 150, 80, 0]); assert.deepEqual(all('not-a-cent-over', [100, 99.5, 95, 80, 60, 0]), [800, 780, 600, 0, 0, 0]); assert.deepEqual(all('nine-pockets', [100, 61, 0]), [800, 488, 0]);
  assert.equal(scoreOf('lights-off', [5, 1, 3], 30), 967); assert.equal(scoreOf('mixed-up-foils', [.4, 3, 1], 0), 80, 'speed doesn’t count for a lost round'); for (let s = 1; s < 180; s++) assert.ok(scoreOf('lights-off', [4, 2, 3], s) <= scoreOf('lights-off', [4, 2, 3], s - 1));
});
test('the clock', () => { assert.deepEqual([0, 9.9, 60, 754, 3600, 86400].map(clock), ['0:00', '0:09', '1:00', '12:34', '1:00:00', '24:00:00']); assert.deepEqual([0, 1, 60, 125].map(spoken), ['0 seconds', '1 second', '1 minute', '2 minutes 5 seconds']); });
test('a time goes on until there’s a result', () => {
  const all = read(''), g = 'lights-off'; withTime(all, g, 5, 12.4); assert.deepEqual(all[g].s, { 5: 12 }); withTime(all, g, 5, 40); withState(all, g, 5, { tries: [1] }); withResult(all, g, 5, { points: 5, tries: 1, won: true }, 5); withTime(all, g, 5, 99); assert.equal(all[g].s[5], 40); withTime(all, g, 6, NaN); assert.equal(all[g].s[6], 0); withTime(all, g, 6, 1e9); assert.equal(all[g].s[6], 86400);
  assert.deepEqual(read(JSON.stringify(all)), all, 'it reads back as it was'); assert.deepEqual(read('{"first":20781,"lights-off":{"r":{},"k":{},"s":{"1":3,"2":-1,"3":1.5,"4":"x"},"p":[1,"a",2.5,3]}}'), { first: 20781, 'lights-off': { r: {}, k: {}, s: { 1: 3 }, p: [1, 3] } });
  assert.deepEqual(record({ r: { 1: [4, 2, 3], 2: [5, 1, 3] }, s: { 1: 0 } }, 2, (v, d) => scoreOf(g, v, { 1: 0 }[d])), { played: 2, best: 813, row: 2 }); for (let d = 10; d < 70; d++) { withTime(all, g, d, 5); withState(all, g, d, { d }); } assert.equal(Object.keys(all[g].k).length, 40); assert.deepEqual(Object.keys(all[g].s).filter(d => !(d in all[g].k) && !(d in all[g].r)), ['6'], 'no times of rounds that are forgotten');
});
test('two devices: the time belongs to the result that counts', () => {
  const of = (r, k, s, p) => ({ first: 20781, g1: { r, k, ...(s && { s }), ...(p && { p }) } }), A = [5, 1, 3], B = [3, 3, 3];
  assert.deepEqual(mergeGames(null, of({ 1: A }, {}, { 1: 20 }), of({ 1: B }, {}, { 1: 50 })), of({ 1: B }, {}, { 1: 50 })); assert.deepEqual(mergeGames(null, of({ 1: A }, {}, { 1: 20 }), of({ 1: B }, {})), of({ 1: B }, {}), 'without one there, none'); assert.deepEqual(mergeGames(null, of({ 1: A }, {}, { 1: 20 }), of({ 1: A }, {})), of({ 1: A }, {}, { 1: 20 }), 'the same result, and an old page there that forgot the time');
  assert.deepEqual(mergeGames(null, of({}, { 1: { a: 1 } }, { 1: 20 }), of({}, { 1: { a: 1 } }, { 1: 50 })), of({}, { 1: { a: 1 } }, { 1: 50 }), 'still open: the longer one'); assert.deepEqual(mergeGames(null, of({ 1: A }, {}, { 1: 20 }), of({}, { 1: { a: 1 } }, { 1: 50 })).g1.s, { 1: 20 }, 'finished here'); assert.deepEqual(mergeGames(null, of({ 1: A, 2: A }, {}, {}, [1]), of({ 1: A, 3: A }, {}, {}, [3])).g1.p, [1, 3]);
  const all = {}; withSent(all, 'g1', { p: [3, 1] }); withSent(all, 'g1', { p: [3, 2], a: [3] }); assert.deepEqual([all.g1.p, all.g1.a], [[1, 2, 3], [3]]); assert.deepEqual(read(JSON.stringify({ first: 20781, ...all })).g1, undefined, 'a name with a number isn’t one of ours');
});
