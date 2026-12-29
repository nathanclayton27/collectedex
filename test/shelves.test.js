import assert from 'node:assert/strict';
import test from 'node:test';
import { buildArtists, buildKinds, buildSets, buildTitles, buildTrainers, popularLists, shelfIndex, size, tagCounts } from '../build/shelves.js';
import { shardOf } from '../web/names.js';

const card = (gid, no, o = {}) => ({ id: `${gid}${no}`, pid: +`${gid}${no.replace(/\D/g, '')}`, gid, grp: `${gid}-${no}`, vo: 0, name: `Card ${no}`, no, d: 202202, tags: [], price: 1, ...o });

test('a set is in number order, with the sets sold inside it at the back', () => {
  const groups = [{ id: 2948, name: 'SWSH09: Brilliant Stars', code: 'BRS', date: '2022-02-25' }, { id: 3020, name: 'SWSH09: Brilliant Stars Trainer Gallery', code: 'BRS:TG', date: '2022-02-25' }];
  const [set, ...rest] = buildSets([card(3020, 'TG2/TG30'), card(2948, '10/172'), card(2948, '9/172'), card(3020, 'TG10/TG30')], groups);
  assert.equal(rest.length, 0);
  assert.deepEqual(set.cards.map(c => c.no), ['9/172', '10/172', 'TG2/TG30', 'TG10/TG30']);
  assert.deepEqual([set.slug, set.code, set.era], ['brilliant-stars', 'SWSH09 BRS', 'sword-shield']);
});
test('a set nobody has written down: its gallery, its code and its series', () => {
  const groups = [{ id: 90001, name: 'WW01: Winds & Waves', code: 'WAW', date: '2027-11-12' }, { id: 90002, name: 'WW01: Winds & Waves Coral Gallery', code: 'WAW:CG', date: '2027-11-12' }];
  const sets = buildSets([card(90001, '9/140', { d: 202711 }), card(90002, 'CG1/CG12', { d: 202711 })], groups, () => 'winds-waves');
  assert.deepEqual(sets.map(s => [s.slug, s.code, s.era, s.parts.length, s.cards.length]), [['winds-and-waves', 'WW01 WAW', 'winds-waves', 2, 2]]);
});
test('a set says when it comes out, until it’s out', () => {
  const day = n => new Date(Date.now() + n * 24 * 3_600_000).toISOString().slice(0, 10), of = date => buildSets([card(7, '1/90', { d: +date.slice(0, 7).replace('-', '') })], [{ id: 7, name: 'ME07: Flowing Fists', code: 'FLO', date }])[0].soon;
  assert.deepEqual([of(day(40)), of(day(-1))], [day(40), undefined]);
});
test('the newest set on the front page is out and has its pictures', async () => {
  const set = (slug, d, { img = 'x', soon, n = 100 } = {}) => ({ slug, d, soon, cards: Array.from({ length: n }, (_, i) => card(d, String(i + 1), { grp: slug + i, img, sp: [i], type: 'Rare' })) }), loads = Object.assign(async () => true, { all: async () => {} });
  const first = async sets => (await popularLists({ wanted: ['set=newest'], pockets: [], sets, kinds: [], artists: [], trainers: [], species: [], loads })).map(x => x.key);
  assert.deepEqual(await first([set('old', 202701), set('new', 202702)]), ['set=new']);
  assert.deepEqual(await first([set('old', 202701), set('no-pictures', 202702, { img: null }), set('small', 202703, { n: 15 }), set('not-out', 202704, { soon: '2027-04-30' })]), ['set=old']);
  assert.deepEqual(await first([set('no-pictures', 202702, { img: null })]), [], 'or nothing');
});
test('a logo from the second place if TCGdex has none', async () => {
  const [set] = buildSets([card(7, '1/90')], [{ id: 7, name: 'ME07: Flowing Fists', code: 'FLO', date: '2022-02-25' }]), there = new Set(['b-logo']), loads = Object.assign(async src => there.has(src), { all: async () => {} });
  const { sets } = await shelfIndex({ sets: [set], kinds: [], artists: [], trainers: [], asOf: '', loads, drawings: (s, what) => [`a-${what}`, `b-${what}`] });
  assert.deepEqual([sets[0].logo, sets[0].symbol], ['b-logo', undefined]);
});
test('collections of versions are in order of date and have no logo', () => {
  const [set] = buildSets([card(1840, '5/100', { d: 201609 }), card(1840, '80/100', { d: 201104, img: 'https://assets.tcgdex.net/en/bw/bw1/80' })], [{ id: 1840, name: 'Deck Exclusives', code: 'PR', date: '2016-09-01' }]);
  assert.deepEqual(set.cards.map(c => c.d), [201104, 201609]);
  assert.equal(set.mixed, true); assert.equal(set.home, undefined); assert.equal(set.code, '');
});
test('a logo goes to the set most of its pictures belong to', () => {
  const img = n => ({ img: `https://assets.tcgdex.net/en/dp/dp1/${n}` });
  const sets = buildSets([card(2175, '4/130', img(4)), card(1430, '1/130', img(1)), card(1430, '2/130', img(2))], [{ id: 2175, name: 'Burger King Promos', code: 'BKP', date: '2008-07-01' }, { id: 1430, name: 'Diamond and Pearl', code: 'DP', date: '2007-05-01' }]);
  assert.deepEqual(Object.fromEntries(sets.map(s => [s.name, s.home])), { 'Burger King Promos': undefined, 'Diamond & Pearl': 'dp/dp1' });
});
test('kinds of card and counts per card, not per printing', () => {
  const list = [card(1, '1', { tags: ['gold'] }), card(1, '1', { id: 'x', vo: 1, tags: ['gold', 'reverse-holo'] }), card(1, '2', { tags: ['reverse-holo'] })];
  assert.deepEqual(tagCounts(list), { gold: 1, 'reverse-holo': 2 });
  assert.deepEqual(buildKinds(list).map(k => [k.slug, k.cards.length]), [['gold', 2], ['reverse-holo', 2]]);
});
test('a card two artists drew is in both lists', () => {
  const list = [card(1, '1'), card(1, '2'), card(1, '3')], facts = { 1: { 11: { artist: 'Shinji Higuchi + Sachiko Eba' }, 12: { artist: 'Kent Kanetsuna/Direc. Shinji Higuchi' } } };
  assert.deepEqual(buildArtists(list, facts).map(a => [a.name, a.cards.length]), [['Kent Kanetsuna', 1], ['Sachiko Eba', 1], ['Shinji Higuchi', 2]]);
});
test('trainers: a character has everything with their name on it, other cards go by their title', () => {
  const t = (no, name, ...tags) => card(1, no, { name: `${name} ${no}`, tags, sp: [] }), trainer = ['supporter', 'trainer'];
  const list = [t('1', 'Misty', 'trainer'), t('2', "Misty's Favor", ...trainer), card(1, '3', { name: "Misty's Psyduck 3" }), t('4', 'Misty & Lorelei', ...trainer), t('5', 'Ultra Ball', 'item', 'trainer'), t('6', 'Ultra Ball', 'item', 'trainer'),
    t('7', "Professor's Research", ...trainer), t('8', "Professor's Research", ...trainer), t('9', "Professor's Letter", 'item', 'trainer'), t('10', 'Lonely Card', 'item', 'trainer'), card(1, '11', { name: 'Pikachu & Zekrom GX 11' })];
  assert.deepEqual(buildTrainers(list).map(x => [x.slug, x.kind, x.cards.map(c => c.no).join()]), [['misty', 'character', '1,2,3,4'], ['professors-research', 'supporter', '7,8'], ['ultra-ball', 'item', '5,6']]);
});
test('trainers: one person under several names is one character', () => {
  const t = (no, name, ...tags) => card(1, no, { name: `${name} ${no}`, tags: [...tags, 'trainer'], sp: [] }), mon = (no, name) => card(1, no, { name: `${name} ${no}` });
  const names = list => buildTrainers(list).map(x => `${x.name} (${x.kind}): ${x.cards.map(c => c.no).join()}`);
  // The two names of Team Rocket, and Giovanni as its boss.
  assert.deepEqual(names([mon('1', "Rocket's Zapdos"), mon('2', "Team Rocket's Mewtwo ex"), t('3', 'Here Comes Team Rocket!', 'supporter'), t('4', "Team Rocket's Giovanni", 'supporter'), t('5', 'Giovanni', 'supporter'), t('6', "Boss's Orders (Giovanni)", 'supporter'), t('7', "Boss's Orders (Cyrus)", 'supporter')]),
    ["Boss's Orders (supporter): 6,7", 'Giovanni (character): 4,5,6', 'Team Rocket (character): 1,2,3,4']);
  assert.deepEqual(names([t('1', 'Tate & Liza', 'supporter'), t('2', 'Tate & Liza', 'supporter'), t('3', "Tate & Liza's Training", 'supporter')]), ['Tate & Liza (character): 1,2,3']);
  assert.deepEqual(names([t('1', 'Lusamine', 'supporter'), t('2', 'Lusamine Prism Star', 'supporter'), t('3', 'Moo-Moo Milk', 'item'), t('4', 'Moomoo Milk', 'item'), t('5', 'Moomoo Milk', 'item')]), ['Lusamine (supporter): 1,2', 'Moomoo Milk (item): 3,4,5']);
  // A region is nobody, and Spirit Links are a collection.
  assert.deepEqual(names([mon('1', "Holon's Magneton"), mon('2', "Holon's Voltorb"), mon('3', "Holon's Castform"), t('4', 'Latios Spirit Link', 'tool'), t('5', 'Gengar Spirit Link', 'tool')]), ['Spirit Links (tool): 4,5']);
});
test('every card has a title to be found by, and prize cards count apart', () => {
  const t = (no, name, o = {}) => card(1, no, { name: `${name} ${no}`, tags: ['trainer'], sp: [], ...o }), sets = [{ slug: 'one', cards: [] }];
  const list = [t('1', "Lillie's Determination"), t('2', "Lillie's Determination"), t('3', "Lillie's Determination", { id: 's', name: "Lillie's Determination 2", grp: '1-2', no: '2', vo: 1, tags: ['trainer', 'prize'], price: 50 }), t('4', 'Rare Candy'), card(1, '5', { name: 'Charizard 5', sp: [6] }),
    card(1, '6', { name: 'Charizard EX 6', d: 201402 }), card(1, '7', { name: 'Charizard ex 7', d: 200409 }), card(1, '8', { name: 'Basic Fire Energy 8', tags: ['basic-energy'] }), card(1, '9', { name: 'Fire Energy 9', tags: ['basic-energy'] })];
  sets[0].cards = list;
  const { rows, cards, shards } = buildTitles({ pockets: list, species: [{ name: 'Charizard', slug: 'charizard' }], trainers: [{ slug: 'rare-candy', cards: [list[3]] }], sets });
  const by = new Map(rows.map(r => [r[0], r]));
  assert.deepEqual([...by.keys()].sort(), ['n=charizard-ex', 'n=charizard-ex-2014', 'n=fire-energy', 'n=lillies-determination', 'p=charizard', 't=rare-candy']);
  assert.deepEqual(by.get('n=lillies-determination').slice(2, 7), [1, 2, 2, 2, 2]); assert.deepEqual(by.get('n=lillies-determination')[10], [2, 3, 2, 52]);
  assert.equal(by.get('n=fire-energy')[4], 2); assert.equal(by.get('n=charizard-ex-2014')[1], 'Charizard EX');
  assert.equal(shards[shardOf('fire-energy')]['fire-energy'].length, 2);
  assert.equal(cards[rows.indexOf(by.get('n=lillies-determination'))], '0.1,0.2');
});

