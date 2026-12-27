// The second address of a scan: only where Scrydex is confirmed to have the same card. And what a new generation of Pokémon and a new rarity bring along.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { renamer } from '../build/addresses.js';
import { buildCollections } from '../build/collections.js';
import { lastGood } from '../build/health.js';
import { forgetSites, load, pace } from '../build/net.js';
import { pictureCheck } from '../build/sources.js';
import { loadSpecies } from '../build/species.js';
import { addRarities, TAGS, tagsOf } from '../build/tags.js';
import { addTwins, codesOf, gather, readTwins, secondJs, spread, twinsFile } from '../build/twins.js';
import * as second from '../web/second.js';

const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'twins-')), quiet = () => {}, ago = days => new Date(Date.now() - days * 24 * 3_600_000).toISOString().slice(0, 10);
const put = (dir, file, data) => { fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); fs.writeFileSync(path.join(dir, file), JSON.stringify(data)); };
pace.times = 0;
beforeEach(() => forgetSites());

const no3 = n => String(n).padStart(3, '0'), NAMES = ['Riolu', 'Lucario', 'Machop', 'Machoke', 'Machamp', 'Gible', 'Gabite', 'Garchomp'], nameOf = n => NAMES[n % NAMES.length];
const pocket = (n, o = {}) => ({ name: `${nameOf(n)} ${n}`, no: `${n}/90`, d: 202702, img: `https://assets.tcgdex.net/en/me/me07/${no3(n)}`, ...o }), numbers = n => Array.from({ length: n }, (_, i) => i + 1);
const open = (list, set = 'me7', name = nameOf) => list.map(n => ({ set, no: String(n), name: name(n) }));
// Scrydex with these pictures; anything else is a card back. null: it's down.
function scrydex(there) {
  const asked = [];
  globalThis.fetch = async url => { if (there === null) throw new TypeError('fetch failed'); const id = url.match(/pokemon\/(.+)\/small$/)[1]; if (id !== 'none-0') asked.push(id); return new Response(null, { headers: { etag: there.has(id) ? id : 'card-back' } }); };
  return asked;
}
const site = (twins = {}) => { const root = folder(); put(root, 'site/twins.json', twins); return root; };
const run = (o, dir = folder()) => addTwins({ loads: pictureCheck({ dir, log: quiet }), dir, log: quiet, root: site(), ...o });
// What the browser would make of it, as in web/pictures.js.
async function browser(all, used) {
  const { SETS, GALLERY, NONE } = await import(`data:text/javascript,${encodeURIComponent(secondJs(all, used))}`);
  return src => { const [, set, n] = src.match(/net\/(.+)\/([^/]+)$/), code = /^[A-Z]/.test(n) && GALLERY[set] || SETS[set]; return !code || NONE[set]?.split(' ').includes(n) ? null : `${code}-${n.replace(/^0+(?=\d)/, '')}`; };
}
const twinsOf = async (all, pockets) => { const used = pockets.map(p => p.img), twin = await browser(all, used); return used.map(twin); };

test('numbers are kept short and come back the same', () => {
  const list = ['001', '002', '003', '010', '1', '2', '9', '10', '11', 'TG01', 'TG02', 'SM100', '15A1', '!', '%3F'];
  assert.equal(gather(list), '1-2 9 10-11 001-003 010 SM100 TG01-TG02 ! %3F 15A1');
  assert.deepEqual(spread(gather(list)).sort(), [...list].sort());
});

