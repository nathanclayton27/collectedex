// Versions of a card that share a scan: which stamps they get, and that none of them look the same afterwards.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { addStamps, checkLogos, lookAlikes, stampFor } from '../build/stamps.js'; import { ART, layersOf, svgOf, tagWidth } from '../web/stamps.js';

const TCG = 'https://assets.tcgdex.net/en/', card = (id, more) => ({ id, pid: +id.split('-')[0], name: 'Koraidon 14', no: '14', set: 'Scarlet & Violet Promos', d: 202305, sp: [1007], type: 'Promo', tags: [], variant: '', img: `${TCG}sv/svp/014`, ...more }), names = st => st.split(';').map(l => l.split(',')[0]).join(' ');

test('a stamp for what the version is called', () => {
  const on = (variant, more, o) => names(stampFor(card('1-h', { variant, ...more }), o));
  assert.equal(on('Pokémon Center exclusive'), 'center'); assert.equal(on('Play! Pokémon stamp · Cosmos holo'), 'play'); assert.equal(on('Play! Pokémon stamp · 2010'), 'word'); assert.equal(on('Battle Academy · Pikachu stamp no. 14'), 'deck'); assert.equal(on('League Cup · Staff · Reverse Holo'), 'league gold'); assert.equal(on('League Challenge · 2nd Place · Reverse Holo'), 'league place'); assert.equal(on('Regional Championships · Staff'), 'champ gold'); assert.equal(on('Regional Championships', { d: 200502 }), 'crest');
  assert.equal(on('Pikachu pumpkin stamp'), 'pumpkin'); assert.equal(on('Top 32'), 'gold'); assert.equal(on('Staff'), 'gold'); assert.equal(on('Prerelease', { d: 200808, set: 'Stormfront' }), 'prerelease'); assert.equal(on('Obsidian Flames stamp', {}, { logos: new Map([['Obsidian Flames', 'sv/sv03']]) }), 'logo'); assert.equal(on('Obsidian Flames stamp'), 'word'); assert.equal(on('Trainer kit'), ''); assert.equal(on('League promo', { d: 201104, set: 'Black & White' }), 'league'); assert.equal(on('League promo · Reverse Holo', { d: 200908, set: 'Supreme Victors' }), '', 'only a foil of its own then'); assert.equal(on('League promo · 2007–2008', { d: 200700, set: 'League & Championship Cards', name: 'Fire Energy', sp: [] }), 'league'); assert.equal(on('Cosmos holo'), '');
  assert.match(stampFor(card('1-h', { variant: 'Battle Academy · Pikachu stamp no. 14' })), /pikachu%2014$/);
});
test('stamps as they are on photos: the shops’, Pokémon Day’s, the League’s', () => {
  const set = { set: 'Temporal Forces', d: 202403, name: 'Koraidon 119', type: 'Rare' }, st = (variant, more, o) => layersOf(stampFor(card('1-h', { ...set, variant, ...more }), o) || 'none,,0,0,0'), one = (...a) => { const l = st(...a).at(-1); return [l.name, l.side, l.words].join(' ').trim(); };
  assert.equal(one('GameStop exclusive · Cosmos holo'), 'gamestop r', 'red'); assert.equal(one('GameStop exclusive', { pid: 234699, d: 202005 }), 'gamestop r #26262a', 'only Flapple’s and Sandaconda’s are black'); assert.equal(one('EB Games exclusive'), 'ebgames r');
  for (const name of ['Team Rocket’s Zapdos 70', "N's Zekrom 155", "Cynthia's Gabite 103"]) assert.equal(one('GameStop exclusive', { name, d: 202505 }), 'gamestop l', name + ': its Trainer’s face is at the right'); assert.equal(one("Costco exclusive"), 'none', 'those have no stamp');
  assert.equal(one('Pokémon Day 2026'), 'day r 2026'); assert.equal(one('Pokémon Day 2009', { d: 200903, set: 'POP Series 9' }), 'pokeday r DAY 2009'); assert.equal(st('Pokémon Day 2026')[0].name, 'leaguefoil', 'and the League’s logo in the foil'); assert.notEqual(st('Pokémon Day 2025 · Reverse Cosmos holo')[0].name, 'leaguefoil');
});
test('nothing is drawn over what the scan has already', () => {
  const st = (variant, more) => layersOf(stampFor(card('1-h', { variant, ...more })) || 'none,,0,0,0').map(l => l.name + l.side).join(' ');
  assert.equal(st('Staff'), 'goldl', 'the logo of the set is at the right'); assert.equal(st('Prerelease · Staff'), 'goldl'); assert.equal(st('Staff', { img: `${TCG}bw/bwp/BW75`, set: 'Black and White Promos', d: 201305 }), 'goldr', 'and here at the left'); assert.equal(st('Staff', { img: `${TCG}sv/svp/181`, d: 202503 }), 'goldr', 'with its Trainer’s face at the right: lower');
  assert.equal(st('Winner'), 'winnerl'); assert.equal(st('Top 32', { name: 'Champions Festival SM78', set: 'SM Promos', d: 201708, sp: [] }), 'goldl'); assert.equal(st('Top 32', { name: 'Tropical Beach BW28', set: 'Black and White Promos', d: 201108, sp: [] }), 'goldr');
  const cup = { img: 'https://images.pokemontcg.io/sm35/68a.png', set: 'Shining Legends', d: 201903, sp: [] }; assert.equal(st('League Cup · Reverse Holo', cup), 'none'); assert.equal(st('League Cup · Staff · Reverse Holo', cup), 'goldl'); assert.equal(st('League Challenge · 3rd Place', cup), 'placel'); const band = { ...cup, img: 'https://images.pokemontcg.io/sm2/121a.png' }; assert.equal(st('North America Championships', band), 'none'); assert.equal(st('Oceania Championships', band), 'champr');
});
test('a set’s logo comes from a site that has it', async () => {
  const at = new Map([['A', 'sv/sv05'], ['B', 'sv/sv03.5'], ['C', 'sv/sv99'], ['D', 'dp/dp1']]), has = ['https://assets.tcgdex.net/en/dp/dp1/logo.webp', 'https://images.pokemontcg.io/sv5/logo.png', 'https://images.pokemontcg.io/sv3pt5/logo.png'];
  assert.deepEqual([...await checkLogos(at, async a => has.includes(a))], [['A', has[1]], ['B', has[2]], ['D', 'dp/dp1']]);
});
test('an Unlimited card loses the 1st Edition stamp of its scan, a 1st Edition card keeps it', () => {
  const old = (id, more) => card(id, { set: 'Jungle', d: 199906, img: `${TCG}base/base2/1`, name: 'Clefable 1', ...more });
  assert.match(stampFor(old('1-u', { variant: 'Unlimited' })), /^heal,p,/); assert.match(stampFor(old('1-u', { variant: 'Unlimited', sp: [], name: 'Poké Ball 64' })), /^heal,t,/); assert.match(stampFor(old('1-u', { variant: 'Unlimited', sp: [], name: 'Fire Energy 128' })), /^heal,e,/); assert.match(stampFor(old('1-u', { variant: 'Unlimited', sp: [], name: 'Energy Search 59' })), /^heal,t,/);
  assert.equal(stampFor(old('1-1', { variant: '1st Edition' })), ''); assert.equal(stampFor(old('1-u', { variant: 'Unlimited', img: 'https://images.scrydex.com/pokemon/base1-1u/small' })), '');
});
test('no two versions look the same, whatever they’re called', () => {
  const list = [card('1-h'), card('2-h', { variant: 'Pokémon Center exclusive' }), card('3-h', { variant: 'Something new' }), card('4-h', { variant: 'Something new' }), card('5-h'), card('6-h', { no: '15' }), card('7-h', { variant: 'A very long name for a version that nobody expected' }), card('8-h', { variant: 'Staff', img: `${TCG}sv/svp/099` })], r = addStamps(list);
  assert.equal(r.left.length, 0); assert.equal(lookAlikes(list).length, 0); assert.equal(list[0].st, undefined, 'the ordinary one stays as it is'); assert.match(list[1].like, /stamp is drawn/); assert.equal(list[7].st, undefined, 'a scan of its own needs nothing');
  const own = [card('1-h'), card('2-h', { variant: 'Staff' })]; addStamps(own, { own: { '2-h': 1 } }); assert.doesNotMatch(own[1].st ?? '', /gold/, 'a picture of just that version');
  const hand = [card('1-h'), card('2-h', { variant: 'Staff' })]; addStamps(hand, { hand: { '1-h': 'tag:No stamp', '2-h': '' } }); assert.match(hand[0].st, /^tag.*No%20stamp$/); assert.equal(hand[1].st, undefined);
});
test('every stamp can be drawn, and lies on the card', () => {
  for (const [name, [wide, h]] of Object.entries(ART)) { const w = typeof wide === 'function' ? wide('TEST') : wide; const s = svgOf(name, { deck: 'eevee 3', place: '2ND', crest: 'GYM|CHALLENGE', league: 'LEAGUE|CUP' }[name] ?? 'TEST'); assert.ok(w > 0 && h > 0 && s.startsWith('<svg') && !/undefined|NaN/.test(s), name); }
  const differs = JSON.parse(fs.readFileSync(new URL('../site/differences.json', import.meta.url), 'utf8')).pockets;
  for (const text of new Set(Object.values(differs))) for (const variant of ['', 'Staff', 'Pokémon League · 1st Place']) for (const l of layersOf(stampFor(card('9-h', { variant }), { differs: text }) || 'heal,p,0,0,0')) { if (l.name === 'heal') continue; assert.ok(ART[l.name], `${text}: ${l.name}`); const left = l.side === 'l' ? l.x : l.x - l.w; assert.ok(left >= 0 && left + l.w <= 1 && l.y > .2 && l.y <= .97, `${text} (${variant}): ${JSON.stringify(l)}`); }
  assert.deepEqual(layersOf('crest,r,.9,.5,.2,LEAGUE%7CCUP;gold,l,.1,.4,.13,STAFF').map(l => [l.name, l.side, l.x, l.words]), [['crest', 'r', .9, 'LEAGUE|CUP'], ['gold', 'l', .1, 'STAFF']]); assert.ok(tagWidth('No. 4') < tagWidth('Sandslash deck') && tagWidth('x'.repeat(60)) <= .8);
});
