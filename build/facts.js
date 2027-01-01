// What the pane next to an opened card shows: illustrator, flavor text, HP, types, stage, Pokédex numbers and Cardmarket.
// What's known is kept in site/facts/. The build asks TCGdex only for cards that aren't there yet, a few hundred at most, and keeps those in cache/.
import path from 'node:path';
import { plain, plainNumber, readName } from './catalog.js';
import { askJson, DAY, isDown, load, save } from './net.js';

const CARD = 'https://api.tcgdex.net/v2/en/cards/';
const PRICE_GUIDE = 'https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_6.json';

// ---------- Which card is which ----------

const ENERGY = { G: 'Grass', R: 'Fire', W: 'Water', L: 'Lightning', P: 'Psychic', F: 'Fighting', D: 'Darkness', M: 'Metal', Y: 'Fairy', C: 'Colorless', O: 'Dragon', N: 'Dragon' };
const GREEK = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta' };

// Every source writes titles in its own way: "Celebi Prism Star" and "Celebi ◇", "Heat R Energy" and "Heat Fire Energy", "Mew ☆ δ" and "Mew Star".
const keys = new Map();
export function nameKey(name) {
  if (!keys.has(name)) keys.set(name, readKey(name));
  return keys.get(name);
}

function readKey(name) {
  const text = name.replace(/\s*(δ|\(?Delta Species\)?)\s*$/, '').replace(/[αβγδ]/g, c => ` ${GREEK[c]} `).replace(/[☆★]/g, ' Star ').replace(/◇/g, ' Prism Star ')
    .replace(/\blv\. ?(x|\d+)(?![a-z])/gi, ' ');
  const base = readName(text).base || text;
  const spelled = /Energy|Charm/.test(base) ? base.replace(/(?<=\s)[GRWLPFDMYCON]{1,4}(?=\s|$)/g, s => [...s].map(c => ENERGY[c]).join(' ')) : base;
  return (plain(spelled) || plain(text)).replace(/^basic /, '').replace(/ /g, '');
}

function typos(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) row = row.reduce((next, up, j) => [...next, j ? Math.min(up + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i], []);
  return row[b.length];
}

// Only for two cards with the same number in the same set: then a longer title ("Unown" and "Unown J") or a letter or two is no difference.
export function sameName(a, b) {
  const [x, y] = [nameKey(a), nameKey(b)].sort((p, q) => p.length - q.length);
  return x === y || (x.length > 3 && y.startsWith(x)) || (x.length > 6 && typos(x, y) <= 2);
}

// TCGdex writes the Unown "?" as %3F.
const decode = s => { try { return decodeURIComponent(s); } catch { return s; } };
const firstNumber = no => plainNumber(decode(no ?? '').split('/')[0]);

// The cards of the catalogue, each once: main product → its set, number, title and Pokémon. Versions of a card share it.
export function mainCards(pockets) {
  const mains = new Map();
  for (const p of pockets) {
    const pid = +p.grp.split('-').at(-1);
    if (mains.has(pid)) continue;
    const number = p.no.split('/')[0];
    mains.set(pid, {
      pid, gid: +p.grp.split('-')[0], number: firstNumber(p.no), total: +(p.no.split('/')[1] ?? '').replace(/\D/g, '') || null, sp: p.sp, d: p.d,
      title: number && p.name.endsWith(` ${number}`) ? p.name.slice(0, -number.length - 1) : p.name,
    });
  }
  return mains;
}

