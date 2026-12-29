import test from 'node:test'; import assert from 'node:assert/strict';
import { addedWords, alike, byNumber, countable, elsewhere, example, readNumbers } from '../web/numbers.js';

const c = (id, no, variant = '', more) => ({ id, no, variant, ...more });
const SET = [c('1-r', '1/165', 'Reverse Holo'), c('1-n', '1/165', 'Normal'), c('2-h', '2/165', 'Poké Ball pattern'), c('3-h', '2/165', 'Master Ball pattern'), c('4-n', '2/165', 'Normal'), c('5-h', '25/165', 'Holo'), c('5-r', '25/165', 'Reverse Holo'),
  ...[173, 174, 175, 176].map(n => c(`${n}-h`, `${n}/165`)), c('90-h', 'TG05/TG30'), c('91-h', 'TG06/TG30'), c('70-h', '67a/111'), c('71-n', '67/111', 'Normal'), c('80-n', '', 'Normal')], map = byNumber(SET), ids = t => readNumbers(t, map).cards.map(x => x.id).join(' ');

test('a number means the ordinary version, whatever stands between the numbers', () => {
  assert.equal(ids('1 25,173'), '1-n 5-h 173-h'); assert.equal(ids('#1; 025/165\n173'), '1-n 5-h 173-h'); assert.equal(ids('2'), '4-n'); assert.equal(ids('1 1'), '1-n'); assert.equal(map.has(''), false);
});
test('ranges past the end of the set, and more than once', () => {
  assert.equal(ids('173-999'), '173-h 174-h 175-h 176-h'); assert.deepEqual(readNumbers('1-999 ', map).unknown, []); const t = readNumbers('174-176x2 1', map).times; assert.deepEqual([...t].map(([c, n]) => c.id + n), ['174-h2', '175-h2', '176-h2', '1-n1']);
});
test('the example has numbers from the set', () => {
  for (const cards of [SET, Array.from({ length: 64 }, (_, i) => c(`${i + 1}-n`, `${i + 1}/64`, 'Normal')), Array.from({ length: 12 }, (_, i) => c(`${i + 1}-r`, `${i + 1}/12`, 'Reverse Holo'))]) { const m = byNumber(cards), r = readNumbers(example(m) + ' ', m); assert.ok(r.cards.length >= 3 && !r.unknown.length && !r.none.length, example(m)); }
});
test('letters choose a version', () => {
  assert.equal(ids('1r 25R 2p 2m'), '1-r 5-r 2-h 3-h'); assert.equal(ids('1 1r'), '1-n 1-r'); assert.deepEqual(readNumbers('173r ', map).none, [['173', 'R']]); assert.equal(ids('25h'), '5-h');
});
test('from and to', () => {
  assert.equal(ids('173-176'), '173-h 174-h 175-h 176-h'); assert.equal(ids('173 to 175'), '173-h 174-h 175-h'); assert.equal(ids('tg5–tg6'), '90-h 91-h'); assert.equal(ids('1-2r'), '1-r'); assert.deepEqual(readNumbers('174 to 190 ', map).unknown, []);
  assert.equal(ids('176-173'), '176-h 173-h', 'the wrong way round it’s two numbers'); assert.deepEqual(readNumbers('1-99999999 ', map).cards.map(x => x.id), ['1-n'], 'too far is not a range');
});
test('numbers with letters of their own', () => { assert.equal(ids('67 67a TG05 tg6'), '71-n 70-h 90-h 91-h'); });
test('an unknown number is only called unknown once it’s finished', () => {
  assert.deepEqual(readNumbers('1 17', map).unknown, []); assert.deepEqual(readNumbers('1 17 ', map).unknown, ['17']); assert.deepEqual(readNumbers('17 1', map).unknown, ['17']); assert.equal(readNumbers('1 173', map).last, '173'); assert.deepEqual(readNumbers('', map), { cards: [], times: new Map(), last: null, at: null, unknown: [], none: [], other: [] });
});

