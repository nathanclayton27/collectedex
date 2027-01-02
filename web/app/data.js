// Where binders come from. The index knows every Pokémon, set, kind of card and artist; a binder's cards are fetched when it's opened.
import { piecesAt, REF, priceLabel } from '../calc.js';
import { familyName, PRIZES, shardOf } from '../names.js';
import { getJson, have, wish } from '../pages.js';
import { address, inked, large, marked } from '../pictures.js';
import { foilClip, foilOf } from '../foil.js';
import { KEY, makeCardSearch, makeSearch } from '../search.js';
import { esc, S, store, total } from './base.js';
import { pairName, setsWith, unpacked } from '../share.js';
import { besides, copiesOf, worthOf } from '../copies.js';
import { lookOf, putOn, relook, settle, stands, takeOff } from '../stand.js';
import { fromLink, made, madeOne, nameless, ownBy, pagesOf as slotsOf, perPage, resize } from '../made.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = d => d % 100 ? `${MONTHS[d % 100 - 1]} ${Math.floor(d / 100)}` : `${Math.floor(d / 100)}`;
const FULL = /Full Art|Alt Art|Alternate|Rainbow|Gold|Secret|Illustration|SIR|Gallery|Hyper|Shiny|LEGEND|LV\.X|BREAK|Amazing|VMAX|VSTAR|Ultra/;
// A color for a binder's own light, from its name.
const tone = key => { let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 360; return [`hsl(${h} 58% 40%)`, `hsl(${h} 56% 18%)`]; };

export const index = { ready: false };
let find, tagNames, searchIn;
const known = new Map(); // "p=charizard" → binder
export const byId = new Map(); // every card that has been loaded