// Finds a card's twin in another source by set, number and title. source: [{ set, no, name }].
// sets: TCGplayer group → the source's sets, where that's settled. Any other group gets the unclaimed sets that most of its cards are in.
export function cardFinder(mains, source, sets = {}, sizes = {}) {
  const byNumber = Map.groupBy(source, c => firstNumber(c.no));
  const claimed = new Set(Object.values(sets).flat());
  const size = Map.groupBy(source, c => c.set), groups = Map.groupBy(mains.values(), m => m.gid);
  const settled = new Map(Object.entries(sets).map(([gid, list]) => [+gid, new Set(list)]));
  for (const [gid, cards] of groups) {
    if (settled.has(gid)) continue;
    const votes = new Map();
    for (const m of cards) if (m.number) for (const set of new Set((byNumber.get(m.number) ?? []).filter(c => !claimed.has(c.set) && nameKey(c.name) === nameKey(m.title)).map(c => c.set))) votes.set(set, (votes.get(set) ?? 0) + 1);
    settled.set(gid, new Set([...votes].filter(([set, n]) => n >= 3 && (n >= cards.length * 0.5 || n >= size.get(set).length * 0.8)).map(([set]) => set)));
  }
  const find = m => {
    if (!m.number) return [];
    const options = (byNumber.get(m.number) ?? []).filter(c => sameName(m.title, c.name)), inSet = options.filter(c => settled.get(m.gid).has(c.set));
    if (inSet.length) return inSet;
    // Cards from "other" groups carry the size of the set they belong to: 88a/106 is Flashfire's. Small sizes (12, 15, 30) say too little.
    const sized = m.total > 50 ? options.filter(c => sizes[c.set] === m.total) : [];
    return sized.length === 1 ? sized : [];
  };
  return Object.assign(find, { sets: settled });
}

// ---------- Reading a card ----------

