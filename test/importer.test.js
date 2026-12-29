import assert from 'node:assert/strict';
import test from 'node:test';
import { cellsOf, matchList, printOf, readList, textOf } from '../web/importer.js';

const cards = { 'obsidian-flames': [{ id: '501-n', pid: 501, name: 'Pidgeot ex', no: '164/197' }, { id: '502-n', pid: 502, name: 'Charmander', no: '026/197' }, { id: '502-r', pid: 502, name: 'Charmander', no: '026/197' }], jungle: [{ id: '601-1h', pid: 601, name: 'Clefable 1', no: '1/64' }, { id: '601-uh', pid: 601, name: 'Clefable 1', no: '1/64' }, { id: '602-1', pid: 602, name: 'Clefable 17', no: '17/64' }, { id: '602-u', pid: 602, name: 'Clefable 17', no: '17/64' }], deoxys: [{ id: '701-h', pid: 701, name: 'Rayquaza ★', no: '107/107' }] };
const world = { all: { sets: Object.entries(cards).map(([slug, l]) => [slug, l.map(c => `${c.id}|1|2|`).join(';')]) }, sets: [{ slug: 'obsidian-flames', name: 'Obsidian Flames', code: 'OBF' }, { slug: 'jungle', name: 'Jungle', code: 'JU' }, { slug: 'deoxys', name: 'Deoxys', code: 'DX' }], cardsOf: async s => cards[s] };
const go = async text => { const { found, missing } = await matchList(readList(text).rows, world); return { ids: found.map(f => f.id), missing, guessed: found.filter(f => f.open).length }; };

test('cells: quotes, line breaks inside them, semicolons, tabs, and a first line that names the separator', () => {
  assert.deepEqual(cellsOf('\ufeffa,b\r\n"x, ""y""\nz",2\r\n\r\n'), [['a', 'b'], ['x, "y"\nz', '2']]); assert.deepEqual(cellsOf('a;b\n1,5;2'), [['a', 'b'], ['1,5', '2']]); assert.deepEqual(cellsOf('a\tb\n1\t2'), [['a', 'b'], ['1', '2']]); assert.deepEqual(cellsOf('sep=;\na;b,c'), [['a', 'b,c']]);
});
test('TCGplayer’s list: by product number and printing', async () => {
  const r = await go('Quantity,Name,Simple Name,Set,Card Number,Set Code,Printing,Condition,Language,Rarity,Product ID,SKU\n1,Charmander,Charmander,SV03: Obsidian Flames,026/197,OBF,Reverse Holofoil,Near Mint,English,Common,502,1\n2,Clefable (1),Clefable,Jungle,01/64,JU,1st Edition Holofoil,Near Mint,English,Holo Rare,601,2\n0,X,X,Jungle,17/64,JU,Normal,Near Mint,English,Rare,602,3\n1,Glurak,Glurak,Obsidian Flames,1/1,OBF,Normal,Near Mint,German,Rare,502,3');
  assert.deepEqual(r, { ids: ['502-r', '601-1h'], missing: [], guessed: 0 });
});
test('a list with set, number and name in other words', async () => {
  const r = await go('Portfolio Name,Category,Set,Product Name,Card Number,Rarity,Variance,Grade,Card Condition,Quantity\nMain,Pokemon,Obsidian Flames,Pidgeot ex,164/197,Double Rare,Holofoil,Ungraded,Near Mint,1\nMain,Pokemon,EX Deoxys,Rayquaza (Gold Star),107/107,Ultra Rare,Holofoil,Ungraded,Near Mint,1\nMain,Magic,Alpha,Lotus,1,Rare,Normal,Ungraded,Near Mint,1\nMain,Pokemon,Jungle,Clefable (17),17/64,Rare,Unlimited,Ungraded,Near Mint,3\nMain,Pokemon,Obsidian Flames,Obsidian Flames Booster Box,,,Normal,Ungraded,,1\nMain,Pokemon,No Such Set,Mew,5,Rare,Normal,Ungraded,,1');
  assert.deepEqual(r.ids.sort(), ['501-n', '602-u', '701-h']); assert.deepEqual(r.missing.map(m => m.why), ['set', 'card']); assert.equal(r.guessed, 0);
});
test('what the file leaves open is taken as the ordinary version, and counted', async () => { const r = await go('Name;Set;Number\nCharmander;Obsidian Flames;26'); assert.deepEqual(r, { ids: ['502-n'], missing: [], guessed: 1 }); });
test('a wrong name at the right number isn’t taken, and neither is a name two cards have', async () => { const r = await go('Name,Set,Number\nSnorlax,Jungle,17\nClefable,Jungle,'); assert.deepEqual(r.ids, []); assert.deepEqual(r.missing.map(m => m.why), ['card', 'several']); });
test('printings', () => { for (const [s, p] of [['Normal', 'n'], ['Holofoil', 'h'], ['Reverse Holofoil', 'r'], ['Reverse Holo', 'r'], ['1st Edition', '1'], ['1st Edition Holofoil', '1h'], ['Unlimited Holofoil', 'uh'], ['Unlimited', 'u'], ['Non-Holo', 'n'], ['foil', 'h'], ['', ''], ['Near Mint', '']]) assert.equal(printOf(s), p, s); });
test('something else isn’t a list of cards', () => { for (const x of ['', 'hello', '{"kind":"binder-collection"}', 'date,amount\n1,2', '<html><body>x</body></html>']) assert.equal(readList(x), null, x); });
test('numbers after a #, quantities with an x, and Japanese sets', async () => {
  const r = await go('product-name,console-name,quantity\nClefable [1st Edition] #17,Pokemon Jungle,x2\nCharmander #26,Pokemon Obsidian Flames,1\nClefable #17,Pokemon Japanese Jungle,1\nClefable #1,Pokemon Jungle,0'); assert.deepEqual(r.ids, ['602-1', '502-n']); assert.deepEqual(r.missing, []);
  assert.deepEqual(readList('Name,Set,Quantity\nA,B,0\nA,Japan,1').skipped, { empty: 1, games: 0, languages: 1 });
});
test('letters: a file as Excel saves it, on Windows, on a Mac and as Unicode Text; "=" in front of a number', async () => {
  const text = 'Name,Set,Number\r\nPokéNav,Jungle,88\r\nPokémon Breeder,Jungle,"=""076"""', world2 = { ...world, cardsOf: async () => [{ id: '801-n', pid: 801, name: 'PokéNav 88', no: '88/109' }, { id: '802-n', pid: 802, name: 'Pokémon Breeder 76', no: '76/102' }] };
  const two = s => { const b = new Uint8Array(s.length * 2); [...s].forEach((c, i) => { b[2 * i] = c.charCodeAt(0) & 255; b[2 * i + 1] = c.charCodeAt(0) >> 8; }); return b; }, turned = b => b.map((x, i) => b[i ^ 1]), one = (s, e) => Uint8Array.from(s, c => c === 'é' ? e : c.charCodeAt(0));
  const files = { 'utf-8': new TextEncoder().encode(text), 'utf-8 with a mark': new TextEncoder().encode('\ufeff' + text), Windows: one(text, 0xe9), Mac: one(text.replaceAll('\r\n', '\r'), 0x8e), 'Unicode Text': two('\ufeff' + text.replaceAll(',', '\t')), 'without a mark': two(text), 'the other way round': turned(two('\ufeff' + text)) };
  for (const [name, bytes] of Object.entries(files)) { const r = await matchList(readList(textOf(bytes.buffer)).rows, world2); assert.deepEqual(r.found.map(f => f.id), ['801-n', '802-n'], name); }
});
