// The other ways to fill a binder: a whole set, or every card of one kind. And the index that search uses for both.
import { countable } from '../web/numbers.js'; // whether a set can be entered by number
import { onePerCard } from '../web/calc.js';
import { PRIZES, shardOf, SHARDS } from '../web/names.js';
import { packProducts } from '../web/share.js';
import { ERAS, eraOf, TAGS } from './tags.js';
import { insideOf, setName } from './catalog.js';
import { homeOf } from './sources.js';

// Sets that were sold inside another one. A master set has both, with these at the back.
const INSIDE = {
  1663: 604, 1465: 1409, 1729: 1728, 2594: 2480, 2781: 2754, 2931: 2867, 3020: 2948, 3068: 3040, 3172: 3118, 17674: 3170, 17689: 17688, 24837: 24722,
};
// Cards of a set that TCGplayer lists somewhere else: Base Set's Machamp only came in the starter deck.
const ALSO = { 604: [42425, 107004], 1451: [127434] };
// The first cards of a new era came out during the last months of the old one.
const EARLY = { 2545: 'sword-shield', 1522: 'xy' };
// Not sets, but collections of versions. In order of date, since their numbers come from many sets.
const MIXED = /Deck Exclusives|Miscellaneous|League & Championship|Prize Pack|Blister|Alternate Art Promos|Southeast Asia|Battle Academy|Trick or Trade|Professor Program|Player Placement/;
// More pockets than this and a kind of card has no list of its own: the page puts it together from the sets of one era.
export const BIG = 1500;

const slugOf = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’.]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').slice(0, 100).replace(/^-|-$/g, '');
const sum = cards => +cards.reduce((a, c) => a + (c.price ?? 0), 0).toFixed(2);
// "TG12/TG30" → ["TG", 12]: plain numbers first, then each lettered run.
const place = no => { const m = (no ?? '').match(/^([A-Z-]*?) ?(\d+)/i); return m ? [m[1].toUpperCase(), +m[2]] : ['~', 0]; };
const byNumber = (a, b) => { const [x, m] = place(a.no), [y, n] = place(b.no); return x.localeCompare(y) || m - n || a.name.localeCompare(b.name) || a.vo - b.vo || String(a.pid).localeCompare(String(b.pid), 'en', { numeric: true }); };
const byDate = (a, b) => a.d - b.d || byNumber(a, b);
// Without prize and staff cards, unless there's nothing else.
export const open = cards => { const l = cards.filter(c => !c.tags.includes('prize')); return l.length ? l : cards; };
// What the binder with that address shows: the few about prize and staff cards show those too.
export const shownIn = (slug, cards) => PRIZES.has(slug) ? cards : open(cards);
// How many cards and what they cost together. with: the same with prize and staff cards, where there are any. lack: how many of one of each and of all have no price, where some don't.
export function size(cards, every) {
  const of = l => { const one = onePerCard(l); const no = l => l.filter(c => c.price == null).length; return { cards: one.length, pockets: l.length, total: sum(one), all: sum(l), ...(no(l) && { lack: [no(one), no(l)] }) }; }, l = every ? cards : open(cards);
  return { ...of(l), ...(l.length < cards.length && { with: of(cards) }) };
}
// The priciest first, one per card. A price far over what the copies on sale cost doesn't count.
export const dearest = cards => onePerCard(cards.filter(c => c.img && c.odd !== 'high')).sort((a, b) => (b.price ?? 0) - (a.price ?? 0)).map(c => c.img);

// How many different cards have each tag.
export function tagCounts(cards) {
  const seen = new Map();
  for (const c of cards) for (const t of c.tags) seen.has(t) ? seen.get(t).add(c.grp) : seen.set(t, new Set([c.grp]));
  return Object.fromEntries([...seen].map(([t, s]) => [t, s.size]));
}