// The text as it's printed: é, no doubled spaces, no hyphen left over from a line break, "Machoke" and not "MACHOKE".
export function cleanText(text) {
  const clean = (text ?? '').normalize('NFC').replace(/[\uFEFF\u200B\u00AD]/g, '').replace(/\s+/g, ' ').trim()
    .replace(/Pokemon/g, 'Pokémon').replace(/Pokedex/g, 'Pokédex').replace(/([a-z])- (?=[a-z])(?!and |or |to )/g, '$1-').replace(/ ([.,;!?])/g, '$1').replace(/(\d)−(?=\d)/g, '$1–')
    .replace(/\b[A-Z]{4,}\b(?=('s)? [a-z])/g, w => w[0] + w.slice(1).toLowerCase()).replace(/'/g, '’').replace(/(^|[\s(—])"/g, '$1“').replace(/"/g, '”');
  // A sentence that breaks off was cut short somewhere on the way here. "Your Birthdate: ____" and a note in Japanese aren't flavor text.
  return clean.length > 15 && /[.!?…”’)☆]$/.test(clean) && !/[\u3040-\u9fff]/.test(clean) ? clean : '';
}

const STAGE = { Stage1: 'Stage 1', Stage2: 'Stage 2', 'LEVEL-UP': 'Level-Up', RESTORED: 'Restored' };
const SUFFIX = { Legend: ['LEGEND'], 'TAG TEAM-GX': ['TAG TEAM', 'GX'] };
const TRAINER = { Tool: 'Pokémon Tool', 'Ace Spec': 'ACE SPEC', 'Technical Machine': 'Technical Machine' };

const tidy = card => Object.fromEntries(Object.entries(card).filter(([, v]) => v && (!Array.isArray(v) || v.length)));

// Names the sources misspell. Anything else is printed the way it's written there.
const ILLUSTRATOR = {
  'Tokumi Akabane': 'Takumi Akabane', 'aky GG Works': 'aky CG Works', 'akyCG Works': 'aky CG Works', 'NG Empire': 'NC Empire', 'Kazumasa Yasukunio': 'Kazumasa Yasukuni', 'Natsumi Yashida': 'Natsumi Yoshida',
  'Mori You': 'Mori Yuu', 'UKUMO viti': 'UKUMO uiti', okawamatakatoshi: 'okayamatakatoshi', Takuyoa: 'takuyoa', '"Big Mama" Tagawa"': '"Big Mama" Tagawa', '"Big Mama" Tagawa"Big Mama" Tagawa': '"Big Mama" Tagawa', '—': '', 'N/A': '',
  'Saino Misaki': 'saino misaki', 'K Hoshiba': 'K. Hoshiba', nisimana: 'nisimono',
};
const illustrator = name => {
  const clean = (name ?? '').normalize('NFC').replace(/\s+/g, ' ').replace(/^Illus\. (& Direc\. )?/, '').replace(/Pokemon/g, 'Pokémon').trim();
  return ILLUSTRATOR[clean] ?? clean;
};

const STAGES = ['Basic', 'Stage 1', 'Stage 2', 'Baby', 'Restored', 'Level-Up', 'BREAK', 'VMAX', 'VSTAR', 'V-UNION', 'LEGEND'];
// kind: Pokémon, Trainer or Energy. "Basic" alone would be wrong under an Energy, and a Trainer without a kind of its own is just a Trainer.
function subtypes(kind, list) {
  const own = new Set(list.filter(Boolean).map(s => STAGE[s] ?? s));
  if (kind === 'Energy') return own.delete('Special') ? ['Special Energy', ...own] : [own.has('Basic') ? 'Basic Energy' : 'Energy'];
  if (kind === 'Trainer') {
    own.delete('MEGA');
    if ([...own].some(s => /^Pokémon Tool/.test(s))) own.delete('Item');
    return own.size ? [...own] : ['Trainer'];
  }
  if (own.has('LEGEND')) own.delete('Basic');
  if (['VMAX', 'VSTAR', 'V-UNION'].some(s => own.has(s))) own.delete('V');
  return [...own].sort((a, b) => STAGES.includes(b) - STAGES.includes(a));
}

// Pokémon ex have no flavor text; where a source gives one, it's the text of the card before.
const facts = ({ kind, artist, flavor, hp, types, sub, dex }) => tidy({
  artist: illustrator(artist), flavor: kind === 'Pokémon' && !sub.includes('ex') ? cleanText(flavor) : '', hp: kind === 'Pokémon' ? +hp || 0 : 0,
  types: kind === 'Pokémon' ? [...new Set(types)] : [], sub: subtypes(kind, sub), dex: kind === 'Pokémon' ? dex : [],
});

const BASIC = new RegExp(`^(Basic )?(${Object.values(ENERGY).join('|')}) Energy$`);

// TCGdex enters the Pokémon ex of a new set as Basic, evolved or not, and some as EX. Their stage is left out rather than guessed.
// It calls some special Energies basic, too; the name tells.
export const readTcgdex = c => {
  const kind = c.category === 'Pokemon' ? 'Pokémon' : c.category, ex = / ex$/.test(c.name);
  return facts({
    kind, artist: c.illustrator, flavor: c.description, hp: c.hp, types: c.types, dex: c.dexId,
    sub: kind === 'Pokémon' ? [ex && c.stage === 'Basic' ? null : c.stage, ...ex ? ['ex'] : SUFFIX[c.suffix] ?? [c.suffix], ex && c.name.startsWith('Mega ') && 'MEGA'] : kind === 'Trainer' ? [TRAINER[c.trainerType] ?? c.trainerType] : [BASIC.test(c.name) ? 'Basic' : 'Special'],
  });
};

// The same for a card from pokemontcg.io's data set. It gives some Energies no kind, and calls the Pokémon ex of the first promos EX.
const energy = (title, list = []) => list.some(s => /^(Basic|Special)$/.test(s)) ? list : [BASIC.test(title) ? 'Basic' : 'Special'];
export const readPokemontcg = c => facts({ kind: c.supertype, artist: c.artist, flavor: c.flavorText, hp: c.hp, types: c.types, sub: c.supertype === 'Energy' ? energy(c.name, c.subtypes) : / ex$/.test(c.name) ? (c.subtypes ?? []).map(s => s === 'EX' ? 'ex' : s) : c.subtypes ?? [], dex: c.nationalPokedexNumbers });

// ---------- Cardmarket ----------

// The euro figure for one pocket: Cardmarket's average of the last 30 days, the steadiest of its figures. The trend can stand at €0.02 for a €400 card.
// It covers copies in every language and condition. guide: one product's row in the price guide. reverse: whether the pocket is the reverse holo.
// others: the dollar prices of printings Cardmarket doesn't tell apart from this one (1st Edition and Unlimited).
export function euros(guide, { reverse = false, dollars, others = [] }) {
  const of = name => guide?.[reverse ? `${name}-holo` : name] || 0;
  const figure = of('avg30'), apart = (a, b, times, least = 1) => Math.max(a, b) > times * Math.min(a, b) && Math.abs(a - b) > least;
  if (!figure || !dollars) return null;
  if ([of('avg7'), of('trend')].every(x => !x || apart(x, figure, 2))) return null; // nothing else says the same
  if (of('low') > figure && apart(of('low'), figure, 1.5)) return null; // no copy to be had anywhere near it
  if (apart(figure, dollars, figure > dollars ? 2.5 : 5, 3)) return null; // Europe is often cheaper for older cards, hardly ever that much dearer
  if (others.some(x => !x || apart(x, dollars, 2))) return null;
  return figure;
}

// A TCGplayer product's Cardmarket product: its id, { id, shared } if it's another card's too, or { n, h } where each printing has its own.
const productIds = cardmarket => new Set([...cardmarket.values()].flatMap(cm => typeof cm === 'number' ? cm : cm.id ?? Object.values(cm)));

// Cardmarket's own daily price file, for the products in cardmarket (from loadFacts). One request, at most once a day.
export async function loadPriceGuide({ cardmarket, dir, url = PRICE_GUIDE, log = console.log }) {
  const file = path.join(dir, 'cardmarket.json'), old = load(file), fresh = days => old && Date.now() - Date.parse(old.fetched) < days * DAY;
  if (fresh(0.8)) return old;
  try {
    const { version, createdAt, priceGuides } = await askJson(url, { timeout: 60_000, tries: 1 });
    if (version !== 1 || !(priceGuides?.length > 10_000)) throw new Error('not the file it used to be');
    const wanted = productIds(cardmarket), names = ['low', 'trend', 'avg7', 'avg30'].flatMap(n => [n, `${n}-holo`]);
    const rows = Object.fromEntries(priceGuides.filter(p => wanted.has(p.idProduct)).map(p => [p.idProduct, Object.fromEntries(names.filter(n => p[n]).map(n => [n, p[n]]))]));
    const guide = { fetched: new Date().toISOString(), asOf: createdAt, rows };
    save(file, guide);
    log(`Cardmarket prices from ${createdAt}`);
    return guide;
  } catch (e) {
    log(`no new Cardmarket prices: ${e.message}`);
    return fresh(3) ? old : null;
  }
}

// ---------- The build's part ----------

// What's known about every card, plus what TCGdex says about up to `limit` new ones. Never throws: a card without facts just shows less.
// index: TCGdex's card index (loadPictures). products: the TCGplayer sets (loadProducts), whose HP has to agree with a card only TCGdex knows.
// open: the cards of new sets in the open card list (newsets.js), which has the texts and stages that TCGdex leaves out.
export async function loadFacts({ pockets, index = [], products = [], open = [], dir, root, limit = 300, pause = 120, url = CARD, log = console.log }) {
  const known = new Map(), cardmarket = new Map(Object.entries(load(path.join(root, 'cardmarket.json')) ?? {}).map(([pid, cm]) => [+pid, cm]));
  const mains = mainCards(pockets), sets = load(path.join(root, 'sets.json')) ?? {};
  for (const gid of new Set([...mains.values()].map(m => m.gid))) for (const [pid, card] of Object.entries(load(path.join(root, `${gid}.json`)) ?? {})) known.set(+pid, card);
  const file = path.join(dir, 'facts.json'), cache = load(file) ?? {};
  try {
    await fetchNew({ mains, known, cache, sets, index, products, limit, pause, url, log }) && save(file, cache);
  } catch (e) { log(`card facts: ${e.message}`); }
  const checked = new Set(known.keys()), used = productIds(cardmarket);
  for (const [pid, { at, cm, ...card }] of Object.entries(cache)) {
    if (Object.keys(card).length) known.set(+pid, { ...card, ...known.get(+pid) }); // the committed facts were checked
    for (const [product, id] of Object.entries(cm ?? {})) if (!cardmarket.has(+product) && !used.has(id)) { cardmarket.set(+product, id); used.add(id); }
  }
  if (open.length) {
    const groups = new Set([...mains.values()].filter(m => !checked.has(m.pid)).map(m => m.gid)), find = cardFinder(new Map([...mains].filter(([, m]) => groups.has(m.gid))), open), hp = hpOf(products);
    for (const m of mains.values()) if (!checked.has(m.pid) && groups.has(m.gid)) {
      const [twin, other] = find(m), card = known.get(m.pid) ?? {}; if (!twin || other) continue;
      const { hp: theirs, sub = [], ...more } = twin.facts;
      known.set(m.pid, tidy({ ...more, ...((!hp.get(m.pid) || hp.get(m.pid) === theirs) && { hp: theirs }), ...card, sub: sub.length > (card.sub?.length ?? 0) ? sub : card.sub }));
    }
  }
  return { cards: known, cardmarket };
}

const hpOf = products => new Map(products.flatMap(g => g.products.map(p => [p.id, +p.ext.HP || 0])));
const monthsAgo = n => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - n); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1; };

