// The app's data and symbols, without a browser: the few things they ask of one are stood in for.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { familyName } from '../web/names.js';

const kept = {};
Object.assign(globalThis, {
  document: { querySelector: () => null, querySelectorAll: () => [] }, matchMedia: () => ({ matches: true }),
  localStorage: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } },
});
const { S } = await import('../web/app/base.js'), { badge, legend, rarityOf, symbolsOf } = await import('../web/app/symbols.js'), data = await import('../web/app/data.js');

const card = (id, sp, o = {}) => ({ id, pid: parseInt(id), gid: 1, grp: id.split('-')[0], sp: [sp], forms: [''], name: 'Card', no: '1/10', set: 'Base', d: 199901, type: 'Rare', variant: '', price: 10, tags: [], img: `https://assets.tcgdex.net/en/base/base1/${parseInt(id)}`, ...o });
const mon = (slug, id, total) => ({ slug, id, name: slug[0].toUpperCase() + slug.slice(1), gen: 1, line: 'charmander', cards: 2, pockets: 3, total, all: total * 2, img: null, first: 199901, last: 200001, forms: [] });
const files = {
  'data/home.json': { asOf: '2026-12-26T20:05:26.000Z', popular: [{ key: 'p=charizard', fan: [] }, { key: 'p=gone', fan: [] }] },
  'data/pokemon.json': { pokemon: [mon('charmander', 4, 100), mon('charizard', 6, 9000)] },
  'data/shelves.json': { eras: [{ slug: 'old', name: 'Old', from: 0 }], sets: [], artists: [], kinds: [{ slug: 'gold', name: 'Gold cards', words: 'golden', cards: 1, pockets: 1, cover: [] }, { slug: 'first-edition', name: '1st Editions', words: '', cards: 1, pockets: 1, cover: [] }] },
  'data/lines/charmander.json': {
    line: [{ id: 4, slug: 'charmander', name: 'Charmander' }, { id: 6, slug: 'charizard', name: 'Charizard' }],
    cards: [card('1', 4), card('2', 6, { price: 100 }), card('2-1', 6, { vo: 1, variant: '1st Edition', price: 900, tags: ['first-edition'] }), card('3', 6, { tags: ['gold'], price: 50, d: 202101 })],
  },
};
files['data/kinds/gold.json'] = { name: 'Gold cards', cards: [card('3', 6, { tags: ['gold'], price: 50, d: 202101 }), card('4', 6, { rim: 1, price: 7, d: 201405 })] };
globalThis.fetch = async url => files[url] ? { ok: true, json: async () => structuredClone(files[url]) } : { ok: false, status: 404 };

test('a family is named after its most valuable member', () => {
  const line = ['gible', 'gabite', 'garchomp'].map(slug => ({ slug, name: slug[0].toUpperCase() + slug.slice(1) }));
  assert.equal(familyName(line, new Map([['gible', 5], ['garchomp', 90]])), 'Garchomp family');
  assert.equal(familyName([{ slug: 'cleffa', name: 'Cleffa' }, { slug: 'clefairy', name: 'Clefairy' }, { slug: 'clefable', name: 'Clefable' }], new Map([['cleffa', 900], ['clefairy', 500], ['clefable', 300]])), 'Clefairy family', 'never after a baby');
  assert.equal(familyName([{ slug: 'pichu', name: 'Pichu' }, { slug: 'pikachu', name: 'Pikachu' }, { slug: 'raichu', name: 'Raichu' }], new Map([['pikachu', 9000], ['raichu', 800]])), 'Pikachu family');
  assert.equal(familyName([{ slug: 'eevee', name: 'Eevee' }, { slug: 'umbreon', name: 'Umbreon' }], new Map([['umbreon', 9]])), 'Eeveelutions');
});

