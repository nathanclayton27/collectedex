// Reading TCGplayer's titles: which Pokémon, which form, which number.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { buildCatalog, plainNumber, readName, setName, speciesFinder } from '../build/catalog.js';

import { MOVED, nowOf } from '../web/moved.js';

const json = file => JSON.parse(fs.readFileSync(new URL(`../site/${file}`, import.meta.url), 'utf8'));
const species = json('species.json');
const find = speciesFinder(species);
const names = title => find(title).map(id => species.find(s => s.id === id).name);

test('card numbers', () => {
  assert.deepEqual(['062/135', 'SWSH069', ' 4/102 ', '100/100', undefined].map(plainNumber), ['62/135', 'SWSH69', '4/102', '100/100', '']);
});

test('titles', () => {
  assert.deepEqual(readName('Deoxys (Normal Forme) - 16/107 (Movie Promo)'), { base: 'Deoxys', number: '16/107', tags: ['Normal Forme', 'Movie Promo'] });
  assert.equal(readName('Porygon-Z - 7/100').base, 'Porygon-Z');
  assert.equal(readName('Finizen 60/197').base, 'Finizen');
  assert.equal(readName('Energy Removal 2').base, 'Energy Removal 2');
});

test('finds the Pokémon in a title', () => {
  const want = {
    'Mewtwo ex': ['Mewtwo'], 'Mew ex': ['Mew'], "Erika's Dragonair": ['Dragonair'], 'Rayquaza & Deoxys LEGEND': ['Rayquaza', 'Deoxys'], 'Porygon-Z': ['Porygon-Z'], 'Porygon2': ['Porygon2'],
    'Galarian Mr. Mime': ['Mr. Mime'], 'Mr. Rime': ['Mr. Rime'], 'Type: Null': ['Type: Null'], "Farfetch'd": ['Farfetch’d'], 'Professor Oak': [],
  };
  for (const [title, expected] of Object.entries(want)) assert.deepEqual(names(title), expected, title);
});

// Two printings of one card, its stamped version from another group, and things that aren't cards.
test('builds pockets', () => {
  const card = (id, name, Number, type = 'Psychic') => ({ id, name, ext: { Number, 'Card Type': type, Rarity: 'Rare', HP: '70' } });
  const groups = [
    { id: 1, name: 'EX Test', date: '2005-02-01', products: [card(10, 'Deoxys (Attack Forme)', '5/50'), card(11, 'Gible', '6/50'), card(12, 'Gabite', '7/50'), { id: 13, name: 'Test Booster Box', ext: {} }] },
    { id: 2, name: 'Miscellaneous Cards & Products', date: '2005-01-01', products: [card(20, 'Gible - 6/50 (City Championships)', '6/50')] },
    { id: 3, name: 'Jumbo Cards', date: '2005-01-01', products: [card(30, 'Gible (Jumbo)', '6/50')] },
  ];
  const prices = new Map([[10, { Holofoil: { market: 9 } }], [11, { 'Reverse Holofoil': { market: 4 }, Normal: { market: 1 } }], [12, {}], [20, { Holofoil: { market: 25 } }]]);
  const pockets = buildCatalog({ groups, prices, species, fixed: { dates: { promos: {}, sets: {}, cards: {} }, forms: {}, refs: new Map(), pictures: { 11: 'https://example.com/6.png' } } });
  const of = slug => pockets.filter(c => c.sp.includes(species.find(s => s.slug === slug).id));

  assert.deepEqual(of('gible').map(c => [c.id, c.variant, c.price]), [['11-n', 'Normal', 1], ['11-r', 'Reverse Holo', 4], ['20-h', 'City Championships', 25]]);
  assert.equal(new Set(of('gible').map(c => c.grp)).size, 1, 'the stamped version belongs to the same card');
  assert.ok(of('gible').every(c => c.img === 'https://example.com/6.png'), 'and borrows its picture');
  assert.deepEqual(of('deoxys').map(c => c.forms), [['Attack Forme']]);
  assert.deepEqual(of('gabite').map(c => [c.id, c.price]), [['12', null]]);
  assert.equal(pockets.length, 5);
});

