import assert from 'node:assert/strict';
import test from 'node:test';
import { everyCard } from '../build/shelves.js';
import { decode, encode } from '../web/share.js';
import { rel, shops } from '../web/shops.js';
import { collect } from '../web/tally.js';

test('a shared collection comes back as it was, in order of product', () => {
  const ids = ['42387-n', '42387-r', '42387-1h', '88625-uh', '610001', '9-h', '88625-1', '88625-u'];
  assert.deepEqual(decode(encode(ids)).sort(), [...ids].sort());
  assert.deepEqual(encode(['5-n', '5-n']), encode(['5-n']));
  assert.match(encode(ids), /^[\w-]+$/);
});
test('a broken link gives no cards instead of an error', () => {
  for (const bad of ['', '%%%', 'ä', '____________________', 'gICAgICAgICAgICAgICAgIA']) assert.ok(Array.isArray(decode(bad)));
  assert.deepEqual(encode(['hello', '12-zz']), '');
});

const sets = [{ slug: 'one', name: 'One', era: 'a' }, { slug: 'mix', name: 'Mix', era: 'a', mixed: true }], eras = [{ slug: 'a', name: 'First' }];
const pocket = (id, grp, price, sp = [], o = {}) => ({ id, grp, price, sp, tags: [], ...o });
const lists = [
  { slug: 'mix', mixed: true, cards: [pocket('1-n', 'x', 5, [6]), pocket('9-n', 'm', 2)] },
  { slug: 'one', cards: [pocket('1-n', 'x', 5, [6]), pocket('1-r', 'x', 3, [6]), pocket('2-n', 'y', 10, [6, 25]), pocket('3-n', 'z', null, [25]), pocket('4-n', 'p', 900, [6], { tags: ['prize'] })] },
];
const all = { asOf: '2026-12-26', ...everyCard(lists, [...lists[0].cards, ...lists[1].cards, pocket('77-n', 'q', 1)]) };
const run = (ids, prizes) => collect({ all, sets, eras, pokemon: [{ id: 6, slug: 'charizard', name: 'Charizard' }, { id: 25, slug: 'pikachu', name: 'Pikachu' }], ids, prizes });

test('every pocket is in the list of all cards once, in its real set if it has one', () => {
  assert.deepEqual(all.sets.map(([s, t]) => [s, t.split(';').length]), [['mix', 1], ['one', 5]]); assert.equal(all.rest, '77-n|5|1|');
});
test('a collection: what it is worth, and how far each binder is', () => {
  const r = run(['1-r', '3-n', '77-n']);
  assert.deepEqual([r.versions, r.cards, r.value, r.unpriced], [3, 3, 4, 1]);
  assert.deepEqual(r.sets, [{ key: 'set=one', name: 'One', own: 2, all: 4, have: 2, cards: 3, missing: 10 }]); // the prize card doesn't count
  assert.deepEqual(r.pokemon.map(p => [p.key, p.have, p.cards, p.missing]), [['p=charizard', 1, 2, 10], ['p=pikachu', 1, 2, 10]]);
  assert.equal(r.best[0].id, '1-r'); assert.deepEqual(r.in, ['one']);
});
test('some cards of a binder to show: the dearest that are missing, or once none is, the dearest there are', () => {
  const r = run(['1-r', '3-n', '77-n']); assert.deepEqual(r.few('set=one'), { missing: true, ids: ['2-n'] }); assert.deepEqual(r.few('p=charizard'), { missing: true, ids: ['2-n'] }); assert.deepEqual(r.few('set=nothing'), { missing: false, ids: [] });
  const all = run(['1-r', '2-n', '3-n']); assert.deepEqual(all.few('set=one'), { missing: false, ids: ['2-n', '1-r', '3-n'] }); assert.equal(all.few('set=one', 1).ids.length, 1);
  const none = run(['1-n']); assert.deepEqual(none.few('set=one').ids, ['2-n', '3-n']); assert.equal(none.few(none.dex[0].key).missing, true);
});
test('prize cards count when wanted, or when someone has them', () => {
  assert.equal(run(['1-r'], true).sets[0].cards, 4);
  const r = run(['4-n']); assert.deepEqual([r.value, r.sets[0].have, r.sets[0].cards], [900, 1, 4]);
});
test('a card saved without its printing counts', () => { assert.equal(run(['1']).versions, 2); });