test('a new set gets its twins, a few dozen cards a day', async () => {
  const dir = folder(), root = site(), pockets = numbers(60).map(n => pocket(n)), ids = new Set(numbers(60).map(n => `me7-${n}`)), asked = scrydex(ids), go = () => addTwins({ pockets, cards: open(numbers(60)), loads: pictureCheck({ dir, log: quiet }), root, dir, log: quiet });
  let twins = await twinsOf(await go(), pockets);
  assert.equal(asked.length, 40); assert.deepEqual([twins[0], twins.at(-1), twins.filter(Boolean).length], ['me7-1', 'me7-60', 40], 'from all over the set first');
  twins = await twinsOf(await go(), pockets);
  assert.deepEqual([asked.length, twins.filter(Boolean).length], [60, 60], 'the rest the next day, and nothing twice');
  await go(); assert.equal(asked.length, 60);
  // Once a month it goes into the project; then the cache isn't needed any more.
  fs.writeFileSync(path.join(root, 'site/twins.json'), twinsFile({ root, dir }));
  assert.deepEqual(load(path.join(root, 'site/twins.json')), { 'en/me/me07': { me7: '001-060' } });
  assert.equal(twinsFile({ root, dir }), null, 'nothing new'); assert.deepEqual(codesOf(readTwins({ root })), { 'en/me/me07': 'me7' });
});

test('a set that’s only half there: the other half waits, and is asked for again after three days', async () => {
  const dir = folder(), pockets = numbers(10).map(n => pocket(n)), ids = new Set(numbers(5).map(n => `me7-${n}`)), asked = scrydex(ids), go = () => run({ pockets, cards: open(numbers(10)) }, dir);
  assert.deepEqual(await twinsOf(await go(), pockets), ['me7-1', 'me7-2', 'me7-3', 'me7-4', 'me7-5', null, null, null, null, null]);
  for (const n of numbers(10)) ids.add(`me7-${n}`);
  asked.length = 0; await go(); assert.equal(asked.length, 0, 'not on the same day');
  const book = load(path.join(dir, 'twins.json')); for (const x of Object.values(book.no)) x.last = ago(4); put(dir, 'twins.json', book);
  assert.equal((await twinsOf(await go(), pockets)).filter(Boolean).length, 10);
});

test('Scrydex has nothing of it yet: three looks, no twins', async () => {
  const pockets = numbers(50).map(n => pocket(n)), asked = scrydex(new Set());
  assert.equal((await twinsOf(await run({ pockets, cards: open(numbers(50)) }), pockets)).filter(Boolean).length, 0); assert.equal(asked.length, 3);
});

test('Scrydex is down: nothing is said about any picture, and what was known stays', async () => {
  const dir = folder(), root = site({ 'en/me/me07': { me7: '001-004' } }), pockets = numbers(8).map(n => pocket(n));
  scrydex(null);
  const all = await addTwins({ pockets, cards: open(numbers(8)), loads: pictureCheck({ dir, log: quiet }), root, dir, log: quiet });
  assert.deepEqual(await twinsOf(all, pockets), ['me7-1', 'me7-2', 'me7-3', 'me7-4', null, null, null, null]);
  assert.deepEqual(load(path.join(dir, 'twins.json')), { yes: {}, no: {} });
});

test('another card under the same number, or another set, is no twin', async () => {
  const all = new Set([...numbers(10).map(n => `me7-${n}`), ...numbers(10).map(n => `me6-${n}`)]), pockets = numbers(10).map(n => pocket(n));
  let asked = scrydex(all);
  const wrong = n => n === 4 || n === 9 ? 'Zubat' : nameOf(n);
  assert.deepEqual((await twinsOf(await run({ pockets, cards: open(numbers(10), 'me7', wrong) }), pockets)).map((t, i) => t ? '' : i + 1).filter(Boolean), [4, 9]);
  assert.ok(!asked.includes('me7-4'), 'it isn’t even asked for');
  asked = scrydex(all);
  assert.equal((await twinsOf(await run({ pockets, cards: open(numbers(10), 'me6', () => 'Zubat') }), pockets)).filter(Boolean).length, 0); assert.equal(asked.length, 0);
  assert.equal((await twinsOf(await run({ pockets, cards: [] }), pockets)).filter(Boolean).length, 0, 'without the open list nothing can be confirmed');
});

