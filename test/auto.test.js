// The site keeps itself: new sets, sources that fail, the gate before publishing, the issue, and the monthly save. No test asks a real site for anything.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { keepAddresses } from '../build/addresses.js';
import { groupKinds, insideOf } from '../build/catalog.js';
import { needed } from '../build/due.js';
import { addEras } from '../build/eras.js';
import { judge, lastGood, measure, problems, remarks } from '../build/health.js';
import { due, learned } from '../build/keep.js';
import { ask, askJson, forgetSites, load, pace } from '../build/net.js';
import { drawings, fillPictures, loadOpenList } from '../build/newsets.js';
import { report, verdict } from '../build/report.js';
import { loadPictures, loadProducts, pictureCheck } from '../build/sources.js';
import { loadSpecies } from '../build/species.js';

const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'auto-')), quiet = () => {}, DAY = 24 * 3_600_000, ago = days => new Date(Date.now() - days * DAY).toISOString();
const put = (dir, file, data) => { fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); fs.writeFileSync(path.join(dir, file), JSON.stringify(data)); };
pace.times = 0;
beforeEach(() => forgetSites());

// A made-up internet: address → answer, status, or a function. Anything else is not found.
function internet(answers) {
  const asked = [];
  globalThis.fetch = async (url, { method = 'GET' } = {}) => {
    asked.push(url);
    let a = answers[url] ?? answers['*'];
    if (typeof a === 'function') a = a(url);
    if (a === undefined) return new Response('', { status: 404 });
    if (a === 'down') throw new TypeError('fetch failed');
    if (typeof a === 'number') return new Response('', { status: a });
    if (a?.etag) return new Response(null, { headers: { etag: a.etag } });
    return new Response(method === 'HEAD' ? null : typeof a === 'string' ? a : JSON.stringify(a));
  };
  return asked;
}

// ---------- Asking ----------

test('tries again, and leaves a site alone once it has stopped answering', async () => {
  let n = 0;
  internet({ 'https://a.test/1': () => ++n < 3 ? 500 : { ok: 1 } });
  assert.deepEqual(await askJson('https://a.test/1'), { ok: 1 });
  const asked = internet({ '*': 'down' });
  for (let i = 0; i < 8; i++) await assert.rejects(ask(`https://b.test/${i}`, { tries: 2 }));
  assert.equal(asked.length, 10, 'five times two tries, then none');
  internet({ '*': '<html>Down for maintenance</html>' });
  await assert.rejects(askJson('https://c.test/'), /a web page instead of data/);
  await assert.rejects(ask('https://b.test/9'), /stopped answering/);
});

test('one at a time per site', async () => {
  let busy = 0, most = 0;
  globalThis.fetch = async () => { most = Math.max(most, ++busy); await new Promise(done => setImmediate(done)); busy--; return new Response('{}'); };
  await Promise.all(Array.from({ length: 5 }, (_, i) => ask(`https://a.test/${i}`)));
  assert.equal(most, 1);
  await Promise.all(Array.from({ length: 9 }, (_, i) => ask(`https://a.test/${i}`, { atOnce: 3 })));
  assert.equal(most, 3);
});

// ---------- Sources ----------

const cards = (n, pictures = n) => Array.from({ length: n }, (_, i) => ({ id: `sv01-${i}`, localId: String(i), name: 'Gible', ...(i < pictures && { image: 'x' }) }));
const INDEX = 'https://api.tcgdex.net/v2/en/cards';

test('the picture index: an answer that can’t be right leaves the older one, until it has said so for a week', async () => {
  const dir = folder(), old = () => put(dir, 'pictures.json', { fetched: ago(2), cards: cards(12_000) });
  for (const bad of ['down', 500, '<html>', [], cards(11_000), cards(12_000, 9_000), { data: [] }]) {
    old(); forgetSites(); internet({ [INDEX]: bad });
    assert.equal((await loadPictures({ dir, log: quiet })).filter(c => c.image).length, 12_000);
  }
  put(dir, 'pictures.json', { fetched: ago(2), doubt: ago(8), cards: cards(12_000) }); internet({ [INDEX]: cards(11_000) });
  assert.equal((await loadPictures({ dir, log: quiet })).length, 11_000);
  await assert.rejects(loadPictures({ dir: folder(), url: 'https://down.test/', log: quiet }), /no picture index/);
});

