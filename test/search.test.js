import assert from 'node:assert/strict';
import test from 'node:test';
import { ERAS, readType, TAGS, tagsOf } from '../build/tags.js';
import { makeCardSearch, makeSearch } from '../web/search.js';

const p = (id, name, tags = {}, forms = []) => ({ id, slug: name.toLowerCase(), name, forms, tags });
const s = (name, code, era, d, tags = {}) => ({ slug: name.toLowerCase().replace(/\W+/g, '-'), name, code, era, d, tags });
const find = makeSearch({
  pokemon: [p(6, 'Charizard', { gold: 3, 'full-art': 9 }, ['Mega X', 'Mega Y']), p(25, 'Pikachu', { gold: 1 }), p(150, 'Mewtwo'), p(151, 'Mew', { rainbow: 1 }), p(669, 'Flabébé'), p(37, 'Vulpix', {}, ['Alolan'])],
  sets: [s('Sword & Shield Base Set', 'SWSH01 SSH', 'sword-shield', 202002), s('Evolving Skies', 'SWSH07 EVS', 'sword-shield', 202108, { 'alt-art': 20 }), s('Delta Reign', 'ME06 DLR', 'mega-evolution', 202611), s('Delta Species', 'DS', 'ex', 200510), s('Base Set', 'BS', 'original-series', 199901)],
  kinds: TAGS, eras: ERAS,
});
const names = r => ({ kinds: r.kinds.map(k => k.slug), sets: r.sets.map(x => x.name), pokemon: r.pokemon.map(x => x.name) });

test('a Pokémon by its name, the closest first, accents not needed', () => {
  assert.deepEqual(names(find('mew')).pokemon, ['Mew', 'Mewtwo']);
  assert.deepEqual(names(find('flabebe')).pokemon, ['Flabébé']);
  assert.deepEqual(names(find('151')).pokemon, ['Mew']);
  assert.deepEqual(names(find('alolan')).pokemon, ['Vulpix']);
});
test('a set by name, code or series', () => {
  assert.equal(names(find('evolving skies')).sets[0], 'Evolving Skies');
  assert.deepEqual(names(find('evs')).sets, ['Evolving Skies']);
  assert.deepEqual(names(find('swsh7')).sets, ['Evolving Skies']);
  assert.deepEqual(names(find('Sword and Shield')).sets, ['Sword & Shield Base Set', 'Evolving Skies']);
  assert.deepEqual(names(find('1999')).sets, ['Base Set']);
});
test('a kind of card, in the words people use', () => {
  assert.equal(names(find('gold cards')).kinds[0], 'gold');
  assert.equal(names(find('all the gold stars')).kinds[0], 'gold-star');
  assert.equal(names(find('illustration rares')).kinds[0], 'illustration-rare');
  assert.equal(names(find('specialist illustration rares')).kinds[0], 'special-illustration-rare');
  assert.equal(names(find('SIR')).kinds[0], 'special-illustration-rare');
  assert.equal(names(find('first edition')).kinds[0], 'first-edition');
  assert.equal(names(find('pokeball')).kinds[0], 'poke-ball-pattern');
});
test('two things at once', () => {
  const [first] = find('gold charizard').pairs;
  assert.deepEqual([first.kind.slug, first.pokemon.name, first.cards], ['gold', 'Charizard', 3]);
  assert.deepEqual(find('evolving skies alt art').pairs.map(x => [x.kind.slug, x.set.name]), [['alt-art', 'Evolving Skies']]);
  assert.equal(find('gold mewtwo').pairs.length, 0);
});
test('small mistakes still lead somewhere', () => {
  const r = find('Delta Rain');
  assert.equal(r.close, true);
  assert.equal(names(r).sets[0], 'Delta Reign');
  assert.equal(names(find('charzard')).pokemon[0], 'Charizard');
  assert.equal(names(find('evolving skys')).sets[0], 'Evolving Skies');
  assert.deepEqual(names(find('xyzzyq')), { kinds: [], sets: [], pokemon: [] });
  assert.equal(find('the cards'), null);
});

