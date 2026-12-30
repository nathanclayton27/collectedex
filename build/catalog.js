// Turns TCGplayer's catalogue into one list of pockets, which build.js sorts into Pokémon, sets and kinds of card.
// A pocket is one printing of one product. Printings of the same card share a grp, as in data/binders/.

import { absurd, contradicted, independent, pickType, lonely } from './prices.js';
import { LOOKS, inOrder, readType, tagsOf } from './tags.js';

const POKEMON_TYPE = /^(Psychic|Water|Grass|Colorless|Fighting|Lightning|Lighnting|Electric|Fire|Darkness|Dark|Metal|Dragon|Fairy|Normal)\b(?!.*Energy)/;
// Everything else there is. A type that's in neither list is a new type of Pokémon, if the card has HP.
const OTHER_TYPE = /Trainer|Support|Item|Tool|Stadium|Energy|Machine|^TM$|Fossil/i;
// Not collectible singles: oversized cards and gold-bordered tournament decks.
const LEFT_OUT = /^(Jumbo Cards|First Partner Pack|World Championship Decks)$/;
const CLASSIC = 'Trading Card Game Classic';
// Groups that hold stamped, pattern and deck versions of cards from the regular sets.
const VERSIONS = /Deck Exclusives|Miscellaneous|League & Championship|Blister|Prize Pack|Burger King|Countdown Calendar|Professor Program|Battle Academy|Trick or Trade|Alternate Art Promos|Southeast Asia|Player Placement|Shadowless/;
// Sets of reprints that keep the first card's number. They're cards of their own, with the reprint's date.
const REPRINTS = /Classic Collection/;
// The lists above were made by hand on this date. What came out later is told apart by its cards: see groupKinds().
const BY_HAND = '2026-12-26';
const VERSION_LABEL = [
  [/Prize Pack/, 'Play! Pokémon stamp'], [/League & Championship/, 'League promo'], [/Burger King/, 'Burger King promo'], [/Blister/, 'Blister exclusive'],
  [/Countdown Calendar/, 'Countdown Calendar stamp'], [/Professor Program/, 'Professor Program stamp'], [/Battle Academy/, 'Battle Academy deck'],
  [/Trick or Trade/, 'Pikachu pumpkin stamp'], [/Alternate Art Promos/, 'Alternate art promo'],
];
// Titles that leave out what tells the card apart, or say it wrong.
const TITLES = {
  95964: 'Nidoran F', 85097: 'Eevee (Delta Species)',
  // named after another event than their siblings, and their stamps say what the siblings' do (photos: pokecardvalues.co.uk, sets xy4, sm7 and pl3)
  126183: 'Klefki - 66/119 (Pokemon League) [4th Place]', 174507: 'Magcargo - 24/168 (League Challenge) [3rd Place]', 262156: 'Garchomp C - 60/147 (Championship Promo)', 262158: 'Garchomp C - 60/147 (Championship Promo) [Staff]',
};
// Versions whose title says nothing, or only the set: the stamp or pattern they have. From TCGdex's list of printings and the cards listed right beside them; a Cosmos holo goes into site/finish.json.
const LACKS = { 599652: 'Reverse Cosmos holo', 599653: 'Reverse Cosmos holo', 602872: 'Pokémon Horizons stamp', 602873: 'Pokémon Horizons stamp', 602876: 'Pokémon Horizons stamp', 694712: 'Gym Challenge stamp' };
const TYPOS = { drowsee: 'drowzee', exeggcutor: 'exeggutor' };
// Mistyped numbers, which would keep a version away from its card. HP and Pokémon are those of the card with this number.
const NUMBERS = { 133845: '55/145', 169759: '71/147', 251243: '3/106', 498192: '14/202', 556821: '164/198', 556920: '188/198', 556921: '188/198', 556942: '77/198', 556943: '77/198', 161753: '26', 607818: '8/53', 696103: '1/53', 168249: '71/111', 98024: '29/30', 152852: '3/30', 125129: '85/95', 168219: '119/149', 168222: '119/149', 85868: '124/147', 89514: '10/17', 87065: '26/75' };
// Sets TCGplayer lists without the size that's printed on the cards.
const SIZES = { 1384: 147 };
const withSize = (number, set) => SIZES[set] && /^\d+$/.test(number) ? `${number}/${SIZES[set]}` : number;
// A card that TCGplayer keeps outside its set: Base Set's Machamp only came in the starter deck.
const IN = { 42425: 'Base Set', 127434: 'XY Promos' };
// The same for what a visitor reads.
const NAMES = { 88202: 'Pokédex HANDY910is', 161749: 'Flying Pikachu', 161754: 'Surfing Pikachu' };
// Many people have been on these: "Boss's Orders [Cyrus]". WHO: where the title doesn't say.
const onIt = title => title.match(/^(?:Boss's Orders|Professor's Research) \[([^\]]+)\]/)?.[1].match(/^(?:Professor )?[A-Z][a-z]+$/)?.[0];
const WHO = { 284297: 'Lysandre', 489944: 'Cyrus', 213255: 'Giovanni', 213256: 'Giovanni', 213257: 'Giovanni', 497544: 'Ghetsis', 497663: 'Ghetsis', 497685: 'Ghetsis',
  127141: 'Brock', 127142: 'Misty', 127143: 'Lt. Surge', 127144: 'Erika', 127145: 'Koga', 129720: 'Sabrina', 129718: 'Blaine', 129719: 'Giovanni' };