test('product lists: half a list, or another format, leaves the older one', async () => {
  const dir = folder(), product = i => ({ productId: i, name: `Gible ${i}`, extendedData: [{ name: 'Number', value: `${i}/20` }, { name: 'CardText', value: 'long' }] });
  let list = Array.from({ length: 20 }, (_, i) => product(i + 1));
  const feed = (modifiedOn, updated = ago(0)) => ({ cache: { updated, sets: [{ groupId: 7, name: 'Test', publishedOn: '2027-01-01T00:00:00', modifiedOn }], groups: {} }, results: async () => list });
  const ask = f => loadProducts({ feed: f, dir, log: quiet }).then(([g]) => g.products.length);
  assert.equal(await ask(feed('a')), 20);
  assert.deepEqual(load(path.join(dir, 'products.json'))[7].products[0], { id: 1, name: 'Gible 1', ext: { Number: '1/20' } });
  list = list.slice(0, 9); assert.equal(await ask(feed('b')), 20);
  list = [{ id: 1 }]; assert.equal(await ask(feed('c')), 20);
  list = Array.from({ length: 9 }, (_, i) => product(i + 1));
  assert.equal(await ask(feed('b', new Date(Date.now() + 8 * DAY).toISOString())), 9, 'believed after a week');
});

const BACK = { etag: 'card-back' }, REAL = { etag: 'real' };
test('Scrydex’s card back isn’t a picture, and no answer isn’t a “no”', async () => {
  internet({ 'https://images.scrydex.com/pokemon/none-0/small': BACK, 'https://images.scrydex.com/pokemon/me7-1/small': REAL, 'https://images.scrydex.com/pokemon/me7-2/small': BACK, 'https://assets.tcgdex.net/en/me/me07/001/low.webp': REAL, 'https://images.pokemontcg.io/a/1.png': 'down', 'https://images.pokemontcg.io/a/logo.png': 'down' });
  const dir = folder(), loads = pictureCheck({ dir, log: quiet });
  assert.deepEqual([await loads('https://images.scrydex.com/pokemon/me7-1/small'), await loads('https://images.scrydex.com/pokemon/me7-2/small')], [true, false]);
  assert.deepEqual([await loads('https://assets.tcgdex.net/en/me/me07/001'), await loads('https://assets.tcgdex.net/en/me/me07/002')], [true, false]);
  assert.deepEqual([await loads('https://images.pokemontcg.io/a/1.png'), await loads('https://images.pokemontcg.io/a/logo.png')], [true, false]);
  loads.save();
  assert.equal(load(path.join(dir, 'seen.json')).length, 2, 'only what was really seen is kept');
});

test('a picture site counts as gone after three days, and is back at once', async () => {
  const dir = folder(), pictures = Array.from({ length: 20 }, (_, i) => `https://images.pokemontcg.io/a/${i}.png`), check = async () => (await pictureCheck({ dir, log: quiet }).watch(pictures)).size;
  internet({ '*': 404 });
  assert.equal(await check(), 0); assert.equal(await check(), 0, 'twice on one day is one day');
  put(dir, 'hosts.json', { 'images.pokemontcg.io': [ago(2).slice(0, 10), ago(1).slice(0, 10)] });
  assert.equal(await check(), 1);
  internet({ '*': REAL });
  assert.equal(await check(), 0);
});

// ---------- New sets ----------