const c = { id: '88625-r', name: 'Rayquaza', no: '22/107', set: 'Deoxys', price: 80, low: 12, url: 'https://www.tcgplayer.com/product/88625', facts: { cm: { id: 275 } } };
test('shop links look for the wanted condition and printing', () => {
  const [tcg, cm, ebay] = shops(c, { cond: 'mp', usd: v => `$${v}` });
  assert.equal(tcg.url, 'https://www.tcgplayer.com/product/88625?Language=English&Condition=Near+Mint|Lightly+Played|Moderately+Played&Printing=Reverse+Holofoil');
  assert.equal(tcg.price, '$80'); assert.match(cm.url, /minCondition=4&isReverseHolo=Y$/); assert.match(ebay.url, /-damaged/);
  const [any] = shops(c, { cond: 'any', usd: v => `$${v}` }); assert.equal(any.price, '$12'); assert.doesNotMatch(any.url, /Condition/); assert.match(any.note, /may be damaged/);
});
test('partner links only with a partner number', () => {
  assert.ok(shops(c).every(s => !s.paid)); const [tcg, , ebay] = shops(c, { ids: { tcgplayer: { impact: '1', ad: '2' }, ebay: { campaign: '3' } } });
  assert.match(tcg.url, /^https:\/\/partner\.tcgplayer\.com\/c\/1\/2\/21018\?u=https%3A%2F%2Fwww\.tcgplayer\.com%2Fproduct%2F88625/); assert.match(ebay.url, /campid=3/); assert.ok(tcg.paid && ebay.paid); assert.equal(rel(tcg), 'sponsored noopener'); assert.equal(rel(shops(c)[0]), 'noopener');
});

test('the change since last week counts only cards that were there then', async () => {
  const { since } = await import('../web/tally.js'), now = [{ id: 'a', price: 12 }, { id: 'b', price: 5 }, { id: 'new', price: 100 }, { id: 'none', price: 0 }];
  const first = since([], '2026-12-01', now); assert.equal(first.from, null); assert.deepEqual(first.past, [{ at: '2026-12-01', of: { a: 12, b: 5, new: 100 } }]);
  assert.deepEqual(since(first.past, '2026-12-01', now).past.map(p => p.at), ['2026-12-01'], 'once a day');
  const past = ['2026-12-01', '2026-12-04', '2026-12-09', '2026-12-12'].map((at, i) => ({ at, of: { a: 10 + i, b: 5, gone: 3 } })), s = since(past, '2026-12-13', now);
  assert.deepEqual([s.from, s.change], ['2026-12-04', 1]); assert.deepEqual(s.past.map(p => p.at), ['2026-12-04', '2026-12-09', '2026-12-12'], 'older days go, and no new one a day after the last');
  assert.deepEqual(since(past, '2026-12-14', now).past.map(p => p.at), ['2026-12-04', '2026-12-09', '2026-12-12', '2026-12-14']);
  for (const broken of [null, 'x', [null, {}, { at: 'soon', of: {} }, { at: '2027-01-01', of: { a: 1 } }]]) assert.equal(since(broken, '2026-12-13', now).from, null);
});

test('a period or bracket behind a shared link does no harm', async () => {
  const { decode, encode } = await import('../web/share.js'), ids = ['42387-n', '88625-r', '246813']; for (const end of ['.', ').', '!', '”']) assert.deepEqual(decode(encode(ids) + end), decode(encode(ids)));
  // A link that lost its end, at any letter: the cards before that are still there.
  const many = Array.from({ length: 40 }, (_, i) => `${42000 + i * 997}-n`), code = encode(many); for (let n = 4; n < code.length; n++) { const l = decode(code.slice(0, n)); assert.ok(l.length >= Math.floor((n - 4) / 4), `${n}: ${l.length}`); assert.deepEqual(l, many.slice(0, l.length)); }
});

