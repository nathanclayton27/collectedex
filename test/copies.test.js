// Copies of a card, the spares among them, and what two people could swap.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
const box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => { box.set(k, String(v)); } };
const { have } = await import('../web/pages.js'), { addCopies, besides, copies, copiesOf, fit, forget, fromTrade, MANY, putCopies, remember, setCopies, spares, tidy, tradeLink, worthOf } = await import('../web/copies.js'); beforeEach(() => { box.clear(); have.replace([]); putCopies({}); });
const A = '100-n', B = '200-r', C = '300-h', D = '400', c = id => ({ id, pid: id.split('-')[0] });

test('one copy is nothing special, more are spares', () => {
  have.replace([A, B]); assert.equal(copiesOf(c(A)), 1); assert.equal(copiesOf(c(C)), 0); setCopies(A, 3); assert.equal(copiesOf(c(A)), 3); assert.deepEqual(spares(), [[A, 2]]); setCopies(A, 1); assert.deepEqual(copies(), {}); assert.equal(box.get('binder-copies'), '{}'); setCopies(A, 5000); assert.equal(copiesOf(c(A)), MANY);
  setCopies(A, 0); addCopies([A, B]); assert.deepEqual(copies(), { [A]: 2, [B]: 2 }); addCopies([A], 2); assert.equal(copiesOf(c(A)), 4);
});
test('a card that’s no longer there has no spares, and starts again from one', () => { have.replace([A, B]); setCopies(A, 4); have.replace([B]); assert.deepEqual(spares(), []); forget([A]); have.replace([A, B]); assert.equal(copiesOf(c(A)), 1); remember([A, B]); assert.equal(copiesOf(c(A)), 4, 'a slip is undone'); remember([A]); assert.equal(copiesOf(c(A)), 4); });
test('only cards and whole numbers are kept', () => { assert.deepEqual(tidy({ [A]: 2, [B]: 1, [C]: 2.5, x: 4, '<b>': 3, [D]: '7', '83757-n': 3 }), { [A]: 2, '83757-h': 3 }); for (const x of [null, [], 5, 'x', [[A, 2]]]) assert.deepEqual(tidy(x), {}); box.set('binder-copies', '{oops'); assert.deepEqual(copies(), {}); });

test('no link ends in ~, which some programs leave out of a link', () => {
  for (const name of ['', 'Sam']) for (const n of [1, 3]) { const link = tradeLink({ spares: [[A, n]], wishes: [B], name }); assert.match(link, /[^~]$/); assert.deepEqual(fromTrade(link.slice(6)), { spares: [[A, n]], wishes: [B], name }); }
  assert.equal(fromTrade(tradeLink({ spares: [[A, 1]], wishes: [B], name: '' }).slice(6).split('~').slice(0, 2).join('~')).cut, true);
});
test('a link has the spares, how many, the wishes and the name', () => {
  const me = { spares: [[C, 1], [A, 3], [B, 12]], wishes: ['500-1h', '450-n'], name: 'Zoë & Sam' }, link = tradeLink(me), back = fromTrade(new URLSearchParams(link).get('trade')); assert.deepEqual(back, { spares: [[A, 3], [B, 12], [C, 1]], wishes: ['450-n', '500-1h'], name: 'Zoë & Sam' });
  assert.deepEqual(fromTrade(tradeLink({ spares: [], wishes: [A], name: '' }).slice(6)), { spares: [], wishes: [A], name: '' }); const many = Array.from({ length: 400 }, (_, i) => [`${500000 + i * 31}-n`, 1 + i % 3]); assert.deepEqual(fromTrade(tradeLink({ spares: many, wishes: [], name: '' }).slice(6)).spares, many);
});
test('conditions are in the link where they were said, and links from before have none', () => {
  const link = tradeLink({ spares: [[C, 1], [A, 3], [B, 1]], wishes: [D], name: 'Sam', wear: { [A]: 'LP', [C]: 'DM', '9-n': 'HP' } }).slice(6), back = fromTrade(link); assert.deepEqual(back, { spares: [[A, 3], [B, 1], [C, 1]], wishes: [D], name: 'Sam', wear: { [A]: 'LP', [C]: 'DM' } }); assert.match(link, /~0\.3~0L2D$/); assert.match(tradeLink({ spares: [[A, 1]], wishes: [], name: '', wear: { [A]: 'NM' } }), /~~0~0N$/);
  assert.equal(fromTrade(link.split('~').slice(0, 4).join('~')).wear, undefined); assert.equal(fromTrade(link.replace(/~[^~]*$/, '~zzL!!<b>0Q')).wear, undefined);
  // As they were made before: these are out in the world.
  assert.deepEqual(fromTrade('oQbBDJEN~gBk~Zo%C3%AB~0.3_2.b'.replace('%C3%AB', 'ë')), fromTrade('oQbBDJEN~gBk~Zoë~0.3_2.b')); assert.deepEqual(fromTrade('oQagBqAG~gBk~~0').spares, [[A, 1], ['200-n', 1], ['300-n', 1]]);
});
test('a broken link opens nothing and brings nothing along', () => { for (const x of ['', '~~', '!!~??', '~~Sam']) assert.equal(fromTrade(x), null, x); assert.ok(!/[<>]/.test(fromTrade(`${tradeLink({ spares: [[A, 1]], wishes: [], name: '' }).slice(6)}<script>`)?.name ?? '')); });
test('what fits both ways, and what’s left of the other list', () => {
  const f = fit({ spares: [[A, 2], [B, 1]], wishes: [C], owned: [A, B, '700-n'] }, { spares: [[C, 1], [B, 2], ['800-n', 1]], wishes: [A, '700-n', '900-n'] }); assert.deepEqual(f, { give: [[A, 2]], take: [[C, 1]], only: ['700-n'], new: [['800-n', 1]] });
});
test('totals count one of each card; what the spares come to is said next to them', () => {
  have.replace([A, B, C]); putCopies({ [A]: 4, [B]: 3 }); const price = { [A]: 21.2, [C]: 5 }, w = worthOf(spares(), id => price[id]), money = n => `$${n.toFixed(2)}`;
  assert.equal(w.n, 5); assert.equal(w.value.toFixed(2), '63.60', 'one without a price counts, for nothing'); assert.equal(besides(w, money), 'plus $63.60 for 5 spares');
  assert.equal(besides({ n: 1, value: 2 }, money), 'plus $2.00 for 1 spare'); assert.equal(besides({ n: 1468, value: 0 }, money), 'plus 1,468 spares'); assert.equal(besides(worthOf([], () => 1), money), '');
});
