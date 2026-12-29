// data/in/*.json and what the search makes of them (web/seekown.js): the same "n of N" as the binder says itself.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insideFiles } from '../build/inside.js';
import { shardOf } from '../web/names.js';

const kept = {}; Object.assign(globalThis, { document: { querySelector: () => null, querySelectorAll: () => [] }, matchMedia: () => ({ matches: true }), localStorage: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } });
const { owner, markOf } = await import('../web/seekown.js'), { S } = await import('../web/app/base.js'), data = await import('../web/app/data.js'), { have } = await import('../web/pages.js');
const card = (id, grp, sp, o = {}) => ({ id, pid: parseInt(id), gid: 1, grp, sp, forms: sp.map(() => ''), name: 'Card', no: '1/10', set: 'Base', d: 199901, type: 'Rare', variant: '', price: 10, tags: [], vo: 0, ...o });
// Two versions of a card, a prize card of its own, a stamped prize version, one with two Pokémon, a card with a golden frame, one without a version's letter.
const A = card('10-n', 'a', [4]), A2 = card('10-r', 'a', [4], { vo: 1, tags: ['reverse'] }), B = card('12-h', 'b', [4], { tags: ['prize', 'gold'] }), C = card('9-n', 'c', [6], { tags: ['gold'] }), C2 = card('30-h', 'c', [6], { vo: 1, tags: ['prize'] }), D = card('40-h', 'd', [4, 6], { price: 90 }), E = card('41-h', 'e', [6], { rim: 1 }), F = card('50', 'f', [], { tags: ['trainer'] });
const base = [C, A, A2, B, D, E, F], promos = [C2, A], pockets = [...base, C2], sum = l => l.reduce((a, c) => a + c.price, 0), size = l => { const of = l => ({ cards: new Set(l.map(c => c.grp)).size, pockets: l.length, total: sum(l), all: sum(l) }), o = l.filter(c => !c.tags.includes('prize')), some = o.length ? o : l; return { ...of(some), ...(some.length < l.length && { with: of(l) }) }; };
const at = 'x', sets = [{ slug: 'promos', name: 'Promos', code: '', era: 'old', d: 199901, mixed: true, groups: [2], cards: promos }, { slug: 'base', name: 'Base', code: 'BS', era: 'old', d: 199901, groups: [1], cards: base }], kinds = ['gold', 'prize', 'reverse', 'trainer'].map(slug => ({ slug, name: slug, words: '', cards: pockets.filter(p => p.tags.includes(slug)) }));
const lists = { t: [{ slug: 'none', cards: [] }, { slug: 'bill', cards: [F] }], artist: [{ slug: 'arita', cards: [C, C2, A, A2] }], c: [{ slug: 'first-cards', cards: [A, C] }, { slug: 'all-prizes', cards: [B, C2] }] }, title = { rows: [['p=charmander', 'Charmander'], ['n=duo', 'Duo', 0, 1, 1, 9, 9, 1, 1, '']], shards: Array.from({ length: 128 }, () => ({})) }; title.shards[shardOf('duo')].duo = [D];
const inside = insideFiles({ sets, pockets, kinds, titles: title, lists, at }), item = (x, cards) => ({ name: x.slug, first: 199901, last: 199901, cover: [], ...x, ...size(cards) });
const files = { 'data/home.json': { asOf: '2026-12-26T20:05:26.000Z', popular: [] }, 'data/pokemon.json': { pokemon: [[4, 'charmander'], [6, 'charizard']].map(([id, slug]) => ({ ...item({ slug, id, gen: 1, line: 'x', forms: [], img: null }, pockets.filter(p => p.sp.includes(id))) })) },
  'data/shelves.json': { eras: [{ slug: 'old', name: 'Old', words: '', from: 0 }], sets: sets.map(s => item({ ...s }, s.cards)), kinds: kinds.map(k => item({ slug: k.slug, words: '' }, k.cards)), artists: lists.artist.map(x => item({ slug: x.slug }, x.cards)), trainers: lists.t.map(x => item({ slug: x.slug }, x.cards)), collections: lists.c.map(x => item({ slug: x.slug, words: '' }, x.cards)) },
  'data/tags.json': { p: {}, set: {}, nicknames: {} }, 'data/titles.json': { rows: title.rows }, 'data/numbers.json': { sets: ['promos', 'base'], cards: ['1.1/10', '1.1/10'] }, 'data/where.json': { sets: [['promos', (30).toString(36)], ['base', '9 1 2 s 1 9']] },
  'data/lines/x.json': { line: [{ id: 4, slug: 'charmander', name: 'Charmander' }, { id: 6, slug: 'charizard', name: 'Charizard' }], cards: pockets.filter(p => p.sp.length) }, 'data/kinds/gold.json': { cards: [C, B, E] }, [`data/titles/${shardOf('duo')}.json`]: { duo: [D] } };
