// What helps a new set along when TCGdex doesn't have its scans yet: the open card list of pokemontcg.io's makers on GitHub (names, numbers, texts, and where
// the scan is at Scrydex), TCGdex's scans that its own index doesn't mention, and Scrydex itself for promos. Asked again every day until each card has its picture.
import path from 'node:path';
import { cardFinder, mainCards, readPokemontcg } from './facts.js';
import { plain, setName } from './catalog.js';
import { askJson, DAY, load, save } from './net.js';

const LIST = 'https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master';
const NEW = 400 * DAY; // after that, what's missing will hardly come any more: asked about once a month
const MOST = 600; // cards looked for in one build
const ALLOWED = /^https:\/\/(assets\.tcgdex\.net|images\.pokemontcg\.io|images\.scrydex\.com)\//;
const today = () => new Date().toISOString().slice(0, 10), since = date => Date.now() - Date.parse(date);

// The sets in the open list, and the cards of those that came out within weeks of one of `groups` or have its name. Never throws: without it a new set has to wait for TCGdex.
// → { sets, cards: [{ set, no, name, image, ...what readPokemontcg makes of it }] }
export async function loadOpenList({ groups, dir, url = LIST, log = console.log }) {
  const file = path.join(dir, 'openlist.json'), book = load(file) ?? { sets: [], cards: {} }, fresh = groups.filter(g => !g.undated && since(g.date) < NEW);
  const stale = !book.fetched || since(book.fetched) > (fresh.length ? 0.8 : 7) * DAY;
  try {
    if (stale) {
      const sets = await askJson(`${url}/sets/en.json`);
      if (!Array.isArray(sets) || sets.length < book.sets.length * 0.9 || !sets.every(s => [s?.id, s?.name].every(x => x && typeof x === 'string'))) throw new Error('not the list of sets it used to be');
      Object.assign(book, { fetched: new Date().toISOString(), sets: sets.map(({ id, name, ptcgoCode, releaseDate, total, images }) => ({ id, name, code: ptcgoCode, date: (releaseDate ?? '').replaceAll('/', '-'), total, logo: images?.logo, symbol: images?.symbol })) });
    }
    const wanted = book.sets.filter(s => fresh.some(g => Math.abs(Date.parse(s.date) - Date.parse(g.date)) < 45 * DAY || plain(s.name) === plain(setName(g.name))));
    for (const s of wanted) {
      const old = book.cards[s.id];
      // A set grows for some weeks; after that, once a month is enough.
      if (old && since(old.fetched) < (since(s.date) < 90 * DAY ? 0.8 : 30) * DAY) continue;
      try {
        const cards = await askJson(`${url}/cards/en/${encodeURIComponent(s.id)}.json`);
        if (!Array.isArray(cards) || cards.length < (old?.cards.length ?? 0) * 0.8) throw new Error('fewer cards than before');
        book.cards[s.id] = { fetched: new Date().toISOString(), cards: cards.filter(c => [c?.number, c?.name, c?.supertype].every(x => x && typeof x === 'string')).map(c => ({ no: c.number, name: c.name, image: c.images?.small, facts: readPokemontcg(c) })) };
      } catch (e) { log(`no card list for ${s.name}: ${e.message}`); }
    }
    save(file, book);
  } catch (e) { log(`the open card list: ${e.message}`); }
  return { sets: book.sets, cards: Object.entries(book.cards).flatMap(([set, { cards }]) => cards.map(c => ({ ...c, set }))) };
}

