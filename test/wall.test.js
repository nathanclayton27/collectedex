import fs from 'node:fs';
// The wall: whose card hangs where, in which order, and how it's seen closer up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
const { bent, BLOCK, blockOf, bySet, colorsOf, DIM, filled, grid, held, hung, lookOf, ownIn, picks, sorted, TALL, toneOf, wanted, zoomed } = await import('../web/walldata.js'), { wallOf } = await import('../build/wall.js');
const card = (id, sp, price = 1) => ({ id, sp: [sp].flat(), price }), ids = l => l.map(c => c?.id ?? null);
// The Pokédex binder's rule, as in inDex (app/data.js), which needs a page.
const rule = have => ({ has: c => have.includes(c.id), byDex: (stock, mine) => { const best = new Map(), taken = new Set(stock.map(c => c.id)); for (const c of mine) for (const id of c.sp) best.set(id, [...best.get(id) ?? [], c]); for (const l of best.values()) l.sort((x, y) => (y.sp.length === 1) - (x.sp.length === 1) || y.price - x.price); return stock.map(c => { const own = have.includes(c.id) ? null : best.get(c.sp[0])?.find(x => !taken.has(x.id)); if (own) taken.add(own.id); return own ?? null; }); } });

test('all of them fit, as large as they can be, whatever the window is like', () => {
  for (const [W, H] of [[378, 420], [348, 500], [800, 900], [1400, 640], [2540, 1100], [830, 300]]) for (const n of [1025, 1100, 1]) {
    const g = grid(n, W, H); assert.equal(g.places.length, n); for (const p of g.places) assert.ok(p.x - g.w / 2 > -.01 && p.x + g.w / 2 < W + .01 && p.y - g.w * TALL / 2 > -.01 && p.y + g.w * TALL / 2 < H + .01, `${W}×${H}`);
    assert.equal(new Set(g.places.map(p => `${p.c},${p.r}`)).size, n); if (n > 1) assert.ok(g.w * g.w * TALL * n > W * H * .8, `${W}×${H} is filled`);
  }
});
test('without a choice it’s the Pokédex binder’s card; no card hangs twice', () => {
  const stock = [card('a-n', 1), card('b-n', 2), card('c-n', 3), card('d-n', 4)], mine = [card('x-h', 1, 5), card('y-h', 1, 9), card('b-n', 2), card('pair-h', [3, 4], 50)], r = rule(mine.map(c => c.id));
  assert.deepEqual(ids(hung({ stock, mine, ...r })), ['y-h', 'b-n', 'pair-h', null]); assert.deepEqual(ids(hung({ stock, mine: [], ...rule([]) })), [null, null, null, null]);
  assert.deepEqual(ids(hung({ stock, mine: [], ...rule(['b-n']) })), [null, 'b-n', null, null], 'the first cards are known before the others have come');
});
test('what someone picked hangs there, as long as they have it', () => {
  const stock = [card('a-n', 1), card('b-n', 2), card('c-n', 3), card('d-n', 4)], mine = [card('a-n', 1), card('x-h', 1, 5), card('y-h', 1, 9), card('pair-h', [3, 4], 50), card('c2-r', 3, 2)], r = rule(mine.map(c => c.id)), put = chosen => ids(hung({ stock, mine, chosen, ...r }));
  assert.deepEqual(put({}), ['a-n', null, 'c2-r', 'pair-h']); assert.deepEqual(put({ 1: 'x-h' }), ['x-h', null, 'c2-r', 'pair-h']); assert.deepEqual(put({ 3: 'pair-h' }), ['a-n', null, 'pair-h', null], 'a card with two Pokémon isn’t there for the other one then');
  assert.deepEqual(put({ 1: 'gone-n', 2: 'x-h' }), put({}), 'not one that’s gone, or of another Pokémon'); assert.deepEqual(put({ 3: 'pair-h', 4: 'pair-h' }), ['a-n', null, 'pair-h', null]);
});
test('a first card that was picked for its second Pokémon leaves the first one to another card', () => {
  const stock = [card('ab-n', [1, 2]), card('b-n', 2)], mine = [card('ab-n', [1, 2]), card('a2-r', 1)], r = rule(['ab-n', 'a2-r']);
  assert.deepEqual(ids(hung({ stock, mine, ...r })), ['ab-n', null]); assert.deepEqual(ids(hung({ stock, mine, chosen: { 2: 'ab-n' }, ...r })), ['a2-r', 'ab-n']);
});
test('someone’s cards out of the list of all cards', () => {
  const all = { sets: [['a', '10-n|1|0.5|25;11-h|2||25.6;12-n|3|2|7!'], ['b', '10-n|1|0.5|25;13-r|4|9|']], rest: '14|5|1|6' }, has = id => ['10-n', '11-h', '12-n', '14', '99'].includes(id);
  assert.deepEqual(ownIn(all, has), [{ id: '10-n', from: 'a', price: .5, sp: [25] }, { id: '11-h', from: 'a', price: null, sp: [25, 6] }, { id: '12-n', from: 'a', price: 2, sp: [7] }, { id: '14', from: '', price: 1, sp: [6] }]); assert.deepEqual(ownIn({ sets: [] }, has), []);
});
test('pictures for the whole wall come set by set, the fullest first', () => {
  const l = [['a', 1], ['b', 2], ['b', 3], ['c', 4], ['b', 5], ['c', 6], ['a', 7]].map(([from, n]) => ({ n, card: { from }, easy: n === 7 })), o = bySet(l, t => t.easy).map(t => t.card.from + (t.easy ? '!' : '')); assert.deepEqual([o[0], ...new Set(o.slice(1))], ['a!', 'b', 'a', 'c']); assert.equal(bySet([], () => false).length, 0);
});
test('choices are numbers and card ids, and nothing else', () => {
  assert.deepEqual(picks({ 25: '517045-h', x: '1-n', 7: '<img>', 8: 5, 9: null, 10: '88636' }), { 25: '517045-h', 10: '88636' }); for (const x of [null, 5, 'x', [1], undefined]) assert.deepEqual(picks(x), {});
});
const some = () => [['bulbasaur', 'grass', '7b7'], ['charmander', 'fire', 'd42'], ['squirtle', 'water', '49d'], ['pikachu', 'lightning', 'ec3'], ['snorlax', 'colorless', 'ccc'], ['umbreon', 'darkness', '334']].map(([name, type, c], i) => ({ n: i + 1, name, type, own: i === 3 || i === 5, tone: toneOf('ccc' + 'ddd' + c + c + 'ddd') }));
test('sorted by number, type, color and what someone has: each card once', () => {
  const l = some(), g = grid(l.length, 600, 100), names = by => { const s = sorted(l, g.places, by); assert.equal(new Set(s.map(x => x[0])).size, 6); assert.equal(new Set(s.map(x => x[1])).size, 6); return s; };
  assert.equal(names('number').map(x => x[0].n).join(''), '123456'); assert.equal(names('mine').map(x => x[0].n).join(''), '461235'); assert.deepEqual(names('type').map(x => x[0].type), ['grass', 'fire', 'water', 'lightning', 'darkness', 'colorless']);
  const across = names('color').sort((a, b) => a[1].c - b[1].c || a[1].r - b[1].r).map(x => x[0].name), at = n => across.indexOf(n); assert.ok(at('charmander') < at('pikachu') && at('pikachu') < at('bulbasaur') && at('bulbasaur') < at('squirtle') && at('squirtle') < at('snorlax'), across.join());
});
test('filling it up starts with one’s own and gives exactly as many as asked for', () => {
  const l = Array.from({ length: 1025 }, (_, i) => ({ n: i + 1, own: i % 9 === 0 })), own = l.filter(t => t.own); assert.equal(filled(l, 0).size, own.length); for (const n of [200, 777, 1025]) { const lit = filled(l, n); assert.equal(lit.size, n); assert.ok(own.every(t => lit.has(t))); } const a = filled(l, 300), b = filled(l, 500); assert.ok([...a].every(t => b.has(t)), 'the same ones first');
});
test('closer: the point under the finger stays, and the wall never leaves its place', () => {
  const W = 378, H = 420; let v = { z: 1, x: 0, y: 0 }; v = zoomed(v, 4, 100, 200, W, H, 14); assert.equal(v.z, 4); assert.ok(Math.abs((100 - v.x) / 4 - 100) < .001 && Math.abs((200 - v.y) / 4 - 200) < .001);
  for (const x of [{ z: 3, x: 500, y: 900 }, { z: 3, x: -5000, y: -5000 }, { z: .2, x: 4, y: 4 }, { z: 99, x: 0, y: 0 }]) { const h = held(x, W, H, 14); assert.ok(h.z >= 1 && h.z <= 14 && h.x <= 0 && h.y <= 0 && h.x + W * h.z >= W - .001 && h.y + H * h.z >= H - .001); }
});
test('the lens: largest in the middle, nothing jumps at its edge', () => {
  const m = bent(100, 100, 100, 100, 150, 3), e = bent(249.9, 100, 100, 100, 150, 3); assert.ok(m.s > 3.9 && Math.abs(e.x - 249.9) < .2 && e.s < 1.01 && e.s > .85); assert.equal(bent(260, 100, 100, 100, 150, 3), null); const c = bent(4, 6, 4, 6, 150, 3, 40, 60), f = bent(153.9, 6, 4, 6, 150, 3, 40, 60); assert.ok(c.x === 44 && c.y === 66 && Math.abs(f.x - 153.9) < .3 && Math.abs(f.y - 6) < .3, 'pushed away from a corner, but not at the lens’s own edge'); let last = 99; for (let x = 100; x < 250; x += 5) { const s = bent(x, 100, 100, 100, 150, 3).s; assert.ok(s <= last + 1e-9); last = s; }
});
test('found by name or number, accents and signs not needed', () => {
  const l = [[1, 'Bulbasaur'], [25, 'Pikachu'], [29, 'Nidoran♀'], [83, 'Farfetch’d'], [122, 'Mr. Mime'], [150, 'Mewtwo'], [151, 'Mew'], [669, 'Flabébé'], [785, 'Tapu Koko']].map(([n, name]) => ({ n, name })), f = (t, w) => wanted(l, t, w)?.n ?? null;
  assert.deepEqual(['pika', 'mew', 'mewt', 'flabebe', 'FARFETCHD', 'mr mime', 'koko', '25', '0025', 'No. 151', 'nido', 'x', '', '999', 'zzz'].map(t => f(t)), [25, 151, 150, 669, 83, 122, 785, 25, 25, 151, 29, null, null, null, null]); assert.equal(f('pika', true), null); assert.equal(f('Pikachu', true), 25);
});
test('five colors, and the same in gray', () => {
  assert.deepEqual(colorsOf('fff000f00123abc'), ['#fff', '#000', '#f00', '#123', '#abc']); const [w, h] = BLOCK, d = blockOf('f00fff0f000f888'), g = blockOf('f00fff0f000f888', true), at = (p, x, y) => [...p.slice((y * w + x) * 4, (y * w + x) * 4 + 4)]; assert.deepEqual(at(d, 0, 0), [255, 0, 0, 255]); assert.deepEqual(at(d, 1, 9), [255, 0, 0, 255], 'the frame'); assert.deepEqual(at(d, 3, 5), [0, 255, 0, 255], 'the top of the picture'); assert.deepEqual(at(d, 3, 16), [0, 0, 255, 255], 'and its foot'); for (let i = 0; i < g.length; i += 4) assert.ok(g[i] === g[i + 1] && g[i] === g[i + 2] && g[i] <= 255 * DIM + 1 && g[i + 3] === 255); assert.match(lookOf({ type: 'fire' }), /^[0-9a-f]{15}$/); assert.equal(lookOf({ look: 'x' }), 'x');
});
test('the build’s list: every Pokémon with its first card, its type and its colors', () => {
  const first = [{ id: '10-n', pid: 10, sp: [2], set: 'Jungle', d: 199906, img: 'i', name: 'B', price: 3 }, { id: '9-n', pid: 9, sp: [1], set: 'Base Set', d: 199901, img: 'j', st: 'x' }], pockets = [{ sp: [1], tags: ['fire-type'] }, { sp: [1, 2], tags: ['water-type'] }, { sp: [1], tags: ['fire-type'] }, { tags: [] }], pokemon = [{ id: 2, name: 'B', slug: 'b', gen: 1, cards: 4 }, { id: 1, name: 'A', slug: 'a', gen: 1, cards: 7 }, { id: 3, name: 'New', slug: 'new', gen: 9, cards: 0 }];
  assert.deepEqual(wallOf({ pockets, first, pokemon, looks: { 9: 'aaabbbcccdddeee' } }), [{ n: 1, name: 'A', slug: 'a', gen: 1, type: 'fire', look: 'aaabbbcccdddeee', cards: 7, first: { id: '9-n', pid: 9, set: 'Base Set', d: 199901, img: 'j', st: 'x', sp: [1] } }, { n: 2, name: 'B', slug: 'b', gen: 1, type: 'water', cards: 4, first: { id: '10-n', pid: 10, set: 'Jungle', d: 199906, img: 'i', sp: [2] } }]);
});
test('the previews: packed in the wall’s order, unpacked to the card’s own light and color, and none for a card that has none', async () => {
  const { dotsFile } = await import('../build/wall.js'), { BLOCK, DOTS, dotsOf } = await import('../web/walldata.js'), file = JSON.parse(fs.readFileSync(new URL('../site/wall-dots.json', import.meta.url))); assert.deepEqual(file.size, DOTS);
  const [dw, dh, cw, ch] = DOTS, pack = (l, b, r) => { const n = [0, 15, 15, 0, ...Array(dw * dh).fill(l), ...Array.from({ length: cw * ch }, () => [b, r]).flat()]; if (n.length % 2) n.push(0); return Buffer.from(Array.from({ length: n.length / 2 }, (_, i) => n[i * 2] << 4 | n[i * 2 + 1])).toString('base64'); };
  const bytes = new Uint8Array(dotsFile([{ first: { pid: 7 } }, { first: { pid: 8 } }, { first: { pid: 9 } }], { size: DOTS, dots: { 7: pack(8, 7, 15), 9: pack(15, 8, 8) } })), mid = d => [...d.slice((16 * BLOCK[0] + 12) * 4, (16 * BLOCK[0] + 12) * 4 + 4)];
  const [r, g, b] = mid(dotsOf(bytes, 0)); assert.ok(r > g + 60 && r > b + 60, `red: ${[r, g, b]}`); assert.equal(dotsOf(bytes, 1), null); assert.ok(mid(dotsOf(bytes, 2))[0] > 235); const [x, y, z] = mid(dotsOf(bytes, 0, true)); assert.ok(x === y && y === z && x < r); assert.equal(dotsOf(bytes, 3), null);
  assert.ok(Object.keys(file.dots).length > 1000); assert.ok(Object.values(file.dots).every(v => Buffer.from(v, 'base64').length === bytes.length / 3));
});
