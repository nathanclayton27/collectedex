// Foil patterns: which cards get which.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ART } from '../web/app/foilart.js';
import { FOILFX, foilFx, patternOf, PATTERNS } from '../web/app/foilfx.js';
const card = (set, d, rarity, variant = '', o = {}) => ({ id: '1-' + (/reverse/i.test(variant) ? 'r' : 'h'), pid: '1', set, d, rarity, variant, tags: [], name: 'X', no: '22/107', sp: [1], area: { kind: /reverse/i.test(variant) ? 'reverse' : 'window', box: [.073, .094, .928, .467] }, ...o });

test('a pattern follows from set, date and printing', () => {
  for (const [c, want] of [
    [card('Base Set', 199901, 'Holo Rare'), 'starlight'], [card('Neo Genesis', 200012, 'Holo Rare'), 'cosmos'], [card('Legendary Collection', 200205, 'Common', 'Reverse Holo'), 'firework'], [card('Ruby & Sapphire', 200307, 'Common', 'Reverse Holo'), 'rainbow'],
    [card('Hidden Legends', 200406, 'Common', 'Reverse Holo'), 'energies'], [card('Deoxys', 200502, 'Rare', 'Reverse Holo'), 'pinwheel'], [card('Emerald', 200505, 'Rare', 'Reverse Holo'), 'balls'], [card('Legend Maker', 200602, 'Rare', 'Reverse Holo'), 'cosmos'], [card('Diamond & Pearl', 200705, 'Rare', 'Reverse Holo'), 'mirror'],
    [card('XY Base Set', 201402, 'Rare', 'Reverse Holo'), 'symbols'], [card('Rebel Clash', 202005, 'Rare', 'Reverse Holo'), 'chevron'], [card('Paldea Evolved', 202306, 'Rare', 'Reverse Holo'), 'tiles'], [card('Noble Victories', 201111, 'Holo Rare', 'Holo'), 'tinsel'], [card('Rebel Clash', 202005, 'Holo Rare', 'Holo'), 'line'],
    [card('151', 202309, 'Hyper Rare', '', { tags: ['gold', 'full-art'] }), 'gilt'], [card('Prismatic Evolutions', 202501, 'Common', 'Master Ball pattern'), 'parallel'], [card('Triumphant', 201011, 'Rare', 'Cracked Ice holo'), 'ice'], [card('Base Set', 199901, 'Common', '', { area: { kind: 'none' } }), 'none'],
  ]) assert.equal(patternOf(c), want, `${c.set} ${c.variant || c.rarity}`);
});
test('patterns that don’t follow from the time', () => {
  const area = (kind, subject) => ({ area: { kind, subject, box: [0, 0, 1, 1] } }), full = area('full', 'plain');
  for (const [c, want] of [
    [card('Legendary Collection', 200205, 'Holo Rare', 'Holo'), 'starlight'], [card('Shrouded Fable', 202408, 'Common', 'Reverse Holo'), 'chains'], [card('Stellar Crown', 202409, 'Common', 'Reverse Holo'), 'tiles'], [card('Neo Destiny', 200202, 'Secret Rare', '', area('window', 'foil')), 'rainbow'], [card('Dragon Frontiers', 200611, 'Ultra Rare', '', { name: 'Charizard Star δ', ...area('window', 'foil') }), 'rainbow'],
    [card('Hidden Legends', 200406, 'Ultra Rare', '', { name: 'Regice ex' }), 'ice'], [card('FireRed & LeafGreen', 200409, 'Secret Rare', '', { name: 'Zapdos ex' }), 'ice'], [card('FireRed & LeafGreen', 200409, 'Ultra Rare', '', { name: 'Gengar ex' }), 'cosmos'],
    [card('Temporal Forces', 202403, 'Double Rare', '', { name: 'Walking Wake ex', ...full }), 'stars'], [card('Obsidian Flames', 202308, 'Double Rare', '', { name: 'Tyranitar ex', tera: 1, ...area('full') }), 'tera'], [card('Mega Evolution', 202509, 'Double Rare', '', { name: 'Mega Absol ex', ...full }), 'tera'], [card('Obsidian Flames', 202308, 'Ultra Rare', '', { name: 'Absol ex', tags: ['full-art'], ...full }), 'grooves'], [card('151', 202309, 'Illustration Rare', '', { name: 'Pikachu', tags: ['full-art', 'illustration-rare'], ...full }), 'slant'], [card('Paldean Fates', 202401, 'Shiny Rare', '', { name: 'Pikachu', tags: ['shiny'], ...area('frame') }), 'slant'], [card('30th Celebration', 202609, 'Pikachu Rare', '', { name: 'Pikachu', ...area('frame', 'plain') }), 'fest'], [card('30th Celebration', 202609, 'Futuristic Rare', '', { name: 'Mew ex', ...area('full') }), 'future'], [card('Temporal Forces', 202403, 'ACE SPEC Rare', '', { name: 'Prime Catcher', ...area('full') }), 'lattice'], [card('Phantasmal Flames', 202511, 'Common', 'Reverse Holo', { name: 'Absol' }), 'plain'], [card('Mega Evolution', 202509, 'Rare', 'Holo', { name: 'Absol', ...area('frame', 'plain') }), 'mirage'], [card('Shrouded Fable', 202408, 'Double Rare', 'Starless holo', { name: 'Fezandipiti ex', ...full }), 'sheen'],
    [card('Vivid Voltage', 202011, 'Ultra Rare', '', { name: 'Pikachu VMAX', tags: ['vmax'], ...area('full') }), 'etched'], [card('Brilliant Stars', 202202, 'Ultra Rare', '', { name: 'Charizard VSTAR', tags: ['vstar'], ...full }), 'etched'], [card('SM Base Set', 201702, 'Ultra Rare', '', { name: 'Espeon GX', ...full }), 'web'], [card('SM Base Set', 201702, 'Ultra Rare', '', { name: 'Espeon GX', tags: ['full-art'], ...area('full') }), 'carved'], [card('Paradox Rift', 202311, 'Rare', 'Reverse Holo', { name: 'Iron Moth', paradox: 1 }), 'plain'], [card('Paradox Rift', 202311, 'Rare', 'Reverse Holo', { name: 'Tyranitar' }), 'tiles'], [card('Hidden Fates: Shiny Vault', 201908, 'Shiny Holo Rare', '', { name: 'Eevee', tags: ['shiny'] }), 'carved'], [card('Flashfire', 201405, 'Secret Rare', '', { name: 'M Charizard EX', ...area('full') }), 'sheen'], [card('BREAKpoint', 201602, 'Secret Rare', '', { name: 'Gyarados EX', ...area('full') }), 'carved'], [card('BREAKthrough', 201511, 'Rare BREAK', '', { name: 'Raichu BREAK', tags: ['break'], ...full }), 'squares'], [card('Black & White', 201104, 'Ultra Rare', '', { name: 'Zekrom', tags: ['full-art'], ...area('full') }), 'column'],
    [card('Emerald', 200505, 'Holo Rare', 'Holo', { name: 'Fire Energy', tags: ['basic-energy'] }), 'cosmos'], [card('Power Keepers', 200702, 'Rare', '', { name: 'Fire Energy', tags: ['basic-energy'] }), 'rainbow'], [card('Call of Legends', 201102, 'Common', 'Holo', { name: 'Fire Energy', tags: ['basic-energy'] }), 'mirror'],
  ]) assert.equal(patternOf(c), want, `${c.name} ${c.set} ${c.variant || c.rarity}`);
});
test('Sword & Shield: which foil, as photos show it', () => {
  const area = (kind, subject) => ({ area: { kind, subject, box: [0, 0, 1, 1] } }), full = area('full');
  for (const [c, want] of [
    [card('Evolving Skies', 202108, 'Secret Rare', '', { name: 'Umbreon VMAX 215', tags: ['alt-art', 'full-art', 'vmax'], ...full }), 'flitter'], [card("Champion's Path", 202009, 'Secret Rare', '', { name: 'Charizard V 79', tags: ['v'], ...full }), 'dust'], [card('Evolving Skies', 202108, 'Ultra Rare', '', { name: 'Umbreon V 189', tags: ['alt-art', 'full-art'], ...full }), 'etched'],
    [card('Vivid Voltage', 202011, 'Secret Rare', '', { name: 'Pikachu VMAX 188', tags: ['rainbow', 'full-art', 'vmax'], ...full }), 'dust'], [card('Crown Zenith: Galarian Gallery', 202301, 'Secret Rare', '', { name: 'Arceus VSTAR GG70', tags: ['gold', 'gallery', 'vstar'], ...full }), 'golddust'],
    [card('Shining Fates: Shiny Vault', 202102, 'Shiny Holo Rare', '', { name: 'Charizard VMAX SV107', tags: ['shiny', 'vmax'], ...full }), 'dust'], [card('Shining Fates: Shiny Vault', 202102, 'Shiny Holo Rare', '', { name: 'Galarian Ponyta SV47', tags: ['shiny'], ...area('window', 'plain') }), 'rays'],
    [card('Brilliant Stars Trainer Gallery', 202202, 'Ultra Rare', '', { name: 'Jolteon TG4', tags: ['full-art', 'gallery'], ...full }), 'sheen'], [card('Brilliant Stars Trainer Gallery', 202202, 'Ultra Rare', '', { name: 'Mimikyu V TG16', tags: ['full-art', 'gallery'], ...full }), 'etched'],
    [card('Celebrations', 202110, 'Holo Rare', '', { name: 'Ho-Oh 1' }), 'rainbow'], [card('Vivid Voltage', 202011, 'Amazing Rare', '', { name: 'Celebi 9' }), 'dust'], [card('Astral Radiance', 202205, 'Radiant Rare', '', { name: 'Radiant Greninja 46', ...area('full', 'foil') }), 'radiant'],
    [card('Sword & Shield Promos', 202109, 'Promo', '', { name: 'Hydreigon C SWSH138', no: 'SWSH138' }), 'cosmos'],
  ]) assert.equal(patternOf(c), want, c.name);
});
test('the sheen stands upright on Pokémon-EX and rises on Pokémon-V', () => {
  const way = (set, d, name, kind = 'full') => { const f = foilFx(card(set, d, 'Ultra Rare', '', { name, area: { kind, subject: 'plain', box: [.08, .1, .92, .5] } })); return [f.key, f.a[1]]; };
  assert.deepEqual([way('Dark Explorers', 201205, 'Entei EX'), way('Vivid Voltage', 202011, 'Pikachu V'), way('Roaring Skies', 201505, 'Jirachi', 'window')], [['sheen', 1], ['sheen', 2], ['sheen', 0]]);
  const art = (set, d, name) => foilFx(card(set, d, 'Ultra Rare', '', { name, tags: ['full-art'], area: { kind: 'full', box: [0, 0, 1, 1] } })).a[1];
  assert.deepEqual([art('Roaring Skies', 201505, 'Shaymin EX'), art('Evolving Skies', 202108, 'Umbreon V'), art('Team Up', 201902, 'Latias & Latios GX')], [1, 2, 0]);
});
test('stamps and gold names only where they were printed', () => {
  const ray = foilFx(card('Deoxys', 200502, 'Rare', 'Reverse Holo')); assert.match(ray.stamp.url, /ex8\/logo\.webp$/); assert.equal(ray.stamp.color, 1); assert.equal(ray.gild, 1);
  const common = foilFx(card('Deoxys', 200502, 'Common', 'Reverse Holo')); assert.equal(common.stamp.color, 0); assert.equal(common.gild, 0);
  assert.equal(foilFx(card('Team Rocket Returns', 200411, 'Holo Rare', 'Reverse Holo', { name: 'Dark Marowak' })).gild, 2); assert.equal(foilFx(card('Deoxys', 200502, 'Rare', 'Reverse Holo', { name: 'Sableye', tags: ['darkness-type'] })).gild, 3); // white letters
  assert.equal(foilFx(card('Deoxys', 200502, 'Rare', 'Holo')).stamp, null); assert.equal(foilFx(card('Hidden Legends', 200406, 'Rare', 'Reverse Holo')).stamp, null);
});
test('every pattern has its piece in the shader, and only what the pieces may set', () => {
  Object.entries(ART).forEach(([key, art], i) => {
    assert.equal(PATTERNS[i + 1][0], key); assert.ok(FOILFX.includes(`if FX == ${i + 1} // ${key}\n`), key); assert.match(art.name, /\w/, key); assert.match(art.draw, /\bF\b/, key);
    for (const k in art) assert.ok(['name', 'draw', 'grit', 'tint', 'words', 'over', 'through', 'last', 'rest', 'loose'].includes(k), `${key}: ${k}`);
    const code = (art.draw + (art.last ?? '')).replace(/\/\/.*/g, ''); for (const [a, b] of ['()', '{}', '[]']) assert.equal(code.split(a).length, code.split(b).length, `${key}: ${a}${b}`); // a slip there would only show in a browser
    assert.doesNotMatch(code, /^\s*#|\bfx\b/m, key);
  });
});

test('foils from 1999 to 2007 that scans and photos show', () => {
  const card = (name, set, d, rarity, more) => ({ id: '1-h', name, set, d, rarity, type: rarity, sp: [1], area: { kind: 'window', subject: 'plain' }, ...more });
  assert.equal(patternOf(card('Machamp 8', 'Base Set', 199901, 'Holo Rare', { variant: '1st Edition (deck exclusive)' })), 'starlight');
  assert.equal(patternOf(card('Mew 9', 'Wizards Black Star Promos', 200001, 'Promo')), 'cosmos');
  assert.equal(patternOf(card('Ancient Mew 1', 'Miscellaneous Cards & Products', 199907, 'Promo', { variant: 'Japanese print', area: { kind: 'full' } })), 'speckle');
  // Which cosmos: the old one, the round one since the end of 2013, and cards for the e-Reader, with bare foil in their border.
  assert.deepEqual([['Base Set 2', 200002], ['Expedition Base Set', 200209], ['Dragon', 200311], ['Deoxys', 200502]].map(([set, d]) => foilFx(card('Mewtwo 1', set, d, 'Holo Rare')).a[1]), [0, 2, 3, 0]);
  assert.equal(foilFx(card('Xerneas XY5', 'XY Promos', 201402, 'Promo', { no: 'XY5' })).a[1], 1);
  // Gold Stars: weaker under the text. Energy: a flat ball.
  assert.equal(foilFx(card('Rayquaza Star 107', 'Deoxys', 200502, 'Ultra Rare', { area: { kind: 'full', subject: 'plain' } })).a[2], .28);
  assert.equal(foilFx(card('Psychic Energy 107', 'Power Keepers', 200702, 'Rare', { sp: [], area: { kind: 'full' } })).a[0], .3);
});

test('what photos of cards from 2007 to 2013 show', () => {
  const is = (c, want) => assert.equal(patternOf(c), want, [c.set, c.name, c.variant].join(' '));
  is(card('Dragon Vault', 201210, 'Holo Rare', 'Blister exclusive', { name: 'Rayquaza 11' }), 'column'); is(card('Dragon Vault', 201210, 'Holo Rare', '', { name: 'Dratini 2' }), 'tinsel');
  is(card('Call of Legends', 201102, 'Common', 'Play! Pokémon stamp', { name: 'Fire Energy 89', tags: ['basic-energy'] }), 'crosshatch'); is(card('Call of Legends', 201102, 'Common', 'Holo', { name: 'Fire Energy 89', tags: ['basic-energy'] }), 'mirror');
  is(card('Plasma Storm', 201302, 'Secret Rare', '', { name: 'Charizard 136', area: { kind: 'full' } }), 'carved');
  is(card('Black and White Promos', 201109, 'Promo', 'Battle Road Spring 2012', { name: 'Victory Cup BW30', area: { kind: 'reverse' } }), 'crosshatch');
  is(card('Legendary Treasures: Radiant Collection', 201311, 'Uncommon', '', { name: 'Pikachu RC7', area: { kind: 'full' } }), 'flakes');
  is(card('Black & White', 201104, 'Ultra Rare', '', { name: 'Zekrom 114', tags: ['full-art'], area: { kind: 'full' } }), 'column'); // the first full arts are smooth
});
test('special prints of 2014 to 2019, as Bulbapedia’s set lists name them', () => {
  const window = { area: { kind: 'window', subject: 'plain', box: [.08, .1, .92, .5] } }, back = { area: { kind: 'reverse', box: [.08, .1, .92, .5] } };
  for (const [c, want] of [
    [card('Flashfire', 201405, 'Rare', 'Holo (deck exclusive)', window), 'ice'], [card('Furious Fists', 201408, 'Common', 'Pokémon League · 1st Place · Reverse holo', back), 'crosshatch'], [card('BREAKthrough', 201511, 'Rare', 'Pokémon League · 1st Place · Reverse holo', back), 'symbols'],
    [card('League & Championship Cards', 201910, 'Promo', 'Regional Championships · Reverse holo', back), 'bigsign'], [card('Evolutions', 201611, 'Uncommon', 'North America Championships · Reverse holo', back), 'mirror'], [card('Evolutions', 201611, 'Common', 'Toys R Us promo', window), 'cosmos'],
    [card('Team Up', 201902, 'Holo Rare', 'Team Up stamp', window), 'cosmos'], [card('Generations', 201602, 'Common', 'Toys R Us promo', window), 'upright'], [card('Shining Legends', 201710, 'Common', 'General Mills promo', window), 'sequin'], [card('Lost Thunder', 201811, 'Prism Rare', '', window), 'web'],
    [card('SM Promos', 201905, 'Promo', '', { no: 'SM190', ...window }), 'sheen'], [card('SM Promos', 201908, 'Promo', 'Stamped', { no: 'SM190', ...window }), 'web'], [card('SM Promos', 201710, 'Promo', '', { no: 'SM76', ...window }), 'cosmos'],
  ]) assert.equal(patternOf(c), want, `${c.set} ${c.no ?? ''} ${c.variant || c.rarity}`);
});
test('fine cosmos since 2023, round before, and the fine one until 2013', async () => {
  const { foilUniforms, AREA } = await import('../web/app/foilfx.js'), { foilOf } = await import('../web/foil.js'), look = o => { const c = { id: o.pid + '-h', name: 'Koraidon 119', set: 'Temporal Forces', d: 202403, type: 'Rare', rarity: 'Rare', variant: 'GameStop exclusive · Cosmos holo', sp: [1007], tags: ['holo'], ...o }; return foilUniforms({ ...c, area: foilOf(c) }); };
  const k = look({ pid: 543954, paradox: 1 }); assert.equal(k.fxa[1], -1); assert.equal(k.defines.HALF, 1, 'Ancient: foil in the right half too'); assert.equal(k.kind, 2, 'picture and border'); assert.equal(k.defines.BADGE, undefined, 'a Basic has no badge'); assert.equal(look({ pid: 543954, id: '543954-r', paradox: 1 }).kind, 2, 'also where TCGplayer says Reverse Holofoil');
  assert.equal(look({ pid: 491186, d: 202304, set: 'Scarlet & Violet Promos', name: 'Arcanine 11', type: 'Promo', rarity: 'Promo' }).fxa[1], -1, 'exists with both; the fine one is the usual one'); assert.equal(look({ pid: 491185, d: 202304, set: 'Scarlet & Violet Promos', name: 'Espathra 10', type: 'Promo', rarity: 'Promo' }).fxa[1], 1, 'only with the round one'); assert.equal(look({ pid: 234699, d: 202005, set: 'Rebel Clash', name: 'Flapple 22', stage: 'Stage 1' }).fxa[1], 1); assert.equal(look({ pid: 90000, d: 200209, set: 'Expedition', name: 'Mew 19', variant: '', type: 'Holo Rare', rarity: 'Holo Rare' }).fxa[1], 2);
  const s = look({ pid: 565448, d: 202311, set: 'Paradox Rift', name: 'Vanilluxe 45', stage: 'Stage 2' }); assert.equal(s.defines.BADGE, 1); assert.equal(s.disc.length, 3); assert.match(AREA, /vec3 inked/, 'stamps lie on top of the foil');
});

test('reverse holo Trainers and special Energy since 2023 have the same flat bars in every pattern', () => {
  const at = (set, d, tags, more = {}) => foilFx({ pid: 1, id: '1-r', set, d, name: 'Energy Switch', rarity: 'Uncommon', variant: 'Reverse Holo', sp: [], tags, area: { kind: 'reverse' }, ...more });
  for (const [set, d, key] of [['Paldea Evolved', 202306, 'tiles'], ['Shrouded Fable', 202408, 'chains'], ['Chaos Rising', 202605, 'plain']]) { const t = at(set, d, ['trainer', 'supporter']); assert.deepEqual([t.key, t.plate, at(set, d, ['special-energy']).plate, at(set, d, [], { name: 'Absol 63', sp: [359] }).plate], [key, 1, 2, 0], set); }
  assert.equal(at('Prismatic Evolutions', 202501, ['trainer'], { variant: 'Poké Ball pattern' }).plate, 1); assert.equal(at('Black Bolt', 202507, ['trainer'], { variant: 'Poké Ball pattern' }).plate, 0, 'its balls lie on top of the ink');
  assert.equal(at('Lost Origin', 202209, ['trainer']).plate, 0); assert.equal(at('Chaos Rising', 202605, ['trainer'], { area: { kind: 'frame' }, variant: 'Holo', id: '1-h' }).plate, 0, 'only on reverse holos'); assert.match(FOILFX, /fxLast\(c, u, F, lit, m\); m \*= fxPlate\(c, u\);/);
});

test('reverse holo Trainers and special Energy of 2007 to 2011: which bars are flat', () => {
  const at = (set, d, tags, more = {}) => { const x = foilFx({ pid: 1, id: '1-r', set, d, name: 'Energy Switch', rarity: 'Uncommon', variant: 'Reverse Holo', sp: [], tags, area: { kind: 'reverse' }, ...more }); assert.equal(x.key, 'mirror'); return x.a[1]; };
  assert.equal(at('Diamond & Pearl', 200705, ['trainer']), 4); assert.equal(at('Rising Rivals', 200905, ['special-energy']), 5); assert.equal(at('HeartGold SoulSilver', 201002, ['special-energy']), 6); assert.equal(at('Call of Legends', 201102, ['trainer']), 7); assert.equal(at('Black & White', 201104, ['trainer']), 8);
  assert.equal(at('Diamond & Pearl', 200705, ['basic-energy']), 1, 'the ball and the bar'); assert.equal(at('Diamond & Pearl', 200705, [], { name: 'Lucario 6', sp: [448] }), 0);
});