for (const k of kinds.slice(1)) files[`data/kinds/${k.slug}.json`] = { cards: k.cards }; for (const s of sets) files[`data/sets/${s.slug}.json`] = { cards: s.cards }; for (const [w, k] of [['artists', 'artist'], ['trainers', 't'], ['collections', 'c']]) for (const x of lists[k]) files[`data/${w}/${x.slug}.json`] = { cards: x.cards }; for (const [k, v] of Object.entries(inside)) files[`data/in/${k}.json`] = v;
globalThis.fetch = async url => files[url] ? { ok: true, json: async () => structuredClone(files[url]) } : { ok: false, status: 404 };
await data.loadIndex(); await data.loadTitles(); const all = { t: data.index.trainers, artist: data.index.artists, kind: data.index.kinds, c: data.index.collections, n: data.titleList() };
const KEYS = ['p=charmander', 'p=charizard', 'set=base', 'set=promos', 'artist=arita', 't=bill', 'c=first-cards', 'c=all-prizes', 'n=duo', 'kind=gold', 'kind=prize', 'kind=reverse', 'kind=trainer'];

test('the search says of every binder what the binder says, whatever someone has and however it’s set', async () => {
  const own = owner(async u => structuredClone(files[u])); await own.need([...KEYS.map(key => ({ key })), { key: 'p=charizard', kind: 'gold' }]); let n = 0;
  for (const list of [['10-n'], ['10-r'], ['10'], ['12-h'], ['30-h', '40-h'], ['40-h'], ['41-h', '50'], pockets.map(p => p.id), ['999-n']]) for (const prints of [true, false]) for (const prizes of [true, false]) {
    have.replace(list); own.mine(have.list()); S.prints = prints; S.prizes = prizes; const o = { lists: all, prints, prizes };
    for (const key of KEYS) for (const frame of key === 'kind=gold' ? [false, true] : [false]) { const b = data.binderOf(key); b.filter.frame = frame ? '1' : ''; if (b.dex || !b.all) await data.load(b); else data.narrow(b); const l = b.whole ?? b.cards, is = [l.filter(data.owned).length, l.length]; b.filter.frame = ''; assert.deepEqual(own.count(key, { ...o, frame, id: { 'p=charmander': 4, 'p=charizard': 6 }[key] }), is, `${key} with ${list} ${prints} ${prizes} ${frame}`); n++; }
    { const b = data.binderOf('p=charizard'); b.filter.kind = 'gold'; data.narrow(b); const l = b.cards, got = own.count('p=charizard', { ...o, id: 6, kind: 'gold' }); assert.deepEqual(got, [l.filter(data.owned).length, l.length], `gold Charizard with ${list}`); b.filter.kind = ''; }
  }
  assert.equal(n, 9 * 4 * (KEYS.length + 1));
});
test('no number rather than a wrong one: files of another day, a list that has changed, a file that isn’t there', async () => {
  const own = owner(async u => { if (u === 'data/in/t.json') return { ...files[u], at: 'yesterday' }; if (u === 'data/in/kind.json') throw new Error('away'); return structuredClone(files[u]); }); have.replace(['50']); own.mine(have.list());
  await assert.rejects(own.need([{ key: 't=bill' }])); await assert.rejects(own.need([{ key: 'kind=gold' }])); assert.equal(own.ready('t=bill'), false); assert.equal(own.count('t=bill', { lists: all, prints: true }), null);
  await own.need([{ key: 'artist=arita' }]); assert.deepEqual(own.count('artist=arita', { lists: all, prints: true, prizes: true }), [0, 4]); own.mine(['10-n']); assert.equal(own.count('artist=arita', { lists: { ...all, artist: [{ slug: 'new' }, ...all.artist] }, prints: true, prizes: true }), null); assert.notEqual(markOf([{ slug: 'ab' }, { slug: 'c' }]), markOf([{ slug: 'a' }, { slug: 'bc' }]));
});
