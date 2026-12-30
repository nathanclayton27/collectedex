// "From card to card": its rules, and that every day in site/games/hop.json keeps them.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test';
import { chance, faults, play, share as shares, TRIES, wayOf, ways, weekday, WHO } from '../build/games-hop-make.js';
Object.assign(globalThis, { document: { querySelector: () => null, querySelectorAll: () => [] }, matchMedia: () => ({ matches: true }), localStorage: { getItem: () => null, setItem() {} } });
const { linksOf, resultOf, score, share, stateOf } = await import('../web/games/hop.js');
const json = f => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', f), 'utf8')), days = json('site/games/hop.json').days, artists = json('site/games/hop-artists.json').artists, doors = json('site/games/doors.json')['from-card-to-card'], copy = d => JSON.parse(JSON.stringify(d)), off = d => d.cards.map((_, i) => i).filter(i => !wayOf(d).includes(i));

test('card to card: every day has exactly one way', () => { assert.ok(days.length >= 245 && days.length % 7 === 0, `${days.length} days`); for (const [i, d] of days.entries()) assert.deepEqual(faults(d), [], `day ${i}`); });
test('card to card: what makes a day unfair is found', () => {
  const d = days[0], w = wayOf(d), o = off(d), finds = (change, what) => { const x = copy(d); change(x); assert.ok(faults(x).some(t => what.test(t)), `${what}: ${faults(x)}`); };
  finds(x => { const s = [...x.k].findIndex((k, i) => i && i < x.k.length - 1 && k !== 'p'); for (const q of ['by', 'set', 'p']) x[q][o[0]] = x[q][w[s]]; }, /2 ways|look the same/); // a second card that does what one of the way does
  finds(x => { x.by[w[1]] = x.set[w[1]] = x.p[w[1]] = 'Something else'; }, /doesn’t hold/); finds(x => { x.cards[3] = x.cards[4]; }, /a card twice/); finds(x => { x.way.reverse(); }, /doesn’t hold|another way/); finds(x => { x.k = x.k.slice(1); }, /not a link for each step/);
  finds(x => { x.p[o[0]] = x.p[o[1]]; x.by[o[0]] = x.by[o[1]]; }, /look the same/); finds(x => { for (const q of ['by', 'set', 'p']) x[q][w[1]] = x[q][w[0]]; }, /holds twice/); finds(x => { x.cards.pop(); }, /not fourteen/); assert.equal(ways(d).length, 1);
});
test('card to card: shorter on a Monday, no question marks before Friday, no card again soon', () => {
  const last = new Map(); for (const [i, d] of days.entries()) { const w = weekday(i); assert.equal(d.k.length, w ? 6 : 5, `day ${i}`); assert.equal(d.k.split('x').length - 1, [0, 0, 0, 0, 1, 1, 2][w], `day ${i}`); for (const c of d.cards) { assert.ok(!(i - last.get(c) < 100), `day ${i}: ${c} was there on day ${last.get(c)}`); last.set(c, i); } }
});
test('card to card: an artist is only asked for if the hand can be recognized', () => {
  for (const [i, d] of days.entries()) { const w = wayOf(d); [...d.k].forEach((k, s) => { if (d.by[w[s]] === d.by[w[s + 1]]) assert.ok(artists[d.by[w[s]]], `day ${i}: ${d.by[w[s]]}`); }); assert.deepEqual(Object.keys(d), ['k', 'cards', 'by', 'set', 'p', 'way']); assert.ok(d.cards.every(c => /^\d+(-\w+)*$/.test(c)), `day ${i}`); }
  for (const [name, [hand, look, from = 0, to = 9999]] of Object.entries(artists)) assert.ok([2, 3].includes(hand) && look && from <= to, name);
});
test('card to card: who thinks ahead gets there, and who knows nothing often doesn’t', () => {
  const lost = (who, ahead) => { const R = chance('test'); let n = 0, all = 0; for (const d of days.slice(0, 35)) { const cards = d.cards.map((_, i) => ({ e: 1, hand: artists[d.by[i]]?.[0] ?? 0 })); for (let i = 0; i < 6; i++) { all++; if (play(d, cards, who, ahead, R) > TRIES) n++; } } return n / all; }; // e: all cards of one time, so nothing gives a set away
  const good = lost({ eye: 2.5, set: 1, art: 1 }, true), guess = lost({ eye: .1, set: 0, art: 0 }, false); assert.ok(good < .02, `a good one loses ${good}`); assert.ok(guess > .6, `a guess loses ${guess}`); assert.ok(WHO.some);
});
test('card to card: what was kept, and what counts', () => {
  const d = days[0], n = d.way.length, o = off(d).filter(i => i && i < 13), none = Array(n).fill(null), bad = [...d.way.slice(0, -1), o[0]], row = linksOf(bad, d); assert.equal(row.length, n + 1); assert.ok(row.some(x => !x) && row.some(x => x));
  for (const k of 'aspx') for (let i = 0; i < 14; i++) assert.equal(share(d, 0, i, k), shares(d, 0, i, k), 'the page and the maker mean the same');
  for (const x of [null, {}, { t: 'x', l: 7 }, { l: ['a', 0, 13, 99, 1.5], t: [null, 7, d.way] }, { t: [[1, 1, 2, 3, 4].slice(0, n)] }, { t: [[...d.way, 1]] }]) { const s = stateOf(x, d); assert.deepEqual([s.laid, s.tries, s.done], [none, [], ''], JSON.stringify(x)); }
  let s = stateOf({ l: [o[1], o[1], 0, d.way[3]], t: [bad] }, d); assert.deepEqual([s.laid[0], s.laid[1], s.laid[2], s.laid[3], s.tries.length, s.done], [o[1], null, null, d.way[3], 1, ''], 'a card lies in one place only');
  s = stateOf({ l: [], t: [bad, d.way, bad] }, d); assert.deepEqual([s.tries.length, s.done, s.laid], [2, 'won', d.way], 'nothing comes after the right one'); let r = resultOf(s, d); assert.deepEqual([r.points, r.tries, r.won, r.title, r.line], [3, 2, true, '2 tries', 'Found in 2 tries']); assert.equal(r.row, `${row.map(x => x ? '🟩' : '🟥').join('')}\n${'🟩'.repeat(n + 1)}`);
  s = stateOf({ l: bad, t: [bad, bad, bad, bad, d.way] }, d); r = resultOf(s, d); assert.deepEqual([s.done, s.laid, r.points, r.won, r.title, r.line], ['lost', d.way, 0, false, 'Not Found', `${row.filter(Boolean).length} of ${n + 1} right after 4 tries`]); for (const t of [r.line, r.row]) for (const x of [...d.by, ...d.set, ...d.p]) assert.ok(!t.includes(x), 'nothing of the answer in what’s shared');
  assert.deepEqual([4, 3, 2, 1, 0].map(score), ['1 try', '2 tries', '3 tries', '4 tries', '–']);
});
test('card to card: the cards of the moving picture on the list give no day away', () => { assert.equal(doors.length, 5); days.forEach((d, i) => assert.ok(!doors.some(c => d.cards.some(x => parseInt(x) === parseInt(c))), `day ${i}`)); });
