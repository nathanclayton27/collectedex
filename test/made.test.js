// Binders someone puts together themselves: their pockets, how they're kept, and as a link.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { addPage, dropMade, dropPage, empty, fromLink, keepMade, linkOf, listOf, made, madeOne, MOST, movePage, nameless, newId, ownBy, perPage, pour, put, resize, tidy, whole } from '../web/made.js';

const box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => { box.set(k, String(v)); } }; beforeEach(() => box.clear());
const ids = n => Array.from({ length: n }, (_, i) => `${500000 + i * 37 % 9973}-${['n', 'r', 'h', '1h'][i % 4]}`), A = '100-n', B = '200-r', C = '300-h', card = l => l.filter(Boolean);

test('pockets are whole pages, and no card is in there twice', () => {
  assert.deepEqual(whole([A, '', A, B], '2'), [A, '', '', B]); assert.equal(whole([], '3').length, 9); assert.equal(whole(ids(10), '3').length, 18); assert.equal(whole(ids(13), '4x3').length, 24); assert.equal(whole(ids(5000), '3').length, MOST);
  assert.deepEqual([perPage('2'), perPage('3'), perPage('4x3'), perPage('2x3')], [4, 9, 12, 6]);
});
test('what’s kept comes back the same, newest first, and only what was changed changes', () => {
  const one = { id: newId(), name: 'Gifts', size: '2', slots: [A, '', B, ''] }, two = { id: newId(), name: 'Dogs', size: '3', slots: whole([C], '3') }; assert.ok(keepMade(one)); assert.ok(keepMade(two)); assert.deepEqual(made(), [two, one]);
  keepMade({ ...one, name: '  Gifts   for all ' }); assert.equal(madeOne(one.id).name, 'Gifts for all'); assert.deepEqual(made().map(b => b.id), [two.id, one.id]); dropMade(two.id); assert.deepEqual(made().map(b => b.id), [one.id]); assert.equal(madeOne('none'), null);
});
test('broken lists do no harm', () => {
  for (const x of [null, 5, {}, 'x', [null], [{ id: 'a' }], [{ id: '<b>x', slots: [] }], [{ id: 'abcd' }]]) assert.deepEqual(listOf(x), []);
  assert.deepEqual(tidy({ id: 'abcd', slots: [A, 7, '<img>', null, '../x', B], size: '99x9' }), { id: 'abcd', name: nameless, size: '3', slots: [A, '', '', '', '', B, '', '', ''] }); box.set('binder-made', '{oops'); assert.deepEqual(made(), []);
  assert.equal(listOf([{ id: 'abcd', slots: [A] }, { id: 'abcd', slots: [B] }]).length, 1);
});
test('a card that was given its real printing since is still there', () => assert.equal(tidy({ id: 'abcd', slots: ['83757-n'] }).slots[0], '83757-h'));