// A pocket from the lists, as the app uses it.
export function toCard(p, binder) {
  const old = byId.get(p.id), hand = p.date !== undefined, f = foilOf(p), name = hand ? p.name.replace(/\s+[A-Z]{0,5}\d+[a-z]?(\/[A-Z]{0,3}\d+)?(?=$| \()/, '') : p.no && p.name.endsWith(` ${p.no.split('/')[0]}`) ? p.name.slice(0, -p.no.split('/')[0].length - 1) : p.no ? p.name.replace(/ [A-Z-]{0,5}\d*[A-Za-z]?$/, m => /\d/.test(m) ? '' : m) : p.name;
  const c = {
    id: p.id, mark: p.mark ?? p.id, pid: p.pid && String(p.pid), gid: p.gid, grp: p.grp ?? p.id, vo: p.vo ?? 0, ask: p.ask, sp: p.sp, forms: p.forms, name: name.replace(/ Prism Star$/, ' ◇').replace(/ Star$/, ' ★').replace(/ Star δ$/, ' ★ δ'),
    no: (hand ? p.name.match(/[A-Z]{0,5}\d+[a-z]?(\/[A-Z]{0,3}\d+)?(?=$| \()/)?.[0] : p.no) ?? '', nr: p.pn, set: p.set, d: p.d, date: hand ? p.date : `${p.about ? 'about ' : ''}${when(p.d)}`, year: Math.floor(p.d / 100), lang: p.lang ?? 'EN',
    rarity: p.type || '', variant: (p.variant || '').replace('Reverse Holo', 'Reverse holo'), price: p.price ?? null, odd: p.odd ?? p.review, alone: p.alone, kept: /^(pinned|doubtful)$/.test(p.saved ?? p.status), said: /^(pinned|doubtful)$/.test(p.saved ?? p.status) ? `PriceCharting, ${REF}` : priceLabel({ status: p.status }), like: p.like, stage: p.stage, rim: p.rim, tera: p.tera, paradox: p.paradox, join: p.join, tags: p.tags ?? [], note: p.note, pairStart: p.pairStart,
    url: p.url || `https://www.tcgplayer.com/product/${p.pid}`, img: marked(address(p.img), p.st) || null, big: marked(large(p.img), inked(p.st, f)) || null, page: marked(large(p.img), p.st) || null, area: f, clip: foilClip(f), foil: f.kind === 'none' ? 0 : 2,
    grade: f.kind === 'full' || FULL.test(p.type) ? 2 : f.kind === 'none' ? 0 : 1, facts: old?.facts, binder,
  };
  byId.set(c.id, c);
  return c;
}
export const owned = c => have.has(c);

// What a Pokémon and everything it evolves from and into are called together.
let values;
export const familyOf = members => familyName(members, values);

// ── the index ──
export async function loadIndex() {
  const [home, { pokemon }, shelves] = await Promise.all(['data/home.json', 'data/pokemon.json', 'data/shelves.json'].map(u => getJson(u)));
  Object.assign(index, { ready: true, home, pokemon, ...shelves, stale: Date.now() - Date.parse(home.asOf) > 4 * 24 * 3_600_000, day: new Date(home.asOf).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) /* the day of the prices, as on every other page */ });
  values = new Map(pokemon.map(p => [p.slug, p.total]));
  tagNames = new Map(shelves.kinds.map(k => [k.slug, k.name]));
  searchIn = { pokemon, ...shelves }; // the search itself is made when it's first used
  index.popular = home.popular.map(({ key, fan }) => { const b = binderOf(key); if (b) b.fan = fan.map(p => toCard(p, b)); return b; }).filter(Boolean);
}
// For pages that only need it now and then: loaded once, whoever asks first.
let loading;
export const needIndex = async () => { if (!index.ready) await (loading ??= loadIndex().catch(e => { loading = null; throw e; })); };
// Which kinds of card each Pokémon and set has, and what else people call a binder: for the search, and for kinds that are put together from the sets.
let tags;
const loadTags = () => tags ??= getJson('data/tags.json').then(t => { for (const p of index.pokemon) p.tags = t.p[p.slug] ?? {}; for (const s of index.sets) s.tags = t.set[s.slug] ?? {}; for (const c of index.collections) c.tags = t.c?.[c.slug] ?? {}; searchIn.nicknames = t.nicknames; }).catch(e => { tags = null; throw e; });
let cardSets = []; // the sets' addresses, in the order the card index counts them
// The pocket a search result stands for: a version someone has, else the first one on show.
export const cardIn = (b, slug, no, typed = '') => { const groups = new Set(index.sets.find(s => s.slug === slug)?.groups), fits = c => groups.has(c.gid) && c.no === no, low = s => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `, said = low(typed).replace(/\bfirst ed/, '1st ed'), asked = said.trim() ? b.all.filter(c => fits(c) && c.variant && said.includes(low(c.variant))).sort((x, y) => y.variant.length - x.variant.length)[0] : undefined; return asked ?? (have.any() ? b.every.find(c => fits(c) && owned(c)) : undefined) ?? b.cards.find(fits) ?? b.every.find(fits) ?? b.all.find(fits); };
export const slugOfSet = i => cardSets[i];
// Every card title has a binder too, for the search only. Their index is fetched when someone starts to search, or when an address asks for one.
const TITLE_KINDS = ['Pokémon card', 'Trainer card', 'Energy card'];
let titles, titlesBySlug = new Map(), findCards;
export const loadTitles = () => titles ??= Promise.all([...['data/titles.json', 'data/numbers.json'].map(u => getJson(u)), loadTags()]).then(async ([{ rows }, { sets, cards }]) => {
  const breathe = () => new Promise(r => setTimeout(r)); // someone is typing meanwhile
  const list = rows.filter(r => r.length > 2).map(([key, name, kind, cards, pockets, total, all, first, last, img, w, lack]) => ({ slug: key.slice(2), name: name.replace(/ Star$/, ' ★'), said: name, kind, cards, pockets, total, all, first, last, img, ...(lack && { lack }), ...(w && { with: { cards: w[0], pockets: w[1], total: w[2], all: w[3], lack: w[4] } }) }));
  cardSets = sets; titlesBySlug = new Map(list.map(t => [t.slug, t]));
  await breathe(); find = makeSearch({ ...searchIn, titles: list }); await breathe();
  findCards = makeCardSearch({ titles: rows.map(([key, name]) => ({ key, name })), cards, sets: sets.map(slug => index.sets.find(s => s.slug === slug) ?? { name: '', d: 0 }) }); // a page that stays open doesn't know a set that was added since
}).catch(e => { titles = null; throw e; });
export const titlesReady = () => titlesBySlug.size > 0;
export const titleList = () => [...titlesBySlug.values()]; // in the order of data/titles.json
// Each foil of the foil room (/foils) has a binder too, for its address only. Their index comes when one is asked for, or when a card is opened (foilname.js).
let foils, foilsByKey = new Map();
export const loadFoils = () => foils ??= getJson('data/foils.json').then(({ rooms }) => { foilsByKey = new Map(rooms.map(r => [r.key, r])); return rooms; }).catch(e => { foils = null; throw e; });
// Like binderOf, for keys from an address or a saved list.
export async function findBinder(key) { if (key?.startsWith('made=') && !madeOne(key.slice(5)) || key?.startsWith('mine=') && !have.list().length || key?.startsWith('wish=') && !wish.list().length) return null; if (key?.startsWith('n=')) await loadTitles().catch(() => {}); if (key?.startsWith('foil=')) await loadFoils().catch(() => {}); return key ? binderOf(key) : null; }

// A kind of card as it's called on one card: "Gold Stars" → "Gold Star".
export const tagOn = slug => (tagNames.get(slug) ?? slug).replace(/^All /, '').replace(/(?<!spec|ser)ies$/i, 'y').replace(/(?<!s|specie)s\b(?=$| past)/i, '').replace(/^Trainer and Galarian Gallery$/, 'Gallery card');

const make = (key, o) => { const [hero, heroDark] = tone(key); const b = { key, hero, heroDark, filter: {}, ...o }; known.set(key, b); return b; };
const span = x => ({ first: x.first && Math.floor(x.first / 100), last: x.last && Math.floor(x.last / 100) });
// With or without prize and staff cards, as someone wants it.
const figures = x => { const f = S.prizes && x.with || x; return { count: f.cards, printings: f.pockets, total: f.total, totalAll: f.all, lack: f.lack?.[0], lackAll: f.lack?.[1] }; };
export function setPrizes(on) { S.prizes = on; store.set('prizes', on); for (const b of known.values()) { if (b.figures) Object.assign(b, figures(b.figures)); if (b.all) narrow(b); } }
// The binder an address stands for, or null. Its cards may not be there yet.
export function binderOf(key) {
  if (known.has(key)) return known.get(key);
  const [what, slug] = key.split('='), common = x => ({ slug, name: x.name, rank: x.rank, ...figures(x), figures: x });
  if (what === 'p') { const x = index.pokemon.find(p => p.slug === slug); return x ? make(key, { type: 'Pokémon', ...common(x), ...span(x), src: x.img, gen: x.gen, by: x.by, face: x.face, line: x.line, file: `data/lines/${x.line}.json` }) : null; }
  if (what === 'set') { const x = index.sets.find(s => s.slug === slug) ?? index.sets.find(s => s.was?.includes(slug)); if (x && x.slug !== slug) return binderOf(`set=${x.slug}`); return x ? make(key, { soon: x.soon, type: x.mixed ? 'Collection' : 'Set', ...common(x), src: x.cover[0], logo: x.logo, symbol: x.symbol, first: Math.floor(x.d / 100), last: Math.floor((x.mixed ? x.last : x.d) / 100), byNumber: !x.mixed, nums: x.nums, file: `data/sets/${slug}.json` }) : null; }
  // One kind of card in one set (build/pairs.js): that set's own file, and of its cards only these. Which ones are pages of their own only the pages know; the app opens any.
  if (what === 'kind' && slug.includes('/')) {
    const [k, s] = slug.split('/'), kind = index.kinds.find(x => x.slug === k), set = index.sets.find(x => x.slug === s) ?? index.sets.find(x => x.was?.includes(s)); if (!kind || !set) return null; if (set.slug !== s) return binderOf(`kind=${k}/${set.slug}`);
    return make(key, { type: kind.name, slug, name: pairName(kind, set), src: set.cover[0], first: Math.floor(set.d / 100), last: Math.floor((set.mixed ? set.last : set.d) / 100), byNumber: !set.mixed, file: `data/sets/${set.slug}.json`, only: k });
  }
  if (what === 'kind') { const x = index.kinds.find(k => k.slug === slug); return x ? make(key, { type: 'Kind of card', ...common(x), ...span(x), src: x.cover[0], eras: x.eras, large: x.big, file: `data/kinds/${slug}.json` }) : null; }
  if (what === 'artist') { const x = index.artists.find(a => a.slug === slug); return x ? make(key, { type: 'Artist', ...common(x), ...span(x), src: x.cover[0], file: `data/artists/${slug}.json` }) : null; }
  if (what === 't') { const x = index.trainers.find(t => t.slug === slug); return x ? make(key, { type: x.kind === 'character' ? 'Character' : 'Trainer card', ...common(x), ...span(x), src: x.cover[0], file: `data/trainers/${slug}.json` }) : null; }
  // Someone's own cards, or a collection that was shared: put together from the sets they're in.
  if (what === 'wish') return make(key, { type: 'Your wish list', slug, name: 'My wish list', ids: () => wish.list() });
  if (what === 'mine') return make(key, { type: 'Your cards', slug, name: 'My collection', ids: () => have.list() });
  if (what === 'cards') { const [code, from, wished] = slug.split('~'), its = wished ? 'wish list' : 'collection', { ids, cut } = unpacked(code), who = (from ?? '').replace(/[^\p{L}\p{N} &.'’-]/gu, '').slice(0, 24).trim(); return ids.length ? make(key, { type: `Shared ${its}`, slug, name: who ? `${who}${/s$/i.test(who) ? '’' : '’s'} ${its}` : `Shared ${its}`, cut, about: cut ? 'The end of this link is missing, and some cards with it. Ask for it again.' : '', ids: () => ids }) : null; }
  // Binders someone put together themselves (made.js), and one that came as a link. slots: the pockets, some of them empty.
  if (what === 'made') { const x = madeOne(slug); return x ? make(key, { type: 'Your binder', slug, name: x.name, size: x.size, slots: x.slots, ids: () => known.get(key).slots.filter(Boolean) }) : null; }
  if (what === 'plan') { const x = fromLink(slug); return x ? make(key, { type: 'Shared binder', slug, name: x.name, size: x.size, slots: x.slots, cut: x.cut, about: x.cut ? 'The end of this link is missing, so some cards may be too. Ask for it again.' : '', ids: () => x.slots.filter(Boolean) }) : null; }
  if (what === 'c') { const x = index.collections.find(c => c.slug === slug); return x ? make(key, { type: 'Collection', ...common(x), ...span(x), src: x.cover[0], about: x.about, dex: /^first-cards/.test(slug), file: `data/collections/${slug}.json` }) : null; }
  if (what === 'foil') { const x = foilsByKey.get(slug); return x ? make(key, { type: 'Foil', ...common(x), first: x.first, last: x.last, src: x.card.img, about: x.tell, file: `data/foils/${slug}.json` }) : null; }
  if (what === 'n') { const x = titlesBySlug.get(slug); return x ? make(key, { type: TITLE_KINDS[x.kind], ...common(x), ...span(x), src: address(x.img) || null, file: `data/titles/${shardOf(slug)}.json`, part: slug }) : null; }
  return null;
}

// ── a binder's cards ──
// The last dozen files; the cards made from the others stay with their binders.
const files = new Map(), file = url => {
  let p = files.get(url); if (p) files.delete(url); else p = getJson(url).catch(e => { if (files.get(url) === p) files.delete(url); throw e; });
  files.set(url, p); if (files.size > 12) files.delete(files.keys().next().value); return p;
};
// The cards with these ids, from as few files as they need. A card saved without its printing is found by its product.
export async function fetchIds(ids) {
  const want = new Set(ids), need = setsWith(ids, (await file('data/where.json')).sets), out = new Map(), got = [];
  // Many at a time: a large collection is in a hundred sets, and on a slow line waiting for each answer takes longer than the files do. Older browsers and servers take them six at a time by themselves.
  let next = 0; await Promise.all(Array.from({ length: 24 }, async () => { while (next < need.length) { const i = next++; got[i] = (await file(`data/sets/${need[i]}.json`)).cards.filter(c => want.has(c.id) || want.has(String(c.pid))); } }));
  for (const l of got) for (const c of l) out.set(c.id, c); // in the order of the sets, whichever came first
  return [...out.values()].sort((x, y) => x.d - y.d);
}
// The Pokédex binders have a pocket for each Pokémon, with the first card it got. Someone who has another card of it sees that one there: the dearest, and no card twice.
// So a card with two Pokémon counts for one of them, here and on Profile (tally.js).
// Which of someone's cards stands in the pocket of each of these, or null where it stays as it is. Also for the wall (../wall.js).
export function inDex(stock, mine) {
  const best = new Map(), taken = new Set(stock.map(c => c.id)), single = c => c.sp.length === 1;
  for (const c of mine) for (const id of c.sp ?? []) best.set(id, [...best.get(id) ?? [], c]);
  for (const l of best.values()) l.sort((x, y) => single(y) - single(x) || (y.price ?? 0) - (x.price ?? 0) || parseInt(x.id) - parseInt(y.id) || (x.id < y.id ? -1 : 1)); // of two at the same price always the same one, wherever the list comes from
  return stock.map(c => { const own = owned(c) ? null : best.get(c.sp?.[0])?.find(x => !taken.has(x.id)); if (own) taken.add(own.id); return own ?? null; });
}
async function withOwn(b) {
  b.stock ??= b.all; if (!have.any()) return b.stock;
  const ids = have.list(), now = ids.join(); if (b.filled?.ids === now) return b.filled.cards;
  let mine; try { mine = await fetchIds(ids); } catch (e) { console.error(e); return b.stock; } // without one's own cards rather than not at all
  const own = inDex(b.stock, mine), cards = b.stock.map((c, i) => own[i] ? toCard(own[i], b) : c);
  b.filled = { ids: now, cards }; return cards;
}
// Just these cards, without the index, for a page that shows only a few (case.js).
export const fewCards = async ids => ids.length ? (await fetchIds(ids)).map(p => toCard(p)) : [];
// Cards that came with a page's own data (games/frame.js).
export const asCards = list => list.map(p => toCard(p));
// These cards, from what's been loaded or from their sets' files: every version of a card, whatever the binder shows (finder.js).
export async function cardsWith(ids, b) { const need = ids.filter(id => !byId.has(id)); if (need.length) for (const p of await fetchIds(need)) toCard(p, b); return ids.map(id => byId.get(id)); }
async function fetchCards(b, era) {
  if (b.ids) { const ids = b.ids(), key = ids.join(); if (b.got?.key !== key) b.got = { key, cards: fetchIds(ids) }; const mine = b.got; try { return (await mine.cards).map(c => toCard(c, b)); } catch (e) { if (b.got === mine) b.got = null; throw e; } } // it's opened twice when the page starts with it
  if (!b.large) { const f = await file(b.file), { cards, line } = b.part ? { cards: f[b.part] } : f; if (line) b.members = line; return (b.only ? cards.filter(c => c.tags.includes(b.only)) : cards).map(c => toCard(c, b)); }
  // Kinds with thousands of cards have no list of their own: they're put together from the sets of one era.
  const home = new Map(index.sets.filter(s => !s.mixed).flatMap(s => s.groups.map(g => [g, s.era]))), eraOf = c => home.get(c.gid) ?? index.eras.findLast(e => e.from <= c.d).slug;
  await loadTags();
  const from = index.sets.filter(s => (s.mixed || s.era === era) && s.tags[b.slug]), lists = await Promise.all(from.map(s => file(`data/sets/${s.slug}.json`)));
  // By id: a few cards are in the files of two sets.
  return [...new Map(lists.flatMap(f => f.cards.filter(c => c.tags.includes(b.slug) && eraOf(c) === era)).map(c => [c.id, c])).values()].sort((x, y) => x.d - y.d).map(c => toCard(c, b));
}
export async function load(b) {
  if (b.large) { b.eraList = index.eras.filter(e => b.eras[e.slug]); if (!b.eraList.some(e => e.slug === b.filter.era)) b.filter.era = b.eraList.at(-1).slug; const era = b.filter.era; if (b.loadedEra !== era) { const all = await fetchCards(b, era); if (b.filter.era !== era) return load(b); b.all = all; b.loadedEra = era; } }
  else if (b.slug === 'all' && b.ids) b.all = await fetchCards(b); // one's own cards change all the time
  else if (b.slots) { const x = b.key.startsWith('made=') && madeOne(b.slug); if (x) Object.assign(b, { name: x.name, size: x.size, slots: x.slots }); const all = await fetchCards(b), got = new Map([...all.map(c => [c.pid, c]), ...all.map(c => [c.id, c])]); b.slots = b.slots.map(id => got.get(id)?.id ?? id); b.all = b.slots.map(id => got.get(id)).filter(Boolean); } // one saved before it had a price is found by its product
  else b.all ??= await fetchCards(b);
  if (b.dex) b.all = await withOwn(b);
  if (b.key.startsWith('t=')) b.strip = (await file(b.file)).strip; // the Trainer's photo strip (build/strips.js), for the first page
  for (const c of b.all) byId.set(c.id, c); // another binder may have brought its own copy of a card since
  narrow(b);
  return b;
}

// Cards that don't say which form they show. For most Pokémon that's the ordinary one, but these have no ordinary form.
const unnamed = forms => forms.some(f => /^.$|Cloak$| Sea$|^(Land|Sky) Forme$/.test(f)) ? 'Not labeled' : 'Regular';
// Applies the filters (evolution line, form, kind of card) and works out which ones to offer.
export function narrow(b) {
  const f = b.filter; let list = b.all; if (b.slots) Object.assign(f, { by: '', kind: '' });
  // Prize and staff cards that are left out, unless they're asked for or someone has them. A binder of nothing else shows them.
  b.hidden = [];
  const hide = !S.prizes && !b.ids && !b.key.startsWith('foil=') && !PRIZES.has(b.slug) && !PRIZES.has(f.kind) && list.some(c => !c.tags.includes('prize') || owned(c)) ? c => c.tags.includes('prize') && !owned(c) : null, everything = list;
  if (hide) list = list.filter(c => !hide(c));
  b.choices = {};
  // Cards that only belong here if someone says so.
  if (b.key === 'kind=gold') { const rims = list.filter(c => c.rim && !c.tags.includes('gold')).length; if (rims) b.choices.frame = [['1', `Gold-framed cards too (${rims})`]]; if (!f.frame) list = list.filter(c => !c.rim || c.tags.includes('gold')); }
  if (b.members) {
    const me = b.members.find(m => m.slug === b.slug) ?? b.members[0], who = f.line ? b.members : [me], formsOf = c => who.filter(s => c.sp.includes(s.id)).map(s => c.forms[c.sp.indexOf(s.id)]);
    list = list.filter(c => formsOf(c).length);
    const forms = new Set(list.flatMap(formsOf)), named = [...forms].filter(Boolean).sort((x, y) => x.localeCompare(y));
    if (b.members.length > 1) b.choices.line = [['', `Just ${me.name}`], ['1', familyOf(b.members) === 'Eeveelutions' ? 'All Eeveelutions' : 'Whole family']];
    if (forms.size > 1) b.choices.form = [['', 'All forms'], ...(forms.has('') ? [['-', unnamed(named)]] : []), ...named.map(x => [x, x])];
    if (f.form && !b.choices.form?.some(x => x[0] === f.form)) f.form = '';
    if (f.form) list = list.filter(c => formsOf(c).includes(f.form === '-' ? '' : f.form));
    if (hide) b.hidden = everything.filter(c => hide(c) && formsOf(c).length && (!f.form || formsOf(c).includes(f.form === '-' ? '' : f.form)) && (!f.kind || c.tags.includes(f.kind)));
    b.title = f.line ? familyOf(b.members) : me.name;
  } else if (hide) b.hidden = everything.filter(c => hide(c) && (!f.kind || c.tags.includes(f.kind)));
  if (b.eraList?.length > 1) b.choices.era = b.eraList.map(e => [e.slug, `${e.name} (${b.eras[e.slug].toLocaleString('en-US')})`]);
  const tally = new Map(); for (const c of list) for (const t of c.tags) tally.set(t, (tally.get(t) ?? 0) + 1);
  const kinds = index.kinds.filter(k => k.slug !== (b.only ?? b.slug) && tally.get(k.slug) && tally.get(k.slug) < list.length);
  if (b.dex) f.kind = ''; else if (kinds.length > 1) b.choices.kind = [['', 'All kinds of card'], ...kinds.map(k => [k.slug, `${k.name} (${tally.get(k.slug).toLocaleString('en-US')})`])];
  if (f.kind && !kinds.some(k => k.slug === f.kind)) f.kind = '';
  if (f.kind) list = list.filter(c => c.tags.includes(f.kind));
  if (list.length > 9) b.choices.by = b.key === MINE ? [['', 'Most expensive first'], ['old', 'Oldest first'], ['new', 'Newest first'], ['name', 'A to Z']] : [['', b.dex ? 'Pokédex order' : b.byNumber ? 'By number' : 'Oldest first'], ['new', b.dex ? 'Last ones first' : b.byNumber ? 'Highest number first' : 'Newest first'], ['dear', 'Most expensive first'], ['name', 'A to Z']];
  if (f.by && !(b.key === MINE ? ['old', 'new', 'name'].includes(f.by) : Object.hasOwn(BY, f.by))) f.by = '';
  if (b.slots) b.choices = {}; // they stand where someone put them
  b.every = list; b.one = onePer(list);
  const filtered = Object.entries(f).some(([k, v]) => v && k !== 'era' && k !== 'by' && k !== 'size') || b.large;
  const sum = l => l.reduce((a, c) => a + (c.price ?? 0), 0), no = l => l.filter(c => c.price == null).length;
  b.base = b.now = { count: b.one.length, printings: list.length, total: sum(firsts(list)), totalAll: sum(list), lack: no(firsts(list)), lackAll: no(list), first: list.length ? Math.min(...list.map(c => c.year)) : 0, last: list.length ? Math.max(...list.map(c => c.year)) : 0, filtered };
  choose(b);
}
const byGroup = list => { const m = new Map(); for (const c of list) m.has(c.grp) ? m.get(c.grp).push(c) : m.set(c.grp, [c]); return [...m.values()]; };
const firsts = list => byGroup(list).map(l => l.reduce((x, y) => y.vo < x.vo ? y : x));
// One per card: a version you have, else the first one.
const onePer = list => { const keep = new Set(byGroup(list).map(l => l.find(owned) ?? l.reduce((x, y) => y.vo < x.vo ? y : x))); return list.filter(c => keep.has(c)); };
// In the order someone wants. The pieces of one card stay together.
// Someone's own cards begin with the dearest; there "old" is the order every other binder has.
const MINE = 'mine=all', orderOf = b => b.filter.by || (b.key === MINE ? 'dear' : '');
export const byDate = b => ['', 'old'].includes(orderOf(b));
export const oldest = b => b.key === MINE ? 'old' : '';
const lists = new WeakMap(), BY = { new: () => 0, dear: (a, b) => Math.max(...b.map(c => c.price ?? -1)) - Math.max(...a.map(c => c.price ?? -1)), name: (a, b) => a[0].name.localeCompare(b[0].name) };
function inOrder(list, by) {
  if (!Object.hasOwn(BY, by ?? '')) return list; const kept = lists.get(list) ?? lists.set(list, {}).get(list); if (kept[by]) return kept[by];
  const units = []; for (let i = 0, n; i < list.length; i += n) units.push(list.slice(i, i + (n = piecesAt(list, i))));
  return kept[by] = (by === 'new' ? units.reverse() : units.sort(BY[by])).flat();
}
export function choose(b) { if (!b?.every) return; if (!S.prints) b.one = onePer(b.every); const l = S.prints || b.slots ? b.every : b.one, own = have.any() && b.filter.own; b.base ??= b.now; b.now = b.base; b.whole = own ? l : null; b.full = own === 'no' ? inOrder(l, orderOf(b)) : null; /* where a missing card's pocket really is (paper.js) */ b.cards = inOrder(own ? l.filter(c => owned(c) === (own === 'yes')) : l, orderOf(b)); if (own) { const sum = b.cards.reduce((a, c) => a + (c.price ?? 0), 0), y = b.cards.map(c => c.year), g = new Set(b.cards.map(c => c.grp)); b.now = { ...b.base, count: g.size, printings: S.prints || b.slots || b.dex ? b.cards.length : b.every.filter(c => g.has(c.grp)).length, total: sum, totalAll: sum, lack: b.cards.filter(c => c.price == null).length, lackAll: b.cards.filter(c => c.price == null).length, first: y.length ? Math.min(...y) : 0, last: y.length ? Math.max(...y) : 0, filtered: true }; } }
// The pages of a binder with pockets of its own, for this many across and down. null: an empty pocket.
export function slotPages(b, cols, rows) { const now = cols === rows ? String(cols) : `${cols}x${rows}`, by = new Map(b.every.map(c => [c.id, c])); return slotsOf(now === b.size ? b.slots : resize(b.slots, b.size, now), perPage(now)).map(p => p.map(id => by.get(id) ?? null)); }
export const titleOf = b => b.title ?? b.name;
// The symbol of a set, as it's printed on its cards, on a white disc: some are black, some white, all can be read on it.
export const emblem = (url, cls = '') => url ? `<i class="emblem${cls}"><img crossorigin="anonymous" src="${esc(address(url))}" alt="" loading="lazy" decoding="async"></i>` : '';
export const symbolOf = c => (index.sets.find(s => !s.mixed && s.groups.includes(c.gid)) ?? index.sets.find(s => s.name === c.set))?.symbol;
// The figures that go with what's on show: all versions, or one of each card. part: how many of them the total is for, when some have no price: "for 1 of them".
export function worth(b) {
  const { all, ...w } = figuresOf(b), lack = (all ? (b.now ?? b).lackAll : (b.now ?? b).lack) ?? 0, part = lack && lack < w.n ? `for ${(w.n - lack).toLocaleString('en-US')} of them` : '';
  return { ...w, ...(part && { part }), label: part || (lack && lack === w.n ? 'yet' : w.label) };
}
function figuresOf(b) {
  const x = b.now ?? b;
  if (b.dex) return { all: true, n: x.printings, what: 'Pokémon', total: x.totalAll ?? x.total, label: 'for one card of each' };
  if (b.slots) return { all: true, n: x.printings, what: 'cards', total: x.totalAll ?? x.total, label: 'for all of them' };
  return S.prints ? { all: true, n: x.printings, what: 'versions', total: x.totalAll ?? x.total, label: 'for all versions' } : { n: x.count, what: 'cards', total: x.total, label: 'for one of each card' };
}
// What there's more than one of among someone's own cards: totals count one of each. "plus $7,192 for 468 spares", or nothing.
export const sparesIn = list => { const l = list.filter(c => copiesOf(c) > 1), by = new Map(l.map(c => [c.id, c.price])); return besides(worthOf(l.map(c => [c.id, copiesOf(c) - 1]), id => by.get(id)), total); };
// Pages that have this binder among many like it: [[address, what it says]]. On its first page where there's room, in the options of a phone, and in the text under the binder (build/overviews.js).
export const amongAll = b => b.by || b.face ? [...(b.face && !b.filter?.line ? [[`face/${b.slug}`, 'Flipbook']] : []), ...(b.by ? [[`artists/${b.slug}`, `By ${b.by} artists`]] : [])] : b.symbol && b.key.startsWith('set=') ? [[`symbols#${b.slug}`, 'All set symbols']] : b.key.startsWith('kind=') ? [[`kinds#${b.slug}`, 'All kinds of card']] : b.key.startsWith('artist=') ? [[`artists#${b.slug}`, 'All artists']] : b.key.startsWith('t=') && b.strip?.length ? [[`trainers#${b.slug}`, 'All photo strips']] : [];
export const sparesOf = b => b.key === 'mine=all' ? sparesIn(b.every ?? b.cards ?? []) : '';
export const years = b => { const x = b.now ?? b; return !x.first ? '' : x.first === x.last ? `${x.first}` : `${x.first}–${x.last}`; };

// ── pins ── The binders someone wants first on the front page (not those on their shelf: ../stand.js), a new one first until they’re put in another order. Each keeps its filters, so it opens the way it was left.
let pins = [];
// Read again before every change, so two open tabs don't undo each other's pins.
const readPins = () => { const l = store.get('pins', pins); pins = Array.isArray(l) ? l.filter(p => typeof p?.key === 'string') : []; };
readPins();
export const pinsAgain = () => { readPins(); return loadPins(); };
const savePins = () => store.set('pins', pins);
export const pinned = b => pins.some(p => p.key === b.key);
export function pin(b, on) { settle(); readPins(); pins = pins.filter(p => p.key !== b.key); if (on) pins.unshift({ key: b.key, filter: { ...b.filter } }); return savePins(); }
export function keepPin(b) { readPins(); const p = pins.find(x => x.key === b.key); if (p) { p.filter = { ...b.filter }; savePins(); } relook(b.key, b.filter); }
// Whether it stands on their shelf, how it was set there, and putting it there or taking it off. A set they have a card of stands there by itself.
const some = b => !!b.all?.some(owned);
export const shelved = b => stands(b.key, some(b));
export const shelfLook = b => { const f = lookOf(b.key); return f && { line: false, form: '', kind: '', ...f }; };
export const shelve = (b, on) => on ? putOn(b.key, some(b), b.filter) : !!takeOff(b.key);
// Another order. keys: those on the front page. One that couldn't be loaded today isn't among them and stays in its place.
export function orderPins(keys) { readPins(); const of = new Map(pins.map(p => [p.key, p])), next = keys.filter(k => of.has(k)); let i = 0; pins = pins.map(p => next.includes(p.key) ? of.get(next[i++]) : p); return savePins(); }
// Their cards are needed for the front page. One that doesn't load, or no longer exists, is left out this time.
export const loadPins = () => Promise.allSettled(pins.map(async p => { const b = await findBinder(p.key); if (!b) return; Object.assign(b.filter, p.filter); await load(b); }));
// Pinned with "Missing only" and complete by now: show all of it again, or the front page would have nothing to show for it.
export function fillPins() { for (const { key } of pins) { const b = known.get(key); if (b?.every && !b.cards?.length && b.filter.own) { b.filter.own = ''; choose(b); keepPin(b); } } }
// The lists on the front page: pinned ones, then the popular ones.
export function front() { const mine = pins.map(p => binderOf(p.key)).filter(b => b?.cards?.some(c => c.img)); return [...mine, ...index.popular.filter(b => !mine.includes(b))]; }

// ── what only an opened card needs ──
export async function factsOf(c) {
  if (c.facts || !c.gid) return c.facts;
  try { c.facts = (await file(`data/facts/${c.gid}.json`))[c.pid] ?? {}; } catch { return null; }
  const [low, mid] = c.facts.lm?.[c.id.split('-')[1] ?? ''] ?? c.facts.lm?.[c.mark.split('-')[1] ?? ''] ?? [];
  c.low = low ?? null; c.mid = mid ?? null;
  return c.facts;
}

// ── search ── Binders of every sort, best first; pairs such as "gold charizard" open with the filter set.
export function search(text) {
  text = text.slice(0, 160); // no card is asked for in more letters, and a whole page pasted by mistake took half a minute
  if (!find && searchIn) find = makeSearch(searchIn);
  let r = find?.(text); if (!r) return null;
  // "sm 5" and "swsh 7" are sets too, written apart.
  const joint = /^[a-z]{2,5}[ -]\d{1,3}$/i.test(text.trim()) && text.trim().replace(/[ -]/, ''), other = joint && find(joint); if (other && !other.close && other.sets.length) { r = other; text = joint; }
  // A name written apart: "mew two", "snor lax". Only when nothing fits as it was typed.
  const whole = r.close && /^\S+( \S+){1,2}$/.test(text.trim()) && text.trim().replace(/ /g, ''), one = whole && find(whole); if (one && !one.close && one.top.length) { r = one; text = whole; }
  // Single cards lead when a number was typed or nothing else fits, else they follow the binders.
  const cards = (findCards?.(text) ?? []).map(x => ({ b: binderOf(x.key), card: x, name: x.name.replace(/ Star$/, ' ★'), set: index.sets.find(s => s.slug === cardSets[x.set]) })).filter(x => x.b && x.set), first = cards.length && (r.close || /\d/.test(text) && !/^[a-z]+\d+$/i.test(text.trim())), alone = first && r.close && (cards[0].card.read || /^[a-z]{0,5}[ -]?\d{1,3}[a-z]?(\/\w+)?$/i.test(text.trim()));
  const list = r.top.map(({ what, item, pair: p }) => { if (!p) return { b: binderOf(`${KEY[what]}=${item.slug}`) }; const base = binderOf(p.pokemon ? `p=${p.pokemon.slug}` : p.collection ? `c=${p.collection.slug}` : `set=${p.set.slug}`); return { b: base, kind: p.kind, name: `${base.name}: ${p.kind.name}`, n: p.cards }; }).filter(x => x.b);
  const all = [...(first ? cards : []), ...(alone ? [] : list), ...(first ? [] : cards)], own = ownBy(text, [...made().map(x => [`made=${x.id}`, x.name || nameless, x.slots.filter(Boolean).length]), ['mine=all', 'My collection', have.list().length, 'my cards owned'], ['wish=all', 'My wish list', wish.list().length, 'wishlist wanted wants']]).map(x => ({ b: binderOf(x.key), own: x.n, first: x.first })).filter(x => x.b);
  if (!own.length) return { close: r.close && !cards.length, list: all };
  // Asked for by name: in front, and without guesses behind them. Else after the best answer.
  const lead = own.filter(x => x.first), more = own.filter(x => !x.first), rest = r.close && !cards.length ? [] : all; return { close: false, list: [...lead, ...rest.slice(0, 1), ...more, ...rest.slice(1)] };
}