// For each pocket without a picture, the first of these that's really there: TCGdex's own scan, the one in the open list, Scrydex by its code for the set.
// index: TCGdex's card index. open: from loadOpenList. codes: TCGdex set → its code at Scrydex (web/second.js). settled: site/facts/sets.json.
export async function fillPictures({ pockets, groups, index, open, codes = {}, settled = {}, loads, dir, log = console.log }) {
  const file = path.join(dir, 'filled.json'), book = load(file) ?? {}, dates = new Map(groups.map(g => [g.id, g.date])), month = new Date(Date.now() - 200 * DAY), recent = month.getUTCFullYear() * 100 + month.getUTCMonth() + 1;
  // TCGdex's index is ahead of its scans now and then, and browsers remember a missing picture for a year. So the ones of the last months are looked at first.
  const young = pockets.filter(p => p.d >= recent && p.img?.startsWith('https://assets.tcgdex.net/'));
  await loads.all(young.map(p => p.img));
  for (const p of young) if (!await loads(p.img)) p.img = null;

  // null is a picture nobody has found yet; an empty one was left out on purpose.
  const bare = Map.groupBy(pockets.filter(p => p.img === null), p => +p.grp.split('-').at(-1));
  if (!bare.size) return;
  const all = mainCards(pockets), gids = new Set([...bare.keys()].map(pid => all.get(pid).gid)), mains = new Map([...all].filter(([, m]) => gids.has(m.gid)));
  const printed = index.filter(c => !/^[A-Z]/.test(c.id)).map(c => ({ set: c.id.slice(0, c.id.lastIndexOf('-')), no: c.localId, name: c.name, image: c.image }));
  // Where TCGdex keeps a set's scans: next to those of the set's other cards, or of its series ("me07" is in "me").
  const homes = new Map(), series = s => s.match(/^[a-z]+/)?.[0];
  for (const c of printed) if (c.image) { const home = c.image.slice(0, c.image.lastIndexOf('/')); homes.set(c.set, home); if (series(c.set)) homes.set(`${series(c.set)}*`, home.slice(0, home.lastIndexOf('/'))); }
  const homeOf = set => homes.get(set) ?? (homes.has(`${series(set)}*`) ? `${homes.get(`${series(set)}*`)}/${set}` : null);
  const twin = cardFinder(mains, printed, settled), listed = cardFinder(mains, open.cards), happy = (gid, no) => { const y = groups.find(g => g.id === gid)?.name.match(/^McDonald's Promos 20(\d\d)$/)?.[1]; return y && no && `https://images.scrydex.com/pokemon/mcd${y}-${no}/small`; };

  let found = 0, asked = 0;
  for (const [pid, prints] of [...bare].sort((a, b) => b[1][0].d - a[1][0].d)) {
    const m = mains.get(pid), known = book[pid];
    if (known?.img && await loads.sure(known.img)) { for (const p of prints) p.img = known.img; continue; }
    if (known?.asked === today() || (known?.asked && since(dates.get(m.gid)) > NEW && since(known.asked) < 30 * DAY)) continue;
    const [a] = twin(m), [b] = listed(m), code = a && codes[homeOf(a.set)?.replace('https://assets.tcgdex.net/', '')];
    const options = [a && (a.image ?? (homeOf(a.set) && `${homeOf(a.set)}/${a.no}`)), b?.image, code && `https://images.scrydex.com/pokemon/${code}-${String(a.no).replace(/^0+(?=\d)/, '')}/small`, happy(m.gid, m.number)];
    if (!options.some(Boolean)) continue;
    if (++asked > MOST) break;
    book[pid] = { asked: today() };
    for (const src of options) if (src && ALLOWED.test(src) && await loads.sure(src)) { book[pid].img = src; for (const p of prints) p.img = src; found++; break; }
  }
  save(file, book);
  const left = [...bare.values()].filter(l => l[0].img === null);
  log(`cards without a picture: ${bare.size}, found ${found} new ones, ${left.length} left`);
}

// Logos and symbols of sets TCGdex has none for. → (set) => [addresses to try]
const CALLED = { 'XY Base Set': 'xy1', 'XY Promos': 'xyp', 'Scarlet & Violet Promos': 'svp', 'Nintendo Promos': 'np' }; // sets that have another name there
export const drawings = ({ sets }) => ({ name, d }, what) => {
  // A set of Energies has none; Scrydex shows the game's own logo there.
  const s = !/Energies$/.test(name) && sets.find(s => CALLED[name] ? s.id === CALLED[name] : plain(s.name) === plain(name) && Math.abs(+s.date.slice(0, 7).replace('-', '') - d) < 100);
  return s ? [...new Set([`https://images.scrydex.com/pokemon/${s.id}-${what}/${what}`, s[what]])].filter(src => src && ALLOWED.test(src)) : [];
};