const pocket = (gid, no, name, o = {}) => ({ id: `${gid}${parseInt(no)}-n`, pid: +`${gid}${parseInt(no)}`, gid, grp: `${gid}-${no.split('/')[0]}-${gid}${parseInt(no)}`, name: `${name} ${no.split('/')[0]}`, no, d: +new Date().toISOString().slice(0, 7).replace('-', ''), sp: [1], tags: [], img: null, ...o });
test('a card gets the first picture that’s really there, and TCGdex’s own once it has one', async () => {
  const dir = folder(), groups = [{ id: 7, name: 'ME07: Flowing Fists', date: ago(10).slice(0, 10) }, { id: 8, name: "McDonald's Promos 2027", date: ago(10).slice(0, 10) }];
  const list = () => [...['Riolu', 'Lucario', 'Machop', 'Machoke', 'Machamp'].map((n, i) => pocket(7, `${i + 1}/90`, n)), pocket(8, '1/15', 'Pikachu')];
  const index = [...['Riolu', 'Lucario', 'Machop', 'Machoke', 'Machamp'].map((name, i) => ({ id: `me07-00${i + 1}`, localId: `00${i + 1}`, name })), { id: 'me06-001', localId: '001', name: 'Gible', image: 'https://assets.tcgdex.net/en/me/me06/001' }];
  const open = { cards: [[1, 'Riolu'], [2, 'Lucario'], [3, 'Machop'], [4, 'Zubat']].map(([no, name]) => ({ set: 'me7', no: String(no), name, image: `https://images.scrydex.com/pokemon/me7-${no}/small`, facts: {} })) };
  const world = { 'https://images.scrydex.com/pokemon/none-0/small': BACK, 'https://assets.tcgdex.net/en/me/me07/001/low.webp': REAL, 'https://images.scrydex.com/pokemon/me7-1/small': REAL, 'https://images.scrydex.com/pokemon/me7-2/small': REAL, 'https://images.scrydex.com/pokemon/me7-3/small': BACK, 'https://images.scrydex.com/pokemon/me7-4/small': REAL, 'https://images.scrydex.com/pokemon/mcd27-1/small': REAL };
  const run = async pockets => { await fillPictures({ pockets, groups, index, open, loads: pictureCheck({ dir, log: quiet }), dir, log: quiet }); return pockets.map(p => p.img); };
  internet(world);
  assert.deepEqual(await run(list()), ['https://assets.tcgdex.net/en/me/me07/001', 'https://images.scrydex.com/pokemon/me7-2/small', null, null, null, 'https://images.scrydex.com/pokemon/mcd27-1/small'], 'number 4 is another card there');
  // The next day TCGdex's index has a scan that isn't there yet, and one that is.
  const book = load(path.join(dir, 'filled.json')); for (const x of Object.values(book)) x.asked = ago(1).slice(0, 10); put(dir, 'filled.json', book);
  internet({ ...world, 'https://assets.tcgdex.net/en/me/me07/003/low.webp': REAL });
  const next = list(); next[2].img = 'https://assets.tcgdex.net/en/me/me07/003'; next[3].img = 'https://assets.tcgdex.net/en/me/me07/004'; next[4].img = '';
  assert.deepEqual((await run(next)).slice(1, 5), ['https://images.scrydex.com/pokemon/me7-2/small', 'https://assets.tcgdex.net/en/me/me07/003', null, ''], 'left out on purpose stays that way');
});

test('the open card list: only the sets that are new here, and never a reason to stop', async () => {
  const dir = folder(), LIST = 'https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master', date = ago(5).slice(0, 10), groups = [{ id: 7, name: 'ME07: Flowing Fists', date }, { id: 1, name: 'Base Set', date: '1999-01-09' }];
  const sets = [{ id: 'base1', name: 'Base', releaseDate: '1999/01/09' }, { id: 'me7', name: 'Flowing Fists', releaseDate: date.replaceAll('-', '/'), images: { logo: 'https://images.scrydex.com/pokemon/me7-logo/logo' } }];
  const asked = internet({ [`${LIST}/sets/en.json`]: sets, [`${LIST}/cards/en/me7.json`]: [{ number: '1', name: 'Riolu', supertype: 'Pokémon', subtypes: ['Basic'], images: { small: 'https://images.scrydex.com/pokemon/me7-1/small' }, artist: 'sowsow' }] });
  const open = await loadOpenList({ groups, dir, log: quiet });
  assert.deepEqual(open.cards.map(c => [c.set, c.no, c.name, c.facts.artist]), [['me7', '1', 'Riolu', 'sowsow']]);
  assert.deepEqual(drawings(open)({ name: 'Flowing Fists', d: +date.slice(0, 7).replace('-', '') }, 'logo'), ['https://images.scrydex.com/pokemon/me7-logo/logo']);
  await loadOpenList({ groups, dir, log: quiet });
  assert.equal(asked.length, 2, 'once a day');
  internet({ '*': '<html>' }); assert.deepEqual((await loadOpenList({ groups, dir: folder(), log: quiet })).cards, []);
});