export function buildSets(pockets, groups, seriesOf = () => undefined) {
  const found = { ...insideOf(groups), ...INSIDE }, byGroup = Map.groupBy(pockets, p => p.gid), sets = [];
  // Of two sets with one name, the one TCGplayer had first keeps the address.
  const first = new Map(); for (const g of [...groups].sort((a, b) => a.id - b.id)) { const s = slugOf(setName(g.name)); if (!found[g.id] && byGroup.has(g.id) && !first.has(s)) first.set(s, g.id); }
  for (const g of groups) {
    if (found[g.id] || !byGroup.has(g.id)) continue;
    const parts = [g, ...groups.filter(x => found[x.id] === g.id)].filter(x => byGroup.has(x.id)), mixed = MIXED.test(g.name);
    const cards = parts.flatMap((x, i) => [...byGroup.get(x.id), ...(i ? [] : pockets.filter(p => ALSO[g.id]?.includes(p.pid)))].sort(mixed ? byDate : byNumber));
    const name = setName(g.name), prefix = g.name.match(/^([A-Z]{2,5}\d+|[A-Z]{2,4}E)(?=: )/)?.[1] ?? '';
    // A promo or trainer kit list is filed under the date of its cards, not the day TCGplayer added it.
    const dates = cards.map(c => c.d).sort((a, b) => a - b), d = /^\d{4}-\d\d/.test(g.date) && !mixed && dates.includes(+g.date.slice(0, 7).replace('-', '')) ? +g.date.slice(0, 7).replace('-', '') : dates[0];
    let slug = slugOf(name); if (!slug || first.get(slug) !== g.id) slug = `${slug || 'set'}-${g.id}`;
    // TCGdex's address for the set is in its cards' pictures; the logo and symbol sit next to them.
    const homes = cards.map(c => homeOf(c.img)).filter(Boolean), home = homes.sort((a, b) => homes.filter(x => x === b).length - homes.filter(x => x === a).length)[0];
    sets.push({
      slug, name, code: [prefix, g.code].filter((c, i, all) => c && c !== 'PR' && all.indexOf(c) === i).join(' '), era: EARLY[g.id] ?? seriesOf(g) ?? eraOf(d).slug, d, last: dates.at(-1), ...(!mixed && !g.undated && g.date > new Date().toISOString().slice(0, 10) && { soon: g.date }), ...(mixed && { mixed: true }), groups: parts.map(x => x.id),
      parts: parts.length > 1 ? parts.map(x => setName(x.name)) : undefined, home: mixed ? undefined : home, cards,
    });
  }
  // Small promo sets are full of other sets' pictures. The address belongs to the set with the most cards from it.
  const share = s => s.cards.filter(c => homeOf(c.img) === s.home).length;
  for (const same of Map.groupBy(sets.filter(s => s.home), s => s.home).values()) for (const s of same.sort((a, b) => share(b) - share(a)).slice(1)) delete s.home;
  return sets.sort((a, b) => a.d - b.d);
}

// What a kind's binder can show besides its own cards, when someone asks for it (narrow in data.js): secret rares with a golden frame among the gold cards.
export const withRims = (slug, cards, pockets) => slug === 'gold' ? [...cards, ...pockets.filter(p => p.rim && !p.tags.includes('gold'))].sort(byDate) : cards;
export function buildKinds(pockets) {
  // The four pieces of a V-UNION next to each other, the sets of four behind them.
  const num = c => +(c.no ?? '').replace(/\D/g, '') || 9999, who = c => c.name.split(' V-UNION')[0], first = new Map();
  for (const c of pockets) if (c.tags.includes('v-union')) first.set(who(c), Math.min(first.get(who(c)) ?? 9999, num(c)));
  const pieces = (a, b) => first.get(who(a)) - first.get(who(b)) || num(a) - num(b) || a.variant.localeCompare(b.variant);
  return TAGS.map(t => ({ ...t, cards: pockets.filter(p => p.tags.includes(t.slug)).sort(t.slug === 'v-union' ? pieces : byDate) })).filter(t => t.cards.length);
}

// Every card by one artist. A card two people drew together is in both lists.
// Who drew it, one by one: "Shinji Higuchi + Sachiko Eba" are two. The slug names a file; a name in Japanese gets its letters' numbers.
export const artistsOf = text => [...new Set((text ?? '').split(/ \+ | & |, |\/(?:Direc\. )?/).map(s => s.trim().replace(/\bPokemon\b/, 'Pokémon')).filter(s => s && s !== 'Pokémon Rumble'))].map(name => ({ name, slug: slugOf(name) || [...name].slice(0, 12).map(c => c.codePointAt(0).toString(36)).join('-') })); // Pokémon Rumble: a video game, on the cards of the set with its name
export function buildArtists(pockets, facts) {
  const by = new Map();
  for (const p of pockets) for (const { name, slug } of artistsOf(facts[p.gid]?.[p.pid]?.artist)) {
    if (!by.has(slug)) by.set(slug, { slug, names: new Map(), cards: [] });
    const a = by.get(slug); a.names.set(name, (a.names.get(name) ?? 0) + 1); a.cards.push(p);
  }
  return [...by.values()].map(({ slug, names, cards }) => ({ slug, name: [...names].sort((a, b) => b[1] - a[1])[0][0], cards: cards.sort(byDate) })).sort((a, b) => a.name.localeCompare(b.name));
}

