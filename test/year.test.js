// "Your year in cards" (web/yearplan.js): every collection gets a story that's true, and a screen with nothing to say is left out.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dayOf, filled, high, SAVED, story } from '../web/yearplan.js';
import { counted, FIRST, LEAST, season, spread, until } from '../web/yearwhen.js';

const names = new Map([[6, 'Charizard'], [25, 'Pikachu'], [129, 'Magikarp'], [133, 'Eevee']]), day = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5, web = f => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');
let next = 1; const card = o => { const id = next++; return { id: `${id}-n`, name: `Card ${id}`, set: 'Base Set', d: 199901, sp: [1000 + id], artist: `Artist ${id}`, price: id, img: `pic${id}`, ...o, year: Math.floor((o?.d ?? 199901) / 100) }; }, many = (n, f = () => ({})) => Array.from({ length: n }, (_, i) => card(f(i))), tell = (cards, year = 2026, more = {}) => story({ cards: [...cards].sort((a, b) => a.d - b.d), year, names, ...more }), kinds = s => s.screens.map(x => x.k).join(' '), of = (s, k) => s.screens.find(x => x.k === k), all = s => JSON.stringify(s.screens.map(x => [x.h, x.p])) + JSON.stringify(s.facts);

test('when there’s a story, and which year’s', () => {
  const at = (y, m, d) => season(new Date(y, m - 1, d, 12));
  assert.equal(FIRST, 2027); for (const t of [[2026, 12, 1], [2026, 12, 31], [2027, 1, 1], [2027, 1, 31], [2027, 2, 1], [2027, 11, 30]]) assert.equal(at(...t), null, `nothing on ${t.join('-')}`);
  assert.deepEqual(at(2027, 12, 1), { year: 2027, on: true }); assert.deepEqual(at(2028, 1, 31), { year: 2027, on: true }); assert.deepEqual(at(2028, 2, 1), { year: 2027, on: false }); assert.deepEqual(at(2028, 11, 30), { year: 2027, on: false }); assert.deepEqual(at(2028, 12, 1), { year: 2028, on: true });
});
test('the line in the head of the page agrees with it', () => {
  const line = web('collection.html').match(/^try \{ var day = new Date\(\).*$/m)[0].replace('{{firstyear}}', FIRST), run = (t, n) => { const document = { documentElement: { dataset: {} } }; new Function('Date', 'localStorage', 'document', line)(class { constructor() { return t; } }, { getItem: () => n === null ? null : JSON.stringify(Array(n).fill('1-n')) }, document); return document.documentElement.dataset.year; };
  for (const [y, m] of [[2026, 11], [2026, 12], [2027, 1], [2027, 2], [2027, 11], [2027, 12], [2028, 1], [2028, 6], [2028, 12]]) for (const n of [null, 0, 1, LEAST - 1, LEAST, 500]) { const t = new Date(y, m - 1, 15); assert.equal(run(t, n), season(t)?.on && n ? n < LEAST ? 'soon' : 'story' : undefined, `${y}-${m}, ${n} cards`); }
});
test('which cards count', () => {
  const since = { a: day(2026, 12, 29), b: day(2027, 1, 20), c: day(2027, 12, 31), d: day(2028, 1, 2) };
  assert.deepEqual(counted(['x', 'a', 'b', 'c', 'd'], since, 2027), ['x', 'a', 'b', 'c']); assert.deepEqual(counted(['x', 'a', 'b', 'c', 'd'], since, 2028), ['x', 'a', 'b', 'c', 'd']); assert.equal(until(2027), day(2027, 12, 31));
  assert.equal(tell([...many(9), card({ d: 202701 })], 2026).n, 9); assert.equal(tell([], 2026), null);
});
test('2026 says nothing about days', () => {
  const s = tell(many(60, i => ({ d: 199901 + i % 20 * 100, since: day(2026, 12, 28) + i % 4 }))); assert.equal(kinds(s), 'cover all years post'); assert.doesNotMatch(all(s), /new card|December|January|full page/);
});
test('a few cards are all shown, many become a stack', () => {
  assert.equal(of(tell(many(100)), 'all').cards.length, 100); const s = of(tell(many(1410, i => ({ d: i % 2 ? 199901 : 202301, set: `Set ${i % 2}` }))), 'stack'); assert.equal(s.h, '1,410 cards'); assert.equal(s.p, 'That’s a stack about 17 inches high. Each line is one card, the oldest at the bottom.');
  assert.deepEqual([101, 120, 150, 200, 250, 3000, 5000, 7200].map(high), ['an inch', '1½ inches', '2 inches', '2½ inches', '3 inches', '36 inches', '60 inches', '7 feet']);
  assert.equal(of(tell(many(12)), 'all').p, 'All from Base Set, 1999.'); assert.equal(of(tell(many(12, i => ({ set: `Set ${i % 2}`, d: 202301 + i % 3 }))), 'all').p, 'All from 2023.'); assert.equal(of(tell(many(12, i => ({ set: `Set ${i % 2}`, d: 199901 + i * 100, name: `Card ${i} (Holo)` }))), 'all').p, 'The oldest is Card 0 from 1999.');
  assert.match(of(tell(many(300)), 'stack').p, /^All from Base Set, 1999\. That’s a stack about 4 inches high\. Each line is one card\.$/); assert.equal(of(tell(many(300, i => ({ set: 'Promos', d: 200301 + i % 5 * 100 }))), 'stack').p, 'All from Promos. That’s a stack about 4 inches high. Each line is one card, the oldest at the bottom.');
});
test('the years', () => {
  assert.equal(of(tell(many(40, i => ({ d: i % 2 ? 199901 : 200001 }))), 'years'), undefined, 'two years say nothing');
  const s = of(tell([...many(3, () => ({ d: 199901 })), ...many(5, () => ({ d: 200206 })), ...many(4, () => ({ d: 202603 }))]), 'years'); assert.equal(s.h, 'From 1999 to 2026'); assert.equal(s.p, '4 came out in 2026.'); assert.equal(s.list.length, 28); assert.deepEqual(s.list.slice(0, 4).map(x => [x.year, x.n, !!x.card]), [[1999, 3, true], [2000, 0, false], [2001, 0, false], [2002, 5, true]]);
  assert.equal(of(tell(many(9, i => ({ d: 200001 + i * 100 }))), 'years').p, 'They’re from 9 different years.'); assert.equal(of(tell([...many(5, () => ({ d: 201101 })), ...many(4, i => ({ d: 201201 + i * 100 }))]), 'years').p, '5 are from 2011.');
});
test('the Pokémon there’s most of', () => {
  const say = l => { const s = of(tell(l), 'many'); return s && [s.h, s.p]; }, pika = (n, d = 200301) => many(n, () => ({ sp: [25], name: 'Pikachu', d })), eevee = n => many(n, () => ({ sp: [133], name: 'Eevee', d: 201001 }));
  assert.deepEqual(say([...pika(4), ...pika(2, 202001), ...many(9)]), ['Pikachu, 6 times', 'You have more Pikachu than anything else. The oldest is from 2003.']);
  assert.deepEqual(say([...pika(4), ...eevee(4), ...many(9)]), ['Pikachu and Eevee, 4 times each', 'The oldest is from 2003.']); assert.equal(say([...pika(3), ...eevee(3), ...many(3, () => ({ sp: [129] }))]), undefined, 'three of them equally often'); assert.equal(say([...pika(2), ...many(9)]), undefined, 'twice is nothing');
  assert.deepEqual(say([...pika(4), ...many(20, () => ({ sp: undefined, name: 'Rare Candy' }))]), ['Pikachu, 4 times', 'You have more Pikachu than any other Pokémon.']); assert.deepEqual(say([...pika(10), ...pika(4, 202401)]), ['Pikachu, 14 times', 'The oldest is from 2003.']);
  assert.deepEqual(say([...many(8, () => ({ sp: [], name: 'Fire Energy (2)' })), ...many(4, () => ({ sp: [], name: 'Water Energy' }))]), ['Fire Energy, 8 times', 'You have more Fire Energy than anything else.'], 'nothing but energies');
  assert.deepEqual(say([...many(3, () => ({ sp: [25, 6] })), ...pika(2), ...many(9)]), ['Pikachu, 5 times', 'You have more Pikachu than anything else. The oldest is from 1999.'], 'a card with two Pokémon counts for both'); assert.equal(say(many(9, () => ({ sp: [77] }))), undefined, 'a Pokémon nobody knows the name of');
});
test('the artist, or a set where there isn’t much else', () => {
  const by = (n, artist) => many(n, i => ({ artist, set: `Set ${i % 2}` })), say = l => { const s = of(tell(l), 'fan'); return s && [s.h, s.p, s.cards.length]; };
  assert.deepEqual(say([...by(12, 'Mitsuhiro Arita'), ...many(4)]), ['Mitsuhiro Arita', '12 of your cards are by Mitsuhiro Arita.', 9]); assert.deepEqual(say(by(10, '"Big Mama" Tagawa'))?.slice(0, 2), ['“Big Mama” Tagawa', 'All 10 of your cards are by “Big Mama” Tagawa.']); assert.deepEqual(say([...by(2, 'Ryuta Kusumi'), card({ artist: 'Ryuta Kusumi, CR CG gangs' })])?.slice(0, 2), ['Ryuta Kusumi', 'All 3 of your cards are by Ryuta Kusumi.']);
  const none = many(12, i => ({ artist: undefined, set: i < 7 ? 'Jungle' : `Set ${i}` })); assert.deepEqual(say(none), ['Jungle', '7 of your cards are from this set.', 7]); assert.equal(say(many(12, () => ({ artist: undefined }))), undefined, 'all from one set: the screen before says so');
});
test('small and odd collections still have a story, and pictures come first', () => {
  for (const n of [1, 3, LEAST, 12, 40, 600]) { const s = tell(many(n, i => ({ d: 199901 + i % 26 * 100 }))); assert.match(kinds(s), /^cover (all|stack) .*post$/); assert.ok(s.facts.length && s.facts.length <= 3 && s.five.length <= 14); }
  const bare = tell(many(14, () => ({ img: null }))); assert.equal(bare.five.length, 0); assert.equal(bare.screens[0].cards.length, 0); const mixed = tell(many(14, i => ({ img: i < 3 ? `p${i}` : null, d: 199901 + i * 100 }))); assert.ok(mixed.five.every(c => c.img) && mixed.five.length === 3);
  assert.ok(tell(many(12, () => ({ price: null })))); assert.equal(new Set(tell(many(50)).screens[0].cards.map(c => c.id)).size, 36);
});
test('no prices anywhere', () => { const s = tell(many(300, i => ({ price: 98765.43, d: 199901 + i % 26 * 100, sp: [i % 9 ? 25 : 6] }))); assert.doesNotMatch(all(s), /98|\$|worth|price(?!s on it)/); for (const f of ['year.js', 'yearpost.js']) assert.doesNotMatch(web(f), /usd|worth|currency/i, f); });

test('2027: the days, first and last, full pages', () => {
  const old = many(30), fresh = [...many(5, () => ({ since: day(2027, 10, 17) })), card({ since: day(2027, 1, 2), name: 'First' }), ...many(3, () => ({ since: day(2027, 5, 5) })), card({ since: day(2027, 12, 27), name: 'Last' })], s = tell([...old, ...fresh], 2027), d = of(s, 'days');
  assert.equal(kinds(s), 'cover days ends all post'); assert.equal(d.h, '10 new cards'); assert.equal(d.p, 'You added them on 4 days, 5 of them on Sunday, October 17.'); assert.deepEqual(d.list.map(x => x[1]), [1, 3, 5, 1]); assert.deepEqual(of(s, 'ends').cards.map(c => c.name), ['First', 'Last']); assert.equal(of(s, 'ends').p, '8 others came in between.'); assert.deepEqual(s.facts, [['10', 'new cards'], ['5', 'on the best day'], ['40', 'cards']]);
  assert.equal(kinds(tell(many(30, () => ({ since: day(2027, 3, 3) })), 2027)), 'cover all post', 'all of them marked on one day'); assert.equal(of(tell([...old, ...many(8, i => ({ since: day(2027, 3, 3 + i % 4) }))], 2027), 'days').p, 'You added them on 4 days, never more than 2 at once.'); assert.equal(of(tell([...old, ...many(4, i => ({ since: day(2027, 3, 3 + i) }))], 2027), 'days').p, 'You added them on 4 days.');
  assert.equal(kinds(tell(old, 2027)), 'cover all post', 'nothing new in 2027'); assert.equal(dayOf(day(2027, 10, 17)), 'Sunday, October 17');
  // Within a day the one that was marked first is the first one, whatever its set.
  const two = [card({ since: day(2027, 2, 1), at: 7, name: 'B' }), card({ since: day(2027, 2, 1), at: 3, name: 'A' }), card({ since: day(2027, 6, 1), at: 9 }), card({ since: day(2027, 7, 1), at: 12 })]; assert.equal(of(tell(two, 2027), 'ends').cards[0].name, 'A');
});
test('full pages', () => {
  const nine = k => Array.from({ length: 9 }, (_, i) => ({ id: `${k}${i}`, name: `${k}${i}` })), pages = ['a', 'b', 'c', 'd', 'e', 'f'].map((k, i) => ({ name: 'Jungle', no: i + 1, cards: nine(k) })), since = {}, put = (k, l) => l.forEach((d, i) => { if (d) since[`${k}${i}`] = d; });
  put('a', Array(9).fill(day(2027, 3, 1))); // all on one day
  put('b', [day(2027, 1, 5), ...Array(7).fill(day(2027, 2, 1)), day(2027, 9, 9)]); put('c', [0, 0, 0, 0, 0, 0, 0, 0, day(2027, 3, 13)]); put('d', [day(2026, 12, 30), ...Array(8).fill(day(2026, 12, 31))]); put('e', [...Array(8).fill(day(2027, 1, 5)), day(2028, 1, 5)]); // f was full before
  const get = have => filled({ pages, have, since, year: 2027 }), l = get(() => true); assert.deepEqual(l.map(p => [p.no, p.last, p.day, p.sure]), [[2, 'b8', day(2027, 9, 9), true], [3, 'c8', day(2027, 3, 13), false]]); assert.equal(get(id => id !== 'b4').length, 1, 'a card is missing'); assert.equal(l[1].long, day(2027, 3, 13) - SAVED + 1);
  const page = (no, long, sure, d) => ({ name: 'Jungle', no, cards: nine('x'), day: d, long, last: 'x3', sure }), said = pages => { const s = of(tell(many(12), 2027, { pages }), 'pages'); return [s.h, s.p, s.list.map(p => p.no)]; };
  assert.deepEqual(said([page(1, 9, true, 5)]), ['1 full page', '', [1]]); assert.deepEqual(said([page(1, 300, true, 9), page(2, 200, false, 7), page(3, 100, true, 8), page(4, 50, true, 1)]), ['4 full pages', 'You filled 4 pages. These three took the longest.', [2, 3, 1]]); assert.deepEqual(said([page(1, 300, true, 7), page(2, 200, true, 8), page(3, 100, true, 9), page(4, 50, false, 1)])[1], 'You filled 4 pages. These are three of them.');
});
test('nothing of it loads before someone opens it', () => { const door = web('yeardoor.js'); assert.match(door, /import\('\.\/year\.js'\)/); assert.doesNotMatch(door, /^import .*(year|yearplan|yearpost|data|base)\.js'/m); assert.deepEqual(spread([1, 2, 3, 4, 5], 3), [1, 3, 5]); });