test('a new series starts with its first set', () => {
  const eras = [{ from: 202509, name: 'Mega Evolution', slug: 'mega-evolution' }];
  const groups = [['WW01: Winds & Waves Coral Gallery', '2027-11-12'], ['WW01: Winds & Waves', '2027-11-12'], ['WW: Winds & Waves Promo', '2027-10-01'], ['ME09: Last One', '2027-12-01'], ['Trick or Trade 2027', '2027-12-01']].map(([name, date]) => ({ name, date }));
  const of = addEras(groups, eras);
  assert.deepEqual(eras.at(-1), { from: 202711, name: 'Winds & Waves', words: 'ww', slug: 'winds-waves' });
  assert.deepEqual(groups.map(of), ['winds-waves', 'winds-waves', 'winds-waves', 'mega-evolution', undefined]);
});

test('groups that nobody has sorted: stamped versions, reprints, or a set', () => {
  const p = (name, Number) => ({ id: 1, name, ext: { Number, Rarity: 'Rare', HP: '60' } }), names = ['Riolu', 'Lucario', 'Machop', 'Machoke', 'Machamp', 'Gible', 'Gabite', 'Garchomp'];
  const groups = [
    { id: 1, name: 'ME05: Pitch Black', date: '2026-07-17', products: names.map((n, i) => p(n, `${i + 1}/84`)) }, { id: 2, name: 'ME06: Delta Reign', date: '2026-11-06', products: names.map((n, i) => p(n, `${i + 11}/103`)) },
    { id: 3, name: 'Harvest Packs 2027', date: '2027-10-01', products: names.map((n, i) => p(`${n} (Harvest)`, i % 2 ? `${i + 1}/84` : `${i + 11}/103`)) }, { id: 4, name: 'ME09: Big Day', date: '2027-09-16', products: names.map((n, i) => p(n, `${i + 1}/120`)) },
    { id: 5, name: 'ME09: Big Day Classics', date: '2027-09-16', products: names.map((n, i) => p(n, i % 2 ? `${i + 1}/84` : `${i + 11}/103`)) },
  ];
  assert.deepEqual(insideOf(groups), { 5: 4 });
  const { versions, reprints } = groupKinds(groups);
  assert.deepEqual([[...versions], [...reprints]], [[3], [5]]);
});

test('new Pokémon come with their line, also a baby of an old one', async () => {
  const species = [{ id: 1024, slug: 'terapagos', name: 'Terapagos', gen: 9, line: 548 }, { id: 143, slug: 'snorlax', name: 'Snorlax', gen: 1, line: 72 }], API = 'https://pokeapi.co/api/v2', at = id => ({ url: `${API}/pokemon-species/${id}/` });
  const one = (id, name, from, chain) => ({ id, name: name.toLowerCase(), names: [{ language: { name: 'en' }, name }], generation: { url: `${API}/generation/10/` }, evolves_from_species: from && at(from), evolution_chain: { url: `${API}/evolution-chain/${chain}/` } });
  const answers = { [`${API}/pokemon-species?limit=500&offset=1024`]: { results: [at(1026), at(1027), at(1028)] }, [`${API}/pokemon-species/1026/`]: one(1026, 'Browt', null, 9), [`${API}/pokemon-species/1027/`]: one(1027, 'Browtwo', 1026, 9), [`${API}/pokemon-species/1028/`]: one(1028, 'Snorbaby', null, 5),
    [`${API}/evolution-chain/9/`]: { chain: { species: at(1026), evolves_to: [{ species: at(1027), evolves_to: [] }] } }, [`${API}/evolution-chain/5/`]: { chain: { species: at(1028), evolves_to: [{ species: at(143), evolves_to: [] }] } } };
  const groups = name => [{ products: [{ name, ext: { Number: '1/90', HP: '60', 'Card Type': 'Grass' } }] }], dir = folder();
  let asked = internet(answers);
  assert.equal(await loadSpecies({ species, groups: groups('Snorlax ex'), dir, log: quiet }).then(l => l.length), 2); assert.equal(asked.length, 0, 'nobody new, nobody asked');
  const got = new Map((await loadSpecies({ species, groups: groups('Browt'), dir, log: quiet })).map(s => [s.slug, s]));
  assert.deepEqual([got.get('browt'), got.get('browtwo')], [{ id: 1026, slug: 'browt', name: 'Browt', gen: 10, line: 549 }, { id: 1027, slug: 'browtwo', name: 'Browtwo', gen: 10, from: 1026, line: 549 }]);
  assert.deepEqual([got.get('snorbaby').line, got.get('snorlax').from], [72, 1028]);
  asked = internet({ '*': 'down' });
  assert.equal((await loadSpecies({ species, groups: groups('Browt'), dir, log: quiet })).length, 5, 'known from now on'); assert.equal(asked.length, 0);
  assert.equal((await loadSpecies({ species, groups: groups('Browt'), dir: folder(), log: quiet })).length, 2, 'and never a reason to stop');
});