test('a reprint set keeps its own date and its own cards', () => {
  const card = (id, name, Number) => ({ id, name, ext: { Number, 'Card Type': 'Grass', Rarity: 'Rare', HP: '100' } });
  const groups = [
    { id: 1, name: 'Base Set', date: '1999-01-09', products: [card(10, 'Venusaur', '15/102'), card(11, 'Bulbasaur', '44/102')] },
    { id: 2, name: 'Celebrations: Classic Collection', date: '2021-10-08', products: [card(20, 'Venusaur', '15/102')] },
  ];
  const pockets = buildCatalog({ groups, prices: new Map(), species, fixed: { dates: { promos: {}, sets: {}, cards: {} }, forms: {}, refs: new Map() } });
  const [first, again] = pockets.filter(c => c.name === 'Venusaur 15').sort((a, b) => a.d - b.d);
  assert.deepEqual([first.d, again.d], [199901, 202110]);
  assert.notEqual(first.grp, again.grp);
});

// Builds one set, "EX Test" (or another), and the versions of its cards in another group. Cards: [id, title, number, more].
const nothing = { promos: {}, sets: {}, cards: {} };
const catalog = (cards, versions = [], { set = 'EX Test', other = 'Miscellaneous Cards & Products', date = '2005-02-01', prices = new Map(), dates = nothing, finish } = {}) => {
  const product = ([id, name, Number, ext]) => ({ id, name, ext: { ...(Number && { Number }), 'Card Type': 'Psychic', Rarity: 'Rare', HP: '70', ...ext } });
  const groups = [{ id: 1, name: set, date, products: cards.map(product) }, { id: 2, name: other, date: '2005-01-01', products: versions.map(product) }];
  return new Map(buildCatalog({ groups, prices, species, fixed: { dates, forms: {}, refs: new Map(), finish } }).map(p => [p.id, p]));
};
const trainer = { 'Card Type': 'Supporter', HP: undefined };

test('names are written as on the card', () => {
  const want = {
    'Nidoran F': 'Nidoran♀', 'Flabebe': 'Flabébé', 'Ho-oh': 'Ho-Oh', 'Unown [J]': 'Unown J', 'Unown (!)': 'Unown !', 'Lugia Legend (Top)': 'Lugia LEGEND', 'Gengar Lv.X': 'Gengar LV.X', 'Ho-Oh Ex': 'Ho-Oh EX', 'Mew (Delta Species)': 'Mew δ', 'Charizard ex -196': 'Charizard ex',
  };
  const got = catalog(Object.keys(want).map((title, i) => [i + 1, title, `${i + 1}/50`]));
  assert.deepEqual([...got.values()].map(p => p.name), Object.values(want).map((name, i) => `${name} ${i + 1}`));
  const others = { "Boss's Orders [Cyrus]": "Boss's Orders (Cyrus)", 'Heat R Energy': 'Heat Fire Energy', 'Mystery Plate Alpha': 'Mystery Plate α', 'Pokenav': 'PokéNav', 'Cafe Master': 'Café Master', 'Ruins Of Alph': 'Ruins of Alph' };
  assert.deepEqual([...catalog(Object.keys(others).map((title, i) => [i + 1, title, `${i + 1}/50`, trainer])).values()].map(p => p.name), Object.values(others).map((name, i) => `${name} ${i + 1}`));
});

test('the δ of 2015 is something else', () => {
  assert.equal(catalog([[1, 'Dragonite (Delta Plus)', '52/108']], [], { date: '2015-05-06' }).get('1').name, 'Dragonite 52');
});