export const ENERGY = { G: 'Grass', R: 'Fire', W: 'Water', L: 'Lightning', P: 'Psychic', F: 'Fighting', D: 'Darkness', M: 'Metal', Y: 'Fairy', C: 'Colorless', O: 'Dragon', N: 'Dragon' };
// TCGplayer's titles leave out accents and symbols, and a few are misspelled. This is how the card has it.
const SPELLING = [
  [/ -\S*\d+$/, ''], [/\bPokemon\b/g, 'Pokémon'], [/\bPoke ?nav\b/i, 'PokéNav'], [/\bPoke ?dex\b/gi, 'Pokédex'], [/\bPoke(?=gear| |s?top|block)/gi, 'Poké'], [/\bFlabebe\b/, 'Flabébé'], [/\bCafe\b/, 'Café'],
  [/\bNidoran F\b/, 'Nidoran♀'], [/\bNidoran M\b/, 'Nidoran♂'], [/\bDrowsee\b/, 'Drowzee'], [/\bExeggcutor\b/, 'Exeggutor'], [/\bHo-oh\b/, 'Ho-Oh'], [/^Tropical Winds$/, 'Tropical Wind'], [/ Of (?=\w)/, ' of '], [/^Imposter (?=Professor)/, 'Impostor '], [/\bGFPD\b/, 'GRPD'],
  [/ Ex$/, ' EX'], [/ lv\. ?x$/i, ' LV.X'], [/ lv\. ?\d+$/i, ''], [/ V-Union$/i, ' V-UNION'], [/(?<=[a-z]) Legend$/, ' LEGEND'],
  [/ ([GRWLPFDMYC]) Energy$/, (_, c) => ` ${ENERGY[c]} Energy`], [/^Fairy Charm ([A-Z])$/, (_, c) => `Fairy Charm ${ENERGY[c]}`], [/^Delta (?=Rainbow Energy)/, 'δ '], [/ (Alpha|Beta|Gamma|Delta)$/, (_, c) => ` ${{ Alpha: 'α', Beta: 'β', Gamma: 'γ', Delta: 'δ' }[c]}`],
];
const spelled = title => SPELLING.reduce((t, [from, to]) => t.replace(from, to), title);

const FORMS = [
  [/\bmega (.* )?x\b/, 'Mega X'], [/\bmega (.* )?y\b/, 'Mega Y'], [/\bmega\b|\bm [a-z-]+ ex\b/, 'Mega'],
  [/\balolan\b/, 'Alolan'], [/\bgalarian\b/, 'Galarian'], [/\bhisuian\b/, 'Hisuian'], [/\bpaldean\b/, 'Paldean'], [/\bprimal\b/, 'Primal'],
  [/\bnormal forme?\b/, 'Normal Forme'], [/\battack forme?\b/, 'Attack Forme'], [/\bdefense forme?\b/, 'Defense Forme'], [/\bspeed forme?\b/, 'Speed Forme'],
  [/\borigin forme?\b/, 'Origin Forme'], [/\bland forme?\b/, 'Land Forme'], [/\bsky forme?\b/, 'Sky Forme'],
  [/\bblack kyurem\b/, 'Black Kyurem'], [/\bwhite kyurem\b/, 'White Kyurem'],
  [/\bdawn wings\b/, 'Dawn Wings'], [/\bdusk mane\b/, 'Dusk Mane'], [/\bultra necrozma\b/, 'Ultra'],
  [/\bice rider\b/, 'Ice Rider'], [/\bshadow rider\b/, 'Shadow Rider'], [/\bsingle strike\b/, 'Single Strike'], [/\brapid strike\b/, 'Rapid Strike'],
  [/\bplant cloak\b/, 'Plant Cloak'], [/\bsandy cloak\b/, 'Sandy Cloak'], [/\btrash cloak\b/, 'Trash Cloak'], [/\beast sea\b/, 'East Sea'], [/\bwest sea\b/, 'West Sea'],
  [/\bheat rotom\b/, 'Heat'], [/\bwash rotom\b/, 'Wash'], [/\bfrost rotom\b/, 'Frost'], [/\bfan rotom\b/, 'Fan'], [/\bmow rotom\b/, 'Mow'],
  [/\bsunny (form )?castform\b|\bcastform sunny\b/, 'Sunny Form'], [/\brainy? (form )?castform\b|\bcastform rainy?\b/, 'Rainy Form'], [/\bsnowy? (cloud )?(form )?castform\b|\bcastform snow/, 'Snowy Form'],
  [/\bteal mask\b/, 'Teal Mask'], [/\bhearthflame mask\b/, 'Hearthflame Mask'], [/\bwellspring mask\b/, 'Wellspring Mask'], [/\bcornerstone mask\b/, 'Cornerstone Mask'],
  [/\bbloodmoon\b/, 'Bloodmoon'],
];

