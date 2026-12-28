// The display case: what's kept, and what its link holds.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
const box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => { box.set(k, String(v)); } };
const { fromLink, keep, kept, linkOf, MOST, moved, NAME, sift, tame, tidy } = await import('../web/caselink.js'), { ordered } = await import('../web/share.js'); beforeEach(() => box.clear());
const IDS = ['517045-h', '42382-h', '86903-1h', '88636', '246723-r', '42387-n', '45122-uh'], hash = c => '#' + linkOf(c);

test('what someone put in comes back as it was, in their order', () => {
  assert.deepEqual(kept(), { name: '', cards: [] }); assert.equal(keep({ name: 'My first seven', cards: IDS }), true); assert.deepEqual(kept(), { name: 'My first seven', cards: IDS }); assert.deepEqual(JSON.parse(box.get('binder-case')), { name: 'My first seven', cards: IDS });
  for (const x of ['{oops', 'null', '[]', '5', '{"cards":"x"}', '{"cards":[1,null,{}]}']) { box.set('binder-case', x); assert.deepEqual(kept(), { name: '', cards: [] }, x); }
});
test('at most seven, no card twice, only real ids, and old ones become today’s', () => {
  assert.equal(MOST, 7); assert.equal(tidy({ cards: [...IDS, '1-n', '2-n'] }).cards.length, 7); assert.deepEqual(tidy({ cards: ['1-n', '1-n', '<img>', '2-n', '3-toolong', '', '83757-n'] }).cards, ['1-n', '2-n', '83757-h']);
});
test('a link has the cards in their order and the name', () => {
  for (const n of [1, 2, 5, 7]) for (const name of ['', 'Best of 2026', 'Zoë’s “best”, & more (100)!', 'カード', 'A.', 'ends with )']) { const c = { name, cards: IDS.slice(0, n) }, l = hash(c); assert.deepEqual(fromLink(l), c, l); assert.match(l, /^#case=[\w-]+(~[\w%-]+)?$/, 'nothing a chat app would leave out'); assert.deepEqual(fromLink(l + '.'), c); assert.deepEqual(fromLink(l + ')'), c); assert.deepEqual(fromLink(l.replace('~', '%7E')), c); }
  assert.ok(hash({ name: '', cards: IDS }).length < 60, 'and it’s short');
});
test('a link that lost its end says so, wherever it was cut', () => {
  const c = { name: 'Sieben für Zoë', cards: IDS }, l = hash(c), to = l.indexOf('~'); let some = 0;
  for (let i = 0; i < l.length; i++) { const r = fromLink(l.slice(0, i)); if (i < to - 1) { assert.ok(r === null || r.cut, l.slice(0, i)); if (r) { some++; assert.ok(r.cards.length < 7); assert.deepEqual(r.cards, IDS.slice(0, r.cards.length), 'what’s there is right'); } } else if (i >= to) { assert.deepEqual(r.cards, IDS); assert.ok(!r.cut); assert.ok(c.name.startsWith(r.name.slice(0, -1)), r.name); } }
  assert.ok(some > 4);
});
test('a link from anybody brings nothing along but cards and plain text', () => {
  for (const x of ['', '#', '#case=', '#case=7', '#case=~name', '#case=x~y', '#cards=abc', '#case=9!!!', '#case=3~']) assert.equal(fromLink(x), null, x);
  const l = hash({ name: '', cards: IDS.slice(0, 2) }); for (const [bad, good] of [['<img src=x onerror=alert(1)>', 'img srcx onerroralert(1)'], ['a\u202Eb\u200Bc', 'abc'], ['a\n\n  b\tc', 'a b c'], ['Z' + '\u0310'.repeat(40) + 'algo', 'Z\u0310algo'], ['x'.repeat(500), 'x'.repeat(NAME)], ['https://evil.example/', 'https:evil.example']]) { const r = fromLink(`${l}~${encodeURIComponent(bad)}`); assert.equal(r.name, good); assert.equal(r.cards.length, 2); }
  assert.equal(fromLink(`${l}~%E0%A4%A`).name, ''); assert.equal([...tame('🔥'.repeat(3) + 'Fire')].join(''), 'Fire');
  const many = ordered(Array.from({ length: 30 }, (_, i) => `${100 + i * 7}-n`)); assert.equal(fromLink(`#case=9${many}`).cards.length, 7); assert.equal(fromLink(`#case=7${ordered(['5-n', '6-n', '5-n'])}`).cards.length, 2);
});
test('a card goes to another place, the others move up', () => { const l = ['a', 'b', 'c', 'd']; assert.deepEqual(moved(l, 0, 2), ['b', 'c', 'a', 'd']); assert.deepEqual(moved(l, 3, 0), ['d', 'a', 'b', 'c']); assert.deepEqual(moved(l, 1, 9), ['a', 'c', 'd', 'b']); assert.deepEqual(moved(l, 1, -4), ['b', 'a', 'c', 'd']); assert.deepEqual(moved(l, 7, 0), l); assert.deepEqual(l, ['a', 'b', 'c', 'd']); });
test('one’s own cards by what’s typed', () => {
  const l = [{ name: 'Charizard', set: 'Base Set', no: '4/102', variant: 'Shadowless', year: 1999 }, { name: 'Flabébé', set: 'XY', no: '83/146', year: 2014 }, { name: 'Farfetch’d', set: 'Base Set', no: '27/102', year: 1999 }], f = t => sift(l, t).map(c => c.name); assert.equal(f('').length, 3); assert.deepEqual(f('char'), ['Charizard']); assert.deepEqual(f('base 1999'), ['Charizard', 'Farfetch’d']); assert.deepEqual(f('flabebe'), ['Flabébé']); assert.deepEqual(f('farfetchd'), ['Farfetch’d']); assert.deepEqual(f('shadow 4'), ['Charizard']); assert.deepEqual(f('zard'), []);
});