test('versions are worded one way', () => {
  const label = (title, other, ext, prices) => [...catalog([[1, 'Gible', '6/50']], [[2, title, '6/50', ext]], { other, prices }).values()].filter(p => p.pid === 2).map(p => p.variant).join(' + ');
  const want = {
    'Gible - 6/50 (Cosmo Foil)': 'Cosmos holo', 'Gible - 6/50 (Poke Ball)': 'Poké Ball pattern', 'Gible - 6/50 (Gamestop Exclusive)': 'GameStop exclusive', 'Gible - 6/50 (2014 Top Thirty-Two)': 'Top 32 · 2014', 'Gible - 6/50 (SDCC 2007 Staff)': 'San Diego Comic-Con 2007 · Staff',
    'Gible - 6/50 (Test Stamped)': 'Test stamp', 'Gible - 6/50 (Toys R Us)': 'Toys R Us promo', 'Gible - 6/50': 'Special version',
  };
  for (const [title, expected] of Object.entries(want)) assert.equal(label(title), expected, title);
  assert.equal(label('Gible - 6/50 (Non-Holo)', 'Deck Exclusives', {}, new Map([[1, { Holofoil: { market: 1 } }], [2, { Normal: { market: 1 } }]])), 'Non-holo (deck exclusive)');
  assert.equal(label('Gible - 6/50 (Non-Holo)', 'Deck Exclusives', {}, new Map([[1, { Normal: { market: 1 } }], [2, { Normal: { market: 1 } }]])), 'Deck exclusive', 'the card in the set is no holo either');
  assert.equal(label('Gible - 6/50 (#16 Pikachu Stamped)', 'Battle Academy'), 'Battle Academy · Pikachu stamp no. 16');
  assert.equal(label('Gible (Darkrai)', 'Battle Academy 2024'), 'Battle Academy · Darkrai deck');
  assert.equal(label('Gible - 6/50 [Platinum]', 'Burger King Promos', {}, new Map([[2, { 'Reverse Holofoil': { market: 1 } }]])), 'Burger King promo · Reverse Holo');
});

test('where a version is from comes first, then the year, then how it shines', () => {
  const label = title => catalog([[1, 'Gible', '6/50']], [[2, title, '6/50']]).get('2').variant;
  const want = {
    'Gible - 6/50 (Cosmos Holo) (Gamestop Exclusive)': 'GameStop exclusive · Cosmos holo', 'Gible - 6/50 (Gamestop Exclusive) (Cosmos Holo)': 'GameStop exclusive · Cosmos holo', 'Gible - 6/50 (Non-Holo Gamestop Exclusive)': 'GameStop exclusive · Non-holo',
    'Gible - 6/50 (Non-Holo DVD Promo)': 'DVD promo · Non-holo', 'Gible - 6/50 (Target Non-Holo)': 'Target promo · Non-holo', 'Gible - 6/50 (Non-Holo Movie Exclusive)': 'Movie exclusive · Non-holo', 'Gible - 6/50 (Non-Holo)': 'Non-holo',
    'Gible - 6/50 (Wave Foil) (2017)': 'Wave holo · 2017', 'Gible - 6/50 (Battle Road Spring 2012)': 'Battle Road Spring · 2012', 'Gible - 6/50 (Thank You Promo)': 'Thank You',
  };
  for (const [title, expected] of Object.entries(want)) assert.equal(label(title), expected, title);
});

test('a title that says nothing: the set’s own logo, what’s known about the card, or a Cosmos holo', () => {
  const only = (id, title, { finish, prices } = {}) => [...catalog([[1, 'Gible', '6/50']], [[id, title, '6/50']], { finish, prices }).values()].find(p => p.pid === id).variant;
  assert.equal(only(2, 'Gible (EX Test)'), 'Test stamp');
  assert.equal(only(694712, 'Gible - 6/50'), 'Gym Challenge stamp');
  assert.equal(only(599652, 'Gible - 6/50', { prices: new Map([[599652, { 'Reverse Holofoil': { market: 1 } }]]) }), 'Reverse Cosmos holo');
  assert.equal(only(2, 'Gible - 6/50', { finish: { cosmos: [2] }, prices: new Map([[2, { Holofoil: { market: 1 } }]]) }), 'Cosmos holo');
  assert.equal(only(2, 'Gible - 6/50 (GameStop Exclusive)', { finish: { reverseCosmos: [2] }, prices: new Map([[2, { 'Reverse Holofoil': { market: 1 } }]]) }), 'GameStop exclusive · Reverse Cosmos holo');
});

test('a Basic Energy from another set says which, also if its title only names the finish', () => {
  const energy = { ...trainer, 'Card Type': 'Basic Grass Energy' }, product = (id, name, Number) => ({ id, name, ext: { Number, Rarity: 'Common', ...energy } });
  const groups = [{ id: 1, name: 'SVE: Scarlet & Violet Energies', date: '2023-03-31', products: [product(1, 'Basic Grass Energy', '1')] }, { id: 2, name: 'SV: Shrouded Fable', date: '2024-08-02', products: [product(2, 'Basic Grass Energy (Reverse Holofoil)', '1'), product(3, 'Basic Fire Energy', '99/64'), product(4, 'Basic Water Energy', '98/64')] }];
  const got = buildCatalog({ groups, prices: new Map([[2, { 'Reverse Holofoil': { market: 1 } }]]), species, fixed: { dates: nothing, forms: {}, refs: new Map() } }).find(p => p.pid === 2);
  assert.equal(got.variant, 'Shrouded Fable · Reverse Holo');
});