test('a card goes into a pocket; two trade places', () => {
  assert.deepEqual(put([A, '', B, ''], C, 1), [A, C, B, '']); assert.deepEqual(put([A, '', B, ''], A, 3), ['', '', B, A]); assert.deepEqual(put([A, '', B, ''], A, 2), [B, '', A, '']); assert.deepEqual(put([A, '', B, ''], C, 0), [C, '', B, '']); assert.deepEqual(put([A, B], A, 0), [A, B]); assert.deepEqual(empty([A, B], 1), [A, '']);
});
test('many cards fill what’s empty, from the open page on', () => {
  const l = ids(12); assert.deepEqual(pour([A, '', '', B], [C, A, l[0], C], 0, 4), [A, C, l[0], B]); assert.deepEqual(pour([A, '', '', '', '', '', '', ''], [B], 4, 4).indexOf(B), 4);
  const more = pour(Array(9).fill(''), l, 0, 9); assert.equal(more.length, 18); assert.deepEqual(card(more), l); const wide = pour(Array(12).fill(''), ids(30), 0, 12); assert.equal(wide.length, 36); assert.equal(pour(Array(9).fill(''), ids(3000), 0, 9).length, MOST);
});
test('pages can be added, moved and taken out', () => {
  const s = [A, '', B, '']; assert.deepEqual(addPage(s, 2, 1), [A, '', '', '', B, '']); assert.deepEqual(movePage(s, 2, 1, 0), [B, '', A, '']); assert.equal(movePage(s, 2, 1, 2), s); assert.deepEqual(dropPage(s, 2, 0), [B, '']); assert.deepEqual(dropPage([A, ''], 2, 0), ['', '']); assert.equal(addPage(Array(MOST).fill(''), 9, 0).length, MOST);
});
test('with other pages, no card is lost and what stood on a page of its own still does', () => {
  const s = whole([A, '', B, '', ...ids(4), '', '', C], '2'), up = resize(s, '2', '3'); assert.equal(up.length, 27); assert.deepEqual(up.slice(0, 9), [A, '', B, '', '', '', '', '', '']); assert.equal(up.indexOf(C), 20); assert.deepEqual(card(up), card(s)); assert.deepEqual(resize(up, '3', '2'), s);
  const l = ids(20); for (const [a, b] of [['3', '2'], ['4x3', '3'], ['2', '4x3'], ['3', '1']]) assert.deepEqual(card(resize(whole(l, a), a, b)), l);
});

test('a link opens the same binder, and says nothing else', () => {
  const b = { id: newId(), name: 'Théo’s dogs & cats', size: '4x3', slots: whole([...ids(5), '', '', '', C, A, '', B], '4x3') }, link = linkOf(b), back = fromLink(link.slice(5)); assert.ok(!link.includes(b.id)); assert.deepEqual({ ...back, id: 0 }, { ...b, id: 0, name: back.name });
  assert.equal(fromLink(new URLSearchParams(link).get('plan')).name, 'Théo’s dogs & cats'); const long = linkOf({ ...b, slots: whole(ids(360), '3') }); assert.ok(long.length < 2000, String(long.length)); assert.deepEqual(card(fromLink(long.slice(5)).slots), ids(360));
  const gap = { ...b, size: '3', slots: whole([...Array(200).fill(''), A], '3') }; assert.deepEqual(fromLink(linkOf(gap).slice(5)).slots, gap.slots);
});
test('a broken link opens nothing, and can’t bring anything along', () => {
  for (const x of ['', '~', '!!!', 'AAAA', '____________', 'AP__', 'x'.repeat(5000)]) { const b = fromLink(x); assert.ok(b === null || b.slots.length <= MOST, x.slice(0, 20)); }
  assert.equal(fromLink(`${linkOf({ slots: [A], size: '3', name: '<script>alert(1)</script>' }).slice(5)}`).name.includes('<'), false);
});
test('one’s own lists by their name', () => {
  const l = [['made=a', 'Théo’s dogs & cats', 12], ['made=b', 'Charizards I want', 40], ['made=c', 'Empty one', 0], ['mine=all', 'My collection', 300, 'my cards owned'], ['wish=all', 'My wish list', 7, 'wishlist wanted wants']], got = t => ownBy(t, l).map(x => x.key + (x.first ? '!' : '')).join(' ');
  assert.equal(got('theos dogs'), 'made=a'); assert.equal(got("Théo's dogs & cats"), 'made=a!'); assert.equal(got('charizard'), 'made=b'); assert.equal(got('charizard 4/102'), ''); assert.equal(got('empty'), '', 'nothing in it');
  for (const t of ['my collection', 'collection', 'my cards']) assert.equal(got(t), 'mine=all!', t); for (const t of ['wish list', 'my wish', 'wishlist']) assert.equal(got(t), 'wish=all!', t); assert.equal(got('my'), '', 'too short to mean anything'); assert.equal(got(''), '');
});