test('a binder: just the Pokémon or its family, every version or one per card, and figures that follow', async () => {
  await data.loadIndex();
  assert.deepEqual(data.index.popular.map(b => b.key), ['p=charizard'], 'a list that is gone is skipped');
  const b = await data.load(data.binderOf('p=charizard')), ids = () => b.cards.map(c => c.id);
  S.prints = true; data.choose(b);
  assert.deepEqual(ids(), ['2', '2-1', '3']); assert.equal(data.titleOf(b), 'Charizard');
  assert.deepEqual(data.worth(b), { n: 3, what: 'versions', total: 1050, label: 'for all versions' });
  S.prints = false; data.choose(b);
  assert.deepEqual(ids(), ['2', '3']); assert.deepEqual(data.worth(b), { n: 2, what: 'cards', total: 150, label: 'for one of each card' });
  assert.deepEqual(data.worth({ ...b, now: { ...b.now, lack: 1 } }), { n: 2, what: 'cards', total: 150, part: 'for 1 of them', label: 'for 1 of them' }, 'one without a price'); assert.equal(data.worth({ ...b, now: { ...b.now, total: 0, lack: 2 } }).label, 'yet', '“No price yet”');
  S.prints = true; assert.equal(data.worth({ ...b, now: { ...b.now, lack: 1, lackAll: 2 } }).part, 'for 1 of them'); S.prints = false;
  Object.assign(b.filter, { line: true }); data.narrow(b);
  assert.deepEqual(ids(), ['1', '2', '3']); assert.equal(data.titleOf(b), 'Charizard family');
  assert.deepEqual(b.choices.line, [['', 'Just Charizard'], ['1', 'Whole family']]);
  Object.assign(b.filter, { line: false, kind: 'gold' }); data.narrow(b);
  assert.deepEqual(ids(), ['3']); assert.equal(data.years(b), '2021');
  b.filter.kind = 'no-such-kind'; data.narrow(b);
  assert.equal(b.filter.kind, '', 'an unknown filter is dropped'); S.prints = true;
});

test('someone’s own cards begin with the dearest; every other binder with the oldest', () => {
  S.prints = true; const b = data.binderOf('mine=all'), all = files['data/lines/charmander.json'].cards.map(c => ({ ...c, year: 1999 })); Object.assign(b, { all }); const ids = by => { b.filter.by = by; data.narrow(b); return b.cards.map(c => c.id).join(' '); };
  assert.equal(ids(''), '2-1 2 3 1'); assert.ok(!data.byDate(b)); assert.equal(ids('old'), '1 2 2-1 3'); assert.ok(data.byDate(b)); assert.equal(data.oldest(b), 'old'); assert.equal(ids('new'), '3 2-1 2 1'); assert.equal(ids('dear'), '2-1 2 3 1', 'an address from before'); assert.equal(b.filter.by, ''); assert.equal(ids('nonsense'), '2-1 2 3 1');
  b.all = [...all, ...all.map((c, i) => ({ ...c, id: `9${i}`, grp: `9${i}` })), ...all.map((c, i) => ({ ...c, id: `8${i}`, grp: `8${i}` }))]; ids(''); assert.deepEqual(b.choices.by.map(x => x[0]), ['', 'old', 'new', 'name']); assert.equal(b.choices.by[0][1], 'Most expensive first');
  const w = data.binderOf('wish=all'); w.all = all; data.narrow(w); assert.equal(w.cards.map(c => c.id).join(' '), '1 2 2-1 3'); assert.ok(data.byDate(w)); assert.equal(data.oldest(w), '');
});

test('a tag on one card is in the singular', () => {
  assert.deepEqual(['gold', 'first-edition'].map(data.tagOn), ['Gold card', '1st Edition']);
});

test('every version has a symbol, at most two, and the legend only explains those in use', () => {
  assert.deepEqual(['', '1st Edition', 'Reverse Holofoil', '1st Edition · Shadowless', 'Prerelease stamp', 'Something new'].map(v => symbolsOf(v).join('+')), ['', 'first', 'reverse', 'first+shadowless', 'stamp', 'special']);
  assert.equal(badge({ variant: '' }), '');
  assert.doesNotMatch(badge({ variant: '1st Edition', rarity: 'Rare', tags: [] }, false), /s-first/, 'one per card: no version');
  assert.equal(legend([{ variant: '' }, { variant: '' }]), '');
  assert.deepEqual([...legend([{ variant: 'Reverse Holofoil' }, { variant: '1st Edition' }, { variant: '1st Edition' }]).matchAll(/<\/i>([^<]+)/g)].map(m => m[1]), ['1st Edition', 'Reverse holo']);
});

test('gold-framed cards are among the gold ones only when someone wants them', async () => {
  const b = data.binderOf('kind=gold'); Object.assign(b.filter, { frame: false }); await data.load(b); assert.deepEqual(b.cards.map(c => c.id), ['3']); assert.deepEqual(b.choices.frame, [['1', 'Gold-framed cards too (1)']]);
  b.filter.frame = true; data.narrow(b); assert.deepEqual(b.cards.map(c => c.id).sort(), ['3', '4']); assert.ok(b.now.filtered);
});