test('a price of our own only stands in for one that’s missing or can’t be right', () => {
  const at = (row, ref) => { const p = buildCatalog({ groups: [{ id: 1, name: 'EX Test', date: '2005-02-01', products: [{ id: 1, name: 'Gible', ext: { Number: '6/50', 'Card Type': 'Dragon', Rarity: 'Rare', HP: '60' } }] }], species, prices: new Map([[1, row]]), fixed: { dates: nothing, forms: {}, refs: new Map([[1, [ref]]]), known: { 1: ['Holofoil'] } } }); return Object.fromEntries(p.map(x => [x.id, [x.price, x.saved]])); };
  const pin = { pin: true, ref: 44, source: 'pricecharting', subTypes: ['Normal'] };
  assert.deepEqual(at({ Normal: { low: 120, mid: 200, market: 148 } }, pin)['1-n'], [148, undefined], 'TCGplayer has a sound one');
  assert.deepEqual(at({ Normal: { low: 120, mid: 200, market: null } }, pin)['1-n'], [44, 'pinned']);
  assert.deepEqual(at({ Normal: { low: 9000, mid: 9000, market: 500 } }, pin)['1-n'], [44, 'pinned'], 'far under the cheapest copy');
  // A price for the holo stays with the holo, even while TCGplayer only lists the reverse.
  assert.deepEqual(at({ 'Reverse Holofoil': { low: 30, mid: 32, market: 30 } }, { ...pin, subTypes: ['Holofoil'] }), { '1-h': [44, 'pinned'], '1-r': [30, undefined] });
});

test('a rainbow card is a Rainbow Rare, whatever its set called it', () => {
  const got = catalog([[1, 'Gible VMAX', '51/50', { Rarity: 'Secret Rare' }], [2, 'Gabite VMAX', '52/50', { Rarity: 'Secret Rare' }], [3, 'Gible', '3', { Rarity: 'Promo' }]], [], { date: '2020-08-14', finish: { rainbow: [1, 3] } });
  assert.deepEqual(['1', '2', '3'].map(id => got.get(id).type), ['Rainbow Rare', 'Secret Rare', 'Promo']);
  for (const tag of ['rainbow', 'secret-rare', 'full-art']) assert.ok(got.get('1').tags.includes(tag), tag);
});

test('a reprint looks like the first card, and a Gold Star is one in any year', () => {
  const p = (id, name, Number, Rarity) => ({ id, name, ext: { Number, Rarity, 'Card Type': 'Dragon', HP: '60' } });
  const groups = [{ id: 1, name: 'EX Test', date: '2011-04-25', products: [p(1, 'Gible', '1/2', 'Amazing Rare'), p(2, 'Gabite (Full Art)', '2/2', 'Ultra Rare'), p(3, 'Garchomp', '3/2', 'Rare')] }, { id: 2, name: 'Test: Classic Collection', date: '2021-10-08', products: [p(4, 'Gible', '1/2', 'Classic Collection'), p(5, 'Gabite', '2/2', 'Classic Collection'), p(6, 'Garchomp', '3/2', 'Classic Collection'), p(7, 'Gible Star', '17/17', 'Classic Collection')] }];
  const got = new Map(buildCatalog({ groups, prices: new Map(), species, fixed: { dates: nothing, forms: {}, refs: new Map() } }).map(c => [c.pid, c.tags]));
  assert.deepEqual([4, 5, 6].map(id => ['amazing', 'full-art'].filter(t => got.get(id).includes(t)).join()), ['amazing', 'full-art', '']);
  assert.ok(got.get(5).indexOf('full-art') < got.get(5).indexOf('classic-collection'), 'in the usual order');
  assert.ok(got.get(7).includes('gold-star') && got.get(7).includes('shiny'));
});