test('a renamed set keeps its old address', () => {
  const dir = folder(), named = slug => [{ slug, groups: [7] }, { slug: 'other', groups: [8] }];
  assert.equal(keepAddresses({ sets: named('me07'), dir })[0].was, undefined);
  assert.deepEqual(keepAddresses({ sets: named('flowing-fists'), dir })[0].was, ['me07']);
  assert.deepEqual(keepAddresses({ sets: named('me07'), dir })[0].was, ['flowing-fists'], 'and back');
  assert.deepEqual(keepAddresses({ sets: named('new'), dir: folder(), online: [{ slug: 'old', was: ['older'], groups: [7] }] })[0].was, ['older', 'old'], 'without a cache, from the site');
});

// ---------- The gate ----------

const good = { pockets: 40_000, cards: 21_000, sets: 200, pictures: 39_800, priced: 39_500, pokemon: 1025, covers: 1220, artists: 25_000, bare: 280, value: 900_000, hosts: { 'images.pokemontcg.io': 1000 }, sizes: { 1: 100, 2: 100, 3: 100, 4: 5 } };
test('nothing clearly worse is published', () => {
  assert.deepEqual(problems(good, good), []);
  assert.deepEqual(problems({ ...good, pockets: 40_300, value: 950_000 }, good), []);
  for (const [k, n] of Object.entries({ pockets: 39_000, cards: 20_000, sets: 190, pictures: 38_000, priced: 30_000, pokemon: 900, covers: 900, artists: 20_000, bare: 5000, value: 90_000 })) assert.equal(problems({ ...good, [k]: n }, good).length, 1, k);
  assert.equal(problems({ ...good, value: 90_000_000 }, good).length, 1, 'prices in cents');
  assert.match(problems({ ...good, sizes: { 1: 10, 2: 10, 4: 5 } }, good)[0], /3 sets have lost/);
  // A little less every day adds up.
  assert.equal(problems(good, { ...good, high: { cards: 23_000 } }).length, 1);
  // Nothing to compare with.
  assert.deepEqual(problems(good, null), []); assert.ok(problems({ ...good, cards: 9000, value: 0 }, null).length === 2);
});

test('the measures are kept for the next build, but only of a good one', async () => {
  const dir = folder(), log = quiet, file = path.join(dir, 'health.json');
  judge({ now: good, dir, before: null, log });
  assert.throws(() => judge({ now: { ...good, cards: 10_000 }, dir, before: load(file), log }), e => /Not published/.test(e.message) && e.problems.length === 1);
  assert.equal((await lastGood({ dir, log })).cards, 21_000);
  judge({ now: { ...good, cards: 10_000 }, dir, before: load(file), accept: true, log });
  assert.deepEqual([load(file).cards, load(file).high.cards], [10_000, 10_000], 'someone said it’s right');
});

test('without a cache the site itself says how it was', async () => {
  const dir = folder(), site = 'https://someone.github.io/binder/', seen = 'https://assets.tcgdex.net/en/me/me06/001';
  internet({ [`${site}api/health.json`]: good, [`${site}data/pokemon.json`]: { pokemon: [{ img: seen }] }, [`${site}data/shelves.json`]: { sets: [{ cover: [seen], logo: 'https://images.scrydex.com/pokemon/me6-logo/logo' }] } });
  assert.equal((await lastGood({ dir, live: site, log: quiet })).cards, 21_000);
  assert.deepEqual(load(path.join(dir, 'seen.json')), [seen, 'https://images.scrydex.com/pokemon/me6-logo/logo']);
  internet({}); assert.equal(await lastGood({ dir: folder(), live: site, log: quiet }), null, 'the first time');
});