test('a number typed more than once is that many copies', () => {
  const times = t => [...readNumbers(t, map).times].map(([c, n]) => `${c.id}:${n}`).join(' ');
  assert.equal(times('1 173 1 1r 1'), '1-n:3 173-h:1 1-r:1'); assert.equal(times('173x3'), '173-h:3'); assert.equal(times('173 x 3, 1rx2 tg5×4'), '173-h:3 1-r:2 90-h:4'); assert.equal(times('173 175-176 175'), '173-h:1 175-h:2 176-h:1'); assert.equal(times('173x0 173x1'), '173-h:2'); assert.equal(times('173x99 173x99'), '173-h:99');
  assert.deepEqual(readNumbers('173x', map).unknown, [], 'not finished yet'); assert.deepEqual(readNumbers('999x2 1', map).unknown, ['999']);
});

test('two cards with one number: the set’s own keeps it, the other is meant by all that’s printed on it', () => {
  const x = (id, name, no, variant) => ({ id, name: `${name} ${no.split('/')[0]}`, no, variant }), many = Array.from({ length: 20 }, (_, i) => x(`${i + 20}-n`, 'Some', `${i + 20}/128`)), m = byNumber([x('1-h', 'Charizard', '4/102'), x('2-n', 'Illumise', '4/128'), x('2-r', 'Illumise', '4/128', 'Reverse Holo'), x('3-n', 'Goldeen', '20'), x('4-h', 'Claydol', '4/106'), ...many]), of = t => [...readNumbers(t, m).times].map(([c, n]) => `${c.id}:${n}`).join(' ');
  assert.deepEqual([...m.keys()].slice(0, 5), ['4', '4/102', '4/106', '20', '20|Goldeen']); assert.equal(of('4 4r'), '2-n:1 2-r:1'); assert.equal(of('4/102'), '1-h:1'); assert.equal(of('004/102, 4/128'), '1-h:1 2-n:1'); assert.equal(of('4/102x2 4/106 21/128x3'), '1-h:2 4-h:1 21-n:3'); assert.equal(of('21/128r '), ''); assert.equal(of('21-23/128'), '21-n:1 22-n:1 23-n:1');
  assert.equal(readNumbers('4/102', m).last, '4/102'); assert.equal(readNumbers('4/102', m).at, m.get('4/102')[0]); assert.deepEqual(byNumber([['1-h', 'Poké Ball pattern'], ['2-h', 'Master Ball pattern'], ['3-r', 'Reverse Holo'], ['3-n', 'Normal']].map(([id, v]) => x(id, 'Exeggcute', '1/131', v))).get('1').map(c => c.id), ['3-n', '3-r', '1-h', '2-h'], 'in the binder’s order'); assert.equal(of('4/'), '2-n:1', 'on the way there'); assert.deepEqual(readNumbers('4/102 / 99/128 ', m).unknown, ['99']); assert.deepEqual(alike('4', m).map(([k]) => k), ['4/102', '4/106']); assert.deepEqual(alike('2', m), []); assert.deepEqual(alike('4/102', m), []);
  const clb = byNumber([x('7-h', 'Squirtle', 'CLB 1/34'), x('8-h', 'Bulbasaur', 'CLV 1/34')].map((c, i) => ({ ...c, name: ['Squirtle CLB 1', 'Bulbasaur CLV 1'][i] }))); for (const s of ['clb1 clv 1', 'CLB 001, CLV1/34']) assert.deepEqual(readNumbers(s, clb).cards.map(c => c.id), ['7-h', '8-h'], s); assert.deepEqual([...clb.keys()], ['CLB1', 'CLV1']);
  assert.equal(countable([...many, x('1-h', 'Charizard', '20/102')]), true); assert.equal(countable(many.slice(0, 9)), false, 'a handful is quicker to tap'); assert.equal(countable([...many, ...many.map(c => ({ ...c, name: `Other ${c.no.split('/')[0]}` }))]), false, 'two half decks'); assert.equal(countable(many.map(c => ({ ...c, no: '' }))), false);
});