// A card counts as unfinished while its illustrator is missing. New sets are filled in over a few weeks, so those are asked about again: every three days at first, later every two weeks.
async function fetchNew({ mains, known, cache, sets, index, products, limit, pause, url, log }) {
  const now = new Date(), year = monthsAgo(12), young = monthsAgo(2);
  const open = [...mains.values()].filter(m => {
    const card = known.get(m.pid), mine = cache[m.pid];
    if (mine) return !mine.artist && now - Date.parse(mine.at) > (m.d >= young ? 3 : 14) * DAY;
    return !card || (!card.artist && m.d >= year && !card.sub?.includes('Basic Energy'));
  });
  if (!open.length || !index.length) return false;
  const groups = new Set(open.map(m => m.gid)), near = new Map([...mains].filter(([, m]) => groups.has(m.gid)));
  // Capital letters are the phone game's sets.
  const source = index.filter(c => !/^[A-Z]/.test(c.id)).map(c => ({ id: c.id, set: c.id.slice(0, c.id.lastIndexOf('-')), no: c.localId, name: c.name }));
  const find = cardFinder(near, source, sets), hp = hpOf(products);
  const wanted = open.map(m => [m, find(m)]).filter(([, found]) => found.length === 1).sort((a, b) => b[0].d - a[0].d);
  let fetched = 0, failed = 0;
  for (const [m, [{ id }]] of wanted.slice(0, limit)) {
    try {
      const answer = await askJson(url + encodeURIComponent(decode(id)), { pause, tries: 1, timeout: 15_000 });
      if (firstNumber(answer.localId) !== m.number || !sameName(m.title, answer.name)) throw new Error(`${id} is another card`);
      const card = readTcgdex(answer);
      if (hp.get(m.pid) && card.hp !== hp.get(m.pid)) delete card.hp;
      cache[m.pid] = { at: now.toISOString().slice(0, 10), ...card, cm: cardmarketIds(answer) };
      fetched++;
    } catch (e) {
      if (++failed <= 3) log(`no facts for ${m.title} ${m.number}: ${e.message}`);
      if (isDown(url) || (failed >= 10 && !fetched)) break;
    }
  }
  log(`card facts: ${known.size} known, ${wanted.length} to ask about, ${fetched} fetched, ${failed} failed`);
  return fetched > 0;
}

