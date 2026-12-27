// Words people use, and answers in one order.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ERAS, TAGS } from '../build/tags.js';
import { makeSearch } from '../web/search.js';
const p = (id, name, tags = {}) => ({ id, slug: name.toLowerCase(), name, forms: [], tags }), s = (name, code, era, d, tags = {}) => ({ slug: name.toLowerCase().replace(/\W+/g, '-'), name, code, era, d, tags });
const find = makeSearch({
  pokemon: [p(6, 'Charizard', { gold: 3 }), p(23, 'Ekans'), p(55, 'Golduck', { promo: 1 }), p(144, 'Articuno', { rare: 7 }), p(197, 'Umbreon', { 'alt-art': 2 }), p(25, 'Pikachu')],
  sets: [s('Expedition', 'EX', 'original-series', 200209), s('Brilliant Stars', 'SWSH09 BRS', 'sword-shield', 202202, { gold: 8 }), s('Surging Sparks', 'SV08 SSP', 'scarlet-violet', 202411), s('151', 'MEW', 'scarlet-violet', 202309), s('Obsidian Flames', 'SV03 OBF', 'scarlet-violet', 202308)],
  kinds: TAGS, eras: ERAS, artists: [{ slug: 'yuka-morii', name: 'Yuka Morii' }],
  collections: [{ slug: 'e-reader-series', name: 'e-Reader series', words: 'ereader expedition' }, { slug: 'neo-series', name: 'Neo series', words: 'neo genesis' }, { slug: 'crystal-pokemon', name: 'Crystal Pokémon', words: '' }],
  nicknames: { 'c=e-reader-series': 'e-reader, e-card', 'p=charizard': 'zard', 'p=umbreon&kind=alt-art': 'moonbreon', 'artist=yuka-morii': 'clay', 'set=151': 'sv3.5' },
});
const first = q => { const t = find(q).top[0]; return t.pair ? `${(t.pair.pokemon ?? t.pair.set).name}: ${t.pair.kind.slug}` : `${t.what}: ${t.item.name}`; };
test('e-Reader in every spelling', () => { for (const q of ['e-read', 'e-reader', 'ereader', 'E Reader', 'e-card', 'ecard', 'e-reader era']) assert.equal(first(q), 'collections: e-Reader series', q); });
test('nicknames, also of a pair', () => { assert.equal(first('zard'), 'pokemon: Charizard'); assert.equal(first('moonbreon'), 'Umbreon: alt-art'); assert.equal(first('clay'), 'artists: Yuka Morii'); });
test('what has exactly the name comes before pairs', () => { assert.equal(first('gold star'), 'kinds: Gold Stars'); assert.equal(first('crystal'), 'collections: Crystal Pokémon'); assert.equal(first('gold charizard'), 'Charizard: gold'); });
test('only the last word may be unfinished, unless nothing else fits', () => { assert.equal(first('art rare'), 'kinds: Illustration rares'); assert.ok(!find('gold star').top.some(t => t.pair?.pokemon)); assert.equal(first('sv3'), 'sets: Obsidian Flames'); assert.equal(first('surg spar'), 'sets: Surging Sparks'); });
test('two names give both binders', () => { const r = find('surging sparks pikachu'); assert.equal(r.close, true); assert.deepEqual(r.top.slice(0, 2).map(t => t.item.name), ['Surging Sparks', 'Pikachu']); });