test('what’s behind the slash says which set a card is from: another set’s number isn’t taken for this one’s', () => {
  const of = (t, m = map, also) => { const r = readNumbers(t, m, also); return [r.cards.map(x => x.id).join(' '), r.other.map(o => `${o.as}${o.v}:${o.times}${o.open ? '?' : ''}`).join(' '), r.unknown.join(' ')]; };
  assert.deepEqual(of('25/102 '), ['', '25/102:1', '']); assert.deepEqual(of('1 25/102, 173/165'), ['1-n 173-h', '25/102:1', '']); assert.deepEqual(of('25 / 102 r x3 1'), ['1-n', '25/102R:3', '']); assert.deepEqual(readNumbers('025/102 ', map).other, [{ n: '25', of: '102', as: '025/102', v: '', times: 1, open: false }]);
  assert.deepEqual(of('999/165 '), ['', '', '999'], 'this set’s, only it has no such card'); assert.deepEqual(of('999/102 '), ['', '999/102:1', '']);
  // On the way there: 25/16 can become 25/165, and 25/10 is 25/102 in the making.
  assert.deepEqual(of('25/16'), ['5-h', '', '']); assert.deepEqual(of('25/16 '), ['', '25/16:1', '']); assert.deepEqual(of('25/10'), ['', '25/10:1?', '']); assert.deepEqual(of('25/'), ['5-h', '', '']);
  // From and to, all of the other set.
  assert.deepEqual(of('173-175/102 '), ['', '173/102:1 174/102:1 175/102:1', '']); assert.deepEqual(of('173 to 175/165'), ['173-h 174-h 175-h', '', '']); assert.deepEqual(of('173/102 to 175/102 '), ['', '173/102:1 175/102:1', '']);
  // A gallery has a count of its own, often typed without its letters, or with the set's.
  for (const t of ['TG05/TG30', 'tg5/tg30', 'TG05/30', 'TG05/165', 'TG05']) assert.deepEqual(of(t + ' '), ['90-h', '', ''], t); assert.deepEqual(of('TG05/102 '), ['', 'TG05/102:1', '']); assert.deepEqual(of('5/TG30 '), ['', '5/TG30:1', '']);
  // Promos have nothing behind a slash. In a set of reprints it can stand on the card although the list doesn't say so.
  const promos = byNumber([...Array.from({ length: 12 }, (_, i) => c(`${i + 1}-n`, `${i + 1}`)), c('60-h', 'SWSH167'), c('61-h', '226/S-P')]); assert.equal(promos.usual, ''); assert.deepEqual(of('7/102 SWSH167 226/S-P ', promos), ['60-h 61-h', '7/102:1', '']); assert.deepEqual(of('7/102 ', promos, new Set(['7/102'])), ['7-n', '', '']);
  const unown = byNumber([c('1-n', 'A/28'), c('2-n', '!/28'), ...Array.from({ length: 30 }, (_, i) => c(`${i + 10}-n`, `${i + 1}/115`))]); assert.deepEqual(of('A/28 ! / 28 28/115 ', unown), ['1-n 2-n 37-n', '', '']); assert.deepEqual(of('a/28x2 A/102 ', unown), ['1-n', 'A/102:1', '']);
});
test('where else a number is', () => {
  const all = { sets: ['base-set', 'promos', 'triumphant', 'brilliant-stars', 'odds'], cards: ['0.52/102,1.52', '2.52/102,4.52/102', '3.TG05/TG30,0.5/102', '.52/102'] }, at = (n, of, sets = all.sets.slice(0, 4)) => elsewhere({ n, of }, all, new Set(sets));
  assert.deepEqual(at('52', '102'), ['base-set', 'triumphant']); assert.deepEqual(at('TG5', '30'), ['brilliant-stars']); assert.deepEqual(at('TG5', 'TG30'), ['brilliant-stars']); assert.deepEqual(at('52', '103'), []); assert.deepEqual(at('52', '102', ['triumphant']), ['triumphant'], 'only from the sets on offer');
});
test('what was added is named, a long list cut short', () => {
  const some = (n, one) => `${n} ${n === 1 ? one : one + 's'}`, w = (...l) => addedWords(l, some);
  assert.equal(w(['Steelix', 1, 1]), 'Steelix added.'); assert.equal(w(['Steelix', 1, 0]), 'Steelix added as a spare.'); assert.equal(w(['Steelix', 3, 1]), '3 cards added: Steelix ×3. 2 of them are spares.');
  assert.equal(w(['Steelix', 1, 1], ['Machop', 1, 1]), '2 cards added: Steelix and Machop.'); assert.equal(w(['A', 1, 1], ['B', 1, 0], ['C', 1, 1], ['D', 1, 1]), '4 cards added: A, B, C and D. One of them is a spare.'); assert.equal(w(['A', 1, 0], ['B', 2, 0]), '3 spares added: A and B ×2.');
  assert.equal(w(...'ABCDEFGHIJKL'.split('').map(x => [x, 1, 1])), '12 cards added: A, B, C and 9 more.');
});
