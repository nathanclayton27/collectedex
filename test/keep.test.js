// The note for Safari on My collection, and the day a card was marked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { due, forgets } from '../web/keep.js';

const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
test('only Safari on Apple’s devices deletes what’s saved', () => {
  assert.ok(forgets({ userAgent: PHONE })); assert.ok(forgets({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15' }));
  assert.ok(!forgets({ userAgent: PHONE, standalone: true }), 'on the home screen it’s not part of Safari');
  for (const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/142.0 Mobile/15E148 Safari/604.1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0']) assert.ok(!forgets({ userAgent: ua }), ua);
});
test('closed, the note stays away for a month', () => { assert.ok(due(null, 20815)); assert.ok(!due(20815, 20815)); assert.ok(!due(20815, 20844)); assert.ok(due(20815, 20845)); assert.ok(due(20900, 20815), 'a clock that was wrong doesn’t keep it away'); assert.ok(due('x', 20815)); });

// A browser's storage, for pages.js.
const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
const { daysOf, have, putSince, since } = await import('../web/pages.js'), card = id => ({ id }), today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
test('the day a card is marked is kept', () => {
  kept.set('binder-have', '["1-n","2-n"]'); have.list(); have.mark(card('3-h'), true); assert.deepEqual(since(), { '3-h': today }, 'and none is made up for those from before');
  have.markAll([card('4-n'), card('3-h')], true); assert.deepEqual(since(), { '3-h': today, '4-n': today });
});
test('taking a card off and putting it back doesn’t make it new', () => {
  kept.set('binder-since', '{"3-h":20500}'); have.mark(card('3-h'), false); assert.deepEqual(since(), {}); have.mark(card('3-h'), true); assert.deepEqual(since(), { '3-h': 20500 });
  have.markAll([card('1-n')], false); have.markAll([card('1-n')], true); assert.equal(since()['1-n'], undefined, 'nor one without a day');
});
test('cards from an account or a file have the day that comes with them, or none; imported ones today’s', () => {
  kept.clear(); have.replace(['5-n', '6-n']); assert.deepEqual(since(), {}); putSince({ '5-n': 20600, '9-n': 20600, '6-n': 'x' }); assert.deepEqual(since(), { '5-n': 20600 }); putSince({ '5-n': 20700 }); assert.deepEqual(since(), { '5-n': 20600 }, 'the one here stays');
  putSince({ '5-n': 20700 }, true); assert.deepEqual(since(), { '5-n': 20700 }, 'unless the account says otherwise'); have.replace(['5-n', '6-n', '7-n'], true); assert.deepEqual(since(), { '5-n': 20700, '7-n': today });
  have.replace([]); assert.deepEqual(since(), {}); have.replace(['5-n', '7-n']); assert.deepEqual(since(), { '5-n': 20700, '7-n': today }, 'and undo brings them back');
});
test('what isn’t a day is left out, and a printing that was put right keeps its day', () => { assert.deepEqual(daysOf({ '1-n': 20600.5, '2-n': -1, '<b>': 20600, '83757-n': 20600 }), { '83757-h': 20600 }); assert.deepEqual(daysOf([1]), {}); });
test('the account has the days in a shorter form, and two devices’ days come together', async () => {
  const { byDay, differs, fromDays, merge } = await import('../web/sync.js'), mine = { '1-n': 20600, '2-n': 20600, '3-h': 20601 }; assert.deepEqual(byDay(mine), { 20600: ['1-n', '2-n'], 20601: ['3-h'] }); assert.deepEqual(fromDays(byDay(mine)), mine); assert.deepEqual(daysOf(fromDays({ x: ['1-n'], 20600: 'y' })), {});
  const none = { cards: [], wishes: [], pins: [], settings: {}, own: [], copies: {} }, a = { ...none, since: { '1-n': 20600, '2-n': 20600 } }, b = { ...none, since: { '1-n': 20600, '9-n': 20590 } };
  assert.deepEqual(merge({ ...none, since: { '1-n': 20600 } }, a, b).since, { '2-n': 20600, '1-n': 20600, '9-n': 20590 }); assert.deepEqual(differs(none, { ...none, since: {} }), [], 'an account without that column is no difference'); assert.deepEqual(merge(null, none, none).since, {});
});
test('what the browser has no room for isn’t taken for removed', async () => {
  const { store } = await import('../web/pages.js'), before = globalThis.localStorage; kept.clear(); have.replace(['15-n'], true);
  let full = true; globalThis.localStorage = { getItem: before.getItem, setItem: (k, v) => { if (full && k !== 'binder-have') throw new Error('QuotaExceededError'); kept.set(k, v); } };
  try {
    have.mark(card('16-n'), true); assert.deepEqual(since(), { '15-n': today, '16-n': today }, 'the page goes on with it'); assert.ok(store.held('binder-since')); assert.deepEqual(JSON.parse(kept.get('binder-since')), { '15-n': today });
    assert.equal(store.set('binder-sync', 'x', false), false); assert.equal(store.get('binder-sync'), null, 'unless it’s of no use to the page');
    full = false; have.mark(card('17-n'), true); assert.ok(!store.held('binder-since')); assert.equal(Object.keys(JSON.parse(kept.get('binder-since'))).length, 3, 'and saves it with the next change');
  } finally { globalThis.localStorage = before; }
});
test('without room for the days in the account, they stay here and nothing is said about them', async () => {
  const { differs } = await import('../web/sync.js'), none = { cards: [], wishes: [], pins: [], settings: {}, own: [], copies: {}, since: {} }; assert.deepEqual(differs(none, { ...none, since: { '1-n': 20600 } }), ['since']); assert.deepEqual(differs(none, { ...none, since: { '1-n': 20600 } }, 'since'), []);
});
