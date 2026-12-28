import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { buildCollections, GROUPS } from '../build/collections.js';

const json = p => JSON.parse(fs.readFileSync(new URL(`../site/${p}`, import.meta.url), 'utf8'));
const lists = json('collections.json'), species = json('species.json');
let pid = 1;
const card = (gid, no, name, o = {}) => { const id = o.pid ?? pid++; return { id: `${id}-h`, pid: id, gid, grp: `${gid}-${no}-${id}`, vo: 0, name: `${name} ${no.split('/')[0]}`, no, set: `Set ${gid}`, d: 202001, sp: [], tags: [], type: '', variant: '', price: 1, ...o }; };
const set = (id, name, era, cards, o = {}) => ({ slug: name.toLowerCase().replace(/\W+/g, '-'), name, era, groups: [id], cards, ...o });
const build = (pockets, sets = [], o = {}) => new Map(buildCollections({ pockets, species, sets, ...o }).map(c => [c.slug, c]));
const names = c => c?.cards.map(x => x.name);

test('the lists name real Pokémon, sets by number and cards by product, and nothing twice', () => {
  const known = new Set(species.map(s => s.slug));
  for (const l of lists.pokemon) { assert.deepEqual(l.pokemon.filter(s => !known.has(s.split(':')[0])), [], l.slug); assert.equal(new Set(l.pokemon).size, l.pokemon.length, l.slug); }
  for (const l of lists.cards) assert.ok(Object.entries(l.cards).every(([k, v]) => /^\d+$/.test(k) && /, /.test(v)), l.slug);
  for (const l of [...lists.series, ...lists.pokemon, ...lists.cards]) { assert.ok(GROUPS.includes(l.group), l.slug); assert.match(l.about, /\.$/); }
});
test('the starters of every region are three families of three', () => {
  const by = new Map(species.map(s => [s.slug, s]));
  for (const l of lists.pokemon.filter(x => x.slug.endsWith('-starters'))) assert.deepEqual([l.pokemon.length, new Set(l.pokemon.map(s => by.get(s).line)).size, new Set(l.pokemon.map(s => by.get(s).gen)).size], [9, 3, 1], l.slug);
});
test('a series is its sets one after the other, in their own order', () => {
  const old = [card(604, '1/102', 'Alakazam', { d: 199901 }), card(604, '2/102', 'Blastoise', { d: 199901 })], aqua = [card(1397, '1/147', 'Ampharos', { d: 200301 })], sky = [card(1372, '1/144', 'Aerodactyl', { d: 200305 })], late = [card(1393, '1/109', 'Aggron', { d: 200306 })];
  const c = build([...old, ...aqua, ...sky, ...late], [set(604, 'Base Set', 'original-series', old), set(1397, 'Aquapolis', 'original-series', aqua), set(1372, 'Skyridge', 'original-series', sky), set(1393, 'Ruby & Sapphire', 'ex', late), set(1840, 'Deck Exclusives', 'original-series', [card(1840, '9/99', 'Extra', { d: 199901 })], { mixed: true })]);
  assert.deepEqual(names(c.get('wizards-of-the-coast-era')), ['Alakazam 1', 'Blastoise 2', 'Ampharos 1', 'Aerodactyl 1']);
  assert.deepEqual(names(c.get('e-reader-series')), ['Ampharos 1', 'Aerodactyl 1']);
  // One card is no collection.
  assert.ok(!c.has('ex-series'));
});
test('Black Star Promos are the numbered promos of an era, not those of a restaurant', () => {
  const sets = ['SM Promos', 'Scarlet & Violet Promos', "McDonald's Promos 2019", 'Burger King Promos'].map((n, i) => set(9000 + i, n, 'sun-moon', [card(9000 + i, `${i + 1}`, n)]));
  assert.deepEqual(names(build(sets.flatMap(s => s.cards), sets).get('black-star-promos')), ['SM Promos 1', 'Scarlet & Violet Promos 2']);
});
test('what a rule can tell', () => {
  const c = build([
    card(1372, '146/144', 'Charizard', { sp: [6], d: 200305 }), card(1397, '149/147', 'Lugia', { sp: [249], d: 200301 }), card(1397, '147/147', 'Rainbow Energy', { d: 200301 }), card(1372, '39/144', 'Charizard', { sp: [6], d: 200305 }),
    card(1406, '7/127', 'Dialga G', { sp: [483], d: 200902 }), card(1384, '143/147', 'Charizard G LV.X', { sp: [6], d: 200908 }), card(1434, '3/75', 'Unown C', { sp: [201], d: 200106 }),
    card(2594, 'SV1/SV94', 'Scyther', { sp: [123], d: 201908 }), card(2594, 'SV49/SV94', 'Charizard GX', { sp: [6], d: 201908 }), card(23353, '131/91', 'Pikachu', { sp: [25], d: 202401, type: 'Shiny Rare' }),
    card(24722, '24/128', 'Pikachu', { sp: [25], d: 202609, type: 'Pikachu Rare' }), card(24722, '23/128', 'Pikachu', { sp: [25], d: 202609, type: 'Pikachu Rare' }), card(24722, '149/128', 'Pikachu ex', { sp: [25], d: 202609, type: 'Special Illustration Rare' }),
    card(1418, '25/53', 'Flying Pikachu', { sp: [25], d: 200102 }), card(2867, '8/25', 'Surfing Pikachu V', { sp: [25], d: 202110 }),
    card(2377, '195/181', 'Erika', { tags: ['supporter', 'trainer', 'full-art'], d: 201902 }), card(2377, '196/181', 'Judge', { tags: ['supporter', 'trainer', 'full-art'], d: 201902 }), card(2377, '133/181', 'Erika', { tags: ['supporter', 'trainer'], d: 201902 }),
    card(2374, '1/9', 'Eevee', { variant: 'GameStop exclusive' }), card(2374, '2/9', 'Eevee', { variant: 'Cosmos holo · EB Games exclusive' }), card(2374, '3/9', 'Eevee', { variant: 'Best Buy exclusive' }),
  ]);
  assert.deepEqual(names(c.get('crystal-pokemon')), ['Lugia 149', 'Charizard 146']);
  assert.deepEqual(names(c.get('pokemon-sp')), ['Dialga G 7', 'Charizard G LV.X 143']);
  assert.deepEqual(names(c.get('baby-shinies')), ['Scyther SV1', 'Pikachu 131']);
  assert.deepEqual(names(c.get('hidden-fates-shiny-vault')), ['Scyther SV1', 'Charizard GX SV49']);
  assert.deepEqual(names(c.get('30th-celebration-pikachu')), ['Pikachu 23', 'Pikachu 24']);
  assert.deepEqual(names(c.get('surfing-and-flying-pikachu')), ['Flying Pikachu 25', 'Surfing Pikachu V 8']);
  assert.deepEqual(names(c.get('full-art-supporters')), ['Erika 195', 'Judge 196']);
  assert.deepEqual(names(c.get('gamestop-and-eb-games')), ['Eevee 1', 'Eevee 2']);
});
test('Tera Pokémon come from the card’s text, with every version of the card', () => {
  const a = card(23228, '125/197', 'Charizard ex', { sp: [6] }), b = card(23228, '54/197', 'Greninja ex', { sp: [658] }), stamped = { ...a, id: 'x', pid: 99999, gid: 2374, vo: 9, variant: 'Stamped' }, plain = card(23228, '1/197', 'Oddish', { sp: [43] });
  const facts = { 23228: { [a.pid]: { sub: ['ex', 'Tera'] }, [b.pid]: { sub: ['Tera'] }, [plain.pid]: { sub: ['Basic'] } } };
  assert.deepEqual(build([a, b, stamped, plain], [], { facts }).get('tera-pokemon').cards.map(c => c.id), [b.id, a.id, 'x']);
  assert.ok(!build([a, b]).has('tera-pokemon'));
});
test('groups of Pokémon take every card one of them is on', () => {
  const c = build([card(1, '3/9', 'Pikachu & Zekrom GX', { sp: [25, 644] }), card(1, '2/9', 'Reshiram', { sp: [643] }), card(1, '1/9', 'Pikachu', { sp: [25] })]);
  assert.deepEqual(names(c.get('reshiram-zekrom-kyurem')), ['Reshiram 2', 'Pikachu & Zekrom GX 3']);
  // Some are of the type only in one form.
  const g = build([card(1, '1/9', 'Marowak', { sp: [105], forms: [''] }), card(1, '2/9', 'Alolan Marowak', { sp: [105], forms: ['Alolan'] }), card(1, '3/9', 'Gengar & Mimikyu GX', { sp: [94, 778], forms: ['', ''] })]);
  assert.deepEqual(names(g.get('ghost-pokemon')), ['Alolan Marowak 2', 'Gengar & Mimikyu GX 3']);
});
test('character cards go on with new sets', () => {
  const c = build([card(3020, 'TG01/TG30', 'Flareon', { sp: [136] }), card(3020, 'TG29/TG30', 'Urshifu VMAX', { sp: [892] }), card(3020, 'TG24/TG30', "Acerola's Premonition"), card(99999, '183/159', "N's Reshiram", { sp: [643], tags: ['owned', 'illustration-rare'], d: 202801 }), card(99999, '12/159', "N's Reshiram", { sp: [643], tags: ['owned'], d: 202801 })]);
  assert.deepEqual(names(c.get('pokemon-with-trainers')), ['Flareon TG01', "N's Reshiram 183"]);
  // Since 2025 the full arts and gold cards of Trainers' Pokémon show both, too. Those of 2004 don't.
  const later = build([card(9, '175/159', "N's Zoroark ex", { sp: [571], tags: ['owned', 'full-art'], d: 202503 }), card(9, '189/159', "N's Zoroark ex", { sp: [571], tags: ['owned', 'gold'], d: 202503 }), card(9, '98/159', "N's Zoroark ex", { sp: [571], tags: ['owned', 'double-rare'], d: 202503 }), card(8, '99/109', "Rocket's Mewtwo ex", { sp: [150], tags: ['owned', 'ultra-rare', 'full-art'], d: 200411 })]);
  assert.deepEqual(names(later.get('pokemon-with-trainers')), ["N's Zoroark ex 175", "N's Zoroark ex 189"]);
});
test('the first card of each Pokémon: from a regular set, its own before a shared one, in Pokédex order', () => {
  const promo = card(1418, '1/53', 'Ivysaur', { sp: [2], d: 199901 }), shared = card(604, '3/102', 'Bulbasaur & Ivysaur', { sp: [1, 2], d: 199901 }), ivy = card(604, '30/102', 'Ivysaur', { sp: [2], d: 199901 }), first = { ...ivy, id: 'first', vo: 3 }, bulba = card(635, '44/64', 'Bulbasaur', { sp: [1], d: 199906 }), later = card(635, '45/64', 'Bulbasaur', { sp: [1], d: 199906 });
  const only = card(1418, '7/53', 'Venusaur', { sp: [3], d: 200003 }), all = [promo, shared, ivy, first, bulba, later, only];
  const c = build(all, [set(604, 'Base Set', 'original-series', [shared, ivy, first]), set(635, 'Jungle', 'original-series', [bulba, later]), set(1418, 'Wizards Black Star Promos', 'original-series', [promo, only])]);
  assert.deepEqual(c.get('first-cards-kanto').cards.map(x => x.id), [bulba.id, ivy.id, only.id]);
  assert.deepEqual(c.get('first-cards').cards.map(x => x.id), c.get('first-cards-kanto').cards.map(x => x.id));
});
test('nicknames: a binder’s address, or a Pokémon or set with a kind of card, and names with commas between', () => {
  for (const [key, names] of Object.entries(json('words.json'))) { assert.match(key, /^(p|set|kind|artist|t|c)=[^=&]+$|^(p|set)=[^=&]+&kind=[^=&]+$/, key); assert.ok(names.split(',').every(n => n.trim()), key); }
});