test('scans that show a stamped card there stay out, and a gallery has a set of its own', async () => {
  const pockets = [...numbers(6).map(n => pocket(n)), ...numbers(4).map(n => pocket(n, { no: `TG0${n}/TG04`, name: `${nameOf(n)} TG0${n}`, img: `https://assets.tcgdex.net/en/me/me07/TG0${n}` }))];
  scrydex(new Set([...numbers(6).map(n => `me7-${n}`), ...numbers(4).map(n => `me7tg-TG0${n}`)]));
  const cards = [...open(numbers(6)), ...numbers(4).map(n => ({ set: 'me7tg', no: `TG0${n}`, name: nameOf(n) }))];
  assert.deepEqual(await twinsOf(await run({ pockets, cards, root: site({ not: { 'en/me/me07': '003' } }) }), pockets), ['me7-1', 'me7-2', null, 'me7-4', 'me7-5', 'me7-6', 'me7tg-TG01', 'me7tg-TG02', 'me7tg-TG03', 'me7tg-TG04']);
});

test('web/second.js, for working on the pages, says what site/twins.json says', () => {
  const root = path.resolve(import.meta.dirname, '..'), all = readTwins({ root }), codes = codesOf(all);
  assert.ok(Object.keys(second.SETS).length >= 150);
  for (const [set, code] of Object.entries(second.SETS)) assert.equal(codes[set], code, set);
  for (const [set, code] of Object.entries(second.GALLERY)) assert.ok(all.get(set).has(code), set);
  for (const [set, text] of Object.entries(load(path.join(root, 'site/twins.json')).not)) for (const n of spread(text)) for (const there of all.get(set)?.values() ?? []) assert.ok(!there.has(n), `${set}/${n}`);
});

// ---------- A new generation, a new rarity, a renamed set ----------

const API = 'https://pokeapi.co/api/v2';
test('PokéAPI says which new Pokémon are legendary, and where they’re from', async () => {
  const at = id => ({ url: `${API}/pokemon-species/${id}/` }), one = (id, name, more) => ({ id, name: name.toLowerCase(), names: [{ language: { name: 'en' }, name }], generation: { url: `${API}/generation/10/` }, evolution_chain: { url: `${API}/evolution-chain/${id}/` }, ...more });
  const answers = { [`${API}/pokemon-species?limit=500&offset=1025`]: { results: [at(1026), at(1027)] }, [`${API}/pokemon-species/1026/`]: one(1026, 'Browt'), [`${API}/pokemon-species/1027/`]: one(1027, 'Tidalion', { is_legendary: true }),
    [`${API}/evolution-chain/1026/`]: { chain: { species: at(1026), evolves_to: [] } }, [`${API}/evolution-chain/1027/`]: { chain: { species: at(1027), evolves_to: [] } }, [`${API}/generation/10/`]: { main_region: { name: 'new-tide' } } };
  const get = async (known, dir = folder()) => { globalThis.fetch = async url => known[url] ? new Response(JSON.stringify(known[url])) : new Response('', { status: 404 }); return loadSpecies({ species: [{ id: 1025, slug: 'pecharunt', name: 'Pecharunt', gen: 9, line: 549 }], groups: [{ products: [{ name: 'Browt', ext: { Number: '1/90', HP: '60', 'Card Type': 'Grass' } }] }], dir, log: quiet }); };
  assert.deepEqual((await get(answers)).slice(1), [{ id: 1026, slug: 'browt', name: 'Browt', gen: 10, line: 550, region: 'New-Tide' }, { id: 1027, slug: 'tidalion', name: 'Tidalion', gen: 10, line: 551, rank: 'legendary', region: 'New-Tide' }]);
  delete answers[`${API}/generation/10/`]; assert.equal((await get(answers))[1].region, undefined, 'not a reason to wait');
});