test('measuring', () => {
  const p = (id, o) => ({ id, gid: 1, grp: id.split('-')[0], price: 1, ...o });
  const m = measure({ pockets: [p('1-n', { img: 'https://assets.tcgdex.net/a' }), p('1-r', { price: null }), p('2', { price: 900, odd: 'high' })], shelves: { sets: [{ cover: ['x'] }, { cover: [] }] }, index: { pokemon: [{ cards: 1, img: 'x' }, { cards: 0 }] }, facts: { 1: { 1: { artist: 'sowsow' }, 2: {} } } });
  assert.deepEqual(m, { pockets: 3, cards: 2, sets: 2, pictures: 1, priced: 2, pokemon: 1, covers: 2, artists: 1, bare: 1, value: 1, hosts: { 'assets.tcgdex.net': 1 }, sizes: { 1: 3 } });
});

test('sources that have been silent for days are named', () => {
  const dir = folder(), prices = age => ({ age: () => age, cache: { updated: ago(age) } });
  put(dir, 'pictures.json', { fetched: ago(2) }); assert.deepEqual(remarks({ prices: prices(2), dir, now: good }), []);
  put(dir, 'pictures.json', { fetched: ago(9) }); put(dir, 'hosts.json', { 'images.pokemontcg.io': ['2027-03-02', '2027-03-03', '2027-03-04'], b: ['2027-03-04'] });
  assert.deepEqual(remarks({ prices: prices(5), dir, now: good }).map(r => r.split(' ')[0]), ['The', 'TCGdex’s', 'images.pokemontcg.io']);
  assert.equal(remarks({ prices: prices(5), dir, now: { hosts: {} } }).length, 2, 'every card has another picture');
});

// ---------- The workflow's helpers ----------

test('a run that had to wait publishes the newest commit, not the one it was started with', async () => {
  const { readFileSync } = await import('node:fs'), yml = readFileSync(new URL('../.github/workflows/site.yml', import.meta.url), 'utf8'), all = yml.split('uses: actions/checkout@').slice(1);
  assert.ok(all.length >= 4); for (const x of all) assert.match(x, /^v\d+\n +with: \{ ref: '\$\{\{ github\.ref \}\}' \}\n/);
  assert.match(yml, /concurrency:\n {2}group: pages\n {2}cancel-in-progress: false/);
});

test('the later runs of a day only build if the first one didn’t work', () => {
  const now = Date.parse('2027-02-02T01:41:00Z'), updated = '2027-02-01T20:05:00+0000', online = { built: '2027-02-01T21:30:00Z', asOf: '2027-02-01T20:05:00.000Z' };
  assert.equal(needed({ online, updated, now }), false);
  assert.equal(needed({ online: { built: '2027-01-31T21:30:00Z', asOf: '2027-01-31T20:05:00.000Z' }, updated, now }), true);
  assert.equal(needed({ online, updated: '2027-02-02T00:30:00+0000', now }), true, 'the prices came late');
  assert.equal(needed({ online, updated: null, now }), false); assert.equal(needed({ online: null, updated, now }), true);
  assert.equal(needed({ online, updated, now: now + 20 * 3_600_000 }), true, 'every day, even without new prices');
});