test('a card that only exists as a version says which one it is', () => {
  const got = catalog([[1, 'Gible', '6/50']], [[2, 'Fire Energy (2006 Unnumbered)', '', { ...trainer, 'Card Type': 'Basic Energy' }], [3, 'Acerola - 112a/147 (League Challenge) [1st Place]', '112a/147', trainer], [4, 'Acerola - 112a/147 (League Challenge) [2nd Place]', '112a/147', trainer]], { other: 'League & Championship Cards' });
  assert.deepEqual([got.get('2').variant, got.get('2').d], ['League promo · 2006', 200600]);
  assert.deepEqual([got.get('3').variant, got.get('4').variant, got.get('3').grp === got.get('4').grp], ['League Challenge · 1st Place', 'League Challenge · 2nd Place', true]);
});

test('the ordinary card is the one whose title says no more than its year, wherever it is in the list', () => {
  const got = catalog([[1, 'Gible', '6/50'], [3, 'Champions Festival (2016 Champion)', '9/50', trainer], [4, 'Champions Festival (2016 Finalist)', '9/50', trainer], [5, 'Champions Festival (2016) [Staff]', '9/50', trainer], [6, 'Champions Festival (2016)', '9/50', trainer]]), label = id => (got.get(id) ?? got.get(id + '-n')).variant;
  assert.deepEqual(['6', '3', '4', '5'].map(label), ['', 'Champion · 2016', 'Finalist · 2016', 'Staff']);
});

test('dates of promos', () => {
  const dates = { ...nothing, promos: { 1: [[1, 200503], [11, 200601]] }, numbers: { 1: { 5: 200512 } } };
  const got = catalog([[1, 'Gible', '1'], [2, 'Gible', '6'], [3, 'Gible', '5'], [4, 'Gible (World Championships 2005)', '7']], [], { set: 'Test Promos', dates });
  assert.deepEqual([...got.values()].map(p => p.d), [200503, 200508, 200512, 200508]);
});

test('what TCGplayer has wrong', () => {
  const finish = { rarities: { Promo: [1] }, kinds: { Tool: [2] }, types: { 'Fire/Water': [1] }, shiny: [1], alt: [3] };
  const got = catalog([[1, 'Gible', '6/50'], [2, 'Choice Belt', '7/50', { 'Card Type': 'Item', HP: undefined }], [3, 'Gabite', '8/50']], [], { finish });
  assert.equal(got.get('1').type, 'Promo');
  for (const tag of ['shiny', 'fire-type', 'water-type', 'promo']) assert.ok(got.get('1').tags.includes(tag), tag);
  assert.ok(!got.get('1').tags.includes('psychic-type'));
  assert.ok(got.get('2').tags.includes('tool') && !got.get('2').tags.includes('item'));
  assert.ok(got.get('3').tags.includes('alt-art'));
});

test('a printing that was never made is left out, and marks on it move to the real one', () => {
  const groups = [{ id: 1, name: 'EX Test', date: '2005-02-01', products: [{ id: 1, name: 'Raichu ex', ext: { Number: '1/50', 'Card Type': 'Lightning', Rarity: 'Ultra Rare', HP: '100' } }, { id: 2, name: 'Gible', ext: { Number: '2/50', 'Card Type': 'Dragon', Rarity: 'Common', HP: '60' } }] }];
  const got = buildCatalog({ groups, species, prices: new Map([[1, { Normal: {}, Holofoil: { market: 300 } }], [2, { Normal: { market: 1 } }]]), fixed: { dates: nothing, forms: {}, refs: new Map(), notPrinted: { 1: ['Normal'], 2: ['Normal'] } } });
  assert.deepEqual(got.map(p => [p.id, p.variant, p.price]), [['1-h', '', 300], ['2-n', '', 1]]); // the last one of a card always stays
  const gone = json('not-printed.json'), code = { Normal: 'n', Holofoil: 'h', 'Reverse Holofoil': 'r' }, old = Object.entries(gone).filter(([k]) => k !== 'about').flatMap(([k, l]) => l.map(s => `${k}-${code[s]}`));
  assert.deepEqual([...MOVED.keys()].sort(), old.sort()); for (const [a, b] of MOVED) { assert.equal(a.split('-')[0], b.split('-')[0]); assert.ok(!MOVED.has(b), b); }
  assert.deepEqual(nowOf(['88526-n', '88526-h', '1-n']), ['88526-h', '88526-h', '1-n']);
});

test('a mistyped number does not make a card of its own', () => {
  const got = catalog([[1, 'Cyclizar', '164/198'], [2, 'Gible', '1/198']], [[556821, 'Cyclizar - Darkrai Deck', '164/193']], { other: 'Battle Academy 2024' });
  assert.deepEqual([got.get('556821').grp, got.get('556821').no, got.get('556821').variant], [got.get('1').grp, '164/198', 'Battle Academy · Darkrai deck']);
});

