// When a card in front of the camera counts, which of several it is, and when it's still the same one (web/scan/rules.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { cardsOf } from '../web/scan/cards.js';
import { AWAY, BLANK, settle, watcher } from '../web/scan/rules.js';

// 0 Gyarados, 1 its 1st Edition scan, 2 Charizard Base Set, 3 Charizard Base Set 2, 4 Charizard Evolutions, 5 and 6 Fire Energy of two sets, 7 Pikachu
const L = { name: ['Gyarados', 'Gyarados', 'Charizard', 'Charizard', 'Charizard', 'Fire Energy', 'Fire Energy', 'Pikachu'], set: [0, 0, 0, 1, 2, 0, 2, 0], no: ['6', '6', '4', '4', '11', '98', '91', '58'], twins: { 2: [3], 3: [2], 5: [6], 6: [5] } };
const sure = i => ({ state: 'sure', list: [{ i }] }), which = (...l) => ({ state: 'which', list: l.map(i => ({ i })) }), unsure = (...l) => ({ state: 'unsure', list: l.map(i => ({ i })) }), none = { state: 'none', list: [] };
const camera = () => { const w = watcher(cardsOf(L)); let t = 1000; return Object.assign((r, ms = 200, times = 1) => { let out = null; for (let i = 0; i < times; i++) out = w.see(r, t += ms) ?? out; return out; }, { w }); };

test('a card counts when it’s the same answer twice in a row', () => {
  const see = camera(); assert.equal(see(sure(0)), null); assert.deepEqual(see(sure(1)), { add: 1 }, 'two pictures of one card are the same answer');
  const b = camera(); b(sure(0)); assert.equal(b(sure(7)), null); assert.equal(b(none), null); assert.equal(b(sure(7)), null, 'not with nothing in between'); assert.deepEqual(b(sure(7)), { add: 7 });
});
test('the card that lies there isn’t counted again, only when it was away for a moment', () => {
  const see = camera(); see(sure(0), 200, 2); assert.equal(see(sure(0), 200, 30), null); see(none, AWAY / 3, 3); assert.equal(see(sure(0), 200, 3), null, 'out of sight for a moment'); see(none, AWAY, BLANK - 1); assert.equal(see(sure(0), 200, 3), null, 'a slow phone: two looks say too little'); see(none, AWAY / 2, 4); assert.deepEqual(see(sure(0), 200, 2), { add: 0 });
  see(sure(2), 200, 2); assert.equal(see(sure(3), 200, 9), null, 'the same drawing from another set is the camera changing its mind'); assert.deepEqual(see(sure(7), 200, 2), { add: 7 }, 'another card counts at once');
});
test('cards with the same drawing: one of them counts, and the others are offered, once', () => {
  const see = camera(); assert.equal(see(which(2, 3)), null); assert.deepEqual(see(which(3, 2)), { add: 3, of: [3, 2] }, 'without prices the likeliest one'); assert.equal(see(which(2, 3), 200, 9), null); assert.equal(see(sure(2), 200, 9), null, 'the camera doesn’t argue');
  see(none, 500, 4); assert.deepEqual(see(which(2, 3), 200, 2), { add: 2, of: [2, 3] }, 'the next one counts again'); assert.deepEqual(see(sure(7), 200, 2), { add: 7 }, 'and nothing waits for an answer');
});
test('which one is meant: the cheapest, as there’s most of it; of the basic Energies the one that looks most like it', () => {
  const c = cardsOf({ ...L, cents: { 2: 50600, 3: 9000, 4: 10500 } }), l = (...x) => x.map(([i, score]) => ({ i, score })); assert.equal(c.usual(l([2, .9], [3, .8], [4, .85])), 3); assert.equal(c.usual(l([2, .9], [0, .1])), 2, 'one without a price never comes first'); assert.equal(c.usual(l([7, .5], [0, .5])), 7, 'none has one: the likeliest');
  assert.equal(c.usual(l([5, .6], [6, .8])), 6); assert.deepEqual(settle(c, [2, 3, 4], [{ i: 3, score: .2 }]), { add: 3, of: [2, 3, 4] }); const more = cardsOf({ ...L, name: [...L.name, 'Water Energy'], set: [...L.set, 0], no: [...L.no, '99'] }); assert.equal(more.usual(l([5, .6], [8, .9], [6, .7])), 6, 'never one of another type');
});
test('a basic Energy comes with the ones that look like it, even when the camera is certain', () => { const see = camera(); assert.equal(see(sure(5)), null); assert.deepEqual(see(sure(5)), { add: 5, of: [5, 6] }); });
test('answers that go back and forth: cards of different names are only shown', () => { const see = camera(); let out = null; for (const r of [sure(2), which(4, 7), sure(7), which(2, 3), sure(4)]) out = see(r) ?? out; assert.deepEqual(out, { ask: [2, 4, 7, 3], sure: true }); assert.deepEqual(see(sure(4), 200, 2), { add: 4 }, 'it goes on looking, and takes it once it’s certain'); });
test('without an idea it says hold still, then asks with what’s likeliest, and never adds', () => {
  const see = camera(); assert.equal(see(unsure(0, 7), 200, 4), null); assert.deepEqual(see(unsure(0, 7), 300, 3), { hint: 'still' }); assert.deepEqual(see(unsure(0, 7), 300, 6)?.ask, [0, 7]);
  const b = camera(); b(sure(0), 200, 2); assert.equal(b(unsure(0, 7), 300, 40), null, 'not about the card it knows already'); const c = camera(); assert.equal(c(unsure(), 300, 40)?.ask, undefined, 'nothing to ask');
});
test('it comes only when the camera is pressed, and has no small lines', () => {
  const web = new URL('../web/', import.meta.url), read = f => fs.readFileSync(new URL(f, web), 'utf8'); for (const f of fs.readdirSync(web).filter(f => /\.(html|js)$/.test(f) && !['scan.js', 'numbers.js'].includes(f))) assert.doesNotMatch(read(f), /(import\(|from |href=)['"][^'"]*(\/scan\.|\/scan\/|web\/scan)/, f);
  assert.match(read('numbers.js'), /lazy\(\(\) => import\('\.\/scan\.js'\), true\)/); assert.doesNotMatch(read('numbers.js'), /^import [^\n]*scan/m); for (const [, n] of read('scan.css').matchAll(/font(?:-size)?:[^;}]*?(\d+(?:\.\d+)?)px/g)) assert.ok(+n >= 14, `${n}px`);
});
