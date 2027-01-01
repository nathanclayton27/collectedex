// "The most expensive …": the order, places with ties, what a set counts, cards without a price, the five pages, someone's own, and /compare, which leads there.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { pages } from '../build/build.js';
import { DEAREST, dearestOf, dearestPages, masterCards, outside, ranked, rowsOf, shaded, tint } from '../build/dearest.js';
import { others } from '../build/lists.js';
import { everyCard } from '../build/shelves.js';
import { facts, LISTS, owned, packed, pageOf, placed, unpacked, worth } from '../web/dear.js';
import { ownOf, tallied, versions } from '../web/dearown.js';
import { cardOf, columnOf } from '../web/columns.js';

let n = 0; const card = (o = {}) => { n++; return { id: `${n}-n`, pid: String(n), grp: `g${n}`, sp: [], d: 200301, tags: [], img: `https://assets.tcgdex.net/en/x/x1/${n}`, name: `Card ${n}`, set: 'X', no: `${n}/99`, vo: 0, price: 1, ...o }; };
const row = (name, sum, o = {}) => ({ key: `set=${name}`, name, sum, n: 10, none: 0, one: sum / 2, n1: 5, ...o });
// A small set with a reverse holo to every card, so it has a master set, an Energy without a number and one odd version.
const real = (slug, prices, d = 200301) => { const own = prices.flatMap(([a, b], i) => { const grp = `${slug}${i}`, no = `${i + 1}/${prices.length}`, c = card({ grp, no, price: a, d }); return [c, card({ grp, no, price: b, variant: 'Reverse Holo', vo: 1, d })]; }); return { slug, name: slug[0].toUpperCase() + slug.slice(1), cards: [...own, card({ no: '', name: 'Fire Energy', tags: ['basic-energy'], price: 7, d }), card({ no: `1/${prices.length}`, tags: ['prize'], price: 5000, d })] }; };