test('set names', () => {
  assert.deepEqual(['SWSH06: Chilling Reign', 'EX Ruby and Sapphire', 'Black and White', 'Diamond and Pearl Promos', 'WoTC Promo', 'EX Battle Stadium'].map(setName), ['Chilling Reign', 'Ruby & Sapphire', 'Black & White', 'Diamond & Pearl Promos', 'Wizards Black Star Promos', 'EX Battle Stadium']);
});

// ---------- What nobody has written down yet ----------

const gibles = (gid, n, { from = 0, size = 90, more = {} } = {}) => Array.from({ length: n }, (_, i) => ({ id: gid * 1000 + i, name: 'Gible', ext: { Number: `${from + i + 1}/${size}`, 'Card Type': 'Dragon', Rarity: 'Common', HP: '60', ...more } }));
const read = (groups, more = {}) => buildCatalog({ groups, prices: new Map(), species, fixed: { dates: nothing, forms: {}, refs: new Map() }, ...more });

test('the next series needs no change here', () => {
  assert.deepEqual(['WW01: Winds & Waves', 'WW: Winds & Waves Promo', 'WWE: Winds & Waves Energies', 'ME07: Flowing Fists', 'HGSS Trainer Kit: Gyarados & Raichu'].map(setName), ['Winds & Waves', 'Winds & Waves Promos', 'Winds & Waves Energies', 'Flowing Fists', 'HGSS Trainer Kit: Gyarados & Raichu']);
  const got = catalog([[1, 'Tidalian Pikachu ex', '4/50'], [2, 'Persian', '5/50'], [3, 'Hisuian Goodra', '6/50'], [4, "Lillian's Pikachu", '7/50'], [5, 'Gible', '8/50', { 'Card Type': 'Sound', Rarity: 'Aurora Rare' }], [6, 'Rare Fossil', '9/50', { 'Card Type': 'Trainer - Fossil', HP: '60' }]]);
  assert.deepEqual([...got.values()].map(p => p.forms.join()), ['Tidalian', '', 'Hisuian', '', '', '']);
  assert.deepEqual([got.get('5').sp, got.get('5').type, got.get('6').sp], [[443], 'Aurora Rare', []], 'a new type of Pokémon and a new rarity');
});

test('promos of a new series each have the date they were listed', () => {
  const sets = [['2026-01-30', 10], ['2027-01-15', 20], ['2027-03-26', 30], ['2027-07-16', 40]].map(([date, gid]) => ({ id: gid, name: `ME${gid}: Set ${gid}`, date, products: gibles(gid, 60) }));
  const promo = (id, n) => ({ id, name: `Gible - 00${n}`, ext: { Number: `00${n}`, 'Card Type': 'Dragon', Rarity: 'Promo', HP: '60' } }), now = Date.now;
  Date.now = () => Date.parse('2027-08-01'); const real = globalThis.Date; globalThis.Date = class extends real { constructor(...a) { a.length ? super(...a) : super('2027-08-01T00:00:00Z'); } };
  try {
    const d = products => read([...sets, { id: 50, name: 'WW: Winds & Waves Promo', date: '2027-01-15', products }]).filter(p => p.gid === 50).map(p => p.d);
    assert.deepEqual(d([promo(15_000, 1), promo(30_029, 2), promo(40_029, 3), promo(99_000, 4)]), [202701, 202703, 202707, 202707], 'not before the series, not in the future');
    assert.deepEqual(d([promo(20_001, 1), promo(20_002, 2)]), [202701, 202701], 'all at once: the day of the set');
  } finally { globalThis.Date = real; Date.now = now; }
});

test('a set without a date gets the one its cards were listed at', () => {
  const sets = [['2024-01-26', 10], ['2025-01-17', 20], ['2026-01-30', 30]].map(([date, gid]) => ({ id: gid, name: `SV${gid}: Set ${gid}`, date, products: gibles(gid, 60) }));
  const [card] = read([...sets, { id: 50, name: 'Mystery Tins', date: '2026-12-27', undated: true, products: gibles(50, 5).map((p, i) => ({ ...p, id: 20_100 + i })) }]).filter(p => p.gid === 50);
  assert.deepEqual([card.d, card.about], [202501, 1]);
});