// "Umbreon ★, 2 versions, $64.31" was the price of the reprint alone.
test('how many cards have no price goes into the index, but only where some don’t', () => {
  const list = [card(1, '17/17', { price: null, grp: 'a' }), card(1, '17/17', { id: '117-r', grp: 'a', vo: 1, price: 3 }), card(2, '17/25', { price: 64.31 })]; list[2].id = '217';
  assert.deepEqual(size(list), { cards: 2, pockets: 3, total: 64.31, all: 67.31, lack: [1, 1] }); assert.equal('lack' in size(list.slice(1)), false); assert.deepEqual(size([list[0]]).lack, [1, 1]);
  const staff = card(3, '1', { tags: ['prize'], price: null }); assert.deepEqual(size([list[2], staff]), { cards: 1, pockets: 1, total: 64.31, all: 64.31, with: { cards: 2, pockets: 2, total: 64.31, all: 64.31, lack: [1, 1] } });
  const row = cards => buildTitles({ pockets: cards.map(c => ({ ...c, name: 'Umbreon' })), species: [], trainers: [], sets: [] }).rows[0].slice(10);
  assert.deepEqual(row([list[2]]), []); assert.deepEqual(row(list), [0, [1, 1]]); assert.deepEqual(row([list[2], staff]), [[2, 2, 64.31, 64.31, [1, 1]]]);
});