test('every rarity has a symbol, and the special look counts before the printed rarity', () => {
  const of = (rarity, ...tags) => rarityOf({ rarity, tags })?.[0];
  assert.deepEqual([of('Common'), of('Uncommon'), of('Rare'), of('Holo Rare'), of('Double Rare'), of('Ultra Rare'), of('Secret Rare'), of('Promo'), of('Hyper Rare')], ['common', 'uncommon', 'rare', 'holorare', 'double', 'ultra', 'secret', 'promo', 'gold']);
  assert.deepEqual([of('Secret Rare', 'full-art', 'rainbow'), of('Ultra Rare', 'full-art', 'alt-art'), of('Secret Rare', 'gold', 'gallery'), of('Ultra Rare', 'full-art'), of('Shiny Holo Rare', 'shiny'), of('')], ['rainbow', 'alt', 'gold', 'full', 'shiny', undefined]);
});

test('a turning page never cuts a card: all of it passes upright at the same moment', async () => {
  const { bendAt } = await import('../web/app/bend.js'), up = Math.PI / 2;
  for (let u = 0; u <= 1; u += .001) { if (Math.abs(u - .5) < .0005) continue; const [a, z] = bendAt(u); assert.ok(a < up === z < up, `at ${u.toFixed(3)} one part lies on each side: ${a.toFixed(2)} and ${z.toFixed(2)}`); }
  assert.ok(Math.abs(bendAt(.25)[1] - bendAt(.25)[0]) > .5, 'and it still bends');
});

test('how far a turning page covers the ones under it', async () => {
  const { bendAt, covers } = await import('../web/app/bend.js'), at = u => covers(...bendAt(u), 460, 0, 1700).map(Math.round);
  assert.deepEqual([at(0)[0], at(1)[1]], [0, 0], 'only the side it lies on'); assert.ok(at(0)[1] >= 459 && at(1)[0] >= 459, 'and there all of the page'); assert.ok(at(.5)[0] < 12 && at(.5)[1] < 12, `upright it covers next to nothing: ${at(.5)}`);
  let was = 0; for (let u = .5; u <= .86; u += .02) { const [l, r] = at(u); assert.ok(l >= was && !r, `going down on the left it covers more and more: ${u.toFixed(2)} ${l} ${r}`); was = l; }
  assert.deepEqual(at(.7), at(.3).reverse(), 'the same on both sides'); const [far] = covers(Math.PI * .75, Math.PI * .75, 100, 0, 1700); assert.ok(Math.abs(far - 100 * Math.SQRT1_2 * 1700 / (1700 - 100 * Math.SQRT1_2)) < .5, 'a stiff sheet covers as far as its free edge, seen from the eye');
});

test('tilting a phone moves the light from how it was held', async () => {
  const { lean, leaning } = await import('../web/app/lean.js'), run = (angle, list) => { for (const [b, g] of list) leaning(angle, b, g, 1000); return [lean.x, lean.y].map(v => +v.toFixed(2)); };
  assert.deepEqual(run(0, [[40, 0], [40, 0]]), [.5, .4], 'the start is the middle'); const [x, y] = run(0, [[40, 11], [54, 11]]); assert.ok(x > .7 && x < .76 && y > .6 && y < .66, `${x} ${y}`);
  run(0, [[178, 80], [-178, 80]]); assert.ok(Math.abs(lean.y - .4) < .2, 'past 180 degrees isn’t a jump'); run(0, [[10, -80]]); assert.deepEqual(run(0, [[10, -80]]), [.5, .4], 'a real jump starts again');
  run(90, [[0, 0], [0, 0]]); assert.ok(run(90, [[11, 0]])[0] > .7, 'held sideways the axes change places');
});

test('what follows the finger is as fast on every screen', async () => {
  const { sixtieths, part } = await import('../web/app/base.js'), go = ms => { const since = sixtieths(); let x = 0; since(1000); for (let t = 1000 + ms; t <= 1400.01; t += ms) x += (1 - x) * part(.09, since(t)); return x; };
  const at60 = go(1000 / 60); for (const ms of [1000 / 120, 1000 / 30, 100]) assert.ok(Math.abs(go(ms) - at60) < .03, `${ms}: ${go(ms)} and ${at60}`);
  const s = sixtieths(); s(1000); assert.equal(s(90000), 8, 'not in one jump after a pause'); assert.equal(s(80000), 0);
});