test('card types in all their spellings', () => {
  assert.equal(readType('Trainer — Item').kind, 'Item');
  assert.equal(readType('Pokemon Tool').kind, 'Tool');
  assert.deepEqual(readType('Lighnting'), { kind: 'Pokémon', types: ['Lightning'] });
  assert.deepEqual(readType('Fighting/Darkness').types, ['Fighting', 'Darkness']);
  assert.equal(readType('Energy', 'Fire Energy').kind, 'Basic Energy');
  assert.equal(readType('Energy', 'Double Colorless Energy').kind, 'Special Energy');
});
test('tags from a card', () => {
  const finish = { gold: new Set([1]), rainbow: new Set(), metal: new Set() };
  const card = o => ({ base: '', titles: [], rarity: '', kind: 'Pokémon', types: [], no: '1', of: '100', group: '', d: 202001, forms: [''], pokemon: true, pid: 9, finish, printing: 'Holofoil', variant: '', version: { pid: 9, rarity: '', group: '' }, ...o });
  const has = (o, tag) => tagsOf(card(o)).includes(tag);
  assert.ok(has({ base: 'Rayquaza Star', rarity: 'Ultra Rare', d: 200502, no: '107', of: '107' }, 'gold-star'));
  assert.ok(!has({ base: 'Latios Prism Star', d: 201808 }, 'gold-star'));
  assert.ok(has({ pid: 1 }, 'gold') && !has({}, 'gold'));
  assert.ok(has({ base: 'Pikachu & Zekrom GX' }, 'tag-team') && has({ base: 'Pikachu & Zekrom GX' }, 'gx'));
  assert.ok(has({ no: '101' }, 'secret-rare') && !has({ no: '100' }, 'secret-rare') && !has({ no: 'TG12', of: 'TG30' }, 'secret-rare'));
  assert.ok(has({ base: 'Charizard ex' }, 'ex') && !has({ base: 'Charizard EX' }, 'ex') && has({ base: 'Charizard EX' }, 'ex-old'));
  assert.ok(has({ rarity: 'Ultra Rare', d: 202303 }, 'full-art') && !has({ rarity: 'Ultra Rare', d: 202001 }, 'full-art'));
  assert.ok(has({ printing: 'Reverse Holofoil' }, 'reverse-holo') && !has({ printing: 'Reverse Holofoil' }, 'holo'));
});
test('every card title is found, and typed carelessly too', () => {
  const search = makeSearch({ pokemon: [p(6, 'Charizard')], sets: [], kinds: TAGS, eras: ERAS, titles: [{ name: "Lillie's Determination", cards: 4 }, { name: 'Charizard ex', cards: 14 }, { name: 'Charizard EX', cards: 8 }, { name: 'Dark Charizard', cards: 2 }, { name: 'Fire Energy', cards: 53 }] }), titles = q => search(q).titles.map(t => t.name);
  assert.deepEqual(titles("lillie's determination"), ["Lillie's Determination"]);
  assert.deepEqual(titles('lilies determination'), ["Lillie's Determination"]);
  assert.deepEqual(titles('charizard'), ['Charizard ex', 'Charizard EX', 'Dark Charizard']);
  assert.deepEqual(titles('basic fire energy'), ['Fire Energy']);
});
test('a single card by its title with a set or a number', () => {
  const sets = [{ name: 'Base Set', code: 'BS', d: 199901 }, { name: 'Evolving Skies', code: 'SWSH07 EVS', d: 202108 }, { name: '151', code: 'SV MEW', d: 202309 }];
  const cards = makeCardSearch({ sets, titles: [{ key: 'p=charizard', name: 'Charizard' }, { key: 'n=umbreon-vmax', name: 'Umbreon VMAX' }, { key: 'p=mew', name: 'Mew' }, { key: 'n=dark-charizard', name: 'Dark Charizard' }], cards: ['0.4/102', '1.095/203,1.215/203', '2.151/165', '0.4/82'] });
  const got = q => cards(q).map(c => `${c.key} ${sets[c.set].name} ${c.no}`);
  assert.deepEqual(got('charizard 4/102'), ['p=charizard Base Set 4/102']);
  assert.deepEqual(got('charizard 4'), ['p=charizard Base Set 4/102', 'n=dark-charizard Base Set 4/82']);
  assert.deepEqual(got('umbreon evolving skies'), ['n=umbreon-vmax Evolving Skies 095/203', 'n=umbreon-vmax Evolving Skies 215/203']);
  assert.deepEqual(got('umbreon vmax evs 95'), ['n=umbreon-vmax Evolving Skies 095/203']);
  assert.deepEqual(got('mew 151'), ['p=mew 151 151/165']);
  assert.deepEqual(got('charizard'), []);
  assert.deepEqual(makeCardSearch({ sets, titles: [{ key: 'n=shining-genesect', name: 'Shining Genesect' }], cards: ['0.9/73'] })('gen 9'), []);
});
test('the corner of a card as a phone reads it', () => {
  const sets = [{ name: '151', code: 'SV MEW', d: 202309 }, { name: 'Chilling Reign', code: 'SWSH06 CRE', d: 202106 }, { name: 'Scarlet & Violet Base Set', code: 'SV01 SVI', d: 202303 }, { name: 'Scarlet & Violet Promos', code: 'SVP', d: 202301 }, { name: 'Neo Genesis', code: 'N1', d: 200012 }];
  const cards = makeCardSearch({ sets, titles: [{ key: 'n=charizard-ex', name: 'Charizard ex' }, { key: 'n=volcanion-v', name: 'Volcanion V' }, { key: 'p=toedscool', name: 'Toedscool' }, { key: 'p=pikachu', name: 'Pikachu' }, { key: 'p=lugia', name: 'Lugia' }, { key: 'p=typhlosion', name: 'Typhlosion' }], cards: ['0.199/165', '1.025/198', '2.25/198', '3.85', '4.9/111', '4.10/111'] });
  const got = q => cards(q).map(c => `${c.name} ${c.no}`);
  for (const q of ['MEW EN 199/165', '199/165 ★★', 'MEWEN 199/165', '©2023 Pokémon / Nintendo / Creatures 199/165', 'Charizard ex HP 330 MEW EN I99/165']) assert.deepEqual(got(q), ['Charizard ex 199/165'], q);
  assert.deepEqual(got('025/198 C').sort(), ['Toedscool 25/198', 'Volcanion V 025/198']); // two sets of 198 cards: both
  for (const q of ['SVI EN 025/198 ●', 'svi en O25/198', 'Toedscool 025/198 C']) assert.deepEqual(got(q), ['Toedscool 25/198'], q);
  for (const q of ['SVP EN 085', 'SVPEN 085 ★', 'SVP 085 EN']) assert.deepEqual(got(q), ['Pikachu 85'], q);
  assert.deepEqual(got('lugia 9/111'), ['Lugia 9/111']);
  assert.deepEqual(got('lugia 10/111'), []); // another card's number: not what was meant
  assert.deepEqual(got('999/999 ★'), []);
  // On the way to "charizard ex 199": "ex 9" isn't a corner, so no other card with a 9 comes first. Neither is "star 25".
  const more = makeCardSearch({ sets: [...sets, { name: 'Ruby & Sapphire', code: 'EX1 RS', d: 200306 }], titles: [{ key: 'p=exeggcute', name: 'Exeggcute' }, { key: 'p=staryu', name: 'Starmie' }], cards: ['0.1/108', '1.25/64'] });
  for (const q of ['charizard ex 1', 'gardevoir ex 1', 'black star 25']) assert.deepEqual(more(q), [], q);
});
test('only "pokemon": the binders with all of them', () => {
  const c = (slug, name) => ({ slug, name, cards: 100, words: '' }), search = makeSearch({ pokemon: [p(6, 'Charizard')], sets: [], kinds: TAGS, eras: ERAS, titles: [{ slug: 'pokedex', name: 'Pokédex', cards: 4 }], collections: [c('kanto-pokedex', 'Kanto Pokédex'), c('winter', 'Winter')] });
  for (const q of ['pokemon', 'Pokémon', 'all pokemon', 'all cards']) assert.deepEqual(search(q).top.map(x => x.item.name), ['Kanto Pokédex'], q); assert.ok(search('pokedex').titles.length); assert.equal(search('the'), null);
});