// TCGplayer product → Cardmarket product, as TCGdex has them. A Cardmarket product named for two TCGplayer products says nothing.
export function cardmarketIds(card) {
  const pairs = [card, ...card.variants_detailed ?? []].map(v => v.thirdParty).filter(t => t?.tcgplayer && t.cardmarket).map(t => [t.tcgplayer, t.cardmarket]);
  const alone = (list, i) => new Set(list.map(p => p[1 - i])).size === 1;
  return Object.fromEntries(pairs.filter(([a, b]) => alone(pairs.filter(p => p[0] === a), 0) && alone(pairs.filter(p => p[1] === b), 1)));
}

const TYPE = { Lighnting: 'Lightning', Electric: 'Lightning', Dark: 'Darkness', Normal: 'Colorless' };
// For a card nobody else has: what TCGplayer's "Card Type" says. Its HP is typed by hand and wrong now and then, so that stays out.
export function readTcgplayer(ext, title = '') {
  const type = ext?.['Card Type'] ?? '';
  if (/Energy/i.test(type)) return { sub: [/Special/.test(type) ? 'Special Energy' : /Basic/.test(type) || BASIC.test(title) ? 'Basic Energy' : 'Energy'] };
  const trainer = [[/Supporter/, 'Supporter'], [/Stadium/, 'Stadium'], [/Tool/, 'Pokémon Tool'], [/Item/, 'Item'], [/Trainer/, 'Trainer']].find(([p]) => p.test(type));
  if (trainer) return { sub: [trainer[1]] };
  const types = type.split(/[ /]+/).map(t => TYPE[t] ?? t).filter(t => Object.values(ENERGY).includes(t));
  return types.length ? { types: [...new Set(types)] } : {};
}

