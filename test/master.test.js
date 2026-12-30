// How many cards a master set has, and what a set's page says about it (build/master.js).
import assert from 'node:assert/strict'; import test from 'node:test'; import { editionOf, masterSays, partsOf, tally } from '../build/master.js';
const of = (n, total, variants = ['Normal'], o = {}) => variants.map((variant, vo) => ({ id: `${o.pid ?? n}-${vo}`, pid: o.pid ?? n, grp: `g${o.pid ?? n}`, vo, name: `Card ${n}`, no: `${n}/${total}`, d: 202106, variant, type: 'Common', tags: [], price: 1, ...o }));
const set = (cards, o) => ({ slug: 'x', name: 'X', d: 202106, cards, ...o }), says = s => masterSays(tally(s)), row = (a, b, total, v, o) => Array.from({ length: b - a + 1 }, (_, i) => of(a + i, total, v, o)).flat();
test('every card once and every reverse holo; energies without a number and other versions don’t count, and the page says so', () => {
  const s = set([...row(1, 8, 10, ['Normal', 'Reverse Holo']), ...row(9, 12, 10, ['Holofoil'])]); assert.equal(tally(s).master, 20); assert.equal(says(s), 'The master set has 20 cards: 12 cards and 8 reverse holos. Promos and stamped cards don’t count.');
  const e = set([...s.cards, ...of(90, 0, ['Normal', 'Holofoil'], { no: '', name: 'Basic Grass Energy', tags: ['basic-energy'] })]); assert.equal(tally(e).master, 20); assert.match(says(e), /don’t count, nor do the 1 Basic Energy without a number in this set\.$/);
  const v = set([...row(1, 20, 20, ['Normal', 'Reverse Holo']), ...of(21, 20, ['Holofoil', 'Cosmos Holofoil'], { name: 'Snivy 21' })]); assert.equal(tally(v).master, 41); assert.match(says(v), /don’t count, nor does one other version of Snivy\.$/);
});
test('several kinds of reverse holo are said one by one, and ball patterns together when there are many', () => {
  const s = set([...row(1, 6, 10, ['Normal', 'Reverse Holo', 'Poké Ball pattern', 'Master Ball pattern']), ...row(7, 10, 10, ['Normal', 'Reverse Holo', 'Poké Ball pattern'])]), t = tally(s); assert.equal(t.master, 36); assert.equal(says(s), 'The master set has 36 cards: 10 cards, 10 reverse holos, 10 with the Poké Ball pattern and 6 with the Master Ball pattern. Promos and stamped cards don’t count.');
  const b = set([...row(1, 4, 6, ['Normal', 'Friend Ball pattern']), ...of(5, 6, ['Normal', 'Dusk Ball pattern']), ...of(6, 6, ['Normal', 'Love Ball pattern'])]); assert.match(says(b), /12 cards: 6 cards and 6 with a ball or Team Rocket pattern \(Friend Ball 4, Dusk Ball 1 and Love Ball 1\)/); assert.deepEqual(partsOf(tally(b), true), ['6 with ball patterns']);
  assert.match(says(set([...row(1, 9, 10, ['Normal', 'Reverse Holo']), ...of(10, 10, ['Normal', 'Peelable Ditto'])])), /9 reverse holos and 1 card with a Ditto to peel/);
});
test('no master set is claimed where nobody would say how many cards it has', () => {
  assert.equal(tally(set(row(1, 8, 10, ['Normal', 'Reverse Holo']))).master, null, 'two numbers are still missing'); assert.equal(says(set(row(1, 8, 10, ['Normal', 'Reverse Holo']))), '');
  assert.equal(tally(set(row(1, 10, 10, ['Normal', 'Reverse Holo']), { mixed: true })).master, null); assert.equal(tally(set(row(1, 10, 10, ['Normal', 'Reverse Holo']), { soon: '2027-01-01' })).master, null);
  assert.equal(tally(set([...of(1, 10, ['Normal', 'Reverse Holo']), ...row(2, 10, 10)])).master, null, 'one reverse holo among ten'); assert.equal(tally(set([...row(1, 5, 10, ['Normal', 'Reverse Holo', 'Jumbo']), ...row(6, 10, 10)])).master, null, 'too many versions of another kind');
  assert.equal(tally(set([...row(1, 9, 10, ['Normal', 'Reverse Holo']), ...of(10, 10, ['Normal'], { no: '10a/10' })])).master, 19, 'a letter behind the number');
});
test('sets of the first years, and sets with one version of each card', () => {
  assert.equal(says(set(row(1, 10, 10, ['1st Edition', 'Unlimited']))), 'Every card was printed as 1st Edition and Unlimited: 20 cards for both.');
  const base = set([...row(1, 10, 10, ['1st Edition', 'Shadowless', 'Unlimited']), ...of(11, 10, ['1st Edition (deck exclusive)', 'Unlimited'])]); assert.equal(says(base), 'It was printed as 1st Edition, Shadowless and Unlimited. This binder has 32 versions.'); assert.equal(editionOf({ variant: '1st Edition (deck exclusive)' }), '1st Edition');
  assert.equal(says(set(row(1, 10, 10))), 'Each card has one version, so the whole set is 10 cards.'); assert.equal(says(set(row(1, 10, 10), { mixed: true })), '');
});
