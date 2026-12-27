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
    [card('151', 202309, 'Hyper Rare', '', { tags: ['gold', 'full-art'] }), 'gold'], [card('Prismatic Evolutions', 202501, 'Common', 'Master Ball pattern'), 'parallel'], [card('Triumphant', 201011, 'Rare', 'Cracked Ice holo'), 'ice'], [card('Base Set', 199901, 'Common', '', { area: { kind: 'none' } }), 'none'],
  ]) assert.equal(patternOf(c), want, `${c.set} ${c.variant || c.rarity}`);
});
test('patterns that don’t follow from the time', () => {
  const area = (kind, subject) => ({ area: { kind, subject, box: [0, 0, 1, 1] } }), full = area('full', 'plain');
  for (const [c, want] of [
    [card('Legendary Collection', 200205, 'Holo Rare', 'Holo'), 'starlight'], [card('Shrouded Fable', 202408, 'Common', 'Reverse Holo'), 'chains'], [card('Stellar Crown', 202409, 'Common', 'Reverse Holo'), 'tiles'], [card('Neo Destiny', 200202, 'Secret Rare', '', area('window', 'foil')), 'rainbow'], [card('Dragon Frontiers', 200611, 'Ultra Rare', '', { name: 'Charizard Star δ', ...area('window', 'foil') }), 'rainbow'],
    [card('Hidden Legends', 200406, 'Ultra Rare', '', { name: 'Regice ex' }), 'ice'], [card('FireRed & LeafGreen', 200409, 'Secret Rare', '', { name: 'Zapdos ex' }), 'ice'], [card('FireRed & LeafGreen', 200409, 'Ultra Rare', '', { name: 'Gengar ex' }), 'cosmos'],
    [card('Temporal Forces', 202403, 'Double Rare', '', { name: 'Walking Wake ex', ...full }), 'stars'], [card('Obsidian Flames', 202308, 'Double Rare', '', { name: 'Tyranitar ex', tera: 1, ...area('full') }), 'etched'], [card('Shrouded Fable', 202408, 'Double Rare', 'Starless holo', { name: 'Fezandipiti ex', ...full }), 'sheen'],
    [card('Vivid Voltage', 202011, 'Ultra Rare', '', { name: 'Pikachu VMAX', tags: ['vmax'], ...area('full') }), 'etched'], [card('Brilliant Stars', 202202, 'Ultra Rare', '', { name: 'Charizard VSTAR', tags: ['vstar'], ...full }), 'etched'], [card('SM Base Set', 201702, 'Ultra Rare', '', { name: 'Espeon GX', ...full }), 'web'], [card('SM Base Set', 201702, 'Ultra Rare', '', { name: 'Espeon GX', tags: ['full-art'], ...area('full') }), 'etched'], [card('Paradox Rift', 202311, 'Rare', 'Reverse Holo', { name: 'Iron Moth', paradox: 1 }), 'mirror'], [card('Paradox Rift', 202311, 'Rare', 'Reverse Holo', { name: 'Tyranitar' }), 'tiles'], [card('Hidden Fates: Shiny Vault', 201908, 'Shiny Holo Rare', '', { name: 'Eevee', tags: ['shiny'] }), 'etched'], [card('Flashfire', 201405, 'Secret Rare', '', { name: 'M Charizard EX', ...area('full') }), 'etched'], [card('BREAKthrough', 201511, 'Rare BREAK', '', { name: 'Raichu BREAK', tags: ['break'], ...full }), 'squares'], [card('Black & White', 201104, 'Ultra Rare', '', { name: 'Zekrom', tags: ['full-art'], ...area('full') }), 'sheen'],
    [card('Emerald', 200505, 'Holo Rare', 'Holo', { name: 'Fire Energy', tags: ['basic-energy'] }), 'cosmos'], [card('Power Keepers', 200702, 'Rare', '', { name: 'Fire Energy', tags: ['basic-energy'] }), 'rainbow'], [card('Call of Legends', 201102, 'Common', 'Holo', { name: 'Fire Energy', tags: ['basic-energy'] }), 'mirror'],
  ]) assert.equal(patternOf(c), want, `${c.name} ${c.set} ${c.variant || c.rarity}`);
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
    for (const k in art) assert.ok(['name', 'draw', 'grit', 'tint', 'words', 'over', 'through', 'last'].includes(k), `${key}: ${k}`);
    const code = (art.draw + (art.last ?? '')).replace(/\/\/.*/g, ''); for (const [a, b] of ['()', '{}', '[]']) assert.equal(code.split(a).length, code.split(b).length, `${key}: ${a}${b}`); // a slip there would only show in a browser
    assert.doesNotMatch(code, /^\s*#|\bfx\b/m, key);
  });
});
