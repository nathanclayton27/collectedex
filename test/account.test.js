import test from 'node:test'; import assert from 'node:assert/strict';
test('the display case goes with the account, the wall only once the database has room, and nothing that\u2019s too long', async () => {
  const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
  const { local, takes } = await import('../web/account.js'), { store } = await import('../web/pages.js'), put = (k, v) => store.set('binder-' + k, JSON.stringify(v)), had = { name: 'Best of mine', cards: ['1-n', '2-h'] };
  put('case', had); put('wall', { 25: '3-n' }); put('cond', 'mp'); assert.deepEqual(local.get().settings, { case: had, cond: 'mp' });
  takes({ roomy: true }); assert.deepEqual(local.get().settings, { case: had, wall: { 25: '3-n' }, cond: 'mp' }); put('case', { name: 'x'.repeat(600), cards: [] }); assert.ok(!('case' in local.get().settings));
  const all = Object.fromEntries(Array.from({ length: 1025 }, (_, i) => [i + 1, '1234567-n'])); put('wall', all); assert.equal(Object.keys(local.get().settings.wall).length, 1025, 'a full wall fits'); assert.ok(JSON.stringify(local.get().settings).length < 24_000);
  local.set({ settings: { case: { name: 'From elsewhere', cards: ['9-n'] }, wall: 'nonsense' } }, ['settings']); assert.equal(JSON.parse(store.get('binder-case')).name, 'From elsewhere'); assert.equal(Object.keys(JSON.parse(store.get('binder-wall'))).length, 1025, 'and nonsense from there changes nothing');
});