test('a new region has its Pokédex and its starters, and its legendaries join the others', () => {
  const root = path.resolve(import.meta.dirname, '..'), species = load(path.join(root, 'site/species.json')).filter(s => s.gen < 10), old = species.length;
  const add = (id, name, line, o = {}) => species.push({ id, slug: name.toLowerCase(), name, gen: 10, line, region: 'Tidal', ...o });
  ['Aa', 'Bb', 'Cc'].forEach((n, i) => { for (const k of [1, 2, 3]) add(old + i * 3 + k, `${n}${k}`, 900 + i, k > 1 ? { from: old + i * 3 + k - 1 } : {}); }); add(old + 10, 'Big', 903, { rank: 'legendary' }); add(old + 11, 'Tiny', 904, { rank: 'baby' });
  const pockets = Array.from({ length: 11 }, (_, i) => ({ id: `${i}-n`, pid: i, gid: 7, grp: `7-${i}-${i}`, vo: 0, name: `X ${i}`, no: `${i}/90`, d: 202711, sp: [old + i + 1], tags: [], type: '', variant: '' })), sets = [{ slug: 'a', name: 'Winds & Waves', era: 'x', groups: [7], cards: pockets }];
  const by = list => new Map(buildCollections({ pockets, species: list, sets }).map(c => [c.slug, c]));
  // One card alone is no collection, so an older one stands next to each.
  pockets.push({ ...pockets[0], id: 'm-n', pid: 99, grp: '7-99-99', sp: [150] }, { ...pockets[0], id: 'p-n', pid: 98, grp: '7-98-98', sp: [172] });
  const c = by(species);
  assert.deepEqual([c.get('tidal-starters').name, c.get('tidal-starters').cards.length, c.get('tidal-starters').about], ['Tidal starters', 9, 'Aa1, Bb1 and Cc1 with everything they evolve into.']);
  assert.deepEqual([c.get('first-cards-tidal').name, c.get('first-cards-tidal').cards.length], ['Tidal Pokédex', 11]);
  assert.deepEqual([c.get('legendary-pokemon').cards.length, c.get('baby-pokemon').cards.length], [2, 2]);
  assert.equal(by(species.map(({ region, ...s }) => s)).get('first-cards-generation-10').name, 'Generation 10 Pokédex', 'until its name is known');
});

test('a rarity nobody has heard of gets a page', () => {
  const p = (Rarity, Number = '1/90') => ({ ext: { Rarity, Number } }), before = TAGS.length;
  addRarities([{ products: [p('Aurora Rare'), p('Aurora Rare'), p('Typo Rare'), p('Rare'), p('Box Set', undefined)] }]);
  assert.equal(TAGS.length, before, 'two cards could be a mistake');
  for (let i = 0; i < 2; i++) addRarities([{ products: [p('Aurora Rare'), p('Aurora Rare'), p('Aurora Rare'), p('Illustration Rare')] }]);
  assert.deepEqual([TAGS.length - before, TAGS.find(t => t.slug === 'aurora-rare')], [1, { slug: 'aurora-rare', name: 'Aurora rares', group: 'rare', words: '' }]);
  const card = rarity => ({ base: 'Gible', titles: [], rarity, types: [], kind: 'Pokémon', no: '1', of: '90', group: 'X', d: 202711, forms: [], pokemon: true, pid: 1, finish: Object.fromEntries(['gold', 'rainbow', 'metal', 'full', 'alt', 'shiny'].map(k => [k, new Set()])), version: { pid: 1, rarity, group: 'X' }, printing: '', variant: '' });
  assert.ok(tagsOf(card('Aurora Rare')).includes('aurora-rare')); assert.ok(!tagsOf(card('Rare')).includes('aurora-rare'));
});

test('our own lists follow a renamed set', () => {
  const now = renamer([{ slug: 'flowing-fists', was: ['me07'] }, { slug: 'other' }]);
  assert.deepEqual(['set=me07', 'set=me07&kind=gold', 'p=me07', 'set=other'].map(now), ['set=flowing-fists', 'set=flowing-fists&kind=gold', 'p=me07', 'set=other']);
});

test('without a cache, the older addresses come from the site', async () => {
  const live = 'https://someone.github.io/binder/', answers = { 'api/health.json': { pockets: 5 }, 'data/pokemon.json': { pokemon: [] }, 'data/shelves.json': { sets: [{ slug: 'new', was: ['old'], groups: [7], cover: [] }] } };
  globalThis.fetch = async url => new Response(JSON.stringify(answers[url.slice(live.length)]));
  assert.deepEqual((await lastGood({ dir: folder(), live, log: quiet })).addresses, [{ slug: 'new', was: ['old'], groups: [7] }]);
});