// Trainer cards by who or what they show. A character has everything with their name on it: "Misty", "Misty's Favor", "Misty's Psyduck" and the
// "Boss's Orders" that show them. Everyone and everything else goes by the card's title, if there are two cards of it. kind: character, supporter, item, stadium, tool or other.
const NOBODY = new Set(['Professor', 'Boss', 'Hero', 'Trainer', 'Winner', 'Holon']);
const TEAM = /^(?:Here Comes |Minion of |The )?(?:Team )?(Rocket)\b|^Team (Aqua|Magma|Galactic|Plasma|Flare|Skull|Yell|Star)\b/;
// Many people have been on these. Who it is stands behind the title, and the card stays with its title too.
const SHARED = /^(?:Boss's Orders|Professor's Research|Gym Badge) \((.+?)\)/;
// Titles that name someone in another way than the rest.
const ALSO_ON = { "Imposter Oak's Revenge": 'Impostor Professor Oak', 'Mail from Bill': 'Bill', 'Rapid Strike Style Mustard': 'Mustard', 'Single Strike Style Mustard': 'Mustard' };
// Cards that belong together although each has a title of its own.
const SERIES = [[/ Spirit Link$/, 'Spirit Links'], [/^Fairy Charm /, 'Fairy Charms'], [/Technical Machine|^(Miracle Sphere|Mystery Plate) | Cube 01$/, 'Technical Machines']];
const titleOf = c => { const no = c.no?.split('/')[0]; return (no && c.name.endsWith(` ${no}`) ? c.name.slice(0, -no.length - 1) : c.name).replace(/\s*\(.*?\)/g, '').replace(/ (δ|Prism Star)$/, '').trim(); };
const owner = part => part.match(/^(.+?)['’]s\s/)?.[1];
// Everyone a card is about. trainer: whether it's a Trainer card, whose title can be a name by itself.
function peopleOn({ c, title, kind }) {
  const who = c.name.match(SHARED)?.[1], team = title.match(TEAM), out = who ? [who] : ALSO_ON[title] ? [ALSO_ON[title]] : [];
  // "Team Rocket's Giovanni" is about both.
  if (team) out.push(`Team ${team[1] ?? team[2]}`, ...(kind === 'supporter' ? [title.match(/['’]s (\S+)$/)?.[1]] : []));
  else if (!out.length) out.push(...title.split(' & ').map(p => owner(p) ?? (kind ? p : null)));
  return [...new Set(out.filter(n => n && /^\p{Lu}/u.test(n)).map(n => n.replace(/^Prof\. /, 'Professor ')).filter(n => !NOBODY.has(n)))];
}
export function buildTrainers(pockets) {
  const sort = c => ['tool', 'stadium', 'item', 'supporter'].find(t => c.tags.includes(t)) ?? (c.tags.includes('trainer') ? 'other' : null);
  const cards = pockets.map(c => ({ c, title: titleOf(c), kind: sort(c) })).filter(x => x.kind || /^[^ ]+( [^ ]+)?( [^ ]+)?['’]s /.test(x.title));
  const owners = new Map(), byTitle = new Map(), add = (map, k, x) => map.has(k) ? map.get(k).push(x) : map.set(k, [x]);
  const known = new Set(cards.flatMap(x => { const people = peopleOn(x); return x.kind === 'supporter' ? people : people.filter(n => TEAM.test(x.title) || ALSO_ON[x.title] || x.title.split(' & ').some(p => owner(p) === n)); }));
  for (const x of cards) for (const name of peopleOn(x)) if (known.has(name)) add(owners, name, x);
  const cardsIn = l => new Set(l.map(x => x.c.grp)).size, titles = l => new Set(l.map(x => x.title)).size, out = [], taken = new Set(), pairs = new Map();
  for (const [name, l] of owners) if ((titles(l) > 1 || l.every(x => SHARED.test(x.c.name))) && cardsIn(l) > 2 && l.some(x => x.kind === 'supporter' || !x.kind || x.kind === 'other')) {
    // Tate and Liza are always on a card together.
    const ids = l.map(x => x.c.id).join(), twin = pairs.get(ids);
    if (twin) { twin.name += ` & ${name}`; continue; }
    const group = { name, kind: 'character', cards: l }; out.push(group); pairs.set(ids, group);
    for (const x of l) if (!SHARED.test(x.c.name)) taken.add(x.c.id);
  }
  // "Moo-Moo Milk" and "Moomoo Milk" are one title.
  for (const x of cards) if (x.kind && !taken.has(x.c.id)) add(byTitle, SERIES.find(([p]) => p.test(x.title))?.[1] ?? x.title.toLowerCase().replace(/[^\p{L}\p{N}+]/gu, ''), x);
  const usual = l => [...Map.groupBy(l, x => x.title)].sort((a, b) => b[1].length - a[1].length)[0][0];
  for (const [key, l] of byTitle) if (cardsIn(l) > 1) out.push({ name: SERIES.some(s => s[1] === key) ? key : usual(l), kind: ['supporter', 'stadium', 'tool', 'item'].find(k => l.some(x => x.kind === k)) ?? 'other', cards: l });
  const used = new Set();
  return out.map(({ name, kind, cards: l }) => { let slug = slugOf(name); if (used.has(slug)) slug += `-${kind}`; used.add(slug); return { slug, name, kind, cards: l.map(x => x.c).sort(byDate) }; }).sort((a, b) => a.name.localeCompare(b.name));
}

// Every card by its title, so that the search finds all of them: "Lillie's Determination" with each of its prints. These binders stand in no list.
// rows: [key, name, kind, cards, versions, value of one each, value of all, first and last date, picture, the figures with prize cards or 0, how many have no price]. A title that already
// is a Pokémon's or a trainer's binder only has [key, name]. cards: for each row "set.number" of its cards, for searches such as "Charizard 4/102".
const spelled = t => slugOf(t.replace(/♀/g, ' female').replace(/♂/g, ' male').replace(/^Basic (?=\S+ Energy$)/, ''));
export function buildTitles({ pockets, species, trainers, sets }) {
  const names = new Map(species.map(s => [spelled(s.name), `p=${s.slug}`])), same = new Map(trainers.map(t => [t.cards.map(c => c.id).sort().join(), `t=${t.slug}`]));
  // Pokémon-EX and Pokémon ex are two kinds of card.
  const by = Map.groupBy(pockets, c => { const t = titleOf(c); return spelled(t).replace(/-/g, '') + (/ EX$/.test(t) ? ' EX' : ''); }), used = new Set(), rows = [], cards = [], shards = Array.from({ length: SHARDS }, () => ({}));
  const at = new Map(sets.map((s, i) => [s.cards, i])), home = new Map(); for (const [list, i] of at) for (const c of list) if (!home.has(c.id)) home.set(c.id, i);
  for (const l of [...by.values()].map(l => l.sort(byDate)).sort((a, b) => a[0].d - b[0].d || titleOf(a[0]).localeCompare(titleOf(b[0])))) {
    const name = [...Map.groupBy(l, titleOf)].sort((a, b) => b[1].length - a[1].length)[0][0].replace(/^Basic (?=\S+ Energy$)/, ''), base = spelled(name) || encodeURIComponent(name), key = names.get(base) ?? same.get(l.map(c => c.id).sort().join());
    cards.push([...new Set(onePerCard(l).map(c => `${home.get(c.id) ?? ''}.${c.no ?? ''}`))].join());
    if (key) { rows.push([key, name]); continue; }
    const slug = used.has(base) ? `${base}-${Math.floor(l[0].d / 100)}` : base; used.add(slug);
    const s = size(l), w = s.with, kind = l.some(c => c.tags.includes('trainer')) ? 1 : l.some(c => /-energy$/.test(c.tags.find(t => /^(basic|special)-energy$/.test(t)) ?? '')) ? 2 : 0;
    rows.push([`n=${slug}`, name, kind, s.cards, s.pockets, s.total, s.all, l[0].d, l.at(-1).d, dearest(open(l))[0] ?? dearest(l)[0] ?? '', ...(w || s.lack ? [w ? [w.cards, w.pockets, w.total, w.all, ...(w.lack ? [w.lack] : [])] : 0] : []), ...(s.lack ? [s.lack] : [])]);
    shards[shardOf(slug)][slug] = l;
  }
  return { rows, cards, shards };
}

// What search and the front page need to know about each set and kind of card. loads(): whether a picture exists.
export async function shelfIndex({ sets, kinds, artists, trainers, collections = [], asOf, loads, drawings = () => [] }) {
  const art = home => [`https://assets.tcgdex.net/en/${home}/logo.webp`, `https://assets.tcgdex.net/univ/${home}/symbol.webp`];
  await loads.all([...sets.flatMap(s => s.home ? art(s.home) : []), ...[...sets, ...kinds, ...artists, ...trainers, ...collections].flatMap(s => dearest(open(s.cards)).slice(0, 1))]);
  // The dearest card whose picture is there and that no other binder of the same sort shows yet. The smallest binders choose first, since they have the fewest to choose from.
  const covers = new Map();
  for (const list of [sets, kinds, artists, trainers, collections]) {
    const used = new Set();
    for (const s of [...list].sort((a, b) => a.cards.length - b.cards.length)) {
      // A Pokémon rather than an Item, except where Trainer cards are what it's about.
      const some = s.cards.filter(c => c.sp?.length), from = list !== trainers && some.length ? some : s.cards;
      let mine; for (const src of dearest(open(from)).slice(0, 14)) if (await loads(src)) { mine ??= src; if (!used.has(src)) { mine = src; break; } }
      if (mine) used.add(mine); covers.set(s.cards, mine ? [mine] : []);
    }
  }
  const cover = async cards => covers.get(cards) ?? [];
  const asset = async (...list) => { for (const src of list) if (src && await loads(src)) return src; return undefined; };

  const out = { asOf, eras: ERAS.map(({ slug, name, words, from }) => ({ slug, name, words, from })), sets: [], kinds: [], artists: [], trainers: [], collections: [] };
  for (const { cards, home, ...s } of sets) {
    out.sets.push({
      ...s, ...(!s.mixed && countable(cards) && { nums: true }), ...size(cards), tags: tagCounts(cards), cover: await cover(cards),
      ...(!s.mixed && { logo: await asset(home && art(home)[0], ...drawings(s, 'logo')), symbol: await asset(home && art(home)[1], ...drawings(s, 'symbol')) }),
    });
  }
  // By the set's era, or by the card's own date in the collections that run for years.
  const own = new Map(sets.filter(s => !s.mixed).flatMap(s => s.groups.map(g => [g, s.era]))), count = cards => { const n = {}; for (const c of cards) { const e = own.get(c.gid) ?? eraOf(c.d).slug; n[e] = (n[e] ?? 0) + 1; } return n; };
  for (const { cards, ...k } of kinds) out.kinds.push({ ...k, ...size(cards, PRIZES.has(k.slug)), eras: count(shownIn(k.slug, cards)), first: cards[0].d, last: cards.at(-1).d, ...(cards.length > BIG && { big: true }), cover: await cover(cards) });
  for (const [list, to] of [[artists, out.artists], [trainers, out.trainers]]) for (const { cards, ...a } of list) to.push({ ...a, ...size(cards), first: cards[0].d, last: cards.at(-1).d, cover: await cover(cards) });
  // Not all of these are in order of date. The World Championships gave most of their cards as prizes.
  for (const { cards, ...c } of collections) { const d = cards.map(x => x.d); out.collections.push({ ...c, ...size(cards, PRIZES.has(c.slug)), first: Math.min(...d), last: Math.max(...d), cover: await cover(cards) }); }
  return out;
}

// Five cards to stand for a binder on the front page: dear ones, but as different from each other as the binder allows.
export function fanFor(cards) {
  const era = c => eraOf(c.d).slug, who = c => c.sp?.join() || c.name, title = c => c.name.replace(/ \S*\d\S*$/, ''), list = onePerCard(cards.filter(c => c.img && c.odd !== 'high' && c.price && !/ (Legend|BREAK)\b/i.test(c.name))).sort((a, b) => b.price - a.price).slice(0, 80);
  const out = [];
  while (out.length < 5 && list.length) {
    // Each new card should share neither its era, its Pokémon nor its rarity with the ones already there.
    const cost = (c, i) => i / 14 + out.filter(o => era(o) === era(c)).length * 1.4 + out.filter(o => who(o) === who(c)).length * 1.6 + out.filter(o => o.type === c.type).length * .8 + out.filter(o => title(o) === title(c)).length * 1.5;
    let best = 0; list.forEach((c, i) => { if (cost(c, i) < cost(list[best], best)) best = i; });
    out.push(...list.splice(best, 1));
  }
  // The dearest stands in the middle, the others around it.
  return [3, 1, 0, 2, 4].map(i => out[i]).filter(Boolean);
}
// The lists of site/popular.json with their five cards.
export async function popularLists({ wanted, pockets, sets, kinds, artists, trainers, collections = [], species, loads }) {
  const ready = s => !s.mixed && !s.soon && onePerCard(s.cards).length >= 100 && s.cards.filter(c => c.img).length >= s.cards.length * 0.6;
  const newest = sets.filter(ready).at(-1), bySlug = new Map(species.map(s => [s.slug, s.id])), out = [];
  for (const k of wanted) {
    const key = k === 'set=newest' ? `set=${newest?.slug}` : k, [what, slug] = key.split('=');
    const cards = what === 'p' ? pockets.filter(c => c.sp.includes(bySlug.get(slug))) : { set: sets, kind: kinds, artist: artists, t: trainers, c: collections }[what].find(x => x.slug === slug)?.cards;
    if (!cards?.length || out.some(o => o.key === key)) continue;
    const there = open(cards).filter(c => c.img);
    const fan = fanFor(there); await loads.all(fan.map(c => c.img));
    if (fan.length) out.push({ key, fan });
  }
  return out;
}

// Every pocket once, for Profile: per set its cards as "id|card|price|Pokémon", with ! for prize and staff cards. card: which of them are versions of one card.
export function everyCard(sets, pockets) {
  const seen = new Set(), at = new Map(), pack = cards => { return cards.filter(c => !seen.has(c.id) && seen.add(c.id)).map(c => { if (!at.has(c.grp)) at.set(c.grp, at.size); return [c.id, at.get(c.grp), c.price ?? '', c.sp.join('.')].join('|') + (c.tags.includes('prize') ? '!' : ''); }).join(';'); };
  // The real sets first, so a card that's also in a collection counts for its set.
  const rows = new Map([...sets].sort((a, b) => !!a.mixed - !!b.mixed).map(s => [s.slug, pack(s.cards)])), rest = pack(pockets);
  return { sets: sets.map(s => [s.slug, rows.get(s.slug)]), rest };
}

// Which set each product is in, as everyCard says it, and nothing else: for someone's own cards (setsWith in web/share.js).
export function productSets(sets) {
  const seen = new Set(), own = cards => { const l = [...new Set(cards.map(c => c.pid))].filter(p => !seen.has(p)); for (const p of l) seen.add(p); return packProducts(l); };
  const rows = new Map([...sets].sort((a, b) => !!a.mixed - !!b.mixed).map(s => [s.slug, own(s.cards)])); return { sets: sets.map(s => [s.slug, rows.get(s.slug)]) };
}

// One row per binder for the comparison page: [key, name, cards, versions, value of one each, value of all, first year, last year,
// versions by price (under $1, $1–10, $10–100, $100–1,000, more), dearest card, its price].
// with: the rows that change when prize and staff cards count too.
export function compareRows({ pokemon, pockets, sets, kinds, artists, trainers, collections = [] }) {
  const mine = new Map(); for (const p of pockets) for (const id of p.sp) mine.has(id) ? mine.get(id).push(p) : mine.set(id, [p]);
  const row = (key, name, cards) => {
    const one = onePerCard(cards), band = [0, 0, 0, 0, 0], real = cards.filter(c => c.odd !== 'high'), top = real.reduce((a, c) => (c.price ?? 0) > (a?.price ?? 0) ? c : a, null); let from = Infinity, to = 0;
    for (const c of cards) { if (c.price != null) band[c.price < 1 ? 0 : c.price < 10 ? 1 : c.price < 100 ? 2 : c.price < 1000 ? 3 : 4]++; from = Math.min(from, c.d); to = Math.max(to, c.d); }
    return [key, name, one.length, cards.length, Math.round(sum(one)), Math.round(sum(cards)), Math.floor(from / 100), Math.floor(to / 100), band, top ? `${top.name}${top.variant ? `, ${top.variant}` : ''} (${top.set})` : '', top ? Math.round(top.price * 100) / 100 : 0];
  };
  const all = [...pokemon.filter(p => mine.has(p.id)).map(p => [`p=${p.slug}`, p.name, mine.get(p.id)]), ...[['set', sets], ['t', trainers], ['artist', artists], ['kind', kinds], ['c', collections]].flatMap(([k, l]) => l.map(x => [`${k}=${x.slug}`, x.name, x.cards]))];
  const plainly = ([key, , cards]) => shownIn(key.split('=')[1], cards);
  return { rows: all.map(x => row(x[0], x[1], plainly(x))), with: all.filter(x => plainly(x).length < x[2].length).map(x => row(...x)) };
}
