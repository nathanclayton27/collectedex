import test from 'node:test'; import assert from 'node:assert/strict';
test('the display case goes with the account, the wall only once the database has room, and nothing that\u2019s too long', async () => {
  const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
  const { local, takes } = await import('../web/account.js'), { store } = await import('../web/pages.js'), put = (k, v) => store.set('binder-' + k, JSON.stringify(v)), had = { name: 'Best of mine', cards: ['1-n', '2-h'] };
  put('case', had); put('wall', { 25: '3-n' }); put('cond', 'mp'); assert.deepEqual(local.get().settings, { case: had, cond: 'mp' });
  takes({ roomy: true }); assert.deepEqual(local.get().settings, { case: had, wall: { 25: '3-n' }, cond: 'mp' }); put('case', { name: 'x'.repeat(600), cards: [] }); assert.ok(!('case' in local.get().settings));
  const all = Object.fromEntries(Array.from({ length: 1025 }, (_, i) => [i + 1, '1234567-n'])); put('wall', all); assert.equal(Object.keys(local.get().settings.wall).length, 1025, 'a full wall fits'); assert.ok(JSON.stringify(local.get().settings).length < 24_000);
  local.set({ settings: { case: { name: 'From elsewhere', cards: ['9-n'] }, wall: 'nonsense' } }, ['settings']); assert.equal(JSON.parse(store.get('binder-case')).name, 'From elsewhere'); assert.equal(Object.keys(JSON.parse(store.get('binder-wall'))).length, 1025, 'and nonsense from there changes nothing');
});
test('two devices\u2019 choices for the wall are put together per Pokémon, everything else in the settings stays one thing', async () => {
  const { merge } = await import('../web/sync.js'), at = settings => ({ cards: [], wishes: [], pins: [], settings, own: [], copies: {}, since: {} }), of = (last, mine, theirs) => merge(last && at(last), at(mine), at(theirs)).settings;
  assert.deepEqual(of({ wall: { 25: '1-n' } }, { wall: { 25: '1-n', 1: '2-n' } }, { wall: { 25: '9-h', 7: '3-n' } }), { wall: { 25: '9-h', 1: '2-n', 7: '3-n' } });
  assert.deepEqual(of(null, { wall: { 25: '7-n', 150: '8-n' }, cond: 'any' }, { wall: { 25: '1-n' }, cond: 'nm' }), { wall: { 25: '1-n', 150: '8-n' }, cond: 'nm' }, 'with nothing to compare to, the account wins');
  assert.deepEqual(of({}, { wall: { 1: '2-n' } }, { cond: 'mp' }), { wall: { 1: '2-n' }, cond: 'mp' }, 'only here'); assert.deepEqual(of({ wall: { 1: '2-n' } }, {}, { wall: { 1: '2-n' }, cond: 'mp' }).cond, 'mp');
  assert.deepEqual(of({ case: { name: 'a', cards: ['1-n'] } }, { case: { name: 'b', cards: ['1-n'] } }, { case: { name: 'a', cards: ['1-n', '2-n'] } }), { case: { name: 'b', cards: ['1-n'] } }, 'the display case is one thing');
  assert.deepEqual(of({ swapped: { aaaaaaaa: 9, bbbbbbbb: -9 } }, { swapped: { aaaaaaaa: 9, bbbbbbbb: -9, cccccccc: 10 } }, { swapped: { bbbbbbbb: -9, dddddddd: 10 } }), { swapped: { bbbbbbbb: -9, cccccccc: 10, dddddddd: 10 } }, 'every trade counts by itself, also one that was taken back');
  assert.deepEqual(of({ pending: { a: [1, 2, 'x'], b: [0, 2, 'y'] } }, { pending: { b: [0, 2, 'y'], c: [1, 3, 'z'] } }, { pending: { a: [1, 2, 'x'], b: [0, 2, 'y'], d: [1, 3, 'w'] } }), { pending: { b: [0, 2, 'y'], c: [1, 3, 'z'], d: [1, 3, 'w'] } }, 'and every pending one');
});
