// What the pane next to an opened card shows: matching, text, the Cardmarket rules, and cards nobody knows yet.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { cardFinder, cardmarketIds, cleanText, euros, factFiles, loadFacts, loadPriceGuide, mainCards, nameKey, readPokemontcg, readTcgdex, readTcgplayer, sameName } from '../build/facts.js';

const quiet = () => {};
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'facts-'));
const pocket = (pid, name, no, more = {}) => ({ id: `${pid}-n`, pid, gid: 1, grp: `1-${no.split('/')[0]}-${pid}`, name: `${name} ${no.split('/')[0]}`, no, sp: [443], d: 202611, price: 10, ...more });
const site = files => {
  const root = folder();
  for (const [name, data] of Object.entries(files)) fs.writeFileSync(path.join(root, name), JSON.stringify(data));
  return root;
};

// A server that answers with these cards, and counts.
async function tcgdex(t, cards) {
  const asked = [];
  const server = http.createServer((req, res) => {
    const id = decodeURIComponent(req.url.slice(1));
    asked.push(id);
    if (!cards[id]) res.statusCode = 404;
    res.end(JSON.stringify(cards[id] ?? {}));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  return { url: `http://127.0.0.1:${server.address().port}/`, asked };
}

test('titles that mean the same card', () => {
  const same = [
    ['Celebi Prism Star', 'Celebi ◇'], ['Mew Star δ', 'Mew ☆ δ'], ['Garchomp LV.X', 'Garchomp'], ['Heat R Energy', 'Heat Fire Energy'], ['Unit Energy GRW', 'Unit Energy GrassFireWater'], ['Unown', 'Unown J'],
    ['M Charizard EX', 'M Charizard-EX'], ['Basic Grass Energy', 'Grass Energy'], ['Imposter Professor Oak', 'Impostor Professor Oak'], ['Miracle Sphere Alpha', 'Miracle Sphere α'], ['Pokedex', 'Pokédex HANDY910is'],
    ["Professor's Research [Professor Magnolia]", "Professor's Research"],
  ];
  for (const [a, b] of same) assert.ok(sameName(a, b), `${a} = ${b}`);
  for (const [a, b] of [['Mew', 'Mewtwo'], ['Pichu', 'Pikachu'], ['Gible', 'Gabite'], ['Raichu', 'Pikachu']]) assert.ok(!sameName(a, b), `${a} ≠ ${b}`);
  assert.equal(nameKey('Flabébé'), 'flabebe');
});

test('a card needs its set, its number and its name', () => {
  const pockets = [pocket(1, 'Gible', '5/50'), pocket(2, 'Gabite', '6/50'), pocket(3, 'Garchomp', '7/50'), pocket(4, 'Bagon', '8/50')];
  const source = [['a', '005', 'Gible'], ['a', '006', 'Gabite'], ['a', '007', 'Garchomp'], ['a', '008', 'Shelgon'], ['b', '5', 'Gible'], ['b', '6', 'Trapinch']].map(([set, no, name]) => ({ set, no, name }));
  const mains = mainCards(pockets), find = cardFinder(mains, source);
  assert.deepEqual([...find.sets.get(1)], ['a']);
  assert.deepEqual(find(mains.get(1)).map(c => c.set), ['a']);
  assert.deepEqual(find(mains.get(4)), [], 'same set and number, another name');
  assert.deepEqual(cardFinder(mains, source, { 1: ['b'] })(mains.get(2)), [], 'a settled set is the only one that counts');
  assert.equal(cardFinder(mains, source, { 9: ['a'] }).sets.get(1).size, 0, 'a set that belongs to another group is taken');
});

test('a card from an "other" group is found by the set size on it, if that says enough', () => {
  const mains = mainCards([pocket(1, 'Blacksmith', '88a/106', { sp: [] }), pocket(2, 'Pikachu', '4/15')]);
  const find = cardFinder(mains, [{ set: 'x', no: '88a', name: 'Blacksmith' }, { set: 'y', no: '88a', name: 'Blacksmith' }, { set: 'z', no: '4', name: 'Pikachu' }], {}, { x: 106, y: 90, z: 15 });
  assert.deepEqual(find(mains.get(1)).map(c => c.set), ['x']);
  assert.deepEqual(find(mains.get(2)), []);
});

test('text comes out as printed', () => {
  assert.equal(cleanText('  \uFEFFThis Pokemon digs a funnel- shaped\n nest.  It\'s "home." '), 'This Pokémon digs a funnel-shaped nest. It’s “home.”');
  assert.equal(cleanText("MACHOKE's boundless power is very dangerous."), 'Machoke’s boundless power is very dangerous.');
  assert.equal(cleanText('It swims at 75 mph and is known as'), '', 'cut short');
  assert.equal(cleanText('Your Birthdate: ______________'), '');
  assert.equal(cleanText(undefined), '');
});

test('both sources read the same way', () => {
  const a = readPokemontcg({ supertype: 'Pokémon', subtypes: ['Stage 1', 'TAG TEAM'], hp: '120', types: ['Grass'], artist: 'Illus. & Direc. The Pokémon Company Art Team', flavorText: 'It lives in the forest.', nationalPokedexNumbers: [1] });
  assert.deepEqual(a, { artist: 'The Pokémon Company Art Team', flavor: 'It lives in the forest.', hp: 120, types: ['Grass'], sub: ['Stage 1', 'TAG TEAM'], dex: [1] });
  assert.deepEqual(readTcgdex({ category: 'Pokemon', name: 'Mega Zeraora ex', stage: 'Basic', suffix: 'EX', hp: 270, types: ['Lightning'], illustrator: 'aky GG Works', description: 'The text of the card before it.' }),
    { artist: 'aky CG Works', hp: 270, types: ['Lightning'], sub: ['ex', 'MEGA'] }, 'Pokémon ex have no flavor text, and their stage isn’t to be trusted');
  assert.deepEqual(readTcgdex({ category: 'Pokemon', name: 'Arceus VSTAR', stage: 'VSTAR', suffix: 'V' }).sub, ['VSTAR']);
  assert.deepEqual(readTcgdex({ category: 'Trainer', name: 'Air Balloon', trainerType: 'Tool' }), { sub: ['Pokémon Tool'] });
  assert.deepEqual(['Fire Energy', 'Basic Water Energy', 'Shadowy Darkness Energy'].map(name => readTcgdex({ category: 'Energy', name, energyType: 'Normal' }).sub[0]), ['Basic Energy', 'Basic Energy', 'Special Energy']);
  // What pokemontcg.io's data leaves open or calls by another name.
  assert.deepEqual([['Nitro Fire Energy', undefined], ['Fire Energy', undefined], ['Fire Energy', ['Basic']], ['Rainbow Energy', ['Special']]].map(([name, subtypes]) => readPokemontcg({ supertype: 'Energy', name, subtypes }).sub[0]), ['Special Energy', 'Basic Energy', 'Basic Energy', 'Special Energy']);
  assert.deepEqual(['Kyogre ex', 'Kyogre-EX'].map(name => readPokemontcg({ supertype: 'Pokémon', name, subtypes: ['Basic', 'EX'] }).sub), [['Basic', 'ex'], ['Basic', 'EX']]);
  assert.deepEqual(['Saino Misaki', 'K Hoshiba', 'Pokemon Rumble'].map(artist => readPokemontcg({ supertype: 'Trainer', name: 'x', artist }).artist), ['saino misaki', 'K. Hoshiba', 'Pokémon Rumble']);
  assert.deepEqual([readTcgplayer({ 'Card Type': 'Energy' }, 'Fire Energy'), readTcgplayer({ 'Card Type': 'Energy' }, 'Odd Energy')], [{ sub: ['Basic Energy'] }, { sub: ['Energy'] }]);
  assert.deepEqual([{ 'Card Type': 'Dark Lighnting' }, { 'Card Type': 'Trainer - Item' }, { 'Card Type': 'Basic Fire Energy' }, {}].map(readTcgplayer), [{ types: ['Darkness', 'Lightning'] }, { sub: ['Item'] }, { sub: ['Basic Energy'] }, {}]);
});

test('Cardmarket: the 30-day average, when the rest agrees', () => {
  const guide = { avg30: 20, avg7: 22, trend: 19, low: 8, 'avg30-holo': 60, 'avg7-holo': 50, 'trend-holo': 0.02, 'low-holo': 30 };
  assert.equal(euros(guide, { dollars: 30 }), 20);
  assert.equal(euros(guide, { dollars: 90, reverse: true }), 60, 'one broken figure is outvoted');
  assert.equal(euros({ ...guide, avg7: 0.4, trend: 0.02 }, { dollars: 30 }), null, 'nothing else says the same');
  assert.equal(euros({ ...guide, low: 45 }, { dollars: 30 }), null, 'no copy to be had near it');
  assert.equal(euros(guide, { dollars: 5 }), null, 'far dearer than in dollars');
  assert.equal(euros(guide, { dollars: 150 }), null, 'far cheaper than in dollars');
  assert.equal(euros({ avg30: 0.02, avg7: 0.03, trend: 0.02, low: 0.02 }, { dollars: 0.4 }), 0.02, 'cents don’t contradict each other');
  assert.equal(euros(guide, { dollars: null }), null);
  assert.equal(euros(undefined, { dollars: 30 }), null);
});

test('Cardmarket doesn’t tell 1st Edition from Unlimited', () => {
  const guide = { avg30: 20, avg7: 20, trend: 20 };
  assert.equal(euros(guide, { dollars: 30, others: [35] }), 20);
  assert.equal(euros(guide, { dollars: 30, others: [300] }), null);
  assert.equal(euros(guide, { dollars: 30, others: [null] }), null);
});

test('Cardmarket products from TCGdex, where they point to one product each', () => {
  const v = (tcgplayer, cardmarket) => ({ thirdParty: { tcgplayer, cardmarket } });
  assert.deepEqual(cardmarketIds({ variants_detailed: [v(1, 10), v(1, 10), v(2, 20), v(3, 30), v(4, 30), v(5, 50), v(5, 51), { thirdParty: { cardmarket: 60 } }, {}] }), { 1: 10, 2: 20 });
  assert.deepEqual(cardmarketIds({ thirdParty: { tcgplayer: 7, cardmarket: 70 } }), { 7: 70 });
});

test('files: versions share the card, prices go by printing', () => {
  const pockets = [
    pocket(1, 'Gible', '5/50', { id: '1-n', price: 2 }), pocket(1, 'Gible', '5/50', { id: '1-r', price: 9 }), pocket(2, 'Gible', '5/50', { id: '2-h', gid: 7, grp: '1-5-1', stamp: 1 }),
    pocket(3, 'Gabite', '6/50', { id: '3', price: null }), pocket(4, 'Potion', '9/50', { sp: [] }), pocket(5, 'Secret', '10/50', { sp: [] }),
  ];
  const cards = new Map([[1, { artist: 'Kouki Saitou', hp: 60, types: ['Dragon'], sub: ['Basic'] }]]), rows = { 10: { avg30: 1.5, avg7: 1.4, trend: 1.6, 'avg30-holo': 7, 'avg7-holo': 7, 'trend-holo': 8 }, 30: { avg30: 1, avg7: 1, trend: 1 } };
  const products = [{ products: [{ id: 4, ext: { 'Card Type': 'Item' } }, { id: 5, ext: {} }] }];
  const files = factFiles({ pockets, cards, products, cardmarket: new Map([[1, 10], [2, { id: 10, shared: 1 }], [3, 30]]), guide: { rows } });
  assert.deepEqual(files[1][1], { artist: 'Kouki Saitou', hp: 60, types: ['Dragon'], sub: ['Basic'], dex: [443], cm: { id: 10, eur: { n: 1.5, r: 7 } } });
  assert.deepEqual(files[7][2], { artist: 'Kouki Saitou', hp: 60, types: ['Dragon'], sub: ['Basic'], dex: [443], cm: { id: 10 } });
  assert.deepEqual(files[1][3], { dex: [443], cm: { id: 30 } }, 'no dollar price, no euro price');
  assert.deepEqual(files[1][4], { sub: ['Item'] });
  assert.equal(files[1][5], undefined, 'a card nobody knows anything about');
  assert.deepEqual(factFiles({ pockets, cards, products, cardmarket: new Map([[1, 10]]) })[1][1].cm, { id: 10 }, 'without the price guide only the link is there');
});

test('only new cards are asked about, and kept', async t => {
  const card = (localId, name, more) => ({ id: `new-${localId}`, localId, name, category: 'Pokemon', illustrator: 'sowsow', hp: 60, types: ['Dragon'], stage: 'Basic', ...more });
  const { url, asked } = await tcgdex(t, { 'new-002': card('002', 'Gabite', { thirdParty: { tcgplayer: 2, cardmarket: 20 } }), 'new-003': card('003', 'Garchomp', { hp: 999 }), 'new-004': card('004', 'Pikachu') });
  const pockets = [pocket(1, 'Gible', '1/50'), pocket(2, 'Gabite', '2/50'), pocket(3, 'Garchomp', '3/50'), pocket(4, 'Bagon', '4/50'), pocket(5, 'Shelgon', '5/50')];
  const index = [['001', 'Gible'], ['002', 'Gabite'], ['003', 'Garchomp'], ['004', 'Bagon']].map(([localId, name]) => ({ id: `new-${localId}`, localId, name }));
  const root = site({ '1.json': { 1: { artist: 'Kouki Saitou', sub: ['Basic'] } }, 'cardmarket.json': { 1: 10 }, 'sets.json': {} }), dir = folder();
  const products = [{ products: [{ id: 3, ext: { HP: '130' } }] }], ask = more => loadFacts({ pockets, index, products, dir, root, url, pause: 0, log: quiet, ...more });

  assert.equal((await ask({ limit: 1 })).cards.size, 2, 'no more than the limit');
  const { cards, cardmarket } = await ask();
  assert.deepEqual(asked, ['new-002', 'new-003', 'new-004'], 'each once, and never the known one');
  assert.deepEqual(cards.get(1), { artist: 'Kouki Saitou', sub: ['Basic'] });
  assert.deepEqual(cards.get(2), { artist: 'sowsow', hp: 60, types: ['Dragon'], sub: ['Basic'] });
  assert.equal(cards.get(3).hp, undefined, 'TCGplayer says another HP');
  assert.equal(cards.has(4), false, 'the answer was about another card');
  assert.equal(cards.has(5), false, 'not in the index');
  assert.deepEqual([...cardmarket], [[1, 10], [2, 20]]);
  assert.ok((await ask({ url: 'http://127.0.0.1:1/' })).cards.has(2), 'kept for the next build');
  fs.writeFileSync(path.join(root, '1.json'), JSON.stringify({ 2: { sub: ['Stage 1'] } }));
  assert.deepEqual((await ask()).cards.get(2), { artist: 'sowsow', hp: 60, types: ['Dragon'], sub: ['Stage 1'] }, 'what’s committed wins, the rest is filled in');
});

test('the open card list fills in what TCGdex leaves out', async t => {
  const { url } = await tcgdex(t, { 'new-001': { id: 'new-001', localId: '001', name: 'Mega Gible ex', category: 'Pokemon', illustrator: 'sowsow', hp: 300, types: ['Dragon'], stage: 'Basic' } });
  const pockets = [pocket(1, 'Mega Gible ex', '1/50'), pocket(2, 'Gabite', '2/50'), pocket(3, 'Garchomp', '3/50'), pocket(4, 'Bagon', '4/50')], names = ['Mega Gible ex', 'Gabite', 'Garchomp', 'Bagon'];
  const facts = (more = {}) => ({ artist: 'Someone Else', hp: 90, types: ['Dragon'], sub: ['Stage 1', 'MEGA', 'ex'], ...more }), open = names.map((name, i) => ({ set: 'new', no: String(i + 1), name, facts: facts(i ? { sub: ['Stage 1'], flavor: 'It lives in a small nest.' } : {}) }));
  const { cards } = await loadFacts({ pockets, index: names.map((name, i) => ({ id: `new-00${i + 1}`, localId: `00${i + 1}`, name })), open, products: [{ products: [{ id: 2, ext: { HP: '90' } }, { id: 3, ext: { HP: '130' } }] }], dir: folder(), root: site({ '1.json': { 4: { artist: 'Kouki Saitou' } } }), url, pause: 0, log: quiet });
  assert.deepEqual(cards.get(1), { artist: 'sowsow', hp: 300, types: ['Dragon'], sub: ['Stage 1', 'MEGA', 'ex'] }, 'TCGdex first; the stage is what it doesn’t know');
  assert.deepEqual(cards.get(2), { artist: 'Someone Else', hp: 90, types: ['Dragon'], sub: ['Stage 1'], flavor: 'It lives in a small nest.' });
  assert.equal(cards.get(3).hp, undefined, 'TCGplayer says another HP');
  assert.deepEqual(cards.get(4), { artist: 'Kouki Saitou' }, 'what’s committed was checked');
});

test('a dead or confused TCGdex never stops a build', async () => {
  const pockets = [pocket(1, 'Gible', '1/50'), pocket(2, 'Gabite', '2/50'), pocket(3, 'Garchomp', '3/50')], index = pockets.map(p => ({ id: `n-${p.pid}`, localId: String(p.pid), name: p.name.split(' ')[0] }));
  for (const more of [{ url: 'http://127.0.0.1:1/' }, { index: [{ id: 'x' }, {}] }, { root: '/nowhere' }]) {
    const { cards } = await loadFacts({ pockets, index, dir: folder(), root: site({}), pause: 0, log: quiet, ...more });
    assert.equal(cards.size, 0);
  }
});

test('an older price guide stands in for a few days, then none', async () => {
  const dir = folder(), file = path.join(dir, 'cardmarket.json'), ask = () => loadPriceGuide({ cardmarket: new Map([[1, 1]]), dir, url: 'http://127.0.0.1:1/', log: quiet });
  assert.equal(await ask(), null);
  const at = days => fs.writeFileSync(file, JSON.stringify({ fetched: new Date(Date.now() - days * 24 * 3_600_000).toISOString(), rows: { 1: { avg30: 5 } } }));
  at(2);
  assert.equal((await ask()).rows[1].avg30, 5);
  at(4);
  assert.equal(await ask(), null);
});

test('the committed facts', () => {
  const root = new URL('../site/facts/', import.meta.url), json = f => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));
  const all = fs.readdirSync(root).filter(f => /^\d+\.json$/.test(f)).flatMap(f => Object.entries(json(f)));
  assert.ok(all.length > 21_000);
  const kinds = new Set(['artist', 'flavor', 'hp', 'types', 'sub']);
  for (const [pid, card] of all) {
    assert.ok(Object.keys(card).every(k => kinds.has(k)), pid);
    if (card.flavor) assert.equal(cleanText(card.flavor), card.flavor, pid);
    if (card.sub?.includes('ex')) assert.equal(card.flavor, undefined, pid);
  }
  for (const [pid, { sub, flavor, artist }] of all) {
    assert.notDeepEqual(sub, ['Energy'], `${pid}: which kind of Energy?`);
    if (flavor) assert.ok(/^[“‘_(\dA-ZÉ]/.test(flavor) && flavor.split('“').length === flavor.split('”').length, `${pid}: ${flavor}`);
    assert.ok(!/Pokemon/.test(artist ?? ''), pid);
  }
  // One artist, one spelling: apart from capitals, points and who's named first, no two are the same.
  const names = Map.groupBy(new Set(all.map(([, c]) => c.artist).filter(Boolean)), a => a.toLowerCase().split(/ \+ | & |, /).map(s => s.replace(/[^\p{L}\p{N}]/gu, '')).sort().join('+'));
  assert.deepEqual([...names.values()].filter(l => l.length > 1), []);
  const of = pid => all.find(([p]) => +p === pid)[1], cm = json('cardmarket.json');
  assert.equal(of(88636).artist, 'Masakazu Fukuda');
  assert.equal(cm[88636], 276510, 'Rayquaza Gold Star, not the plain Rayquaza');
  assert.equal(new Set([84832, 84833, 84834].map(pid => cm[pid])).size, 3, 'each Ditto has its own product');
});
test('artists read from the cards themselves fill in where no source has them', () => {
  const pockets = [pocket(1, 'Gible', '5/50', { id: '1-n' }), pocket(4, 'Squirtle', '9/50'), pocket(5, 'Squirtle', '9/50', { id: '5-h', grp: '1-9-4' })], cards = new Map([[1, { artist: 'Kouki Saitou' }]]);
  const files = factFiles({ pockets, cards, cardmarket: new Map(), drawn: { 'Mitsuhiro Arita': [1, 4] } }); assert.equal(files[1][1].artist, 'Kouki Saitou', 'a source goes first'); assert.equal(files[1][4].artist, 'Mitsuhiro Arita'); assert.equal(files[1][5].artist, 'Mitsuhiro Arita', 'its versions too');
  const own = Object.values(JSON.parse(fs.readFileSync(new URL('../site/artists.json', import.meta.url), 'utf8'))).flat(); assert.ok(own.length > 200 && own.every(Number.isInteger)); assert.equal(new Set(own).size, own.length, 'each card once');
});