test('a link to a collection says how many cards it holds, so a cut one is noticed; older links open as before', async () => {
  const { encode, packed, unpacked } = await import('../web/share.js'), many = Array.from({ length: 300 }, (_, i) => `${42000 + i * 997}-n`), link = packed([...many, many[0]]); assert.match(link, /^8c\.[\w-]+$/); assert.deepEqual(unpacked(link), { ids: many, cut: false }); for (const end of ['.', ')', '!']) assert.deepEqual(unpacked(link + end), { ids: many, cut: false });
  for (let n = 3; n < link.length - 1; n++) assert.ok(unpacked(link.slice(0, n)).cut || n < 4, String(n)); assert.deepEqual(unpacked(encode(many)), { ids: many, cut: false }); assert.deepEqual(unpacked(`${encode(['42387-n'])}.`).ids, ['42387-n']); assert.deepEqual(unpacked('').ids, []);
});

test('shop searches use set names the shops know', () => {
  const at = (set, no, name = 'Pikachu') => Object.fromEntries(shops({ id: '1-h', name, no, set, url: 'https://www.tcgplayer.com/product/1', price: 1 }).map(s => [s.name, decodeURIComponent(new URL(s.url).searchParams.get(s.name === 'eBay' ? '_nkw' : 'q') ?? '')])), charts = (...a) => at(...a).PriceCharting;
  assert.equal(charts('Crown Zenith: Galarian Gallery', 'GG30/GG70'), 'Pikachu GG30 Crown Zenith');
  assert.equal(charts('Astral Radiance Trainer Gallery', 'TG13/TG30', 'Starmie V'), 'Starmie V TG13 Astral Radiance');
  assert.equal(charts('SM Promos', 'SM151', 'Giratina'), 'Giratina SM151 Promo');
  assert.equal(charts("McDonald's Promos 2014", '5/12'), 'Pikachu 5 McDonalds 2014');
  assert.equal(charts('EX Trainer Kit 1: Latias & Latios', '4/10', 'Latias'), 'Latias 4 EX Latias & Latios');
  assert.equal(charts('XY Trainer Kit: Pikachu Libre & Suicune', '14/30', 'Pikachu Libre'), 'Pikachu Libre 14 Pikachu Libre & Suicune');
  assert.equal(charts('Scarlet & Violet Base Set', '154/198', 'Lechonk'), 'Lechonk 154 Scarlet & Violet');
  assert.equal(charts('FireRed & LeafGreen', '108/112', 'Gengar ex'), 'Gengar ex 108 Fire Red & Leaf Green');
  for (const plain of ['Base Set', 'Base Set 2', 'Evolving Skies', 'Legendary Collection', 'Black & White']) assert.equal(charts(plain, '4/102'), `Pikachu 4 ${plain}`);
  assert.match(at('Crown Zenith: Galarian Gallery', 'GG30/GG70').eBay, /^Pokemon Pikachu GG30 Crown Zenith -/);
  assert.match(at('FireRed & LeafGreen', '108/112').eBay, /FireRed & LeafGreen/);
});
test('the Pokédex: one card of each, and a card with two Pokémon counts for one of them', () => {
  const all = { sets: [['one', '1-n|1|2|6;2-h|2|9|6.25;2-r|2|8|6.25;3-n|3|1|25;4-n|4|5|152;5-n|5||152']], rest: '' }, of = ids => collect({ all, sets: [{ slug: 'one', name: 'One', era: 'x' }], eras: [], pokemon: [{ id: 6, slug: 'charizard', name: 'Charizard', gen: 1 }, { id: 25, slug: 'pikachu', name: 'Pikachu', gen: 1 }, { id: 152, slug: 'chikorita', name: 'Chikorita', gen: 2 }], ids }).dex;
  assert.deepEqual(of(['2-h']).map(d => [d.key, d.name, d.have, d.cards, d.missing]), [['c=first-cards', 'Every Pokémon', 1, 3, 6], ['c=first-cards-kanto', 'Kanto Pokédex', 1, 2, 1], ['c=first-cards-johto', 'Johto Pokédex', 0, 1, 5]]);
  assert.equal(of(['2-h', '2-r'])[0].have, 2); assert.equal(of(['2-h', '1-n'])[0].have, 2); assert.equal(of(['1-n', '3-n', '5-n'])[0].have, 3); assert.equal(of([])[0].have, 0);
});