test('TCGdex’s first few cards of a new set are enough if the set’s number is right', () => {
  const groups = [{ id: 7, name: 'ME07: Flowing Fists', date: '2027-02-06', products: gibles(7, 60) }], entry = set => [1, 2, 3, 4].map(n => ({ id: `${set}-00${n}`, localId: `00${n}`, name: 'Gible', image: `https://assets.tcgdex.net/en/me/${set}/00${n}` }));
  const shown = set => read(groups, { pictures: entry(set) }).filter(p => p.img).length;
  assert.deepEqual([shown('me07'), shown('me05')], [4, 0]);
});

test('a new collection of stamped cards belongs to the cards that were stamped', () => {
  const groups = [{ id: 1, name: 'ME05: Pitch Black', date: '2026-07-17', products: gibles(1, 20, { size: 84 }) }, { id: 2, name: 'ME06: Delta Reign', date: '2026-11-06', products: gibles(2, 20, { size: 103 }) },
    { id: 3, name: 'Harvest Packs 2027', date: '2027-10-01', products: [...gibles(3, 4, { size: 84 }), ...gibles(4, 4, { from: 8, size: 103 })].map(p => ({ ...p, name: 'Gible (Harvest Festival Stamped)' })) }];
  const cards = read(groups).filter(p => p.gid === 3);
  assert.deepEqual([cards.length, new Set(cards.map(p => p.variant)).size, cards[0].variant, cards[0].stamp, cards.every(p => /^[12]-/.test(p.grp))], [8, 1, 'Harvest Festival stamp', 1, true]);
});

test('two cards with one number, and one without a price', () => {
  const got = catalog([[1, 'Pikachu', '6/50'], [2, 'Eevee', '6/50'], [3, 'Pikachu (Tide Pattern)', '6/50']], [], { prices: new Map([[1, { Normal: { market: 1 } }], [2, { Normal: { market: 2 } }]]) });
  assert.deepEqual([...got.values()].map(p => [p.id, p.grp, p.variant, p.price]), [['1-n', '1-6-1', '', 1], ['3', '1-6-1', 'Tide pattern', null], ['2-n', '1-6-2', '', 2]]);
});

test('the lists in site/ hold product numbers', () => {
  const finish = json('finish.json'), ids = o => Array.isArray(o) ? o : typeof o === 'object' ? Object.values(o).flatMap(ids) : [];
  assert.ok(ids(finish).length > 1000 && ids(finish).every(Number.isInteger));
  // A card has one kind and one type, not two that contradict each other.
  for (const k of ['rarities', 'kinds', 'types']) { const all = Object.values(finish[k]).flat(); assert.equal(new Set(all).size, all.length, k); }
  for (const points of Object.values(json('dates.json').promos)) assert.deepEqual(points.map(p => p[0]), points.map(p => p[0]).sort((a, b) => a - b));
});

test('a league or promo version with the regular card’s picture says so', async () => {
  const { noteShared } = await import('../build/catalog.js'), c = (id, variant, img = 'a', like) => ({ id, grp: 'g', variant, img, ...(like && { like }) });
  const l = [c('1', 'Normal'), c('2', 'League Challenge · 1st Place · Reverse Holo'), c('3', 'Finalist', 'own'), c('4', 'Cosmos holo'), c('5', 'Staff', 'a', 'The picture shows another version. This one has a STAFF stamp.'), c('6', 'Top 16')];
  assert.equal(noteShared(l), 2); assert.deepEqual(l.map(x => x.like?.slice(0, 40)), [undefined, 'The picture shows the regular version.', undefined, undefined, 'The picture shows another version. This ', 'The picture shows the regular version.']);
  assert.equal(noteShared([c('7', 'Champion'), c('8', 'Finalist')]), 0, 'nothing to compare with');
});

test('the number as it’s printed, where it has zeros behind letters', async () => {
  const { printedNumber } = await import('../build/catalog.js'); assert.deepEqual(['SWSH061', 'TG05/TG30', 'BW004', 'BW04', 'H01/H32', '006/203', 'XY12', '', undefined].map(printedNumber), ['SWSH061', 'TG05/TG30', 'BW04', 'BW04', 'H01/H32', undefined, undefined, undefined, undefined]);
});