export const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[’'`.:]/g, '').replace(/♀/g, ' f').replace(/♂/g, ' m').replace(/[^a-z0-9?!]+/g, ' ').trim();

// "062/135" and "62/135" are the same number, and so are "SWSH069" and "SWSH69".
export const plainNumber = s => (s ?? '').toUpperCase().replace(/\s/g, '').replace(/(^|[^0-9])0+(?=\d)/g, '$1');

// Splits "Deoxys (Normal Forme) - 16/107 (Movie Promo)" into its name, its number and its tags.
// As it's printed, where that differs: with the zeros behind the letters. TCGplayer has one BW004, which is BW04 on the card.
export const printedNumber = s => /^[A-Z]+ ?0\d/i.test(s ?? '') ? s.toUpperCase().replace(/\s/g, '').replace(/^BW00/, 'BW0') : undefined;
export function readName(name) {
  const tags = [...name.matchAll(/\(([^()]*(?:\[[^\]]*\])?[^()]*)\)|\[([^\]]*)\]/g)].map(m => (m[1] ?? m[2]).trim()).filter(Boolean);
  const bare = name.replace(/\s*[([].*?[)\]](?=\s|$|[([-])/g, ' ').replace(/[()[\]]/g, ' ').replace(/\s+/g, ' ').trim();
  const at = bare.search(/ -? ?(?=(?:[A-Z]{1,5})?\d+[a-z]?(?:\/[A-Z]*\d+)?$)/);
  const hasDash = at > 0 && bare.slice(at).startsWith(' - ');
  // "Finizen 60/197" has its number without a dash. The 2 of "Energy Removal 2" belongs to the name.
  return { base: hasDash ? bare.slice(0, at) : bare.replace(/ - .*$/, '').replace(/ \d+\/\d+$/, ''), number: hasDash ? bare.slice(at + 3) : '', tags };
}

export function speciesFinder(species) {
  const names = species.map(s => [plain(s.name), s.id]).sort((a, b) => b[0].length - a[0].length);
  const cache = new Map();
  return text => {
    if (cache.has(text)) return cache.get(text);
    let rest = ` ${plain(text).split(' ').map(w => TYPOS[w] ?? w).join(' ')} `;
    const found = [];
    for (const [name, id] of names) {
      const at = rest.indexOf(` ${name} `);
      if (at < 0) continue;
      found.push([at, id]);
      rest = rest.replaceAll(` ${name} `, ` ${'#'.repeat(name.length)} `);
    }
    const ids = found.sort((a, b) => a[0] - b[0]).map(f => f[1]);
    cache.set(text, ids);
    return ids;
  };
}

// The form of one Pokémon on a card. name: the part of the title that's about it, so "Rayquaza & Deoxys" doesn't give Rayquaza a Forme.
function formOf(id, name, { pid, type }, overrides, names) {
  if (id === 386 && overrides[pid]) return overrides[pid]; // Deoxys
  if (id === 201) { // Unown
    const letter = name.match(/[([]([A-Z?!])[)\]]/) ?? name.match(/Unown ([A-UW-Z?!])\b/);
    return letter ? letter[1] : '';
  }
  const text = plain(name);
  if (/^m charizard ex\b/.test(text)) return type === 'Dragon' ? 'Mega X' : 'Mega Y'; // the older cards don't say which
  const known = FORMS.find(([pattern]) => pattern.test(text))?.[1];
  // The regional forms are all called after a region this way: "Alolan", "Galarian", "Hisuian". So will the next ones be. (Not "Persian" or "Corphish": those are Pokémon.)
  return known ?? (new RegExp(`^([A-Z][a-z]+(?:an|ish|ese)) (?=${names.get(id)?.replace(/[^\w ]/g, '.')}\\b)`).exec(name)?.[1] ?? '');
}

// "SWSH06: Chilling Reign" → "Chilling Reign"
// Versions with a stamp or logo of their own that nobody has described yet (site/differences.json has the known ones). When one of them has the very picture of the regular card, that's what the note says; what's different it can't.
const OWN_STAMP = /\b(League|Championships?|Champion|Place|Top \d+|(Semi|Quarter)?finalist|Winner|Staff|Worlds|Festival|Cup|Challenge|Battle Academy|Celebration|Build-A-Bear|Toys R Us|General Mills|Library|promo|(GameStop|EB Games|Best Buy|Store) exclusive)\b/i;
export function noteShared(pockets) {
  const by = new Map(); for (const c of pockets) if (c.img && !c.like) { const k = `${c.grp}|${c.img}`; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
  let n = 0; for (const l of by.values()) if (l.length > 1 && l.some(c => !OWN_STAMP.test(c.variant ?? ''))) for (const c of l) if (OWN_STAMP.test(c.variant ?? '')) { c.like = 'The picture shows the regular version.'; n++; } return n;
}
export const setName = name => name.replace(/^[A-Z]{2,5}\d*: /, '').replace(/^(SM|XY) - /, '').replace(/^EX (?!Trainer|Battle)/, '')
  .replace(/^Scarlet & Violet 151$/, '151').replace(/^WoTC Promo$/, 'Wizards Black Star Promos').replace(/(?<!Star )Promo( Cards)?s?$/, 'Promos').replace(/Pokemon/g, 'Pokémon')
  // Not "Black and White Promos": web/foil.js knows that set by this name.
  .replace(/^(Diamond|Ruby|Black) and (?!White Promos)/, '$1 & ');

// Sets that were sold inside another one, such as a Trainer Gallery: out on the same day, with a name that goes on where the other's ends. → set → the one it's in
export function insideOf(groups) {
  const inside = {}, dated = groups.filter(g => !g.undated && !/Promo|Energies/.test(g.name));
  for (const g of dated) for (const h of dated) {
    const a = setName(g.name), b = setName(h.name);
    if (g !== h && g.date === h.date && b.length > 3 && a.length > b.length && a.startsWith(b) && !/^\w/.test(a.slice(b.length))) inside[g.id] = h.id;
  }
  return inside;
}

// What a group that came out after these lists were made is. If nearly all of its cards are another set's, number and all, and from several sets, it's either a collection
// of stamped versions or, sold inside a set, a collection of reprints. → { versions, reprints }: two Sets of group numbers
export function groupKinds(groups) {
  const kinds = { versions: new Set(), reprints: new Set() }, fresh = groups.filter(g => g.date > BY_HAND && !VERSIONS.test(g.name) && !REPRINTS.test(g.name) && !LEFT_OUT.test(g.name) && !/Trainer Kit/.test(g.name));
  if (!fresh.length) return kinds;
  const inside = insideOf(groups), read = g => g.products.filter(p => p.ext.Number || p.ext.Rarity).map(p => { const { base, number } = readName(p.name); return { base: plain(base), number: plainNumber(p.ext.Number || number) }; }).filter(c => c.number.includes('/'));
  const own = new Map(); // "title number" → the sets it's in
  for (const g of groups) if (!VERSIONS.test(g.name) && !REPRINTS.test(g.name) && !LEFT_OUT.test(g.name)) for (const c of read(g)) { const k = `${c.base} ${c.number}`; if (!own.has(k)) own.set(k, new Set()); own.get(k).add(g.id); }
  for (const g of fresh) {
    const cards = read(g), sizes = Map.groupBy(cards, c => total(c.number)), elsewhere = cards.filter(c => [...own.get(`${c.base} ${c.number}`)].some(id => id !== g.id)).length;
    if (cards.length >= 5 && elsewhere >= cards.length * 0.75 && Math.max(...[...sizes.values()].map(l => l.length)) <= cards.length * 0.65) kinds[inside[g.id] ? 'reprints' : 'versions'].add(g.id);
  }
  return kinds;
}

// Who or what a card shows, for telling whether two products are the same card: the Pokémon, or the title of a Trainer or Energy.
const titleKey = base => plain(spelled(base)).replace(/^basic /, '');
const who = c => c.ids.length ? c.ids.join('+') : titleKey(c.base);

const mostCommon = list => {
  const counts = new Map();
  for (const x of list) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
};
const total = number => number.split('/')[1] ?? '';

const months = d => Math.floor(d / 100) * 12 + d % 100 - 1;
const fromMonths = m => Math.floor(m / 12) * 100 + m % 12 + 1;
// points: [[x, yyyymm]] sorted by x. Reads the date at x off the line between its neighbours, or null outside them.
function between(points, x) {
  const after = points.find(p => p[0] >= x), before = points.findLast(p => p[0] <= x);
  if (!after || !before) return null;
  if (after[0] === before[0]) return after[1];
  return fromMonths(Math.round(months(before[1]) + (months(after[1]) - months(before[1])) * (x - before[0]) / (after[0] - before[0])));
}

const yearMonth = date => +date.slice(0, 7).replace('-', '');

// The year a title names: "Fire Energy (2006 Unnumbered)". A season has two, and its spring is in the second: "2007-2008 (Battle Road Spring)".
const yearIn = title => { const m = title.match(/(?<![\d/])(199[6-9]|20[0-3]\d)(?:-(20[0-3]\d))?(?![\d/])(?! Copyright)/); return m && +(m[2] && /Spring/.test(title) ? m[2] : m[1]); };
// The World Championships are in August, and each has a card of its own.
function worldsIn(titles) {
  for (const t of titles) {
    const m = t.match(/World Championships? (20\d\d)|(20\d\d) World Championships|\bWorlds (\d\d)\b/), y = m ? +(m[1] ?? m[2] ?? `20${m[3]}`) : /^Champions Festival/.test(t) ? yearIn(t) : null;
    if (y) return y * 100 + 8;
  }
  return null;
}

const deckOnly = finish => `${finish === 'Normal' ? 'Non-holo' : finish} (deck exclusive)`;
const RANK = { Normal: 0, Unlimited: 0, 'Unlimited Holofoil': 0, Holofoil: 1, '1st Edition': 3, '1st Edition Holofoil': 3, 'Reverse Holofoil': 4 };
export const CODE = { Normal: 'n', Unlimited: 'u', 'Unlimited Holofoil': 'uh', Holofoil: 'h', '1st Edition': '1', '1st Edition Holofoil': '1h', 'Reverse Holofoil': 'r' };
export const codeOf = subType => CODE[subType] ?? plain(subType).replace(/ /g, '');

// groups: [{ id, name, date: 'yyyy-mm-dd', products: [{ id, name, ext: { Number, Rarity, 'Card Type', Stage, HP } }] }]
// prices: productId → { subType → { low, mid, market } }
// pictures: TCGdex's card index. fixed: { dates, forms, refs, pictures, finish } (see build.js)
export function buildCatalog({ groups, prices, species, pictures = [], fixed }) {
  const find = speciesFinder(species), names = new Map(species.map(s => [s.id, s.name]));
  const finish = Object.fromEntries(['gold', 'rainbow', 'metal', 'full', 'alt', 'shiny'].map(k => [k, new Set(fixed.finish?.[k])]));
  // Where TCGplayer has the rarity, the kind of Trainer or Energy, or the Pokémon's type wrong.
  const rims = new Set(fixed.finish?.goldFrame), cosmos = new Set(fixed.finish?.cosmos), backs = new Set(fixed.finish?.reverseCosmos); // versions whose title doesn't say it
  const wrong = k => new Map(Object.entries(fixed.finish?.[k] ?? {}).flatMap(([what, pids]) => pids.map(pid => [pid, what]))), rarities = wrong('rarities'), kinds = wrong('kinds'), kindTypes = wrong('types');
  const typeOf = c => kinds.has(c.pid) ? { kind: kinds.get(c.pid), types: [] } : kindTypes.has(c.pid) ? { kind: 'Pokémon', types: kindTypes.get(c.pid).split('/') } : readType(c.type, c.base);
  const kindsOf = groupKinds(groups), isVersions = g => VERSIONS.test(g.name) || kindsOf.versions.has(g.id), isReprints = g => REPRINTS.test(g.name) || kindsOf.reprints.has(g.id);
  const cards = [];
  for (const group of groups) {
    if (LEFT_OUT.test(group.name)) continue;
    const mine = [];
    for (const p of group.products) {
      const type = p.ext['Card Type'] ?? '';
      const { base, number, tags: all } = readName(TITLES[p.id] ?? p.name);
      // The Classic box has three decks, each numbered from 1. The deck stands before the number, as on the cards.
      const deck = group.name === CLASSIC ? fixed.pictures?.[p.id]?.match(/\/(cl[bcv])-\d+\//)?.[1].toUpperCase() : null, tags = deck ? all.filter(t => !/^CL[BCV]$/.test(t)) : all;
      const pokemon = POKEMON_TYPE.test(type) || (!type && (+p.ext.HP > 0 || (p.ext.Number && !/ (Spirit Link|Doll|Fossil)/.test(p.name)))) || (+p.ext.HP > 0 && !OTHER_TYPE.test(type));
      const ids = pokemon ? find(base) : [];
      if (!ids.length && (!(p.ext.Number || p.ext.Rarity) || p.ext.Rarity === 'Code Card')) continue;
      mine.push({ pid: p.id, title: p.name, base, tags, number: NUMBERS[p.id] ?? (deck ? `${deck} ` : '') + withSize(plainNumber(p.ext.Number || number), group.id), printed: printedNumber(p.ext.Number), titled: plainNumber(number), ids, group, type, rarity: rarities.get(p.id) ?? (p.ext.Rarity === 'Secret Rare' && finish.rainbow.has(p.id) ? 'Rainbow Rare' : p.ext.Rarity ?? ''), hp: p.ext.HP });
    }
    const sized = mine.some(c => c.ids.length) ? mine.filter(c => c.ids.length) : mine;
    const size = mostCommon(sized.map(c => total(c.number)));
    for (const c of mine) {
      // A kit's own cards count to 30 at most; one numbered higher belongs to a set, even if most of a kit’s do.
      const kit = /Trainer Kit/.test(group.name);
      c.own = !isVersions(group) && !isReprints(group) && (kit && total(c.number) > '' ? +total(c.number) <= 30 : total(c.number) === size);
      if (isReprints(group) || (!c.own && fixed.dates.cards[c.pid])) c.main = c;
    }
    cards.push(...mine);
  }

  const timeline = groups.filter(g => g.products.length >= 60 && g.date >= '2017-07' && !g.undated && !isVersions(g) && !LEFT_OUT.test(g.name) && !/Promo|Trainer Kit|First/.test(g.name))
    .map(g => [g.products.map(p => p.id).sort((x, y) => x - y)[g.products.length >> 1], yearMonth(g.date)])
    .sort((x, y) => x[0] - y[0]).filter((p, i, all) => all.slice(0, i).every(q => q[1] <= p[1]));
  // Nothing is listed in the future, but the next set often has its date there already.
  const now = yearMonth(new Date().toISOString()), listed = pid => { const d = pid < timeline[0]?.[0] ? null : between(timeline, pid) ?? timeline.at(-1)?.[1]; return d && Math.min(d, now); };
  // Promos of a new series, which nobody has written dates down for: if the group's cards were listed over months, each has its own date. Same for a group without a date.
  const dated = new Map(groups.filter(g => (g.undated || (g.date > BY_HAND && /Promo/.test(g.name))) && !fixed.dates.promos[g.id] && !fixed.dates.sets[g.id] && !isVersions(g)).map(g => {
    const when = cards.filter(c => c.group === g).map(c => listed(c.pid)).filter(Boolean).sort((a, b) => a - b);
    return [g.id, !when.length ? null : months(when.at(-1)) - months(when[0]) > 2 ? 'each' : g.undated ? when[when.length >> 1] : null];
  }));

  // Which card each version belongs to: same Pokémon or title, same number. Without a number, the whole title has to match.
  const key = (c, number = c.number) => `${who(c)} ${number.split('/')[0] || plain(c.base)}`;
  const regular = new Map();
  for (const c of cards) if (c.own) {
    if (!regular.has(key(c))) regular.set(key(c), new Map());
    const sets = regular.get(key(c));
    if (!sets.has(c.group.id)) sets.set(c.group.id, []);
    sets.get(c.group.id).push(c);
  }
  // The set size printed on the card has to agree too. A few sets are listed without one, and a few titles are one off.
  const agrees = (a, b) => total(a.number) === total(b.number) || (total(a.number) && !/-P$/.test(total(a.number)) && (!total(b.number) || Math.abs(total(a.number) - total(b.number)) <= 1));
  // Fewest words in the title; then the one that says no more than a year ("2016" next to "2016 Champion"); then the one listed first.
  const plainest = list => list.toSorted((a, b) => a.tags.length - b.tags.length || !a.tags.every(t => /^\d{4}$/.test(t)) - !b.tags.every(t => /^\d{4}$/.test(t)) || a.pid - b.pid)[0];
  const words = s => plain(s).replace(/ and /g, ' ').replace(/^(ex|dp|dppt|hgss|bw|xy|sm|swsh\d*|sv\d*|me\d*|wotc) /, '').replace(/^(ex|sm|xy) /, '');
  const setNamed = (tag, group) => { const t = words(tag), g = words(group.name); return t.length > 2 && (g === t || g.endsWith(` ${t}`) || t.endsWith(` ${g}`)); };
  for (const c of cards) if (!c.main) {
    if (c.own) { c.main = plainest(regular.get(key(c)).get(c.group.id)); continue; }
    const like = number => number ? [...regular.get(key(c, number))?.values() ?? []].map(plainest).filter(o => agrees({ number }, o)) : [];
    let options = like(c.number);
    if (!options.length && c.titled.includes('/')) options = like(c.titled);
    for (const better of [o => o.number === c.number, o => o.hp === c.hp]) if (options.some(better)) options = options.filter(better);
    // Several sets can share a number, such as 1/102. The set named in the title wins, then the newest one that was already out.
    c.main = options.find(o => c.tags.some(t => setNamed(t, o.group)))
      ?? (options.filter(o => yearMonth(o.group.date) <= (listed(c.pid) ?? yearMonth(c.group.date))).sort((a, b) => b.group.date.localeCompare(a.group.date))[0] ?? options[0]) ?? null;
  }
  // Versions of a card that has no regular print here: they still belong together.
  const loose = new Map();
  for (const c of cards) if (!c.main || (c.main === c && fixed.dates.cards[c.pid])) {
    // Battle Academy numbers its Energies per deck; that's one card all the same.
    const k = c.number ? `${isVersions(c.group) ? '' : c.group.id} ${who(c)} ${c.number}` : `${who(c)} ${plain(c.base)} ${/Battle Academy/.test(c.group.name) ? c.group.id : c.pid}`;
    c.main ??= loose.get(k) ?? c;
    if (!loose.has(k)) loose.set(k, c.main);
  }

  // Promo sets and the "other versions" groups run for years, so their cards need a date of their own.
  // Promos are read off known promos around them, most of them handed out at the prerelease of a set. Since late 2017, TCGplayer's product numbers rise with time, which covers the rest.
  const dateOf = (c, versions) => {
    const { group, pid } = c, anchors = fixed.dates.promos[group.id], n = +c.number.match(/\d+/)?.[0], when = listed(pid);
    if (fixed.dates.cards[pid]) return { d: fixed.dates.cards[pid], about: true };
    if (anchors) {
      const [first, last] = [anchors[0][1], anchors.at(-1)[1]], known = worldsIn(versions.map(v => v.title)) ?? fixed.dates.numbers?.[group.id]?.[n];
      if (known) return { d: known, about: true };
      // Without a number, or with the number of a Japanese promo, only the listing can tell, if it was during the years of these promos.
      if (!n || (total(c.number) && !c.own)) return { d: when >= first && when <= last ? when : yearMonth(group.date), about: true };
      const read = between(anchors, n), sure = anchors.some(([x, m], i) => x === n || (x < n && anchors[i + 1]?.[0] > n && anchors[i + 1][1] === m));
      // Nothing is listed many months before it comes out.
      return { d: read === null ? Math.max(last, when ?? 0) : !sure && when && months(read) - months(when) > 3 ? when : read, about: true };
    }
    if (fixed.dates.sets[group.id]) return { d: fixed.dates.sets[group.id] };
    if (dated.get(group.id)) return { d: dated.get(group.id) === 'each' ? Math.max(when ?? 0, group.undated ? 0 : yearMonth(group.date)) || yearMonth(group.date) : dated.get(group.id), about: true };
    if (!isVersions(group)) return { d: yearMonth(group.date) };
    // A card can be listed years after it came out, so a year in the title counts for more.
    const year = yearIn(c.title);
    if (year && Math.floor((when ?? 0) / 100) !== year) return { d: year * 100 };
    return { d: when ?? yearMonth(group.date), about: true };
  };

  const fromIndex = pictureFinder(cards, pictures, find);
  const picture = c => fixed.pictures?.[c.pid] ?? fromIndex(c) ?? null;

  const pockets = [];
  const families = Map.groupBy(cards, c => c.main);
  for (const [main, versions] of families) {
    const when = dateOf(main, versions);
    const shot = picture(main);
    const number = main.number.split('/')[0];
    const grp = `${main.group.id}-${number || main.pid}-${main.pid}`;
    const title = NAMES[main.pid] ?? spelled(main.base);
    const parts = main.ids.length > 1 ? main.title.split(' & ') : [main.title];
    const forms = main.ids.map(id => formOf(id, parts.find(p => find(p).includes(id)) ?? main.title, main, fixed.forms, names));
    // What the title says in brackets and the card says in its name: Unown's letter, who the boss is, which machine it is.
    const person = WHO[main.pid] ?? versions.map(v => onIt(v.title)).find(Boolean) ?? (title === 'Ancient Technical Machine' ? main.tags[0] : null);
    const letter = title === 'Unown' && forms[0] && forms[0] !== number ? ` ${forms[0]}` : '';
    // The δ of Ancient Traits (2015) is something else.
    const delta = when.d < 201000 || /Classic Collection|Sword & Shield Promo/.test(main.group.name) ? main.tags.some(t => /Delta/.test(t)) : false;
    const name = `${title}${letter}${person ? ` (${person})` : ''}${delta ? ' δ' : ''}${number ? ` ${number}` : ''}`;
    const card = { base: title, delta, titles: main.tags, rarity: main.rarity, ...typeOf(main), no: number, of: total(main.number), group: main.group.name, d: when.d, forms, pokemon: main.ids.length > 0, pid: main.pid, finish };
    let extra = 10, plainMain = false;
    const used = new Set();
    for (const c of versions.sort((a, b) => (a !== main) - (b !== main) || a.pid - b.pid)) {
      const all = Object.entries({ ...Object.fromEntries((fixed.known?.[c.pid] ?? []).map(s => [s, {}])), ...prices.get(c.pid) }), made = all.filter(([s]) => !fixed.notPrinted?.[c.pid]?.includes(s));
      const listed = (made.length ? made : all).sort((a, b) => (RANK[a[0]] ?? 5) - (RANK[b[0]] ?? 5));
      const types = listed.length ? listed : [[null, {}]];
      const shadowless = /Shadowless/.test(c.group.name) && c !== main;
      const own = c === main, has = t => types.some(([s]) => s === t); if (own) plainMain = has('Normal');
      const refs = fixed.refs.get(c.pid) ?? [], printed = Object.fromEntries(listed), mine = c === main ? shot : fixed.pictures?.[c.pid] ?? shot ?? picture(c);
      // Cards that only exist as a version of something, such as a League Energy, say which one they are.
      const label = isVersions(main.group) ? versionLabel(c, null, setNamed) : own ? ownLabel(c) : versionLabel(c, main, setNamed);
      for (const [subType, p] of types) {
        const finish = cosmos.has(c.pid) && (subType !== 'Normal' || types.length === 1) ? 'Cosmos holo' : subType === 'Reverse Holofoil' ? backs.has(c.pid) ? 'Reverse Cosmos holo' : 'Reverse Holo' : /^1st/.test(subType) ? '1st Edition' : has('1st Edition') || has('1st Edition Holofoil') ? 'Unlimited'
          : subType === 'Holofoil' ? 'Holo' : has('Holofoil') ? 'Non-holo' : 'Normal';
        let variant = '', vo;
        if (own) {
          variant = label === 'Deck exclusive' ? deckOnly(finish) : [label, (types.length > 1 || (label && finish === 'Reverse Holo')) && !/holo/i.test(label) ? finish : ''].filter(Boolean).join(' · ');
          vo = subType === types[0][0] ? 0 : RANK[subType] ?? 5;
          // Next to a Shadowless and a 1st Edition printing the ordinary one has a name too.
          if (!variant && versions.some(v => v !== c && /Shadowless/.test(v.group.name))) variant = 'Unlimited';
        } else if (shadowless) {
          variant = [/^1st/.test(subType) ? '1st Edition' : 'Shadowless', ...c.tags.filter(t => t === 'Red Cheeks').map(() => 'Red cheeks')].join(' · ');
          vo = /^1st/.test(subType) ? 4 : 2;
        } else {
          // The ball, Energy and Rocket patterns are printed as reverse holos.
          variant = label === 'Special version' && finish === 'Cosmos holo' ? finish : !/reverse/i.test(label) && ((finish === 'Reverse Holo' && !/ pattern$/.test(label)) || (/Cosmos/.test(finish) && !/cosmos/i.test(label)) || types.length > 1) ? `${label} · ${finish}` : label === 'Deck exclusive' ? deckOnly(finish) : label;
          // "Non-holo" only says something if the card in the set is a holo.
          if (plainMain && variant === 'Non-holo (deck exclusive)') variant = 'Deck exclusive';
          vo = extra++;
        }
        if (used.has(variant)) variant = `${variant}${variant ? ' · ' : ''}${detail(c)}`;
        used.add(variant);
        const ref = refs.find(m => pickType(printed, m.subTypes, m.ref) === subType), market = absurd(p) ? null : p.market, odd = market ? contradicted(p) : null;
        // A price of our own stands in where TCGplayer has none, or one that can't be right.
        const saved = !ref || (market && !odd) ? null : ref.pin ? 'pinned' : odd && independent(ref) ? 'doubtful' : null;
        pockets.push({
          id: `${c.pid}${subType ? '-' + codeOf(subType) : ''}`, sp: main.ids, gid: c.group.id, grp, vo, name, no: main.number, ...(main.printed && { pn: main.printed }), set: IN[main.pid] ?? setName(main.group.name), d: when.d, ...(when.about && { about: 1 }),
          type: main.rarity, variant, forms, pid: c.pid, img: mine, tags: tagsOf({ ...card, version: { pid: c.pid, rarity: c.rarity, group: c.group.name }, printing: subType ?? '', variant }), ...(!own && { stamp: 1 }), ...(rims.has(c.pid) && { rim: 1 }), ...(/LEGEND/i.test(title) && /top/i.test(main.tags.join()) && { pairStart: true }),
          price: saved ? ref.ref : market ?? null, ...(saved ? { saved } : odd && { odd, ...(odd === 'low' && lonely(p) && { alone: 1 }), near: odd === 'low' ? p.low : p.mid }),
        });
      }
    }
  }
  // A reprint in a Classic Collection has the picture of the first card, so it looks the same way: full art stays full art.
  const tagsBy = new Map(pockets.filter(p => !p.stamp).map(p => [p.pid, p.tags]));
  for (const c of cards) if (isReprints(c.group) && c.number) {
    const first = [...regular.get(key(c))?.values() ?? []].map(plainest).filter(o => agrees(c, o) && o.group.date < c.group.date), looks = LOOKS.filter(t => first.some(o => tagsBy.get(o.pid)?.includes(t)));
    if (looks.length) for (const p of pockets) if (p.pid === c.pid) p.tags = inOrder([...p.tags, ...looks]);
  }
  return pockets;
}

// Tells apart two versions that would otherwise carry the same label.
function detail(c) {
  const series = c.title.match(/\bSeries (\d+)\)/), n = c.title.match(/\(#?(\d+)\)/);
  return series ? `Series ${series[1]}` : n ? `no. ${n[1]}` : c.group.date.slice(0, 4);
}

// TCGplayer's words for a version, each written one way. The app looks for "stamp", "pattern", "holo" and "deck" in them (web/app/symbols.js).
const WORDING = [
  [/Pokemon/g, 'Pokémon'], [/Pokémon Go\b/, 'Pokémon GO'], [/\bPoke(?=Tour|ween)/, 'Poké'], [/^with Pokémon GO Code$/, 'With Pokémon GO code'], [/\bPoke Ball\b/, 'Poké Ball'], [/^((Poké|Dusk|Love|Friend|Quick|Master) Ball|Team Rocket)$/, '$1 pattern'], [/ Pattern$/, ' pattern'], [/^Meadow \[Pink\]$/, 'Meadow pattern'], [/^High Plains \[Orange\]$/, 'High Plains pattern'], [/^Glossy Finish$/, 'Glossy finish'], [/^Corocoro Grey Star$/, 'CoroCoro grey star'], [/^Prismatic Evolution Stamped$/, 'Prismatic Evolutions stamp'],
  [/^(HGSS|XY) \w+ (- )?(?=Cracked|Prerelease)/, ''], [/^(Cracked Ice|Wave) ?(Foil)?$/, '$1 holo'], [/ Holo(foil)?$/, ' holo'], [/^Cosmos? (Foil|holo)$/i, 'Cosmos holo'], [/^Reverse holo$/, 'Reverse Holo'], [/\bNon-Holo\b/, 'Non-holo'], [/^Mirror Reverse holo$/, 'Mirror reverse holo'],
  [/ Stamp(ed)?$/, ' stamp'], [/ Stamped with Red Cheeks$/, ' stamp · Red cheeks'], [/^#(\d+) (\w+) stamp$/, '$2 stamp no. $1'], [/^STAFF$/, 'Staff'], [/^(GYM|Gym stamp Asia Exclusive)$/i, 'Gym stamp (Asia)'],
  [/\bGame ?stop\b/i, 'GameStop'], [/\bEBGames\b/, 'EB Games'], [/^Toys R'? Us( Promo)?$/, 'Toys R Us promo'], [/^General Mills$/, 'General Mills promo'], [/^(GameStop|EB Games|Best Buy|Pokémon Center)$/, '$1 exclusive'], [/\bBuild-a-Bear\b/, 'Build-A-Bear'],
  [/ Exclusive APAC$/, ' exclusive (Asia-Pacific)'], [/ (Kit|(?:Theme )?Deck) Exclusive$/, (_, w) => ' ' + w.toLowerCase() + ' exclusive'], [/^Target Non-holo$/, 'Target promo · Non-holo'], [/^Non-holo (\S.*)$/i, '$1 · Non-holo'], [/ Exclusive( Promo)?(?=$| · )/i, ' exclusive'], [/\bMetal Card$/, 'metal card'], [/^(Celebrations )?metal card$/, 'Metal card'], [/^Gold Bordered\b/, 'Gold-bordered'], [/^Regional Stamp promo$/i, 'Regional stamp'], [/ Promo(?=$| · )/, ' promo'], [/^Thank You promo$/, 'Thank You'], [/^(Battle Road (?:Spring|Summer|Autumn|Winter)) (\d{4})$/, '$1 · $2'], [/^(San Diego Comic Con|SDCC)\b/, 'San Diego Comic-Con'], [/^No E[- ]Reader$/, 'No e-Reader strip'], [/^Holofoil$/, 'Holo'], [/^Base Set Shadowless$/, 'Shadowless'], [/^Blue Border$/, 'Blue border'], [/^Black Dot Error$/, 'Black dot error'], [/^Japanese Exclusive Print$/, 'Japanese print'], [/^GEN CON$/, 'Gen Con'], [/ Copyright Date$/, ' copyright'],
  [/ Thirty-Two$/, ' 32'], [/ Sixteen$/, ' 16'], [/Quarter[- ]Finalist/, 'Quarterfinalist'], [/Semi[- ]Finalist/, 'Semifinalist'], [/^(Regional|State|National) Championship( promo)?$/, '$1 Championships'], [/^Player Rewards?$/, 'Player Rewards'],
  [/^Play! Pokémon( promo)?$/, 'Play! Pokémon stamp'],
  // The year goes last: "2014 Champion", "2011 Play! Pokemon", "2006 Unnumbered".
  [/ ?\bUnnumbered\b/, ''], [/^WotC (?=League)/, ''], [/^(?:WotC )?(\d{4}(?:-\d{4})?) (?!copyright)(.+)$/, '$2 · $1'], [/^D\/P Style Non-holo/, 'Diamond & Pearl style'], [/^HGSS Style Non-holo/, 'HeartGold SoulSilver style'], [/^Play! Pokémon ·/, 'Play! Pokémon stamp ·'], [/^Pokémon League promo/, 'Pokémon League'], [/(?<=\S) Staff$/, ' · Staff'], [/(\d{4})-(\d{4})/, '$1–$2'],
  [/^(GameStop|EB Games|Store) promo$/, '$1 exclusive'], [/^Premium Collection$/, 'Premium Collection promo'], [/^League$/, 'Pokémon League'],
];
const YEARS = /^\d{4}(–\d{4})?$/, PLAIN = /^(\d{4}(–\d{4})?|Holo|Non-holo|Reverse Holo)$/;
// Where a version is from comes first, then the year, then how it shines: "GameStop exclusive · Cosmos holo". With nothing but a year beside it, the finish is the name: "Wave holo · 2017".
const FINISH = /(^| )holo$|^Non-holo$/i;
const finishLast = tags => { const named = tags.some(t => !YEARS.test(t) && !FINISH.test(t)), rank = t => YEARS.test(t) ? 1 : named && FINISH.test(t) ? 2 : 0; return tags.sort((a, b) => rank(a) - rank(b)); };
const worded = tag => WORDING.reduce((t, [from, to]) => t.replace(from, to), tag);

// "#21, Alolan Sandslash Half-Deck", "20 - Suicune Deck" and "#20 Latios" are cards of one half of a trainer kit.
const half = tag => { const m = tag.match(/^(?:#?(\d+)(?:, | - | ))?(.+?)(?: (?:Half-)?Deck)?$/); return `${m[2]} half deck${m[1] ? ` · no. ${m[1]}` : ''}`; };

// What the title of a card's plain print says that its name and number don't.
const OWN = /^(Winner|High Plains \[Orange\]|English|Italian|Korean|Spanish|Japanese|German|French|Polish|Portuguese)$/;
const ownLabel = c => c.group.name === 'My First Battle' ? c.tags.filter(t => /^(Bulbasaur|Charmander|Pikachu|Squirtle)$/.test(t)).map(t => `${t} deck`).join(' · ') : c.tags.filter(t => OWN.test(t)).map(worded).join(' · ');

// main: the card this is a version of, or null for a card that has no regular print.
function versionLabel(c, main, setNamed) {
  const own = new Set(main?.tags.map(plain)), kit = /Trainer Kit/.test(c.group.name), battle = /Battle Academy/.test(c.group.name), season = c.title.match(/ - (\d{4}-\d{4})/)?.[1];
  const tags = finishLast([...c.tags, ...(season ? [season] : [])].filter(t => !own.has(plain(t)) && (/^(199|20[0-3])\d(-\d{4})?$/.test(t) || !/^#?\d+$|^[A-Z]{0,5}\d+(-\d+)?$/.test(t)) && !setNamed(t, main?.group ?? c.group)
    && !/^(SM|XY) - |^(Diamond & Pearl|Platinum)$| (Cloak|Forme|Sea)$/.test(t) && !/^(Full Art|Secret|Secret Rare|Delta Species|Team Plasma|Shiny|Prime|Alternate Full Art|Special|Supporter|(Prize Pack )?Series \d+)$/i.test(t) && !/^\d+ (Full Art|Secret Rare|Secret|Delta)$/.test(t) && t !== onIt(c.title) && !(battle && /^[A-Z]\w+( \d+)?$/.test(t)))
    .map(t => kit ? half(t) : c.group.name === 'My First Battle' && /^(Bulbasaur|Charmander|Pikachu|Squirtle)$/.test(t) ? `${t} deck` : worded(t)).concat(LACKS[c.pid] ?? []).flatMap(t => t.split(' · ')).filter(Boolean));
  const deck = battle && c.title.match(/(?: - |\()(?:([A-Z]\w+) (\d+)\)?$|(\w+)(?: Deck|\))$)/);
  if (deck) tags.push(deck[1] ? `${deck[1]} stamp no. ${deck[2]}` : `${deck[3]} deck`);
  const group = VERSION_LABEL.find(([p]) => p.test(c.group.name))?.[1];
  if (/Prize Pack|Trick or Trade|Battle Academy/.test(c.group.name)) return [...new Set([battle && tags.length ? 'Battle Academy' : group, ...tags.filter(t => !/Prize Pack|Celebration/.test(t))])].join(' · ');
  const deckOnly = /Deck Exclusives/.test(c.group.name), elsewhere = main && !kit && !VERSIONS.test(c.group.name) ? setName(c.group.name) : null, usual = group ?? (deckOnly ? 'Deck exclusive' : null), from = usual ?? (main?.group === c.group ? null : elsewhere);
  if (deckOnly && tags.length === 1 && /^(Holo|Non-holo)$/.test(tags[0])) return `${tags[0]} (deck exclusive)`;
  if (tags.length) return [...new Set(from && tags.every(t => PLAIN.test(t)) ? [from, ...tags] : tags)].join(' · ');
  if (usual) return usual;
  if (kit) return 'Trainer kit';
  // A Basic Energy from a set that has no numbers for them goes with the set of Energies, and says where it's from. "Latias ex (Surging Sparks)" among the versions is the one with the logo of its set.
  return elsewhere ?? (!main ? '' : c.tags.some(t => setNamed(t, main.group)) ? `${setName(main.group.name)} stamp` : 'Special version');
}

// Matches TCGplayer sets to TCGdex sets by how many cards share a number and a Pokémon, then finds each card's picture.
function pictureFinder(cards, pictures, find) {
  const index = new Map(); // "species number" or "title number" → [{ set, image }]
  const numbers = new Map(); // "set number" → image
  for (const { id, localId, name, image } of pictures) {
    const set = id.slice(0, id.lastIndexOf('-'));
    if (/^[A-Z]/.test(set) || !image) continue; // capital letters are the phone game's sets
    const number = plainNumber(localId);
    for (const k of new Set([find(name).join('+'), titleKey(readName(name).base)])) {
      if (!k) continue;
      if (!index.has(`${k} ${number}`)) index.set(`${k} ${number}`, []);
      index.get(`${k} ${number}`).push({ set, image });
    }
    numbers.set(`${set} ${number}`, image);
  }
  const look = c => index.get(`${who(c)} ${c.number.split('/')[0]}`) ?? [];
  const votes = new Map(), sizes = new Map();
  for (const c of cards) if (c.own) {
    sizes.set(c.group.id, (sizes.get(c.group.id) ?? 0) + 1);
    if (!votes.has(c.group.id)) votes.set(c.group.id, new Map());
    const v = votes.get(c.group.id);
    for (const { set } of look(c)) v.set(set, (v.get(set) ?? 0) + 1);
  }
  // TCGdex fills a new set over some days. If the set has the number TCGplayer gives it ("ME07" is me07), a few cards are enough.
  const codes = new Map(cards.map(c => [c.group.id, c.group.name.match(/^([A-Z]{2,5}\d+): /)?.[1].toLowerCase()]));
  const best = new Map([...votes].map(([id, v]) => [id, [...v].filter(([set, n]) => n >= Math.max(3, sizes.get(id) * (set === codes.get(id) ? 0 : 0.3))).sort((a, b) => b[1] - a[1]).map(([set]) => set)]));
  const whole = new Set([...best].filter(([id, sets]) => votes.get(id).get(sets[0]) >= sizes.get(id) * 0.6).map(([id]) => id));
  return c => {
    const options = look(c), sets = best.get(c.group.id) ?? [];
    for (const set of sets) { const hit = options.find(o => o.set === set); if (hit) return hit.image; }
    // Trainer and Energy titles are written in different ways, but inside a matched set the number is enough.
    return !c.ids.length && c.own && c.number && whole.has(c.group.id) ? numbers.get(`${sets[0]} ${c.number.split('/')[0]}`) ?? null : null;
  };
}