test('the most valuable first; the same value to the cent is the same place, then by name', () => {
  const l = placed([row('c', 5), row('b', 10.004), row('a', 10), row('d', 1)]); assert.deepEqual(l.map(r => [r.name, r.place, r.share]), [['a', 1, 1], ['b', 1, 1], ['c', 3, .5], ['d', 4, .1]]); assert.deepEqual(placed([]), []);
  const one = placed([row('a', 100, { one: 1 }), row('b', 50, { one: 40, n1: 7 })], true); assert.deepEqual(one.map(r => [r.name, r.place, r.value, r.cards]), [['b', 1, 40, 7], ['a', 2, 1, 5]]);
});
test('a row’s numbers go into the page and come back', () => { const r = { sum: 39194.114, n: 220, none: 3, one: 10.5, n1: 110, y: 2002 }; assert.deepEqual(unpacked(packed(r)), { sum: 39194.11, n: 220, none: 3, one: 10.5, n1: 110, y: '2002' }); });
test('what a row says: cards, year, and how many have no price where it’s more than a few', () => {
  assert.equal(facts({ n: 332, n1: 182, none: 33, y: '2003' }), '332 cards, 2003, 33\u00a0without a price'); assert.equal(facts({ n: 332, n1: 182, none: 33, y: '2003' }, true), '182 cards, 2003'); assert.equal(facts({ n: 100, n1: 9, none: 2 }), '100 cards'); assert.equal(facts({ n: 1, n1: 1, none: 0 }), '1 card'); assert.equal(facts({ n: 1200, n1: 1, none: 30 }), '1,200 cards, 30\u00a0without a price');
  assert.deepEqual([worth(39193.6), worth(100), worth(99.5), worth(.4)], ['$39,194', '$100', '$99.50', '$0.40']);
  const r = { n: 220, n1: 110 }; assert.equal(owned(r, 46, 35729.2), '46 of 220, $35,729 to go'); assert.equal(owned(r, 46, 35729.2, false, true), '46 of 220'); assert.equal(owned(r, 0, 9), '0 of 220'); assert.equal(owned(r, 220, 0), 'You have them all'); assert.equal(owned(r, 110, 0, true), 'You have them all');
});
test('a set is its master set: no Energies without a number, no prize cards; others are every version', () => {
  const s = real('ruby', [[10, 20], [30, null], [1, 2], [1, 1], [1, 1]]), rows = rowsOf({ sets: [s, { slug: 'mix', name: 'Mix', mixed: true, cards: s.cards }, { slug: 'free', name: 'Free', cards: [card({ price: null })] }], artists: [{ slug: 'z', name: 'Z', cards: s.cards }], pokemon: [{ id: 4, slug: 'charmander', name: 'Charmander' }, { id: 5, slug: 'gone', name: 'Gone' }], pockets: [card({ sp: [4], price: 3 }), card({ sp: [4], price: 9, tags: ['prize'] })] });
  assert.equal(masterCards(s).length, 10); assert.deepEqual(rows.set.map(r => [r.key, r.sum, r.n, r.none, r.one, r.n1, r.y]), [['set=ruby', 67, 10, 1, 50, 6, 2003]], 'nothing for a set made of others or without any price');
  assert.deepEqual(rows.artist.map(r => [r.key, r.sum, r.n]), [['artist=z', 74, 11]]); assert.deepEqual(rows.p.map(r => [r.key, r.sum, r.i]), [['p=charmander', 3, 4]]); const every = everyCard([s], s.cards); assert.deepEqual(outside({ sets: [s], pockets: s.cards, every }), { not: { ruby: s.cards[10].id }, order: {} }); const turned = { ...s, cards: [s.cards[1], s.cards[0], ...s.cards.slice(2)] }; assert.deepEqual(outside({ sets: [], pockets: s.cards, every: everyCard([turned], s.cards) }).order, { 0: '10' });
  const old = { slug: 'old', name: 'Old', cards: [1, 2].flatMap(i => ['1st Edition', 'Unlimited'].map((variant, vo) => card({ grp: `o${i}`, no: `${i}/2`, variant, vo, d: 199901 }))) }; assert.equal(masterCards(old).length, 4, 'every printing where there are no reverse holos');
});
test('each binder’s place for the rest of the site, by value and with one of each', () => {
  const sets = [real('aa', [[1, 90], [1, 1], [1, 1], [1, 1], [1, 1]]), real('bb', [[50, 2], [1, 1], [1, 1], [1, 1], [1, 1]])], index = { set: [{ slug: 'aa' }, { slug: 'bb' }, { slug: 'mix' }], p: [], t: [], artist: [], kind: [] }, of = ranked(rowsOf({ sets }), index);
  assert.deepEqual(index.set, [{ slug: 'aa', rank: [1, 2] }, { slug: 'bb', rank: [2, 1] }, { slug: 'mix' }]); assert.deepEqual(of, { set: 2, p: 0, t: 0, artist: 0, kind: 0 });
});
test('the pictures: the dearest cards, each once, and not one another binder has already', () => {
  const a = card({ price: 9 }), b = card({ price: 8 }), c = card({ price: 99, odd: 'high' }), taken = new Set(); assert.deepEqual(dearestOf([b, a, { ...a, id: 'x', price: 8.5 }, c, card({ img: null, price: 50 })], 5, taken), [a, b]); assert.deepEqual(dearestOf([a, b], 1, taken), [b]); assert.deepEqual(dearestOf([a], 1, taken), [a], 'better the same one twice than none'); assert.deepEqual(dearestOf([], 5), []);
});
test('white letters can be read on the bar’s colors', () => {
  const light = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); for (const t of ['ffffff', 'ffe111', '000fff', '8bc4de']) for (const c of tint(t)) assert.ok(1.05 / (light(c) + .05) >= 4.5, `${t}: ${c}`); assert.equal(shaded('000', .1), '#000000'); assert.equal(tint(undefined).length, 2);
});
const sets = [real('ruby', [[10, 20], [30, null], [1, 2], [1, 1], [1, 1]]), real('jade', [[100, 200], [1, 1], [1, 1], [1, 1], [1, 1]], 200405), real('opal', [[5, 5], [1, 1], [1, 1], [1, 1], [1, 1]]), real('onyx', [[5, 5], [1, 1], [1, 1], [1, 1], [1, 1]])];
test('five pages, each with its whole list as links, title, description, address and day', () => {
  const made = dearestPages({ sets, pokemon: [{ id: 4, slug: 'charmander', name: 'Charmander' }], pockets: [card({ sp: [4], price: 3 })], asOf: '2026-12-30T20:00:00Z' }), all = pages({ overviews: made.pages }), html = all['most-expensive-master-sets.html'];
  assert.deepEqual([...html.matchAll(/<li data-k="(\w+)".*?href="([^"]+)".*?class="no">(\d+)<.*?<b>([^<]+)<\/b><small>([^<]+)<\/small>.*?<em>([^<]+)<\/em>/g)].map(m => m.slice(1)), [['jade', 'set/jade', '1', 'Jade', '10 cards, 2004', '$308'], ['ruby', 'set/ruby', '2', 'Ruby', '10 cards, 2003, 1\u00a0without a price', '$67.00'], ['onyx', 'set/onyx', '3', 'Onyx', '10 cards, 2003', '$18.00'], ['opal', 'set/opal', '3', 'Opal', '10 cards, 2003', '$18.00']]);
  assert.match(html, /<h1 data-one="The most expensive Pokémon sets">The most expensive Pokémon master sets<\/h1>/); assert.match(html, /Market prices from TCGplayer, December 30, 2026\./); assert.match(html, /name="description" content="The most expensive Pokémon master set is Jade at \$308, before Ruby at \$67\.00 and Onyx at \$18\.00\. All 4 in order, with today’s prices\."/);
  for (const [i, f] of DEAREST.entries()) { const h = all[f], title = h.match(/<title>([^<]+)/)[1]; assert.equal(title, `${LISTS[i].title} · CollecteDex`); assert.ok(title.length <= 75, title); assert.match(h, new RegExp(`rel="canonical" href="https://[^/]+/${f.replace('.html', '')}"`)); assert.doesNotMatch(h, /\{\{|undefined|NaN/); assert.match(h, new RegExp(`og:title" content="${LISTS[i].title}"`)); assert.equal(h.split('aria-current="page"').length - 1, 2, 'its tab, and Binders in the bar'); for (const l of LISTS) assert.ok(h.includes(`<a href="${l.page}"`), l.page); assert.ok(all['404.html'].includes('most-expensive-(?:') && new RegExp(all['404.html'].match(/most-expensive-\(\?:[^)]*\)/)[0]).test(f)); }
  for (const f of DEAREST) assert.doesNotMatch(pages()[f], /\{\{|undefined/, 'without lists'); assert.deepEqual(made.places.get('set=opal'), [3, 4]);
});
test('ways: from the other pages with lists, and a page for every sort', () => { assert.match(others('most-cards'), /<a href="most-expensive-master-sets">Most expensive<\/a>/); assert.doesNotMatch(others(LISTS[0].page), /most-expensive/); assert.deepEqual(['set', 'p', 't', 'artist', 'kind', 'c'].map(pageOf), [...LISTS.map(l => l.page), 'most-expensive-master-sets?of=c']); });

test('/compare goes on to the page of its sort, with everything its address said', () => {
  const code = [...pages()['compare.html'].matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('most-expensive')), go = (search, hash = '') => { let to; vm.runInNewContext(code, { location: { search, hash, replace: u => { to = u; } } }); return to; };
  assert.equal(go(''), 'most-expensive-master-sets?of=all'); assert.equal(go('?one'), 'most-expensive-master-sets?of=all&one'); assert.equal(go('?of=set'), 'most-expensive-master-sets?of=set'); assert.equal(go('?of=p&one'), 'most-expensive-pokemon?of=p&one'); assert.equal(go('?of=t'), 'most-expensive-trainer-cards?of=t'); assert.equal(go('?of=artist'), 'most-expensive-artists?of=artist'); assert.equal(go('?of=kind'), 'most-expensive-kinds-of-card?of=kind'); assert.equal(go('?of=c'), 'most-expensive-master-sets?of=c'); assert.equal(go('?of=mine'), 'most-expensive-master-sets?of=mine');
  assert.equal(go('?pick=p=charizard,set=jungle&one', '#x'), 'most-expensive-master-sets?pick=p=charizard,set=jungle&one#x'); assert.equal(go('?of=p&pick=p=mew'), 'most-expensive-master-sets?of=p&pick=p=mew'); assert.equal(go('?from=reddit-1'), 'most-expensive-master-sets?of=all&from=reddit-1');
  for (const to of [go(''), go('?of=p')]) assert.ok(DEAREST.includes(`${to.split('?')[0]}.html`)); assert.match(pages()['compare.html'], /rel="canonical" href="https:\/\/[^/]+\/most-expensive-master-sets"/);
});

test('someone’s own: how many, what the rest costs, one of each, and nothing where two files don’t fit', async () => {
  const all = { sets: [['ruby', '1-n|0|10|4;1-r|0|20|4;2-n|1|30|;3-n|2|7|;4-n|1|900|!']], rest: '5-n|3||4' }, files = { 'data/all.json': all, 'data/outside.json': { not: { ruby: '3-n' }, order: {} } }, get = async f => files[f];
  const rows = [{ key: 'set=ruby', n: 3, n1: 3 }]; assert.deepEqual([...await ownOf({ what: 'set', rows, ids: ['1-r', '4-n'], get })], [['set=ruby', { all: [1, 40], one: [1, 37] }]], 'the Energy counts only with one of each, the prize card never'); assert.deepEqual([...await ownOf({ what: 'set', rows, ids: ['1'], get })], [['set=ruby', { all: [2, 30], one: [1, 37] }]], 'a card saved without its version is all of them');
  assert.deepEqual([...await ownOf({ what: 'set', rows: [{ ...rows[0], n: 4 }], ids: ['1-n'], get })], [], 'rather no number than a wrong one'); assert.deepEqual([...await ownOf({ what: 'p', rows: [{ key: 'p=x', i: 4, n: 3, n1: 2 }], ids: ['5-n'], get })], [['p=x', { all: [1, 30], one: [1, 10] }]], 'no price adds nothing');
  assert.deepEqual((await ownOf({ what: 'set', rows, ids: ['9'], get: async f => f === 'data/outside.json' ? { not: { ruby: '3-n' }, order: { 0: '10' } } : files[f] })).get('set=ruby').one, [0, 57], 'the first version isn’t always the one that stands first');
  assert.deepEqual(tallied([{ card: 1, price: 5, prize: true, own: true }]).all, [1, 1, 0], 'only prize cards: then they count'); assert.deepEqual([false, true].map(e => tallied([{ card: 1, price: 5, prize: true, own: true }, { card: 2, price: 3 }], e).all), [[0, 1, 3], [1, 2, 3]], 'and where the binder is about them'); assert.equal(versions(all, []).by.size, 6);
});
test('side by side: a set says its master set, the others every version', () => {
  const r = { key: 'set=jungle', name: 'Jungle', cards: 64, versions: 180, one: 500, all: 3000, bands: [10, 80, 50, 10, 0], top: 'Snorlax - 11/64, 1st Edition Holo (Jungle)', topPrice: 400 }; const a = columnOf(r, ['x/y/1,1,2,3,4,5,6', '#111111', '#222222', 100, 2000, 20, 'Snorlax', 300]); assert.deepEqual(a.lines.map(l => [l[0], l[1]]), [['Master set', 2000], ['One of each card', 500], ['Cards', 100], ['Average card', 25]]); assert.deepEqual([a.card, a.price, a.from], ['Snorlax', 300, '']);
  const b = columnOf({ ...r, key: 'p=snorlax' }); assert.deepEqual(b.lines.map(l => [l[0], l[1]]), [['Every version', 3000], ['One of each card', 500], ['Cards, every version', 180], ['Average card', 20]]); assert.deepEqual([b.from, b.price], ['Jungle', 400]);
  assert.deepEqual(cardOf('Charizard Star δ (Dragon Frontiers)'), ['Charizard ★ δ', 'Dragon Frontiers']); assert.deepEqual(cardOf('Pikachu 58 (Base Set)'), ['Pikachu', 'Base Set']); assert.deepEqual(cardOf('Mewtwo'), ['Mewtwo', '']);
});
test('prize cards count where the binder shows them: in Tournament cards, not in other kinds', () => {
  const cards = [card({ price: 3 }), card({ price: 500, tags: ['prize'] })], rows = rowsOf({ kinds: [{ slug: 'championship', name: 'Tournament cards', cards }, { slug: 'gold', name: 'Gold cards', cards }] });
  assert.deepEqual(rows.kind.map(r => [r.key, r.sum, r.n]), [['kind=championship', 503, 2], ['kind=gold', 3, 1]]);
});