test('one issue: opened when it’s time, kept up to date, closed when all is well', async () => {
  const issues = [{ number: 1, title: 'Mine', body: 'I wrote <!-- site-watch --> too', user: { login: 'someone' } }], calls = [];
  const github = async (method, url, body) => {
    calls.push(`${method} ${url.replace(/\?.*/, '')}`);
    if (method === 'GET') return issues.filter(i => i.state !== 'closed');
    if (url.endsWith('/issues')) { if (body.assignees?.[0] === 'an-organization') throw new Error('HTTP 422'); issues.push({ number: issues.length + 1, user: { login: 'github-actions[bot]' }, ...body }); return issues.at(-1); }
    if (method === 'PATCH') Object.assign(issues.find(i => i.number === +url.split('/').at(-1)), body);
    return {};
  };
  const now = Date.parse('2027-02-05T21:30:00Z'), online = { built: '2027-02-05T01:00:00Z' }, say = v => report({ github, repo: 'a/b', owner: 'an-organization', result: verdict({ run: `run ${calls.length}`, now, ...v }), now });
  assert.equal(await say({ failed: true, online, why: { error: 'x' } }), 'nothing to say', 'a bad day is no news');
  online.built = '2027-02-03T21:30:00Z';
  assert.equal(await say({ failed: true, online, why: { error: 'Only 10 cards', worse: true } }), 'opened');
  assert.match(issues[1].body, /still since February 3, 2027[\s\S]*Only 10 cards[\s\S]*Publish even if/);
  assert.equal(await say({ failed: true, online, why: { error: 'Only 10 cards', worse: true } }), 'unchanged');
  assert.equal(await say({ failed: true, online, why: { error: 'HTTP 500' } }), 'updated');
  assert.equal(await say({ failed: false, online, notes: ['The prices are 5 days old.'] }), 'updated');
  assert.equal(issues[1].title, 'A source of the site has gone quiet');
  assert.equal(await say({ failed: false, online }), 'closed'); assert.equal(await say({ failed: false, online }), 'nothing to say');
  assert.deepEqual([issues[1].state, issues[0].state, issues.length], ['closed', undefined, 2]);
  assert.match(verdict({ failed: true, online: null, run: 'r' }).issue.title, /couldn’t be published/);
});

test('once a month, what was learned goes into the project', () => {
  const root = folder(), site = f => path.join('site', f), now = new Date('2027-05-03T21:30:00Z');
  put(root, site('facts/7.json'), { 71: { artist: 'sowsow', hp: 60 }, 72: { hp: 70 } }); put(root, site('facts/cardmarket.json'), { 71: 700 }); put(root, site('species.json'), [{ id: 1, slug: 'bulbasaur', name: 'Bulbasaur', gen: 1, line: 1 }]);
  put(root, 'cache/facts.json', { 71: { at: 'x', artist: 'Wrong' }, 72: { at: 'x', artist: 'Kouki Saitou', hp: 80, dex: [1], cm: { 72: 720, 79: 700 } }, 73: { at: 'x', artist: 'Too new' }, 74: { at: 'x', hp: 50 } });
  put(root, 'cache/species.json', { news: [{ id: 1026, slug: 'browt', name: 'Browt', gen: 10, line: 2 }] });
  const card = (n, d) => ({ grp: `7-${n}-7${n}`, d });
  put(root, 'dist/data/shelves.json', { asOf: '2027-05-03T20:05:00.000Z', sets: [{ slug: 'a', groups: [7], total: 12.6 }, { slug: 'm', groups: [8], total: 5, mixed: true }] }); put(root, 'dist/data/sets/a.json', { cards: [card(1, 202701), card(2, 202701), card(3, 202705), card(4, 202701)] }); put(root, 'dist/data/sets/m.json', { cards: [] });
  assert.equal(due({ root, now }), true);
  const { files, said } = learned({ root, now });
  assert.deepEqual(JSON.parse(files['site/facts/7.json']), { 71: { artist: 'sowsow', hp: 60 }, 72: { artist: 'Kouki Saitou', hp: 70 } }, 'what was checked stays');
  assert.deepEqual(JSON.parse(files['site/facts/cardmarket.json']), { 71: 700, 72: 720 });
  assert.deepEqual(JSON.parse(files['site/species.json']).map(s => s.slug), ['bulbasaur', 'browt']);
  assert.deepEqual(JSON.parse(files['site/history.json']).months, { '2027-05': { asOf: '2027-05-03', sets: { 7: 13 } } });
  assert.equal(said, 'artist and texts of 1 cards, 1 new Pokémon, what the sets cost in 2027-05');
  fs.writeFileSync(path.join(root, 'site/history.json'), files['site/history.json']);
  assert.equal(due({ root, now }), false); assert.equal(due({ root, now: new Date('2027-06-01T21:30:00Z') }), true);
});