// One file per TCGplayer group: { product: { artist, flavor, hp, types, sub, dex, cm: { id, eur: { n, r } } } }. Whatever isn’t known is left out.
// cm has ids: { n, h } instead of id where Cardmarket lists the two finishes apart.
// Versions of a card (stamped, prerelease, pattern) have the card's own facts. eur is keyed by the printing at the end of a pocket's id.
// drawn: artists read from the cards themselves, where no source has them (site/artists.json): { artist: [TCGplayer's number of the card's first version] }.
export function factFiles({ pockets, cards, cardmarket, products = [], guide = null, drawn = {} }) {
  const files = {}, read = new Map(Object.entries(drawn).flatMap(([a, l]) => l.map(pid => [pid, a]))), listed = new Map(products.flatMap(g => g.products.map(p => [p.id, p])));
  const printing = p => p.id.split('-')[1] ?? '';
  for (const [pid, prints] of Map.groupBy(pockets, p => p.pid)) {
    const { gid, sp, grp } = prints[0], main = +grp.split('-').at(-1), { artist, flavor, hp, types, sub } = cards.get(main) ?? readTcgplayer(listed.get(main)?.ext, readName(listed.get(main)?.name ?? '').base);
    const link = cardmarket.get(pid), eur = {}, cm = typeof link === 'number' ? { id: link } : link?.id ? { id: link.id } : link ? { ids: link } : null;
    if (guide && link && !link.shared) for (const p of prints) {
      const reverse = printing(p) === 'r', id = cm.id ?? cm.ids[printing(p)];
      const others = cm.id ? prints.filter(o => o !== p && (printing(o) === 'r') === reverse).map(dollars) : [];
      const figure = euros(guide.rows[id], { reverse, dollars: dollars(p), others });
      if (figure) eur[printing(p)] = figure;
    }
    const card = tidy({ artist: artist || read.get(main), flavor, hp, types, sub, dex: sp, cm: cm && tidy({ ...cm, eur: Object.keys(eur).length && eur }) });
    if (Object.keys(card).length) (files[gid] ??= {})[pid] = card;
  }
  return files;
}

// The dollar price to hold a euro figure against. One that the copies on sale contradict is no measure; what they cost is.
const dollars = p => p.odd ? p.near : p.price;
